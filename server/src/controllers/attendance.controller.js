const attendanceService = require("../services/attendance.service");
const ApiResponse = require("../utils/ApiResponse");

const listAttendanceRecords = async (req, res, next) => {
  try {
    const result = await attendanceService.listAttendanceRecords(req.query);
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
    ApiResponse.ok(res, record, "Attendance record loaded successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listAttendanceRecords,
  createAttendanceRecords,
  getAttendanceRecordById,
};
