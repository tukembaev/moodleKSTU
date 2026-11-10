/** Строка отчёта. Колонки «Комиссионно» в бланке нет. */
export interface VkrReportRow {
  group: string | null;
  student_name: string;
  supervisor_name: string;
  topic: string;
  initial_percent: number | null;
  repeat_percent: number | null;
  on_request_percent: number | null;
  note: string;
}

export interface VkrReport {
  university: string | null;
  institute: string | null;
  direction: string | null;
  profile: string | null;
  department_name: string;
  rows: VkrReportRow[];
}

export interface VkrReportQuery {
  organizationId: string;
  dateFrom: string;
  dateTo: string;
  departmentName: string;
}
