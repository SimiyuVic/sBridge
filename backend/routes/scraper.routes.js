
import express from "express";

import {
    getScraperSources,
    triggerScraper,
    triggerAllScrapers,
    getScraperHistory,
    updateScraperStatus,
    getScraperSchedule
} from "../controllers/scraper.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

// All routes require administrator authentication
router.use(
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("admin")
);

// Get registered scraper sources
router.get("/sources", getScraperSources);

// Get scraper execution history
router.get("/history", getScraperHistory);

// Trigger a specific scraper
router.post("/run/:sourceName", triggerScraper);

// Trigger all active scrapers
router.post("/run-all", triggerAllScrapers);

// Activate or deactivate a scraper source
router.patch("/sources/:sourceId/status", updateScraperStatus);

router.get("/schedule", getScraperSchedule);

export default router;
