import mongoose from "mongoose";

import Job from "../models/Job.js";

import {
  generateJobRecommendationsWithAI
} from "../services/aiService.js";


// ====================================
// GET ALL JOBS
// ====================================

export const getJobs = async (req, res, next) => {

  try {

    const {
      search = "",
      location = "",
      page = "1"
    } = req.query;

    const currentPage = Math.max(
      1,
      Number.parseInt(page, 10) || 1
    );

    const limit = 20;

    const filter = {
      isActive: true
    };

    if (search.trim()) {

      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      filter.$or = [
        { title: regex },
        { company: regex },
        { description: regex },
        { requiredSkills: regex }
      ];

    }

    if (location.trim()) {

      filter.location = new RegExp(
        location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

    }

    const total = await Job.countDocuments(filter);

    const jobs = await Job.find(filter)

      .select("-__v")

      .sort({
        createdAt: -1
      })

      .skip((currentPage - 1) * limit)

      .limit(limit)

      .lean();


    return res.status(200).json({

      success: true,

      count: jobs.length,

      total,

      page: currentPage,

      jobs

    });

  } catch (error) {

    next(error);

  }

};


// ====================================
// GET SINGLE JOB
// ====================================

export const getJobById = async (req, res, next) => {

  try {

    if (!mongoose.isValidObjectId(req.params.id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid job ID"

      });

    }

    const job = await Job.findOne({

      _id: req.params.id,

      isActive: true

    }).select("-__v");


    if (!job) {

      return res.status(404).json({

        success: false,

        message: "Job not found"

      });

    }


    return res.status(200).json({

      success: true,

      job

    });

  } catch (error) {

    next(error);

  }

};


// ====================================
// GENERATE JOB RECOMMENDATIONS
// ====================================

export const getRecommendations = async (req, res, next) => {

  try {

    const {
      targetRole = ""
    } = req.body || {};


    if (
      typeof targetRole !== "string" ||
      targetRole.length > 100
    ) {

      return res.status(400).json({

        success: false,

        message: "Invalid target role"

      });

    }


    const result = await generateJobRecommendationsWithAI({

      userId: req.user._id,

      targetRole: targetRole.trim()

    });


    return res.status(200).json({

      success: true,

      message: "Job recommendations generated successfully",

      recommendations: result.recommendations,

      profile: result.profile,

      methodology: result.methodology

    });

  } catch (error) {

    console.error(
      "Job recommendation error:",
      error.response?.data || error.message
    );

    if (error.response) {

      return res.status(502).json({

        success: false,

        message:
          error.response.data?.detail ||
          "Job recommendation service unavailable"

      });

    }

    next(error);

  }

};