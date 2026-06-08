const sessionService = require("../services/session.service");
const ApiResponse = require("../utils/ApiResponse");
const { logEvent } = require("../services/audit.service");

const listSessions = async (req, res, next) => {
  try {
    const result = await sessionService.listSessions(req.query);
    ApiResponse.paginated(
      res,
      result.items,
      result.pagination,
      "Attendance sessions loaded successfully",
    );
  } catch (error) {
    next(error);
  }
};

const createSession = async (req, res, next) => {
  try {
    const session = await sessionService.createSession(req.body, req.user?.id);
    await logEvent({
      req,
      action: "session.create",
      entityType: "AttendanceSession",
      entityId: session._id,
      message: `Attendance session created for course ${session.course || ""}`,
    });
    ApiResponse.created(
      res,
      session,
      "Attendance session created successfully",
    );
  } catch (error) {
    next(error);
  }
};

const getSessionById = async (req, res, next) => {
  try {
    const session = await sessionService.getSessionById(req.params.id);
    ApiResponse.ok(res, session, "Attendance session loaded successfully");
  } catch (error) {
    next(error);
  }
};

const updateSession = async (req, res, next) => {
  try {
    const session = await sessionService.updateSession(req.params.id, req.body);
    await logEvent({
      req,
      action: "session.update",
      entityType: "AttendanceSession",
      entityId: session._id,
      message: "Attendance session details updated",
    });
    ApiResponse.ok(res, session, "Attendance session updated successfully");
  } catch (error) {
    next(error);
  }
};

const openSession = async (req, res, next) => {
  try {
    const session = await sessionService.openSession(req.params.id);
    await logEvent({
      req,
      action: "session.open",
      entityType: "AttendanceSession",
      entityId: session._id,
      message: "Attendance session opened",
    });
    ApiResponse.ok(res, session, "Attendance session opened successfully");
  } catch (error) {
    next(error);
  }
};

const closeSession = async (req, res, next) => {
  try {
    const session = await sessionService.closeSession(req.params.id);
    await logEvent({
      req,
      action: "session.close",
      entityType: "AttendanceSession",
      entityId: session._id,
      message: "Attendance session closed",
    });
    ApiResponse.ok(res, session, "Attendance session closed successfully");
  } catch (error) {
    next(error);
  }
};

const cancelSession = async (req, res, next) => {
  try {
    const session = await sessionService.cancelSession(req.params.id);
    await logEvent({
      req,
      action: "session.cancel",
      entityType: "AttendanceSession",
      entityId: session._id,
      message: "Attendance session cancelled",
    });
    ApiResponse.ok(res, session, "Attendance session cancelled successfully");
  } catch (error) {
    next(error);
  }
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
