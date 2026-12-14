import mongoose from "mongoose";

const auditSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    targetType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    targetId: {
      type: String,
      trim: true,
      default: ""
    },
    result: {
      type: String,
      enum: ["success", "failure", "blocked"],
      default: "success"
    },
    ipAddress: {
      type: String,
      trim: true,
      default: ""
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: true }
);

auditSchema.index({ createdAt: -1 });

export default mongoose.model("Audit", auditSchema);
