import dotenv from "dotenv";
import mongoose from "mongoose";
import ScraperSource from "../models/ScraperSource.js";

dotenv.config();

const seedScraperSources = async () => {
    try {
        const mongoUri = process.env.MONGO_URL;

        await mongoose.connect(mongoUri);

        await ScraperSource.findOneAndUpdate(
            { name: "MyJobMag" },
            {
                $setOnInsert: {
                    name: "MyJobMag",
                    baseUrl: "https://www.myjobmag.co.ke",
                    description: "Job listings from MyJobMag Kenya",
                    accessMethod: "rss",
                    jobListingUrl: process.env.MYJOBMAG_FEED_URL,
                    isActive: true,
                    scrapeInterval: 360,
                    accessVerified: true,
                    accessVerifiedAt: new Date()
                }
            },
            { upsert: true, returnDocument: "after" }
        );

        console.log("MyJobMag source registered successfully");

    } catch (error) {
        console.error("Source registration failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

seedScraperSources();