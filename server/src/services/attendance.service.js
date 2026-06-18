const AttendanceRepository = require("../repositories/attendance.repository");
const SessionRepository = require("../repositories/session.repository");
const EnrollmentRepository = require("../repositories/enrollment.repository");
const LivenessRepository = require("../repositories/liveness.repository");
const FaceRecognitionService = require("../services/faceRecognition.service");
const gpsService = require("../services/gps.service");
const AttendanceSession = require("../models/AttendanceSession.model");
const Enrollment = require("../models/Enrollment.model");
const LivenessAttempt = require("../models/LivenessAttempt.model");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");

const MAX_GPS_DISTANCE_METERS = 30;
const FACE_MATCH_THRESHOLD = 0.82;

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "recordedAt",
  lean: true,
});

const buildAuditEntry = (step, passed, details = {}) => ({
  step,
  passed,
  details,
  timestamp: new Date().toISOString(),
});

const verifyOpenSession = async (sessionId) => {
  const session = await SessionRepository.requireById(sessionId);

  if (session.status !== AttendanceSession.statuses.OPEN) {
    throw ApiError.badRequest(
      "Attendance session must be OPEN to mark attendance.",
      {
        sessionId,
        status: session.status,
      },
    );
  }

  return session;
};

const resolveStudentEnrollment = async (session, studentId, enrollmentId) => {
  let enrollment = null;

  if (enrollmentId) {
    enrollment = await EnrollmentRepository.requireById(enrollmentId, {
      lean: true,
    });

    if (enrollment.student.toString() !== studentId.toString()) {
      throw ApiError.badRequest(
        "The provided enrollment does not belong to the student.",
        { studentId, enrollmentId },
      );
    }

    if (enrollment.course.toString() !== session.course.toString()) {
      throw ApiError.badRequest(
        "The provided enrollment is not for the session course.",
        { sessionId: session._id, enrollmentId },
      );
    }

    if (
      enrollment.academicTerm.toString() !== session.academicTerm.toString()
    ) {
      throw ApiError.badRequest(
        "The provided enrollment does not match the session academic term.",
        { sessionId: session._id, enrollmentId },
      );
    }

    if (enrollment.section.toUpperCase() !== session.section.toUpperCase()) {
      throw ApiError.badRequest(
        "The provided enrollment does not match the session section.",
        { sessionId: session._id, enrollmentId },
      );
    }
  } else {
    enrollment = await EnrollmentRepository.findOne({
      student: studentId,
      course: session.course,
      academicTerm: session.academicTerm,
      section: session.section,
      status: Enrollment.statuses.ENROLLED,
    });
  }

  if (!enrollment) {
    throw ApiError.badRequest(
      "Student is not enrolled in the course section for this session.",
      { studentId, sessionId: session._id },
    );
  }

  if (enrollment.status !== Enrollment.statuses.ENROLLED) {
    throw ApiError.badRequest(
      "Student enrollment is not active for this session.",
      { enrollmentId: enrollment._id, status: enrollment.status },
    );
  }

  return enrollment;
};

const validateLivenessAttempt = async ({
  livenessAttemptId,
  studentId,
  sessionId,
}) => {
  const attempt = await LivenessRepository.requireById(livenessAttemptId, {
    lean: true,
  });

  if (attempt.student.toString() !== studentId.toString()) {
    throw ApiError.badRequest(
      "Liveness attempt does not belong to the claimed student.",
      { studentId, livenessAttemptId },
    );
  }

  if (
    attempt.attendanceSession &&
    attempt.attendanceSession.toString() !== sessionId.toString()
  ) {
    throw ApiError.badRequest(
      "Liveness attempt does not belong to this attendance session.",
      { sessionId, livenessAttemptId },
    );
  }

  if (attempt.status !== LivenessAttempt.statuses.PASS) {
    throw ApiError.badRequest("Liveness verification failed.", {
      livenessAttemptId,
      status: attempt.status,
      score: attempt.score,
    });
  }

  return attempt;
};

const buildVerificationResult = async ({ session, studentId, record }) => {
  const Student = require("../models/Student.model");
  const student = await Student.findById(studentId).populate("user");
  if (!student || !student.user || !student.user.emailVerifiedAt) {
    throw ApiError.forbidden("Email verification is required to mark attendance.");
  }

  const verification = record.verification;
  const verificationResult = {
    status: "PASSED",
    failureReasons: [],
    auditTrail: [],
    enrollment: null,
    faceMatch: null,
    gps: null,
    liveness: null,
    session: {
      status: session.status,
      requiredStatus: AttendanceSession.statuses.OPEN,
      passed: true,
    },
  };

  const enrollment = await resolveStudentEnrollment(
    session,
    studentId,
    record.enrollment,
  );

  verificationResult.enrollment = {
    enrollmentId: enrollment._id,
    studentId: enrollment.student,
    courseId: enrollment.course,
    academicTermId: enrollment.academicTerm,
    section: enrollment.section,
    status: enrollment.status,
    passed: true,
  };
  verificationResult.auditTrail.push(
    buildAuditEntry("ENROLLMENT", true, {
      enrollmentId: enrollment._id,
    }),
  );

  const faceMatch = await FaceRecognitionService.matchFaceDescriptor({
    descriptor: verification.descriptor,
    image: verification.image,
    studentId,
  });

  const facePass = faceMatch.bestMatch.score >= FACE_MATCH_THRESHOLD;
  verificationResult.faceMatch = {
    ...faceMatch,
    passed: facePass,
    threshold: FACE_MATCH_THRESHOLD,
  };
  verificationResult.auditTrail.push(
    buildAuditEntry("FACE_RECOGNITION", facePass, {
      score: faceMatch.bestMatch.score,
      threshold: FACE_MATCH_THRESHOLD,
    }),
  );

  if (!facePass) {
    verificationResult.status = "FAILED";
    verificationResult.failureReasons.push("FACE_MATCH");
  }

  const gpsResult = await gpsService.verifyStudentLocation({
    studentId,
    latitude: verification.latitude,
    longitude: verification.longitude,
    geofenceId: verification.geofenceId,
    timetableId: verification.timetableId,
    facultyId: verification.facultyId,
  });

  const gpsPass = gpsResult.withinRadius;
  const allowedRadius = gpsResult.radiusMeters || env.attendance.gpsAllowedRadiusMeters || 80;
  verificationResult.gps = {
    ...gpsResult,
    passed: gpsPass,
    requiredDistanceMeters: allowedRadius,
  };
  verificationResult.auditTrail.push(
    buildAuditEntry("GPS_VERIFICATION", gpsPass, {
      distanceMeters: gpsResult.distanceMeters,
      withinRadius: gpsResult.withinRadius,
      allowedDistanceMeters: allowedRadius,
    }),
  );

  if (!gpsPass) {
    verificationResult.status = "FAILED";
    verificationResult.failureReasons.push("GPS_DISTANCE");
  }

  let livenessAttempt = null;
  try {
    livenessAttempt = await validateLivenessAttempt({
      livenessAttemptId: verification.livenessAttemptId,
      studentId,
      sessionId: session._id,
    });

    verificationResult.liveness = {
      attemptId: livenessAttempt._id,
      status: livenessAttempt.status,
      score: livenessAttempt.score,
      challengeType: livenessAttempt.challengeType,
      passed: true,
    };
    verificationResult.auditTrail.push(
      buildAuditEntry("LIVENESS_VERIFICATION", true, {
        attemptId: livenessAttempt._id,
        status: livenessAttempt.status,
      }),
    );
  } catch (err) {
    verificationResult.status = "FAILED";
    verificationResult.failureReasons.push("LIVENESS_FAILURE");
    verificationResult.liveness = {
      passed: false,
      message: err.message,
    };
    verificationResult.auditTrail.push(
      buildAuditEntry("LIVENESS_VERIFICATION", false, {
        message: err.message,
      }),
    );
  }

  if (verificationResult.failureReasons.length) {
    verificationResult.status = "FAILED";
    const socketService = require("../services/socket.service");
    const Student = require("../models/Student.model");
    const ProxyAttempt = require("../models/ProxyAttempt.model");

    for (const reason of verificationResult.failureReasons) {
      let detailsObj = {};
      if (reason === "FACE_MATCH") {
        detailsObj = { score: verificationResult.faceMatch?.bestMatch?.score, threshold: FACE_MATCH_THRESHOLD };
      } else if (reason === "GPS_DISTANCE") {
        detailsObj = { distanceMeters: verificationResult.gps?.distanceMeters, allowed: verificationResult.gps?.requiredDistanceMeters || 80 };
      } else if (reason === "LIVENESS_FAILURE") {
        detailsObj = { message: verificationResult.liveness?.message };
      }

      let attemptType = "FACE_MISMATCH";
      if (reason === "GPS_DISTANCE") attemptType = "GPS_DISTANCE";
      else if (reason === "LIVENESS_FAILURE") attemptType = "LIVENESS_FAILURE";

      await ProxyAttempt.create({
        student: studentId,
        attendanceSession: session._id,
        attemptType,
        details: detailsObj,
      }).catch(err => console.error("Failed to log proxy attempt:", err));
    }

    let failedPayload = {
      attendanceSession: session._id,
      student: studentId,
      status: "FAILED",
      recordedAt: new Date(),
      failureReasons: verificationResult.failureReasons,
      gps: verificationResult.gps,
      faceMatch: verificationResult.faceMatch,
    };

    Student.findById(studentId).populate("user").then((studentProfile) => {
      if (studentProfile) failedPayload.student = studentProfile;
      socketService.emitAttendanceFailed(failedPayload);
    }).catch(() => {
      socketService.emitAttendanceFailed(failedPayload);
    });

    throw ApiError.badRequest("Attendance verification failed.", {
      verificationResult,
    });
  }

  return verificationResult;
};

const normalizeAttendanceRecord = async (session, record, recordedBy) => {
  const baseRecord = {
    attendanceSession: session._id,
    student: record.student,
    enrollment: record.enrollment || null,
    status: record.status || AttendanceRecord.statuses.PRESENT,
    reason: record.reason || "",
    recordedBy: recordedBy || null,
    recordedAt: record.recordedAt ? new Date(record.recordedAt) : new Date(),
    metadata: record.metadata ? { ...record.metadata } : {},
  };

  if (record.verification) {
    const verificationResult = await buildVerificationResult({
      session,
      studentId: record.student,
      record,
    });

    return {
      ...baseRecord,
      enrollment: verificationResult.enrollment.enrollmentId,
      status: AttendanceRecord.statuses.PRESENT,
      metadata: {
        ...baseRecord.metadata,
        verificationResult,
      },
    };
  }

  if (!record.enrollment) {
    const enrollment = await resolveStudentEnrollment(session, record.student);
    baseRecord.enrollment = enrollment._id;
  }

  if (baseRecord.status === "ABSENT") {
    const odleaveService = require("./odleave.service");
    const hasOD = await odleaveService.hasApprovedOD(baseRecord.student, session.course, session.sessionDate);
    if (hasOD) {
      baseRecord.status = "ON_DUTY";
      baseRecord.reason = "Approved OD Leave exception applied";
    }
  }

  return baseRecord;
};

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

  let session;
  try {
    session = await verifyOpenSession(sessionId);
  } catch (error) {
    const ProxyAttempt = require("../models/ProxyAttempt.model");
    if (records[0] && records[0].student) {
      await ProxyAttempt.create({
        student: records[0].student,
        attendanceSession: sessionId,
        attemptType: "SESSION_CLOSED",
        details: { message: error.message },
      }).catch(err => console.error("Failed to log session closed proxy attempt:", err));
    }
    throw error;
  }

  const normalizedRecords = await Promise.all(
    records.map((record) =>
      normalizeAttendanceRecord(session, record, recordedBy),
    ),
  );

  const createdRecords = await AttendanceRepository.insertMany(normalizedRecords, { ordered: false });

  // Broadcast socket events
  const socketService = require("../services/socket.service");
  if (Array.isArray(createdRecords)) {
    for (const record of createdRecords) {
      try {
        const populatedRecord = await AttendanceRecord.findById(record._id)
          .populate({
            path: "student",
            populate: { path: "user" }
          });
        if (populatedRecord) {
          socketService.emitAttendanceCreated(populatedRecord);
        } else {
          socketService.emitAttendanceCreated(record);
        }
      } catch (err) {
        socketService.emitAttendanceCreated(record);
      }
    }
  }

  return createdRecords;
};

const getAttendanceRecordById = async (id) => {
  return AttendanceRepository.requireById(id, { lean: true });
};

const updateAttendanceRecord = async (id, payload, userId) => {
  const record = await AttendanceRecord.findById(id);
  if (!record) {
    throw ApiError.notFound("Attendance record not found");
  }

  if (payload.status) {
    record.status = payload.status;
  }
  if (payload.reason !== undefined) {
    record.reason = payload.reason;
  }
  record.recordedBy = userId;
  record.recordedAt = new Date();

  await record.save();
  return record;
};

module.exports = {
  listAttendanceRecords,
  createAttendanceRecords,
  getAttendanceRecordById,
  updateAttendanceRecord,
};
