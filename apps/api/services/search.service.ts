import redis from "../../../configs/redis.config.js";
import { normalizeText } from "../../../packages/search-engine-core/normalizer/text-normalizer.js";
import { processQuery } from "../../../packages/search-engine-core/search/query.processor.js";
import type {
    SearchPipeline,
    SearchResult,
} from "../../../packages/search-engine-core/search/ranker/ranker.types.js";
import { searchResultResponse } from "../../../packages/search-engine-core/search/search-response.js";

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

    const cacheKey = `search:${page}:${limit}:${normalizeText(query)}`;

    // Check Redis cache.
    try {
        const cachedResult = await redis.get(cacheKey);

        if (cachedResult) {
            console.log("[CACHE] HIT:", cacheKey);
            return JSON.parse(cachedResult);
        }
    } catch (error) {
        console.error("[CACHE] GET ERROR:", error);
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
    try {
        await redis.set(cacheKey, JSON.stringify(response), {
            EX: 300,
        });
    } catch (error) {
        console.error("[CACHE] SET ERROR:", error);
    }

    return response;
};
