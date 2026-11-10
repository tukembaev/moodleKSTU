import { FC } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "shared/lib/utils";
import { resolveGradingMode } from "features/Course/forms/add-theme/add-theme-constants";
import type { ThemeGradingMode } from "entities/Course/model/types/course";

interface ThemeResultLabelProps {
  gradingMode?: ThemeGradingMode | null;
  maxPoints?: number | null;
  result?: string | number | null;
  passed?: boolean | null;
  /** Работа сдана студентом (для "На проверке"). По умолчанию true. */
  submitted?: boolean;
  className?: string;
}

export const ThemeResultLabel: FC<ThemeResultLabelProps> = ({
  gradingMode,
  maxPoints,
  result,
  passed = null,
  submitted = true,
  className,
}) => {
  const { t } = useTranslation();
  const mode = resolveGradingMode({
    grading_mode: gradingMode,
    max_points: maxPoints,
  });

  if (mode === "none") return null;

  if (mode === "pass_fail") {
    if (passed === true) {
      return (
        <span className={cn("text-green-600", className)}>{t("Зачтено")}</span>
      );
    }
    if (passed === false) {
      return (
        <span className={cn("text-red-600", className)}>{t("Не зачтено")}</span>
      );
    }
    return (
      <span className={cn("text-muted-foreground", className)}>
        {submitted ? t("На проверке") : t("Не сдано")}
      </span>
    );
  }

  const shown = result === null || result === undefined || result === "—" ? 0 : result;
  return (
    <span className={className}>
      {shown}/{maxPoints ?? 0}
    </span>
  );
};
