import type { QueryResult } from "pg";
import pool from "../../../configs/db.config.js";
import { AppError } from "../../../shared/errors/AppError.js";

export const createCrawlJobTransaction = async (
    max_pages: number,
    max_depth: number,
    seed_urls: string[],
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN;");

        // create crawl_job
        const result = await client.query(
            `INSERT INTO crawl_jobs
                (max_pages, max_depth)
            VALUES
            ($1, $2)
            RETURNING id;`,
            [max_pages, max_depth],
        );

        if (result.rowCount === 0) {
            await client.query("ROLLBACK");
            throw new AppError(500, "Cannot create crawl_job!");
        }

        const crawl_job_id: number = result.rows[0].id;

        // insert seed_urls
        if (crawl_job_id) {
            const insertedSeedUrls: QueryResult<{ id: number; url: string }> = await client.query(
                `INSERT INTO seed_urls
                (crawl_job_id, url)
                SELECT $1, url
                FROM UNNEST($2::TEXT[]) AS url
                RETURNING id, url;`,
                [crawl_job_id, seed_urls],
            );

            if (insertedSeedUrls.rowCount !== seed_urls.length) {
                throw new AppError(500, "Unable to insert all seed URLs!");
            }

            // commit transaction
            await client.query("COMMIT");

            return {
                crawl_job_id: crawl_job_id,
                message: "Created crawl_job successfully.",
            };
        }

        return null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};
