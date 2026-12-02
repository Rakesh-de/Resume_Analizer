import express from "express";
import multer from "multer";

import { protect } from "../middleware/auth.js";

import {
  uploadDocument,
  getMyDocuments,
  askAssistant,
  getMySessions,
  getSessionById
} from "../controllers/chatController.js";


const router = express.Router();


const upload = multer({

  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },

  fileFilter: (req, file, callback) => {

    if (
      file.mimetype !== "application/pdf" ||
      !file.originalname.toLowerCase().endsWith(".pdf")
    ) {

      return callback(
        new Error("Only PDF documents are supported")
      );

    }

    callback(null, true);

  }

});


// Protect every chat route
router.use(protect);


// Upload knowledge PDF
router.post(
  "/documents",
  upload.single("document"),
  uploadDocument
);


// Get uploaded documents
router.get(
  "/documents",
  getMyDocuments
);


// Previous sessions
router.get(
  "/sessions",
  getMySessions
);


// Get specific session
router.get(
  "/sessions/:id",
  getSessionById
);


// Ask assistant
router.post(
  "/",
  askAssistant
);


export default router;