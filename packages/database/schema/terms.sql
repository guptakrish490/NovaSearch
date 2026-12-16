CREATE TABLE terms(
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    term TEXT NOT NULL UNIQUE,
    document_frequency INT NOT NULL DEFAULT 0
        CHECK(document_frequency>=0)
);