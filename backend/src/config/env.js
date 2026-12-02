import "dotenv/config";

const requiredVariables = [
  "MONGODB_URI",
  "JWT_SECRET",
  "AI_SERVICE_TOKEN"
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

if (process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters");
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 5000),

  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",

  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,

  AI_SERVICE_URL: process.env.AI_SERVICE_URL || "http://localhost:8000",
  AI_SERVICE_TOKEN: process.env.AI_SERVICE_TOKEN,

  REDIS_URL: process.env.REDIS_URL || "",

  AWS_REGION: process.env.AWS_REGION || "ap-south-1",
  AWS_S3_BUCKET: process.env.AWS_S3_BUCKET || ""
};