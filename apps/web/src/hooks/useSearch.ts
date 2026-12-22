import { useCallback, useRef, useState } from "react";

import { searchDocuments } from "../services/search.service";
import type { SearchData, SearchRequest } from "../types/search.types";

interface UseSearchReturn {
    data: SearchData | null;
    loading: boolean;
    error: string | null;
    search: (params: SearchRequest) => Promise<void>;
    reset: () => void;
}

export function useSearch(): UseSearchReturn {
    const [data, setData] = useState<SearchData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const requestId = useRef(0);

    const search = useCallback(async (params: SearchRequest) => {
        const currentRequestId = ++requestId.current;

        setLoading(true);
        setError(null);

        try {
            const response = await searchDocuments(params);

            if (currentRequestId === requestId.current) {
                setData(response);
            }
        } catch (err) {
            if (currentRequestId === requestId.current) {
                setData(null);
                setError(
                    err instanceof Error ? err.message : "Something went wrong while searching.",
                );
            }
        } finally {
            if (currentRequestId === requestId.current) {
                setLoading(false);
            }
        }
    }, []);

    const reset = useCallback(() => {
        requestId.current++;
        setData(null);
        setError(null);
        setLoading(false);
    }, []);

    return {
        data,
        loading,
        error,
        search,
        reset,
    };
}
