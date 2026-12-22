interface ExampleQueriesProps {
    onSelect: (query: string) => void;
}

const exampleQueries = [
    "recent search history",
    "appears here",
    "around 3-4 recent queries might be a nice idea",
];

function ExampleQueries({ onSelect }: ExampleQueriesProps) {
    return (
        <div className="mt-10">
            <span className="mb-3 block font-mono text-[9.5px] tracking-widest text-muted">
                TRY SEARCHING
            </span>

            <div className="flex flex-wrap gap-x-5 gap-y-3">
                {exampleQueries.map((query) => (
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
        </div>
    );
}

export default ExampleQueries;
