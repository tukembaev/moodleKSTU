import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { isPageUnloading, refreshSession } from "./refresh-token";
import { performLogout } from "./logout";

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

function isAuthEndpoint(config?: InternalAxiosRequestConfig): boolean {
  if (!config) return false;
  const url = `${config.baseURL || ""}${config.url || ""}`;
  return (
    /users\/auth(\/google|\/logout|\/context|\/contexts)?\/?$/.test(url) ||
    /users\/refresh\/?$/.test(url) ||
    /forgot-password/.test(url)
  );
}

export function attachRefreshInterceptor(instance: AxiosInstance) {
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const original = error.config as RetriableConfig | undefined;
      const status = error.response?.status;

      if (
        status !== 401 ||
        !original ||
        original._retry ||
        isAuthEndpoint(original)
      ) {
        return Promise.reject(error);
      }

      original._retry = true;

      try {
        await refreshSession();
        original.withCredentials = true;
        return instance.request(original);
      } catch (refreshError) {
        const status = axios.isAxiosError(refreshError)
          ? refreshError.response?.status
          : undefined;
        // Logout endpoint answers with Set-Cookie that deletes the session.
        // Aborted reloads (DevTools open, "Disable cache") and network errors
        // must not hit it — only an explicit rejection of the refresh token.
        if (!isPageUnloading() && (status === 401 || status === 403)) {
          await performLogout({ redirect: true });
        }
        return Promise.reject(refreshError);
      }
    }
  );
}
