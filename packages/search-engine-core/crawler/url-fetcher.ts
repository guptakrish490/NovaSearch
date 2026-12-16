export interface FetchedPage {
    success: true;
    url: string;
    html: string;
    status: number;
    contentType: string;
}

export interface FailedFetch {
    success: false;
    url: string;
    error: string;
    status?: number;
}

export type FetchResult = FetchedPage | FailedFetch;

export const fetchURL = async (url: string): Promise<FetchResult> => {
    try {
        const parsedURL = new URL(url);

        if (!["http:", "https:"].includes(parsedURL.protocol)) {
            throw new Error("Unsupported URL protocol.");
        }

        const response = await fetch(parsedURL, {
            method: "GET",
            headers: {
                "User-Agent": "NovaSearchBot/1.0",
                Accept: "text/html",
            },
            signal: AbortSignal.timeout(10000),
        });

        const contentType = response.headers.get("content-type");

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        if (!contentType?.includes("text/html")) {
            throw new Error("URL does not return HTML.");
        }

        const html = await response.text();

        return {
            success: true,
            url,
            html,
            status: response.status,
            contentType,
        };
    } catch (error) {
        return {
            success: false,
            url,
            error: error instanceof Error ? error.message : "Unknown fetch error",
        };
    }
};
