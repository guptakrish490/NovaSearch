import type { ResultsListProps } from "../../types/search.types";
import SearchResultCard from "./SearchResultCard";

function ResultsList({ results }: ResultsListProps) {
    if (results.length === 0) {
        return (
            <div className="py-20 text-center">
                <h2 className="font-display text-2xl text-stone-900">No results found.</h2>

                <p className="mt-3 text-sm text-stone-500">
                    Try changing your search query or using different keywords.
                </p>
            </div>
        );
    }

    return (
        <div>
            {results.map((result, index) => (
                <SearchResultCard key={result.id} result={result} position={index + 1} />
            ))}
        </div>
    );
}

export default ResultsList;
