const mongoose = require("mongoose");

const STUDENT_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  DETAINED: "DETAINED",
  GRADUATED: "GRADUATED",
  TRANSFERRED: "TRANSFERRED",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED"
});

const PROGRAM_LEVELS = Object.freeze({
  DIPLOMA: "DIPLOMA",
  UG: "UG",
  PG: "PG",
  PHD: "PHD"
});

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    rollNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
      match: [/^[A-Z0-9-]+$/, "Roll number can contain uppercase letters, numbers, and hyphens only"]
    },
    registrationNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 60
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
      index: true
    },
    program: {
      name: { type: String, required: true, trim: true, maxlength: 160 },
      code: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
      level: {
        type: String,
        enum: Object.values(PROGRAM_LEVELS),
        default: PROGRAM_LEVELS.UG
      }
    },
    batchYear: {
      type: Number,
      required: true,
      min: 1900,
      max: 2200,
      index: true
    },
    currentSemester: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
      index: true
    },
    section: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 20,
      index: true
    },
    admissionDate: {
      type: Date
    },
    guardian: {
      name: { type: String, trim: true, maxlength: 160 },
      relationship: { type: String, trim: true, maxlength: 80 },
      phone: {
        type: String,
        trim: true,
        maxlength: 20,
        validate: {
          validator: (value) => !value || /^\+?[0-9\s().-]{7,20}$/.test(value),
          message: "Guardian phone is invalid"
        }
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 254,
        validate: {
          validator: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
          message: "Guardian email is invalid"
        }
      }
    },
    status: {
      type: String,
      enum: Object.values(STUDENT_STATUSES),
      default: STUDENT_STATUSES.ACTIVE,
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

studentSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
studentSchema.index(
  { rollNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
studentSchema.index(
  { registrationNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
studentSchema.index({ department: 1, batchYear: 1, currentSemester: 1, section: 1, status: 1 });
studentSchema.index({ "program.code": 1, batchYear: 1, status: 1 });
studentSchema.index({ rollNumber: "text", registrationNumber: "text", "program.name": "text" });
studentSchema.index({ deletedAt: 1 }, { sparse: true });

studentSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

studentSchema.statics.statuses = STUDENT_STATUSES;
studentSchema.statics.programLevels = PROGRAM_LEVELS;

module.exports = mongoose.model("Student", studentSchema);
