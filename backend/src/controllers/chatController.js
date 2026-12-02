import mongoose from "mongoose";

import DocumentModel from "../models/Document.js";

import ChatSession from "../models/ChatSession.js";

import {
  ingestDocumentWithAI,
  askRagAssistant
} from "../services/aiService.js";


// ----------------------------------
// UPLOAD KNOWLEDGE DOCUMENT
// ----------------------------------

export const uploadDocument = async (req, res, next) => {

  let document;

  try {

    if (!req.file) {

      return res.status(400).json({
        success: false,
        message: "Please select a PDF document"
      });

    }

    const signature = req.file.buffer
      .subarray(0, 5)
      .toString("ascii");

    if (
      signature !== "%PDF-" ||
      req.file.mimetype !== "application/pdf"
    ) {

      return res.status(400).json({
        success: false,
        message: "Only valid PDF documents are supported"
      });

    }


    // Create document record
    document = await DocumentModel.create({

      userId: req.user._id,

      fileName: req.file.originalname,

      fileType: "application/pdf",

      fileSize: req.file.size,

      status: "processing"

    });


    try {

      // Call FastAPI ingestion endpoint
      const result = await ingestDocumentWithAI({

        buffer: req.file.buffer,

        fileName: req.file.originalname,

        userId: req.user._id,

        documentId: document._id

      });


      document.status = "completed";

      document.pageCount = result.page_count;

      document.chunkCount = result.chunk_count;

      await document.save();


      return res.status(201).json({

        success: true,

        message: "Document uploaded and indexed successfully",

        document

      });

    } catch (aiError) {

      console.error(
        "RAG ingestion failed:",
        aiError.response?.data || aiError.message
      );

      document.status = "failed";

      document.failureReason =
        "Document could not be indexed";

      await document.save();

      return res.status(502).json({

        success: false,

        message:
          aiError.response?.data?.detail ||
          "Document ingestion failed",

        documentId: document._id

      });

    }

  } catch (error) {

    if (document && document.status === "processing") {

      document.status = "failed";

      document.failureReason = "Document processing failed";

      await document.save().catch(console.error);

    }

    next(error);

  }

};


// ----------------------------------
// GET USER DOCUMENTS
// ----------------------------------

export const getMyDocuments = async (req, res, next) => {

  try {

    const documents = await DocumentModel.find({

      userId: req.user._id

    })
      .select("fileName fileSize pageCount chunkCount status createdAt")
      .sort({ createdAt: -1 })
      .lean();


    return res.status(200).json({

      success: true,

      count: documents.length,

      documents

    });

  } catch (error) {

    next(error);

  }

};


// ----------------------------------
// ASK CAREER ASSISTANT
// ----------------------------------

export const askAssistant = async (req, res, next) => {

  try {

    const { question, sessionId } = req.body || {};

    if (
      typeof question !== "string" ||
      question.trim().length < 2 ||
      question.trim().length > 2000
    ) {

      return res.status(400).json({

        success: false,

        message: "Question must contain 2 to 2000 characters"

      });

    }

    let session;


    // Load existing chat
    if (sessionId) {

      if (!mongoose.isValidObjectId(sessionId)) {

        return res.status(400).json({

          success: false,

          message: "Invalid chat session ID"

        });

      }

      session = await ChatSession.findOne({

        _id: sessionId,

        userId: req.user._id

      });

      if (!session) {

        return res.status(404).json({

          success: false,

          message: "Chat session not found"

        });

      }

    } else {

      // Create new session
      session = await ChatSession.create({

        userId: req.user._id,

        title: question.trim().slice(0, 60),

        messages: []

      });

    }


    // Only use history from this user's session
    const history = session.messages
      .slice(-10)
      .map((message) => ({
        role: message.role,
        content: message.content
      }));


    // Ask FastAPI
    const result = await askRagAssistant({

      userId: req.user._id,

      question: question.trim(),

      history

    });


    if (!result.success || typeof result.answer !== "string") {

      throw new Error("AI returned an invalid chat response");

    }


    // Store student message
    session.messages.push({

      role: "user",

      content: question.trim(),

      sources: []

    });


    // Store AI response and citations
    session.messages.push({

      role: "assistant",

      content: result.answer,

      sources: result.sources || []

    });


    await session.save();


    return res.status(200).json({

      success: true,

      sessionId: session._id,

      answer: result.answer,

      sources: result.sources || []

    });


  } catch (error) {

    console.error(
      "Career Assistant Error:",
      error.response?.data || error.message
    );

    if (error.response) {

      return res.status(502).json({

        success: false,

        message:
          error.response.data?.detail ||
          error.response.data?.message ||
          "AI assistant is currently unavailable"

      });

    }

    next(error);

  }

};


// ----------------------------------
// GET ALL CHAT SESSIONS
// ----------------------------------

export const getMySessions = async (req, res, next) => {

  try {

    const sessions = await ChatSession.find({

      userId: req.user._id

    })
      .select("title createdAt updatedAt")
      .sort({ updatedAt: -1 })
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


// ----------------------------------
// GET SINGLE CHAT SESSION
// ----------------------------------

export const getSessionById = async (req, res, next) => {

  try {

    if (!mongoose.isValidObjectId(req.params.id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid session ID"

      });

    }

    const session = await ChatSession.findOne({

      _id: req.params.id,

      userId: req.user._id

    });

    if (!session) {

      return res.status(404).json({

        success: false,

        message: "Chat session not found"

      });

    }


    return res.status(200).json({

      success: true,

      session

    });

  } catch (error) {

    next(error);

  }

};