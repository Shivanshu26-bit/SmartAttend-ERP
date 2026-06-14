const ParentProfile = require("../models/ParentProfile.model");
const Student = require("../models/Student.model");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const Gradebook = require("../models/Gradebook.model");
const Timetable = require("../models/Timetable.model");
const ODLeave = require("../models/ODLeave.model");
const AcademicEvent = require("../models/AcademicEvent.model");
const DocumentRequest = require("../models/DocumentRequest.model");
const Notification = require("../models/Notification.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");

// Fetch children linked to parent
const getMyChildren = async (req, res, next) => {
  try {
    const parentProfile = await ParentProfile.findOne({ user: req.user.id })
      .populate({
        path: "students",
        populate: { path: "user", select: "firstName lastName email universityId displayName" }
      });
    
    if (!parentProfile) {
      return ApiResponse.ok(res, [], "No linked children found.");
    }
    
    ApiResponse.ok(res, parentProfile.students, "Linked children loaded successfully.");
  } catch (error) {
    next(error);
  }
};

// Fetch child specific dashboard stats
const getChildDashboard = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    // Verify parent has access to this student
    const parentProfile = await ParentProfile.findOne({ user: req.user.id });
    if (!parentProfile || !parentProfile.students.some(s => s.toString() === studentId)) {

      throw ApiError.forbidden("Access denied: You are not authorized to view this student's profile.");
    }

    const student = await Student.findById(studentId).populate("user", "firstName lastName email displayName");
    if (!student) {
      throw ApiError.notFound("Student profile not found.");
    }

    // 1. Attendance stats
    const totalRecords = await AttendanceRecord.countDocuments({ student: studentId, isDeleted: false });
    const presentRecords = await AttendanceRecord.countDocuments({ 
      student: studentId, 
      status: { $in: ["PRESENT", "LATE"] }, 
      isDeleted: false 
    });
    const attendancePercentage = totalRecords > 0 ? ((presentRecords / totalRecords) * 100).toFixed(2) : "100.00";

    // 2. Daily Attendance History
    const history = await AttendanceRecord.find({ student: studentId, isDeleted: false })
      .populate("attendanceSession")
      .sort({ recordedAt: -1 })
      .limit(10)
      .lean();

    // 3. GPA & Gradebook records
    const grades = await Gradebook.find({ student: studentId, isDeleted: false })
      .populate("course", "name code credits")
      .populate("academicTerm", "name")
      .lean();

    // Calculate CGPA
    let totalGradePoints = 0;
    let totalCredits = 0;
    grades.forEach(g => {
      const credits = g.course?.credits || 3;
      totalGradePoints += g.gradePoints * credits;
      totalCredits += credits;
    });
    const cgpa = totalCredits > 0 ? (totalGradePoints / totalCredits).toFixed(2) : "0.00";

    // 4. Timetable view
    const timetable = await Timetable.find({ 
      department: student.department,
      batchYear: student.batchYear,
      semester: student.currentSemester,
      isDeleted: false
    }).populate("course", "name code").lean();

    // 5. Academic Calendar Events
    const events = await AcademicEvent.find({ isDeleted: false })
      .sort({ startDate: 1 })
      .limit(10)
      .lean();

    // 6. Document requests status
    const documents = await DocumentRequest.find({ student: studentId, isDeleted: false })
      .sort({ createdAt: -1 })
      .lean();

    // 7. OD Requests status
    const odRequests = await ODLeave.find({ student: studentId, isDeleted: false })
      .populate("course", "name code")
      .sort({ startDate: -1 })
      .lean();

    // 8. Notifications / Defaulter Alerts
    const notifications = await Notification.find({ recipient: student.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    ApiResponse.ok(res, {
      student,
      attendance: {
        totalRecords,
        presentRecords,
        percentage: Number(attendancePercentage)
      },
      history,
      grades,
      cgpa: Number(cgpa),
      timetable,
      events,
      documents,
      odRequests,
      notifications
    }, "Child details retrieved successfully.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyChildren,
  getChildDashboard
};
