const mongoose = require("mongoose");

const DEPARTMENT_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ARCHIVED: "ARCHIVED"
});

const DEPARTMENT_TYPES = Object.freeze({
  ACADEMIC: "ACADEMIC",
  ADMINISTRATIVE: "ADMINISTRATIVE",
  CENTER: "CENTER"
});

const departmentSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 20,
      match: [/^[A-Z0-9-]+$/, "Department code can contain uppercase letters, numbers, and hyphens only"]
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160
    },
    shortName: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 24
    },
    type: {
      type: String,
      enum: Object.values(DEPARTMENT_TYPES),
      default: DEPARTMENT_TYPES.ACADEMIC,
      index: true
    },
    school: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "School",
      index: true
    },
    parentDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      index: true
    },
    headOfDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      index: true
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      validate: {
        validator: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: "Department contact email is invalid"
      }
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: 20,
      validate: {
        validator: (value) => !value || /^\+?[0-9\s().-]{7,20}$/.test(value),
        message: "Department contact phone is invalid"
      }
    },
    officeLocation: {
      type: String,
      trim: true,
      maxlength: 180
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: Object.values(DEPARTMENT_STATUSES),
      default: DEPARTMENT_STATUSES.ACTIVE,
      index: true
    },
    establishedOn: {
      type: Date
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

departmentSchema.index(
  { code: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
departmentSchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);
departmentSchema.index({ status: 1, type: 1, isDeleted: 1 });
departmentSchema.index({ school: 1, status: 1 });
departmentSchema.index({ name: "text", code: "text", shortName: "text", school: "text" });
departmentSchema.index({ deletedAt: 1 }, { sparse: true });

departmentSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

departmentSchema.methods.softDelete = function softDelete({ deletedBy, reason } = {}) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = deletedBy;
  this.deletionReason = reason;
  this.status = DEPARTMENT_STATUSES.ARCHIVED;
  return this.save();
};

departmentSchema.methods.restore = function restore() {
  this.isDeleted = false;
  this.deletedAt = undefined;
  this.deletedBy = undefined;
  this.deletionReason = undefined;
  if (this.status === DEPARTMENT_STATUSES.ARCHIVED) {
    this.status = DEPARTMENT_STATUSES.ACTIVE;
  }
  return this.save();
};

departmentSchema.statics.statuses = DEPARTMENT_STATUSES;
departmentSchema.statics.types = DEPARTMENT_TYPES;

module.exports = mongoose.model("Department", departmentSchema);
