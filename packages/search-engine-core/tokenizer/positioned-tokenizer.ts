import { normalizeText } from "../normalizer/text-normalizer.js";
import { tokenize } from "./tokenizer.js";

interface TokenPosition {
    token: string;
    start: number;
    end: number;
}

export const tokenizeWithPositions = (content: string): TokenPosition[] => {
    const tokens: TokenPosition[] = [];

    const regex = /\S+/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null) {
        const rawToken = match[0];

        const normalizedTokens = tokenize(normalizeText(rawToken));

        for (const token of normalizedTokens) {
            tokens.push({
                token,
                start: match.index,
                end: match.index + rawToken.length,
            });
        }
    }

    return tokens;
};
