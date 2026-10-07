import axios from "axios";

const api = axios.create({ baseURL: "/api", withCredentials: true, timeout: 45000, headers: { "Content-Type": "application/json" } });
let refreshing: Promise<unknown> | null = null;
api.interceptors.response.use(response => response, async error => {
    const request = error.config;
    if (error.response?.status === 401 && request && !request._retried && !["/login", "/register", "/refresh", "/logout"].includes(request.url)) {
        request._retried = true;
        try {
            refreshing ??= api.post("/refresh", {}).finally(() => { refreshing = null; });
            await refreshing;
            return api(request);
        } catch { if (typeof window !== "undefined") window.dispatchEvent(new Event("session-expired")); }
    }
    return Promise.reject(error);
});
export function apiError(error: unknown): string {
    if (!axios.isAxiosError(error)) return "Something went wrong. Please try again.";
    const body = error.response?.data;
    return body?.error || body?.Error || body?.["Error: "] || body?.["error: "] || (error.response ? "Request failed. Please try again." : "Cannot reach the server. Please try again shortly.");
}
export default api;
