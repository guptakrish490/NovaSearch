import { processQuery } from "../../../packages/search-engine-core/search/query.processor.js";
import { rankDocuments } from "../../../packages/search-engine-core/search/ranker.js";
import { retrieve } from "../../../packages/search-engine-core/search/retriever.js";

export const getSearchResult = async (query: string, page: number, limit: number) => {
    // Convert the user's query into searchable tokens.
    const tokens = processQuery(query);

    // No searchable tokens means no results.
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

    // Retrieve documents containing the query terms.
    const matchedDocuments = await retrieve(tokens);

    // Rank documents according to relevance.
    const rankedDocuments = rankDocuments(matchedDocuments);

    // Calculate pagination metadata.
    const total = rankedDocuments.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;

    // Return only the requested page.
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
