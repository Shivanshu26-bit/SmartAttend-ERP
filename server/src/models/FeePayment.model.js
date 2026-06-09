const mongoose = require("mongoose");

const FeePaymentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true
    },
    feeStructure: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FeeStructure",
      required: true,
      index: true
    },
    amountPaid: {
      type: Number,
      required: true,
      default: 0
    },
    scholarship: {
      type: Number,
      default: 0 // In Absolute Amount
    },
    concession: {
      type: Number,
      default: 0
    },
    finePaid: {
      type: Number,
      default: 0
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    paymentMethod: {
      type: String,
      enum: ["CARD", "UPI", "NETBANKING", "CASH", "CHALLAN"],
      default: "UPI"
    },
    status: {
      type: String,
      enum: ["PAID", "PARTIAL", "DUE"],
      default: "DUE",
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

// Unique payment mapping per student per feeStructure to track status
FeePaymentSchema.index({ student: 1, feeStructure: 1 }, { unique: true });

module.exports = mongoose.model("FeePayment", FeePaymentSchema);
