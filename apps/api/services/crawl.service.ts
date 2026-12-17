import { createCrawlJobTransaction } from "../../../packages/database/repositories/crawl.repository.js";
import { AppError } from "../../../shared/errors/AppError.js";
import { processCrawl } from "../../worker/crawl.processor.js";

export const createCrawlJob = async (max_pages: number, max_depth: number, seed_urls: string[]) => {
    // create db record
    const result = await createCrawlJobTransaction(max_pages, max_depth, seed_urls);

    if (!result) throw new AppError(500, "Unable to record crawl_job!");

    void processCrawl(result.crawl_job_id).catch(async (error) => {
        console.error(`[CRAWL FAILED] Job ${result.crawl_job_id}:`, error);
    });

    return result.crawl_job_id;
};
