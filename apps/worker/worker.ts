import { WORKER_POLL_INTERVAL } from "../../configs/env.config.js";
import { claimPendingJob } from "../../packages/database/repositories/crawl.repository.js";
import { processCrawl } from "./crawl.processor.js";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const worker = async () => {
    console.log("[WORKER] Started. Waiting for crawl jobs...");

    while (true) {
        try {
            const crawl_job_id = await claimPendingJob();

            if (!crawl_job_id) {
                console.log("[WORKER] No job found. Waiting...");
                await delay(WORKER_POLL_INTERVAL);
                continue;
            }

            console.log(`[WORKER] Processing crawl job ${crawl_job_id}`);

            await processCrawl(crawl_job_id);

            console.log(`[WORKER] Finished crawl job ${crawl_job_id}`);
        } catch (error) {
            console.error("[WORKER ERROR]", error);
            await delay(WORKER_POLL_INTERVAL);
        }
    }
};

worker();
