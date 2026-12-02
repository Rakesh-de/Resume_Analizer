import express from "express";

import { protect } from "../middleware/auth.js";

import {
  generateRoadmap,
  getMyRoadmaps,
  getRoadmapById
} from "../controllers/roadmapController.js";


const router = express.Router();

router.use(protect);


// Generate AI career plan
router.post(
  "/generate",
  generateRoadmap
);


// List user's previous plans
router.get(
  "/",
  getMyRoadmaps
);


// Get one saved plan
router.get(
  "/:id",
  getRoadmapById
);


export default router;