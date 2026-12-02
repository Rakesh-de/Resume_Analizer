import mongoose from "mongoose";

const roadmapSchema = new mongoose.Schema(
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

    durationDays: {
      type: Number,
      required: true
    },

    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active"
    },

    report: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    }
  },
  {
    timestamps: true
  }
);

roadmapSchema.index({
  userId: 1,
  createdAt: -1
});

const Roadmap = mongoose.model(
  "Roadmap",
  roadmapSchema
);

export default Roadmap;