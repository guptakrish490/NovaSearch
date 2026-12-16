const TOKEN_REGEX = /https?:\/\/[^\s<>"']+|[\p{L}\p{N}_]+(?:[.@+_#'-][\p{L}\p{N}_]+)*(?:[+#]+)?/gu;

export const tokenize = (text: string): string[] => {
    const normalizedText = text.normalize("NFC").toLowerCase();

    return normalizedText.match(TOKEN_REGEX) ?? [];
};
