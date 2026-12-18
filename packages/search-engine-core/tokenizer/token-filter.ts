const MAX_TOKEN_LENGTH = 100;

export const filterValidTokens = (tokens: string[]): string[] => {
    return tokens.filter((token) => token.length > 0 && token.length <= MAX_TOKEN_LENGTH);
};
