
import cron from "node-cron";
import { runScraper } from "./scraper.service.js";

export const scraperSchedule = {
    cronExpression: "0 */6 * * *",
    frequency: "Every 6 hours",
    timezone: "Africa/Nairobi",
    scheduledTimes: [
        "12:00 AM",
        "6:00 AM",
        "12:00 PM",
        "6:00 PM"
    ]
};

let scraperTask = null;

// Get schedule information for the dashboard
export const getScraperScheduleInfo = () => ({
    ...scraperSchedule,
    nextRun: scraperTask?.getNextRun()?.toISOString() || null
});

export const startScraperScheduler = () => {
    if (scraperTask) {
        console.log("Scraper scheduler is already running.");
        return;
    }

    scraperTask = cron.schedule(
        scraperSchedule.cronExpression,
        async () => {
            console.log("\n========== AUTOMATIC SCRAPER STARTED ==========");

            try {
                const result = await runScraper("MyJobMag", "automatic");

                console.log("Automatic MyJobMag scraping completed.");

                console.log({
                    success: result.success,
                    totalFound: result.totalFound,
                    imported: result.imported,
                    updated: result.updated,
                    skipped: result.skipped,
                    errors: result.errors.length
                });

            } catch (error) {
                console.error("Automatic scraper failed:", error.message);
            }

            console.log("========== AUTOMATIC SCRAPER FINISHED ==========\n");
        },
        {
            timezone: scraperSchedule.timezone
        }
    );

    console.log("MyJobMag automatic scraper scheduled.");
    console.log(
        `Frequency: ${scraperSchedule.frequency} (${scraperSchedule.timezone})`
    );
};
