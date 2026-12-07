import type { ThemeGradingMode } from "entities/Course/model/types/course";

export interface CreateCoursePayload {
    discipline_name: string;
    organization_id: string;
    organization_name: string;
  }

  export interface FinishCourseFormPayload {
    course_id: string;
    status: boolean;
    points?: number;
    reason?: string;
    user_id: number;
  }
  
  
  export interface FinishCoursePayload {
    course_id: string;
    status: boolean;
    user_id: number;
  }
  
  export interface ExtraPointPayload {
    course?: string;
    points?: number;
    reason?: string;
    user_id?:number;
  }

  export interface CreateFAQPayload {
    question: string;
    theme: string;
    answer: string;
  }

  export interface UploadMaterialPayload {
    description: string;
    url: string;
    file: FileList;
    course_detail: string;
  }

  export interface CreateTextMaterialPayload {
    course_detail: string;
    description: string;
    content: string;
  }

  export interface UpdateTextMaterialPayload {
    description: string;
    content: string;
  }
  export interface UploadAnswerPayload {
    task: string;      // Идентификатор курса
    list_files?: File[];        // Массив файлов, если отправляются через форму
  }

  export interface editDetailPayload {
    discipline_name?: string;
    category?: string;
    audience?: string;
    requirements?: string;
    description?: string;
    organization_id?: string;
    organization_name?: string;
    archive?: boolean;
  }


  export interface editPermissionPayload {
    locked: boolean;
    users?: number[];
    groups?: string[];
  }

  export interface SetCourseAccessPayload {
    locked: boolean;
    users?: number[];
  }

  export interface SetCourseAccessResponse {
    course_id: string;
    locked: boolean;
    applied_to_all_students: boolean;
    users: number[];
    themes_updated: number;
    students_updated: number;
  }


  
  export interface RateAnswerPayload {
    points?: number;
    passed?: boolean;
    comment?: string | null;
    answer?: string;
    result?: string;
    questionId?: string;
    user?: number;
    task?: string;
  }
  export interface CreateThemePayload {
      course?: string;
    week?: number;
    title?: string;
    type_less: string;
    max_points?: number;
    grading_mode?: ThemeGradingMode;
    description_is_custom?: boolean;
    deadline?: string | number | null;
    opening_date?: string | number | null;
    locked: boolean;
    open_date?: string | number | null;
    auto_fail_after_deadline?: boolean;
    description?: string;
    test_id?: string;
  }

  export interface EditThemePayload {
    title?: string;
    week?: number;
    type_less?: string;
    max_points?: number;
    grading_mode?: ThemeGradingMode;
    description_is_custom?: boolean;
    deadline?: string | number | null;
    opening_date?: string | number | null;
    locked?: boolean;
    open_date?: string | number | null;
    auto_fail_after_deadline?: boolean;
    description?: string;
  }

  export interface CourseStreamItemPayload {
    title: string;
    stream: string;
  }

  export interface BindCourseStreamsPayload {
    course: string;
    title: string;
    streams: CourseStreamItemPayload[];
  }

  export interface CreateCourseStudentGroupPayload {
    name: string;
    user_ids: number[];
    color?: string;
  }

  export interface EditCourseStudentGroupPayload {
    name?: string;
    user_ids?: number[];
    color?: string;
  }
  