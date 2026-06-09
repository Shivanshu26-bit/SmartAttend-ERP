const mongoose = require("mongoose");

const ParentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      unique: true
    },
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        index: true
      }
    ],
    relationship: {
      type: String,
      enum: ["FATHER", "MOTHER", "GUARDIAN", "OTHER"],
      default: "GUARDIAN"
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

module.exports = mongoose.model("ParentProfile", ParentProfileSchema);
