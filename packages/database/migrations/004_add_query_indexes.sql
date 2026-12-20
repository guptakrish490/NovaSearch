BEGIN;

CREATE INDEX idx_urls_pending_job_depth
ON urls (crawl_job_id, depth, id)
WHERE status = 'PENDING';

COMMIT;