const crypto = require("crypto");
const mongoose = require("mongoose");

const jwtConfig = require("../config/jwt");
const env = require("../config/env");
const { ROLES } = require("../config/roles");
const User = require("../models/User.model");
const RefreshToken = require("../models/RefreshToken.model");
const PasswordResetToken = require("../models/PasswordResetToken.model");
const LoginAttempt = require("../models/LoginAttempt.model");
const Device = require("../models/Device.model");
const AuditLog = require("../models/AuditLog.model");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const ACCOUNT_LOCK_MINUTES = 15;

const durationToMs = (duration) => {
  if (typeof duration === "number") {
    return duration * 1000;
  }

  const match = String(duration).trim().match(/^(\d+)\s*(ms|s|m|h|d)$/i);
  if (!match) {
    throw new Error(`Unsupported duration format: ${duration}`);
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
  };

  return amount * multipliers[unit];
};

const addDuration = (duration) => new Date(Date.now() + durationToMs(duration));

const sanitizeUser = (user) => {
  if (!user) {
    return null;
  }

  const payload = typeof user.toJSON === "function" ? user.toJSON() : { ...user };
  delete payload.passwordHash;
  delete payload.mfaSecret;
  return payload;
};

const getClientIp = (context = {}) => context.ipAddress || "unknown";

const buildDeviceFingerprint = (context = {}) =>
  context.deviceFingerprint ||
  context.deviceId ||
  [context.userAgent, context.ipAddress, context.platform, context.browser, context.os].filter(Boolean).join("|") ||
  crypto.randomUUID();

const buildDeviceId = (context = {}) => {
  if (context.deviceId) {
    return String(context.deviceId).trim().slice(0, 128);
  }

  return crypto.createHash("sha256").update(buildDeviceFingerprint(context)).digest("hex").slice(0, 64);
};

const audit = async (payload) => {
  try {
    await AuditLog.create(payload);
  } catch (error) {
    logger.error("Failed to write audit log", {
      message: error.message,
      action: payload.action,
      entityType: payload.entityType,
      entityId: payload.entityId
    });
  }
};

const recordLoginAttempt = async ({ user, email, outcome, failureReason, context, riskScore = 0 }) => {
  await LoginAttempt.create({
    user: user ? user._id : undefined,
    email,
    outcome,
    failureReason,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    device: context.deviceIdFromDb,
    deviceFingerprint: context.deviceFingerprint,
    requestId: context.requestId,
    riskScore,
    metadata: {
      route: context.route
    }
  });
};

const ensureUserCanAuthenticate = (user) => {
  if (!user || user.isDeleted) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  if (user.status === User.statuses.SUSPENDED) {
    throw ApiError.forbidden("Account is suspended");
  }

  if (user.status === User.statuses.ARCHIVED) {
    throw ApiError.forbidden("Account is archived");
  }

  if (user.status !== User.statuses.ACTIVE) {
    throw ApiError.forbidden("Account is not active");
  }

  if (user.isLocked) {
    throw ApiError.tooManyRequests("Account is temporarily locked", {
      lockUntil: user.lockUntil
    });
  }
};

const upsertDevice = async (user, context = {}, session) => {
  const fingerprint = buildDeviceFingerprint(context);
  const fingerprintHash = Device.hashFingerprint(fingerprint);
  const deviceId = buildDeviceId({ ...context, deviceFingerprint: fingerprint });

  const update = {
    $set: {
      name: context.deviceName,
      type: context.deviceType || Device.types.UNKNOWN,
      platform: context.platform,
      browser: context.browser,
      os: context.os,
      userAgent: context.userAgent,
      ipAddress: getClientIp(context),
      lastSeenAt: new Date(),
      metadata: {
        source: "auth"
      }
    },
    $setOnInsert: {
      user: user._id,
      deviceId,
      fingerprintHash
    }
  };

  const device = await Device.findOneAndUpdate(
    {
      user: user._id,
      fingerprintHash,
      isDeleted: { $ne: true }
    },
    update,
    {
      new: true,
      upsert: true,
      runValidators: true,
      session
    }
  );

  context.deviceIdFromDb = device._id;
  return device;
};

const createTokenPair = async ({ user, device, context, sessionId = crypto.randomUUID(), familyId = crypto.randomUUID(), session }) => {
  const accessToken = jwtConfig.signAccessToken(user);
  const refreshToken = jwtConfig.signRefreshToken(user, sessionId);
  const tokenHash = RefreshToken.hashToken(refreshToken);

  const refreshTokenRecord = await RefreshToken.create(
    [
      {
        user: user._id,
        device: device ? device._id : undefined,
        tokenHash,
        sessionId,
        familyId,
        ipAddress: getClientIp(context),
        userAgent: context.userAgent,
        expiresAt: addDuration(env.jwt.refreshExpiresIn)
      }
    ],
    { session }
  );

  return {
    accessToken,
    refreshToken,
    refreshTokenRecord: refreshTokenRecord[0],
    tokenType: "Bearer",
    accessTokenExpiresIn: env.jwt.accessExpiresIn,
    refreshTokenExpiresIn: env.jwt.refreshExpiresIn
  };
};

const login = async ({ email, password, context = {} }) => {
  const normalizedEmail = User.normalizeEmail(email);
  const user = await User.findOne({
    email: normalizedEmail,
    isDeleted: { $ne: true }
  }).select("+passwordHash +mfaSecret");

  try {
    ensureUserCanAuthenticate(user);
  } catch (error) {
    await recordLoginAttempt({
      user,
      email: normalizedEmail,
      outcome: error.statusCode === 429 ? LoginAttempt.outcomes.LOCKED : LoginAttempt.outcomes.FAILURE,
      failureReason: error.message,
      context
    });
    throw error.statusCode === 429 ? error : ApiError.unauthorized("Invalid email or password");
  }

  const passwordMatches = await user.verifyPassword(password);

  if (!passwordMatches) {
    const failedLoginCount = (user.failedLoginCount || 0) + 1;
    const lockUntil =
      failedLoginCount >= MAX_FAILED_LOGIN_ATTEMPTS
        ? new Date(Date.now() + ACCOUNT_LOCK_MINUTES * 60 * 1000)
        : undefined;

    await User.updateOne(
      { _id: user._id },
      {
        $inc: { failedLoginCount: 1 },
        ...(lockUntil ? { $set: { lockUntil } } : {})
      }
    );

    await recordLoginAttempt({
      user,
      email: normalizedEmail,
      outcome: lockUntil ? LoginAttempt.outcomes.LOCKED : LoginAttempt.outcomes.FAILURE,
      failureReason: lockUntil ? "Maximum failed login attempts exceeded" : "Invalid password",
      context,
      riskScore: lockUntil ? 80 : 30
    });

    await audit({
      actor: user._id,
      actorRole: user.role,
      actorEmail: user.email,
      action: "auth.login.failed",
      entityType: "User",
      entityId: user._id,
      status: "FAILURE",
      requestId: context.requestId,
      ipAddress: getClientIp(context),
      userAgent: context.userAgent,
      message: "Login failed"
    });

    throw ApiError.unauthorized("Invalid email or password");
  }

  const session = await mongoose.startSession();

  try {
    let response;

    await session.withTransaction(async () => {
      const device = await upsertDevice(user, context, session);
      const tokenPair = await createTokenPair({
        user,
        device,
        context,
        session
      });

      user.lastLoginAt = new Date();
      user.lastLoginIp = getClientIp(context);
      user.failedLoginCount = 0;
      user.lockUntil = undefined;
      await user.save({ session });

      await recordLoginAttempt({
        user,
        email: normalizedEmail,
        outcome: LoginAttempt.outcomes.SUCCESS,
        context: {
          ...context,
          deviceIdFromDb: device._id
        }
      });

      await audit({
        actor: user._id,
        actorRole: user.role,
        actorEmail: user.email,
        action: "auth.login.succeeded",
        entityType: "User",
        entityId: user._id,
        status: "SUCCESS",
        requestId: context.requestId,
        ipAddress: getClientIp(context),
        userAgent: context.userAgent,
        message: "Login succeeded",
        metadata: {
          device: device._id,
          sessionId: tokenPair.refreshTokenRecord.sessionId
        }
      });

      response = {
        ...tokenPair,
        user: sanitizeUser(user),
        device
      };
    });

    return response;
  } finally {
    await session.endSession();
  }
};

const refreshAccessToken = async ({ refreshToken, context = {} }) => {
  const decoded = jwtConfig.verifyRefreshToken(refreshToken);
  const tokenHash = RefreshToken.hashToken(refreshToken);

  const existingToken = await RefreshToken.findOne({
    tokenHash,
    user: decoded.userId,
    sessionId: decoded.sessionId
  }).select("+tokenHash");

  if (!existingToken) {
    await RefreshToken.updateMany(
      {
        user: decoded.userId,
        sessionId: decoded.sessionId,
        revokedAt: { $exists: false }
      },
      {
        $set: {
          revokedAt: new Date(),
          revokeReason: "Potential refresh token reuse detected"
        }
      }
    );
    throw ApiError.unauthorized("Invalid refresh token");
  }

  if (!existingToken.isActive) {
    throw ApiError.unauthorized("Refresh token is no longer active");
  }

  const user = await User.findOne({
    _id: existingToken.user,
    isDeleted: { $ne: true }
  });

  ensureUserCanAuthenticate(user);

  const session = await mongoose.startSession();

  try {
    let response;

    await session.withTransaction(async () => {
      existingToken.lastUsedAt = new Date();

      const tokenPair = await createTokenPair({
        user,
        device: existingToken.device ? { _id: existingToken.device } : null,
        context,
        sessionId: existingToken.sessionId,
        familyId: existingToken.familyId,
        session
      });

      existingToken.revokedAt = new Date();
      existingToken.revokeReason = "Rotated";
      existingToken.replacedByToken = tokenPair.refreshTokenRecord._id;
      await existingToken.save({ session });

      await audit({
        actor: user._id,
        actorRole: user.role,
        actorEmail: user.email,
        action: "auth.token.rotated",
        entityType: "RefreshToken",
        entityId: existingToken._id,
        status: "SUCCESS",
        requestId: context.requestId,
        ipAddress: getClientIp(context),
        userAgent: context.userAgent,
        message: "Refresh token rotated",
        metadata: {
          sessionId: existingToken.sessionId,
          replacementToken: tokenPair.refreshTokenRecord._id
        }
      });

      response = {
        ...tokenPair,
        user: sanitizeUser(user)
      };
    });

    return response;
  } finally {
    await session.endSession();
  }
};

const logout = async ({ refreshToken, user, context = {}, revokeAll = false }) => {
  const filter = {};

  if (revokeAll) {
    if (!user) {
      throw ApiError.unauthorized("Authentication required to revoke all sessions");
    }
    filter.user = user._id;
    filter.revokedAt = { $exists: false };
  } else {
    if (!refreshToken) {
      return { revoked: 0 };
    }

    filter.tokenHash = RefreshToken.hashToken(refreshToken);
    filter.revokedAt = { $exists: false };
  }

  const result = await RefreshToken.updateMany(filter, {
    $set: {
      revokedAt: new Date(),
      revokedBy: user ? user._id : undefined,
      revokeReason: revokeAll ? "User logged out from all sessions" : "User logged out"
    }
  });

  await audit({
    actor: user ? user._id : undefined,
    actorRole: user ? user.role : undefined,
    actorEmail: user ? user.email : undefined,
    action: revokeAll ? "auth.logout.all" : "auth.logout",
    entityType: "RefreshToken",
    status: "SUCCESS",
    requestId: context.requestId,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    message: revokeAll ? "All refresh tokens revoked" : "Refresh token revoked",
    metadata: {
      revokedCount: result.modifiedCount || 0
    }
  });

  return {
    revoked: result.modifiedCount || 0
  };
};

const getCurrentUser = async (userId) => {
  const user = await User.findOne({
    _id: userId,
    isDeleted: { $ne: true }
  })
    .populate("department", "name code")
    .populate("studentProfile")
    .populate("facultyProfile")
    .populate("adminProfile");

  if (!user) {
    throw ApiError.unauthorized("Authenticated user no longer exists");
  }

  ensureUserCanAuthenticate(user);

  return sanitizeUser(user);
};

const requestPasswordReset = async ({ email, context = {} }) => {
  const normalizedEmail = User.normalizeEmail(email);
  const user = await User.findOne({
    email: normalizedEmail,
    isDeleted: { $ne: true }
  });

  if (!user || user.status !== User.statuses.ACTIVE) {
    await audit({
      action: "auth.password_reset.requested",
      entityType: "User",
      status: "SUCCESS",
      requestId: context.requestId,
      ipAddress: getClientIp(context),
      userAgent: context.userAgent,
      message: "Password reset requested for non-active or unknown account",
      metadata: {
        email: normalizedEmail
      }
    });

    return {
      accepted: true
    };
  }

  await PasswordResetToken.updateMany(
    {
      user: user._id,
      usedAt: { $exists: false },
      invalidatedAt: { $exists: false }
    },
    {
      $set: {
        invalidatedAt: new Date(),
        invalidationReason: "Superseded by newer password reset request"
      }
    }
  );

  const resetId = new mongoose.Types.ObjectId();
  const resetToken = jwtConfig.signPasswordResetToken(user, resetId);

  await PasswordResetToken.create({
    _id: resetId,
    user: user._id,
    tokenHash: PasswordResetToken.hashToken(resetToken),
    requestedByIp: getClientIp(context),
    userAgent: context.userAgent,
    expiresAt: addDuration(env.jwt.passwordResetExpiresIn)
  });

  await audit({
    actor: user._id,
    actorRole: user.role,
    actorEmail: user.email,
    action: "auth.password_reset.requested",
    entityType: "User",
    entityId: user._id,
    status: "SUCCESS",
    requestId: context.requestId,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    message: "Password reset token created"
  });

  const resetUrl = `${env.appUrl}/password-reset/confirm?token=${resetToken}`;
  const notificationService = require("./notification.service");
  notificationService.sendPasswordReset(user, resetUrl).catch((err) => {
    logger.error("Failed to send password reset email:", err);
  });

  return {
    accepted: true,
    resetToken: env.isProduction ? undefined : resetToken
  };
};

const confirmPasswordReset = async ({ token, password, context = {} }) => {
  const decoded = jwtConfig.verifyPasswordResetToken(token);
  const tokenHash = PasswordResetToken.hashToken(token);

  const resetToken = await PasswordResetToken.findOne({
    _id: decoded.resetId,
    user: decoded.userId,
    tokenHash
  }).select("+tokenHash");

  if (!resetToken || !resetToken.isActive) {
    throw ApiError.unauthorized("Password reset token is invalid or expired");
  }

  const user = await User.findOne({
    _id: decoded.userId,
    isDeleted: { $ne: true }
  }).select("+passwordHash");

  if (!user || user.status !== User.statuses.ACTIVE) {
    throw ApiError.unauthorized("Password reset token is invalid or expired");
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      user.passwordHash = password;
      user.failedLoginCount = 0;
      user.lockUntil = undefined;
      await user.save({ session });

      resetToken.usedAt = new Date();
      await resetToken.save({ session });

      await RefreshToken.updateMany(
        {
          user: user._id,
          revokedAt: { $exists: false }
        },
        {
          $set: {
            revokedAt: new Date(),
            revokeReason: "Password reset completed"
          }
        },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  await audit({
    actor: user._id,
    actorRole: user.role,
    actorEmail: user.email,
    action: "auth.password_reset.completed",
    entityType: "User",
    entityId: user._id,
    status: "SUCCESS",
    requestId: context.requestId,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    message: "Password reset completed"
  });

  return {
    reset: true
  };
};

module.exports = {
  ROLES,
  login,
  refreshAccessToken,
  logout,
  getCurrentUser,
  requestPasswordReset,
  confirmPasswordReset
};
