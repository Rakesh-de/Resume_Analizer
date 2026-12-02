import express from "express";

import { protect } from "../middleware/auth.js";

import {
  getJobs,
  getJobById,
  getRecommendations
} from "../controllers/jobController.js";


const router = express.Router();

router.use(protect);


// List jobs
router.get("/", getJobs);


// Job recommendations
router.post(
  "/recommendations",
  getRecommendations
);


// Individual job
router.get("/:id", getJobById);


export default router;