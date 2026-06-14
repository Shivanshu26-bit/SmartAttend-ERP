const compression = require("compression");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const crypto = require("crypto");
const express = require("express");
const mongoSanitize = require("express-mongo-sanitize");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const hpp = require("hpp");
const morgan = require("morgan");
const xssClean = require("xss-clean");

const env = require("./config/env");
const { corsOptions } = require("./config/cors");
const { getConnectionState } = require("./config/database");
const ApiError = require("./utils/ApiError");
const ApiResponse = require("./utils/ApiResponse");
const logger = require("./utils/logger");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", env.trustProxy);

app.use((req, res, next) => {
  req.requestId = req.headers["x-request-id"] || cryptoRandomId();
  res.setHeader("X-Request-Id", req.requestId);
  next();
});

app.use(
  helmet({
    contentSecurityPolicy: env.isProduction ? undefined : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: {
      policy: "cross-origin"
    }
  })
);

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

const strictLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication or verification attempts. Please try again in 1 minute."
  }
});

app.use(`${env.apiPrefix}/auth/login`, strictLimiter);
app.use(`${env.apiPrefix}/face/match`, strictLimiter);
app.use(`${env.apiPrefix}/gps/verify`, strictLimiter);
app.use(apiLimiter);

app.use(
  morgan("combined", {
    stream: logger.stream,
    skip: () => env.isTest
  })
);

app.use(compression());
app.use(express.json({ limit: env.jsonLimit }));
app.use(express.urlencoded({ extended: true, limit: env.urlEncodedLimit }));
app.use(cookieParser(env.cookieSecret));
app.use(mongoSanitize());
app.use(xssClean());
app.use(hpp());

app.get("/health", (req, res) => {
  ApiResponse.ok(res, {
    service: env.appName,
    status: "healthy",
    environment: env.nodeEnv,
    uptime: process.uptime(),
    database: getConnectionState(),
    timestamp: new Date().toISOString()
  });
});

app.get(`${env.apiPrefix}/health`, (req, res) => {
  ApiResponse.ok(res, {
    service: env.appName,
    status: "healthy",
    environment: env.nodeEnv,
    uptime: process.uptime(),
    database: getConnectionState(),
    timestamp: new Date().toISOString()
  });
});

const { demoModeMiddleware } = require("./middleware/demoMode");
app.use(demoModeMiddleware);

const routes = require("./routes");

if (typeof routes === "function") {
  app.use(env.apiPrefix, routes);
}

app.use((req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const normalizedError = ApiError.from(error);
  const statusCode = normalizedError.statusCode || 500;

  logger.error(normalizedError.message, {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl,
    statusCode,
    details: normalizedError.details,
    stack: normalizedError.stack
  });

  ApiResponse.error(res, normalizedError, {
    requestId: req.requestId,
    exposeStack: !env.isProduction
  });
});

function cryptoRandomId() {
  return crypto.randomUUID();
}

module.exports = app;
