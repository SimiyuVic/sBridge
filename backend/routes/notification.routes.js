import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead
} from "../controllers/notification.controller.js";

const router = express.Router();

router.get(
  "/",
  authMiddleware.verifyToken,
  getMyNotifications
);

router.patch(
  "/read-all",
  authMiddleware.verifyToken,
  markAllNotificationsRead
);

router.patch(
  "/:id/read",
  authMiddleware.verifyToken,
  markNotificationRead
);

export default router;
