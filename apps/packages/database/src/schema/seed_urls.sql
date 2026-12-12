CREATE TABLE seed_urls(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    crawl_job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id) ON DELETE CASCADE,

    seed_url TEXT NOT NULL,

    UNIQUE (crawl_job_id, seed_url)
);