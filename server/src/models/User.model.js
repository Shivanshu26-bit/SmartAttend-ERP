const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { PERMISSION_VALUES } = require("../../../shared/constants/permissions");
const {
  ROLES,
  ROLE_VALUES,
  getDefaultPermissionsForRole
} = require("../../../shared/constants/roles");

const USER_STATUSES = Object.freeze({
  PENDING: "PENDING",
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  ARCHIVED: "ARCHIVED"
});

const USER_STATUS_VALUES = Object.freeze(Object.values(USER_STATUSES));

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const userSchema = new mongoose.Schema(
  {
    universityId: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 40
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      validate: {
        validator: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "A valid email address is required"
      }
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      index: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ROLE_VALUES,
      required: true,
      index: true
    },
    permissions: {
      type: [
        {
          type: String,
          enum: PERMISSION_VALUES
        }
      ],
      default: undefined
    },
    status: {
      type: String,
      enum: USER_STATUS_VALUES,
      default: USER_STATUSES.PENDING,
      index: true
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80
    },
    middleName: {
      type: String,
      trim: true,
      maxlength: 80
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 180
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      validate: {
        validator: (value) => !value || /^\+?[0-9\s().-]{7,20}$/.test(value),
        message: "Phone number format is invalid"
      }
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 2048
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      index: true
    },
    studentProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      index: true
    },
    facultyProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      index: true
    },
    parentProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ParentProfile",
      index: true
    },
    adminProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AdminProfile",
      index: true
    },
    emailVerifiedAt: {
      type: Date
    },
    passwordChangedAt: {
      type: Date
    },
    lastLoginAt: {
      type: Date
    },
    lastLoginIp: {
      type: String,
      trim: true,
      maxlength: 64
    },
    failedLoginCount: {
      type: Number,
      min: 0,
      default: 0
    },
    lockUntil: {
      type: Date
    },
    mfaEnabled: {
      type: Boolean,
      default: false
    },
    mfaSecret: {
      type: String,
      select: false
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: {
      type: Date
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    deletionReason: {
      type: String,
      trim: true,
      maxlength: 500
    }
  },
  {
    timestamps: true,
    versionKey: false,
    minimize: false,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.mfaSecret;
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true
    }
  }
);

userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
userSchema.index(
  { universityId: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false, universityId: { $exists: true } }
  }
);
userSchema.index({ role: 1, status: 1, isDeleted: 1 });
userSchema.index({ department: 1, role: 1, status: 1 });
userSchema.index({ displayName: "text", email: "text", universityId: "text" });
userSchema.index({ deletedAt: 1 }, { sparse: true });
userSchema.index({ createdAt: -1 });
userSchema.index({ lastLoginAt: -1 }, { sparse: true });

userSchema.virtual("fullName").get(function getFullName() {
  return [this.firstName, this.middleName, this.lastName].filter(Boolean).join(" ");
});

userSchema.virtual("isLocked").get(function getIsLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
});

userSchema.pre("validate", function normalizeUser() {
  if (this.email) {
    this.email = normalizeEmail(this.email);
  }

  if (!this.displayName) {
    this.displayName = [this.firstName, this.middleName, this.lastName].filter(Boolean).join(" ");
  }

  if (!this.permissions || this.permissions.length === 0) {
    this.permissions = [...getDefaultPermissionsForRole(this.role)];
  }
});

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("passwordHash")) {
    return;
  }

  const alreadyHashed = /^\$2[aby]\$/.test(this.passwordHash);
  if (!alreadyHashed) {
    const salt = await bcrypt.genSalt(12);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  }

  this.passwordChangedAt = new Date();
});

userSchema.methods.verifyPassword = function verifyPassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.hasPermission = function hasPermission(permission) {
  return this.permissions.includes(permission);
};

userSchema.methods.hasAnyPermission = function hasAnyPermission(permissions) {
  return permissions.some((permission) => this.hasPermission(permission));
};

userSchema.methods.softDelete = function softDelete({ deletedBy, reason } = {}) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedBy;
  this.deletionReason = reason;
  this.status = USER_STATUSES.ARCHIVED;
  return this.save();
};

userSchema.methods.restore = function restore() {
  this.isDeleted = false;
  this.deletedAt = undefined;
  this.deletedBy = undefined;
  this.deletionReason = undefined;
  if (this.status === USER_STATUSES.ARCHIVED) {
    this.status = USER_STATUSES.ACTIVE;
  }
  return this.save();
};

userSchema.statics.normalizeEmail = normalizeEmail;
userSchema.statics.roles = ROLES;
userSchema.statics.statuses = USER_STATUSES;

userSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

module.exports = mongoose.model("User", userSchema);
