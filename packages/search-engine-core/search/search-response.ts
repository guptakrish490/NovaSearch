import type { SearchResponse } from "../../../apps/api/types/search.types.js";
import { normalizeText } from "../normalizer/text-normalizer.js";
import { tokenizeWithPositions } from "../tokenizer/positioned-tokenizer.js";
import { tokenize } from "../tokenizer/tokenizer.js";
import type { SearchResult } from "./ranker/ranker.types.js";

// truncates description to a max allowed length
const truncateText = (text: string | null, maxLength: number): string => {
    if (!text) return "";

    if (text.length <= maxLength) return text;

    return `${text.slice(0, maxLength).trimEnd()}...`;
};

const expandToSentenceBoundaries = (
    content: string,
    start: number,
    end: number,
): { start: number; end: number } => {
    let expandedStart = start;

    while (expandedStart > 0 && !/[.!?]/.test(content[expandedStart - 1])) {
        expandedStart--;
    }

    while (expandedStart < start && /\s/.test(content[expandedStart])) {
        expandedStart++;
    }

    let expandedEnd = end;

    while (expandedEnd < content.length && !/[.!?]/.test(content[expandedEnd])) {
        expandedEnd++;
    }

    if (expandedEnd < content.length) {
        expandedEnd++;
    }

    return {
        start: expandedStart,
        end: expandedEnd,
    };
};

// generate meaningful snippets from the document contents
const generateSnippet = (content: string, query: string, maxLength: number): string => {
    if (!Number.isInteger(maxLength) || maxLength <= 0) {
        throw new Error("maxLength must be a positive integer");
    }

    if (!content.trim()) return "";

    const contentTokens = tokenizeWithPositions(content);

    if (contentTokens.length <= maxLength) {
        return content;
    }

    const queryTokens = new Set(tokenize(normalizeText(query)));

    if (queryTokens.size === 0) {
        const end = contentTokens[maxLength - 1].end;
        return content.slice(0, end) + "...";
    }

    let st = 0;
    let end = 0;

    let totalFrequency = 0;
    let matchedDistinctTerms = 0;

    const windowFrequency = new Map<string, number>();

    let bestFrequency: number;
    let bestDistinctTerms: number;

    let bestStart = 0;
    let bestEnd = maxLength;

    const addToken = (token: string): void => {
        if (!queryTokens.has(token)) return;

        const frequency = windowFrequency.get(token) ?? 0;

        windowFrequency.set(token, frequency + 1);
        totalFrequency++;

        if (frequency === 0) {
            matchedDistinctTerms++;
        }
    };

    const removeToken = (token: string): void => {
        if (!queryTokens.has(token)) return;

        const frequency = windowFrequency.get(token) ?? 0;

        windowFrequency.set(token, frequency - 1);
        totalFrequency--;

        if (frequency === 1) {
            matchedDistinctTerms--;
        }
    };

    // Initialize first window.
    while (end < maxLength) {
        addToken(contentTokens[end].token);
        end++;
    }

    bestFrequency = totalFrequency;
    bestDistinctTerms = matchedDistinctTerms;

    // Slide the window.
    while (end < contentTokens.length) {
        removeToken(contentTokens[st].token);
        st++;

        addToken(contentTokens[end].token);
        end++;

        if (
            matchedDistinctTerms > bestDistinctTerms ||
            (matchedDistinctTerms === bestDistinctTerms && totalFrequency > bestFrequency)
        ) {
            bestDistinctTerms = matchedDistinctTerms;
            bestFrequency = totalFrequency;

            bestStart = st;
            bestEnd = end;
        }
    }

    // Extract from original content using character positions.
    const start = contentTokens[bestStart].start;
    const finish = contentTokens[bestEnd - 1].end;

    // Original sliding-window snippet.
    const originalSnippet = content.slice(start, finish);

    // Expand to nearby sentence boundaries.
    const expanded = expandToSentenceBoundaries(content, start, finish);

    const expandedSnippet = content.slice(expanded.start, expanded.end).trim();

    // Maximum allowed snippet length.
    const MAX_SNIPPET_LENGTH = 250;

    // Prefer expanded snippet if it fits.
    if (expandedSnippet.length <= MAX_SNIPPET_LENGTH) {
        return `${expanded.start > 0 ? "..." : ""}${expandedSnippet}${expanded.end < content.length ? "..." : ""}`;
    }

    // Otherwise, fall back to the original window.
    return `${start > 0 ? "..." : ""}${originalSnippet.trim()}${finish < content.length ? "..." : ""}`;
};

export const searchResultResponse = (
    query: string,
    rankedDocuments: SearchResult[],
): SearchResponse[] => {
    return rankedDocuments.map((document) => ({
        id: document.id,
        title: document.title,
        url: document.url,
        description: truncateText(document.description, 200),
        snippet: generateSnippet(document.content, query, 30),
    }));
};
