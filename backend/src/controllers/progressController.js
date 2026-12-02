import User from "../models/User.js";

import Resume from "../models/Resume.js";

import Interview from "../models/Interview.js";

import Progress from "../models/Progress.js";

import {
  getPlacementPredictionWithAI
} from "../services/aiService.js";


// ======================================
// HELPER: SAFE NUMBER
// ======================================

const numberOrNull = (value) => {

  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;

};


// ======================================
// HELPER: BUILD STUDENT METRICS
// ======================================

const buildStudentMetrics = async (userId) => {

  const [
    user,
    progress,
    latestResume,
    completedInterviews
  ] = await Promise.all([

    User.findById(userId).lean(),

    Progress.findOne({
      userId
    }).lean(),

    Resume.findOne({

      userId,

      status: "completed"

    })
      .sort({ createdAt: -1 })
      .lean(),

    Interview.find({

      userId,

      status: "completed",

      overallScore: {
        $ne: null
      }

    })
      .select(
        "overallScore targetRole interviewType completedAt createdAt"
      )
      .sort({
        completedAt: 1,
        createdAt: 1
      })
      .limit(30)
      .lean()

  ]);


  if (!user) {

    throw new Error("User not found");

  }


  const profile = user.profile || {};

  const resumeAnalysis =
    latestResume?.analysis || {};


  // Resume score from Resume Analyzer
  const resumeScore = numberOrNull(

    resumeAnalysis.overall_score ??
    resumeAnalysis.overallScore ??
    latestResume?.extractedData?.overall_score

  );


  // Average completed interview score
  const interviewScores = completedInterviews

    .map((item) => numberOrNull(item.overallScore))

    .filter((score) => score !== null);


  const interviewScore = interviewScores.length

    ? interviewScores.reduce(
        (sum, score) => sum + score,
        0
      ) / interviewScores.length

    : null;


  const skills = Array.isArray(profile.skills)

    ? profile.skills.filter(
        (skill) => typeof skill === "string" && skill.trim()
      )

    : [];


  const metrics = {

    cgpa: numberOrNull(profile.cgpa),

    resumeScore,

    interviewScore: interviewScore === null
      ? null
      : Number(interviewScore.toFixed(2)),

    dsaSolved: progress?.dsaSolved ?? 0,

    projectsCompleted:
      progress?.projectsCompleted ?? 0,

    internshipsCount:
      progress?.internshipsCount ?? 0,

    learningHours:
      progress?.learningHours ?? 0,

    skillsCount: skills.length,

    skills,

    completedInterviewCount:
      completedInterviews.length,

    latestResumeDate:
      latestResume?.createdAt || null

  };


  // Feature names must match Python model.
  const features = {

    cgpa: metrics.cgpa,

    resume_score: metrics.resumeScore,

    interview_score: metrics.interviewScore,

    dsa_solved: metrics.dsaSolved,

    projects_completed: metrics.projectsCompleted,

    internships_count: metrics.internshipsCount,

    skills_count: metrics.skillsCount

  };


  return {
    metrics,
    features,
    completedInterviews
  };

};


// ======================================
// HELPER: PREPARATION INDEX
// ======================================

const calculatePreparationIndex = (metrics) => {

  /*
    This is a transparent project heuristic,
    NOT a placement probability or trained ML score.

    The feature caps and weights are configurable
    product choices, not statistically learned values.
  */

  const components = [

    {
      name: "CGPA",
      value: metrics.cgpa === null
        ? null
        : (metrics.cgpa / 10) * 100,
      weight: 15
    },

    {
      name: "Resume",
      value: metrics.resumeScore,
      weight: 20
    },

    {
      name: "Interview",
      value: metrics.interviewScore,
      weight: 25
    },

    {
      name: "DSA",
      value: Math.min(
        metrics.dsaSolved / 300,
        1
      ) * 100,
      weight: 20
    },

    {
      name: "Projects",
      value: Math.min(
        metrics.projectsCompleted / 4,
        1
      ) * 100,
      weight: 10
    },

    {
      name: "Internships",
      value: Math.min(
        metrics.internshipsCount / 2,
        1
      ) * 100,
      weight: 5
    },

    {
      name: "Skills",
      value: Math.min(
        metrics.skillsCount / 10,
        1
      ) * 100,
      weight: 5
    }

  ];


  const availableComponents = components.filter(
    (item) => item.value !== null
  );


  const availableWeight = availableComponents.reduce(
    (sum, item) => sum + item.weight,
    0
  );


  if (!availableWeight) {

    return {
      score: null,
      coverage: 0,
      description: "Insufficient data"
    };

  }


  const weightedTotal = availableComponents.reduce(

    (sum, item) => sum + item.value * item.weight,

    0

  );


  return {

    score: Math.round(
      weightedTotal / availableWeight
    ),

    coverage: availableWeight,

    description: "Heuristic preparation index",

    note: (
      "This index summarizes recorded preparation activity. "
      + "It is not a trained placement prediction."
    )

  };

};


// ======================================
// GET ANALYTICS DASHBOARD
// ======================================

export const getProgressAnalytics = async (
  req,
  res,
  next
) => {

  try {

    const {
      metrics,
      completedInterviews
    } = await buildStudentMetrics(
      req.user._id
    );


    const preparation = calculatePreparationIndex(
      metrics
    );


    const interviewTrend = completedInterviews.map(
      (item) => ({

        id: item._id,

        date: item.completedAt || item.createdAt,

        label: new Date(
          item.completedAt || item.createdAt
        ).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short"
        }),

        role: item.targetRole,

        score: item.overallScore

      })
    );


    return res.status(200).json({

      success: true,

      metrics,

      preparation,

      interviewTrend,

      chartData: [

        {
          name: "DSA Solved",
          value: metrics.dsaSolved
        },

        {
          name: "Projects",
          value: metrics.projectsCompleted
        },

        {
          name: "Internships",
          value: metrics.internshipsCount
        },

        {
          name: "Learning Hours",
          value: metrics.learningHours
        }

      ]

    });


  } catch (error) {

    next(error);

  }

};


// ======================================
// UPDATE STUDENT PROGRESS METRICS
// ======================================

export const updateProgressMetrics = async (
  req,
  res,
  next
) => {

  try {

    const {

      dsaSolved,

      projectsCompleted,

      internshipsCount,

      learningHours

    } = req.body || {};


    const fields = {

      dsaSolved: {
        value: dsaSolved,
        maximum: 50000
      },

      projectsCompleted: {
        value: projectsCompleted,
        maximum: 1000
      },

      internshipsCount: {
        value: internshipsCount,
        maximum: 100
      },

      learningHours: {
        value: learningHours,
        maximum: 10000
      }

    };


    const update = {};


    for (const [key, config] of Object.entries(fields)) {

      if (config.value === undefined) {
        continue;
      }

      const value = Number(config.value);

      if (

        !Number.isInteger(value) ||

        value < 0 ||

        value > config.maximum

      ) {

        return res.status(400).json({

          success: false,

          message: `Invalid value for ${key}`

        });

      }

      update[key] = value;

    }


    if (Object.keys(update).length === 0) {

      return res.status(400).json({

        success: false,

        message: "At least one progress field is required"

      });

    }


    const progress = await Progress.findOneAndUpdate(

      {
        userId: req.user._id
      },

      {
        $set: update,

        $setOnInsert: {
          userId: req.user._id
        }

      },

      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }

    );


    return res.status(200).json({

      success: true,

      message: "Progress updated successfully",

      progress

    });


  } catch (error) {

    next(error);

  }

};


// ======================================
// GET PLACEMENT READINESS PREDICTION
// ======================================

export const getPlacementReadiness = async (
  req,
  res,
  next
) => {

  try {

    const {
      metrics,
      features
    } = await buildStudentMetrics(
      req.user._id
    );


    const result = await getPlacementPredictionWithAI({

      features

    });


    return res.status(200).json({

      success: true,

      metrics,

      ...result

    });


  } catch (error) {

    console.error(
      "Placement readiness error:",
      error.response?.data || error.message
    );


    if (error.response) {

      return res.status(502).json({

        success: false,

        message: "ML service is currently unavailable"

      });

    }


    next(error);

  }

};