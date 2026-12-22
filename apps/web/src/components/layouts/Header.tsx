function Header() {
    return (
        <header className="flex h-22 items-center justify-between border-b border-stone-500/15 px-10">
            <a href="/" className="flex items-center gap-3">
                <span className="font-display text-[30px] font-extrabold text-orange-500">N.</span>

                <span className="font-mono text-s font-extrabold tracking-[0.12em]">
                    NOVASEARCH
                </span>
            </a>

            <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-wider text-muted">
                <span className="size-1.75 rounded-full bg-orange text-orange-500" />
                <span className="text-orange-500 font-semibold">INDEPENDENT WEB SEARCH</span>
            </div>
        </header>
    );
}

export default Header;
