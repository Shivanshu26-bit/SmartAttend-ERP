const mongoose = require("mongoose");

const ODLeaveSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: false,
      index: true,
    },
    academicEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AcademicEvent",
      default: null,
      index: true,
    },
    studentName: {
      type: String,
      default: "",
    },
    rollNumber: {
      type: String,
      default: "",
    },
    departmentName: {
      type: String,
      default: "",
    },
    semester: {
      type: String,
      default: "",
    },
    section: {
      type: String,
      default: "",
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    supportingDocument: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actionedAt: {
      type: Date,
      default: null,
    },
    proofUrl: {
      type: String,
      default: "",
    },
    invitationUrl: {
      type: String,
      default: "",
    },
    certificateUrl: {
      type: String,
      default: "",
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    affectedLectures: [
      {
        course: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Course"
        },
        startTime: String,
        endTime: String,
        dayOfWeek: String,
        room: String
      }
    ],
    comments: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        comment: {
          type: String,
          required: true,
          trim: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("ODLeave", ODLeaveSchema);
