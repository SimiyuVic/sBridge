
import {
    runScraper,
    runAllScrapers,
    getAvailableScrapers,
    getScraperRunHistory,
} from "../services/scrapper/scraper.service.js";

import { getScraperScheduleInfo } from "../services/scrapper/scraperScheduler.service.js";

// Get all scraper sources
export const getScraperSources = async (req, res) => {
    try {
        const sources = await getAvailableScrapers();

        return res.status(200).json({
            success: true,
            total: sources.length,
            sources
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Run a specific scraper manually
export const triggerScraper = async (req, res) => {
    try {
        const { sourceName } = req.params;

        const result = await runScraper(sourceName, "manual");

        return res.status(200).json({
            success: true,
            message: `${sourceName} scraping completed`,
            result
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Run all active scrapers manually
export const triggerAllScrapers = async (req, res) => {
    try {
        const results = await runAllScrapers("manual");

        return res.status(200).json({
            success: true,
            message: "Scraping process completed",
            results
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get scraper execution history
export const getScraperHistory = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const history = await getScraperRunHistory({
            page,
            limit
        });

        return res.status(200).json({
            success: true,
            ...history
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Activate or deactivate a scraper source
export const updateScraperStatus = async (req, res) => {
    try {
        const { sourceId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be a boolean"
            });
        }

        const source = await updateScraperSourceStatus(
            sourceId,
            isActive
        );

        return res.status(200).json({
            success: true,
            message: `Scraper ${isActive ? "activated" : "deactivated"} successfully`,
            source
        });

    } catch (error) {
        return res.status(
            error.message === "Scraper source not found" ? 404 : 500
        ).json({
            success: false,
            message: error.message
        });
    }
};

// Get scraper schedule information
export const getScraperSchedule = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            schedule: getScraperScheduleInfo()
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
