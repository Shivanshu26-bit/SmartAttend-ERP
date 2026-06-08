const mongoose = require("mongoose");
const { ROLE_VALUES } = require("../../../shared/constants/roles");

const AUDIT_STATUSES = Object.freeze({
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  DENIED: "DENIED"
});

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true
    },
    actorRole: {
      type: String,
      enum: ROLE_VALUES,
      index: true
    },
    actorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true
    },
    status: {
      type: String,
      enum: Object.values(AUDIT_STATUSES),
      default: AUDIT_STATUSES.SUCCESS,
      index: true
    },
    requestId: {
      type: String,
      trim: true,
      maxlength: 128,
      index: true
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 64
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 1024
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500
    },
    before: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    after: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    createdBySystem: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false
    },
    versionKey: false
  }
);

auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ status: 1, createdAt: -1 });
auditLogSchema.index({ requestId: 1, createdAt: -1 });
auditLogSchema.index({ actorEmail: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

auditLogSchema.pre("save", function preventAuditMutation(next) {
  if (!this.isNew) {
    next(new Error("AuditLog records are immutable"));
    return;
  }

  next();
});

auditLogSchema.pre(["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany"], function preventAuditWrites(next) {
  next(new Error("AuditLog records are immutable"));
});

auditLogSchema.statics.statuses = AUDIT_STATUSES;

module.exports = mongoose.model("AuditLog", auditLogSchema);
