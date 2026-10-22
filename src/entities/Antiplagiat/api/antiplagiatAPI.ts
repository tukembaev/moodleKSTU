import axios from "axios";
import { API_HOST } from "shared/api/config";
import { attachAuthInterceptors } from "shared/lib/auth";
import { AntiplagiatCheck } from "entities/Course/model/types/course";
import {
  AntiplagiatCheckItem,
  GetAntiplagiatChecksParams,
} from "../model/antiplagiatTypes";

/** Отдельный axios-инстанс для /api/v1/antiplagiat/ */
const $api_antiplagiat = axios.create({
  withCredentials: true,
  baseURL: `${API_HOST}/api/v1/antiplagiat/`,
});
attachAuthInterceptors($api_antiplagiat);

export interface CheckFilePayload {
  media_id: string;
  user_id?: number | string;
}

/** Нормализовать ответ бэкенда: поддерживает как обычный массив,
 *  так и пагинированный ответ DRF { count, next, previous, results } */
function normalizePaginatedList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && Array.isArray((data as any).results)) {
    return (data as any).results as T[];
  }
  return [];
}

/** Получить все проверки антиплагиата (GET /api/v1/antiplagiat/checks/) */
export const getAntiplagiatChecks = async (
  params?: GetAntiplagiatChecksParams
): Promise<AntiplagiatCheckItem[]> => {
  const response = await $api_antiplagiat.get("checks/", {
    params,
  });
  return normalizePaginatedList<AntiplagiatCheckItem>(response.data);
};

/** Отправить файл на проверку в Антиплагиат вручную (POST /api/v1/antiplagiat/check-file/) */
export const checkAntiplagiatFile = async (
  payload: CheckFilePayload
): Promise<AntiplagiatCheck> => {
  const response = await $api_antiplagiat.post<AntiplagiatCheck>(
    "check-file/",
    payload
  );
  return response.data;
};

/** Обновить результаты проверки (опросить Антиплагиат) */
export const refreshAntiplagiatCheck = async (
  checkId: string
): Promise<AntiplagiatCheck> => {
  const response = await $api_antiplagiat.post<AntiplagiatCheck>(
    `checks/${checkId}/refresh/`
  );
  return response.data;
};

/** Повторить проверку при ошибке */
export const retryAntiplagiatCheck = async (
  checkId: string
): Promise<AntiplagiatCheck> => {
  const response = await $api_antiplagiat.post<AntiplagiatCheck>(
    `checks/${checkId}/retry/`
  );
  return response.data;
};

/** Прямой перезапуск проверки */
export const startAntiplagiatCheck = async (
  checkId: string
): Promise<AntiplagiatCheck> => {
  const response = await $api_antiplagiat.post<AntiplagiatCheck>(
    `checks/${checkId}/start/`
  );
  return response.data;
};

/** Преобразовать относительный URL (например /api/v1/...) в полный адрес */
export const resolveAntiplagiatUrl = (
  url: string | null | undefined
): string | null => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  const cleanBase = API_HOST.replace(/\/+$/, "");
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${cleanBase}${cleanPath}`;
};

/** Получить URL бланка справки (PDF) */
export const getCertificateUrl = (checkId: string): string =>
  `${API_HOST}/api/v1/antiplagiat/checks/${checkId}/certificate/`;
