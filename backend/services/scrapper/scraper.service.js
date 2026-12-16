
import ScraperSource from "../../models/ScraperSource.js";
import ScraperRun from "../../models/ScraperRun.js";
import importMyJobMagJobs from "./myJobMagImporter.service.js";

const scraperRegistry = {
    MyJobMag: async () => {
        return await importMyJobMagJobs(
            process.env.MYJOBMAG_FEED_URL
        );
    }
};

const activeScrapers = new Set();

export const runScraper = async (
    sourceName,
    trigger = "manual"
) => {
    const source = await ScraperSource.findOne({
        name: sourceName
    });

    if (!source) {
        throw new Error(`Source '${sourceName}' is not registered`);
    }

    if (!source.isActive) {
        throw new Error(`Source '${sourceName}' is disabled`);
    }

    const scraper = scraperRegistry[sourceName];

    if (!scraper) {
        throw new Error(`No scraper implemented for '${sourceName}'`);
    }

    if (activeScrapers.has(sourceName)) {
        throw new Error(`Scraper '${sourceName}' is already running`);
    }

    activeScrapers.add(sourceName);

    const startedAt = new Date();

    let run;

    try {
        run = await ScraperRun.create({
            source: sourceName,
            trigger,
            status: "running",
            startedAt
        });

        const result = await scraper();

        const completedAt = new Date();

        const errors = result.errors || [];

        run.status = result.success ? "completed" : "failed";
        run.completedAt = completedAt;
        run.duration = completedAt - startedAt;
        run.totalFound = result.totalFound || 0;
        run.imported = result.imported || 0;
        run.updated = result.updated || 0;
        run.skipped = result.skipped || 0;
        run.errorCount = errors.length;
        run.errors = errors;

        await run.save();

        source.lastScrapedAt = completedAt;
        source.totalJobsFound += result.totalFound || 0;

        if (result.success) {
            source.totalSuccessfulRuns += 1;
            source.lastError = "";
        } else {
            source.totalFailedRuns += 1;
            source.lastError = errors
                .map(error => error.message)
                .join("; ");
        }

        await source.save();

        return {
            ...result,
            runId: run._id,
            trigger,
            duration: run.duration
        };

    } catch (error) {
        const completedAt = new Date();

        if (run) {
            run.status = "failed";
            run.completedAt = completedAt;
            run.duration = completedAt - startedAt;
            run.errorCount = 1;
            run.errors = [{
                message: error.message
            }];

            await run.save();
        }

        source.totalFailedRuns += 1;
        source.lastError = error.message;

        await source.save();

        throw error;

    } finally {
        activeScrapers.delete(sourceName);
    }
};

export const runAllScrapers = async (
    trigger = "manual"
) => {
    const sources = await ScraperSource.find({
        isActive: true
    });

    const results = [];

    for (const source of sources) {
        try {
            const result = await runScraper(source.name, trigger);

            results.push({
                source: source.name,
                ...result
            });

        } catch (error) {
            results.push({
                source: source.name,
                success: false,
                error: error.message
            });
        }
    }

    return results;
};

export const getAvailableScrapers = async () => {
    return await ScraperSource.find().select(
        "name baseUrl description accessMethod isActive lastScrapedAt lastError totalJobsFound totalSuccessfulRuns totalFailedRuns scrapeInterval nextScrapeAt"
    );
};

export const getScraperRunHistory = async ({
    page = 1,
    limit = 20
} = {}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [runs, total] = await Promise.all([
        ScraperRun.find()
            .sort({ startedAt: -1 })
            .skip((currentPage - 1) * pageSize)
            .limit(pageSize)
            .lean(),

        ScraperRun.countDocuments()
    ]);

    return {
        runs,
        pagination: {
            total,
            page: currentPage,
            limit: pageSize,
            totalPages: Math.ceil(total / pageSize)
        }
    };
};
