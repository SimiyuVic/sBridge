
import mongoose from "mongoose";

const scrapedJobSchema = new mongoose.Schema(
    {
        // Job information
        jobTitle: {
            type: String,
            required: true,
            trim: true
        },

        companyName: {
            type: String,
            default: "Not specified",
            trim: true
        },

        companyLogo: {
            type: String,
            default: ""
        },

        location: {
            type: String,
            default: "Not specified",
            trim: true
        },

        employmentType: {
            type: String,
            default: "Not specified"
        },

        jobDescription: {
            type: String,
            required: true
        },

        jobRequirements: {
            type: String,
            default: ""
        },

        experience: {
            type: String,
            default: "Not specified"
        },

        salary: {
            type: String,
            default: ""
        },

        deadline: {
            type: Date,
            default: null
        },

        applicationUrl: {
            type: String,
            default: ""
        },

        applicationReason: {
            type: String,
            default: "Not checked"
        },

        applicationDestinationType: {
            type: String,
            enum: [
                "unknown",
                "application_form",
                "online_application"
            ],
            default: "unknown"
        },
        // Scraping source information
        source: {
            type: String,
            required: true,
            trim: true
        },

        sourceUrl: {
            type: String,
            required: true
        },

        normalizedUrl: {
            type: String,
            default: ""
        },

        externalJobId: {
            type: String,
            default: null
        },

        // Job classification
        category: {
            type: String,
            default: "Other"
        },

        skills: [{
            type: String,
            trim: true
        }],

        isRemote: {
            type: Boolean,
            default: false
        },

        // Duplicate detection
        contentHash: {
            type: String,
            default: null
        },

        duplicateOf: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ScrapedJob",
            default: null
        },
        publishedAt: {
            type: Date,
            default: null
        },
        // Review and publication workflow
        status: {
            type: String,
            enum: [
                "pending_review",
                "approved",
                "rejected",
                "duplicate",
                "expired"
            ],
            default: "pending_review"
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        rejectionReason: {
            type: String,
            default: ""
        },

        // AI processing information
        aiProcessed: {
            type: Boolean,
            default: false
        },

        aiConfidence: {
            type: Number,
            min: 0,
            max: 100,
            default: null
        },

        // Original extracted information for debugging
        rawData: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },

        lastScrapedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// Prevent the same external job ID from being imported twice
scrapedJobSchema.index(
    { source: 1, externalJobId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            externalJobId: { $type: "string" }
        }
    }
);

// Improve admin filtering
scrapedJobSchema.index({
    status: 1,
    createdAt: -1
});

// Improve deadline checks
scrapedJobSchema.index({
    deadline: 1,
    status: 1
});

// Support content-based duplicate detection
scrapedJobSchema.index({
    contentHash: 1
});

// Support filtering by source
scrapedJobSchema.index({
    source: 1,
    createdAt: -1
});

const ScrapedJob = mongoose.model("ScrapedJob", scrapedJobSchema);

export default ScrapedJob;
