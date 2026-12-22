import dotenv from "dotenv";
dotenv.config();

export const PORT = Number(process.env.PORT);
export const DATABASE_URL = String(process.env.DATABASE_URL);
export const CRAWLER_CONCURRENCY = Number(process.env.CRAWLER_CONCURRENCY);
export const WORKER_POLL_INTERVAL = Number(process.env.WORKER_POLL_INTERVAL);
export const REDIS_URL = String(process.env.REDIS_URL);
export const CLIENT_URL = String(process.env.CLIENT_URL);
