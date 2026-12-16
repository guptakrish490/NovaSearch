export const normalizeText = (text: string): string => {
    return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
};
