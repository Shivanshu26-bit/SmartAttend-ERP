const mongoose = require("mongoose");

const TERM_TYPES = Object.freeze({
  SEMESTER: "SEMESTER",
  TRIMESTER: "TRIMESTER",
  QUARTER: "QUARTER",
  SUMMER: "SUMMER"
});

const TERM_STATUSES = Object.freeze({
  PLANNED: "PLANNED",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  ARCHIVED: "ARCHIVED"
});

const academicTermSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
      match: [/^[A-Z0-9-]+$/, "Academic term code can contain uppercase letters, numbers, and hyphens only"]
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}-\d{4}$/, "Academic year must use YYYY-YYYY format"],
      index: true
    },
    termType: {
      type: String,
      enum: Object.values(TERM_TYPES),
      default: TERM_TYPES.SEMESTER,
      index: true
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
      max: 12
    },
    startDate: {
      type: Date,
      required: true,
      index: true
    },
    endDate: {
      type: Date,
      required: true,
      index: true
    },
    registrationStartDate: {
      type: Date
    },
    registrationEndDate: {
      type: Date
    },
    attendanceLockDate: {
      type: Date
    },
    status: {
      type: String,
      enum: Object.values(TERM_STATUSES),
      default: TERM_STATUSES.PLANNED,
      index: true
    },
    isCurrent: {
      type: Boolean,
      default: false,
      index: true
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

academicTermSchema.index(
  { code: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
academicTermSchema.index(
  { isCurrent: 1 },
  {
    unique: true,
    partialFilterExpression: { isCurrent: true, isDeleted: false }
  }
);
academicTermSchema.index({ academicYear: 1, sequence: 1, status: 1 });
academicTermSchema.index({ startDate: 1, endDate: 1 });
academicTermSchema.index({ deletedAt: 1 }, { sparse: true });

academicTermSchema.pre("validate", function validateDates(next) {
  if (this.startDate && this.endDate && this.startDate >= this.endDate) {
    next(new Error("Academic term startDate must be before endDate"));
    return;
  }

  if (this.registrationStartDate && this.registrationEndDate && this.registrationStartDate > this.registrationEndDate) {
    next(new Error("Registration start date must be before registration end date"));
    return;
  }

  next();
});

academicTermSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

academicTermSchema.statics.types = TERM_TYPES;
academicTermSchema.statics.statuses = TERM_STATUSES;

module.exports = mongoose.model("AcademicTerm", academicTermSchema);
