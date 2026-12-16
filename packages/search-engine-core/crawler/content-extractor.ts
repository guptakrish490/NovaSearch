import * as cheerio from "cheerio";

export interface ExtractedContent {
    title: string | null;
    description: string | null;
    content: string;
    word_count: number;
    language: string | null;
    is_valid: boolean;
}

const REMOVE_ELEMENTS = [
    "script",
    "style",
    "noscript",
    "iframe",
    "svg",
    "canvas",
    "nav",
    "header",
    "footer",
    "aside",
    "form",
    "button",
    "input",
    "select",
    "textarea",
    "dialog",
    "template",
    "[hidden]",
    '[aria-hidden="true"]',
    '[role="navigation"]',
    '[role="banner"]',
    '[role="contentinfo"]',
    '[role="complementary"]',
];

const CONTENT_SELECTORS = ["main", "article", '[role="main"]', ".main-content", "#main-content"];

const MIN_WORD_COUNT = 10;

const cleanText = (text: string): string => {
    return text.replace(/\s+/g, " ").trim();
};

export const extractContent = (html: string): ExtractedContent => {
    const $ = cheerio.load(html);

    // 1. Extract title.
    const title =
        cleanText($("title").first().text() || $('[property="og:title"]').attr("content") || "") ||
        null;

    // 2. Extract description.
    const description =
        cleanText(
            $('meta[name="description"]').attr("content") ||
                $('meta[property="og:description"]').attr("content") ||
                "",
        ) || null;

    // 3. Extract language.
    const language = $("html").attr("lang")?.trim() || null;

    // 4. Remove irrelevant elements.
    $(REMOVE_ELEMENTS.join(", ")).remove();

    // 5. Find the main content container.
    const mainContent = $(CONTENT_SELECTORS.join(", ")).first();

    // 6. Extract content.
    const content = cleanText((mainContent.length ? mainContent : $("body")).text());

    // 7. Calculate word count.
    const word_count = content ? content.split(/\s+/).length : 0;

    // 8. Validate extracted content.
    const is_valid = word_count >= MIN_WORD_COUNT;

    return {
        title,
        description,
        content,
        word_count,
        language,
        is_valid,
    };
};
