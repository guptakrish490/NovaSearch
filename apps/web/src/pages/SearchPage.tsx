import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../components/layouts/Header";
import Footer from "../components/layouts/Footer";

import SearchForm from "../components/search/SearchForm";
import RankingSelector from "../components/search/RankingSelector";
import ExampleQueries from "../components/search/ExampleQueries";
import SearchInfoPanel from "../components/search/SearchInfoPanel";

import type { SearchAlgorithm } from "../types/search.types";

const SEARCH_HISTORY_KEY = "novasearch:search-history";
const MAX_SEARCH_HISTORY = 4;

function getSearchHistory(): string[] {
    try {
        const storedHistory = localStorage.getItem(SEARCH_HISTORY_KEY);

        if (!storedHistory) return [];

        const parsedHistory: unknown = JSON.parse(storedHistory);

        if (!Array.isArray(parsedHistory)) return [];

        return parsedHistory
            .filter((query): query is string => typeof query === "string")
            .slice(0, MAX_SEARCH_HISTORY);
    } catch {
        return [];
    }
}

function SearchPage() {
    const [query, setQuery] = useState("");
    const [algorithm, setAlgorithm] = useState<SearchAlgorithm>("bm25");
    const [searchHistory, setSearchHistory] = useState<string[]>(getSearchHistory);

    const navigate = useNavigate();

    const handleSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedQuery = query.trim();

        if (!trimmedQuery) return;

        const updatedHistory = [
            trimmedQuery,
            ...searchHistory.filter((item) => item.toLowerCase() !== trimmedQuery.toLowerCase()),
        ].slice(0, MAX_SEARCH_HISTORY);

        setSearchHistory(updatedHistory);

        try {
            localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updatedHistory));
        } catch {
            // Search navigation should still work if local storage is unavailable.
        }

        const params = new URLSearchParams({
            q: trimmedQuery,
            algorithm,
        });

        navigate(`/search?${params.toString()}`);
    };

    return (
        <div className="flex min-h-screen flex-col max-md:px-[5%]">
            <Header />

            <main className="grid flex-1 px-[7.5%] grid-cols-[minmax(0,1.5fr)_minmax(250px,0.8fr)] items-center gap-[10%] py-8 max-lg:grid-cols-1 max-lg:gap-[65px] max-lg:py-[75px] max-sm:py-[60px]">
                <section className="w-full max-w-162.5">
                    <div>
                        <span className="font-mono text-[10px] tracking-widest text-orange-500 font-medium">
                            DISCOVER SOMETHING NEW
                        </span>

                        <h1 className="my-3 font-display text-[clamp(64px,7vw,94px)] leading-[0.98] tracking-[-0.065em]">
                            Find what
                            <br />
                            <span className="text-orange-500">matters.</span>
                        </h1>

                        <p className="mb-10 max-w-110 text-[15px] leading-[1.8] text-muted">
                            A search experience built around relevance. Explore the web and get
                            closer to the information you're looking for.
                        </p>
                    </div>

                    <SearchForm query={query} onQueryChange={setQuery} onSubmit={handleSearch} />

                    <RankingSelector algorithm={algorithm} onAlgorithmChange={setAlgorithm} />

                    <ExampleQueries queries={searchHistory} onSelect={setQuery} />
                </section>

                <SearchInfoPanel />
            </main>

            <Footer />
        </div>
    );
}

export default SearchPage;
