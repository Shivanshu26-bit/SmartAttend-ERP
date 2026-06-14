const { Server } = require("socket.io");
const jwtConfig = require("../config/jwt");
const User = require("../models/User.model");
const logger = require("../utils/logger");
const env = require("../config/env");

let io = null;

const initSocket = (httpServer) => {
  if (io) return io;

  logger.info("Initializing Socket.io server...");
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || env.appUrl || "*",
      methods: ["GET", "POST"],
    },
  });

  if (process.env.REDIS_URL || env.redisUrl) {
    try {
      const { createClient } = require("redis");
      const { createAdapter } = require("@socket.io/redis-adapter");
      
      const pubClient = createClient({ url: process.env.REDIS_URL || env.redisUrl });
      const subClient = pubClient.duplicate();
      
      Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
        io.adapter(createAdapter(pubClient, subClient));
        logger.info("Socket.io Redis adapter connected successfully.");
      }).catch(err => {
        logger.error("Failed to connect Socket.io Redis adapter:", err);
      });
    } catch (err) {
      logger.warn("Redis client libraries not installed. Skipping socket Redis adapter.");
    }
  }

  // JWT Authentication Middleware for Sockets
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error("Authentication error: Token missing"));
      }

      // Verify token
      const decoded = jwtConfig.verifyAccessToken(token);
      if (!decoded) {
        return next(new Error("Authentication error: Invalid token"));
      }

      // Find user
      const user = await User.findById(decoded.userId || decoded.id);
      if (!user || user.status !== User.statuses.ACTIVE) {
        return next(new Error("Authentication error: User inactive or not found"));
      }

      // Attach user to socket
      socket.user = user;
      next();
    } catch (error) {
      logger.error("Socket authentication failed:", error);
      next(new Error("Authentication error: " + error.message));
    }
  });

  io.on("connection", (socket) => {
    logger.info(`Socket connected: ${socket.id} (User: ${socket.user?.email || "Unknown"})`);

    // Let clients join rooms for specific sessions (optional but highly recommended for scaling)
    socket.on("join-session", (sessionId) => {
      socket.join(`session:${sessionId}`);
      logger.info(`Socket ${socket.id} joined room session:${sessionId}`);
    });

    socket.on("leave-session", (sessionId) => {
      socket.leave(`session:${sessionId}`);
      logger.info(`Socket ${socket.id} left room session:${sessionId}`);
    });

    socket.on("disconnect", () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.io has not been initialized!");
  }
  return io;
};

// Event Emitters
const emitAttendanceCreated = (record) => {
  try {
    const serverIo = getIO();
    // Broadcast to the specific session room and generally
    const sessionId = record.attendanceSession?._id || record.attendanceSession;
    if (sessionId) {
      serverIo.to(`session:${sessionId}`).emit("attendance:created", record);
    }
    serverIo.emit("attendance:created", record);
    logger.info(`[Socket] Broadcasted attendance:created for session ${sessionId}`);
  } catch (error) {
    logger.error("Failed to emit attendance:created event:", error);
  }
};

const emitSessionOpened = (session) => {
  try {
    const serverIo = getIO();
    serverIo.emit("session:opened", session);
    logger.info(`[Socket] Broadcasted session:opened for session ${session._id}`);
  } catch (error) {
    logger.error("Failed to emit session:opened event:", error);
  }
};

const emitSessionClosed = (session) => {
  try {
    const serverIo = getIO();
    const sessionId = session._id;
    serverIo.to(`session:${sessionId}`).emit("session:closed", session);
    serverIo.emit("session:closed", session);
    logger.info(`[Socket] Broadcasted session:closed for session ${sessionId}`);
  } catch (error) {
    logger.error("Failed to emit session:closed event:", error);
  }
};

const emitSessionCancelled = (session) => {
  try {
    const serverIo = getIO();
    const sessionId = session._id;
    serverIo.to(`session:${sessionId}`).emit("session:cancelled", session);
    serverIo.emit("session:cancelled", session);
    logger.info(`[Socket] Broadcasted session:cancelled for session ${sessionId}`);
  } catch (error) {
    logger.error("Failed to emit session:cancelled event:", error);
  }
};

const emitAttendanceFailed = (record) => {
  try {
    const serverIo = getIO();
    const sessionId = record.attendanceSession;
    if (sessionId) {
      serverIo.to(`session:${sessionId}`).emit("attendance:failed", record);
    }
    serverIo.emit("attendance:failed", record);
    logger.info(`[Socket] Broadcasted attendance:failed for session ${sessionId}`);
  } catch (error) {
    logger.error("Failed to emit attendance:failed event:", error);
  }
};

module.exports = {
  initSocket,
  getIO,
  emitAttendanceCreated,
  emitSessionOpened,
  emitSessionClosed,
  emitSessionCancelled,
  emitAttendanceFailed,
};
