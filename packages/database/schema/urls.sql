CREATE TABLE urls(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    crawl_job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id),

    url TEXT NOT NULL,
    normalized_url TEXT NOT NULL,

    depth INT NOT NULL DEFAULT 0
        CHECK(depth>=0),

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK(status IN (
            'PENDING',
            'PROCESSING',
            'CRAWLED',
            'FAILED'
        )),

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    crawled_at TIMESTAMPTZ,

    CONSTRAINT unique_url_for_each_crawl UNIQUE(crawl_job_id, normalized_url)
);