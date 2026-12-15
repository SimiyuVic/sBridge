import express from "express";
import { initiatePayment, initiateAiSubscription } from "../controllers/payment.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { handlePaymentCallback } from "../controllers/callback.controller.js";



const router = express.Router();

router.post("/stk-push",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("employer"),
    initiatePayment);

router.post("/ai-subscription",
    authMiddleware.verifyToken,
    initiateAiSubscription);

//callback
router.post("/callback", handlePaymentCallback);

export default router;