CREATE TABLE crawl_attempts(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    url_id BIGINT NOT NULL
        REFERENCES urls(id) ON DELETE CASCADE,

    job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id) ON DELETE CASCADE,

    status_code SMALLINT
        CHECK (status_code IS NULL OR status_code BETWEEN 100 AND 599),

    status VARCHAR(20) NOT NULL
        CHECK (status IN (
            'success',
            'failed',
            'timeout',
            'skipped'
        )),
        
    error_message TEXT,

    duration_ms INT 
        CHECK (duration_ms IS NULL OR duration_ms >= 0),

    attempted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);