import { normalizeURL } from "../../packages/search-engine-core/normalizer/url-normalizer.js";
import {
    getCrawlJob,
    getSeedURLs,
    insertUrls,
    updateUrlStatus,
    getNextPendingURL,
    updateCrawlStatus,
    storeContentDocument,
    storeDocumentTokens,
} from "../../packages/database/repositories/crawl.repository.js";
import { AppError } from "../../shared/errors/AppError.js";
import { fetchURL } from "../../packages/search-engine-core/crawler/url-fetcher.js";
import { extractURLs } from "../../packages/search-engine-core/crawler/url-extractor.js";
import { extractContent } from "../../packages/search-engine-core/crawler/content-extractor.js";
import { normalizeText } from "../../packages/search-engine-core/normalizer/text-normalizer.js";
import { tokenize } from "../../packages/search-engine-core/tokenizer/tokenizer.js";
import { removeStopWords } from "../../packages/search-engine-core/tokenizer/stop-word.js";

export const processCrawl = async (crawl_job_id: number) => {
    // get urls, max depth and max pages
    const { max_pages, max_depth } = await getCrawlJob(crawl_job_id);
    const seed_urls = await getSeedURLs(crawl_job_id);

    // track unique urls in seed_urls
    const uniqueUrls = new Map<string, { url: string; normalized_url: string; depth: number }>();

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

    // get next url and mark it as processing
    let result = await getNextPendingURL(crawl_job_id);
    let pageCount = 0;

    // keep going until pageCount exceeds, or no urls are in db.
    while (result && pageCount < max_pages) {
        const { url_id, normalized_url, depth } = result;

        console.log(`[CRAWLING] ${normalized_url}`);

        // fetch the URL
        const fetchedURLResult = await fetchURL(normalized_url);

        // update to fail if url cannot be fetched successfully.
        if (fetchedURLResult.success === false) {
            await updateUrlStatus(url_id, "FAILED");

            // get the next url and skip current one
            result = await getNextPendingURL(crawl_job_id);
            continue;
        }

        // extract HTML from fetched URL
        const html = fetchedURLResult.html;

        // extract content from html
        const extractedContent = extractContent(html);

        // if invalid content, then url failed
        if (!extractedContent.is_valid) {
            console.log(`[EMPTY CONTENT] ${normalized_url}`);

            await updateUrlStatus(url_id, "FAILED");
            result = await getNextPendingURL(crawl_job_id);
            continue;
        }

        // store document in db
        const documentId = (await storeContentDocument(url_id, extractedContent)).id;

        // only continue if depth doesn't exceeds max_depth
        if (depth < max_depth) {
            // extract urls from html
            const discoveredUrls = extractURLs(html, normalized_url);
            const urlsToInsert = discoveredUrls.flatMap((url) => {
                return {
                    url: url,
                    normalized_url: url,
                    depth: depth + 1,
                };
            });

            // store discoveredUrls(normalized) and pageContent into db...
            await insertUrls(crawl_job_id, urlsToInsert);
        }

        // PHASE 2

        // coallesce all title, description and content of document for tokenization
        const textToIndex = [
            extractedContent.title,
            extractedContent.description,
            extractedContent.content,
        ]
            .filter(Boolean)
            .join(" ");

        // normalize and tokenize the contents
        const normalizedText = normalizeText(textToIndex);
        const tokens = tokenize(normalizedText);

        // filter the stop words
        const filteredTokens = removeStopWords(tokens);

        // store normalized terms in DB and build inverted_index in a transaction
        await storeDocumentTokens(documentId, filteredTokens);

        // mark url as crawled
        await updateUrlStatus(url_id, "CRAWLED");
        pageCount++;

        // Claim the next URL.
        if (pageCount < max_pages) {
            result = await getNextPendingURL(crawl_job_id);
        }
    }

    // update crawl_jobs status to completed
    await updateCrawlStatus(crawl_job_id, "COMPLETED");
};
