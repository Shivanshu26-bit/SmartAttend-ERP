const AuditLog = require("../models/AuditLog.model");
const logger = require("../utils/logger");

/**
 * Log an administrative or security event to the AuditLog collection.
 * Can automatically extract request context details if 'req' is provided.
 */
const logEvent = async ({
  req = null,
  actorId = null,
  actorRole = null,
  actorEmail = null,
  action,
  entityType,
  entityId = null,
  status = "SUCCESS",
  message = "",
  before = undefined,
  after = undefined,
  metadata = undefined,
  createdBySystem = false,
}) => {
  try {
    const payload = {
      action,
      entityType,
      entityId,
      status,
      message: message.slice(0, 500),
      before,
      after,
      metadata,
      createdBySystem,
    };

    // Extract details from request object if available
    if (req) {
      payload.actor = actorId || req.user?.id || req.user?._id;
      payload.actorRole = actorRole || req.user?.role;
      payload.actorEmail = actorEmail || req.user?.email;
      payload.requestId = req.requestId;
      payload.ipAddress = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress;
      payload.userAgent = req.headers["user-agent"];
    } else {
      payload.actor = actorId;
      payload.actorRole = actorRole;
      payload.actorEmail = actorEmail;
    }

    await AuditLog.create(payload);
  } catch (error) {
    logger.error("Failed to write audit log:", {
      message: error.message,
      action,
      entityType,
      entityId,
    });
  }
};

module.exports = {
  logEvent,
};
