BEGIN;

-- 1. crawl_jobs table

CREATE TABLE crawl_jobs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING'
        CHECK (status IN (
            'PROCESSING',
            'COMPLETED',
            'FAILED'
        )),

    max_pages INT NOT NULL
        CHECK (max_pages > 0),

    max_depth INT NOT NULL
        CHECK (max_depth >= 0),

    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ
);


-- 2. seed_urls table

CREATE TABLE seed_urls (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    crawl_job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id) ON DELETE CASCADE,

    url TEXT NOT NULL,

    CONSTRAINT unique_url_on_each_crawl
        UNIQUE (crawl_job_id, url)
);


-- 3. urls table

CREATE TABLE urls (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    crawl_job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id) ON DELETE CASCADE,

    url TEXT NOT NULL,
    normalized_url TEXT NOT NULL,

    depth INT NOT NULL DEFAULT 0
        CHECK (depth >= 0),

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN (
            'PENDING',
            'PROCESSING',
            'CRAWLED',
            'FAILED'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    crawled_at TIMESTAMPTZ,

    CONSTRAINT unique_url_for_each_crawl
        UNIQUE (crawl_job_id, normalized_url)
);

COMMIT;