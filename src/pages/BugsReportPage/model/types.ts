export interface BugReportListItem {
  id: string;
  full_name: string;
  created_at: string;
  method: string;
  path: string;
  status_code: number | null;
  is_read: boolean;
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
