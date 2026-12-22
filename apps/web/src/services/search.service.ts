import { API_CONFIG } from "../config/api.config";

import type { SearchRequest, SearchData, SearchResult } from "../types/search.types";

export async function searchDocuments(params: SearchRequest): Promise<SearchData> {
    const url = new URL(API_CONFIG.SEARCH_ENDPOINT);

    url.searchParams.set("query", params.query);
    url.searchParams.set("algorithm", params.algorithm);
    url.searchParams.set("page", String(params.page));
    url.searchParams.set("limit", String(params.limit));

    const response = await fetch(url.toString());

    if (!response.ok) {
        throw new Error(`Search request failed: ${response.status}`);
    }

    const payload = await response.json();

    const data = payload?.success ? payload?.data : null;

    const results: SearchResult[] = (data.results ?? []).map((result: Record<string, unknown>) => ({
        id: Number(result?.id),
        title: String(result?.title ?? ""),
        url: String(result?.url ?? ""),
        description: String(result?.description ?? ""),
        snippet: String(result?.snippet),
    }));

    return {
        results,
        totalResults: Number(data?.pagination?.total | 0),
        page: Number(data?.pagination?.page),
        limit: Number(data?.pagination?.limit),
        totalPages: Number(data?.pagination?.totalPages),
        searchTime: Number(data.searchTime ?? 0),
    };
}
