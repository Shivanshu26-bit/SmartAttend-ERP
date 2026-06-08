const mongoose = require("mongoose");

const STATUS = {
  DRAFT: "DRAFT",
  SCHEDULED: "SCHEDULED",
  OPEN: "OPEN",
  CLOSED: "CLOSED",
  CANCELLED: "CANCELLED",
};

const TYPE = {
  LECTURE: "LECTURE",
  TUTORIAL: "TUTORIAL",
  PRACTICAL: "PRACTICAL",
  EXAM: "EXAM",
  OTHER: "OTHER",
};

const AttendanceSessionSchema = new mongoose.Schema(
  {
    academicTerm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicTerm",
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      required: true,
    },
    timetableEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Timetable",
      default: null,
    },
    section: {
      type: String,
      trim: true,
      uppercase: true,
      required: true,
    },
    sessionDate: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      trim: true,
      required: true,
    },
    endTime: {
      type: String,
      trim: true,
      required: true,
    },
    sessionType: {
      type: String,
      enum: Object.values(TYPE),
      default: TYPE.LECTURE,
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    mode: {
      type: String,
      enum: ["IN_PERSON", "ONLINE", "HYBRID"],
      default: "IN_PERSON",
    },
    meetingUrl: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.SCHEDULED,
    },
    openedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    canceledAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

AttendanceSessionSchema.statics.statuses = STATUS;
AttendanceSessionSchema.statics.types = TYPE;

AttendanceSessionSchema.index({
  academicTerm: 1,
  course: 1,
  section: 1,
  sessionDate: 1,
});
AttendanceSessionSchema.index({ status: 1, sessionDate: -1 });

AttendanceSessionSchema.pre("save", function (next) {
  if (this.startTime && this.endTime && this.startTime >= this.endTime) {
    const error = new Error("Session end time must be later than start time.");
    return next(error);
  }
  next();
});

module.exports = mongoose.model("AttendanceSession", AttendanceSessionSchema);
