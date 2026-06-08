const crypto = require("crypto");
const User = require("../../models/User.model");
const AuditLog = require("../../models/AuditLog.model");
const { ROLES, getDefaultPermissionsForRole } = require("../../config/roles");
const logger = require("../../utils/logger");

const ensureProductionPassword = (password) => {
  const nodeEnv = process.env.NODE_ENV || "development";

  if (nodeEnv === "production" && (!password || password.length < 14)) {
    throw new Error("ADMIN_PASSWORD must be at least 14 characters in production");
  }
};

const buildAdminPayload = (overrides = {}) => {
  const password = overrides.password || process.env.ADMIN_PASSWORD || crypto.randomBytes(18).toString("base64url");
  ensureProductionPassword(password);

  return {
    email: overrides.email || process.env.ADMIN_EMAIL || "admin@smartattend.edu",
    passwordHash: password,
    role: ROLES.ADMIN,
    permissions: getDefaultPermissionsForRole(ROLES.ADMIN),
    status: User.statuses.ACTIVE,
    firstName: overrides.firstName || process.env.ADMIN_FIRST_NAME || "System",
    lastName: overrides.lastName || process.env.ADMIN_LAST_NAME || "Administrator",
    universityId: overrides.universityId || process.env.ADMIN_UNIVERSITY_ID || "SMARTATTEND-ADMIN",
    emailVerifiedAt: new Date(),
    metadata: {
      seeded: true,
      seedName: "seedAdmin"
    }
  };
};

const seedAdmin = async (overrides = {}) => {
  const payload = buildAdminPayload(overrides);
  const existingAdmin = await User.findOne({
    email: User.normalizeEmail(payload.email),
    isDeleted: { $ne: true }
  });

  if (existingAdmin) {
    logger.info("Admin seed skipped because admin user already exists", {
      userId: existingAdmin._id,
      email: existingAdmin.email
    });

    return {
      created: false,
      user: existingAdmin,
      generatedPassword: null
    };
  }

  const user = await User.create(payload);

  await AuditLog.create({
    actor: user._id,
    actorRole: ROLES.ADMIN,
    actorEmail: user.email,
    action: "admin.seeded",
    entityType: "User",
    entityId: user._id,
    status: "SUCCESS",
    message: "Initial administrator account seeded",
    createdBySystem: true,
    metadata: {
      seedName: "seedAdmin"
    }
  });

  logger.info("Admin user seeded", {
    userId: user._id,
    email: user.email
  });

  return {
    created: true,
    user,
    generatedPassword: overrides.password || process.env.ADMIN_PASSWORD ? null : payload.passwordHash
  };
};

module.exports = seedAdmin;
