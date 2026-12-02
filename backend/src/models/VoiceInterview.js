import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["interviewer", "candidate"],
      required: true
    },

    content: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

const voiceInterviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    targetRole: {
      type: String,
      required: true
    },

    interviewType: {
      type: String,
      enum: ["technical", "hr", "mixed"],
      default: "technical"
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium"
    },

    language: {
      type: String,
      default: "auto"
    },

    messages: {
      type: [messageSchema],
      default: []
    },

    scores: {
      type: [Number],
      default: []
    },

    averageScore: {
      type: Number,
      default: 0
    },

    questionsAsked: {
      type: Number,
      default: 0
    },

    maxQuestions: {
      type: Number,
      default: 8
    },

    followUpStreak: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["in-progress", "completed"],
      default: "in-progress"
    },

    completedAt: Date
  },
  { timestamps: true }
);

export default mongoose.model(
  "VoiceInterview",
  voiceInterviewSchema
);