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