import type { QueryResult } from "pg";
import pool from "../../../configs/db.config.js";
import type { ExtractedContent } from "../../search-engine-core/crawler/content-extractor.js";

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
