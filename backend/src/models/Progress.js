import mongoose from "mongoose";

const progressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    dsaSolved: {
      type: Number,
      default: 0,
      min: 0
    },

    projectsCompleted: {
      type: Number,
      default: 0,
      min: 0
    },

    internshipsCount: {
      type: Number,
      default: 0,
      min: 0
    },

    learningHours: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

const Progress = mongoose.model(
  "Progress",
  progressSchema
);

export default Progress;