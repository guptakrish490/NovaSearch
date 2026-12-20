BEGIN;

-- Remove the existing status constraint
ALTER TABLE crawl_jobs
DROP CONSTRAINT crawl_jobs_status_check;

-- Add PENDING as an allowed status
ALTER TABLE crawl_jobs
ADD CONSTRAINT crawl_jobs_status_check
CHECK (status IN (
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'FAILED'
));

-- Change the default status for newly created jobs
ALTER TABLE crawl_jobs
ALTER COLUMN status SET DEFAULT 'PENDING';

COMMIT;