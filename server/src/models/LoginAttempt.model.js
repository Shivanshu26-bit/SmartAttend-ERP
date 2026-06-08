const mongoose = require("mongoose");

const LOGIN_OUTCOMES = Object.freeze({
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  LOCKED: "LOCKED",
  MFA_REQUIRED: "MFA_REQUIRED"
});

const loginAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      index: true
    },
    outcome: {
      type: String,
      enum: Object.values(LOGIN_OUTCOMES),
      required: true,
      index: true
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 300
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 64,
      index: true
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 1024
    },
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Device",
      index: true
    },
    deviceFingerprint: {
      type: String,
      trim: true,
      maxlength: 256,
      index: true
    },
    requestId: {
      type: String,
      trim: true,
      maxlength: 128,
      index: true
    },
    location: {
      country: { type: String, trim: true, maxlength: 80 },
      region: { type: String, trim: true, maxlength: 80 },
      city: { type: String, trim: true, maxlength: 120 },
      latitude: { type: Number, min: -90, max: 90 },
      longitude: { type: Number, min: -180, max: 180 }
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 1000 * 60 * 60 * 24 * 180)
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

loginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
loginAttemptSchema.index({ email: 1, attemptedAt: -1 });
loginAttemptSchema.index({ user: 1, attemptedAt: -1 });
loginAttemptSchema.index({ ipAddress: 1, attemptedAt: -1 });
loginAttemptSchema.index({ outcome: 1, attemptedAt: -1 });

loginAttemptSchema.pre("validate", function normalizeLoginAttempt(next) {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }

  next();
});

loginAttemptSchema.statics.outcomes = LOGIN_OUTCOMES;

module.exports = mongoose.model("LoginAttempt", loginAttemptSchema);
