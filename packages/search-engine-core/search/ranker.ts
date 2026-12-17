export interface RankableDocument {
    id: string;
    matchedTerms: number;
    totalTermFrequency: number;
}

export const rankDocuments = <T extends RankableDocument>(documents: T[]): T[] => {
    return [...documents].sort((a, b) => {
        // Prefer documents matching more distinct query terms.
        if (b.matchedTerms !== a.matchedTerms) {
            return b.matchedTerms - a.matchedTerms;
        }

        // If matched terms are equal, prefer higher term frequency.
        if (b.totalTermFrequency !== a.totalTermFrequency) {
            return b.totalTermFrequency - a.totalTermFrequency;
        }

        // Use ID as a deterministic tie-breaker.
        return a.id.localeCompare(b.id);
    });
};
