import type { FastifyInstance } from "fastify";
import type { CreateCrawlRequest } from "../types/crawl.types.js";
import { createCrawlController } from "../controllers/crawl.controller.js";

export const crawlRoutes = (app: FastifyInstance) => {
    app.post<{ Body: CreateCrawlRequest }>(
        "/",
        {
            schema: {
                body: {
                    type: "object",
                    required: ["max_pages", "max_depth", "seed_urls"],
                    additionalProperties: false,
                    properties: {
                        max_pages: { type: "integer", minimum: 1 },
                        max_depth: { type: "integer", minimum: 0 },
                        seed_urls: {
                            type: "array",
                            items: { type: "string" },
                            minItems: 1,
                        },
                    },
                },
            },
        },
        createCrawlController,
    );
};
