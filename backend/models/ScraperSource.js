
import mongoose from "mongoose";

const scraperSourceSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        baseUrl: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        // How the source provides job information
        accessMethod: {
            type: String,
            enum: ["api", "rss", "html", "playwright"],
            required: true
        },

        // Source configuration
        jobListingUrl: {
            type: String,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        },

        // Scraping schedule
        scrapeInterval: {
            type: Number,
            default: 360 // Minutes (6 hours)
        },

        lastScrapedAt: {
            type: Date,
            default: null
        },

        nextScrapeAt: {
            type: Date,
            default: null
        },

        // Scraping statistics
        totalJobsFound: {
            type: Number,
            default: 0
        },

        totalSuccessfulRuns: {
            type: Number,
            default: 0
        },

        totalFailedRuns: {
            type: Number,
            default: 0
        },

        lastError: {
            type: String,
            default: ""
        },

        // Permission and access management
        accessVerified: {
            type: Boolean,
            default: false
        },

        accessVerifiedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

scraperSourceSchema.index({
    isActive: 1,
    nextScrapeAt: 1
});

scraperSourceSchema.index(
    { baseUrl: 1 },
    { unique: true }
);

const ScraperSource = mongoose.model(
    "ScraperSource",
    scraperSourceSchema
);

export default ScraperSource;
