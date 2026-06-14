const mongoose = require("mongoose");

const GEOFENCE_STATUSES = Object.freeze({
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  DEPRECATED: "DEPRECATED",
});

const geofenceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    center: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180,
      },
    },
    radiusMeters: {
      type: Number,
      required: true,
      min: 1,
      max: 40000000,
    },
    campus: {
      type: String,
      trim: true,
      maxlength: 120,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(GEOFENCE_STATUSES),
      default: GEOFENCE_STATUSES.ACTIVE,
      index: true,
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: undefined,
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

geofenceSchema.index({ name: "text", description: "text" });

geofenceSchema.query.notDeleted = function notDeleted() {
  return this.where({ isDeleted: false });
};

geofenceSchema.statics.statuses = GEOFENCE_STATUSES;

module.exports = mongoose.model("Geofence", geofenceSchema);
