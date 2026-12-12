import * as cheerio from 'cheerio';

export const extractLinks: (html: string, baseURL: string) => string[] = (html, baseURL) => {
    const $ = cheerio.load(html);

    const links: string[] = [];

    $("a[href]").each((_, element) => {
        const href = $(element).attr("href");

        if (!href) return;

        try {
            const absoluteURL = new URL(href, baseURL);

            if (absoluteURL.protocol === "http:" || absoluteURL.protocol === "https:") {
                links.push(absoluteURL.href)
            }
        } catch {
            // ignore invalid urls
        }
    });

    return [...new Set(links)];
}