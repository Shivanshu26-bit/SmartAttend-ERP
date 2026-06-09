const jwtConfig = require("../config/jwt");
const User = require("../models/User.model");
const ApiError = require("../utils/ApiError");

const extractBearerToken = (req) => {
  if (req.query && req.query.token) {
    return req.query.token;
  }

  const header = req.get("authorization");

  if (!header) {
    return null;
  }

  const [scheme, token] = header.split(" ");

  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    throw ApiError.unauthorized("Authorization header must use Bearer scheme");
  }

  return token;
};

const hydrateAuthenticatedUser = async (decoded) => {
  const user = await User.findOne({
    _id: decoded.userId,
    isDeleted: { $ne: true }
  });

  if (!user) {
    throw ApiError.unauthorized("Authenticated user no longer exists");
  }

  if (user.status !== User.statuses.ACTIVE) {
    throw ApiError.forbidden("Authenticated user is not active");
  }

  if (user.passwordChangedAt && decoded.iat && user.passwordChangedAt.getTime() > decoded.iat * 1000) {
    throw ApiError.unauthorized("Password changed after token was issued");
  }

  return user;
};

const authenticate = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);

    if (!token) {
      throw ApiError.unauthorized("Authentication required");
    }

    const decoded = jwtConfig.verifyAccessToken(token);
    const user = await hydrateAuthenticatedUser(decoded);

    req.auth = {
      token,
      decoded,
      userId: decoded.userId,
      role: decoded.role,
      permissions: decoded.permissions || []
    };
    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

const optionalAuthenticate = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);

    if (!token) {
      next();
      return;
    }

    const decoded = jwtConfig.verifyAccessToken(token);
    const user = await hydrateAuthenticatedUser(decoded);

    req.auth = {
      token,
      decoded,
      userId: decoded.userId,
      role: decoded.role,
      permissions: decoded.permissions || []
    };
    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireAuth: authenticate,
  protect: authenticate
};
