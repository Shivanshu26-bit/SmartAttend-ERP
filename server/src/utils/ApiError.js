class ApiError extends Error {
  constructor(statusCode, message, options = {}) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = options.code || ApiError.defaultCode(statusCode);
    this.details = options.details;
    this.isOperational = options.isOperational !== false;

    Error.captureStackTrace(this, this.constructor);
  }

  static defaultCode(statusCode) {
    const codes = {
      400: "BAD_REQUEST",
      401: "UNAUTHORIZED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      409: "CONFLICT",
      413: "PAYLOAD_TOO_LARGE",
      422: "VALIDATION_ERROR",
      429: "TOO_MANY_REQUESTS",
      500: "INTERNAL_SERVER_ERROR",
      503: "SERVICE_UNAVAILABLE"
    };

    return codes[statusCode] || "API_ERROR";
  }

  static from(error) {
    if (error instanceof ApiError) {
      return error;
    }

    if (error && error.name === "ValidationError") {
      return ApiError.validation("Validation failed", error.errors || error.details || error.message);
    }

    if (error && error.name === "CastError") {
      return ApiError.badRequest("Invalid identifier", { path: error.path, value: error.value });
    }

    if (error && error.code === 11000) {
      return ApiError.conflict("Duplicate record", error.keyValue);
    }

    if (error && error.code === "LIMIT_FILE_SIZE") {
      return new ApiError(413, "Uploaded file is too large", {
        code: "PAYLOAD_TOO_LARGE",
        details: error.field
      });
    }

    return new ApiError(error.statusCode || 500, error.message || "Internal server error", {
      code: error.code || "INTERNAL_SERVER_ERROR",
      details: error.details,
      isOperational: false
    });
  }

  static badRequest(message = "Bad request", details) {
    return new ApiError(400, message, { details });
  }

  static unauthorized(message = "Authentication required", details) {
    return new ApiError(401, message, { details });
  }

  static forbidden(message = "Permission denied", details) {
    return new ApiError(403, message, { details });
  }

  static notFound(message = "Resource not found", details) {
    return new ApiError(404, message, { details });
  }

  static conflict(message = "Resource conflict", details) {
    return new ApiError(409, message, { details });
  }

  static validation(message = "Validation failed", details) {
    return new ApiError(422, message, {
      code: "VALIDATION_ERROR",
      details
    });
  }

  static tooManyRequests(message = "Too many requests", details) {
    return new ApiError(429, message, { details });
  }

  static serviceUnavailable(message = "Service unavailable", details) {
    return new ApiError(503, message, { details });
  }
}

module.exports = ApiError;
