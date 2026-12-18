import pool from "../../../configs/db.config.js";
import type {
    SearchCandidate,
    SearchDocument,
} from "../../search-engine-core/search/ranker/ranker.types.js";

export interface TFIDFResult {
    document_id: number;
    term: string;
    term_frequency: number;
    document_frequency: number;
    total_documents: number;
    idf: number;
}

export interface BM25DocumentResult {
    document_id: number;
    term: string;
    term_frequency: number;
    document_frequency: number;
    total_documents: number;
    document_length: number;
    average_document_length: number;
}

export const retrieveMatchingDocuments = async (tokens: string[]): Promise<SearchCandidate[]> => {
    const query = `
        SELECT
            d.id,
            d.title,
            d.description,
            d.content,
            u.url,
            COUNT(DISTINCT t.id)::int AS "matchedTerms",
            SUM(dt.frequency)::int AS "totalTermFrequency"
        FROM terms t
        INNER JOIN document_terms dt
            ON dt.term_id = t.id
        INNER JOIN documents d
            ON d.id = dt.document_id
        INNER JOIN urls u
            ON u.id = d.url_id
        WHERE t.term = ANY($1::text[])
        GROUP BY d.id, u.url;
    `;

    const result = await pool.query<SearchCandidate>(query, [tokens]);

    return result.rows;
};

export const retrieveDocumentsByIds = async (documentIds: number[]): Promise<SearchDocument[]> => {
    if (documentIds.length === 0) {
        return [];
    }

    const query = `
        SELECT
            d.id,
            d.title,
            d.description,
            d.content,
            u.url
        FROM documents d
        INNER JOIN urls u
            ON u.id = d.url_id
        WHERE d.id = ANY($1::bigint[]);
    `;

    const result = await pool.query<SearchDocument>(query, [documentIds]);

    const documentsMap = new Map(result.rows.map((document) => [Number(document.id), document]));

    return documentIds
        .map((id) => documentsMap.get(id))
        .filter((document): document is SearchDocument => document !== undefined);
};

export const getTFIDF = async (term: string): Promise<TFIDFResult[]> => {
    const result = await pool.query<TFIDFResult>(
        `SELECT
            dt.document_id,
            t.term,
            dt.frequency AS term_frequency,
            COUNT(*) OVER ()::int AS document_frequency,
            (SELECT COUNT(DISTINCT document_id) FROM document_terms)::int AS total_documents,
            LN(
                (SELECT COUNT(DISTINCT document_id) FROM document_terms)::FLOAT /
                COUNT(*) OVER ()
            ) AS idf
        FROM document_terms dt
        JOIN terms t ON t.id = dt.term_id
        WHERE t.term = $1;`,
        [term],
    );

    return result.rows.map((row) => ({
        ...row,
        document_id: Number(row.document_id),
    }));
};

export const getBM25 = async (tokens: string[]): Promise<BM25DocumentResult[]> => {
    if (tokens.length === 0) return [];

    const query = `
        WITH document_lengths AS (
            SELECT
                document_id,
                SUM(frequency)::int AS document_length
            FROM document_terms
            GROUP BY document_id
        ),
        corpus_stats AS (
            SELECT
                COUNT(*)::int AS total_documents,
                AVG(document_length)::float AS average_document_length
            FROM document_lengths
        ),
        term_stats AS (
            SELECT
                t.id AS term_id,
                t.term,
                COUNT(*) OVER (PARTITION BY t.id)::int AS document_frequency
            FROM terms t
            INNER JOIN document_terms dt ON dt.term_id = t.id
            WHERE t.term = ANY($1::text[])
        )
        SELECT
            dt.document_id,
            ts.term,
            dt.frequency::int AS term_frequency,
            ts.document_frequency,
            cs.total_documents,
            dl.document_length,
            cs.average_document_length
        FROM term_stats ts
        INNER JOIN document_terms dt ON dt.term_id = ts.term_id
        INNER JOIN document_lengths dl ON dl.document_id = dt.document_id
        CROSS JOIN corpus_stats cs
        WHERE ts.term = ANY($1::text[]);
    `;

    const result = await pool.query<BM25DocumentResult>(query, [tokens]);

    return result.rows.map((row) => ({
        ...row,
        document_id: Number(row.document_id),
    }));
};
