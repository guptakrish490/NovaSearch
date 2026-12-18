import { normalizeText } from "../normalizer/text-normalizer.js";
import { removeStopWords } from "../tokenizer/stop-word.js";
import { tokenize } from "../tokenizer/tokenizer.js";
import { filterValidTokens } from "../tokenizer/token-filter.js";

export const processQuery = (query: string): string[] => {
    const normalizedQuery = normalizeText(query);

    const tokens = tokenize(normalizedQuery);

    const filteredTokens = removeStopWords(tokens);

    const validTokens = filterValidTokens(filteredTokens);

    return [...new Set(validTokens)];
};
