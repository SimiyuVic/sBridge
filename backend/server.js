import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/config.js";
import employerRoutes from "./routes/employer.routes.js";
import authRoutes from "./routes/auth.routes.js";
import jobSeekerRoutes from "./routes/jobseeker.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import paymentRoutes from "./routes/paymemt.routes.js";
import darajaRoutes from "./routes/daraja.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import scraperRoutes from "./routes/scraper.routes.js";
import scrapedJobRoutes  from "./routes/scrappedjobs.routes.js";
import publicScrapedJobRoutes from "./routes/publicScrapedJob.routes.js";
import cors from "cors";  
import cookieParser from "cookie-parser";
import helmet from "helmet";
import hpp from "hpp";
import {
  issueAndVerifyCsrf,
  verifyAllowedOrigin,
  preventSensitiveCaching,
  sanitizeMongoKeys
} from "./middleware/security.middleware.js";
import {
  globalLimiter,
  callbackLimiter
} from "./middleware/rate-limit.middleware.js";
import { startScraperScheduler } from "./services/scrapper/scraperScheduler.service.js";
console.log("SERVER STARTED:", process.pid);

dotenv.config(); // allows us to process environment variables
//create an instance of express
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(hpp());
app.use(sanitizeMongoKeys);
app.use(globalLimiter);
app.use(verifyAllowedOrigin);
app.use(issueAndVerifyCsrf);
app.use("/api/v1/auth", preventSensitiveCaching);
app.use("/api/v1/mpesa", preventSensitiveCaching);
app.use(
  cors({
    origin: (origin, callback) => {
      const allowed = [
        "http://localhost:5173",
        "https://sbridge-frontend.vercel.app",
        process.env.FRONTEND_URL
      ].filter(Boolean).map((item) => item.replace(/\/+$/, ""));
      if (!origin || allowed.includes(origin.replace(/\/+$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin is not allowed"));
    },
    credentials: true,
  }),
); 

app.use("/api/v1/mpesa/callback", callbackLimiter);
app.use("/api/v1/daraja/callback", callbackLimiter);

const MYPORT = process.env.PORT;

//health check
app.use("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend working just fine",
  });
});
 
//paths
app.use("/api/v1/employer", employerRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/jobseeker", jobSeekerRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/mpesa", paymentRoutes);
app.use("/api/v1/daraja", darajaRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/admin/scrapper", scraperRoutes);
app.use("/api/v1/admin/scraped-jobs", scrapedJobRoutes);
app.use("/api/v1/public/scraped-jobs", publicScrapedJobRoutes);

app.use((error, req, res, next) => { 
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Malformed JSON request"
    });
  }

  if (error?.message === "CORS origin is not allowed") {
    return res.status(403).json({
      success: false,
      message: "Request origin is not allowed"
    });
  }

  if (error?.name === "MulterError") {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "CV must be 5 MB or smaller"
        : "Could not process the uploaded CV";
    return res.status(400).json({
      success: false,
      message
    });
  }

  if (error?.message === "Only PDF CV files are accepted") {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  return next(error);
});

const startServer = async () => {
    try {
        await connectDB();

        console.log("MongoDB connected successfully.");

        startScraperScheduler();

        app.listen(MYPORT, () => {
            console.log(`Listening to request via PORT ${MYPORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
