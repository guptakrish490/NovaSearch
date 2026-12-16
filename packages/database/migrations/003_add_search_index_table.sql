BEGIN;

-- 1. Terms dictionary
CREATE TABLE terms (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    term TEXT NOT NULL UNIQUE,
    document_frequency INT NOT NULL DEFAULT 0
        CHECK (document_frequency >= 0)
);

-- 2. Document-term mapping
CREATE TABLE document_terms (
    document_id BIGINT NOT NULL
        REFERENCES documents(id) ON DELETE CASCADE,

    term_id BIGINT NOT NULL
        REFERENCES terms(id) ON DELETE CASCADE,

    frequency INT NOT NULL
        CHECK (frequency > 0),

    PRIMARY KEY (document_id, term_id)
);

-- 3. Index for reverse lookup:
-- Find all documents containing a particular term.
CREATE INDEX idx_document_terms_term_id
    ON document_terms(term_id);

COMMIT;