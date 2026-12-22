import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import pool from "../../configs/db.config.js";
import cors from "@fastify/cors";
import { errorResponse, successResponse } from "../../shared/utils/api-response.util.js";
import { crawlRoutes } from "./routes/crawl.route.js";
import { searchRoutes } from "./routes/search.route.js";
import { errorHandler } from "../../shared/errors/error-handler.js";
import { CLIENT_URL } from "../../configs/env.config.js";

const app = Fastify({ logger: true });

// cors handler
await app.register(cors, {
    origin: [CLIENT_URL],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
});

app.setErrorHandler(errorHandler);

// health route handler
app.get("/health", async (_req: FastifyRequest, res: FastifyReply) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).send(
            successResponse({
                database: "up",
                message: "Server is running...",
            }),
        );
    } catch (error) {
        console.error("Database connection error:", error);
        res.status(500).send(errorResponse("Can't connect to server!", "DATABASE_ERROR"));
    }
});

// [other route handlers]

// crawl route by admin
app.register(crawlRoutes, { prefix: "/api/v1/crawl" });

// search route for clients
app.register(searchRoutes, { prefix: "/api/v1/search" });

// 404 handler
app.setNotFoundHandler((_req, res) => {
    return res.status(404).send(errorResponse("Route not found!", "ERROR_404"));
});

export default app;
