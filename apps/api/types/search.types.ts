export type SearchRequestQuery = {
    query: string;
    algorithm: "bm25" | "tfidf" | "frequency";
    page: number;
    limit: number;
};

export type SearchResponse = {
    id: number;
    title: string | null;
    url: string;
    description: string | null;
    snippet: string;
};
