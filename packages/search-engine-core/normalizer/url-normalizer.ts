const TRACKING_PARAMS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "fbclid",
    "gclid",
];

export const normalizeURL = (url: string, baseURL?: string): string | null => {
    try {
        const parsedURL = baseURL ? new URL(url, baseURL) : new URL(url);

        // Allow only HTTP and HTTPS.
        if (!["http:", "https:"].includes(parsedURL.protocol)) {
            return null;
        }

        // Remove credentials.
        if (parsedURL.username || parsedURL.password) {
            return null;
        }

        // Normalize hostname.
        parsedURL.hostname = parsedURL.hostname.toLowerCase();

        // Remove default ports.
        if (
            (parsedURL.protocol === "http:" && parsedURL.port === "80") ||
            (parsedURL.protocol === "https:" && parsedURL.port === "443")
        ) {
            parsedURL.port = "";
        }

        // Remove fragments.
        parsedURL.hash = "";

        // Remove known tracking parameters.
        TRACKING_PARAMS.forEach((param) => {
            parsedURL.searchParams.delete(param);
        });

        // Sort query parameters for consistent URLs.
        parsedURL.searchParams.sort();

        // Normalize trailing slash.
        if (parsedURL.pathname !== "/") {
            parsedURL.pathname = parsedURL.pathname.replace(/\/+$/, "");
        }

        return parsedURL.toString();
    } catch {
        return null;
    }
};
