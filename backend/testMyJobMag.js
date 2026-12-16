
import scrapeMyJobMag from "./services/scrapper/myJobMagScraper.service.js";
import dotenv from "dotenv";

dotenv.config();

const testScraper = async () => {
    const feedUrl = process.env.MYJOBMAG_FEED_URL;
    console.log("MyJobMag Feed URL:", process.env.MYJOBMAG_FEED_URL);

    const result = await scrapeMyJobMag(feedUrl);

    console.log("Scraping result:");

    console.log({
        success: result.success,
        source: result.source,
        totalFound: result.totalFound
    });

    console.log("Jobs:", result.jobs.slice(0, 3));
};

testScraper();
