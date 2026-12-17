import { retrieveMatchingDocuments } from "../../database/repositories/search.repository.js";

export const retrieve = async (tokens: string[]) => {
    if (tokens.length === 0) {
        return [];
    }

    return retrieveMatchingDocuments(tokens);
};
