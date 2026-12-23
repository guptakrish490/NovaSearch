interface ExampleQueriesProps {
    queries: string[];
    onSelect: (query: string) => void;
}

function ExampleQueries({ queries, onSelect }: ExampleQueriesProps) {
    return (
        <div className="mt-10">
            <span className="mb-3 block font-mono text-[9.5px] tracking-widest text-muted">
                RECENT SEARCHES
            </span>

            {queries.length > 0 ? (
                <div className="flex flex-wrap gap-x-5 gap-y-3">
                    {queries.map((query) => (
                        <button
                            key={query}
                            type="button"
                            onClick={() => onSelect(query)}
                            className="flex items-center gap-2 text-[11px] text-muted transition-colors hover:text-orange-400"
                        >
                            {query}

                            <span className="text-[13px]" aria-hidden="true">
                                ↗
                            </span>
                        </button>
                    ))}
                </div>
            ) : (
                <p className="text-[11px] text-muted">Your recent searches will appear here.</p>
            )}
        </div>
    );
}

export default ExampleQueries;
