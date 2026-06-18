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
  }).select("+passwordHash +mfaSecret")
    .populate("department", "name code")
    .populate({
      path: "studentProfile",
      populate: [
        { path: "school", select: "name code" },
        { path: "department", select: "name code" },
        { path: "program", select: "name code level" },
        { path: "mentor", populate: { path: "user", select: "firstName lastName email" } }
      ]
    })
    .populate({
      path: "facultyProfile",
      populate: [
        { path: "school", select: "name code" },
        { path: "department", select: "name code" }
      ]
    })
    .populate("parentProfile")
    .populate("adminProfile");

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
    .populate({
      path: "studentProfile",
      populate: [
        { path: "school", select: "name code" },
        { path: "department", select: "name code" },
        { path: "program", select: "name code level" },
        { path: "mentor", populate: { path: "user", select: "firstName lastName email" } }
      ]
    })
    .populate({
      path: "facultyProfile",
      populate: [
        { path: "school", select: "name code" },
        { path: "department", select: "name code" }
      ]
    })
    .populate("parentProfile")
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

const verifyGoogleToken = async (idToken) => {

  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!response.ok) {
      throw new Error("Google token verification request failed");
    }
    const payload = await response.json();
    if (payload.error || payload.error_description) {
      throw new Error(payload.error_description || "Invalid Google Token");
    }
    const googleClientId = process.env.GOOGLE_CLIENT_ID || "";
    if (googleClientId && payload.aud !== googleClientId) {
      throw new Error("Google token audience mismatch");
    }
    return payload;
  } catch (error) {
    logger.error("Google verify token error", { message: error.message });
    throw ApiError.unauthorized("Google authentication failed: " + error.message);
  }
};

const loginWithGoogle = async ({ idToken, context = {} }) => {
  const payload = await verifyGoogleToken(idToken);
  const normalizedEmail = User.normalizeEmail(payload.email);
  const googleId = payload.sub;
  const avatarUrl = payload.picture;

  let user = await User.findOne({
    $or: [{ googleId }, { email: normalizedEmail }],
    isDeleted: { $ne: true }
  }).select("+passwordHash +mfaSecret")
    .populate("department", "name code")
    .populate({
      path: "studentProfile",
      populate: [
        { path: "school", select: "name code" },
        { path: "department", select: "name code" },
        { path: "program", select: "name code level" },
        { path: "mentor", populate: { path: "user", select: "firstName lastName email" } }
      ]
    })
    .populate({
      path: "facultyProfile",
      populate: [
        { path: "school", select: "name code" },
        { path: "department", select: "name code" }
      ]
    })
    .populate("parentProfile")
    .populate("adminProfile");

  if (user) {
    ensureUserCanAuthenticate(user);

    let needsSave = false;
    if (!user.googleId) {
      user.googleId = googleId;
      needsSave = true;
    }
    if (avatarUrl && user.avatarUrl !== avatarUrl) {
      user.avatarUrl = avatarUrl;
      needsSave = true;
    }
    if (needsSave) {
      await user.save();
    }
  } else {
    const randomPassword = crypto.randomBytes(32).toString("hex");
    const firstName = payload.given_name || payload.name || "Google";
    const lastName = payload.family_name || "User";

    user = await User.create({
      email: normalizedEmail,
      googleId,
      passwordHash: randomPassword,
      firstName,
      lastName,
      avatarUrl,
      role: ROLES.STUDENT,
      status: User.statuses.ACTIVE,
      emailVerifiedAt: new Date()
    });

    const School = require("../models/School.model");
    const Department = require("../models/Department.model");
    const Program = require("../models/Program.model");
    const Student = require("../models/Student.model");

    const dept = await Department.findOne({ code: "CSE", isDeleted: false }) || await Department.findOne({ isDeleted: false });
    const school = await School.findOne({ isDeleted: false });
    const program = await Program.findOne({ isDeleted: false });

    if (dept && school && program) {
      const rollNumber = `G-${Date.now().toString().slice(-8)}`;
      const studentProfile = await Student.create({
        user: user._id,
        rollNumber,
        registrationNumber: `REG-${rollNumber}`,
        school: school._id,
        department: dept._id,
        program: program._id,
        batchYear: new Date().getFullYear(),
        currentSemester: 1,
        section: "A",
        status: "ACTIVE"
      });

      user.studentProfile = studentProfile._id;
      await user.save();
    }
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
        action: "auth.login.google",
        entityType: "User",
        entityId: user._id,
        status: "SUCCESS",
        requestId: context.requestId,
        ipAddress: getClientIp(context),
        userAgent: context.userAgent,
        message: "Google OAuth login succeeded",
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

const changePassword = async ({ userId, currentPassword, newPassword, context = {} }) => {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user || user.isDeleted) {
    throw ApiError.notFound("User not found");
  }

  const passwordMatches = await user.verifyPassword(currentPassword);
  if (!passwordMatches) {
    throw ApiError.badRequest("Incorrect current password");
  }

  user.passwordHash = newPassword;
  await user.save();

  await audit({
    actor: user._id,
    actorRole: user.role,
    actorEmail: user.email,
    action: "auth.password.changed",
    entityType: "User",
    entityId: user._id,
    status: "SUCCESS",
    requestId: context.requestId,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    message: "Password changed successfully"
  });

  return { success: true };
};

const requestEmailVerification = async ({ email, context = {} }) => {
  const EmailVerificationToken = require("../models/EmailVerificationToken.model");
  const normalizedEmail = User.normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail, isDeleted: { $ne: true } });

  if (!user) {
    return { accepted: true };
  }

  if (user.emailVerifiedAt) {
    return { accepted: true, alreadyVerified: true };
  }

  await EmailVerificationToken.updateMany(
    { user: user._id, usedAt: { $exists: false }, invalidatedAt: { $exists: false } },
    { $set: { invalidatedAt: new Date() } }
  );

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = EmailVerificationToken.hashToken(token);
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

  await EmailVerificationToken.create({
    user: user._id,
    tokenHash,
    expiresAt
  });

  const verifyUrl = `${env.appUrl || "http://localhost:5173"}/verify-email?token=${token}`;
  logger.info(`[EMAIL VERIFICATION SENT] To: ${email} | URL: ${verifyUrl}`);
  
  const emailService = require("./email.service");
  emailService.sendEmailVerificationEmail(email, verifyUrl, user.firstName).catch((err) => {
    logger.error("Failed to send email verification link:", err);
  });

  return { accepted: true, token: env.isProduction ? undefined : token };
};

const confirmEmailVerification = async ({ token, context = {} }) => {
  const EmailVerificationToken = require("../models/EmailVerificationToken.model");
  const tokenHash = EmailVerificationToken.hashToken(token);

  const verificationToken = await EmailVerificationToken.findOne({
    tokenHash,
    usedAt: { $exists: false },
    invalidatedAt: { $exists: false }
  });

  if (!verificationToken || !verificationToken.isActive) {
    throw ApiError.badRequest("Verification token is invalid or has expired.");
  }

  const user = await User.findOne({ _id: verificationToken.user, isDeleted: { $ne: true } });
  if (!user) {
    throw ApiError.badRequest("Verification token is invalid or has expired.");
  }

  user.emailVerifiedAt = new Date();
  await user.save();

  verificationToken.usedAt = new Date();
  await verificationToken.save();

  await audit({
    actor: user._id,
    actorRole: user.role,
    actorEmail: user.email,
    action: "auth.email.verified",
    entityType: "User",
    entityId: user._id,
    status: "SUCCESS",
    requestId: context.requestId,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    message: "Email verified successfully"
  });

  return { verified: true };
};

const registerStudent = async ({ email, password, firstName, lastName, rollNumber, phone, context = {} }) => {
  const normalizedEmail = User.normalizeEmail(email);
  const existing = await User.findOne({ email: normalizedEmail, isDeleted: false });
  if (existing) {
    throw ApiError.badRequest("Email already exists");
  }

  const Student = require("../models/Student.model");
  const School = require("../models/School.model");
  const Department = require("../models/Department.model");
  const Program = require("../models/Program.model");

  const normalizedRoll = String(rollNumber || "").trim().toUpperCase();
  if (!normalizedRoll) {
    throw ApiError.badRequest("Roll number is required");
  }
  const existingRoll = await Student.findOne({ rollNumber: normalizedRoll, isDeleted: false });
  if (existingRoll) {
    throw ApiError.badRequest("Roll number already registered");
  }

  // Create user
  const user = await User.create({
    email: normalizedEmail,
    passwordHash: password,
    firstName,
    lastName,
    phone,
    role: ROLES.STUDENT,
    status: User.statuses.ACTIVE,
  });

  const dept = await Department.findOne({ code: "CSE", isDeleted: false }) || await Department.findOne({ isDeleted: false });
  const school = await School.findOne({ isDeleted: false });
  const program = await Program.findOne({ isDeleted: false });

  if (!dept || !school || !program) {
    throw ApiError.badRequest("University academic structure (School/Department/Program) is not initialized.");
  }

  const studentProfile = await Student.create({
    user: user._id,
    rollNumber: normalizedRoll,
    registrationNumber: `REG-${normalizedRoll}`,
    school: school._id,
    department: dept._id,
    program: program._id,
    batchYear: new Date().getFullYear(),
    currentSemester: 1,
    section: "A",
    status: "ACTIVE"
  });

  user.studentProfile = studentProfile._id;
  await user.save();

  await audit({
    actor: user._id,
    actorRole: user.role,
    actorEmail: user.email,
    action: "auth.register",
    entityType: "User",
    entityId: user._id,
    status: "SUCCESS",
    requestId: context.requestId,
    ipAddress: getClientIp(context),
    userAgent: context.userAgent,
    message: "Student self-registered successfully"
  });

  return { success: true, userId: user._id };
};

module.exports = {
  ROLES,
  loginWithGoogle,
  login,
  refreshAccessToken,
  logout,
  getCurrentUser,
  requestPasswordReset,
  confirmPasswordReset,
  changePassword,
  requestEmailVerification,
  confirmEmailVerification,
  registerStudent
};
