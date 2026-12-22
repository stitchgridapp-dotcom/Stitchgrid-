import { API_BASE_URL } from "@/constants";

function extractErrorMessage(json: any, res: Response): string {
  if (json?.error?.message) return json.error.message;
  if (json?.message) return json.message;
  if (json?.error?.details?.fieldErrors) {
    const fieldErrors = json.error.details.fieldErrors;
    const messages = Object.entries(fieldErrors).flatMap(([field, errors]) =>
      Array.isArray(errors) ? errors.map((err) => `${field}: ${err}`) : []
    );
    if (messages.length > 0) return messages.join("; ");
  }
  if (json?.error?.details?.formErrors?.length > 0) {
    return json.error.details.formErrors.join("; ");
  }
  return `Request failed (${res.status})`;
}

export type ApiGetOptions = {
  signal?: AbortSignal;
  cacheTtlMs?: number;
  skipCache?: boolean;
};

const PUBLIC_CACHEABLE_PREFIXES = [
  "/marketplace-categories",
  "/category-hub",
  "/promotional-banners",
  "/marketplace/locations",
  "/compliance/legal-config",
];

function getDefaultCacheTtl(path: string): number {
  const pathname = path.split("?")[0].replace(/\/+$/, "") || "/";

  // Public reference/configuration data changes infrequently.
  if (pathname.startsWith("/marketplace-categories") || pathname.startsWith("/category-hub")) {
    return 5 * 60_000;
  }
  if (
    pathname.startsWith("/marketplace/locations") ||
    pathname.startsWith("/compliance/legal-config")
  ) {
    return 10 * 60_000;
  }
  if (pathname.startsWith("/promotional-banners")) {
    return 60_000;
  }

  // Volatile or user-action-sensitive data must always be fresh.
  if (
    /(^|\/)(notifications?|unread|messages?|conversations?|realtime|live|status|tracking)(\/|$)/i.test(pathname) ||
    /(^|\/)(payment|payments|earnings|wallet|refund|payout)(\/|$)/i.test(pathname)
  ) {
    return 0;
  }

  // Transactional workflow data: short cache, refreshed by mutations/realtime.
  if (
    /(^|\/)(orders?|purchase-orders?|samples?|rfqs?|quotations?|quality-checks?|qc-reports?)(\/|$)/i.test(pathname)
  ) {
    return 30_000;
  }

  // Product & catalog data: 45s cache for fast back/forward navigation.
  if (
    pathname.startsWith("/products") ||
    pathname.startsWith("/catalog") ||
    pathname.startsWith("/trendy-collections")
  ) {
    return 45_000;
  }

  // Other authenticated endpoints are not cached unless explicitly classified.
  return 0;
}

class ApiClient {
  private inflightGets = new Map<string, Promise<any>>();
  private responseCache = new Map<string, { data: any; expiresAt: number }>();

  private buildCacheKey(path: string): string {
    if (typeof window === "undefined") return `ssr:${path}`;
    if (PUBLIC_CACHEABLE_PREFIXES.some((p) => path.startsWith(p))) {
      return `public:${path}`;
    }
    const tokenKey = localStorage.getItem("sg_token") || "guest";
    const orgKey = localStorage.getItem("sg_membership") || "none";
    return `${tokenKey}:${orgKey}:${path}`;
  }

  getCached<T>(path: string): T | null {
    const key = this.buildCacheKey(path);
    const cached = this.responseCache.get(key);
    if (!cached) return null;
    if (cached.expiresAt <= Date.now()) {
      this.responseCache.delete(key);
      return null;
    }
    return cached.data as T;
  }

  invalidateCache(pathPrefix?: string): void {
    if (!pathPrefix) {
      this.responseCache.clear();
      return;
    }
    for (const key of this.responseCache.keys()) {
      const idx = key.indexOf(":/");
      const pathPart = idx >= 0 ? key.slice(idx + 1) : key;
      if (pathPart.startsWith(pathPrefix)) {
        this.responseCache.delete(key);
      }
    }
  }

  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("sg_token");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }
    return headers;
  }

  private async request(url: string, options: RequestInit): Promise<Response> {
    try {
      let response = await fetch(url, options);
      const requestHeaders = new Headers(options.headers);
      const hasAuthenticatedRequest = requestHeaders.has("Authorization");

      // Rotate an expired access token once before treating the session as expired.
      if (response.status === 401 && hasAuthenticatedRequest && typeof window !== "undefined" && !url.includes("/auth/refresh")) {
        const savedRefreshToken = localStorage.getItem("sg_refresh_token");
        if (savedRefreshToken) {
          try {
            const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ refreshToken: savedRefreshToken }),
            });
            const refreshPayload = await refreshResponse.json().catch(() => ({}));
            const session = refreshPayload?.data;
            if (refreshResponse.ok && session?.accessToken && session?.refreshToken) {
              localStorage.setItem("sg_token", session.accessToken);
              localStorage.setItem("sg_refresh_token", session.refreshToken);
              requestHeaders.set("Authorization", `Bearer ${session.accessToken}`);
              response = await fetch(url, { ...options, headers: requestHeaders });
            }
          } catch {
            // Fall through to the normal expired-session cleanup below.
          }
        }
      }

      // A 401 after refresh means the session is no longer valid.
      if (response.status === 401 && hasAuthenticatedRequest && typeof window !== "undefined") {
        this.invalidateCache();
        localStorage.removeItem("sg_token");
        localStorage.removeItem("sg_refresh_token");
        localStorage.removeItem("sg_user");
        localStorage.removeItem("sg_membership");
        window.dispatchEvent(new CustomEvent("sg_session_expired"));
        window.dispatchEvent(new CustomEvent("sg-cart-updated"));
        window.dispatchEvent(new CustomEvent("sg-wishlist-updated"));
        const isMobile = window.matchMedia("(max-width: 767px)").matches;
        if (isMobile) {
          // On Welcome screen (`/`), let WelcomeLanding stay on `/` cleanly like mobile-app SessionGate
          if (window.location.pathname !== "/login" && window.location.pathname !== "/") {
            const currentDest = `${window.location.pathname}${window.location.search}`;
            window.location.assign(
              `/login?session=expired&redirect=${encodeURIComponent(currentDest)}`
            );
          }
        } else if (window.location.pathname !== "/login") {
          window.location.assign("/login?session=expired");
        }
      }

      return response;
    } catch (err: any) {
      if (err instanceof TypeError || err?.name === "TypeError" || String(err?.message || "").includes("fetch")) {
        throw new Error(
          "Unable to reach STITCHGRID backend server. Please verify your connection or retry in a few moments."
        );
      }
      throw err;
    }
  }

  async get<T>(path: string, options?: ApiGetOptions): Promise<T> {
    const dedupeKey = this.buildCacheKey(path);
    const ttl = options?.skipCache ? 0 : (options?.cacheTtlMs ?? getDefaultCacheTtl(path));

    if (ttl > 0 && !options?.signal?.aborted) {
      const cached = this.responseCache.get(dedupeKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.data as T;
      }
      if (cached) this.responseCache.delete(dedupeKey);
    }

    if (!options?.signal) {
      const existing = this.inflightGets.get(dedupeKey);
      if (existing) {
        return existing as Promise<T>;
      }
    }

    const promise = (async () => {
      const res = await this.request(`${API_BASE_URL}${path}`, {
        method: "GET",
        headers: this.getHeaders(),
        signal: options?.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractErrorMessage(json, res));
      const data = json.data !== undefined ? json.data : json;
      // Abortable component requests are intentionally not cached: a cancelled
      // navigation must not populate the shared cache with an obsolete result.
      if (ttl > 0 && !options?.signal) {
        // Keep the in-memory cache bounded for long-lived browser sessions.
        if (this.responseCache.size >= 250) {
          const oldestKey = this.responseCache.keys().next().value;
          if (oldestKey) this.responseCache.delete(oldestKey);
        }
        this.responseCache.set(dedupeKey, { data, expiresAt: Date.now() + ttl });
      }
      return data;
    })().finally(() => {
      if (!options?.signal) {
        this.inflightGets.delete(dedupeKey);
      }
    });

    if (!options?.signal) {
      this.inflightGets.set(dedupeKey, promise);
    }
    return promise as Promise<T>;
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await this.request(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(extractErrorMessage(json, res));
    this.invalidateCache();
    return json.data !== undefined ? json.data : json;
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    const res = await this.request(`${API_BASE_URL}${path}`, {
      method: "PUT",
      headers: this.getHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(extractErrorMessage(json, res));
    this.invalidateCache();
    return json.data !== undefined ? json.data : json;
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    const res = await this.request(`${API_BASE_URL}${path}`, {
      method: "PATCH",
      headers: this.getHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(extractErrorMessage(json, res));
    this.invalidateCache();
    return json.data !== undefined ? json.data : json;
  }

  async delete<T>(path: string): Promise<T> {
    const res = await this.request(`${API_BASE_URL}${path}`, {
      method: "DELETE",
      headers: this.getHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(extractErrorMessage(json, res));
    this.invalidateCache();
    return json.data !== undefined ? json.data : json;
  }
}

export const api = new ApiClient();
