const { PERMISSION_VALUES } = require("../config/permissions");
const ApiError = require("../utils/ApiError");

const normalizePermissions = (permissions) => permissions.flat().filter(Boolean);

const assertKnownPermissions = (permissions) => {
  permissions.forEach((permission) => {
    if (!PERMISSION_VALUES.includes(permission)) {
      throw new Error(`Unknown permission configured in middleware: ${permission}`);
    }
  });
};

const getUserPermissions = (req) => {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required");
  }

  return req.user.permissions || [];
};

const requirePermissions = (...permissions) => {
  const requiredPermissions = normalizePermissions(permissions);
  assertKnownPermissions(requiredPermissions);

  return (req, res, next) => {
    try {
      const userPermissions = getUserPermissions(req);
      const missingPermissions = requiredPermissions.filter((permission) => !userPermissions.includes(permission));

      if (missingPermissions.length > 0) {
        next(
          ApiError.forbidden("Missing required permissions", {
            missingPermissions
          })
        );
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

const requireAnyPermission = (...permissions) => {
  const allowedPermissions = normalizePermissions(permissions);
  assertKnownPermissions(allowedPermissions);

  return (req, res, next) => {
    try {
      const userPermissions = getUserPermissions(req);
      const hasAnyPermission = allowedPermissions.some((permission) => userPermissions.includes(permission));

      if (!hasAnyPermission) {
        next(
          ApiError.forbidden("Missing one of the required permissions", {
            requiredAnyOf: allowedPermissions
          })
        );
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  requirePermissions,
  requireAnyPermission
};
