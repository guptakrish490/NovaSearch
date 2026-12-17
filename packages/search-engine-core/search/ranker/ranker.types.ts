export type SearchPipeline<T> = (tokens: string[]) => Promise<T[]>;

export interface SearchDocument {
    id: number;
    title: string | null;
    description: string | null;
    content: string;
    url: string;
}

export interface SearchCandidate extends SearchDocument {
    matchedTerms: number;
    totalTermFrequency: number;
}

export interface SearchResult extends SearchCandidate {
    score: number;
}
