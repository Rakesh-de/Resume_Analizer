import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    fileName: {
      type: String,
      required: true
    },

    mimeType: {
      type: String,
      default: "application/pdf"
    },

    fileSize: {
      type: Number,
      required: true
    },

    storageProvider: {
      type: String,
      enum: ["local", "s3"],
      required: true
    },

    storageKey: {
      type: String,
      required: true
    },

    extractedData: {
      summary: {
        type: String,
        default: ""
      },

      skills: {
        type: [String],
        default: []
      },

      education: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
      },

      experience: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
      },

      projects: {
        type: [mongoose.Schema.Types.Mixed],
        default: []
      }
    },

    analysis: {
      overallScore: {
        type: Number,
        min: 0,
        max: 100
      },

      strengths: {
        type: [String],
        default: []
      },

      weaknesses: {
        type: [String],
        default: []
      },

      suggestions: {
        type: [String],
        default: []
      },

      missingSections: {
        type: [String],
        default: []
      }
    },

    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "processing",
      index: true
    },

    failureReason: {
      type: String,
      select: false
    }
  },
  {
    timestamps: true
  }
);

resumeSchema.index({
  userId: 1,
  createdAt: -1
});

const Resume = mongoose.model("Resume", resumeSchema);

export default Resume;