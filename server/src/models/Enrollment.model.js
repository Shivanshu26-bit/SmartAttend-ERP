const mongoose = require("mongoose");

const ENROLLMENT_STATUSES = Object.freeze({
  ENROLLED: "ENROLLED",
  DROPPED: "DROPPED",
  COMPLETED: "COMPLETED",
  WITHDRAWN: "WITHDRAWN"
});

const ENROLLMENT_TYPES = Object.freeze({
  REGULAR: "REGULAR",
  REPEAT: "REPEAT",
  BACKLOG: "BACKLOG",
  AUDIT: "AUDIT"
});

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true
    },
    academicTerm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicTerm",
      required: true,
      index: true
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      index: true
    },
    section: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 20,
      index: true
    },
    batchYear: {
      type: Number,
      min: 1900,
      max: 2200,
      index: true
    },
    enrollmentType: {
      type: String,
      enum: Object.values(ENROLLMENT_TYPES),
      default: ENROLLMENT_TYPES.REGULAR,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(ENROLLMENT_STATUSES),
      default: ENROLLMENT_STATUSES.ENROLLED,
      index: true
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    droppedAt: {
      type: Date
    },
    dropReason: {
      type: String,
      trim: true,
      maxlength: 500
    },
    attendanceRequirementPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 75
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
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

enrollmentSchema.index(
  { student: 1, course: 1, academicTerm: 1, section: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
enrollmentSchema.index({ course: 1, academicTerm: 1, section: 1, status: 1 });
enrollmentSchema.index({ student: 1, academicTerm: 1, status: 1 });
enrollmentSchema.index({ faculty: 1, academicTerm: 1, status: 1 });
enrollmentSchema.index({ deletedAt: 1 }, { sparse: true });

enrollmentSchema.pre("validate", function normalizeEnrollment(next) {
  if (this.status === ENROLLMENT_STATUSES.DROPPED && !this.droppedAt) {
    this.droppedAt = new Date();
  }

  next();
});

enrollmentSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

enrollmentSchema.statics.statuses = ENROLLMENT_STATUSES;
enrollmentSchema.statics.types = ENROLLMENT_TYPES;

module.exports = mongoose.model("Enrollment", enrollmentSchema);
