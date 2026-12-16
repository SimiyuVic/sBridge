
import Parser from "rss-parser";

const parser = new Parser({
    timeout: 15000,
    headers: {
        "User-Agent": "SkillBridge Job Aggregator/1.0"
    }
});

const scrapeMyJobMag = async (feedUrl) => {
    try {
        if (!feedUrl) {
            throw new Error("MyJobMag RSS feed URL is required");
        }

        const feed = await parser.parseURL(feedUrl);

        const jobs = feed.items.map((item) => ({
            jobTitle: item.title || "",
            companyName: "",
            jobDescription: item.contentSnippet || item.content || "",
            source: "MyJobMag",
            sourceUrl: item.link || "",
            applicationUrl: item.link || "",
            externalJobId: item.guid || item.link || null,
            publishedAt: item.isoDate || null,
            rawData: item
        }));

        return {
            success: true,
            source: "MyJobMag",
            totalFound: jobs.length,
            jobs
        };

    } catch (error) {
        console.error("MyJobMag scraping failed:", error.message);

        return {
            success: false,
            source: "MyJobMag",
            message: error.message,
            totalFound: 0,
            jobs: []
        };
    }
};

export default scrapeMyJobMag;
