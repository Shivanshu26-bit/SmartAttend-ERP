const path = require("path");
const dotenv = require("dotenv");
const Joi = require("joi");

dotenv.config({
  path: process.env.ENV_FILE || path.resolve(process.cwd(), ".env"),
});

const truthy = ["true", "1", "yes", "on"];

const csv = (value) => {
  if (!value) {
    return [];
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const schema = Joi.object({
  NODE_ENV: Joi.string()
    .valid("development", "test", "staging", "production")
    .default("development"),
  PORT: Joi.number().port().default(5000),
  HOST: Joi.string().hostname().allow("0.0.0.0", "::").default("0.0.0.0"),
  APP_NAME: Joi.string().trim().default("SmartAttend ERP"),
  APP_URL: Joi.string().uri().default("http://localhost:5173"),
  API_BASE_URL: Joi.string().uri().default("http://localhost:5000"),
  API_PREFIX: Joi.string()
    .pattern(/^\/[A-Za-z0-9/_-]*$/)
    .default("/api/v1"),

  MONGODB_URI: Joi.string()
    .trim()
    .when("NODE_ENV", {
      is: "production",
      then: Joi.required(),
      otherwise: Joi.string()
        .trim()
        .default("mongodb://127.0.0.1:27017/smartattend_erp"),
    }),
  MONGODB_DB_NAME: Joi.string().trim().default("smartattend_erp"),
  MONGODB_MAX_POOL_SIZE: Joi.number().integer().min(1).max(100).default(20),
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: Joi.number()
    .integer()
    .min(1000)
    .default(10000),
  MONGODB_SOCKET_TIMEOUT_MS: Joi.number().integer().min(1000).default(45000),

  JWT_ACCESS_SECRET: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "production",
      then: Joi.required(),
      otherwise: Joi.string()
        .min(32)
        .default("development_access_secret_change_before_production"),
    }),
  JWT_REFRESH_SECRET: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "production",
      then: Joi.required(),
      otherwise: Joi.string()
        .min(32)
        .default("development_refresh_secret_change_before_production"),
    }),
  JWT_PASSWORD_RESET_SECRET: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "production",
      then: Joi.required(),
      otherwise: Joi.string()
        .min(32)
        .default("development_password_reset_secret_change_before_production"),
    }),
  JWT_EMAIL_VERIFICATION_SECRET: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "production",
      then: Joi.required(),
      otherwise: Joi.string()
        .min(32)
        .default(
          "development_email_verification_secret_change_before_production",
        ),
    }),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default("7d"),
  JWT_PASSWORD_RESET_EXPIRES_IN: Joi.string().default("15m"),
  JWT_EMAIL_VERIFICATION_EXPIRES_IN: Joi.string().default("24h"),
  JWT_ISSUER: Joi.string().trim().default("smartattend-erp"),
  JWT_AUDIENCE: Joi.string().trim().default("smartattend-users"),

  CORS_ORIGINS: Joi.string().when("NODE_ENV", {
    is: "production",
    then: Joi.string().trim().min(1).required(),
    otherwise: Joi.string()
      .allow("")
      .default("http://localhost:5173,http://localhost:5174,http://localhost:3000"),
  }),
  CORS_CREDENTIALS: Joi.boolean()
    .truthy(...truthy)
    .falsy("false", "0", "no", "off")
    .default(true),
  TRUST_PROXY: Joi.alternatives()
    .try(Joi.boolean(), Joi.number().integer().min(0), Joi.string())
    .default(1),

  BODY_LIMIT: Joi.string().default("2mb"),
  JSON_LIMIT: Joi.string().default("2mb"),
  URLENCODED_LIMIT: Joi.string().default("2mb"),
  COOKIE_SECRET: Joi.string()
    .min(32)
    .when("NODE_ENV", {
      is: "production",
      then: Joi.required(),
      otherwise: Joi.string()
        .min(32)
        .default("development_cookie_secret_change_before_production"),
    }),

  RATE_LIMIT_WINDOW_MS: Joi.number().integer().min(1000).default(900000),
  RATE_LIMIT_MAX: Joi.number().integer().min(1).default(300),
  AUTH_RATE_LIMIT_WINDOW_MS: Joi.number().integer().min(1000).default(900000),
  AUTH_RATE_LIMIT_MAX: Joi.number().integer().min(1).default(20),

  UPLOAD_STORAGE_DRIVER: Joi.string()
    .valid("local", "memory", "s3")
    .default("local"),
  UPLOAD_MAX_FILE_SIZE_MB: Joi.number().integer().min(1).max(100).default(10),
  UPLOAD_ALLOWED_IMAGE_MIME_TYPES: Joi.string()
    .allow("")
    .default("image/jpeg,image/png,image/webp"),
  UPLOAD_ALLOWED_DOCUMENT_MIME_TYPES: Joi.string()
    .allow("")
    .default(
      "application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ),

  LOG_LEVEL: Joi.string()
    .valid("error", "warn", "info", "http", "verbose", "debug", "silly")
    .default("info"),
  LOG_DIR: Joi.string().default("logs"),
  LOG_TO_FILE: Joi.boolean()
    .truthy(...truthy)
    .falsy("false", "0", "no", "off")
    .default(true),

  FACE_MATCH_THRESHOLD: Joi.number().min(0).max(1).default(0.58),
  FACE_DESCRIPTOR_DIMENSIONS: Joi.number()
    .integer()
    .min(64)
    .max(512)
    .default(128),
  LIVENESS_MAX_ATTEMPTS: Joi.number().integer().min(1).max(10).default(3),
  GPS_ALLOWED_RADIUS_METERS: Joi.number()
    .integer()
    .min(5)
    .max(5000)
    .default(80),

  ERP_SYNC_ENABLED: Joi.boolean()
    .truthy(...truthy)
    .falsy("false", "0", "no", "off")
    .default(false),
  ERP_SYNC_PROVIDER: Joi.string()
    .valid("generic", "icloud-ems")
    .default("generic"),
  ERP_SYNC_BASE_URL: Joi.string().uri().allow("").default(""),
  ERP_SYNC_API_KEY: Joi.string().allow("").default(""),

  SMTP_HOST: Joi.string().trim().allow("").default(""),
  SMTP_PORT: Joi.number().port().default(2525),
  SMTP_USER: Joi.string().trim().allow("").default(""),
  SMTP_PASS: Joi.string().allow("").default(""),
  SMTP_FROM: Joi.string().trim().default("noreply@smartattend.edu"),
  SMTP_SECURE: Joi.boolean().default(false),
}).unknown(true);

const { value, error } = schema.validate(process.env, {
  abortEarly: false,
  convert: true,
  errors: {
    label: "key",
  },
});

if (error) {
  const message = error.details.map((detail) => detail.message).join("; ");
  throw new Error(`Environment validation failed: ${message}`);
}

const env = Object.freeze({
  nodeEnv: value.NODE_ENV,
  isDevelopment: value.NODE_ENV === "development",
  isTest: value.NODE_ENV === "test",
  isProduction: value.NODE_ENV === "production",
  appName: value.APP_NAME,
  appUrl: value.APP_URL,
  apiBaseUrl: value.API_BASE_URL,
  apiPrefix: value.API_PREFIX,
  host: value.HOST,
  port: value.PORT,
  trustProxy: value.TRUST_PROXY,
  bodyLimit: value.BODY_LIMIT,
  jsonLimit: value.JSON_LIMIT,
  urlEncodedLimit: value.URLENCODED_LIMIT,
  cookieSecret: value.COOKIE_SECRET,
  mongo: {
    uri: value.MONGODB_URI,
    dbName: value.MONGODB_DB_NAME,
    maxPoolSize: value.MONGODB_MAX_POOL_SIZE,
    serverSelectionTimeoutMS: value.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
    socketTimeoutMS: value.MONGODB_SOCKET_TIMEOUT_MS,
  },
  jwt: {
    issuer: value.JWT_ISSUER,
    audience: value.JWT_AUDIENCE,
    accessSecret: value.JWT_ACCESS_SECRET,
    refreshSecret: value.JWT_REFRESH_SECRET,
    passwordResetSecret: value.JWT_PASSWORD_RESET_SECRET,
    emailVerificationSecret: value.JWT_EMAIL_VERIFICATION_SECRET,
    accessExpiresIn: value.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: value.JWT_REFRESH_EXPIRES_IN,
    passwordResetExpiresIn: value.JWT_PASSWORD_RESET_EXPIRES_IN,
    emailVerificationExpiresIn: value.JWT_EMAIL_VERIFICATION_EXPIRES_IN,
  },
  cors: {
    origins: csv(value.CORS_ORIGINS),
    credentials: value.CORS_CREDENTIALS,
  },
  rateLimit: {
    windowMs: value.RATE_LIMIT_WINDOW_MS,
    max: value.RATE_LIMIT_MAX,
    authWindowMs: value.AUTH_RATE_LIMIT_WINDOW_MS,
    authMax: value.AUTH_RATE_LIMIT_MAX,
  },
  upload: {
    storageDriver: value.UPLOAD_STORAGE_DRIVER,
    maxFileSizeMb: value.UPLOAD_MAX_FILE_SIZE_MB,
    maxFileSizeBytes: value.UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024,
    allowedImageMimeTypes: csv(value.UPLOAD_ALLOWED_IMAGE_MIME_TYPES),
    allowedDocumentMimeTypes: csv(value.UPLOAD_ALLOWED_DOCUMENT_MIME_TYPES),
  },
  logging: {
    level: value.LOG_LEVEL,
    dir: value.LOG_DIR,
    toFile: value.LOG_TO_FILE,
  },
  attendance: {
    faceMatchThreshold: value.FACE_MATCH_THRESHOLD,
    faceDescriptorDimensions: value.FACE_DESCRIPTOR_DIMENSIONS,
    livenessMaxAttempts: value.LIVENESS_MAX_ATTEMPTS,
    gpsAllowedRadiusMeters: value.GPS_ALLOWED_RADIUS_METERS,
  },
  erpSync: {
    enabled: value.ERP_SYNC_ENABLED,
    provider: value.ERP_SYNC_PROVIDER,
    baseUrl: value.ERP_SYNC_BASE_URL,
    apiKey: value.ERP_SYNC_API_KEY,
  },
  mail: {
    smtpHost: value.SMTP_HOST,
    smtpPort: value.SMTP_PORT,
    smtpUser: value.SMTP_USER,
    smtpPass: value.SMTP_PASS,
    smtpFrom: value.SMTP_FROM,
    smtpSecure: value.SMTP_SECURE,
  },
});

module.exports = env;
