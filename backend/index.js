import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/config.js";
import daraJaRoutes from "./routes/daraja.routes.js";
import paymentRoutes from "./routes/paymemt.routes.js";
import employerRoutes from "./routes/employer.routes.js";
import jobRoutes from "./routes/job.routes.js";
import authRoute from "./routes/auth.routes.js";
import cors from "cors";
import jobSeekerRoutes from "./routes/jobseeker.routes.js";
import cookieParser from "cookie-parser";

dotenv.config();

const app = express(); 

app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://skill-bridge-murex.vercel.app/"
  ],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
const PORT = process.env.PORT;

//routes
app.use("/api/v1/auth", authRoute);
app.use("/api/daraja", daraJaRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/v1/employer", employerRoutes);
app.use("/api/v1/job-seeker", jobSeekerRoutes);
app.use("/api/jobs", jobRoutes);

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();