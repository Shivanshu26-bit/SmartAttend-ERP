const http = require("http");
const app = require("./app");
const env = require("./config/env");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const logger = require("./utils/logger");

let server;
let shuttingDown = false;

const startServer = async () => {
  try {
    await connectDatabase();
  } catch (error) {
    logger.warn("Database connection failed. Starting API server in Failsafe Demo Mode!");
  }

  // Initialize auto-close job
  const { startAttendanceAutoCloseJob } = require("./jobs/attendanceAutoClose.job");
  startAttendanceAutoCloseJob();

  server = http.createServer(app);

  // Initialize socket.io server
  const { initSocket } = require("./services/socket.service");
  initSocket(server);

  server.listen(env.port, env.host, () => {
    logger.info(`${env.appName} API server started`, {
      environment: env.nodeEnv,
      host: env.host,
      port: env.port,
      apiPrefix: env.apiPrefix
    });
  });

  server.on("error", (error) => {
    if (error.syscall !== "listen") {
      throw error;
    }

    const bind = `${env.host}:${env.port}`;

    if (error.code === "EACCES") {
      logger.error(`${bind} requires elevated privileges`);
      process.exit(1);
    }

    if (error.code === "EADDRINUSE") {
      logger.error(`${bind} is already in use`);
      process.exit(1);
    }

    throw error;
  });
};

const shutdown = async (signal) => {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  logger.info(`Received ${signal}. Starting graceful shutdown.`);

  const timeout = setTimeout(() => {
    logger.error("Graceful shutdown timed out");
    process.exit(1);
  }, 30000);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }

    await disconnectDatabase();
    clearTimeout(timeout);
    logger.info("Graceful shutdown complete");
    process.exit(0);
  } catch (error) {
    clearTimeout(timeout);
    logger.error("Graceful shutdown failed", {
      message: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection", {
    message: reason && reason.message ? reason.message : String(reason),
    stack: reason && reason.stack
  });
  shutdown("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", {
    message: error.message,
    stack: error.stack
  });
  process.exit(1);
});

startServer().catch((error) => {
  logger.error("Server startup failed", {
    message: error.message,
    stack: error.stack
  });
  process.exit(1);
});
