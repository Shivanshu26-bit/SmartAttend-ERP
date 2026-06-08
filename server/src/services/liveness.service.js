const { randomUUID } = require("crypto");
const LivenessRepository = require("../repositories/liveness.repository");
const Student = require("../models/Student.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");

const CHALLENGE_TYPES = ["BLINK", "HEAD_MOVEMENT"];
const ATTEMPT_STATUS = {
  PASS: "PASS",
  FAIL: "FAIL",
};

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "createdAt",
  lean: true,
});

const createLivenessChallenge = async ({
  studentId,
  attendanceSessionId,
  challengeType,
}) => {
  if (studentId) {
    const student = await Student.findOne({
      _id: studentId,
      isDeleted: { $ne: true },
    }).lean();
    if (!student) {
      throw ApiError.notFound("Student not found", { studentId });
    }
  }

  if (attendanceSessionId) {
    const session = await AttendanceSession.findOne({
      _id: attendanceSessionId,
      isDeleted: { $ne: true },
    }).lean();
    if (!session) {
      throw ApiError.notFound("Attendance session not found", {
        attendanceSessionId,
      });
    }
  }

  const selectedChallengeType =
    challengeType ||
    CHALLENGE_TYPES[Math.floor(Math.random() * CHALLENGE_TYPES.length)];
  const challengeValue =
    selectedChallengeType === "BLINK"
      ? "Please blink twice quickly and hold the pose."
      : "Please turn your head slowly to the left, then to the right.";

  return {
    challengeId: randomUUID(),
    studentId,
    attendanceSessionId: attendanceSessionId || null,
    challengeType: selectedChallengeType,
    challengeValue,
    expiresAt: new Date(Date.now() + 2 * 60 * 1000),
  };
};

const recordLivenessAttempt = async ({
  studentId,
  attendanceSessionId,
  challengeId,
  challengeType,
  challengeValue,
  score,
  passed,
  details,
  recordedBy,
}) => {
  if (!studentId) {
    throw ApiError.badRequest("Student ID is required for liveness attempts.");
  }

  const student = await Student.findOne({
    _id: studentId,
    isDeleted: { $ne: true },
  }).lean();
  if (!student) {
    throw ApiError.notFound("Student not found", { studentId });
  }

  const existingAttempts = await LivenessRepository.countByOwner({
    student: studentId,
  });
  if (existingAttempts >= env.attendance.livenessMaxAttempts) {
    throw ApiError.badRequest(
      "Maximum liveness verification attempts exceeded.",
    );
  }

  const attempt = await LivenessRepository.create({
    challengeId: challengeId || randomUUID(),
    student: studentId,
    attendanceSession: attendanceSessionId || null,
    challengeType,
    challengeValue,
    score,
    status: passed ? ATTEMPT_STATUS.PASS : ATTEMPT_STATUS.FAIL,
    details: details || "",
    recordedBy: recordedBy || null,
    metadata: {},
  });

  return attempt;
};

const listLivenessAttempts = async (query) => {
  const filter = {};

  if (query.studentId) {
    filter.student = query.studentId;
  }

  if (query.attendanceSessionId) {
    filter.attendanceSession = query.attendanceSessionId;
  }

  if (query.challengeType) {
    filter.challengeType = query.challengeType;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const options = normalizePaginationOptions(query);

  return LivenessRepository.paginate(filter, options);
};

const getLivenessAttemptById = async (id) => {
  return LivenessRepository.requireById(id, { lean: true });
};

module.exports = {
  createLivenessChallenge,
  recordLivenessAttempt,
  listLivenessAttempts,
  getLivenessAttemptById,
};
