import mongoose from "mongoose";

import Resume from "../models/Resume.js";

import { storeResumeFile } from "../services/fileStorage.js";

import {
  analyzeResumeWithAI
} from "../services/aiService.js";


export const uploadResume = async (req, res, next) => {

  let resume;

  try {

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a PDF resume"
      });
    }

    const signature = req.file.buffer
      .subarray(0, 5)
      .toString("ascii");

    if (
      req.file.mimetype !== "application/pdf" ||
      signature !== "%PDF-"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid PDF file"
      });
    }

    // Store PDF
    const storedFile = await storeResumeFile({
      userId: req.user._id,
      buffer: req.file.buffer,
      originalName: req.file.originalname
    });

    // Create processing record
    resume = await Resume.create({
      userId: req.user._id,
      fileName: req.file.originalname,
      mimeType: "application/pdf",
      fileSize: req.file.size,

      storageProvider: storedFile.storageProvider,
      storageKey: storedFile.storageKey,

      status: "processing"
    });

    try {

      // Send PDF to FastAPI
      const aiResult = await analyzeResumeWithAI({
        buffer: req.file.buffer,
        fileName: req.file.originalname,
        userId: req.user._id
      });

      if (
        !aiResult.success ||
        !aiResult.extractedData ||
        !aiResult.analysis
      ) {
        throw new Error("AI returned an invalid response");
      }

      // Save AI results in MongoDB
      resume.extractedData = aiResult.extractedData;
      resume.analysis = aiResult.analysis;
      resume.status = "completed";

      await resume.save();

      return res.status(201).json({
        success: true,
        message: "Resume analyzed successfully",
        resume
      });

    } catch (aiError) {

      const aiStatus = aiError.response?.status;

      const detail = aiError.response?.data?.detail;

      const failureMessage =
        typeof detail === "string"
          ? detail
          : "AI analysis could not be completed";

      console.error(
        "AI Resume Error:",
        aiError.response?.data || aiError.message
      );

      resume.status = "failed";
      resume.failureReason = failureMessage;

      await resume.save();

      return res.status(aiStatus === 422 ? 422 : 502).json({
        success: false,
        message: failureMessage,
        resumeId: resume._id
      });
    }

  } catch (error) {

    if (resume && resume.status === "processing") {
      resume.status = "failed";
      resume.failureReason = "Resume processing failed";

      await resume.save().catch(console.error);
    }

    next(error);
  }
};


// GET ALL RESUMES
export const getMyResumes = async (req, res, next) => {

  try {

    const resumes = await Resume.find({
      userId: req.user._id
    })
      .select(
        "fileName fileSize status analysis.overallScore createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: resumes.length,
      resumes
    });

  } catch (error) {
    next(error);
  }

};


// GET SINGLE RESUME
export const getResumeById = async (req, res, next) => {

  try {

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID"
      });
    }

    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).select("-failureReason");

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found"
      });
    }

    return res.status(200).json({
      success: true,
      resume
    });

  } catch (error) {
    next(error);
  }

};