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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const storeDocumentTokens = async (documentId: number, tokens: string[]): Promise<void> => {
    const MAX_RETRIES = 3;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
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

            // Sort terms to ensure consistent insertion order.
            const terms = Array.from(frequencyMap.entries()).sort(([a], [b]) => a.localeCompare(b));

            const termNames = terms.map(([term]) => term);

            // 3. Get existing term mappings.
            const oldMappings = await client.query(
                `SELECT term_id
                 FROM document_terms
                 WHERE document_id = $1`,
                [documentId],
            );

            const oldTermIds = oldMappings.rows.map((row) => String(row.term_id));

            // 4. Insert new terms in a consistent order.
            if (termNames.length > 0) {
                await client.query(
                    `INSERT INTO terms (term)
                     SELECT term
                     FROM UNNEST($1::text[]) AS input(term)
                     ORDER BY term
                     ON CONFLICT (term) DO NOTHING`,
                    [termNames],
                );
            }

            // 5. Resolve the IDs of the new terms.
            let newMappings: { term_id: string; frequency: number }[] = [];

            if (terms.length > 0) {
                const frequencies = terms.map(([, frequency]) => frequency);

                const result = await client.query(
                    `SELECT t.id AS term_id, input.frequency
                     FROM UNNEST(
                        $1::text[],
                        $2::int[]
                     ) AS input(term, frequency)
                     JOIN terms t ON t.term = input.term`,
                    [termNames, frequencies],
                );

                newMappings = result.rows;
            }

            // 6. Calculate document-frequency changes.
            // Old mappings contribute -1.
            // New mappings contribute +1.
            const frequencyChanges = new Map<string, number>();

            for (const termId of oldTermIds) {
                frequencyChanges.set(termId, (frequencyChanges.get(termId) ?? 0) - 1);
            }

            for (const mapping of newMappings) {
                const termId = String(mapping.term_id);

                frequencyChanges.set(termId, (frequencyChanges.get(termId) ?? 0) + 1);
            }

            // Remove terms whose frequency doesn't actually change.
            const changes = Array.from(frequencyChanges.entries())
                .filter(([, change]) => change !== 0)
                .sort(([a], [b]) => {
                    const first = BigInt(a);
                    const second = BigInt(b);

                    return first < second ? -1 : first > second ? 1 : 0;
                });

            // 7. Lock ALL affected term rows in ascending ID order.
            const affectedTermIds = changes.map(([id]) => id);

            if (affectedTermIds.length > 0) {
                await client.query(
                    `SELECT id
                     FROM terms
                     WHERE id = ANY($1::bigint[])
                     ORDER BY id
                     FOR UPDATE`,
                    [affectedTermIds],
                );
            }

            // 8. Remove old document-term mappings.
            await client.query(
                `DELETE FROM document_terms
                 WHERE document_id = $1`,
                [documentId],
            );

            // 9. Insert new document-term mappings.
            if (newMappings.length > 0) {
                const frequencies = newMappings.map((mapping) => mapping.frequency);

                const newTermIds = newMappings.map((mapping) => mapping.term_id);

                await client.query(
                    `INSERT INTO document_terms (
                        document_id,
                        term_id,
                        frequency
                     )
                     SELECT
                        $1,
                        input.term_id,
                        input.frequency
                     FROM UNNEST(
                        $2::bigint[],
                        $3::int[]
                     ) AS input(term_id, frequency)`,
                    [documentId, newTermIds, frequencies],
                );
            }

            // 10. Update document frequencies.
            if (changes.length > 0) {
                const termIds = changes.map(([id]) => id);
                const deltas = changes.map(([, change]) => change);

                await client.query(
                    `UPDATE terms AS t
                     SET document_frequency =
                        t.document_frequency + input.delta
                     FROM UNNEST(
                        $1::bigint[],
                        $2::int[]
                     ) AS input(term_id, delta)
                     WHERE t.id = input.term_id`,
                    [termIds, deltas],
                );
            }

            // 11. Update the document's indexed token count.
            const documentLength = terms.reduce((total, [, frequency]) => total + frequency, 0);

            await client.query(
                `UPDATE documents
                    SET document_length = $2
                    WHERE id = $1`,
                [documentId, documentLength],
            );

            await client.query("COMMIT");

            return;
        } catch (error) {
            await client.query("ROLLBACK");

            const pgError = error as { code?: string };

            // Retry PostgreSQL deadlocks.
            if (pgError.code === "40P01" && attempt < MAX_RETRIES) {
                console.warn(
                    `[INDEX RETRY] Document ${documentId}, attempt ${attempt}/${MAX_RETRIES}`,
                );

                await sleep(100 * attempt);

                continue;
            }

            throw error;
        } finally {
            client.release();
        }
    }
};

export type DocumentInsertInput = {
    url_id: number;
    extractedContent: ExtractedContent;
};

export type InsertedDocument = {
    id: number;
    url_id: number;
};

export const storeContentDocuments = async (
    documents: DocumentInsertInput[],
): Promise<InsertedDocument[]> => {
    if (documents.length === 0) return [];

    const urlIds = documents.map((doc) => doc.url_id);

    const titles = documents.map((doc) => doc.extractedContent.title);
    const descriptions = documents.map((doc) => doc.extractedContent.description);
    const contents = documents.map((doc) => doc.extractedContent.content);
    const wordCounts = documents.map((doc) => doc.extractedContent.word_count);
    const languages = documents.map((doc) => doc.extractedContent.language);

    const query = `
        INSERT INTO documents (
            url_id,
            title,
            description,
            content,
            word_count,
            language
        )
        SELECT
            input.url_id,
            input.title,
            input.description,
            input.content,
            input.word_count,
            input.language
        FROM UNNEST(
            $1::bigint[],
            $2::text[],
            $3::text[],
            $4::text[],
            $5::int[],
            $6::varchar[]
        ) AS input(
            url_id,
            title,
            description,
            content,
            word_count,
            language
        )
        RETURNING id, url_id;
    `;

    const result: QueryResult<InsertedDocument> = await pool.query(query, [
        urlIds,
        titles,
        descriptions,
        contents,
        wordCounts,
        languages,
    ]);

    return result.rows;
};
