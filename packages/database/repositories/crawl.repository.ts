import type { QueryResult } from "pg";
import pool from "../../../configs/db.config.js";
import { AppError } from "../../../shared/errors/AppError.js";
import type { ExtractedContent } from "../../search-engine-core/crawler/content-extractor.js";

export interface PendingURL {
    url_id: number;
    url: string;
    normalized_url: string;
    depth: number;
}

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

export const getCrawlJob = async (
    crawl_job_id: number,
): Promise<{ max_pages: number; max_depth: number }> => {
    const query = `SELECT max_pages, max_depth
        FROM crawl_jobs
        WHERE id=$1`;

    const result = await pool.query(query, [crawl_job_id]);

    if (result.rows.length === 0) {
        throw new AppError(404, "Crawl job not found.");
    }

    return result.rows[0];
};

export const updateCrawlStatus = async (
    crawl_job_id: number,
    newStatus: string,
): Promise<{ id: number }> => {
    const query = `UPDATE crawl_jobs
        SET status=$2
        WHERE id=$1
        RETURNING id;`;

    const result: QueryResult<{ id: number }> = await pool.query(query, [crawl_job_id, newStatus]);

    return result.rows[0];
};

export const getSeedURLs = async (crawl_job_id: number): Promise<string[]> => {
    const query = `
        SELECT url
        FROM seed_urls
        WHERE crawl_job_id = $1
        ORDER BY id ASC;
    `;

    const result = await pool.query<{ url: string }>(query, [crawl_job_id]);

    return result.rows.map((row) => row.url);
};

export const insertUrls = async (
    crawl_job_id: number,
    urls: { url: string; normalized_url: string; depth: number }[],
) => {
    if (urls.length === 0) return 0;

    const query = `
        INSERT INTO urls (
            crawl_job_id,
            url,
            normalized_url,
            depth
        )
        SELECT $1, url, normalized_url, depth
        FROM UNNEST(
            $2::TEXT[],
            $3::TEXT[],
            $4::INT[]
        ) AS t(url, normalized_url, depth)
        ON CONFLICT (crawl_job_id, normalized_url)
        DO NOTHING;
    `;

    const result = await pool.query(query, [
        crawl_job_id,
        urls.map((u) => u.url),
        urls.map((u) => u.normalized_url),
        urls.map((u) => u.depth),
    ]);

    return result.rowCount ?? 0;
};

export const getNextPendingURL = async (crawl_job_id: number): Promise<PendingURL> => {
    const query = `
        WITH pending_url AS (
            SELECT id
            FROM urls
            WHERE crawl_job_id = $1
              AND status = 'PENDING'
            ORDER BY depth ASC, id ASC
            LIMIT 1
            FOR UPDATE SKIP LOCKED
        )
        UPDATE urls AS u
        SET status = 'PROCESSING'
        FROM pending_url AS p
        WHERE u.id = p.id
        RETURNING
            u.id AS url_id,
            u.url,
            u.normalized_url,
            u.depth;
    `;

    const result = await pool.query<PendingURL>(query, [crawl_job_id]);

    return result.rows[0];
};

export const updateUrlStatus = async (url_id: number, newStatus: string) => {
    const query = `UPDATE urls 
        SET status=$2
        WHERE id=$1
        RETURNING id;`;

    const result: QueryResult<{ id: number }> = await pool.query(query, [url_id, newStatus]);

    return result.rows[0];
};

export const storeContentDocument = async (
    url_id: number,
    extractedContent: ExtractedContent,
): Promise<{ id: number }> => {
    const { title, description, content, word_count, language } = extractedContent;

    const query = `INSERT INTO documents
        (url_id, title, description, content, word_count, language)
        VALUES
        ($1, $2, $3, $4, $5, $6)
        RETURNING id;`;

    const result: QueryResult<{ id: number }> = await pool.query(query, [
        url_id,
        title,
        description,
        content,
        word_count,
        language,
    ]);

    return result.rows[0];
};

export const storeDocumentTokens = async (documentId: number, tokens: string[]): Promise<void> => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Lock the document to prevent concurrent reindexing.
        const documentResult = await client.query(
            `SELECT id FROM documents WHERE id = $1 FOR UPDATE`,
            [documentId],
        );

        if (documentResult.rowCount === 0) {
            throw new Error(`Document ${documentId} does not exist`);
        }

        // 2. Aggregate tokens into term-frequency pairs.
        const frequencyMap = new Map<string, number>();

        for (const token of tokens) {
            frequencyMap.set(token, (frequencyMap.get(token) ?? 0) + 1);
        }

        const terms = Array.from(frequencyMap.entries());

        // 3. Remove previous document-term mappings.
        const deletedMappings = await client.query(
            `DELETE FROM document_terms
             WHERE document_id = $1
             RETURNING term_id`,
            [documentId],
        );

        // 4. Decrease document frequency for removed mappings.
        const oldTermIds = deletedMappings.rows.map((row) => row.term_id);

        if (oldTermIds.length > 0) {
            await client.query(
                `UPDATE terms
                 SET document_frequency = document_frequency - 1
                 WHERE id = ANY($1::bigint[])`,
                [oldTermIds],
            );
        }

        // No tokens? The old index has been cleared successfully.
        if (terms.length === 0) {
            await client.query("COMMIT");
            return;
        }

        // 5. Insert new terms. Existing terms are left unchanged.
        const termNames = terms.map(([term]) => term);

        await client.query(
            `INSERT INTO terms (term)
             SELECT DISTINCT term
             FROM UNNEST($1::text[]) AS input(term)
             ON CONFLICT (term) DO NOTHING`,
            [termNames],
        ); // 6. Insert document-term mappings.
        const frequencies = terms.map(([, frequency]) => frequency);

        const insertedMappings = await client.query(
            `INSERT INTO document_terms (
                document_id,
                term_id,
                frequency
             )
             SELECT
                $1,
                t.id,
                input.frequency
             FROM UNNEST(
                $2::text[],
                $3::int[]
             ) AS input(term, frequency)
             JOIN terms t ON t.term = input.term
             RETURNING term_id`,
            [documentId, termNames, frequencies],
        );

        // 7. Increase document frequency for newly indexed terms.
        const newTermIds = insertedMappings.rows.map((row) => row.term_id);

        if (newTermIds.length > 0) {
            await client.query(
                `UPDATE terms
                 SET document_frequency = document_frequency + 1
                 WHERE id = ANY($1::bigint[])`,
                [newTermIds],
            );
        }

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};
