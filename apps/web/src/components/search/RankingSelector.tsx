import type { RankingSelectorProps, SearchAlgorithm } from "../../types/search.types";

const algorithms: {
    value: SearchAlgorithm;
    label: string;
    description: string;
}[] = [
    {
        value: "bm25",
        label: "BM25",
        description: "Best match",
    },
    {
        value: "tfidf",
        label: "TF-IDF",
        description: "Term relevance",
    },
    {
        value: "frequency",
        label: "Frequency",
        description: "Term frequency",
    },
];

function RankingSelector({ algorithm, onAlgorithmChange }: RankingSelectorProps) {
    return (
        <div className="mt-8">
            <span className="mb-3 block font-mono text-[9px] tracking-widest text-muted">
                RANKING ALGORITHM
            </span>

            <div className="flex flex-wrap gap-3 p-3 rounded-xl bg-[#eeebe3]">
                {algorithms.map((item) => {
                    const isActive = algorithm === item.value;

                    return (
                        <button
                            key={item.value}
                            type="button"
                            onClick={() => onAlgorithmChange(item.value)}
                            className={`flex min-w-[115px] flex-col gap-1.5 border px-3.5 py-3 text-left transition-colors ${
                                isActive
                                    ? "border-orange-500 bg-orange-500/5"
                                    : "border-black/20 hover:border-orange-500"
                            }`}
                        >
                            <span
                                className={`font-mono text-[11px] font-medium ${
                                    isActive ? "text-orange-500" : "text-ink"
                                }`}
                            >
                                {item.label}
                            </span>

                            <span className="text-[10px] text-muted">{item.description}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default RankingSelector;
