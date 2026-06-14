const mongoose = require("mongoose");

const COURSE_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED"
});

const COURSE_TYPES = Object.freeze({
  CORE: "CORE",
  ELECTIVE: "ELECTIVE",
  LAB: "LAB",
  PROJECT: "PROJECT",
  SEMINAR: "SEMINAR"
});

const ACADEMIC_LEVELS = Object.freeze({
  DIPLOMA: "DIPLOMA",
  UG: "UG",
  PG: "PG",
  PHD: "PHD"
});

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 30,
      match: [/^[A-Z0-9-]+$/, "Course code can contain uppercase letters, numbers, and hyphens only"]
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200
    },
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      required: true,
      index: true
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
      index: true
    },
    semester: {
      type: Number,
      required: true,
      default: 1
    },
    academicLevel: {
      type: String,
      enum: Object.values(ACADEMIC_LEVELS),
      default: ACADEMIC_LEVELS.UG,
      index: true
    },
    courseType: {
      type: String,
      enum: Object.values(COURSE_TYPES),
      default: COURSE_TYPES.CORE,
      index: true
    },
    credits: {
      type: Number,
      required: true,
      min: 0,
      max: 30
    },
    weeklyHours: {
      lecture: { type: Number, min: 0, max: 40, default: 0 },
      tutorial: { type: Number, min: 0, max: 40, default: 0 },
      practical: { type: Number, min: 0, max: 40, default: 0 },
      total: { type: Number, min: 0, max: 80, default: 0 }
    },
    coordinators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Faculty"
      }
    ],
    description: {
      type: String,
      trim: true,
      maxlength: 2000
    },
    outcomes: [
      {
        type: String,
        trim: true,
        maxlength: 500
      }
    ],
    status: {
      type: String,
      enum: Object.values(COURSE_STATUSES),
      default: COURSE_STATUSES.ACTIVE,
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

courseSchema.index(
  { department: 1, code: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
courseSchema.index({ department: 1, status: 1, courseType: 1 });
courseSchema.index({ academicLevel: 1, status: 1 });
courseSchema.index({ title: "text", code: "text", description: "text" });
courseSchema.index({ deletedAt: 1 }, { sparse: true });

courseSchema.pre("validate", function normalizeCourse() {
  const hours = this.weeklyHours || {};
  hours.total = Number(hours.lecture || 0) + Number(hours.tutorial || 0) + Number(hours.practical || 0);
  this.weeklyHours = hours;
});

courseSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

courseSchema.statics.statuses = COURSE_STATUSES;
courseSchema.statics.types = COURSE_TYPES;
courseSchema.statics.academicLevels = ACADEMIC_LEVELS;

module.exports = mongoose.model("Course", courseSchema);
