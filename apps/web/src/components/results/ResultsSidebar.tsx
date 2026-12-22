import type { ResultsSidebarProps } from "../../types/search.types";

function ResultsSidebar({ algorithm, totalResults }: ResultsSidebarProps) {
    return (
        <aside className="space-y-6">
            <div className="border border-stone-300 p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone-500">
                    Search information
                </p>

                <div className="mt-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-stone-500">Algorithm</span>
                        <span className="font-mono text-xs font-medium text-stone-900">
                            {algorithm.toUpperCase()}
                        </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-stone-500">Indexed documents</span>
                        <span className="font-mono text-xs font-medium text-stone-900">
                            {totalResults.toLocaleString()}
                        </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-stone-500">Search engine</span>
                        <span className="font-mono text-xs font-medium text-orange-600">
                            NovaSearch
                        </span>
                    </div>
                </div>
            </div>

            <div className="border-l-2 border-orange-500 py-1 pl-4">
                <p className="font-display text-lg text-stone-900">Find what matters.</p>

                <p className="mt-2 text-xs leading-6 text-stone-500">
                    NovaSearch ranks documents using information retrieval algorithms to help you
                    find relevant content.
                </p>
            </div>
        </aside>
    );
}

export default ResultsSidebar;
