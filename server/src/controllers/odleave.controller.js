const odLeaveService = require("../services/odleave.service");
const Student = require("../models/Student.model");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const { logEvent } = require("../services/audit.service");

const submitRequest = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user.id });
    if (!student) {
      throw ApiError.forbidden("Access denied: Student profile required.");
    }

    const odLeave = await odLeaveService.submitODRequest(student._id, req.body);
    await logEvent({
      req,
      action: "od.submit",
      entityType: "ODLeave",
      entityId: odLeave._id,
      message: `OD leave request submitted for course ${odLeave.course || ""}`,
    });
    ApiResponse.created(res, odLeave, "OD leave request submitted successfully.");
  } catch (error) {
    next(error);
  }
};

const actionRequest = async (req, res, next) => {
  try {
    const { status, comment } = req.body;
    const odLeave = await odLeaveService.actionODRequest(
      req.params.id,
      status,
      req.user.id,
      comment
    );
    await logEvent({
      req,
      action: `od.${status.toLowerCase()}`,
      entityType: "ODLeave",
      entityId: odLeave._id,
      message: `OD request actioned: ${status}. Comment: ${comment || "None"}`,
    });
    ApiResponse.ok(res, odLeave, `OD request successfully ${status.toLowerCase()}.`);
  } catch (error) {
    next(error);
  }
};

const overrideRequest = async (req, res, next) => {
  try {
    const { status, comment } = req.body;
    const odLeave = await odLeaveService.adminOverrideODRequest(
      req.params.id,
      status,
      req.user.id,
      comment
    );
    await logEvent({
      req,
      action: "od.override",
      entityType: "ODLeave",
      entityId: odLeave._id,
      message: `Admin override: Set status to ${status}. Comment: ${comment || "None"}`,
    });
    ApiResponse.ok(res, odLeave, `OD request successfully overridden to ${status.toLowerCase()}.`);
  } catch (error) {
    next(error);
  }
};

const listRequests = async (req, res, next) => {
  try {
    const filter = {};
    
    // Role-based scoping
    if (req.user.role === "STUDENT") {
      const student = await Student.findOne({ user: req.user.id });
      if (!student) {
        throw ApiError.forbidden("Access denied: Student profile required.");
      }
      filter.student = student._id;
    } else if (req.user.role === "FACULTY") {
      const Faculty = require("../models/Faculty.model");
      const facultyProfile = await Faculty.findOne({ user: req.user.id });
      if (facultyProfile) {
        const StudentModel = require("../models/Student.model");
        const studentIds = await StudentModel.find({ department: facultyProfile.department, isDeleted: false }).distinct("_id");
        filter.student = { $in: studentIds };
      } else {
        filter.student = { $in: [] };
      }
    } else {
      if (req.query.studentId) filter.student = req.query.studentId;
      if (req.query.courseId) filter.course = req.query.courseId;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const result = await odLeaveService.listODRequests(filter, req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "OD leave requests loaded successfully."
    );
  } catch (error) {
    next(error);
  }
};

const getRequestById = async (req, res, next) => {
  try {
    const odLeave = await odLeaveService.getODRequestById(req.params.id);
    if (!odLeave) {
      throw ApiError.notFound("OD request not found.");
    }

    // Role safety check
    if (req.user.role === "STUDENT") {
      const student = await Student.findOne({ user: req.user.id });
      if (!student || odLeave.student._id.toString() !== student._id.toString()) {
        throw ApiError.forbidden("Access denied: Cannot view other students' requests.");
      }
    }

    ApiResponse.ok(res, odLeave, "OD request loaded successfully.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitRequest,
  actionRequest,
  overrideRequest,
  listRequests,
  getRequestById,
};
