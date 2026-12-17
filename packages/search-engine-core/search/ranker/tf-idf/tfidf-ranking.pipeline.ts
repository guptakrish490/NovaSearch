import {
    getTFIDF,
    retrieveDocumentsByIds,
} from "../../../../database/repositories/search.repository.js";

import { rankDocumentsTFIDF } from "./tfidf-ranker.js";

export const tfidfRankingPipeline = async (tokens: string[]) => {
    console.log("[TF-IDF] Tokens:", tokens);

    const results = await Promise.all(tokens.map((term) => getTFIDF(term)));

    console.log("[TF-IDF] Retrieved:", results);

    const documents = results.flat();

    console.log("[TF-IDF] Flattened documents:", documents);

    const rankedDocuments = rankDocumentsTFIDF(documents);

    console.log("[TF-IDF] Ranked documents:", rankedDocuments);

    const documentIds = rankedDocuments.map((document) => document.document_id);

    console.log("[TF-IDF] Document IDs:", documentIds);

    const documentDetails = await retrieveDocumentsByIds(documentIds);

    console.log("[TF-IDF] Document details:", documentDetails);

    const detailsMap = new Map(documentDetails.map((document) => [Number(document.id), document]));

    return rankedDocuments
        .map((rankedDocument) => {
            const details = detailsMap.get(rankedDocument.document_id);

            if (!details) {
                return undefined;
            }

            return {
                ...details,
                score: rankedDocument.score,
            };
        })
        .filter((document) => document !== undefined);
};
