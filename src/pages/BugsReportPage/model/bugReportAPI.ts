import $api_edu from "shared/api/api_edu";
import { BugReportDetail, BugReportPage } from "./types";

export async function getBugReports(params: {
  q?: string;
  page?: number;
}): Promise<BugReportPage> {
  const response = await $api_edu.get<BugReportPage>("bug-reports/", {
    params: {
      q: params.q || undefined,
      page: params.page && params.page > 1 ? params.page : undefined,
    },
  });
  return response.data;
}

export async function getBugReport(id: string): Promise<BugReportDetail> {
  const response = await $api_edu.get<BugReportDetail>(`bug-reports/${id}/`);
  return response.data;
}

export async function markBugReportRead(id: string): Promise<void> {
  await $api_edu.patch(`bug-reports/${id}/`, { is_read: true });
}

export async function deleteBugReport(id: string): Promise<void> {
  await $api_edu.delete(`bug-reports/${id}/`);
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index;
      index += 1;
      results[current] = await fn(items[current]);
    }
  });
  await Promise.all(workers);
  return results;
}

/** Все страницы списка и детали каждой записи. Нужно для выгрузки в файл. */
export async function getAllBugReportDetails(): Promise<BugReportDetail[]> {
  const list: BugReportPage["results"] = [];
  for (let page = 1; page <= 500; page += 1) {
    const data = await getBugReports({ page });
    list.push(...data.results);
    if (!data.next || data.results.length === 0) break;
  }

  return mapPool(list, 6, async (item) => {
    try {
      return await getBugReport(item.id);
    } catch {
      return {
        ...item,
        page_url: "",
        request_body: null,
        response_body: null,
        request_headers: {},
        response_headers: {},
        error_message: "",
        people_count: item.people_count ?? 1,
        people: item.people ?? [],
      };
    }
  });
}
