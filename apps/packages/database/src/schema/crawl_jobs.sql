CREATE TABLE crawl_jobs(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
        CHECK (status IN (
            'scheduled',
            'running', 
            'failed', 
            'completed'
        )),

    max_pages INT NOT NULL CHECK (max_pages>0),
    max_depth INT NOT NULL CHECK (max_depth>=0),

    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);