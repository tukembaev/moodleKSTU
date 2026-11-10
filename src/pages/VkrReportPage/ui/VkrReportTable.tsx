import { useTranslation } from "react-i18next";
import {
  formatReportPercent,
  groupReportRows,
  reportBandLabel,
} from "../model/format";
import { VkrReport } from "../model/types";

interface VkrReportTableProps {
  report: VkrReport;
  periodLabel: string;
}

const th =
  "border border-foreground/80 bg-muted px-2 py-2 text-center text-[11px] font-semibold leading-tight sm:text-xs";
const td =
  "border border-foreground/80 px-2 py-1.5 align-top text-xs leading-snug sm:text-sm";

export function VkrReportTable({ report, periodLabel }: VkrReportTableProps) {
  const { t } = useTranslation();
  const sections = groupReportRows(report.rows);

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <h3 className="text-base font-semibold sm:text-lg">
          {t("Отчет по проведению проверки ВКР на наличие заимствований")}
        </h3>
        {report.institute && <p className="mt-1 text-sm">{report.institute}</p>}
        {report.direction && (
          <p className="text-sm">
            {t("Направление подготовки")}: {report.direction}
          </p>
        )}
        {report.profile && (
          <p className="text-sm">
            {t("Профиль")}: {report.profile}
          </p>
        )}
        {report.university && <p className="text-sm">{report.university}</p>}
        <p className="mt-1 text-sm text-muted-foreground">
          {t("Период")}: {periodLabel}
        </p>
      </div>

      {sections.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          {report.department_name}. {t("За выбранный период работ нет")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed border-collapse">
            <colgroup>
              <col className="w-12" />
              <col className="w-[16%]" />
              <col className="w-[18%]" />
              <col />
              <col className="w-[9%]" />
              <col className="w-[9%]" />
              <col className="w-[9%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2} className={th}>
                  №
                </th>
                <th rowSpan={2} className={th}>
                  {t("Ф.И.О. студента")}
                </th>
                <th rowSpan={2} className={th}>
                  {t("Ф.И.О. руководителя")}
                </th>
                <th rowSpan={2} className={th}>
                  {t("Тема выпускной квалификационной работы")}
                </th>
                <th colSpan={3} className={th}>
                  {t("Результат")}
                </th>
                <th rowSpan={2} className={th}>
                  {t("Примечание")}
                </th>
              </tr>
              <tr>
                <th className={th}>{t("Первоначальная %")}</th>
                <th className={th}>{t("Повторная %")}</th>
                <th className={th}>{t("По заявлению")}</th>
              </tr>
            </thead>
            <tbody>
              {sections.map((section, sectionIndex) => (
                <SectionRows
                  key={`${section.group ?? "all"}-${sectionIndex}`}
                  departmentName={report.department_name}
                  group={section.group}
                  rows={section.rows}
                  groupLabel={t("Группа")}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SectionRows({
  departmentName,
  group,
  rows,
  groupLabel,
}: {
  departmentName: string;
  group: string | null;
  rows: VkrReport["rows"];
  groupLabel: string;
}) {
  return (
    <>
      <tr>
        <td
          colSpan={8}
          className="border border-foreground/80 bg-muted/70 px-2 py-1.5 text-xs font-semibold sm:text-sm"
        >
          {reportBandLabel(departmentName, group, groupLabel)}
        </td>
      </tr>
      {rows.map((row, index) => (
        <tr key={`${group ?? "all"}-${index}-${row.student_name}`}>
          <td className={`${td} text-center`}>{index + 1}</td>
          <td className={td}>{row.student_name}</td>
          <td className={td}>{row.supervisor_name}</td>
          <td className={td}>{row.topic}</td>
          <td className={`${td} text-center whitespace-nowrap`}>
            {formatReportPercent(row.initial_percent)}
          </td>
          <td className={`${td} text-center whitespace-nowrap`}>
            {formatReportPercent(row.repeat_percent)}
          </td>
          <td className={`${td} text-center whitespace-nowrap`}>
            {formatReportPercent(row.on_request_percent)}
          </td>
          <td className={td}>{row.note}</td>
        </tr>
      ))}
    </>
  );
}
