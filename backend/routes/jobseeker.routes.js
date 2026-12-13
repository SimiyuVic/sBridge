import express from "express";
import {
    ApplyJob,
    createJobSeeker,
    fetchAllJobs
} from "../controllers/jobseeker.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", createJobSeeker);
//router.post("/skills")

router.get("/all-jobs", fetchAllJobs);

router.post("/apply/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("jobseeker"),
    ApplyJob);

export default router;