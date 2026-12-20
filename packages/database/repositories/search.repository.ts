import pool from "../../../configs/db.config.js";
import type { SearchResult } from "../../search-engine-core/search/ranker/ranker.types.js";

interface SearchQueryRow {
    id: string | number | null;
    title: string | null;
    description: string | null;
    content: string | null;
    url: string | null;
    score: number | string | null;
    total: number;
}

interface SearchQueryResult {
    results: SearchResult[];
    total: number;
}

const mapSearchResults = (rows: SearchQueryRow[]): SearchQueryResult => {
    const total = Number(rows[0]?.total ?? 0);

    const results = rows
        .filter(
            (
                row,
            ): row is SearchQueryRow & {
                id: string | number;
                content: string;
                url: string;
                score: number | string;
            } => row.id !== null && row.content !== null && row.url !== null && row.score !== null,
        )
        .map((row) => ({
            id: Number(row.id),
            title: row.title,
            description: row.description,
            content: row.content,
            url: row.url,
            score: Number(row.score),
        }));

    return {
        results,
        total,
    };
};

// FREQUENCY SEARCH
export const searchByFrequency = async (
    tokens: string[],
    limit: number,
    offset: number,
): Promise<SearchQueryResult> => {
    if (tokens.length === 0) {
        return { results: [], total: 0 };
    }

    const query = `
        WITH candidate_scores AS (
            SELECT
                dt.document_id,
                COUNT(*)::int AS matched_terms,
                SUM(dt.frequency)::double precision AS total_term_frequency
            FROM terms t
            INNER JOIN document_terms dt
                ON dt.term_id = t.id
            WHERE t.term = ANY($1::text[])
            GROUP BY dt.document_id
        ),

        total_count AS (
            SELECT COUNT(*)::int AS total
            FROM candidate_scores
        ),

        paged AS (
            SELECT
                document_id,
                matched_terms,
                total_term_frequency
            FROM candidate_scores
            ORDER BY
                matched_terms DESC,
                total_term_frequency DESC,
                document_id ASC
            LIMIT $2
            OFFSET $3
        )

        SELECT
            tc.total,
            d.id,
            d.title,
            d.description,
            d.content,
            u.url,
            p.total_term_frequency AS score
        FROM total_count tc
        LEFT JOIN paged p ON TRUE
        LEFT JOIN documents d
            ON d.id = p.document_id
        LEFT JOIN urls u
            ON u.id = d.url_id
        ORDER BY
            p.matched_terms DESC NULLS LAST,
            p.total_term_frequency DESC NULLS LAST,
            p.document_id ASC NULLS LAST;
    `;

    const result = await pool.query<SearchQueryRow>(query, [tokens, limit, offset]);

    return mapSearchResults(result.rows);
};

// TF-IDF SEARCH
export const searchByTFIDF = async (
    tokens: string[],
    limit: number,
    offset: number,
): Promise<SearchQueryResult> => {
    if (tokens.length === 0) {
        return { results: [], total: 0 };
    }

    const query = `
        WITH corpus_stats AS (
            SELECT
                COUNT(DISTINCT document_id)::double precision AS total_documents
            FROM document_terms
        ),

        term_stats AS (
            SELECT
                t.id AS term_id,
                COUNT(dt.document_id)::double precision AS document_frequency
            FROM terms t
            INNER JOIN document_terms dt
                ON dt.term_id = t.id
            WHERE t.term = ANY($1::text[])
            GROUP BY t.id
        ),

        candidate_scores AS (
            SELECT
                dt.document_id,
                SUM(
                    dt.frequency::double precision *
                    LN(cs.total_documents / ts.document_frequency)
                ) AS score
            FROM term_stats ts
            INNER JOIN document_terms dt
                ON dt.term_id = ts.term_id
            CROSS JOIN corpus_stats cs
            GROUP BY dt.document_id
        ),

        total_count AS (
            SELECT COUNT(*)::int AS total
            FROM candidate_scores
        ),

        paged AS (
            SELECT
                document_id,
                score
            FROM candidate_scores
            ORDER BY
                score DESC,
                document_id ASC
            LIMIT $2
            OFFSET $3
        )

        SELECT
            tc.total,
            d.id,
            d.title,
            d.description,
            d.content,
            u.url,
            p.score
        FROM total_count tc
        LEFT JOIN paged p ON TRUE
        LEFT JOIN documents d
            ON d.id = p.document_id
        LEFT JOIN urls u
            ON u.id = d.url_id
        ORDER BY
            p.score DESC NULLS LAST,
            p.document_id ASC NULLS LAST;
    `;

    const result = await pool.query<SearchQueryRow>(query, [tokens, limit, offset]);

    return mapSearchResults(result.rows);
};

// BM25 SEARCH
export const searchByBM25 = async (
    tokens: string[],
    limit: number,
    offset: number,
): Promise<SearchQueryResult> => {
    if (tokens.length === 0) {
        return { results: [], total: 0 };
    }

    const K1 = 1.5;
    const B = 0.75;

    const query = `
        WITH document_lengths AS (
            SELECT
                id AS document_id,
                document_length::double precision AS document_length
            FROM documents
            WHERE document_length > 0
        ),

        corpus_stats AS (
            SELECT
                COUNT(*)::double precision AS total_documents,
                AVG(document_length)::double precision AS average_document_length
            FROM document_lengths
        ),

        term_stats AS (
            SELECT
                t.id AS term_id,
                COUNT(dt.document_id)::double precision AS document_frequency
            FROM terms t
            INNER JOIN document_terms dt
                ON dt.term_id = t.id
            WHERE t.term = ANY($1::text[])
            GROUP BY t.id
        ),

        candidate_scores AS (
            SELECT
                dt.document_id,

                SUM(
                    LN(
                        1 +
                        (
                            cs.total_documents -
                            ts.document_frequency + 0.5
                        ) /
                        (ts.document_frequency + 0.5)
                    )
                    *
                    (
                        dt.frequency::double precision * ($4::double precision + 1.0)
                    )
                    /
                    (
                        dt.frequency::double precision +
                        $4::double precision * (
                            1.0 - $5::double precision +
                            $5::double precision * (
                                dl.document_length /
                                NULLIF(cs.average_document_length, 0)
                            )
                        )
                    )
                ) AS score

            FROM term_stats ts
            INNER JOIN document_terms dt
                ON dt.term_id = ts.term_id
            INNER JOIN document_lengths dl
                ON dl.document_id = dt.document_id
            CROSS JOIN corpus_stats cs

            GROUP BY dt.document_id
        ),

        total_count AS (
            SELECT COUNT(*)::int AS total
            FROM candidate_scores
        ),

        paged AS (
            SELECT
                document_id,
                score
            FROM candidate_scores
            ORDER BY
                score DESC,
                document_id ASC
            LIMIT $2
            OFFSET $3
        )

        SELECT
            tc.total,
            d.id,
            d.title,
            d.description,
            d.content,
            u.url,
            p.score
        FROM total_count tc
        LEFT JOIN paged p ON TRUE
        LEFT JOIN documents d
            ON d.id = p.document_id
        LEFT JOIN urls u
            ON u.id = d.url_id
        ORDER BY
            p.score DESC NULLS LAST,
            p.document_id ASC NULLS LAST;
    `;

    const result = await pool.query<SearchQueryRow>(query, [tokens, limit, offset, K1, B]);

    return mapSearchResults(result.rows);
};
