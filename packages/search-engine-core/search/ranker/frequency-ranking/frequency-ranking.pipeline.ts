import { searchByFrequency } from "../../../../database/repositories/search.repository.js";
import type { SearchPipeline, SearchResult } from "../ranker.types.js";

export const frequencyRankingPipeline: SearchPipeline<SearchResult> = async (
    tokens,
    page,
    limit,
) => {
    const offset = (page - 1) * limit;

    return searchByFrequency(tokens, limit, offset);
};
