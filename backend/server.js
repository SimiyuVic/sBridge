import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/config.js";
import employerRoutes from "./routes/employer.routes.js";
import authRoutes from "./routes/auth.routes.js";
import jobSeekerRoutes from "./routes/jobseeker.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import paymentRoutes from "./routes/paymemt.routes.js";
import darajaRoutes from "./routes/daraja.routes.js";
import cors from "cors";
import cookieParser from "cookie-parser";

dotenv.config(); // allows us to process environment variables
//create an instance of express
const app = express();
app.use(cookieParser()); 
app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:5173", "https://skill-bridge-online.vercel.app/"],
    credentials: true,
  }),
); 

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

const startServer = async () => {
  connectDB();

  app.listen(MYPORT, () => {
    console.log(`Listening to request via PORT ${MYPORT}`);
  });
};

startServer();
