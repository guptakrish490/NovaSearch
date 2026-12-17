import { normalizeURL } from "../../packages/search-engine-core/normalizer/url-normalizer.js";
import {
    getCrawlJob,
    getSeedURLs,
    insertUrls,
    updateUrlStatus,
    getNextPendingURL,
    updateCrawlStatus,
} from "../../packages/database/repositories/crawl.repository.js";
import { storeContentDocument } from "../../packages/database/repositories/index.repository.js";
import { AppError } from "../../shared/errors/AppError.js";
import { fetchURL } from "../../packages/search-engine-core/crawler/url-fetcher.js";
import { extractURLs } from "../../packages/search-engine-core/crawler/url-extractor.js";
import { extractContent } from "../../packages/search-engine-core/crawler/content-extractor.js";
import { indexDocument } from "../../packages/search-engine-core/indexer/indexer.js";

export const processCrawl = async (crawl_job_id: number) => {
    try {
        // get urls, max depth and max pages
        const { max_pages, max_depth } = await getCrawlJob(crawl_job_id);
        const seed_urls = await getSeedURLs(crawl_job_id);

        // track unique urls in seed_urls
        const uniqueUrls = new Map<
            string,
            { url: string; normalized_url: string; depth: number }
        >();

        // normalize seed_urls and get unique ones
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

        const urls = [...uniqueUrls.values()];

        if (urls.length === 0) {
            throw new AppError(400, "No valid seed URLs provided.");
        }

        // insert seed_urls into urls
        await insertUrls(crawl_job_id, urls);

        // START THE CORE CRAWL JOB NOW

        // bring next url and mark it as processingin at once
        let result = await getNextPendingURL(crawl_job_id);
        let pageCount = 0;

        // keep going until pageCount exceeds, or no urls are in db.
        while (result && pageCount < max_pages) {
            const { url_id, normalized_url, depth } = result;

            // fetch the URL
            const fetchedURLResult = await fetchURL(normalized_url);
            console.log(`[CRAWLING] ${normalized_url}`);

            // update to fail if URL cannot be fetched successfully.
            if (fetchedURLResult.success === false) {
                await updateUrlStatus(url_id, "FAILED");
                console.error(`[FAILED FETCHING] ${normalized_url}\n`);

                // get the next url and skip the failed one
                result = await getNextPendingURL(crawl_job_id);
                continue;
            }

            // extract HTML from fetched URL
            const html = fetchedURLResult.html;

            // extract meaningful content from html
            const extractedContent = extractContent(html);

            // if invalid content, then mark url status as failed
            if (!extractedContent.is_valid) {
                await updateUrlStatus(url_id, "FAILED");
                console.log(`[NO CONTENT] ${normalized_url}\n`);

                result = await getNextPendingURL(crawl_job_id);
                continue;
            }

            // store documents extracted from content, before discovering more urls
            const documentId = (await storeContentDocument(url_id, extractedContent)).id;

            // only continue if depth doesn't exceeds max_depth
            if (depth < max_depth) {
                // extract valid urls from html
                const discoveredUrls = extractURLs(html, normalized_url);
                const urlsToInsert = discoveredUrls.flatMap((url) => {
                    return {
                        url: url,
                        normalized_url: url,
                        depth: depth + 1,
                    };
                });

                // store discoveredUrls(normalized)
                await insertUrls(crawl_job_id, urlsToInsert);
            }

            // store and build inverted indexes
            await indexDocument(documentId, extractedContent);

            // mark url status as crawled after successful crawling
            await updateUrlStatus(url_id, "CRAWLED");
            pageCount++;

            // Claim the next URL.
            if (pageCount < max_pages) {
                result = await getNextPendingURL(crawl_job_id);
            }
        }

        // update crawl_jobs status to completed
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
