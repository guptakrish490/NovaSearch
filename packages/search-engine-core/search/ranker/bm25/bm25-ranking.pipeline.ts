import {
    getBM25,
    retrieveDocumentsByIds,
} from "../../../../database/repositories/search.repository.js";
import type { SearchResult } from "../ranker.types.js";
import { rankDocumentsBM25 } from "./bm25-ranker.js";

export const bm25RankingPipeline = async (tokens: string[]): Promise<SearchResult[]> => {
    const documents = await getBM25(tokens);

    const rankedDocuments = rankDocumentsBM25(documents);

    const documentIds = rankedDocuments.map((document) => document.document_id);

    const documentDetails = await retrieveDocumentsByIds(documentIds);

    const detailsMap = new Map(documentDetails.map((document) => [Number(document.id), document]));

    return rankedDocuments.flatMap((ranked) => {
        const details = detailsMap.get(ranked.document_id);

        if (!details) return [];

        return [
            {
                ...details,
                score: ranked.score,
            },
        ];
    });
};
