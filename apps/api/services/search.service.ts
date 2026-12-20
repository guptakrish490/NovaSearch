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

    // Retrieve only the requested page of ranked documents.
    const { results: paginatedDocuments, total } = await rankingPipeline(tokens, page, limit);

    const totalPages = Math.ceil(total / limit);

    // Generate snippets only for the returned documents.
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
