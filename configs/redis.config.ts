import { createClient } from "redis";
import { REDIS_URL } from "./env.config.js";

const redis = createClient({
    url: REDIS_URL,
});

redis.on("error", (error) => {
    console.error("[REDIS ERROR]", error);
});

redis.on("connect", () => {
    console.log("[REDIS] Connecting...");
});

redis.on("ready", () => {
    console.log("[REDIS] Connected successfully");
});

export default redis;
