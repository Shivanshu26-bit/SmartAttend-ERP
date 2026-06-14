const SessionRepository = require("../repositories/session.repository");
const ApiError = require("../utils/ApiError");
const AttendanceSession = require("../models/AttendanceSession.model");

const Enrollment = require("../models/Enrollment.model");
const Course = require("../models/Course.model");
const notificationService = require("./notification.service");
const logger = require("../utils/logger");

const normalizePaginationOptions = (query) => ({
  page: Number(query.page) || 1,
  limit: Math.min(Math.max(Number(query.limit) || 20, 1), 100),
  sort: query.sort || "sessionDate",
  lean: true,
});

const listSessions = async (query) => {
  const filter = {};

  if (query.academicTerm) {
    filter.academicTerm = query.academicTerm;
  }

  if (query.course) {
    filter.course = query.course;
  }

  if (query.faculty) {
    filter.faculty = query.faculty;
  }

  if (query.section) {
    filter.section = query.section;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.sessionDateFrom || query.sessionDateTo) {
    filter.sessionDate = {};

    if (query.sessionDateFrom) {
      filter.sessionDate.$gte = new Date(query.sessionDateFrom);
    }

    if (query.sessionDateTo) {
      filter.sessionDate.$lte = new Date(query.sessionDateTo);
    }
  }

  const options = normalizePaginationOptions(query);

  if (query.search) {
    filter.$text = { $search: query.search };
    options.sort = { score: { $meta: "textScore" } };
  }

  return SessionRepository.paginate(filter, options);
};

const createSession = async (payload, userId) => {
  const sessionData = {
    ...payload,
    createdBy: userId || null,
    status: payload.status || AttendanceSession.statuses.SCHEDULED,
  };

  const session = await SessionRepository.create(sessionData);

  // Trigger notifications asynchronously
  (async () => {
    try {
      const courseRec = await Course.findById(session.course);
      const courseName = courseRec ? (courseRec.title || courseRec.name) : "Scheduled Course";

      const enrollments = await Enrollment.find({
        course: session.course,
        academicTerm: session.academicTerm,
        section: session.section,
        status: "ENROLLED",
        isDeleted: false
      }).populate({
        path: "student",
        populate: { path: "user" }
      });

      const sessionDetails = {
        date: session.sessionDate ? new Date(session.sessionDate).toLocaleDateString() : "TBD",
        startTime: session.startTime,
        endTime: session.endTime,
        type: session.sessionType,
        location: session.location,
      };

      for (const enrollment of enrollments) {
        if (enrollment.student) {
          await notificationService.sendSessionCreated(enrollment.student, courseName, sessionDetails);
        }
      }
    } catch (err) {
      logger.error("Failed to send session creation notifications:", err);
    }
  })();

  return session;
};

const getSessionById = async (id) => {
  return SessionRepository.requireById(id, { lean: true });
};

const updateSession = async (id, update) => {
  return SessionRepository.requireUpdateById(id, update, {
    new: true,
    runValidators: true,
    context: "query",
    lean: true,
  });
};

const openSession = async (id) => {
  const session = await SessionRepository.requireById(id);

  if (
    ![
      AttendanceSession.statuses.SCHEDULED,
      AttendanceSession.statuses.DRAFT,
    ].includes(session.status)
  ) {
    throw ApiError.badRequest(
      "Only scheduled or draft sessions can be opened.",
    );
  }

  const updatedSession = await SessionRepository.requireUpdateById(
    id,
    {
      status: AttendanceSession.statuses.OPEN,
      openedAt: new Date(),
    },
    {
      new: true,
      runValidators: true,
      context: "query",
      lean: true,
    },
  );

  const socketService = require("./socket.service");
  socketService.emitSessionOpened(updatedSession);

  return updatedSession;
};

const closeSession = async (id) => {
  const session = await SessionRepository.requireById(id);

  if (session.status !== AttendanceSession.statuses.OPEN) {
    throw ApiError.badRequest("Only open sessions can be closed.");
  }

  const updatedSession = await SessionRepository.requireUpdateById(
    id,
    {
      status: AttendanceSession.statuses.CLOSED,
      closedAt: new Date(),
    },
    {
      new: true,
      runValidators: true,
      context: "query",
      lean: true,
    },
  );

  const socketService = require("./socket.service");
  socketService.emitSessionClosed(updatedSession);

  return updatedSession;
};

const cancelSession = async (id) => {
  const session = await SessionRepository.requireById(id);

  if (
    [
      AttendanceSession.statuses.CLOSED,
      AttendanceSession.statuses.CANCELLED,
    ].includes(session.status)
  ) {
    throw ApiError.badRequest("This session cannot be cancelled.");
  }

  const updatedSession = await SessionRepository.requireUpdateById(
    id,
    {
      status: AttendanceSession.statuses.CANCELLED,
      canceledAt: new Date(),
    },
    {
      new: true,
      runValidators: true,
      context: "query",
      lean: true,
    },
  );

  const socketService = require("./socket.service");
  socketService.emitSessionCancelled(updatedSession);

  return updatedSession;
};

module.exports = {
  listSessions,
  createSession,
  getSessionById,
  updateSession,
  openSession,
  closeSession,
  cancelSession,
};
