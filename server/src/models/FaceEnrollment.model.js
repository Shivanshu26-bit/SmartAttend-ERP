const mongoose = require("mongoose");

const ENROLLMENT_STATUSES = Object.freeze({
  PENDING: "PENDING",
  ENROLLED: "ENROLLED",
  REJECTED: "REJECTED",
});

const faceEnrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    profile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FaceProfile",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(ENROLLMENT_STATUSES),
      default: ENROLLMENT_STATUSES.PENDING,
      index: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    enrolledAt: {
      type: Date,
      default: null,
    },
    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastAttemptAt: {
      type: Date,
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

faceEnrollmentSchema.index(
  { student: 1, profile: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
faceEnrollmentSchema.index({ status: 1, enrolledAt: -1 });

faceEnrollmentSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

faceEnrollmentSchema.statics.statuses = ENROLLMENT_STATUSES;

module.exports = mongoose.model("FaceEnrollment", faceEnrollmentSchema);
