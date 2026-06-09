const mongoose = require("mongoose");

const PlacementDriveSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    jobRole: {
      type: String,
      required: true,
      trim: true
    },
    package: {
      type: Number, // package in LPA (Lakhs Per Annum)
      required: true
    },
    locations: [
      {
        type: String,
        trim: true
      }
    ],
    branches: [
      {
        type: String, // E.g., ["CSE", "ECE", "IT"]
        trim: true
      }
    ],
    cgpaCutoff: {
      type: Number,
      default: 0
    },
    batch: {
      type: String, // E.g., "2026"
      required: true,
      index: true
    },
    driveDate: {
      type: Date
    },
    status: {
      type: String,
      enum: ["UPCOMING", "ACTIVE", "COMPLETED", "CANCELLED"],
      default: "UPCOMING",
      index: true
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

module.exports = mongoose.model("PlacementDrive", PlacementDriveSchema);
