import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async () => {
  try {
    const connection = await mongoose.connect(
      env.MONGODB_URI,
      {
        serverSelectionTimeoutMS: 10000
      }
    );

    console.log("----------------------------------");
    console.log("MongoDB Connected Successfully!");
    console.log("Database:", connection.connection.name);
    console.log("Host:", connection.connection.host);
    console.log("----------------------------------");

    return connection;

  } catch (error) {
    console.error("MongoDB Connection Failed!");
    console.error("Error:", error.message);

    throw error;
  }
};