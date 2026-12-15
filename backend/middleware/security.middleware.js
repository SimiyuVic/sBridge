import crypto from "crypto";

export const preventSensitiveCaching = (req, res, next) => {
  res.set({
    "Cache-Control": "no-store, max-age=0",
    "Pragma": "no-cache"
  });
  next();
};

const sanitizeObjectKeys = (value) => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      value[index] = sanitizeObjectKeys(item);
    });
    return value;
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete value[key];
      continue;
    }
    value[key] = sanitizeObjectKeys(value[key]);
  }
  return value;
};

export const sanitizeMongoKeys = (req, res, next) => {
  if (req.body) sanitizeObjectKeys(req.body);
  if (req.params) sanitizeObjectKeys(req.params);
  if (req.query) sanitizeObjectKeys(req.query);
  next();
};

const getAllowedOrigins = () => [
  "http://localhost:5173",
  "https://sbridge-frontend.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean).map((origin) => origin.replace(/\/+$/, ""));

export const verifyAllowedOrigin = (req, res, next) => {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    return next();
  }

  const origin = String(req.get("origin") || "").replace(/\/+$/, "");
  if (!origin) {
    return next();
  }

  if (!getAllowedOrigins().includes(origin)) {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed"
    });
  }

  return next();
};

export const issueAndVerifyCsrf = (req, res, next) => {
  let token = req.cookies?.sBridgeCsrf;
  const production = process.env.NODE_ENV === "production";
  const csrfExemptPaths = [
    "/api/v1/daraja/callback",
    "/api/v1/mpesa/callback"
  ];

  if (!token) {
    token = crypto.randomBytes(32).toString("hex");
    res.cookie("sBridgeCsrf", token, {
      httpOnly: false,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
      maxAge: 24 * 60 * 60 * 1000
    });
  }
  req.csrfToken = token;

  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    if (csrfExemptPaths.includes(req.path)) {
      return next();
    }
    const provided = String(req.get("x-csrf-token") || "");
    if (!provided || provided !== token) {
      return res.status(403).json({
        success: false,
        message: "Invalid CSRF token"
      });
    }
  }

  next();
};
