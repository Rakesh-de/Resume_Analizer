import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import {
  connectRedis,
  closeRedis
} from "./config/redis.js";

import mongoose from "mongoose";
import app from "./app.js";

const startServer = async () => {
  try {
    // Connect MongoDB first
    await connectDB();

    // Redis is optional during local development
    await connectRedis();

    const server = app.listen(env.PORT, "0.0.0.0", () => {
      console.log("--------------------------------");
      console.log("CareerPilot AI Backend Started");
      console.log(`Port: ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log("--------------------------------");
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing server...`);

      server.close(async () => {
        try {
          await closeRedis();
          await mongoose.disconnect();

          console.log("All connections closed.");

          process.exit(0);
        } catch (error) {
          console.error("Shutdown error:", error);
          process.exit(1);
        }
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();