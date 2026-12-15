import express from "express";
import {
    createJob,
    createUser,
    dashboardData,
    deleteJob,
    getApplicantProfile,
    getJobApplicants,
    updateApplicationStatus,
    employerJobs,
    updateJob,
    getApplicantCv
} from "../controllers/employer.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { getMessages, sendMessage } from "../controllers/message.controller.js";
import { registrationLimiter } from "../middleware/rate-limit.middleware.js";

const router = express.Router();

//register employer
router.post("/register", registrationLimiter, createUser);

//post job
router.post("/post-job",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    createJob);

//fetch jobs by employer
router.get("/fetch-jobs",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    employerJobs);

//count jobs
router.get("/dashboard-data",
    authMiddleware.verifyToken,
    dashboardData);

//update jobs
router.put("/update-job/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    updateJob);

//delete job
router.delete("/delete-job/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    deleteJob);

router.get("/applicants",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    getJobApplicants);

router.get("/applicant/:applicantId/profile",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    getApplicantProfile);

router.get("/applications/:applicationId/cv",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    getApplicantCv);

router.get("/messages/:applicationId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    getMessages);

router.post("/messages/:applicationId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    sendMessage);

router.patch("/applications/:applicationId/status",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    updateApplicationStatus);

export default router;