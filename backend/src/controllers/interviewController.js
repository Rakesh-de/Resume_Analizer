import mongoose from "mongoose";

import Interview from "../models/Interview.js";

import {
  generateInterviewWithAI,
  evaluateInterviewAnswerWithAI,
  evaluateInterviewSessionWithAI
} from "../services/aiService.js";


// ======================================
// START INTERVIEW
// ======================================

export const startInterview = async (req, res, next) => {

  try {

    const {
      targetRole,
      interviewType,
      difficulty,
      questionCount = 5
    } = req.body || {};


    const validTypes = [
      "technical",
      "hr",
      "mixed"
    ];

    const validDifficulties = [
      "easy",
      "medium",
      "hard"
    ];


    if (
      typeof targetRole !== "string" ||
      targetRole.trim().length < 2 ||
      targetRole.trim().length > 100
    ) {

      return res.status(400).json({

        success: false,

        message: "Please provide a valid target job role"

      });

    }


    if (!validTypes.includes(interviewType)) {

      return res.status(400).json({

        success: false,

        message: "Invalid interview type"

      });

    }


    if (!validDifficulties.includes(difficulty)) {

      return res.status(400).json({

        success: false,

        message: "Invalid difficulty level"

      });

    }


    if (
      !Number.isInteger(questionCount) ||
      questionCount < 3 ||
      questionCount > 10
    ) {

      return res.status(400).json({

        success: false,

        message: "Question count must be between 3 and 10"

      });

    }


    // Generate questions using FastAPI
    const aiResult = await generateInterviewWithAI({

      userId: req.user._id,

      targetRole: targetRole.trim(),

      interviewType,

      difficulty,

      questionCount

    });


    if (
      !aiResult.success ||
      !Array.isArray(aiResult.questions) ||
      aiResult.questions.length !== questionCount
    ) {

      throw new Error(
        "Invalid interview questions returned by AI"
      );

    }


    // Save interview in MongoDB
    const interview = await Interview.create({

      userId: req.user._id,

      targetRole: targetRole.trim(),

      interviewType,

      difficulty,

      totalQuestions: aiResult.questions.length,

      questions: aiResult.questions.map((item) => ({

        question: item.question,

        category: item.category,

        difficulty: item.difficulty,

        evaluationPoints: item.evaluation_points || [],

        status: "pending"

      })),

      status: "in-progress"

    });


    return res.status(201).json({

      success: true,

      message: "Interview started successfully",

      interview

    });


  } catch (error) {

    console.error(
      "Start interview error:",
      error.response?.data || error.message
    );

    if (error.response) {

      return res.status(502).json({

        success: false,

        message:
          error.response.data?.detail ||
          "Unable to generate interview questions"

      });

    }

    next(error);

  }

};


// ======================================
// SUBMIT ANSWER
// ======================================

export const submitInterviewAnswer = async (req, res, next) => {

  try {

    const {
      questionId,
      answer
    } = req.body || {};


    if (
      typeof questionId !== "string" ||
      !mongoose.isValidObjectId(questionId)
    ) {

      return res.status(400).json({

        success: false,

        message: "Invalid question ID"

      });

    }


    if (
      typeof answer !== "string" ||
      answer.trim().length < 2 ||
      answer.length > 6000
    ) {

      return res.status(400).json({

        success: false,

        message: "Answer must contain 2 to 6000 characters"

      });

    }


    const interview = await Interview.findOne({

      _id: req.params.id,

      userId: req.user._id

    });


    if (!interview) {

      return res.status(404).json({

        success: false,

        message: "Interview not found"

      });

    }


    if (interview.status === "completed") {

      return res.status(400).json({

        success: false,

        message: "This interview is already completed"

      });

    }


    const question = interview.questions.id(questionId);


    if (!question) {

      return res.status(404).json({

        success: false,

        message: "Question not found"

      });

    }


    if (question.status === "answered") {

      return res.status(409).json({

        success: false,

        message: "This question has already been answered"

      });

    }


    // Evaluate answer using AI
    const result = await evaluateInterviewAnswerWithAI({

      targetRole: interview.targetRole,

      difficulty: question.difficulty,

      question: question.question,

      category: question.category,

      evaluationPoints: question.evaluationPoints,

      answer: answer.trim()

    });


    if (
      !result.success ||
      !result.evaluation
    ) {

      throw new Error(
        "Invalid AI evaluation response"
      );

    }


    const evaluation = result.evaluation;


    if (
      typeof evaluation.score !== "number" ||
      evaluation.score < 0 ||
      evaluation.score > 100 ||
      !evaluation.feedback
    ) {

      throw new Error(
        "AI returned an invalid answer score"
      );

    }


    // Update question
    question.answer = answer.trim();

    question.score = evaluation.score;

    question.feedback = evaluation.feedback;

    question.strengths = evaluation.strengths || [];

    question.improvements = evaluation.improvements || [];

    question.status = "answered";

    question.answeredAt = new Date();


    interview.answeredQuestions =
      interview.questions.filter(
        (item) => item.status === "answered"
      ).length;


    await interview.save();


    return res.status(200).json({

      success: true,

      message: "Answer evaluated successfully",

      question,

      progress: {

        answered: interview.answeredQuestions,

        total: interview.totalQuestions,

        remaining:
          interview.totalQuestions -
          interview.answeredQuestions

      }

    });


  } catch (error) {

    console.error(
      "Answer submission error:",
      error.response?.data || error.message
    );

    if (error.response) {

      return res.status(502).json({

        success: false,

        message:
          error.response.data?.detail ||
          "Unable to evaluate answer"

      });

    }

    next(error);

  }

};


// ======================================
// COMPLETE INTERVIEW
// ======================================

export const completeInterview = async (req, res, next) => {

  try {

    const interview = await Interview.findOne({

      _id: req.params.id,

      userId: req.user._id

    });


    if (!interview) {

      return res.status(404).json({

        success: false,

        message: "Interview not found"

      });

    }


    if (interview.status === "completed") {

      return res.status(200).json({

        success: true,

        message: "Interview already completed",

        interview

      });

    }


    const answeredQuestions = interview.questions.filter(
      (question) => question.status === "answered"
    );


    if (
      answeredQuestions.length !== interview.totalQuestions
    ) {

      return res.status(400).json({

        success: false,

        message: "Please answer all interview questions before submitting",

        remaining:
          interview.totalQuestions -
          answeredQuestions.length

      });

    }


    const answers = answeredQuestions.map((question) => ({

      question: question.question,

      category: question.category,

      answer: question.answer,

      score: question.score

    }));


    // Generate final AI report
    const result = await evaluateInterviewSessionWithAI({

      targetRole: interview.targetRole,

      interviewType: interview.interviewType,

      answers

    });


    if (
      !result.success ||
      !result.evaluation
    ) {

      throw new Error(
        "Invalid final interview evaluation"
      );

    }


    const finalEvaluation = result.evaluation;


    // Average individual answer scores
    const averageScore = Math.round(

      answeredQuestions.reduce(
        (total, question) => total + question.score,
        0
      ) / answeredQuestions.length

    );


    interview.overallScore = averageScore;

    interview.overallFeedback =
      finalEvaluation.overall_feedback;

    interview.finalStrengths =
      finalEvaluation.strengths || [];

    interview.finalImprovements =
      finalEvaluation.improvements || [];

    interview.recommendations =
      finalEvaluation.recommendations || [];

    interview.status = "completed";

    interview.completedAt = new Date();


    await interview.save();


    return res.status(200).json({

      success: true,

      message: "Interview completed successfully",

      interview

    });


  } catch (error) {

    console.error(
      "Interview completion error:",
      error.response?.data || error.message
    );

    if (error.response) {

      return res.status(502).json({

        success: false,

        message:
          error.response.data?.detail ||
          "Final interview evaluation failed"

      });

    }

    next(error);

  }

};


// ======================================
// GET INTERVIEW HISTORY
// ======================================

export const getMyInterviews = async (req, res, next) => {

  try {

    const interviews = await Interview.find({

      userId: req.user._id

    })
      .select(
        "targetRole interviewType difficulty totalQuestions answeredQuestions overallScore status createdAt completedAt"
      )
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();


    return res.status(200).json({

      success: true,

      count: interviews.length,

      interviews

    });

  } catch (error) {

    next(error);

  }

};


// ======================================
// GET ONE INTERVIEW
// ======================================

export const getInterviewById = async (req, res, next) => {

  try {

    if (!mongoose.isValidObjectId(req.params.id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid interview ID"

      });

    }


    const interview = await Interview.findOne({

      _id: req.params.id,

      userId: req.user._id

    });


    if (!interview) {

      return res.status(404).json({

        success: false,

        message: "Interview not found"

      });

    }


    return res.status(200).json({

      success: true,

      interview

    });

  } catch (error) {

    next(error);

  }

};