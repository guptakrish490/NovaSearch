import { searchByTFIDF } from "../../../../database/repositories/search.repository.js";
import type { SearchPipeline, SearchResult } from "../ranker.types.js";

export const tfidfRankingPipeline: SearchPipeline<SearchResult> = async (tokens, page, limit) => {
    const offset = (page - 1) * limit;

    return searchByTFIDF(tokens, limit, offset);
};
