const mongoose = require("mongoose");

const ProxyAttemptSchema = new mongoose.Schema(
  {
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
    attemptType: {
      type: String,
      enum: ["FACE_MISMATCH", "GPS_DISTANCE", "GEOFENCE_BREACH", "LIVENESS_FAILURE", "SESSION_CLOSED"],
      required: true,
      index: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: () => new Date(),
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("ProxyAttempt", ProxyAttemptSchema);
