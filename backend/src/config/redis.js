import { createClient } from "redis";
import { env } from "./env.js";

let redisClient = null;

export const connectRedis = async () => {
  if (!env.REDIS_URL) {
    console.warn("Redis URL not configured. Skipping Redis.");
    return null;
  }

  const client = createClient({
    url: env.REDIS_URL,

    socket: {
      connectTimeout: 5000,

      reconnectStrategy: (retries) => {
        if (retries > 3) {
          return new Error("Redis reconnect limit reached");
        }

        return Math.min(retries * 500, 2000);
      }
    }
  });

  client.on("error", (error) => {
    console.error("Redis error:", error.message);
  });

  try {
    await client.connect();

    redisClient = client;

    console.log("Redis connected successfully");

    return redisClient;
  } catch (error) {
    console.warn(
      "Redis unavailable. Continuing without cache:",
      error.message
    );

    redisClient = null;
    return null;
  }
};

export const getRedisClient = () => redisClient;

export const closeRedis = async () => {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }

  redisClient = null;
};