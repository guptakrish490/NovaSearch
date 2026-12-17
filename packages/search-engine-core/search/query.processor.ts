import { normalizeText } from "../normalizer/text-normalizer.js";
import { removeStopWords } from "../tokenizer/stop-word.js";
import { tokenize } from "../tokenizer/tokenizer.js";

export const processQuery = (query: string): string[] => {
    const normalizedQuery = normalizeText(query);

    const tokens = tokenize(normalizedQuery);

    const filteredTokens = removeStopWords(tokens);

    // Avoid processing the same search term multiple times.
    return [...new Set(filteredTokens)];
};
