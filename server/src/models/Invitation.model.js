const crypto = require("crypto");
const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true
    },
    role: {
      type: String,
      required: true,
      enum: ["FACULTY", "PARENT", "STUDENT", "ADMIN"]
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      required: true,
      enum: ["PENDING", "ACCEPTED", "EXPIRED"],
      default: "PENDING",
      index: true
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

invitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

invitationSchema.virtual("isExpired").get(function getIsExpired() {
  return this.expiresAt.getTime() <= Date.now() || this.status === "EXPIRED";
});

invitationSchema.virtual("isActive").get(function getIsActive() {
  return this.status === "PENDING" && !this.isExpired;
});

invitationSchema.statics.hashToken = function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
};

module.exports = mongoose.model("Invitation", invitationSchema);
