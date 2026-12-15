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
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ""
    },
    cv: {
      url: {
        type: String,
        trim: true,
        default: ""
      },
      publicId: {
        type: String,
        trim: true,
        default: ""
      },
      originalName: {
        type: String,
        trim: true,
        default: ""
      },
      uploadedAt: {
        type: Date,
        default: null
      },
      resourceType: {
        type: String,
        enum: ["raw", "image"],
        default: "raw"
      }
    },
    preApplicationInsight: {
      qualificationScore: {
        type: Number,
        min: 0,
        max: 100,
        default: null
      },
      qualification: {
        type: String,
        enum: ["strong", "partial", "low", "unknown"],
        default: "unknown"
      },
      summary: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ""
      },
      matchedRequirements: {
        type: [String],
        default: []
      },
      missingRequirements: {
        type: [String],
        default: []
      },
      actionAdvice: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ""
      },
      analyzedAt: {
        type: Date,
        default: null
      }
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