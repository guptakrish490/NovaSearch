CREATE TABLE seed_urls(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    crawl_job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id) ON DELETE CASCADE,

    url TEXT NOT NULL,

    CONSTRAINT unique_url_on_each_crawl UNIQUE(crawl_job_id, url)
);