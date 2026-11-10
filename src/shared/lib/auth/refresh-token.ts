import axios from "axios";
import { API_USERS_SERVICE_URL } from "shared/api/config";
import { getRefreshCsrfToken, StoredUser } from "./auth-storage";
import { persistAuthSession } from "./parse-auth-login";

let refreshPromise: Promise<StoredUser> | null = null;
let lastRefresh: { at: number; user: StoredUser } | null = null;
let pageUnloading = false;

/** Second refresh right after a successful one reuses the rotated token and the server wipes cookies. */
const REFRESH_COOLDOWN_MS = 5000;

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    pageUnloading = true;
  });
  window.addEventListener("pageshow", () => {
    pageUnloading = false;
  });
}

export function isPageUnloading() {
  return pageUnloading;
}

async function doRefresh(): Promise<StoredUser> {
  const csrf = getRefreshCsrfToken();
  const response = await axios.post(
    `${API_USERS_SERVICE_URL}users/refresh`,
    "",
    {
      withCredentials: true,
      headers: csrf
        ? {
            "X-CSRF-TOKEN": csrf,
            "x-csrf-token": csrf,
          }
        : undefined,
    }
  );

  return persistAuthSession(response.data as StoredUser).user;
}

/**
 * Single-flight refresh. A reload with DevTools open (StrictMode + no cache)
 * used to fire a second refresh after the token was already rotated; the
 * server treats that as reuse and clears the auth cookies.
 */
export function refreshSession(): Promise<StoredUser> {
  if (refreshPromise) return refreshPromise;
  if (lastRefresh && Date.now() - lastRefresh.at < REFRESH_COOLDOWN_MS) {
    return Promise.resolve(lastRefresh.user);
  }
  refreshPromise = doRefresh()
    .then((user) => {
      lastRefresh = { at: Date.now(), user };
      return user;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}
