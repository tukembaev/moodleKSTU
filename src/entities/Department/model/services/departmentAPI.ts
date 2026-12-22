import $api_edu from "shared/api/api_edu";
import i18n from "shared/config/i18n/i18n";
import {
  fallbackSpreadsheetFileName,
  filenameFromContentDisposition,
  saveBlobAsFile,
} from "shared/lib/downloadFile";
import {
  Department,
  DepartmentTeacher,
  DepartmentTeacherCourse,
} from "../types/department";

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.results)) return record.results as T[];
    if (Array.isArray(record.items)) return record.items as T[];
    if (Array.isArray(record.data)) return record.data as T[];
  }
  return [];
}

export const getDepartments = async (): Promise<Department[]> => {
  const response = await $api_edu.get("departments/");
  return unwrapList<Department>(response.data);
};

export const getDepartmentTeachers = async (
  organizationId: string
): Promise<DepartmentTeacher[]> => {
  const response = await $api_edu.get(
    `departments/${organizationId}/teachers/`
  );
  return unwrapList<DepartmentTeacher>(response.data);
};

export const getDepartmentTeacherCourses = async (
  organizationId: string,
  teacherId: number
): Promise<DepartmentTeacherCourse[]> => {
  const response = await $api_edu.get(
    `departments/${organizationId}/teachers/${teacherId}/courses/`
  );
  return unwrapList<DepartmentTeacherCourse>(response.data);
};

export const exportDepartmentFillReport = async (): Promise<void> => {
  const response = await $api_edu.get("departments/export/", {
    responseType: "blob",
    headers: {
      Accept:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream, */*",
    },
  });
  const blob = response.data as Blob;
  const mime = blob.type || "";
  if (mime.includes("json") || mime.includes("text/html")) {
    const text = await blob.text();
    let message = i18n.t("Не удалось скачать отчёт");
    try {
      const parsed = JSON.parse(text) as { detail?: unknown };
      if (typeof parsed.detail === "string" && parsed.detail.trim()) {
        message = parsed.detail.trim();
      }
    } catch {
      // keep fallback
    }
    throw new Error(message);
  }
  const disposition =
    typeof response.headers.get === "function"
      ? response.headers.get("content-disposition")
      : response.headers["content-disposition"];
  const fileName = filenameFromContentDisposition(
    disposition,
    fallbackSpreadsheetFileName("Заполняемость_кафедр")
  );
  saveBlobAsFile(blob, fileName);
};
