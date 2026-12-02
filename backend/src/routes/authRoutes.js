import express from "express";

import {
  register,
  login,
  logout,
  getMe
} from "../controllers/authController.js";

import { protect } from "../middleware/auth.js";

const router = express.Router();

// POST /api/v1/auth/register
router.post("/register", register);

// POST /api/v1/auth/login
router.post("/login", login);

// POST /api/v1/auth/logout
router.post("/logout", logout);

// GET /api/v1/auth/me
router.get("/me", protect, getMe);

export default router;