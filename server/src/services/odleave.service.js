const ODLeaveRepository = require("../repositories/odleave.repository");
const ODLeave = require("../models/ODLeave.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const submitODRequest = async (studentId, payload) => {
  const { course, startDate, endDate, reason, supportingDocument } = payload;
  
  if (new Date(startDate) > new Date(endDate)) {
    throw ApiError.badRequest("Start date cannot be after end date.");
  }

  // Validate base64 supporting document
  if (supportingDocument) {
    const matches = supportingDocument.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      throw ApiError.badRequest("Invalid supporting document format. Must be a valid base64 data URI.");
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, "base64");

    // Enforce 5MB limit
    if (buffer.length > 5 * 1024 * 1024) {
      throw ApiError.badRequest("Supporting document file size exceeds the 5MB limit.");
    }

    // Enforce MIME types
    const allowedMimeTypes = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
    if (!allowedMimeTypes.includes(mimeType)) {
      throw ApiError.badRequest(`Unsupported supporting document type: ${mimeType}. Allowed types: PDF, PNG, JPG`);
    }

    // Validate magic numbers/signatures
    const { validateFileSignature } = require("../controllers/upload.controller");
    if (!validateFileSignature(buffer, mimeType)) {
      throw ApiError.badRequest("File content validation failed. The document signature does not match its type.");
    }
  }

  const odLeave = await ODLeaveRepository.create({
    student: studentId,
    course,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    reason,
    supportingDocument: supportingDocument || "",
    status: "PENDING",
  });

  logger.info(`OD Request submitted by student ${studentId} for course ${course}`);
  return odLeave;
};

const actionODRequest = async (id, status, actionedByUserId, coordinatorComment) => {
  if (!["APPROVED", "REJECTED"].includes(status)) {
    throw ApiError.badRequest("Invalid action status. Must be APPROVED or REJECTED.");
  }

  const odLeave = await ODLeaveRepository.requireById(id);
  if (odLeave.status !== "PENDING") {
    throw ApiError.badRequest("This request has already been actioned.");
  }

  odLeave.status = status;
  odLeave.approvedBy = actionedByUserId;
  odLeave.actionedAt = new Date();
  odLeave.comments.push({
    user: actionedByUserId,
    comment: `${status} by coordinator. Notes: ${coordinatorComment || "None"}`,
  });

  await odLeave.save();

  // Notify student
  try {
    const Student = require("../models/Student.model");
    const studentProfile = await Student.findById(odLeave.student);
    if (studentProfile) {
      const notificationService = require("./notification.service");
      await notificationService.createNotification({
        recipientId: studentProfile.user,
        title: `OD Request ${status}`,
        message: `Your OD Leave Request for course has been ${status.toLowerCase()}. Notes: ${coordinatorComment || "None"}`,
        type: "ALERT",
      });
    }
  } catch (err) {
    logger.error("Failed to notify student of OD leave action:", err);
  }

  // If approved, retroactively update matching attendance records to ON_LEAVE
  if (status === "APPROVED") {
    await applyODToAttendanceRecords(odLeave, actionedByUserId);
  }

  logger.info(`OD Request ${id} actioned: ${status}`);
  return odLeave;
};

const adminOverrideODRequest = async (id, status, adminUserId, adminComment) => {
  if (!["APPROVED", "REJECTED"].includes(status)) {
    throw ApiError.badRequest("Invalid override status. Must be APPROVED or REJECTED.");
  }

  const odLeave = await ODLeaveRepository.requireById(id);
  const oldStatus = odLeave.status;
  
  odLeave.status = status;
  odLeave.approvedBy = adminUserId;
  odLeave.actionedAt = new Date();
  odLeave.comments.push({
    user: adminUserId,
    comment: `ADMIN OVERRIDE from ${oldStatus} to ${status}. Notes: ${adminComment || "None"}`,
  });

  await odLeave.save();

  // Notify student
  try {
    const Student = require("../models/Student.model");
    const studentProfile = await Student.findById(odLeave.student);
    if (studentProfile) {
      const notificationService = require("./notification.service");
      await notificationService.createNotification({
        recipientId: studentProfile.user,
        title: `OD Request Overridden: ${status}`,
        message: `Your OD Leave Request has been overridden by Admin to ${status.toLowerCase()}. Notes: ${adminComment || "None"}`,
        type: "ALERT",
      });
    }
  } catch (err) {
    logger.error("Failed to notify student of OD leave override:", err);
  }

  // Update attendance records based on the new override status
  if (status === "APPROVED") {
    await applyODToAttendanceRecords(odLeave, adminUserId);
  } else if (status === "REJECTED" && oldStatus === "APPROVED") {
    // Revert matching ON_LEAVE records back to ABSENT
    await revertODFromAttendanceRecords(odLeave);
  }

  logger.info(`OD Request ${id} overridden by Admin to: ${status}`);
  return odLeave;
};

// Helper: apply OD to matching attendance records
const applyODToAttendanceRecords = async (odLeave, actionedByUserId) => {
  try {
    const sessions = await AttendanceSession.find({
      course: odLeave.course,
      sessionDate: {
        $gte: odLeave.startDate,
        $lte: odLeave.endDate,
      },
      isDeleted: false,
    });

    for (const s of sessions) {
      await AttendanceRecord.findOneAndUpdate(
        {
          attendanceSession: s._id,
          student: odLeave.student,
        },
        {
          $set: {
            status: "ON_LEAVE",
            recordedBy: actionedByUserId,
            reason: `Approved OD Leave request: ${odLeave.reason}`,
          },
        },
        { upsert: true, new: true }
      );
    }
  } catch (error) {
    logger.error("Failed to apply OD approvals to attendance records:", error);
  }
};

// Helper: revert matching ON_LEAVE records back to ABSENT
const revertODFromAttendanceRecords = async (odLeave) => {
  try {
    const sessions = await AttendanceSession.find({
      course: odLeave.course,
      sessionDate: {
        $gte: odLeave.startDate,
        $lte: odLeave.endDate,
      },
      isDeleted: false,
    });

    const sessionIds = sessions.map((s) => s._id);
    await AttendanceRecord.updateMany(
      {
        attendanceSession: { $in: sessionIds },
        student: odLeave.student,
        status: "ON_LEAVE",
      },
      {
        $set: {
          status: "ABSENT",
          reason: "OD Leave request revoked/rejected",
        },
      }
    );
  } catch (error) {
    logger.error("Failed to revert OD approvals from attendance records:", error);
  }
};

const hasApprovedOD = async (studentId, courseId, date) => {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const count = await ODLeave.countDocuments({
    student: studentId,
    course: courseId,
    status: "APPROVED",
    startDate: { $lte: endOfDay },
    endDate: { $gte: startOfDay },
    isDeleted: false,
  });

  return count > 0;
};

const listODRequests = async (filter = {}, query = {}) => {
  const limit = Number(query.limit) || 20;
  const page = Number(query.page) || 1;
  const skip = (page - 1) * limit;

  const result = await ODLeaveRepository.search(filter, {
    skip,
    limit,
    populate: [
      { path: "student", populate: { path: "user" } },
      { path: "course" },
      { path: "approvedBy" },
      { path: "comments.user" }
    ],
  });

  return result;
};

const getODRequestById = async (id) => {
  return ODLeaveRepository.findById(id, {
    populate: [
      { path: "student", populate: { path: "user" } },
      { path: "course" },
      { path: "approvedBy" },
      { path: "comments.user" }
    ]
  });
};

module.exports = {
  submitODRequest,
  actionODRequest,
  adminOverrideODRequest,
  hasApprovedOD,
  listODRequests,
  getODRequestById,
};
