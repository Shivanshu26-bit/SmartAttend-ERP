const mongoose = require("mongoose");

const CHALLENGE_TYPES = Object.freeze({
  BLINK: "BLINK",
  HEAD_MOVEMENT: "HEAD_MOVEMENT",
});

const ATTEMPT_STATUS = Object.freeze({
  PASS: "PASS",
  FAIL: "FAIL",
});

const livenessAttemptSchema = new mongoose.Schema(
  {
    challengeId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    attendanceSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AttendanceSession",
      default: null,
      index: true,
    },
    challengeType: {
      type: String,
      enum: Object.values(CHALLENGE_TYPES),
      required: true,
      index: true,
    },
    challengeValue: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    score: {
      type: Number,
      min: 0,
      max: 1,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(ATTEMPT_STATUS),
      required: true,
      index: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

livenessAttemptSchema.index({ student: 1, challengeId: 1, createdAt: -1 });
livenessAttemptSchema.index({ attendanceSession: 1, status: 1 });

livenessAttemptSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

livenessAttemptSchema.statics.challengeTypes = CHALLENGE_TYPES;
livenessAttemptSchema.statics.statuses = ATTEMPT_STATUS;

module.exports = mongoose.model("LivenessAttempt", livenessAttemptSchema);
