const mongoose = require("mongoose");

const documentTemplateSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["BONAFIDE", "NOC"],
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
    },
    bodyTemplate: {
      type: String,
      required: true,
    },
    signatureName: {
      type: String,
      default: "Registrar office",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model("DocumentTemplate", documentTemplateSchema);
