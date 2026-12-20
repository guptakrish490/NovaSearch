export interface SearchPipelineResult<T> {
    results: T[];
    total: number;
}

export type SearchPipeline<T> = (
    tokens: string[],
    page: number,
    limit: number,
) => Promise<SearchPipelineResult<T>>;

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

export interface SearchResult extends SearchDocument {
    score: number;
}
