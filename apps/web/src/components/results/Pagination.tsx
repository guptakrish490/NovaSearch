import type { PaginationProps } from "../../types/search.types";

function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
    if (totalPages <= 1) return null;

    const getVisiblePages = () => {
        if (totalPages <= 5) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }

        if (currentPage <= 3) {
            return [1, 2, 3, 4, "...", totalPages];
        }

        if (currentPage >= totalPages - 2) {
            return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        }

        return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages];
    };

    const pages = getVisiblePages();

    return (
        <nav
            aria-label="Search results pagination"
            className="flex flex-wrap items-center justify-center gap-2 border-t border-stone-300 pt-6"
        >
            <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
                className="px-3 py-2 text-xs text-stone-600 transition-colors hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-30"
            >
                ← Previous
            </button>

            {pages.map((page, index) =>
                page === "..." ? (
                    <span key={`ellipsis-${index}`} className="px-1 text-sm text-stone-400">
                        ...
                    </span>
                ) : (
                    <button
                        key={page}
                        type="button"
                        aria-current={currentPage === page ? "page" : undefined}
                        onClick={() => onPageChange(Number(page))}
                        className={`min-w-9 border px-3 py-2 text-xs transition-colors ${
                            currentPage === page
                                ? "border-orange-500 bg-orange-500 text-white"
                                : "border-stone-300 text-stone-600 hover:border-orange-500 hover:text-orange-600"
                        }`}
                    >
                        {page}
                    </button>
                ),
            )}

            <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                className="px-3 py-2 text-xs text-stone-600 transition-colors hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-30"
            >
                Next →
            </button>
        </nav>
    );
}

export default Pagination;
