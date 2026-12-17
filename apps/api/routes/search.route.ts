import type { FastifyInstance } from "fastify";
import { searchRetrievalController } from "../controllers/search.controller.js";

export const searchRoutes = (app: FastifyInstance) => {
    app.get(
        "/",
        {
            schema: {
                querystring: {
                    type: "object",
                    required: ["query"],
                    properties: {
                        query: {
                            type: "string",
                            minLength: 1,
                            maxLength: 500,
                            description: "Search query",
                        },
                        page: {
                            type: "integer",
                            minimum: 1,
                            default: 1,
                        },
                        limit: {
                            type: "integer",
                            minimum: 1,
                            maximum: 50,
                            default: 10,
                        },
                    },
                    additionalProperties: false,
                },
            },
        },
        searchRetrievalController,
    );
};
