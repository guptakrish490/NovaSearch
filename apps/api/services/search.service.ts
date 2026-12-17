import { processQuery } from "../../../packages/search-engine-core/search/query.processor.js";
import type { SearchPipeline } from "../../../packages/search-engine-core/search/ranker/ranker.types.js";

export const getSearchResult = async <T>(
    query: string,
    page: number,
    limit: number,
    rankingPipeline: SearchPipeline<T>,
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

    const results = rankedDocuments.slice(offset, offset + limit);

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
