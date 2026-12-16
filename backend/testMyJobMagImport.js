
import dotenv from "dotenv";
import mongoose from "mongoose";
import importMyJobMagJobs from "./services/scrapper/myJobMagImporter.service.js";
import ScrapedJob from "./models/ScrapedJob.js";

dotenv.config();

const testImport = async () => {
    try {
        const mongoUri = process.env.MONGO_URL;

        if (!mongoUri) {
            throw new Error("MongoDB connection string not found");
        }

        await mongoose.connect(mongoUri);
        console.log("MongoDB connected");

        const result = await importMyJobMagJobs(
            process.env.MYJOBMAG_FEED_URL
        );

        console.log("\nMyJobMag Import Results:");

        console.table({
            success: result.success,
            totalFound: result.totalFound,
            imported: result.imported,
            updated: result.updated,
            skipped: result.skipped,
            errors: result.errors.length
        });

        if (result.errors.length > 0) {
            console.log("\nImport Errors:");
            console.log(result.errors);
        }

        // Verify saved job details
        const jobs = await ScrapedJob.find({
            source: "MyJobMag"
        })
            .select("jobTitle companyName location employmentType")
            .limit(10);

        console.log("\n========== IMPORTED JOB DETAILS ==========");

        console.table(jobs.map(job => ({
            title: job.jobTitle,
            company: job.companyName,
            location: job.location,
            employmentType: job.employmentType
        })));

    } catch (error) {
        console.error("Test failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

testImport();
