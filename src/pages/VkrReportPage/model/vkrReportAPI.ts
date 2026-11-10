import { $api_edu } from "shared/api/api_edu";
import { VkrReport, VkrReportQuery, VkrReportRow } from "./types";

/**
 * Отчёт по ВКР нигде не сохраняется.
 *
 * GET /api/v1/edu/reports/vkr/
 *   ?organization_id=<uuid кафедры из users/me.employee_profile.employments>
 *   &date_from=YYYY-MM-DD
 *   &date_to=YYYY-MM-DD
 *
 * Оба конца периода включительно. Дата — дата проверки на заимствования.
 * Ответ не кэшировать: Cache-Control: no-store.
 * Метод только читает данные и ничего не создаёт.
 *
 * 200:
 * {
 *   university: string | null,
 *   institute: string | null,
 *   direction: string | null,
 *   profile: string | null,
 *   department_name: string, // полная подпись, например «Кафедра „…“»
 *   rows: [{
 *     group: string | null,          // учебная группа, «ИСТ-1-20-2ф»
 *     student_name: string,
 *     supervisor_name: string,       // степень, должность и ФИО одной строкой
 *     topic: string,
 *     initial_percent: number | null,    // первоначальная проверка
 *     repeat_percent: number | null,     // повторная
 *     on_request_percent: number | null, // по заявлению
 *     note: string
 *   }]
 * }
 *
 * Колонки «Комиссионно» нет. Строки уже отсортированы: группа, затем ФИО.
 * Пустой период — 200 и rows: [].
 * 400 — неверный период или кафедра, 403 — нет права it:department.
 */
export async function getVkrReport(query: VkrReportQuery): Promise<VkrReport> {
  const response = await $api_edu.get("reports/vkr/", {
    params: {
      organization_id: query.organizationId,
      date_from: query.dateFrom,
      date_to: query.dateTo,
    },
    headers: { "Cache-Control": "no-store" },
  });

  return normalizeReport(response.data, query.departmentName);
}

function normalizeReport(data: unknown, departmentName: string): VkrReport {
  if (!data || typeof data !== "object" || !Array.isArray((data as { rows?: unknown }).rows)) {
    throw new Error("INVALID_REPORT");
  }

  const payload = data as Record<string, unknown>;
  const rows = payload.rows as unknown[];

  return {
    university: optionalText(payload.university),
    institute: optionalText(payload.institute),
    direction: optionalText(payload.direction),
    profile: optionalText(payload.profile),
    department_name: optionalText(payload.department_name) || departmentName,
    rows: rows.map(asRow).filter((row): row is VkrReportRow => row !== null),
  };
}

function asRow(value: unknown): VkrReportRow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const studentName = text(row.student_name);
  if (!studentName) return null;

  return {
    group: optionalText(row.group),
    student_name: studentName,
    supervisor_name: text(row.supervisor_name),
    topic: text(row.topic),
    initial_percent: parsePercent(row.initial_percent),
    repeat_percent: parsePercent(row.repeat_percent),
    on_request_percent: parsePercent(row.on_request_percent),
    note: text(row.note),
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(value: unknown): string | null {
  return text(value) || null;
}

function parsePercent(value: unknown): number | null {
  if (value == null || value === "" || value === "-" || value === "—") return null;
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.replace("%", "").replace(/\s/g, "").replace(",", "."))
        : NaN;
  return Number.isFinite(numeric) ? numeric : null;
}
