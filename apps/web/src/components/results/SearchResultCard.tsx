import type { SearchResultCardProps } from "../../types/search.types";

function SearchResultCard({ result, position }: SearchResultCardProps) {
    return (
        <article className="group border-b border-stone-200 py-6 first:pt-0 last:border-b-0">
            <div className="mb-2 flex items-center gap-2">
                <span className="font-mono text-[10px] text-stone-400">
                    {String(position).padStart(2, "0")}
                </span>

                <span className="truncate font-mono text-xs text-stone-500">{result.url}</span>
            </div>

            <a
                href={result.url.startsWith("http") ? result.url : `https://${result.url}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-display text-xl leading-snug text-stone-900 transition-colors group-hover:text-orange-600 sm:text-2xl"
            >
                {result.title}
            </a>

            <p className="mt-2 max-w-3xl text-sm leading-7 text-stone-600">{result.description}</p>

            {result.snippet && (
                <div className="mt-4 max-w-3xl border-l-2 border-orange-500 bg-orange-50/70 px-4 py-3">
                    <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-orange-600">
                        Relevant excerpt
                    </div>

                    <p className="text-sm leading-7 text-stone-700">{result.snippet}</p>
                </div>
            )}
        </article>
    );
}

export default SearchResultCard;
