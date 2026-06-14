const attendanceService = require("../services/attendance.service");
const ApiResponse = require("../utils/ApiResponse");
const { logEvent } = require("../services/audit.service");

const listAttendanceRecords = async (req, res, next) => {
  try {
    const query = { ...req.query };
    if (req.user && req.user.role === "STUDENT") {
      const Student = require("../models/Student.model");
      const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
      if (studentProfile) {
        query.student = studentProfile._id.toString();
      } else {
        query.student = "000000000000000000000000";
      }
    }
    const result = await attendanceService.listAttendanceRecords(query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Attendance records loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createAttendanceRecords = async (req, res, next) => {
  try {
    const records = await attendanceService.createAttendanceRecords(
      req.body.sessionId,
      req.body.records,
      req.user?.id,
    );
    await logEvent({
      req,
      action: "attendance.create",
      entityType: "AttendanceRecord",
      message: `Bulk attendance records submitted/verified for session ${req.body.sessionId}. Record count: ${records?.length || 0}`,
    });
    ApiResponse.created(
      res,
      records,
      "Attendance records verified and created successfully",
    );
  } catch (error) {
    next(error);
  }
};

const getAttendanceRecordById = async (req, res, next) => {
  try {
    const record = await attendanceService.getAttendanceRecordById(
      req.params.id,
    );
    if (req.user && req.user.role === "STUDENT") {
      const Student = require("../models/Student.model");
      const studentProfile = await Student.findOne({ user: req.user._id, isDeleted: false });
      if (studentProfile && record.student.toString() !== studentProfile._id.toString()) {
        const ApiError = require("../utils/ApiError");
        throw ApiError.forbidden("You do not have access to this attendance record");
      }
    }
    ApiResponse.ok(res, record, "Attendance record loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateAttendanceRecord = async (req, res, next) => {
  try {
    const record = await attendanceService.updateAttendanceRecord(
      req.params.id,
      req.body,
      req.user?.id,
    );
    await logEvent({
      req,
      action: "attendance.update",
      entityType: "AttendanceRecord",
      message: `Attendance record updated for student ${record.student} in session ${record.attendanceSession}. New status: ${record.status}`,
    });
    ApiResponse.ok(res, record, "Attendance record updated successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listAttendanceRecords,
  createAttendanceRecords,
  getAttendanceRecordById,
  updateAttendanceRecord,
};
