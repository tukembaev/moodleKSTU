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
