const AttendanceSession = require("../models/AttendanceSession.model");
const env = require("../config/env");
const logger = require("../utils/logger");

const checkAndCloseExpiredSessions = async () => {
  logger.info("Auto-close job tick: Checking for expired attendance sessions...");
  try {
    const now = new Date();
    
    // Fetch all open, non-deleted sessions
    const openSessions = await AttendanceSession.find({
      status: AttendanceSession.statuses.OPEN,
      isDeleted: false
    });

    let closedCount = 0;
    for (const session of openSessions) {
      if (!session.sessionDate || !session.endTime) continue;

      const [hours, minutes] = session.endTime.split(":").map(Number);
      const sessionEnd = new Date(session.sessionDate);
      sessionEnd.setHours(hours, minutes, 0, 0);

      if (now > sessionEnd) {
        // Atomic update to prevent duplicate/concurrent closures
        const result = await AttendanceSession.updateOne(
          { _id: session._id, status: AttendanceSession.statuses.OPEN },
          {
            $set: {
              status: AttendanceSession.statuses.CLOSED,
              closedAt: now
            }
          }
        );

        if (result.modifiedCount > 0) {
          closedCount++;
          logger.info(`[Auto-Close Job] Automatically closed expired session ${session._id} for course ${session.course}`);
        }
      }
    }

    if (closedCount > 0) {
      logger.info(`[Auto-Close Job] Successfully closed ${closedCount} expired session(s).`);
    }
  } catch (error) {
    logger.error("[Auto-Close Job] Error occurred during run:", error);
  }
};

const startAttendanceAutoCloseJob = () => {
  const intervalMs = env.jobs?.autoCloseIntervalMs || 60000; // default to 1 minute
  logger.info(`[Auto-Close Job] Starting background auto-close scheduler. Interval: ${intervalMs}ms`);
  
  // Run immediately on startup
  checkAndCloseExpiredSessions();

  // Run on interval
  const timer = setInterval(checkAndCloseExpiredSessions, intervalMs);

  return () => {
    logger.info("[Auto-Close Job] Stopping auto-close scheduler.");
    clearInterval(timer);
  };
};

module.exports = {
  checkAndCloseExpiredSessions,
  startAttendanceAutoCloseJob
};
