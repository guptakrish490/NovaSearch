import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

const API_URL = process.env.API_URL ?? "http://localhost:3000/api/v1/search";

const LIMIT = 10;

interface SearchResult {
    id: number;
    title: string;
    url: string;
    description?: string;
    snippet?: string;
}

interface SearchResponse {
    success: boolean;
    data?: {
        results: SearchResult[];
    };
    message?: string;
}

const main = async () => {
    const rl = readline.createInterface({ input: stdin, output: stdout });

    try {
        const algorithm = (await rl.question("Enter active algorithm (bm25 / tfidf / frequency): "))
            .trim()
            .toLowerCase();

        if (!["bm25", "tfidf", "frequency"].includes(algorithm)) {
            throw new Error("Invalid algorithm name.");
        }

        const confirmed = (
            await rl.question(`Confirm that ${algorithm} is currently active? (yes/no): `)
        )
            .trim()
            .toLowerCase();

        if (confirmed !== "yes") {
            console.log("Collection cancelled.");
            return;
        }

        const queriesPath = path.resolve("benchmarks/queries.json");
        const queries: string[] = JSON.parse(await fs.readFile(queriesPath, "utf-8"));

        const results: Record<
            string,
            {
                results: SearchResult[];
                collectedAt: string;
            }
        > = {};

        console.log(`\nCollecting ${queries.length} queries...\n`);

        for (let i = 0; i < queries.length; i++) {
            const query = queries[i];

            const url = new URL(API_URL);
            url.searchParams.set("query", query);
            url.searchParams.set("page", "1");
            url.searchParams.set("limit", String(LIMIT));

            console.log(`[${i + 1}/${queries.length}] ${query}`);

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status} while searching: ${query}`);
            }

            const body = (await response.json()) as SearchResponse;

            if (!body.success || !body.data?.results) {
                throw new Error(`Invalid API response for query: ${query}`);
            }

            results[query] = {
                results: body.data.results,
                collectedAt: new Date().toISOString(),
            };

            console.log(`  Collected ${body.data.results.length} results`);
        }

        const outputDir = path.resolve("benchmarks/results");

        await fs.mkdir(outputDir, { recursive: true });

        const outputPath = path.join(outputDir, `${algorithm}.json`);

        await fs.writeFile(
            outputPath,
            JSON.stringify(
                {
                    algorithm,
                    apiUrl: API_URL,
                    limit: LIMIT,
                    totalQueries: queries.length,
                    collectedAt: new Date().toISOString(),
                    results,
                },
                null,
                4,
            ),
        );

        console.log(`\nCollection complete!`);
        console.log(`Saved to: ${outputPath}`);
    } finally {
        rl.close();
    }
};

main().catch((error: unknown) => {
    console.error("\nCollection failed:", error);
    process.exitCode = 1;
});
