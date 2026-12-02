import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import multer from "multer";

import { env } from "./config/env.js";

// Route imports
import authRoutes from "./routes/authRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import roadmapRoutes from "./routes/roadmapRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import voiceInterviewRoutes from "./routes/voiceInterviewRoutes.js";


const app = express();

// =====================================
// SECURITY
// =====================================

app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true
  })
);


// =====================================
// BODY PARSING
// =====================================

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


// =====================================
// RATE LIMITING
// =====================================

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false
  })
);


// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "CareerPilot Backend",
    status: "running",
    timestamp: new Date().toISOString()
  });
});


// =====================================
// API ROUTES
// =====================================

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/resumes", resumeRoutes);

app.use("/api/v1/chat", chatRoutes);

app.use("/api/v1/roadmaps", roadmapRoutes);

app.use("/api/v1/jobs", jobRoutes);

app.use("/api/v1/interviews", interviewRoutes);

app.use("/api/v1/progress", progressRoutes);


// VOICE INTERVIEW - IMPORTANT
app.use(
  "/api/v1/voice-interviews",
  voiceInterviewRoutes
);


// =====================================
// 404 HANDLER - KEEP LAST
// =====================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
    path: req.originalUrl
  });
});


// =====================================
// GLOBAL ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {
  console.error("API Error:", error);

  if (error instanceof multer.MulterError) {
    return res.status(
      error.code === "LIMIT_FILE_SIZE" ? 413 : 400
    ).json({
      success: false,
      message: error.message
    });
  }

  if (
    error.message === "Only PDF files are supported" ||
    error.message === "Only PDF documents are supported"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  return res.status(error.status || 500).json({
    success: false,
    message: error.status
      ? error.message
      : "Internal Server Error"
  });
});


export default app;