const AttendanceRepository = require("../repositories/attendance.repository");
const SessionRepository = require("../repositories/session.repository");
const AttendanceSession = require("../models/AttendanceSession.model");
const ApiError = require("../utils/ApiError");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "recordedAt",
  lean: true,
});

const listAttendanceRecords = async (query) => {
  const filter = {};

  if (query.sessionId) {
    filter.attendanceSession = query.sessionId;
  }

  if (query.student) {
    filter.student = query.student;
  }

  if (query.enrollment) {
    filter.enrollment = query.enrollment;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return AttendanceRepository.paginate(filter, options);
};

const createAttendanceRecords = async (sessionId, records, recordedBy) => {
  if (!Array.isArray(records) || records.length === 0) {
    throw ApiError.badRequest("Attendance records are required.");
  }

  const session = await SessionRepository.requireById(sessionId);

  if (
    [
      AttendanceSession.statuses.CLOSED,
      AttendanceSession.statuses.CANCELLED,
    ].includes(session.status)
  ) {
    throw ApiError.badRequest(
      "Cannot add attendance records to a closed or cancelled session.",
    );
  }

  const normalizedRecords = records.map((record) => ({
    attendanceSession: sessionId,
    student: record.student,
    enrollment: record.enrollment || null,
    status: record.status,
    reason: record.reason || "",
    recordedBy: recordedBy || null,
    recordedAt: record.recordedAt ? new Date(record.recordedAt) : new Date(),
    metadata: record.metadata || {},
  }));

  return AttendanceRepository.insertMany(normalizedRecords, { ordered: false });
};

const getAttendanceRecordById = async (id) => {
  return AttendanceRepository.requireById(id, { lean: true });
};

module.exports = {
  listAttendanceRecords,
  createAttendanceRecords,
  getAttendanceRecordById,
};
