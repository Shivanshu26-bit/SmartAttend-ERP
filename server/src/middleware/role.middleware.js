const { ROLE_VALUES, ROLES } = require("../config/roles");
const ApiError = require("../utils/ApiError");

const normalizeRoles = (roles) => roles.flat().filter(Boolean);

const requireRoles = (...roles) => {
  const allowedRoles = normalizeRoles(roles);

  allowedRoles.forEach((role) => {
    if (!ROLE_VALUES.includes(role)) {
      throw new Error(`Unknown role configured in middleware: ${role}`);
    }
  });

  return (req, res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized("Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        ApiError.forbidden("Role does not have access to this resource", {
          requiredRoles: allowedRoles,
          currentRole: req.user.role
        })
      );
      return;
    }

    next();
  };
};

const denyRoles = (...roles) => {
  const deniedRoles = normalizeRoles(roles);

  return (req, res, next) => {
    if (!req.user) {
      next(ApiError.unauthorized("Authentication required"));
      return;
    }

    if (deniedRoles.includes(req.user.role)) {
      next(
        ApiError.forbidden("Role is not allowed to access this resource", {
          deniedRoles,
          currentRole: req.user.role
        })
      );
      return;
    }

    next();
  };
};

module.exports = {
  requireRoles,
  requireRole: requireRoles,
  requireAnyRole: requireRoles,
  authorize: requireRoles,
  authorizeRoles: requireRoles,
  denyRoles,
  requireStudent: requireRoles(ROLES.STUDENT),
  requireFaculty: requireRoles(ROLES.FACULTY),
  requireAdmin: requireRoles(ROLES.ADMIN),
  requireStaff: requireRoles(ROLES.FACULTY, ROLES.ADMIN)
};

