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

    // Retrieve and rank documents using the selected pipeline.
    const rankedDocuments = await rankingPipeline(tokens);

    const total = rankedDocuments.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;

    // Apply pagination after ranking.
    const paginatedDocuments = rankedDocuments.slice(offset, offset + limit);

    // Transform documents into lightweight API responses.
    const results = searchResultResponse(query, paginatedDocuments);

    return {
        results,
        pagination: {
            page,
            limit,
            total,
            totalPages,
        },
    };
};
