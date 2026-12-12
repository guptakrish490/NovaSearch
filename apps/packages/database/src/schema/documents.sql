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