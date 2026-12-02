import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    documentId: String,
    fileName: String,
    pageNumber: Number,
    score: Number
  },
  {
    _id: false
  }
);

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },

    content: {
      type: String,
      required: true
    },

    sources: {
      type: [sourceSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

const chatSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    title: {
      type: String,
      default: "New Conversation"
    },

    messages: {
      type: [messageSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

chatSessionSchema.index({
  userId: 1,
  updatedAt: -1
});

const ChatSession = mongoose.model(
  "ChatSession",
  chatSessionSchema
);

export default ChatSession;