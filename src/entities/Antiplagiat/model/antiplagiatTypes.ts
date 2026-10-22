import { AntiplagiatStatus } from "entities/Course/model/types/course";

export type { AntiplagiatStatus };

export interface AntiplagiatStudent {
  id: number;
  fullname: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  email: string;
  avatar?: string | null;
  group?: string | null;
}

export interface AntiplagiatFileInfo {
  id: string;
  file_name: string;
  file_url: string;
  file_type?: string;
  created_at?: string;
}

export interface AntiplagiatTaskInfo {
  task_id: string;
  task_title: string;
  course_id?: string;
  course_title?: string;
  organization?: string;
}

export interface AntiplagiatReportLinks {
  full_editable?: string | null;
  full_readonly?: string | null;
  short?: string | null;
  summary?: string | null;
}

export interface AntiplagiatCheckItem {
  id: string;
  doc_id: number | null;
  status: AntiplagiatStatus;
  status_display: string;
  student: AntiplagiatStudent;
  file_info: AntiplagiatFileInfo;
  task_info?: AntiplagiatTaskInfo | null;
  originality_percent: string | null;
  plagiarism_percent: string | null;
  legal_percent: string | null;
  self_cite_percent: string | null;
  is_suspicious: boolean;
  fail_details: string | null;
  score_ai?: string | number | null;
  report_links: AntiplagiatReportLinks | null;
  pdf_report_url: string | null;
  certificate_url: string | null;
  can_refresh: boolean;
  can_retry: boolean;
  ready_time?: string | null;
  last_checked_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface GetAntiplagiatChecksParams {
  status?: AntiplagiatStatus | string;
  user_id?: number | string;
  task_id?: string;
}
