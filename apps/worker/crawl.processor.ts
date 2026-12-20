import { normalizeURL } from "../../packages/search-engine-core/normalizer/url-normalizer.js";

import {
    getCrawlJob,
    getSeedURLs,
    insertUrls,
    updateUrlStatus,
    getNextPendingURL,
    updateCrawlStatus,
} from "../../packages/database/repositories/crawl.repository.js";

import { AppError } from "../../shared/errors/AppError.js";

import { fetchURL } from "../../packages/search-engine-core/crawler/url-fetcher.js";
import { extractURLs } from "../../packages/search-engine-core/crawler/url-extractor.js";
import { extractContent } from "../../packages/search-engine-core/crawler/content-extractor.js";
import { indexDocument } from "../../packages/search-engine-core/indexer/indexer.js";

import { CRAWLER_CONCURRENCY } from "../../configs/env.config.js";

import { createDocumentBatcher } from "./utils/document-batcher.js";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const processCrawl = async (crawl_job_id: number) => {
    try {
        // Get crawl configuration.
        const { max_pages, max_depth } = await getCrawlJob(crawl_job_id);

        const seed_urls = await getSeedURLs(crawl_job_id);

        // Normalize and deduplicate seed URLs.
        const uniqueUrls = new Map<
            string,
            { url: string; normalized_url: string; depth: number }
        >();

        for (const url of seed_urls) {
            const normalizedUrl = normalizeURL(url);

            if (!normalizedUrl) continue;

            if (!uniqueUrls.has(normalizedUrl)) {
                uniqueUrls.set(normalizedUrl, {
                    url,
                    normalized_url: normalizedUrl,
                    depth: 0,
                });
            }
        }

        const uniqueSeedUrls = [...uniqueUrls.values()];

        if (uniqueSeedUrls.length === 0) {
            throw new AppError(400, "No valid seed URLs provided.");
        }

        // Insert seed URLs into the crawling queue.
        await insertUrls(crawl_job_id, uniqueSeedUrls);

        // Shared batcher used by all workers.
        const documentBatcher = createDocumentBatcher();

        // Shared state between workers.
        let claimedPages = 0;
        let activeWorkers = 0;

        let fatalError: unknown = null;

        // Process one URL from beginning to end.
        const processURL = async (url_id: number, normalized_url: string, depth: number) => {
            console.log(`[CRAWLING] ${normalized_url}`);

            // Fetch the URL.
            const fetchedURLResult = await fetchURL(normalized_url);

            if (fetchedURLResult.success === false) {
                await updateUrlStatus(url_id, "FAILED");

                console.error(`[FAILED FETCHING] ${normalized_url}\n`);

                return;
            }

            const html = fetchedURLResult.html;

            // Extract meaningful content.
            const extractedContent = extractContent(html);

            if (!extractedContent.is_valid) {
                await updateUrlStatus(url_id, "FAILED");

                console.log(`[NO CONTENT] ${normalized_url}\n`);

                return;
            }

            // Discover additional URLs if depth allows.
            if (depth < max_depth) {
                const discoveredUrls = extractURLs(html, normalized_url);

                const urlsToInsert = discoveredUrls.map((url) => ({
                    url,
                    normalized_url: url,
                    depth: depth + 1,
                }));

                await insertUrls(crawl_job_id, urlsToInsert);
            }

            // Insert the document through the shared batcher.
            const documentId = await documentBatcher.add({
                url_id,
                extractedContent,
            });

            // Build the inverted index.
            await indexDocument(documentId, extractedContent);

            // Mark the URL as successfully crawled.
            await updateUrlStatus(url_id, "CRAWLED");

            console.log(`[CRAWLED] ${normalized_url}\n`);
        };

        // Each worker continuously claims and processes URLs.
        const worker = async () => {
            while (!fatalError) {
                // Reserve a page slot before claiming a URL.
                if (claimedPages >= max_pages) {
                    return;
                }

                claimedPages++;
                activeWorkers++;

                let result;

                try {
                    result = await getNextPendingURL(crawl_job_id);
                } catch (error) {
                    claimedPages--;
                    activeWorkers--;

                    fatalError ??= error;

                    return;
                }

                // No pending URL is currently available.
                if (!result) {
                    claimedPages--;
                    activeWorkers--;

                    // Other workers might still discover more URLs.
                    if (activeWorkers > 0) {
                        await delay(100);
                        continue;
                    }

                    // No pending URLs and no active workers.
                    return;
                }

                const { url_id, normalized_url, depth } = result;

                try {
                    await processURL(url_id, normalized_url, depth);
                } catch (error) {
                    console.error(`[PROCESSING FAILED] ${normalized_url}:`, error);

                    // Don't leave the URL stuck in PROCESSING.
                    try {
                        await updateUrlStatus(url_id, "FAILED");
                    } catch (statusError) {
                        console.error(`[STATUS UPDATE FAILED] ${normalized_url}:`, statusError);
                    }

                    // Stop workers after a fatal processing error.
                    fatalError ??= error;

                    return;
                } finally {
                    activeWorkers--;
                }
            }
        };

        // Start the configured number of workers.
        const workers = Array.from({ length: Math.min(CRAWLER_CONCURRENCY, max_pages) }, () =>
            worker(),
        );

        // Wait for every worker to finish.
        await Promise.all(workers);

        // Propagate fatal worker errors.
        if (fatalError) {
            throw fatalError;
        }

        // Mark the crawl job as completed.
        await updateCrawlStatus(crawl_job_id, "COMPLETED");
    } catch (error) {
        console.error(`Crawl job ${crawl_job_id} failed:`, error);

        try {
            await updateCrawlStatus(crawl_job_id, "FAILED");
        } catch (statusError) {
            console.error(`Could not mark crawl job ${crawl_job_id} as FAILED:`, statusError);
        }

        throw error;
    }
};
