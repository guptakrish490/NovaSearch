
export const fetchHTML: (url: string) => Promise<any> = async (url) => {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(10000),
        headers: {
            "User-Agent": "NovaSearchBot/1.0",
        },
    });

    if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.includes("text/html")) {
        throw new Error("URL doesn't return HTML");
    }

    const html = await response.text();

    return {
        url,
        status: response.status,
        html
    }
}