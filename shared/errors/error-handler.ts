import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "./AppError.js";
import { errorResponse } from "../../shared/utils/api-response.util.js";

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
    request.log.error(error);

    if (error instanceof AppError) {
        return reply.status(error.statusCode).send(errorResponse(error.message, error.code));
    }

    return reply.status(500).send(errorResponse("Internal Server Error", "INTERNAL_ERROR"));
}
