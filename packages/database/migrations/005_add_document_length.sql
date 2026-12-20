ALTER TABLE documents
ADD COLUMN document_length BIGINT NOT NULL DEFAULT 0;

-- Backfill existing indexed documents.
UPDATE documents d
SET document_length = COALESCE(
    (
        SELECT SUM(dt.frequency)
        FROM document_terms dt
        WHERE dt.document_id = d.id
    ),
    0
);