import type { FormEvent } from "react";
import type { ResultsSearchBarProps, SearchAlgorithm } from "../../types/search.types";

const algorithms: { label: string; value: SearchAlgorithm }[] = [
    { label: "BM25", value: "bm25" },
    { label: "TF-IDF", value: "tfidf" },
    { label: "Frequency", value: "frequency" },
];

function ResultsSearchBar({
    query,
    algorithm,
    onQueryChange,
    onAlgorithmChange,
    onSubmit,
}: ResultsSearchBarProps) {
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        onSubmit(event);
    };

    return (
        <div className="w-full space-y-4">
            <form
                onSubmit={handleSubmit}
                className="flex w-full items-center gap-2 border border-stone-300 bg-white transition-all duration-200 focus-within:border-orange-500"
            >
                <input
                    type="text"
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    placeholder="Search the web..."
                    className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-stone-900 outline-none placeholder:text-stone-400"
                />

                <button
                    type="submit"
                    disabled={!query.trim()}
                    className="shrink-0 bg-orange-500 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-70"
                >
                    Search
                </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                    Rank by
                </span>

                {algorithms.map((item) => {
                    const active = algorithm === item.value;

                    return (
                        <button
                            key={item.value}
                            type="button"
                            onClick={() => onAlgorithmChange(item.value)}
                            className={`border px-3 py-1.5 text-xs transition-colors ${
                                active
                                    ? "border-orange-500 bg-orange-50 text-orange-600"
                                    : "border-stone-300 text-stone-600 hover:border-orange-500 hover:text-orange-600"
                            }`}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default ResultsSearchBar;
