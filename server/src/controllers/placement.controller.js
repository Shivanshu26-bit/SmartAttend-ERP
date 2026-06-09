const Company = require("../models/Company.model");
const PlacementDrive = require("../models/PlacementDrive.model");
const PlacementApplication = require("../models/PlacementApplication.model");
const Student = require("../models/Student.model");
const Gradebook = require("../models/Gradebook.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

// Company Operations
const createCompany = async (req, res, next) => {
  try {
    const company = await Company.create(req.body);
    ApiResponse.created(res, company, "Company created successfully.");
  } catch (error) {
    next(error);
  }
};

const listCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find({ isDeleted: false });
    ApiResponse.ok(res, companies, "Companies loaded successfully.");
  } catch (error) {
    next(error);
  }
};

// Drive Operations
const createDrive = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.create(req.body);
    ApiResponse.created(res, drive, "Placement drive created successfully.");
  } catch (error) {
    next(error);
  }
};

const listDrives = async (req, res, next) => {
  try {
    const filter = { isDeleted: false };
    if (req.query.status) {
      filter.status = req.query.status;
    }
    const drives = await PlacementDrive.find(filter).populate("company");
    ApiResponse.ok(res, drives, "Placement drives loaded successfully.");
  } catch (error) {
    next(error);
  }
};

// Student Apply
const applyDrive = async (req, res, next) => {
  try {
    const { driveId } = req.params;
    const { resumeUrl } = req.body;

    const student = await Student.findOne({ user: req.user.id });
    if (!student) {
      throw ApiError.forbidden("Access denied: Only students can apply for placement drives.");
    }

    const drive = await PlacementDrive.findById(driveId).populate("company");
    if (!drive || drive.isDeleted) {
      throw ApiError.notFound("Placement drive not found.");
    }

    // Eligibility check 1: Batch
    if (student.batchYear !== drive.batch) {
      throw ApiError.badRequest(`Ineligible: Drive targets ${drive.batch} batch, but you belong to ${student.batchYear} batch.`);
    }

    // Eligibility check 2: Branch
    if (drive.branches && drive.branches.length > 0) {
      const studentBranch = student.program?.code || "";
      if (!drive.branches.includes(studentBranch)) {
        throw ApiError.badRequest(`Ineligible: Drive is open to ${drive.branches.join(", ")} branch(es), but you belong to ${studentBranch}.`);
      }
    }

    // Eligibility check 3: CGPA Cutoff
    if (drive.cgpaCutoff > 0) {
      const grades = await Gradebook.find({ student: student._id, isDeleted: false }).populate("course").lean();
      let totalGradePoints = 0;
      let totalCredits = 0;
      grades.forEach(g => {
        const credits = g.course?.credits || 3;
        totalGradePoints += g.gradePoints * credits;
        totalCredits += credits;
      });
      const cgpa = totalCredits > 0 ? totalGradePoints / totalCredits : 0;

      if (cgpa < drive.cgpaCutoff) {
        throw ApiError.badRequest(`Ineligible: Drive requires minimum CGPA of ${drive.cgpaCutoff}, but your CGPA is ${cgpa.toFixed(2)}.`);
      }
    }

    const application = await PlacementApplication.create({
      placementDrive: driveId,
      student: student._id,
      resumeUrl
    });

    ApiResponse.created(res, application, "Successfully applied to placement drive.");
  } catch (error) {
    next(error);
  }
};

const listApplications = async (req, res, next) => {
  try {
    const filter = { isDeleted: false };
    
    if (req.user.role === "STUDENT") {
      const student = await Student.findOne({ user: req.user.id });
      if (!student) {
        throw ApiError.notFound("Student profile not found.");
      }
      filter.student = student._id;
    } else if (req.query.driveId) {
      filter.placementDrive = req.query.driveId;
    }

    const applications = await PlacementApplication.find(filter)
      .populate({
        path: "student",
        populate: { path: "user", select: "firstName lastName email displayName universityId" }
      })
      .populate({
        path: "placementDrive",
        populate: { path: "company" }
      });

    ApiResponse.ok(res, applications, "Placement applications loaded successfully.");
  } catch (error) {
    next(error);
  }
};

const updateApplicationStatus = async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const { status, comments } = req.body;

    const application = await PlacementApplication.findByIdAndUpdate(
      applicationId,
      { $set: { status, comments } },
      { new: true }
    );

    if (!application) {
      throw ApiError.notFound("Application not found.");
    }

    // Send notifications of drive updates
    try {
      const student = await Student.findById(application.student);
      if (student) {
        const notificationService = require("./notification.service");
        await notificationService.createNotification({
          recipientId: student.user,
          title: `Placement Application Status Update`,
          message: `Your placement application status has been updated to: ${status}.`,
          type: "ALERT"
        });
      }
    } catch (err) {
      // Log notification failure but do not fail requests
    }

    ApiResponse.ok(res, application, `Application status updated to ${status}.`);
  } catch (error) {
    next(error);
  }
};

const getPlacementAnalytics = async (req, res, next) => {
  try {
    const totalDrives = await PlacementDrive.countDocuments({ isDeleted: false });
    const totalApplications = await PlacementApplication.countDocuments({ isDeleted: false });
    const totalSelected = await PlacementApplication.countDocuments({ status: "SELECTED", isDeleted: false });

    const selectedApplications = await PlacementApplication.find({ status: "SELECTED", isDeleted: false })
      .populate("placementDrive")
      .lean();

    let highestPackage = 0;
    let totalPackage = 0;
    selectedApplications.forEach(app => {
      const pkg = app.placementDrive?.package || 0;
      if (pkg > highestPackage) highestPackage = pkg;
      totalPackage += pkg;
    });

    const averagePackage = totalSelected > 0 ? (totalPackage / totalSelected).toFixed(2) : 0;
    const placementRate = totalApplications > 0 ? ((totalSelected / totalApplications) * 100).toFixed(2) : 0;

    ApiResponse.ok(res, {
      totalDrives,
      totalApplications,
      totalSelected,
      highestPackage,
      averagePackage: Number(averagePackage),
      placementRate: Number(placementRate)
    }, "Placement analytics loaded successfully.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCompany,
  listCompanies,
  createDrive,
  listDrives,
  applyDrive,
  listApplications,
  updateApplicationStatus,
  getPlacementAnalytics
};
