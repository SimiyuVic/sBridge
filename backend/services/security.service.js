import crypto from "crypto";
import Audit from "../models/audit.model.js";

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const generateToken = (bytes = 32) =>
  crypto.randomBytes(bytes).toString("hex");

export const getRequestIp = (req) =>
  String(req.ip || req.socket?.remoteAddress || "").slice(0, 100);

export const getRequestUserAgent = (req) =>
  String(req.get("user-agent") || "").slice(0, 500);

export const writeAudit = async ({
  req,
  actor = null,
  action,
  targetType = "",
  targetId = "",
  result = "success",
  details = {}
}) => {
  try {
    await Audit.create({
      actor,
      action,
      targetType,
      targetId,
      result,
      ipAddress: getRequestIp(req),
      userAgent: getRequestUserAgent(req),
      details
    });
  } catch (error) {
    console.error("Audit write failed:", error.message);
  }
};
