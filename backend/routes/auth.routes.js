import express from "express";
import {
    changeAvatar,
    checkCookie,
    getUserData,
    jobDetails,
    loginUser,
    logoutUser,
    changePassword,
    verifyEmail,
    resendEmailVerification,
    forgotPassword,
    resetPassword,
    getCsrfToken,
    refreshSession,
    logoutEverywhere,
    sendContactMessage
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import upload from "../middleware/image.middleware.js";
import {
    loginLimiter,
    accountLimiter
} from "../middleware/rate-limit.middleware.js";

const router = express.Router();

//login
router.get("/csrf-token", getCsrfToken);
router.post("/contact", accountLimiter, sendContactMessage);
router.post("/refresh", refreshSession);
router.post("/login", loginLimiter, loginUser);
//check cookie
router.get("/check-cookie", checkCookie);

router.get("/user-details",
    authMiddleware.verifyToken,
    getUserData);
router.post("/logout", logoutUser);
router.post("/logout-everywhere",
    authMiddleware.verifyToken,
    logoutEverywhere);
router.patch("/change-password",
    authMiddleware.verifyToken,
    changePassword);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", accountLimiter, resendEmailVerification);
router.post("/forgot-password", accountLimiter, forgotPassword);
router.post("/reset-password/:token", accountLimiter, resetPassword);
//change avatar
router.patch("/change-avatar", 
    authMiddleware.verifyToken,
    upload.single("image"),
    changeAvatar);

//fetch job details
router.get("/job-details/:id", jobDetails);

export default router;