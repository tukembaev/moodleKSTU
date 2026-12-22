import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";
import { API_EDU_URL } from "shared/api/config";
import { attachAuthRequestInterceptor } from "./axios-request-auth";
import { isPageUnloading } from "./refresh-token";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const SENSITIVE = /password|token|authorization|cookie|csrf/i;
const reportedErrors = new WeakSet<object>();

const bugReportClient = axios.create({
  baseURL: API_EDU_URL,
  withCredentials: true,
});
attachAuthRequestInterceptor(bugReportClient);

function isSensitive(key: string): boolean {
  return SENSITIVE.test(key);
}

function requestUrl(config?: InternalAxiosRequestConfig): string {
  if (!config) return "";
  const url = config.url || "";
  const base = config.baseURL || "";
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost";
  try {
    const baseAbsolute = new URL(base || "/", origin);
    return new URL(url, baseAbsolute).href;
  } catch {
    return `${base}${url}`;
  }
}

function toPath(url: string): string {
  try {
    const parsed = new URL(url, typeof window !== "undefined" ? window.location.origin : "http://localhost");
    const query = parsed.search
      .slice(1)
      .split("&")
      .filter((pair) => {
        if (!pair) return false;
        const rawKey = pair.split("=")[0] || "";
        try {
          return !isSensitive(decodeURIComponent(rawKey));
        } catch {
          return !isSensitive(rawKey);
        }
      })
      .join("&");
    return `${parsed.pathname}${query ? `?${query}` : ""}`.slice(0, 2000);
  } catch {
    return url.slice(0, 2000);
  }
}

function isSkippedUrl(url: string): boolean {
  return (
    /bug-reports\/?/.test(url) ||
    /users\/auth(\/|$)/.test(url) ||
    /users\/refresh\/?/.test(url) ||
    /users\/me\/password/.test(url) ||
    /forgot-password/.test(url)
  );
}

function sanitizeValue(value: unknown): unknown {
  if (typeof File !== "undefined" && value instanceof File) {
    return { name: value.name, size: value.size, type: value.type };
  }
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return { size: value.size, type: value.type };
  }
  if (typeof FormData !== "undefined" && value instanceof FormData) {
    const body: Record<string, unknown> = {};
    value.forEach((item, key) => {
      if (isSensitive(key)) return;
      const next = sanitizeValue(item);
      const current = body[key];
      if (current === undefined) {
        body[key] = next;
      } else if (Array.isArray(current)) {
        current.push(next);
      } else {
        body[key] = [current, next];
      }
    });
    return body;
  }
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    const body: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (isSensitive(key)) continue;
      body[key] = sanitizeValue(item);
    }
    return body;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return sanitizeValue(JSON.parse(trimmed));
      } catch {
        return value;
      }
    }
  }
  return value;
}

function pickHeaders(headers: unknown): Record<string, string> {
  if (!headers) return {};
  const source =
    headers instanceof AxiosHeaders
      ? headers.toJSON()
      : (headers as Record<string, unknown>);
  const picked: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value == null || isSensitive(key)) continue;
    picked[key] = String(value).slice(0, 500);
  }
  return picked;
}

function firstErrorString(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (Array.isArray(value) && value.length > 0) return firstErrorString(value[0]);
  return "";
}

function responseDetail(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const record = data as Record<string, unknown>;
  const detail = firstErrorString(record.detail);
  if (detail) return detail;
  const message = firstErrorString(record.message) || firstErrorString(record.error);
  if (message) return message;
  const firstKey = Object.keys(record)[0];
  return firstKey ? firstErrorString(record[firstKey]) : "";
}

export async function reportApiError(error: AxiosError): Promise<void> {
  if (reportedErrors.has(error)) return;
  reportedErrors.add(error);

  if (isPageUnloading() || axios.isCancel(error) || error.code === "ERR_CANCELED") {
    return;
  }
  const config = error.config;
  const method = (config?.method || "").toUpperCase();
  if (!WRITE_METHODS.has(method)) return;

  const url = requestUrl(config);
  if (!url || isSkippedUrl(url)) return;

  const status = error.response?.status;
  // status 0 — обрыв сети, ответа не было. Его тоже пишем.
  if (status != null && status !== 0 && status < 400) return;

  const detail = responseDetail(error.response?.data);
  if (detail) {
    error.message = detail;
  }

  try {
    await bugReportClient.post("bug-reports/", {
      method,
      path: toPath(url),
      status_code: status != null && status >= 400 ? status : null,
      page_url: typeof window !== "undefined" ? window.location.href.slice(0, 2000) : "",
      request_body: sanitizeValue(config?.data) ?? null,
      response_body: sanitizeValue(error.response?.data) ?? null,
      request_headers: pickHeaders(config?.headers),
      response_headers: pickHeaders(error.response?.headers),
      error_message: (error.message || "").slice(0, 2000),
    });
  } catch {
    // Отчёт не должен мешать исходной ошибке на экране.
  }
}

/** Ставится после refresh: axios вызывает response-перехватчики в порядке регистрации. */
export function attachBugReportInterceptor(instance: AxiosInstance) {
  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      void reportApiError(error);
      return Promise.reject(error);
    }
  );
}
