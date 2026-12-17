import type { FastifyReply, FastifyRequest } from "fastify";
import { getSearchResult } from "../services/search.service.js";
import { successResponse } from "../../../shared/utils/api-response.util.js";
import type { SearchRequestQuery } from "../types/search.types.js";
import { tfidfRankingPipeline } from "../../../packages/search-engine-core/search/ranker/tf-idf/tfidf-ranking.pipeline.js";

export const searchRetrievalController = async (
    req: FastifyRequest<{ Querystring: SearchRequestQuery }>,
    res: FastifyReply,
) => {
    const { query, page, limit } = req.query;

    const results = await getSearchResult(query, page, limit, tfidfRankingPipeline);

    return res.status(200).send(successResponse(results));
};
