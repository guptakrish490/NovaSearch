import type { FastifyReply, FastifyRequest } from "fastify";
import type { CreateCrawlRequest } from "../types/crawl.types.js";
import { createCrawlJob } from "../services/crawl.service.js";
import { successResponse } from "../../../shared/utils/api-response.util.js";

export const createCrawlController = async (
    req: FastifyRequest<{ Body: CreateCrawlRequest }>,
    res: FastifyReply,
) => {
    const { max_pages, max_depth, seed_urls } = req.body;

    const crawl_job_id = await createCrawlJob(max_pages, max_depth, seed_urls);

    res.status(202).send(successResponse({ crawl_job_id }));
};
