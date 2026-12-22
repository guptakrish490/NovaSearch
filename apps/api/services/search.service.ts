import redis from "../../../configs/redis.config.js";
import { normalizeText } from "../../../packages/search-engine-core/normalizer/text-normalizer.js";
import { processQuery } from "../../../packages/search-engine-core/search/query.processor.js";
import { bm25RankingPipeline } from "../../../packages/search-engine-core/search/ranker/bm25/bm25-ranking.pipeline.js";
import { frequencyRankingPipeline } from "../../../packages/search-engine-core/search/ranker/frequency-ranking/frequency-ranking.pipeline.js";
import type {
    SearchPipeline,
    SearchResult,
} from "../../../packages/search-engine-core/search/ranker/ranker.types.js";
import { tfidfRankingPipeline } from "../../../packages/search-engine-core/search/ranker/tf-idf/tfidf-ranking.pipeline.js";
import { searchResultResponse } from "../../../packages/search-engine-core/search/search-response.js";
import app from "../app.js";

export const getSearchResult = async (
    query: string,
    page: number,
    limit: number,
    rankingPipeline: SearchPipeline<SearchResult>,
) => {
    const tokens = processQuery(query);

    if (tokens.length === 0) {
        return {
            results: [],
            pagination: {
                page,
                limit,
                total: 0,
                totalPages: 0,
            },
        };
    }

    let algorithm: "bm25" | "tfidf" | "frequency" | "none";

    if (rankingPipeline === bm25RankingPipeline) algorithm = "bm25";
    else if (rankingPipeline === tfidfRankingPipeline) algorithm = "tfidf";
    else if (rankingPipeline === frequencyRankingPipeline) algorithm = "frequency";
    else algorithm = "none";

    const cacheKey = `search:${algorithm}:${page}:${limit}:${normalizeText(query)}`;

    // Check Redis cache.
    if (redis.isReady)
        try {
            const cachedResult = await redis.get(cacheKey);

            if (cachedResult) {
                console.log("[CACHE] HIT:", cacheKey);
                return JSON.parse(cachedResult);
            }
        } catch (error) {
            app.log.warn({ err: error }, "Redis cache read failed");
        }

    console.log("[CACHE] MISS:", cacheKey);

    // Execute search pipeline.
    const { results: paginatedDocuments, total } = await rankingPipeline(tokens, page, limit);

    const totalPages = Math.ceil(total / limit);
    const results = searchResultResponse(query, paginatedDocuments);

    const response = {
        results,
        pagination: {
            page,
            limit,
            total,
            totalPages,
        },
    };

    // Store result in Redis for 5 minutes.
    if (redis.isReady)
        try {
            await redis.set(cacheKey, JSON.stringify(response), {
                EX: 300,
            });
        } catch (error) {
            app.log.warn({ err: error }, "[CACHE] SET ERROR:");
        }

    return response;
};
