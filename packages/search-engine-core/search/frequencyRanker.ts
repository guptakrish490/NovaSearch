export interface RankableDocument {
    id: number;
    matchedTerms: number;
    totalTermFrequency: number;
}

export const frequencyRank = <T extends RankableDocument>(documents: T[]): T[] => {
    return [...documents].sort((a, b) => {
        if (b.matchedTerms !== a.matchedTerms) {
            return b.matchedTerms - a.matchedTerms;
        }

        if (b.totalTermFrequency !== a.totalTermFrequency) {
            return b.totalTermFrequency - a.totalTermFrequency;
        }

        return a.id - b.id;
    });
};
