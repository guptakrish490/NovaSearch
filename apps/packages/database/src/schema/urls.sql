CREATE TABLE urls(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    url TEXT NOT NULL,
    normalized_url TEXT NOT NULL UNIQUE,
    domain TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'discovered'
        CHECK (status IN (
            'discovered',
            'queued',
            'crawling',
            'crawled',
            'failed',
            'skipped'
        )),

    depth INT NOT NULL DEFAULT 0
        CHECK (depth>=0),

    last_crawled_at TIMESTAMPTZ,
    next_crawl_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);