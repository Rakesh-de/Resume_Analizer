
import axios from "axios";
import FormData from "form-data";

import { env } from "../config/env.js";

// ----------------------------------
// RESUME AI ANALYSIS
// ----------------------------------

export const analyzeResumeWithAI = async ({
  buffer,
  fileName,
  userId
}) => {
  const form = new FormData();

  form.append("file", buffer, {
    filename: fileName,
    contentType: "application/pdf"
  });

  form.append("user_id", String(userId));

  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/resume/analyze`,
    form,
    {
      headers: {
        ...form.getHeaders(),
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 120000,
      maxBodyLength: 6 * 1024 * 1024
    }
  );

  return response.data;
};

// ----------------------------------
// RAG DOCUMENT INGESTION
// ----------------------------------

export const ingestDocumentWithAI = async ({
  buffer,
  fileName,
  userId,
  documentId
}) => {
  const form = new FormData();

  form.append("file", buffer, {
    filename: fileName,
    contentType: "application/pdf"
  });

  form.append("user_id", String(userId));
  form.append("document_id", String(documentId));

  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/rag/ingest`,
    form,
    {
      headers: {
        ...form.getHeaders(),
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 180000,
      maxBodyLength: 6 * 1024 * 1024
    }
  );

  return response.data;
};

// ----------------------------------
// RAG CHAT
// ----------------------------------

export const askRagAssistant = async ({
  userId,
  question,
  history
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/rag/chat`,
    {
      user_id: String(userId),
      question,
      history: history || []
    },
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 120000
    }
  );

  return response.data;
};

// ==================================
// AGENTIC AI CAREER PLAN
// ==================================

export const generateCareerPlanWithAI = async ({
  userId,
  targetRole,
  goal,
  durationDays,
  includeInterview
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/agents/career-plan`,
    {
      user_id: String(userId),
      target_role: targetRole,
      goal,
      duration_days: durationDays,
      include_interview: includeInterview
    },
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 240000
    }
  );

  return response.data;
};

// ==================================
// JOB RECOMMENDATION ML SERVICE
// ==================================

export const generateJobRecommendationsWithAI = async ({
  userId,
  targetRole
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/jobs/recommend`,
    {
      user_id: String(userId),
      target_role: targetRole,
      limit: 20
    },
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 120000
    }
  );

  return response.data;
};

// ======================================
// GENERATE MOCK INTERVIEW QUESTIONS
// ======================================

export const generateInterviewWithAI = async ({
  userId,
  targetRole,
  interviewType,
  difficulty,
  questionCount
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/interview/generate`,
    {
      user_id: String(userId),
      target_role: targetRole,
      interview_type: interviewType,
      difficulty,
      question_count: questionCount
    },
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 180000
    }
  );

  return response.data;
};

// ======================================
// EVALUATE INDIVIDUAL ANSWER
// ======================================

export const evaluateInterviewAnswerWithAI = async ({
  targetRole,
  difficulty,
  question,
  category,
  evaluationPoints,
  answer
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/interview/evaluate-answer`,
    {
      target_role: targetRole,
      difficulty,
      question,
      category,
      evaluation_points: evaluationPoints,
      answer
    },
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 120000
    }
  );

  return response.data;
};

// ======================================
// FINAL INTERVIEW EVALUATION
// ======================================

export const evaluateInterviewSessionWithAI = async ({
  targetRole,
  interviewType,
  answers
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/interview/evaluate-session`,
    {
      target_role: targetRole,
      interview_type: interviewType,
      answers
    },
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 120000
    }
  );

  return response.data;
};

// ======================================
// PLACEMENT READINESS PREDICTION
// ======================================

export const getPlacementPredictionWithAI = async ({
  features
}) => {
  const response = await axios.post(
    `${env.AI_SERVICE_URL}/ai/ml/predict`,
    features,
    {
      headers: {
        "X-Service-Token": env.AI_SERVICE_TOKEN
      },
      timeout: 60000
    }
  );

  return response.data;
};
