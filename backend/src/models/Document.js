import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    fileName: {
      type: String,
      required: true,
      trim: true
    },

    fileType: {
      type: String,
      default: "application/pdf"
    },

    fileSize: {
      type: Number,
      required: true
    },

    pageCount: {
      type: Number,
      default: 0
    },

    chunkCount: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "processing"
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

documentSchema.index({
  userId: 1,
  createdAt: -1
});

const DocumentModel = mongoose.model(
  "Document",
  documentSchema
);

export default DocumentModel;