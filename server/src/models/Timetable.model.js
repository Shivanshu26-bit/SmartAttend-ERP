const mongoose = require("mongoose");

const DAYS_OF_WEEK = Object.freeze({
  MONDAY: "MONDAY",
  TUESDAY: "TUESDAY",
  WEDNESDAY: "WEDNESDAY",
  THURSDAY: "THURSDAY",
  FRIDAY: "FRIDAY",
  SATURDAY: "SATURDAY",
  SUNDAY: "SUNDAY"
});

const SESSION_TYPES = Object.freeze({
  LECTURE: "LECTURE",
  TUTORIAL: "TUTORIAL",
  PRACTICAL: "PRACTICAL",
  LAB: "LAB",
  SEMINAR: "SEMINAR"
});

const TIMETABLE_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  CANCELLED: "CANCELLED",
  ARCHIVED: "ARCHIVED"
});

const RECURRENCE_TYPES = Object.freeze({
  WEEKLY: "WEEKLY",
  ODD_WEEK: "ODD_WEEK",
  EVEN_WEEK: "EVEN_WEEK",
  CUSTOM: "CUSTOM"
});

const timeToMinutes = (value) => {
  const [hours, minutes] = String(value).split(":").map(Number);
  return hours * 60 + minutes;
};

const timetableSchema = new mongoose.Schema(
  {
    academicTerm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicTerm",
      required: true,
      index: true
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
      index: true
    },
    program: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      required: true,
      index: true
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      required: true,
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
    semester: {
      type: Number,
      min: 1,
      max: 20,
      index: true
    },
    dayOfWeek: {
      type: String,
      enum: Object.values(DAYS_OF_WEEK),
      required: true,
      index: true
    },
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "startTime must use HH:mm 24-hour format"]
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "endTime must use HH:mm 24-hour format"]
    },
    sessionType: {
      type: String,
      enum: Object.values(SESSION_TYPES),
      default: SESSION_TYPES.LECTURE,
      index: true
    },
    recurrence: {
      type: String,
      enum: Object.values(RECURRENCE_TYPES),
      default: RECURRENCE_TYPES.WEEKLY
    },
    room: {
      type: String,
      trim: true,
      maxlength: 80,
      index: true
    },
    building: {
      type: String,
      trim: true,
      maxlength: 120
    },
    campus: {
      type: String,
      trim: true,
      maxlength: 120
    },
    isOnline: {
      type: Boolean,
      default: false
    },
    meetingUrl: {
      type: String,
      trim: true,
      maxlength: 2048
    },
    effectiveFrom: {
      type: Date,
      required: true
    },
    effectiveTo: {
      type: Date,
      required: true
    },
    geofence: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Geofence"
    },
    status: {
      type: String,
      enum: Object.values(TIMETABLE_STATUSES),
      default: TIMETABLE_STATUSES.ACTIVE,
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

timetableSchema.index({ academicTerm: 1, department: 1, section: 1, dayOfWeek: 1, startTime: 1 });
timetableSchema.index({ faculty: 1, academicTerm: 1, dayOfWeek: 1, startTime: 1, endTime: 1 });
timetableSchema.index({ course: 1, academicTerm: 1, section: 1 });
timetableSchema.index({ room: 1, dayOfWeek: 1, startTime: 1, endTime: 1 }, { sparse: true });
timetableSchema.index({ status: 1, effectiveFrom: 1, effectiveTo: 1 });
timetableSchema.index({ deletedAt: 1 }, { sparse: true });

timetableSchema.pre("validate", function validateTimetable() {
  if (this.startTime && this.endTime && timeToMinutes(this.startTime) >= timeToMinutes(this.endTime)) {
    throw new Error("Timetable startTime must be before endTime");
  }

  if (this.effectiveFrom && this.effectiveTo && this.effectiveFrom > this.effectiveTo) {
    throw new Error("Timetable effectiveFrom must be before effectiveTo");
  }

  if (this.isOnline && !this.meetingUrl) {
    throw new Error("Online timetable entries require meetingUrl");
  }
});

timetableSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

timetableSchema.statics.days = DAYS_OF_WEEK;
timetableSchema.statics.sessionTypes = SESSION_TYPES;
timetableSchema.statics.statuses = TIMETABLE_STATUSES;
timetableSchema.statics.recurrenceTypes = RECURRENCE_TYPES;
timetableSchema.statics.timeToMinutes = timeToMinutes;

module.exports = mongoose.model("Timetable", timetableSchema);
