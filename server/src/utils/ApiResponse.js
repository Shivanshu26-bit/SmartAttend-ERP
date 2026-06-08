class ApiResponse {
  static send(res, statusCode, payload = {}) {
    return res.status(statusCode).json({
      success: statusCode < 400,
      timestamp: new Date().toISOString(),
      ...payload
    });
  }

  static ok(res, data = null, message = "Request completed successfully") {
    return ApiResponse.send(res, 200, {
      message,
      data
    });
  }

  static created(res, data = null, message = "Resource created successfully") {
    return ApiResponse.send(res, 201, {
      message,
      data
    });
  }

  static accepted(res, data = null, message = "Request accepted") {
    return ApiResponse.send(res, 202, {
      message,
      data
    });
  }

  static noContent(res) {
    return res.status(204).send();
  }

  static paginated(res, data, pagination, message = "Request completed successfully") {
    return ApiResponse.send(res, 200, {
      message,
      data,
      pagination
    });
  }

  static error(res, error, options = {}) {
    const statusCode = error.statusCode || 500;
    const body = {
      success: false,
      message: error.isOperational ? error.message : "Internal server error",
      error: {
        code: error.code || "INTERNAL_SERVER_ERROR",
        statusCode
      },
      requestId: options.requestId,
      timestamp: new Date().toISOString()
    };

    if (error.details !== undefined) {
      body.error.details = error.details;
    }

    if (options.exposeStack && error.stack) {
      body.error.stack = error.stack;
    }

    return res.status(statusCode).json(body);
  }
}

module.exports = ApiResponse;
