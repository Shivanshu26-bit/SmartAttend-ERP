const ODLeaveRepository = require("../repositories/odleave.repository");
const ODLeave = require("../models/ODLeave.model");
const AttendanceSession = require("../models/AttendanceSession.model");
const AttendanceRecord = require("../models/AttendanceRecord.model");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const submitODRequest = async (studentId, payload) => {
  const { course, academicEvent, startDate, endDate, reason, proofUrl, invitationUrl, certificateUrl } = payload;
  
  if (new Date(startDate) > new Date(endDate)) {
    throw ApiError.badRequest("Start date cannot be after end date.");
  }

  const Student = require("../models/Student.model");
  const studentProfile = await Student.findById(studentId)
    .populate("user")
    .populate("department");
  if (!studentProfile) {
    throw ApiError.badRequest("Student profile not found.");
  }

  // Detect timetable clashes and affected lectures
  const getDaysOfWeekInRange = (start, end) => {
    const days = [];
    const curr = new Date(start);
    const stop = new Date(end);
    let count = 0;
    while (curr <= stop && count < 14) {
      const dayNames = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
      const name = dayNames[curr.getDay()];
      if (!days.includes(name)) {
        days.push(name);
      }
      curr.setDate(curr.getDate() + 1);
      count++;
    }
    return days;
  };

  const daysOfWeek = getDaysOfWeekInRange(startDate, endDate);
  const Timetable = require("../models/Timetable.model");
  const timetableEntries = await Timetable.find({
    department: studentProfile.department,
    program: studentProfile.program,
    section: studentProfile.section,
    semester: studentProfile.currentSemester,
    dayOfWeek: { $in: daysOfWeek },
    status: "ACTIVE",
    isDeleted: false,
  }).populate("course");

  const affectedLectures = timetableEntries.map(entry => ({
    course: entry.course?._id || entry.course,
    startTime: entry.startTime,
    endTime: entry.endTime,
    dayOfWeek: entry.dayOfWeek,
    room: entry.room,
  }));

  const odLeave = await ODLeaveRepository.create({
    student: studentId,
    course: course || null,
    academicEvent: academicEvent || null,
    studentName: studentProfile.user ? (studentProfile.user.firstName + " " + studentProfile.user.lastName) : "",
    rollNumber: studentProfile.rollNumber || "",
    departmentName: studentProfile.department ? studentProfile.department.name : "",
    semester: String(studentProfile.currentSemester || ""),
    section: studentProfile.section || "",
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    reason,
    proofUrl: proofUrl || "",
    invitationUrl: invitationUrl || "",
    certificateUrl: certificateUrl || "",
    affectedLectures,
    status: "PENDING",
  });

  logger.info(`Academic Event & Leave Request submitted by student ${studentId} with ${affectedLectures.length} clash(es) detected.`);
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

  if (status === "REJECTED" && (!coordinatorComment || coordinatorComment.trim() === "None" || coordinatorComment.trim() === "")) {
    throw ApiError.badRequest("A rejection reason/comment is mandatory when rejecting a leave request.");
  }

  odLeave.status = status;
  odLeave.approvedBy = actionedByUserId;
  odLeave.actionedAt = new Date();
  if (status === "REJECTED") {
    odLeave.rejectionReason = coordinatorComment;
  }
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
            status: "ON_DUTY",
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

// Helper: revert matching ON_DUTY records back to ABSENT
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
        status: "ON_DUTY",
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
      { path: "academicEvent" },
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
      { path: "academicEvent" },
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
