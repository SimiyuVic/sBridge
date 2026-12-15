import express from "express";
import {
    ApplyJob,
    createJobSeeker,
    fetchAllJobs,
    getMyApplications,
    getMyProfile,
    addSkill,
    addProject,
    updateMyProfile,
    deleteSkill,
    deleteProject,
    getOpportunityBrief,
    getMyApplicationCv
} from "../controllers/jobseeker.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { getMessages, sendMessage } from "../controllers/message.controller.js";
import { cvUpload } from "../middleware/cv.middleware.js";
import {
    registrationLimiter,
    uploadLimiter
} from "../middleware/rate-limit.middleware.js";

const router = express.Router();

router.post("/register", registrationLimiter, createJobSeeker);
//router.post("/skills")

router.get("/all-jobs", fetchAllJobs);

router.post("/apply/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    uploadLimiter,
    cvUpload.single("cv"),
    ApplyJob);

router.get("/applications",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    getMyApplications);

router.get("/applications/:applicationId/cv",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    getMyApplicationCv);

router.get("/profile",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    getMyProfile);

router.get("/profile/opportunity-brief",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    getOpportunityBrief);

router.post("/profile/skills",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    addSkill);

router.post("/profile/projects",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    addProject);

router.patch("/profile",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    updateMyProfile);

router.delete("/profile/skills/:skillId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    deleteSkill);

router.delete("/profile/projects/:projectId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    deleteProject);

router.get("/messages/:applicationId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    getMessages);

router.post("/messages/:applicationId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    sendMessage);

export default router;