import * as cheerio from "cheerio";
import { normalizeURL } from "../normalizer/url-normalizer.js";

export const extractURLs = (html: string, baseURL: string): string[] => {
    const $ = cheerio.load(html);
    const extractedURLs = new Set<string>();

    $("a[href]").each((_, element) => {
        const href = $(element).attr("href");

        if (!href) return;

        const normalizedURL = normalizeURL(href, baseURL);

        if (!normalizedURL) return;

        extractedURLs.add(normalizedURL);
    });

    return [...extractedURLs];
};
