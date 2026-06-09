const mongoose = require("mongoose");

const PlacementApplicationSchema = new mongoose.Schema(
  {
    placementDrive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PlacementDrive",
      required: true,
      index: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true
    },
    resumeUrl: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: ["APPLIED", "SHORTLISTED", "INTERVIEWING", "SELECTED", "REJECTED"],
      default: "APPLIED",
      index: true
    },
    comments: {
      type: String,
      trim: true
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

// Guarantee unique application per student per drive
PlacementApplicationSchema.index({ placementDrive: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("PlacementApplication", PlacementApplicationSchema);
