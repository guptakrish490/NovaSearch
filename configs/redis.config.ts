import { createClient } from "redis";
import { REDIS_URL } from "./env.config.js";

const redis = createClient({
    url: REDIS_URL,

    // Reject commands immediately when disconnected.
    disableOfflineQueue: true,

    socket: {
        connectTimeout: 5000,

        reconnectStrategy: (retries) => {
            const delay = Math.min(250 * 2 ** retries, 5000);

            console.warn(`[REDIS] Reconnecting in ${delay}ms (attempt ${retries + 1})`);

            return delay;
        },
    },
});

redis.on("error", (error) => {
    console.error("[REDIS ERROR]", error.message);
});

redis.on("connect", () => {
    console.log("[REDIS] Connecting...");
});

redis.on("ready", () => {
    console.log("[REDIS] Connected successfully");
});

redis.on("reconnecting", () => {
    console.log("[REDIS] Reconnecting...");
});

redis.on("end", () => {
    console.warn("[REDIS] Connection closed");
});

export default redis;
