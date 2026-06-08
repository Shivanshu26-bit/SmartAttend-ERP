const env = require("./env");

const normalizeOrigin = (origin) => String(origin).replace(/\/$/, "").toLowerCase();

const allowedOrigins = new Set(env.cors.origins.map(normalizeOrigin));

const isOriginAllowed = (origin) => {
  if (!origin) {
    return !env.isProduction;
  }

  if (allowedOrigins.has("*")) {
    return true;
  }

  return allowedOrigins.has(normalizeOrigin(origin));
};

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }

    const error = new Error(`CORS blocked request from origin: ${origin}`);
    error.statusCode = 403;
    error.code = "CORS_FORBIDDEN";
    callback(error);
  },
  credentials: env.cors.credentials,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Authorization",
    "Content-Type",
    "X-Requested-With",
    "X-Request-Id",
    "X-Device-Id",
    "X-Timezone",
    "Accept"
  ],
  exposedHeaders: ["X-Request-Id", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"],
  maxAge: 86400,
  optionsSuccessStatus: 204
};

module.exports = {
  allowedOrigins,
  corsOptions,
  isOriginAllowed
};
