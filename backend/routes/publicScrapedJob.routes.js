
import express from "express";

import {
    getPublicScrapedJobs,
    getPublicScrapedJobDetails
} from "../controllers/publicScrapedJob.controller.js";

const router = express.Router();

router.get("/", getPublicScrapedJobs);
router.get("/:id", getPublicScrapedJobDetails);

export default router;
