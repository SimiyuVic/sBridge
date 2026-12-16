
import express from "express";

import {
    getScrapedJobs,
    getScrapedJobDetails,
    approveScrapedJob,
    rejectScrapedJob
} from "../controllers/scrapedJob.controller.js";

import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authMiddleware.verifyToken, authMiddleware.authorizeRole("admin"));

router.get("/", getScrapedJobs);
router.get("/:id", getScrapedJobDetails);

router.patch("/:id/approve", approveScrapedJob);
router.patch("/:id/reject", rejectScrapedJob);

export default router;
