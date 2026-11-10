import { VkrReportRow } from "./types";

export interface VkrReportSection {
  group: string | null;
  rows: VkrReportRow[];
}

export function formatReportPercent(value: number | null): string {
  if (value == null) return "—";
  const formatted = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${formatted} %`;
}

/** Соседние строки с одной группой склеиваются в секцию бланка. */
export function groupReportRows(rows: VkrReportRow[]): VkrReportSection[] {
  const sections: VkrReportSection[] = [];

  for (const row of rows) {
    const group = row.group;
    const last = sections[sections.length - 1];
    if (!last || last.group !== group) {
      sections.push({ group, rows: [row] });
      continue;
    }
    last.rows.push(row);
  }

  return sections;
}

export function reportBandLabel(
  departmentName: string,
  group: string | null,
  groupLabel: string
): string {
  if (!group) return departmentName;
  return `${departmentName}    ${groupLabel} ${group}`;
}
