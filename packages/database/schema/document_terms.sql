CREATE TABLE document_terms (
    document_id BIGINT NOT NULL
        REFERENCES documents(id) ON DELETE CASCADE,

    term_id BIGINT NOT NULL
        REFERENCES terms(id) ON DELETE CASCADE,

    frequency INT NOT NULL
        CHECK (frequency > 0),

    PRIMARY KEY (document_id, term_id)
);