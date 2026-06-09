const mongoose = require("mongoose");

const FeeStructureSchema = new mongoose.Schema(
  {
    programCode: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    semester: {
      type: Number,
      required: true,
      index: true
    },
    tuitionFee: {
      type: Number,
      required: true
    },
    examFee: {
      type: Number,
      default: 0
    },
    otherCharges: {
      type: Number,
      default: 0
    },
    dueDate: {
      type: Date,
      required: true
    },
    finePerDay: {
      type: Number,
      default: 50
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true
  }
);

FeeStructureSchema.index({ programCode: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model("FeeStructure", FeeStructureSchema);
