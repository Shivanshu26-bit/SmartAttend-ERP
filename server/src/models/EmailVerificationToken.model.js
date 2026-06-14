const crypto = require("crypto");
const mongoose = require("mongoose");

const emailVerificationTokenSchema = new mongoose.Schema(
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
    expiresAt: {
      type: Date,
      required: true
    },
    usedAt: {
      type: Date
    },
    invalidatedAt: {
      type: Date
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

emailVerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

emailVerificationTokenSchema.virtual("isExpired").get(function getIsExpired() {
  return this.expiresAt.getTime() <= Date.now();
});

emailVerificationTokenSchema.virtual("isUsed").get(function getIsUsed() {
  return Boolean(this.usedAt);
});

emailVerificationTokenSchema.virtual("isInvalidated").get(function getIsInvalidated() {
  return Boolean(this.invalidatedAt);
});

emailVerificationTokenSchema.virtual("isActive").get(function getIsActive() {
  return !this.isExpired && !this.isUsed && !this.isInvalidated;
});

emailVerificationTokenSchema.methods.markUsed = function markUsed() {
  this.usedAt = new Date();
  return this.save();
};

emailVerificationTokenSchema.statics.hashToken = function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
};

module.exports = mongoose.model("EmailVerificationToken", emailVerificationTokenSchema);
