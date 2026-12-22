import type { ResultsSummaryProps } from "../../types/search.types";

function ResultsSummary({ query, totalResults, algorithm }: ResultsSummaryProps) {
    return (
        <div className="flex flex-col gap-2 border-b border-stone-300 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-stone-500">
                    Search results for
                </p>

                <h1 className="break-words font-display text-2xl text-stone-900 sm:text-3xl">
                    "{query}"
                </h1>

                <p className="mt-3 text-xs text-stone-500">
                    Showing results from the NovaSearch index.
                </p>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-wider text-stone-500">
                <span>
                    <span className="text-orange-600">{totalResults.toLocaleString()}</span>{" "}
                    <b>results</b>
                </span>

                <span>
                    <span className="text-stone-900">{algorithm.toUpperCase()}</span> <b>ranking</b>
                </span>
            </div>
        </div>
    );
}

export default ResultsSummary;
