import express from "express";
import multer from "multer";

import { protect } from "../middleware/auth.js";

import {
  transcribeAnswer,
  voiceInterviewTurn,
  getMyVoiceInterviews
} from "../controllers/voiceInterviewController.js";


const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024
  }
});

router.use(protect);

// Record audio -> transcription
router.post(
  "/transcribe",
  upload.single("file"),
  transcribeAnswer
);

// Start / continue adaptive voice interview
router.post(
  "/turn",
  voiceInterviewTurn
);

// Interview history
router.get(
  "/",
  getMyVoiceInterviews
);

export default router;