import mongoose from "mongoose";
import axios from "axios";

import VoiceInterview from "../models/VoiceInterview.js";

import {
  transcribeVoice,
  generateVoiceTurn
} from "../services/voiceInterviewService.js";


// ======================================
// TRANSCRIBE MICROPHONE AUDIO
// ======================================

export const transcribeAnswer = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please record your answer first."
      });
    }

    const language = req.body.language || "auto";

    const result = await transcribeVoice(
      req.file.buffer,
      req.file.originalname || "answer.webm",
      req.file.mimetype || "audio/webm",
      language
    );

    return res.status(200).json(result);

  } catch (error) {
    console.error(
      "Voice transcription error:",
      error.response?.data || error.message
    );

    if (error.response) {
      return res.status(502).json({
        success: false,
        message:
          error.response.data?.detail ||
          "Speech transcription failed."
      });
    }

    next(error);
  }
};


// ======================================
// START OR CONTINUE VOICE INTERVIEW
// ======================================

export const voiceInterviewTurn = async (req, res, next) => {
  try {
    const {
      sessionId,
      targetRole,
      interviewType = "technical",
      difficulty = "medium",
      language = "auto",
      messages = [],
      questionsAsked = 0,
      maxQuestions = 8,
      followUpStreak = 0
    } = req.body || {};

    if (
      !Array.isArray(messages) ||
      messages.length > 30 ||
      !messages.every(
        (message) =>
          ["interviewer", "candidate"].includes(message.role) &&
          typeof message.content === "string" &&
          message.content.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation data."
      });
    }

    let session = null;

    if (sessionId) {
      if (!mongoose.isValidObjectId(sessionId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid voice interview session."
        });
      }

      session = await VoiceInterview.findOne({
        _id: sessionId,
        userId: req.user._id
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: "Voice interview session not found."
        });
      }

      if (session.status === "completed") {
        return res.status(400).json({
          success: false,
          message: "This interview is already completed."
        });
      }
    }

    const role = session
      ? session.targetRole
      : targetRole;

    if (
      typeof role !== "string" ||
      role.trim().length < 2 ||
      role.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid target job role."
      });
    }

    const type = session ? session.interviewType : interviewType;
    const level = session ? session.difficulty : difficulty;
    const selectedLanguage = session ? session.language : language;

    if (!["technical", "hr", "mixed"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview type."
      });
    }

    if (!["easy", "medium", "hard"].includes(level)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty."
      });
    }

    if (!["auto", "en", "hi", "hinglish"].includes(selectedLanguage)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview language."
      });
    }

    if (
      !Number.isInteger(questionsAsked) ||
      questionsAsked < 0 ||
      questionsAsked > 12 ||
      !Number.isInteger(maxQuestions) ||
      maxQuestions < 3 ||
      maxQuestions > 12 ||
      !Number.isInteger(followUpStreak) ||
      followUpStreak < 0 ||
      followUpStreak > 2
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview progress."
      });
    }

    const aiResponse = await generateVoiceTurn({
      target_role: role.trim(),
      interview_type: type,
      difficulty: level,
      language: selectedLanguage,
      messages,
      questions_asked: questionsAsked,
      max_questions: maxQuestions,
      follow_up_streak: followUpStreak
    });

    const result = aiResponse.result;

    if (!result || !result.speech || !result.action) {
      throw new Error("Invalid AI interviewer response.");
    }

    const updatedMessages = [
      ...messages,
      {
        role: "interviewer",
        content: result.speech
      }
    ];

    const candidateHasAnswered =
      messages.length > 0 &&
      messages[messages.length - 1].role === "candidate";

    if (!session) {
      session = new VoiceInterview({
        userId: req.user._id,
        targetRole: role.trim(),
        interviewType: type,
        difficulty: level,
        language: selectedLanguage,
        maxQuestions
      });
    }

    session.messages = updatedMessages;
    session.questionsAsked = questionsAsked;
    session.followUpStreak = followUpStreak;

    if (
      candidateHasAnswered &&
      Number.isFinite(result.answer_score)
    ) {
      session.scores.push(result.answer_score);
    }

    session.averageScore = session.scores.length
      ? Math.round(
          session.scores.reduce((sum, score) => sum + score, 0) /
          session.scores.length
        )
      : 0;

    if (result.action === "complete") {
      session.status = "completed";
      session.completedAt = new Date();
    }

    await session.save();

    return res.status(200).json({
      success: true,
      sessionId: session._id,
      result,
      session: {
        status: session.status,
        averageScore: session.averageScore,
        questionsAsked: session.questionsAsked,
        maxQuestions: session.maxQuestions
      }
    });

  } catch (error) {
    console.error(
      "Voice interview turn error:",
      error.response?.data || error.message
    );

    if (error.response) {
      return res.status(502).json({
        success: false,
        message:
          error.response.data?.detail ||
          "AI interviewer is unavailable."
      });
    }

    next(error);
  }
};


// ======================================
// GET MY VOICE INTERVIEWS
// ======================================

export const getMyVoiceInterviews = async (req, res, next) => {
  try {
    const sessions = await VoiceInterview.find({
      userId: req.user._id
    })
      .select("-messages")
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return res.status(200).json({
      success: true,
      sessions
    });

  } catch (error) {
    next(error);
  }
};