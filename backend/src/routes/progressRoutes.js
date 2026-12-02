import express from "express";

import { protect } from "../middleware/auth.js";

import {
  getProgressAnalytics,
  updateProgressMetrics,
  getPlacementReadiness
} from "../controllers/progressController.js";


const router = express.Router();


// Require logged-in user
router.use(protect);


// Dashboard analytics
router.get(
  "/analytics",
  getProgressAnalytics
);


// Update DSA, projects, internships and learning hours
router.put(
  "/metrics",
  updateProgressMetrics
);


// ML placement assessment
router.get(
  "/placement-prediction",
  getPlacementReadiness
);


export default router;