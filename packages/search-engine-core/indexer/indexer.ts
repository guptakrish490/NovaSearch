import { storeDocumentTokens } from "../../database/repositories/index.repository.js";
import type { ExtractedContent } from "../crawler/content-extractor.js";
import { normalizeText } from "../normalizer/text-normalizer.js";
import { removeStopWords } from "../tokenizer/stop-word.js";
import { filterValidTokens } from "../tokenizer/token-filter.js";
import { tokenize } from "../tokenizer/tokenizer.js";

export const indexDocument = async (documentId: number, extractedContent: ExtractedContent) => {
    const textToIndex = [
        extractedContent.title,
        extractedContent.description,
        extractedContent.content,
    ]
        .filter(Boolean)
        .join(" ");

    // normalize and tokenize the contents
    const normalizedText = normalizeText(textToIndex);
    const tokens = tokenize(normalizedText);

    // filter the stop words
    const filteredTokens = removeStopWords(tokens);
    const validTokens = filterValidTokens(filteredTokens);

    // store normalized terms in DB and build inverted_index in a transaction
    await storeDocumentTokens(documentId, validTokens);
};
