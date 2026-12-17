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
