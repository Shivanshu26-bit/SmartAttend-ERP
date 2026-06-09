const fs = require("fs");
const path = require("path");
const winston = require("winston");

const nodeEnv = process.env.NODE_ENV || "development";
const logLevel = process.env.LOG_LEVEL || (nodeEnv === "production" ? "info" : "debug");
const logDir = process.env.LOG_DIR || path.resolve(process.cwd(), "logs");
const logToFile = String(process.env.LOG_TO_FILE || "true").toLowerCase() !== "false";

const redactValue = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item));
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const clone = { ...value };
  const sensitiveKeys = ["password", "token", "secret", "authorization", "cookie", "apiKey", "accessSecret", "refreshSecret", "descriptor", "face"];

  for (const key of Object.keys(clone)) {
    const lower = key.toLowerCase();

    if (sensitiveKeys.some((sensitiveKey) => lower.includes(sensitiveKey.toLowerCase()))) {
      clone[key] = "[REDACTED]";
    } else if (clone[key] && typeof clone[key] === "object") {
      clone[key] = redactValue(clone[key]);
    }
  }

  return clone;
};

const redactFormat = winston.format((info) => {
  for (const key of Object.keys(info)) {
    if (!["level", "message", "timestamp"].includes(key)) {
      info[key] = redactValue(info[key]);
    }
  }

  return info;
});

const formats = [
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  redactFormat()
];

if (nodeEnv === "production") {
  formats.push(winston.format.json());
} else {
  formats.push(
    winston.format.colorize(),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      const metadata = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
      return `${timestamp} ${level}: ${message}${metadata}`;
    })
  );
}

const transports = [
  new winston.transports.Console({
    handleExceptions: true
  })
];

if (logToFile && nodeEnv !== "test") {
  fs.mkdirSync(logDir, { recursive: true });
  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, "error.log"),
      level: "error",
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5
    }),
    new winston.transports.File({
      filename: path.join(logDir, "combined.log"),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 10
    })
  );
}

const logger = winston.createLogger({
  level: logLevel,
  levels: winston.config.npm.levels,
  format: winston.format.combine(...formats),
  defaultMeta: {
    service: "smartattend-erp"
  },
  transports,
  exitOnError: false,
  silent: nodeEnv === "test" && process.env.ENABLE_TEST_LOGS !== "true"
});

logger.stream = {
  write(message) {
    logger.http(message.trim());
  }
};

module.exports = logger;
