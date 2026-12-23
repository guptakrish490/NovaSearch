export type SearchRequestQuery = {
    query: string;
    page: number;
    limit: number;
    algorithm: "bm25" | "tfidf" | "frequency";
};

export type SearchResponse = {
    id: number;
    title: string | null;
    url: string;
    description: string | null;
    snippet: string;
};
