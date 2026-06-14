const mongoose = require("mongoose");

const FACULTY_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  ON_LEAVE: "ON_LEAVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED"
});

const DESIGNATIONS = Object.freeze({
  PROFESSOR: "PROFESSOR",
  ASSOCIATE_PROFESSOR: "ASSOCIATE_PROFESSOR",
  ASSISTANT_PROFESSOR: "ASSISTANT_PROFESSOR",
  LECTURER: "LECTURER",
  VISITING_FACULTY: "VISITING_FACULTY",
  LAB_INSTRUCTOR: "LAB_INSTRUCTOR"
});

const EMPLOYMENT_TYPES = Object.freeze({
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  CONTRACT: "CONTRACT",
  VISITING: "VISITING"
});

const facultySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    employeeId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
      match: [/^[A-Z0-9-]+$/, "Employee ID can contain uppercase letters, numbers, and hyphens only"]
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
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course"
      }
    ],
    designation: {
      type: String,
      enum: Object.values(DESIGNATIONS),
      required: true,
      index: true
    },
    employmentType: {
      type: String,
      enum: Object.values(EMPLOYMENT_TYPES),
      default: EMPLOYMENT_TYPES.FULL_TIME,
      index: true
    },
    joiningDate: {
      type: Date
    },
    officeLocation: {
      type: String,
      trim: true,
      maxlength: 180
    },
    officialEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      validate: {
        validator: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "Official email is invalid"
      }
    },
    phoneExtension: {
      type: String,
      trim: true,
      maxlength: 20
    },
    expertise: [
      {
        type: String,
        trim: true,
        maxlength: 120
      }
    ],
    qualifications: [
      {
        degree: { type: String, trim: true, maxlength: 120 },
        field: { type: String, trim: true, maxlength: 120 },
        institution: { type: String, trim: true, maxlength: 180 },
        year: { type: Number, min: 1900, max: 2200 }
      }
    ],
    status: {
      type: String,
      enum: Object.values(FACULTY_STATUSES),
      default: FACULTY_STATUSES.ACTIVE,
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

facultySchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
facultySchema.index(
  { employeeId: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
facultySchema.index({ department: 1, status: 1, designation: 1 });
facultySchema.index({ officialEmail: 1 }, { sparse: true });
facultySchema.index({ employeeId: "text", officialEmail: "text", expertise: "text" });
facultySchema.index({ deletedAt: 1 }, { sparse: true });

facultySchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

facultySchema.statics.statuses = FACULTY_STATUSES;
facultySchema.statics.designations = DESIGNATIONS;
facultySchema.statics.employmentTypes = EMPLOYMENT_TYPES;

module.exports = mongoose.model("Faculty", facultySchema);
