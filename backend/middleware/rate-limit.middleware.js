import { rateLimit } from "express-rate-limit";

const tooManyRequests = (message) => (req, res) =>
  res.status(429).json({
    success: false,
    message
  });

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Too many requests. Please try again shortly.")
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Too many login attempts. Please try again in 15 minutes.")
});

export const accountLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Too many account recovery requests. Please try again later.")
});

export const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Too many account registrations from this network.")
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("AI request limit reached. Please try again later.")
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Upload limit reached. Please try again later.")
});

export const callbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Too many payment callbacks.")
});

export const statusQueryLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests("Too many status requests.")
});
