const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export const API_CONFIG = {
    BASE_URL: API_BASE_URL,
    SEARCH_ENDPOINT: `${API_BASE_URL}/api/v1/search`,
};
