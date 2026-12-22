import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams, Navigate, useNavigate } from "react-router-dom";

import Header from "../components/layouts/Header";
import Footer from "../components/layouts/Footer";

import ResultsSearchBar from "../components/results/ResultsSearchBar";
import ResultsSummary from "../components/results/ResultsSummary";
import ResultsList from "../components/results/ResultsList";
import ResultsSidebar from "../components/results/ResultsSidebar";
import Pagination from "../components/results/Pagination";

import { useSearch } from "../hooks/useSearch";
import type { SearchAlgorithm } from "../types/search.types";

const PAGE_SIZE = 10;

function SearchResultsPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const query = searchParams.get("q") ?? "";
    const algorithmParam = searchParams.get("algorithm");

    const algorithm: SearchAlgorithm =
        algorithmParam === "tfidf" || algorithmParam === "frequency" ? algorithmParam : "bm25";

    const currentPage = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);

    const [searchInput, setSearchInput] = useState(query);

    const navigate = useNavigate();

    const { data, loading, error, search } = useSearch();

    useEffect(() => {
        if (!query.trim()) return;

        search({
            query: query.trim(),
            algorithm,
            page: currentPage,
            limit: PAGE_SIZE,
        });
    }, [query, algorithm, currentPage, search]);

    if (!query.trim()) {
        return <Navigate to="/" replace />;
    }

    const totalResults = data?.totalResults ?? 0;
    const totalPages = data?.totalPages ?? 0;
    const results = data?.results ?? [];

    const handleSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedQuery = searchInput.trim();

        if (!trimmedQuery) return;

        setSearchInput(trimmedQuery);
        setSearchParams({
            q: trimmedQuery,
            algorithm,
            page: "1",
        });
    };

    const handleAlgorithmChange = (nextAlgorithm: SearchAlgorithm) => {
        setSearchParams(
            (previous) => {
                const next = new URLSearchParams(previous);
                next.set("algorithm", nextAlgorithm);
                next.set("page", "1");
                return next;
            },
            { replace: true },
        );
    };

    const handlePageChange = (nextPage: number) => {
        setSearchParams(
            (previous) => {
                const next = new URLSearchParams(previous);
                next.set("page", String(nextPage));
                return next;
            },
            { replace: true },
        );

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <div className="flex min-h-screen flex-col bg-[#F6F4ED]">
            <Header />

            <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 lg:px-12">
                <div className="mb-5">
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="inline-flex items-center gap-2 text-sm text-stone-500 transition-colors hover:text-orange-600"
                    >
                        <span>←</span>
                        Back to home
                    </button>
                </div>
                <div className="max-w-4xl">
                    <ResultsSearchBar
                        query={searchInput}
                        algorithm={algorithm}
                        onQueryChange={setSearchInput}
                        onAlgorithmChange={handleAlgorithmChange}
                        onSubmit={handleSearch}
                    />
                </div>

                <div className="mb-8 mt-10">
                    <ResultsSummary
                        query={query}
                        totalResults={totalResults}
                        algorithm={algorithm}
                    />
                </div>

                <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-16">
                    <section className="min-w-0">
                        {loading && (
                            <p className="py-10 text-center text-sm text-stone-500">Searching...</p>
                        )}

                        {!loading && error && (
                            <p className="py-10 text-center text-sm text-red-600">{error}</p>
                        )}

                        {!loading && !error && results.length === 0 && (
                            <p className="py-10 text-center text-sm text-stone-500">
                                No results found.
                            </p>
                        )}

                        {!loading && !error && results.length > 0 && (
                            <>
                                <ResultsList results={results} />

                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={handlePageChange}
                                />
                            </>
                        )}
                    </section>

                    <div className="order-first lg:order-last">
                        <ResultsSidebar algorithm={algorithm} totalResults={totalResults} />
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default SearchResultsPage;
