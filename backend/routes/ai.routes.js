import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import {
  analyzeApplicant,
  coachApplication,
  summarizeSite,
  assessJobBeforeApply,
  generateJobDraft
} from "../controllers/ai.controller.js";
import { aiLimiter } from "../middleware/rate-limit.middleware.js";

const router = express.Router();

router.post(
  "/employer/jobs/generate",
  authMiddleware.verifyToken,
  authMiddleware.authorizeRole("employer"),
  aiLimiter,
  generateJobDraft
);

router.post(
  "/jobseeker/jobs/:jobId/assess",
  authMiddleware.verifyToken,
  authMiddleware.authorizeRole("jobseeker"),
  aiLimiter,
  assessJobBeforeApply
);

router.post(
  "/employer/applications/:applicationId/analyze",
  authMiddleware.verifyToken,
  authMiddleware.authorizeRole("employer"),
  aiLimiter,
  analyzeApplicant
);

router.post(
  "/jobseeker/applications/:applicationId/coach",
  authMiddleware.verifyToken,
  authMiddleware.authorizeRole("jobseeker"),
  aiLimiter,
  coachApplication
);

router.post(
  "/admin/site-summary",
  authMiddleware.verifyToken,
  authMiddleware.authorizeRole("admin"),
  aiLimiter,
  summarizeSite
);

export default router;
