const crypto = require("crypto");
const mongoose = require("mongoose");

const refreshTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Device",
      index: true
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false
    },
    sessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128,
      index: true
    },
    familyId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 128,
      index: true
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 64
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 1024
    },
    expiresAt: {
      type: Date,
      required: true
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
    replacedByToken: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RefreshToken"
    },
    lastUsedAt: {
      type: Date
    }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.tokenHash;
        return ret;
      }
    },
    toObject: {
      virtuals: true
    }
  }
);

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
refreshTokenSchema.index({ user: 1, sessionId: 1, revokedAt: 1 });
refreshTokenSchema.index({ user: 1, device: 1, createdAt: -1 });
refreshTokenSchema.index({ familyId: 1, revokedAt: 1 });

refreshTokenSchema.virtual("isExpired").get(function getIsExpired() {
  return this.expiresAt.getTime() <= Date.now();
});

refreshTokenSchema.virtual("isRevoked").get(function getIsRevoked() {
  return Boolean(this.revokedAt);
});

refreshTokenSchema.virtual("isActive").get(function getIsActive() {
  return !this.isRevoked && !this.isExpired;
});

refreshTokenSchema.methods.revoke = function revoke({ revokedBy, reason, replacedByToken } = {}) {
  this.revokedAt = new Date();
  this.revokedBy = revokedBy;
  this.revokeReason = reason;
  this.replacedByToken = replacedByToken;
  return this.save();
};

refreshTokenSchema.statics.hashToken = function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
};

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
