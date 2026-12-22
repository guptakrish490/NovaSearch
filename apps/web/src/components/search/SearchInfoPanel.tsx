function SearchInfoPanel() {
    return (
        <aside className="w-full max-w-[350px] self-center border-l border-ink/20 py-9 pl-8 max-lg:max-w-[650px] max-lg:py-6 max-lg:pl-6">
            <span className="font-mono text-[10px] tracking-widest text-orange">
                A DIFFERENT APPROACH
            </span>

            <h2 className="my-6 font-display text-[clamp(38px,4vw,52px)] leading-[1.08] tracking-tight">
                <b className="text-orange-500">Relevance</b>
                <br />
                over volume.
            </h2>

            <p className="max-w-[290px] text-[13px] leading-[1.9] text-muted">
                Search should help you find <b className="text-orange-500">what matters</b>, not
                bury you under an endless list of results.
            </p>

            <div className="my-9 h-px bg-black/15" />

            <div className="mt-5 flex items-center gap-4">
                <span className="font-display text-[29px] text-orange-500">03</span>
                <span className="font-mono text-[9.5px] tracking-wide font-semibold">
                    RANKING ALGORITHMS
                </span>
            </div>

            <div className="mt-5 flex items-center gap-4">
                <span className="font-display text-[29px] text-orange-500">01</span>
                <span className="font-mono text-[9.5px] tracking-wide font-semibold">
                    PURPOSE — BETTER DISCOVERY
                </span>
            </div>
        </aside>
    );
}

export default SearchInfoPanel;
