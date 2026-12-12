import { extractLinks } from "./extract-links.js";
import { fetchHTML } from "./html-fetcher.js";

type QueueItem = {
    url: string,
    depth: number
}

type CrawledPage = {
    url: string,
    html: string,
    status: number,
    depth: number
}

export const crawlerFunction: (seed_urls: string[], max_pages: number, max_depth: number)
    => Promise<CrawledPage[]> = async (seed_urls, max_pages, max_depth) => {

        const pages: CrawledPage[] = [];   // stores fetched page contents

        const queue: QueueItem[] = seed_urls.map(url => ({
            url,
            depth: 0
        }));

        let front = 0;
        const visitedURLs = new Set(seed_urls);

        while (front < queue.length) {
            const current = queue[front++];
            const url = current.url, depth = current.depth;

            if (depth > max_depth) continue;
            if (pages.length >= max_pages) break;

            try {

                const response = await fetchHTML(url);                       // fetch html from url
                const nextURLs = extractLinks(response.html, response.url);  // extract links from page content

                pages.push({
                    url: response.url,
                    html: response.html,
                    status: response.status,
                    depth
                });

                // stop discovering more URLs if maximum depth is reached
                if (depth >= max_depth) continue;

                // for each discovered URL, add it to the queue if not visited
                for (let url of nextURLs) {
                    if (!visitedURLs.has(url)) {
                        visitedURLs.add(url);

                        queue.push({ url, depth: depth + 1 });
                    }
                }
            }

            catch (error) {
                console.error(`Failed to crawl ${url}:`, error);
                continue;       // move on to next URL
            }
        }

        return pages;
    }