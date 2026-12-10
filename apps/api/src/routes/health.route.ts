import type { FastifyInstance } from 'fastify';
import { healthService } from '../services/health.service.js';

export async function healthRoutes(app: FastifyInstance) {
    app.get("/", async () => {
        const health = await healthService();
        const status = health ? "ok" : "error";
        const database = health ? "up" : "down";

        return {
            status,
            database,
            timestamp: new Date()
        }
    });
}
