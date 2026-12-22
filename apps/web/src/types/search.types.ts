import type { FormEvent } from "react";

export type SearchAlgorithm = "bm25" | "tfidf" | "frequency";

export interface SearchFormProps {
    query: string;
    onQueryChange: (query: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export interface RankingSelectorProps {
    algorithm: SearchAlgorithm;
    onAlgorithmChange: (algorithm: SearchAlgorithm) => void;
}

export interface SearchResult {
    id: number;
    title: string;
    url: string;
    description: string;
    snippet: string;
}

export interface ResultsSearchBarProps {
    query: string;
    algorithm: SearchAlgorithm;
    onQueryChange: (query: string) => void;
    onAlgorithmChange: (algorithm: SearchAlgorithm) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export interface ResultsSummaryProps {
    query: string;
    totalResults: number;
    algorithm: SearchAlgorithm;
}

export interface SearchResultCardProps {
    result: SearchResult;
    position: number;
}

export interface ResultsListProps {
    results: SearchResult[];
}

export interface ResultsSidebarProps {
    algorithm: SearchAlgorithm;
    totalResults: number;
}

export interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

// API request parameters
export interface SearchRequest {
    query: string;
    algorithm: SearchAlgorithm;
    page: number;
    limit: number;
}

// Normalized search response used by frontend components
export interface SearchData {
    results: SearchResult[];
    totalResults: number;
    page: number;
    limit: number;
    totalPages: number;
    searchTime: number;
}
