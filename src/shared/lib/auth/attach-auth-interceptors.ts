import { AxiosInstance } from "axios";
import { attachAuthRequestInterceptor } from "./axios-request-auth";
import { attachRefreshInterceptor } from "./axios-auth-refresh";
import { attachBugReportInterceptor } from "./report-api-error";

/** withCredentials + profile context + CSRF + 401 refresh + отчёт об ошибке записи */
export function attachAuthInterceptors(instance: AxiosInstance) {
  attachAuthRequestInterceptor(instance);
  // Refresh раньше отчёта: восстановленный 401 не попадает в таблицу.
  attachRefreshInterceptor(instance);
  attachBugReportInterceptor(instance);
}
