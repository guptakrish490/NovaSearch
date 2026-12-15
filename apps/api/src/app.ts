import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import pool from "../../../configs/db.config.js";

const app = Fastify({ logger: true });

app.get("/health", async (_req: FastifyRequest, res: FastifyReply) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).send({
            database: "up",
            message: "Server is running...",
        });
    } catch (error) {
        console.error("Database connection error:", error);
        res.status(500).send({
            database: "down",
            message: "Can't connect to server!",
        });
    }
});

export default app;
