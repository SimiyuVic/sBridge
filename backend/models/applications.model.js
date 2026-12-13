import mongoose from "mongoose";


const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "shortlisted", "rejected", "accepted"],
      default: "pending"
    },
    statusHistory: {
      type: [{
        status: {
          type: String,
          enum: ["pending", "reviewed", "shortlisted", "rejected", "accepted"],
          required: true
        },
        changedAt: {
          type: Date,
          default: Date.now
        }
      }],
      default: []
    }
  },
  {
    timestamps: true
  }
);

applicationSchema.index(
  { job: 1, applicant: 1 },
  { unique: true }
);

const Application = mongoose.model("Application", applicationSchema);

export default Application;