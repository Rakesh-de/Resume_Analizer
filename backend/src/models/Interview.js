import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true
    },

    category: {
      type: String,
      enum: [
        "technical",
        "hr",
        "behavioral",
        "problem-solving"
      ],
      default: "technical"
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium"
    },

    evaluationPoints: {
      type: [String],
      default: []
    },

    answer: {
      type: String,
      default: ""
    },

    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    },

    feedback: {
      type: String,
      default: ""
    },

    strengths: {
      type: [String],
      default: []
    },

    improvements: {
      type: [String],
      default: []
    },

    status: {
      type: String,
      enum: ["pending", "answered"],
      default: "pending"
    },

    answeredAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const interviewSchema = new mongoose.Schema(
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
      required: true
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true
    },

    questions: {
      type: [questionSchema],
      default: []
    },

    totalQuestions: {
      type: Number,
      required: true
    },

    answeredQuestions: {
      type: Number,
      default: 0
    },

    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    },

    overallFeedback: {
      type: String,
      default: ""
    },

    finalStrengths: {
      type: [String],
      default: []
    },

    finalImprovements: {
      type: [String],
      default: []
    },

    recommendations: {
      type: [String],
      default: []
    },

    status: {
      type: String,
      enum: ["in-progress", "completed"],
      default: "in-progress"
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

interviewSchema.index({
  userId: 1,
  createdAt: -1
});

const Interview = mongoose.model(
  "Interview",
  interviewSchema
);

export default Interview;