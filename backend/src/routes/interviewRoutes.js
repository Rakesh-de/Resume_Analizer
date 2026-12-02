import express from "express";

import { protect } from "../middleware/auth.js";

import {
  startInterview,
  submitInterviewAnswer,
  completeInterview,
  getMyInterviews,
  getInterviewById
} from "../controllers/interviewController.js";


const router = express.Router();


// All interview APIs require login
router.use(protect);


// Start interview
router.post(
  "/start",
  startInterview
);


// Submit answer
router.post(
  "/:id/answer",
  submitInterviewAnswer
);


// Finish interview
router.post(
  "/:id/submit",
  completeInterview
);


// Interview history
router.get(
  "/",
  getMyInterviews
);


// Get one interview
router.get(
  "/:id",
  getInterviewById
);


export default router;