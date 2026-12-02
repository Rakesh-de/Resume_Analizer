import mongoose from "mongoose";

import Roadmap from "../models/Roadmap.js";

import {
  generateCareerPlanWithAI
} from "../services/aiService.js";


// =====================================
// GENERATE CAREER PLAN
// =====================================

export const generateRoadmap = async (req, res, next) => {

  try {

    const {
      targetRole,
      goal = "Prepare for placement",
      durationDays = 30,
      includeInterview = true
    } = req.body || {};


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


    if (
      !Number.isInteger(durationDays) ||
      durationDays < 7 ||
      durationDays > 90
    ) {

      return res.status(400).json({

        success: false,

        message: "Duration must be between 7 and 90 days"

      });

    }


    // Call multi-agent workflow
    const result = await generateCareerPlanWithAI({

      userId: req.user._id,

      targetRole: targetRole.trim(),

      goal: String(goal).slice(0, 500),

      durationDays,

      includeInterview: Boolean(includeInterview)

    });


    if (!result.success || !result.report) {

      throw new Error(
        "AI service returned an invalid career plan"
      );

    }


    // Save report in MongoDB
    const roadmap = await Roadmap.create({

      userId: req.user._id,

      targetRole: targetRole.trim(),

      durationDays,

      report: result.report

    });


    return res.status(201).json({

      success: true,

      message: "Career plan generated successfully",

      roadmapId: roadmap._id,

      report: roadmap.report

    });


  } catch (error) {

    console.error(
      "Roadmap generation failed:",
      error.response?.data || error.message
    );

    if (error.response) {

      return res.status(502).json({

        success: false,

        message:
          error.response.data?.detail ||
          "Career AI workflow failed"

      });

    }

    next(error);

  }

};


// =====================================
// GET ALL CAREER PLANS
// =====================================

export const getMyRoadmaps = async (req, res, next) => {

  try {

    const roadmaps = await Roadmap.find({

      userId: req.user._id

    })
      .select("targetRole durationDays status createdAt")
      .sort({ createdAt: -1 })
      .lean();


    return res.status(200).json({

      success: true,

      count: roadmaps.length,

      roadmaps

    });


  } catch (error) {

    next(error);

  }

};


// =====================================
// GET ONE CAREER PLAN
// =====================================

export const getRoadmapById = async (req, res, next) => {

  try {

    if (!mongoose.isValidObjectId(req.params.id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid roadmap ID"

      });

    }


    const roadmap = await Roadmap.findOne({

      _id: req.params.id,

      userId: req.user._id

    });


    if (!roadmap) {

      return res.status(404).json({

        success: false,

        message: "Career plan not found"

      });

    }


    return res.status(200).json({

      success: true,

      roadmap

    });


  } catch (error) {

    next(error);

  }

};