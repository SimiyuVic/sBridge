
import mongoose from "mongoose";

const scraperRunSchema = new mongoose.Schema(
    {
        source: {
            type: String,
            required: true,
            index: true
        },

        trigger: {
            type: String,
            enum: ["manual", "automatic"],
            default: "manual"
        },

        status: {
            type: String,
            enum: ["running", "completed", "failed"],
            default: "running"
        },

        startedAt: {
            type: Date,
            default: Date.now
        },

        completedAt: {
            type: Date,
            default: null
        },

        duration: {
            type: Number,
            default: 0
        },

        totalFound: {
            type: Number,
            default: 0
        },

        imported: {
            type: Number,
            default: 0
        },

        updated: {
            type: Number,
            default: 0
        },

        skipped: {
            type: Number,
            default: 0
        },

        errorCount: {
            type: Number,
            default: 0
        },

        validationErrors: [
            {
                jobTitle: String,
                message: String
            }
        ]
    },
    {
        timestamps: true
    }
);

scraperRunSchema.index({
    source: 1,
    startedAt: -1
});

const ScraperRun = mongoose.model("ScraperRun", scraperRunSchema);

export default ScraperRun;
