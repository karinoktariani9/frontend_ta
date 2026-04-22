import axios from "axios";

const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
  },
  timeout: 60000,
});

// ─── Helper: set cookie di browser (untuk dibaca middleware Next.js) ──────────
function setBrowserCookie(name, value, days = 7) {
  if (typeof document === "undefined") return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function removeBrowserCookie(name) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

// ─── State refresh ────────────────────────────────────────────────────────────
let isRefreshing = false;
let pendingRequests = [];

const onRefreshed = (newToken) => {
  pendingRequests.forEach((cb) => cb(newToken));
  pendingRequests = [];
};

// ─── Helper: decode exp dari JWT ─────────────────────────────────────────────
const getTokenExp = (token) => {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
};

// ─── Request interceptor ──────────────────────────────────────────────────────
api.interceptors.request.use(async (config) => {
  if (typeof window === "undefined") {
    if (!config.headers) config.headers = {};
    return config;
  }

  let token = localStorage.getItem("token");
  const url = config?.url || "";

  const isAuthRoute =
    url.includes("/api/auth/login") ||
    url.includes("/api/auth/refresh") ||
    url.includes("/api/auth/register") ||
    url.includes("/api/auth/forgot-password") ||
    url.includes("/api/auth/reset-password");

  const isPublicRoute =
    isAuthRoute ||
    url.startsWith("/api/locations") ||
    url.startsWith("/api/wilayah");

  if (!token && !isPublicRoute) {
    if (window.location.pathname !== "/login") {
      window.location.href = "/login?session=expired";
    }
    return Promise.reject(new Error("No authentication token"));
  }

  // Pre-refresh jika token hampir expired (< 30 detik)
  if (token && !isAuthRoute) {
    const nowSec = Math.floor(Date.now() / 1000);
    const exp = getTokenExp(token);
    const willExpireSoon = exp ? exp - nowSec <= 30 : false;

    if (willExpireSoon && !isRefreshing) {
      try {
        isRefreshing = true;
        const resp = await api.post("/api/auth/refresh");
        const newToken = resp.data?.token;
        if (newToken) {
          localStorage.setItem("token", newToken);
          setBrowserCookie("token", newToken); // ← sync ke cookie
          token = newToken;
        }
        onRefreshed(newToken);
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        removeBrowserCookie("token");
        onRefreshed(undefined);
      } finally {
        isRefreshing = false;
      }
    } else if (willExpireSoon && isRefreshing) {
      token = await new Promise((resolve) => {
        pendingRequests.push((t) => resolve(t));
      });
    }
  }

  if (!config.headers) config.headers = {};
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    config.headers["x-access-token"] = token;
  }

  return config;
});

// ─── Response interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  (res) => {
    // Cek akun nonaktif meski pakai validateStatus
    if (res.status === 401 && res.data?.message === "Akun tidak aktif") {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        removeBrowserCookie("token");
        if (window.location.pathname !== "/login") {
          window.location.href = "/login?reason=deactivated";
        }
      }
    }
    // ── Intercept login response: sync token ke cookie ──────────────────────
    const url = res.config?.url || "";
    if (url.includes("/api/auth/login") && res.data?.success && res.data?.data?.token) {
      const token = res.data.data.token;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(res.data.data));
      setBrowserCookie("token", token); // ← ini yang dibaca middleware Next.js
    }
    // ── Intercept refresh response ───────────────────────────────────────────
    if (url.includes("/api/auth/refresh") && res.data?.token) {
      setBrowserCookie("token", res.data.token);
    }
    return res;
  },
  async (error) => {
    const original = error.config || {};
    const status = error?.response?.status;
    const url = original?.url || "";

    if (url.includes("/api/auth/login") || url.includes("/api/auth/refresh")) {
      return Promise.reject(error);
    }

    if (status === 401 && !original.__isRetryRequest) {
      // Akun dinonaktifkan admin — langsung logout tanpa coba refresh
      const msg = error?.response?.data?.message || "";
      if (msg === "Akun tidak aktif") {
        if (typeof window !== "undefined") {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          removeBrowserCookie("token");
          if (window.location.pathname !== "/login") {
            window.location.href = "/login?reason=deactivated";
          }
        }
        return Promise.reject(error);
      }
      if (isRefreshing) {
        return new Promise((resolve) => {
          pendingRequests.push((token) => {
            original.headers = {
              ...(original.headers || {}),
              Authorization: token ? `Bearer ${token}` : undefined,
            };
            original.__isRetryRequest = true;
            resolve(api(original));
          });
        });
      }

      try {
        isRefreshing = true;
        const resp = await api.post("/api/auth/refresh");
        const newToken = resp.data?.token;
        if (newToken && typeof window !== "undefined") {
          localStorage.setItem("token", newToken);
          setBrowserCookie("token", newToken);
        }
        onRefreshed(newToken);
        original.headers = {
          ...(original.headers || {}),
          Authorization: newToken ? `Bearer ${newToken}` : undefined,
        };
        original.__isRetryRequest = true;
        return api(original);
      } catch (e) {
        onRefreshed(undefined);
        if (typeof window !== "undefined") {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          removeBrowserCookie("token");
          if (window.location.pathname !== "/login") {
            window.location.href = "/login?session=expired";
          }
        }
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
