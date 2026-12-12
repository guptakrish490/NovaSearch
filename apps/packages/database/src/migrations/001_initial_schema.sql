
BEGIN;

-- ==========================================
-- 1. CRAWL JOBS
-- ==========================================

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


-- ==========================================
-- 2. SEED URLS
-- ==========================================

CREATE TABLE seed_urls(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    crawl_job_id BIGINT NOT NULL
        REFERENCES crawl_jobs(id) ON DELETE CASCADE,

    seed_url TEXT NOT NULL,

    UNIQUE (crawl_job_id, seed_url)
);


-- ==========================================
-- 3. URLS
-- ==========================================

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


-- ==========================================
-- 4. CRAWL ATTEMPTS
-- ==========================================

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


-- ==========================================
-- 5. DOCUMENTS
-- ==========================================

CREATE TABLE documents(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    
    url_id BIGINT NOT NULL UNIQUE
        REFERENCES urls(id) ON DELETE CASCADE,

    title TEXT,
    description TEXT,
    content TEXT NOT NULL,
    
    canonical_url TEXT,
    content_hash CHAR(64),

    word_count INT NOT NULL DEFAULT 0
        CHECK (word_count >= 0),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'indexed',
            'removed'
        )),

    crawled_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 6. TERMS
-- ==========================================

CREATE TABLE terms(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    term TEXT NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 7. POSTINGS
-- ==========================================

CREATE TABLE postings(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    term_id BIGINT NOT NULL 
        REFERENCES terms(id) ON DELETE CASCADE,

    document_id BIGINT NOT NULL
        REFERENCES documents(id) ON DELETE CASCADE,

    term_frequency INT NOT NULL
        CHECK (term_frequency>0),

    title_frequency INT NOT NULL DEFAULT 0
        CHECK (title_frequency >= 0),

    heading_frequency INT NOT NULL DEFAULT 0
        CHECK (heading_frequency >= 0),

    body_frequency INT NOT NULL DEFAULT 0
        CHECK (body_frequency >= 0),

    positions INT[] NOT NULL DEFAULT '{}',

    UNIQUE (term_id, document_id)
);


-- ==========================================
-- 8. INDEXES
-- ==========================================

CREATE INDEX idx_seed_urls_crawl_job_id
ON seed_urls(crawl_job_id);

CREATE INDEX idx_urls_status
ON urls(status);

CREATE INDEX idx_urls_domain
ON urls(domain);

CREATE INDEX idx_crawl_attempts_url_id
ON crawl_attempts(url_id);

CREATE INDEX idx_crawl_attempts_job_id
ON crawl_attempts(job_id);

CREATE INDEX idx_documents_status
ON documents(status);

CREATE INDEX idx_postings_document_id
ON postings(document_id);

COMMIT;
