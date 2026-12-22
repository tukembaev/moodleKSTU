export interface BugReportPerson {
  full_name: string;
  created_at: string;
  last_seen_at: string;
}

export interface BugReportListItem {
  id: string;
  full_name: string;
  created_at: string;
  last_seen_at?: string;
  method: string;
  path: string;
  status_code: number | null;
  is_read: boolean;
  people_count?: number;
  people?: BugReportPerson[];
}

export interface BugReportDetail extends BugReportListItem {
  page_url: string;
  request_body: unknown;
  response_body: unknown;
  request_headers: Record<string, unknown>;
  response_headers: Record<string, unknown>;
  error_message: string;
}

export interface BugReportPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: BugReportListItem[];
}

export function reportPeopleNames(report: BugReportListItem): string {
  const names = (report.people ?? [])
    .map((person) => person.full_name)
    .filter(Boolean);
  if (names.length > 0) return names.join(", ");
  return report.full_name || "";
}

export function reportPeopleCount(report: BugReportListItem): number {
  if (typeof report.people_count === "number" && report.people_count > 0) {
    return report.people_count;
  }
  if (report.people && report.people.length > 0) return report.people.length;
  return report.full_name ? 1 : 0;
}

export function reportWhen(report: BugReportListItem): string {
  return report.last_seen_at || report.created_at;
}
