const crypto = require("crypto");
const mongoose = require("mongoose");

const passwordResetTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false
    },
    requestedByIp: {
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
    usedAt: {
      type: Date
    },
    invalidatedAt: {
      type: Date
    },
    invalidationReason: {
      type: String,
      trim: true,
      maxlength: 300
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

passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
passwordResetTokenSchema.index({ user: 1, usedAt: 1, invalidatedAt: 1 });
passwordResetTokenSchema.index({ createdAt: -1 });

passwordResetTokenSchema.virtual("isExpired").get(function getIsExpired() {
  return this.expiresAt.getTime() <= Date.now();
});

passwordResetTokenSchema.virtual("isUsed").get(function getIsUsed() {
  return Boolean(this.usedAt);
});

passwordResetTokenSchema.virtual("isInvalidated").get(function getIsInvalidated() {
  return Boolean(this.invalidatedAt);
});

passwordResetTokenSchema.virtual("isActive").get(function getIsActive() {
  return !this.isExpired && !this.isUsed && !this.isInvalidated;
});

passwordResetTokenSchema.methods.markUsed = function markUsed() {
  this.usedAt = new Date();
  return this.save();
};

passwordResetTokenSchema.methods.invalidate = function invalidate(reason) {
  this.invalidatedAt = new Date();
  this.invalidationReason = reason;
  return this.save();
};

passwordResetTokenSchema.statics.hashToken = function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
};

module.exports = mongoose.model("PasswordResetToken", passwordResetTokenSchema);
