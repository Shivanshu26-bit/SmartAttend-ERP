const mongoose = require("mongoose");
const dns = require("dns");
const env = require("./env");
const logger = require("../utils/logger");

// Set custom DNS servers to fix MongoDB Atlas DNS resolution on Windows
dns.setServers(["8.8.8.8", "8.8.4.4"]);

let connectionPromise = null;

const redactMongoUri = (uri) => {
  if (!uri) {
    return "";
  }

  return uri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:***@");
};

const getConnectionOptions = () => ({
  dbName: env.mongo.dbName,
  maxPoolSize: env.mongo.maxPoolSize,
  serverSelectionTimeoutMS: env.mongo.serverSelectionTimeoutMS,
  socketTimeoutMS: env.mongo.socketTimeoutMS,
  autoIndex: !env.isProduction,
  retryWrites: true
});

const registerConnectionEvents = () => {
  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connection established", {
      dbName: mongoose.connection.name,
      host: mongoose.connection.host
    });
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB connection disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    logger.info("MongoDB connection re-established");
  });

  mongoose.connection.on("error", (error) => {
    logger.error("MongoDB connection error", {
      message: error.message,
      stack: error.stack
    });
  });
};

registerConnectionEvents();
mongoose.set("strictQuery", true);

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    await connectionPromise;
    return mongoose.connection;
  }

  logger.info("Connecting to MongoDB", {
    uri: redactMongoUri(env.mongo.uri),
    dbName: env.mongo.dbName
  });

  connectionPromise = mongoose.connect(env.mongo.uri, getConnectionOptions());

  try {
    await connectionPromise;
    const fs = require("fs");
    const path = require("path");
    const modelsDir = path.join(__dirname, "../models");
    if (fs.existsSync(modelsDir)) {
      const files = fs.readdirSync(modelsDir);
      for (const file of files) {
        if (file.endsWith(".model.js")) {
          require(path.join(modelsDir, file));
        }
      }
      logger.info(`Preloaded ${files.filter(f => f.endsWith(".model.js")).length} Mongoose models`);
    }
    return mongoose.connection;
  } catch (error) {
    connectionPromise = null;
    logger.error("MongoDB connection failed", {
      message: error.message,
      stack: error.stack
    });
    throw error;
  }
};

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  connectionPromise = null;
  logger.info("MongoDB connection closed");
};

const getConnectionState = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };

  return {
    code: mongoose.connection.readyState,
    status: states[mongoose.connection.readyState] || "unknown",
    dbName: mongoose.connection.name || env.mongo.dbName,
    host: mongoose.connection.host || null
  };
};

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getConnectionState,
  isDatabaseConnected: () => mongoose.connection.readyState === 1
};
