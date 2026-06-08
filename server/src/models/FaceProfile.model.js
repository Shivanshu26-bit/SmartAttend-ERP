const mongoose = require("mongoose");

const OWNER_MODELS = Object.freeze({
  STUDENT: "Student",
  FACULTY: "Faculty",
});

const faceProfileSchema = new mongoose.Schema(
  {
    ownerModel: {
      type: String,
      required: true,
      enum: Object.values(OWNER_MODELS),
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "ownerModel",
      index: true,
    },
    descriptor: {
      type: [Number],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "Face descriptor must be a non-empty array of numbers",
      },
    },
    images: [
      {
        type: String,
        trim: true,
        maxlength: 2048,
      },
    ],
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

faceProfileSchema.index(
  { ownerModel: 1, ownerId: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
faceProfileSchema.index({ verifiedAt: -1 });
faceProfileSchema.index({ active: 1 });

faceProfileSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

faceProfileSchema.statics.ownerModels = OWNER_MODELS;

module.exports = mongoose.model("FaceProfile", faceProfileSchema);
