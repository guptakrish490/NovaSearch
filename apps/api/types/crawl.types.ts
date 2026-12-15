export type CreateCrawlRequest = {
    max_pages: number;
    max_depth: number;
    seed_urls: string[];
};
