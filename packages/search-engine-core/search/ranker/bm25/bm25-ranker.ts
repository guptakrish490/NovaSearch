export interface BM25Document {
    document_id: number;
    term: string;
    term_frequency: number;
    document_frequency: number;
    total_documents: number;
    document_length: number;
    average_document_length: number;
}

export interface RankedDocument {
    document_id: number;
    score: number;
}

const K1 = 1.5;
const B = 0.75;

export const rankDocumentsBM25 = (documents: BM25Document[]): RankedDocument[] => {
    const scores = new Map<number, number>();

    for (const document of documents) {
        const {
            document_id,
            term_frequency,
            document_frequency,
            total_documents,
            document_length,
            average_document_length,
        } = document;

        const idf = Math.log(
            1 + (total_documents - document_frequency + 0.5) / (document_frequency + 0.5),
        );

        const lengthNormalization = K1 * (1 - B + B * (document_length / average_document_length));

        const termFrequencyScore =
            (term_frequency * (K1 + 1)) / (term_frequency + lengthNormalization);

        const score = idf * termFrequencyScore;

        const currentScore = scores.get(document_id) ?? 0;

        scores.set(document_id, currentScore + score);
    }

    return [...scores.entries()]
        .map(([document_id, score]) => ({ document_id, score }))
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return a.document_id - b.document_id;
        });
};
