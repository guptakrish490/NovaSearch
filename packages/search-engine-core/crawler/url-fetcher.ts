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

// Detect HTML character encoding.
const detectEncoding = (buffer: Buffer, contentType: string): string => {
    // Check HTTP Content-Type charset.
    const charsetMatch = contentType.match(/charset\s*=\s*["']?([^;"'\s]+)/i);

    if (charsetMatch?.[1]) {
        return charsetMatch[1].trim();
    }

    // Check HTML meta charset.
    const htmlHead = buffer.subarray(0, 1024).toString("ascii");

    const metaCharsetMatch = htmlHead.match(/<meta[^>]+charset\s*=\s*["']?([^"'\s/>;]+)/i);

    if (metaCharsetMatch?.[1]) {
        return metaCharsetMatch[1].trim();
    }

    // Default to UTF-8.
    return "utf-8";
};

// Decode HTML using the detected encoding.
const decodeHTML = (buffer: Buffer, contentType: string): string => {
    const encoding = detectEncoding(buffer, contentType);

    try {
        const decoder = new TextDecoder(encoding);
        return decoder.decode(buffer);
    } catch {
        return new TextDecoder("utf-8").decode(buffer);
    }
};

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

        if (!contentType?.toLowerCase().includes("text/html")) {
            throw new Error("URL does not return HTML.");
        }

        // 3. Read raw response bytes.
        const buffer = Buffer.from(await response.arrayBuffer());

        // 4. Decode using the detected character encoding.
        const html = decodeHTML(buffer, contentType);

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
