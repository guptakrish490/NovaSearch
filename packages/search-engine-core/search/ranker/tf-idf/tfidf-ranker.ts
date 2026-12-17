export interface TFIDFDocument {
    document_id: number;
    term: string;
    term_frequency: number;
    document_frequency: number;
    total_documents: number;
    idf: number;
}

export interface RankedDocument {
    document_id: number;
    score: number;
}

export const rankDocumentsTFIDF = (documents: TFIDFDocument[]): RankedDocument[] => {
    const scores = new Map<number, number>();

    for (const document of documents) {
        const tfidf = document.term_frequency * document.idf;

        const currentScore = scores.get(document.document_id) ?? 0;

        scores.set(document.document_id, currentScore + tfidf);
    }

    return [...scores.entries()]
        .map(([document_id, score]) => ({
            document_id,
            score,
        }))
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return a.document_id - b.document_id;
        });
};
