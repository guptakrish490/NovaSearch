import pool from "../../../configs/db.config.js";

export interface SearchCandidate {
    id: string;
    title: string | null;
    description: string | null;
    content: string;
    url: string;
    matchedTerms: number;
    totalTermFrequency: number;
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
