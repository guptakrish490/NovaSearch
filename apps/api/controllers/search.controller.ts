import type { FastifyReply, FastifyRequest } from "fastify";
import { getSearchResult } from "../services/search.service.js";
import { successResponse } from "../../../shared/utils/api-response.util.js";
import type { SearchRequestQuery } from "../types/search.types.js";
import { tfidfRankingPipeline } from "../../../packages/search-engine-core/search/ranker/tf-idf/tfidf-ranking.pipeline.js";
import { bm25RankingPipeline } from "../../../packages/search-engine-core/search/ranker/bm25/bm25-ranking.pipeline.js";
import { frequencyRankingPipeline } from "../../../packages/search-engine-core/search/ranker/frequency-ranking/frequency-ranking.pipeline.js";

export const searchRetrievalController = async (
    req: FastifyRequest<{ Querystring: SearchRequestQuery }>,
    res: FastifyReply,
) => {
    const { query, page, limit, algorithm } = req.query;

    let results;
    if (algorithm === "frequency")
        results = await getSearchResult(query, page, limit, "frequency", frequencyRankingPipeline);
    else if (algorithm === "tfidf")
        results = await getSearchResult(query, page, limit, "tfidf", tfidfRankingPipeline);
    else results = await getSearchResult(query, page, limit, "bm25", bm25RankingPipeline);

    return res.status(200).send(successResponse(results));
};
