import type { FastifyInstance } from 'fastify';

export async function healthRoutes(app: FastifyInstance) {
    app.get('/', async () => {
        return {
            status: 'ok',
            database: 'up',
            message: 'NovaSearch API is running',
            timestamp: new Date().toISOString(),
        };
    });
}
