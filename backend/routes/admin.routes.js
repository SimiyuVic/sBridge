import express from "express";
import {
    dashboardData,
    fetchUsers,
    setUserAccountStatus,
    deleteUserAccount
} from "../controllers/admin.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";


const router = express.Router();

//fetch users
router.get("/all-users",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("admin"),
    fetchUsers);

//dashboard data
router.get("/dashboard", 
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("admin"),
    dashboardData);

router.patch("/users/:userId/status",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("admin"),
    setUserAccountStatus);

router.delete("/users/:userId",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRole("admin"),
    deleteUserAccount);
export default router;