import express from "express";
import multer from "multer";

import { protect } from "../middleware/auth.js";

import {
  uploadResume,
  getMyResumes,
  getResumeById
} from "../controllers/resumeController.js";


const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },

  fileFilter: (req, file, callback) => {

    if (file.mimetype !== "application/pdf") {
      return callback(
        new Error("Only PDF files are supported")
      );
    }

    callback(null, true);
  }
});

router.use(protect);

router.post(
  "/analyze",
  upload.single("resume"),
  uploadResume
);

router.get("/", getMyResumes);

router.get("/:id", getResumeById);

export default router;