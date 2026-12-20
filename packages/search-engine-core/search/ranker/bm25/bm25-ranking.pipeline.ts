import { searchByBM25 } from "../../../../database/repositories/search.repository.js";
import type { SearchPipeline, SearchResult } from "../ranker.types.js";

export const bm25RankingPipeline: SearchPipeline<SearchResult> = async (tokens, page, limit) => {
    const offset = (page - 1) * limit;

    return searchByBM25(tokens, limit, offset);
};
