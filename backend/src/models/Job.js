import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    company: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    requiredSkills: {
      type: [String],
      default: []
    },

    preferredSkills: {
      type: [String],
      default: []
    },

    experienceLevel: {
      type: String,
      default: "Entry Level"
    },

    location: {
      type: String,
      default: "Not specified"
    },

    minimumCGPA: {
      type: Number,
      min: 0,
      max: 10,
      default: null
    },

    applicationUrl: {
      type: String,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    },

    source: {
      type: String,
      enum: ["admin", "demo"],
      default: "admin"
    }
  },
  {
    timestamps: true
  }
);

jobSchema.index({
  title: 1,
  isActive: 1
});

jobSchema.index({
  company: 1
});

const Job = mongoose.model("Job", jobSchema);

export default Job;