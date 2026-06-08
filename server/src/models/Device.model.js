const crypto = require("crypto");
const mongoose = require("mongoose");

const DEVICE_TYPES = Object.freeze({
  MOBILE: "MOBILE",
  TABLET: "TABLET",
  DESKTOP: "DESKTOP",
  UNKNOWN: "UNKNOWN"
});

const deviceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    deviceId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128
    },
    fingerprintHash: {
      type: String,
      required: true,
      select: false
    },
    name: {
      type: String,
      trim: true,
      maxlength: 120
    },
    type: {
      type: String,
      enum: Object.values(DEVICE_TYPES),
      default: DEVICE_TYPES.UNKNOWN,
      index: true
    },
    platform: {
      type: String,
      trim: true,
      maxlength: 120
    },
    browser: {
      type: String,
      trim: true,
      maxlength: 120
    },
    os: {
      type: String,
      trim: true,
      maxlength: 120
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 1024
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 64
    },
    trusted: {
      type: Boolean,
      default: false,
      index: true
    },
    trustedAt: {
      type: Date
    },
    trustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    revokedAt: {
      type: Date
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    revokeReason: {
      type: String,
      trim: true,
      maxlength: 300
    },
    lastSeenAt: {
      type: Date,
      index: true
    },
    pushSubscription: {
      endpoint: { type: String, trim: true, maxlength: 2048 },
      expirationTime: { type: Date },
      keys: {
        p256dh: { type: String, trim: true },
        auth: { type: String, trim: true, select: false }
      }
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
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.fingerprintHash;
        if (ret.pushSubscription && ret.pushSubscription.keys) {
          delete ret.pushSubscription.keys.auth;
        }
        return ret;
      }
    },
    toObject: {
      virtuals: true
    }
  }
);

deviceSchema.index(
  { user: 1, deviceId: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
deviceSchema.index(
  { user: 1, fingerprintHash: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
deviceSchema.index({ user: 1, trusted: 1, revokedAt: 1, isDeleted: 1 });
deviceSchema.index({ lastSeenAt: -1 });
deviceSchema.index({ deletedAt: 1 }, { sparse: true });

deviceSchema.virtual("isRevoked").get(function getIsRevoked() {
  return Boolean(this.revokedAt);
});

deviceSchema.virtual("isActive").get(function getIsActive() {
  return !this.isDeleted && !this.isRevoked;
});

deviceSchema.pre("validate", function normalizeDevice(next) {
  if (!this.lastSeenAt) {
    this.lastSeenAt = new Date();
  }

  next();
});

deviceSchema.methods.markTrusted = function markTrusted(trustedBy) {
  this.trusted = true;
  this.trustedAt = new Date();
  this.trustedBy = trustedBy;
  return this.save();
};

deviceSchema.methods.revoke = function revoke({ revokedBy, reason } = {}) {
  this.trusted = false;
  this.revokedAt = new Date();
  this.revokedBy = revokedBy;
  this.revokeReason = reason;
  return this.save();
};

deviceSchema.methods.softDelete = function softDelete(deletedBy) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedBy;
  this.trusted = false;
  return this.save();
};

deviceSchema.statics.hashFingerprint = function hashFingerprint(fingerprint) {
  return crypto.createHash("sha256").update(String(fingerprint)).digest("hex");
};

deviceSchema.statics.types = DEVICE_TYPES;

deviceSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

module.exports = mongoose.model("Device", deviceSchema);
