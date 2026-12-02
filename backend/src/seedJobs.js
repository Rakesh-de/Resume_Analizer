import "dotenv/config";

import mongoose from "mongoose";

import { connectDB } from "./config/db.js";

import Job from "./models/Job.js";


const demoJobs = [

  {
    title: "Java Backend Developer",
    company: "Demo Technologies",

    description:
      "Develop backend applications using Java, Spring Boot, REST APIs and databases.",

    requiredSkills: [
      "Java",
      "Spring Boot",
      "SQL",
      "REST API",
      "OOP"
    ],

    preferredSkills: [
      "MongoDB",
      "Docker",
      "Git"
    ],

    experienceLevel: "Entry Level",

    location: "Remote",

    minimumCGPA: 7.0,

    isActive: true,

    source: "demo"
  },


  {
    title: "React Frontend Developer",
    company: "Demo Digital",

    description:
      "Build responsive web applications using React, JavaScript, CSS and frontend APIs.",

    requiredSkills: [
      "React",
      "JavaScript",
      "HTML",
      "CSS"
    ],

    preferredSkills: [
      "Redux",
      "Next.js",
      "Git"
    ],

    experienceLevel: "Entry Level",

    location: "Bangalore",

    minimumCGPA: 6.5,

    isActive: true,

    source: "demo"
  },


  {
    title: "Full Stack Developer",
    company: "Demo Software",

    description:
      "Develop full stack applications using React, Node.js, Express and MongoDB.",

    requiredSkills: [
      "React",
      "Node.js",
      "Express",
      "MongoDB",
      "JavaScript"
    ],

    preferredSkills: [
      "REST API",
      "Docker",
      "Git"
    ],

    experienceLevel: "Entry Level",

    location: "Remote",

    minimumCGPA: 7.0,

    isActive: true,

    source: "demo"
  },


  {
    title: "Python Developer",
    company: "Demo Analytics",

    description:
      "Develop Python applications using APIs, Django, databases and data processing.",

    requiredSkills: [
      "Python",
      "SQL",
      "Django",
      "REST API"
    ],

    preferredSkills: [
      "MongoDB",
      "Pandas",
      "Git"
    ],

    experienceLevel: "Entry Level",

    location: "Hyderabad",

    minimumCGPA: 7.0,

    isActive: true,

    source: "demo"
  },


  {
    title: "Machine Learning Engineer",
    company: "Demo Intelligence",

    description:
      "Develop machine learning applications using Python, Scikit-learn, Pandas and NumPy.",

    requiredSkills: [
      "Python",
      "Machine Learning",
      "Scikit-learn",
      "NumPy",
      "Pandas"
    ],

    preferredSkills: [
      "TensorFlow",
      "SQL",
      "Statistics"
    ],

    experienceLevel: "Entry Level",

    location: "Pune",

    minimumCGPA: 7.5,

    isActive: true,

    source: "demo"
  },


  {
    title: "Data Analyst",
    company: "Demo Data Labs",

    description:
      "Analyze data using Python, SQL, Pandas and data visualization techniques.",

    requiredSkills: [
      "Python",
      "SQL",
      "Pandas",
      "Statistics"
    ],

    preferredSkills: [
      "Power BI",
      "Excel",
      "NumPy"
    ],

    experienceLevel: "Entry Level",

    location: "Mumbai",

    minimumCGPA: 6.5,

    isActive: true,

    source: "demo"
  }

];


const seedJobs = async () => {

  try {

    await connectDB();

    let inserted = 0;


    for (const job of demoJobs) {

      const result = await Job.updateOne(

        {
          title: job.title,
          company: job.company
        },

        {
          $setOnInsert: job
        },

        {
          upsert: true
        }

      );

      if (result.upsertedCount > 0) {

        inserted++;

      }

    }


    console.log("--------------------------------");

    console.log("CareerPilot Demo Jobs Seeded");

    console.log("New jobs inserted:", inserted);

    console.log("Total sample jobs:", demoJobs.length);

    console.log("--------------------------------");


  } catch (error) {

    console.error(
      "Job seeding failed:",
      error.message
    );

    process.exitCode = 1;

  } finally {

    await mongoose.disconnect();

  }

};


seedJobs();