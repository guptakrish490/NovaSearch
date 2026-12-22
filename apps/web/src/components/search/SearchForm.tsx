import type { SearchFormProps } from "../../types/search.types";

function SearchForm({ query, onQueryChange, onSubmit }: SearchFormProps) {
    return (
        <form onSubmit={onSubmit} className="w-full">
            <div className="flex min-h-16 items-stretch border max-sm:flex-col max-sm:gap-2.5">
                <input
                    type="text"
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    placeholder="What are you looking for?"
                    aria-label="Search query"
                    name="query"
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent px-5 text-sm outline-none placeholder:text-[#929087] max-sm:min-h-14.5 max-sm:border"
                />

                <button
                    type="submit"
                    className="flex min-w-[130px] items-center justify-center gap-4 bg-orange px-5 font-mono text-[11px] tracking-wider text-white transition-colors bg-[#bd321f] hover:bg-[#cf695b] max-sm:min-h-[52px]"
                >
                    SEARCH
                    <span className="text-lg" aria-hidden="true">
                        ↗
                    </span>
                </button>
            </div>
        </form>
    );
}

export default SearchForm;
