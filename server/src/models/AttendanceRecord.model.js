const mongoose = require("mongoose");

const STATUS = {
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  LATE: "LATE",
  EXCUSED: "EXCUSED",
  ON_LEAVE: "ON_LEAVE",
  ON_DUTY: "ON_DUTY",
};

const AttendanceRecordSchema = new mongoose.Schema(
  {
    attendanceSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AttendanceSession",
      required: true,
      index: true,
    },
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      default: null,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(STATUS),
      required: true,
    },
    recordedAt: {
      type: Date,
      default: () => new Date(),
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

AttendanceRecordSchema.statics.statuses = STATUS;

AttendanceRecordSchema.index(
  { attendanceSession: 1, student: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
AttendanceRecordSchema.index({ status: 1, recordedAt: -1 });
AttendanceRecordSchema.index({ student: 1, status: 1, recordedAt: -1 });
AttendanceRecordSchema.index({ attendanceSession: 1, status: 1 });

module.exports = mongoose.model("AttendanceRecord", AttendanceRecordSchema);
