import { frequencyRank } from "./frequencyRanker.js";
import type { SearchResult } from "../ranker.types.js";
import { retrieve } from "../../retriever.js";

export const frequencyRankingPipeline = async (tokens: string[]): Promise<SearchResult[]> => {
    const documents = await retrieve(tokens);

    const rankedDocuments = frequencyRank(documents);

    return rankedDocuments.map((document) => ({
        ...document,
        score: document.totalTermFrequency,
    }));
};
