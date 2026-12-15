import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import { hashToken } from "../services/security.service.js";

export const authMiddleware = {
    verifyToken: async (req, res, next) => {
        const token = req.cookies.sBridge;
        if (!token) {
            return res.status(401).json({ success: false, message: "You have to be logged in first" });
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId);

            if (!user) {
                return res.status(401).json({ success: false, message: "Session is invalid" });
            }
            if (user.isSuspended) {
                return res.status(403).json({
                    success: false,
                    message: "Your account has been suspended"
                });
            }

            const refreshToken = req.cookies.sBridgeRefresh;
            if (!refreshToken) {
                return res.status(401).json({ success: false, message: "Session has expired" });
            }
            const activeSession = await Session.findOne({
                refreshTokenHash: hashToken(refreshToken),
                user: user._id,
                expiresAt: { $gt: new Date() },
                revokedAt: null
            });
            if (!activeSession) {
                return res.status(401).json({ success: false, message: "Session has been revoked" });
            }

            req.user = user;
            next();

        }
        catch (error) {
            if (!["JsonWebTokenError", "TokenExpiredError"].includes(error.name)) {
                return res.status(401).json({ success: false, message: "Session is invalid" });
            }

            const refreshToken = req.cookies.sBridgeRefresh;
            if (!refreshToken) {
                return res.status(401).json({ success: false, message: "Session has expired" });
            }

            try {
                const session = await Session.findOne({
                    refreshTokenHash: hashToken(refreshToken),
                    expiresAt: { $gt: new Date() },
                    revokedAt: null
                }).populate("user");

                if (!session?.user) {
                    return res.status(401).json({ success: false, message: "Session has expired" });
                }

                const accessToken = jwt.sign(
                    { userId: session.user._id, role: session.user.role },
                    process.env.JWT_SECRET,
                    { expiresIn: "15m" }
                );
                const production = process.env.NODE_ENV === "production";
                res.cookie("sBridge", accessToken, {
                    httpOnly: true,
                    secure: production,
                    sameSite: production ? "none" : "lax",
                    path: "/",
                    maxAge: 15 * 60 * 1000
                });
                req.user = session.user;
                next();
            } catch (refreshError) {
                return res.status(401).json({ success: false, message: "Session has expired" });
            }
        }
    },
    authorizeRole: (role) => {
        return (req, res, next) => {
            if (req.user.role !== role) {
                return res.status(403).json({
                    success: false,
                    message: "Unauthorised Permission"
                });
            }
            next();
        }
    }
}