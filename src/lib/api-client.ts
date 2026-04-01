import axios from "axios";
import { useAuthStore } from "@/stores/auth-store";

const API_BASE = "/api/v1";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// ── Request interceptor: attach access token ─────────────────────

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: auto-refresh on 401 ────────────────────

let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Don't retry if it's already a retry, or if it's an auth endpoint
    if (
      !error.response ||
      error.response.status !== 401 ||
      original._retry ||
      original.url?.includes("/auth/")
    ) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      // Deduplicate concurrent refresh requests
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken();
      }
      const newToken = await refreshPromise;
      refreshPromise = null;

      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch {
      refreshPromise = null;
      useAuthStore.getState().logout();
      return Promise.reject(error);
    }
  }
);

async function refreshAccessToken(): Promise<string> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) throw new Error("No refresh token");

  const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
  const newAccessToken: string = res.data.accessToken;
  useAuthStore.getState().setAccessToken(newAccessToken);
  return newAccessToken;
}

export default api;
