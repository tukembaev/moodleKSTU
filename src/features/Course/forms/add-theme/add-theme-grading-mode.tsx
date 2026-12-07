import { Control, Controller, FieldValues, Path } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FieldLabel } from "shared/components/FieldLabel";
import { Button } from "shared/shadcn/ui/button";
import type { ThemeGradingMode } from "entities/Course/model/types/course";
import { GRADING_MODE_OPTIONS } from "./add-theme-constants";

interface GradingModeSelectorProps {
  value?: ThemeGradingMode;
  onChange: (value: ThemeGradingMode) => void;
}

export const GradingModeSelector = ({
  value,
  onChange,
}: GradingModeSelectorProps) => {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {GRADING_MODE_OPTIONS.map((option) => (
        <Button
          key={option.value}
          type="button"
          variant={value === option.value ? "default" : "outline"}
          onClick={() => onChange(option.value)}
        >
          {t(option.label)}
        </Button>
      ))}
    </div>
  );
};

export const AutoFailAfterDeadline = ({
  value,
  onChange,
  gradingMode,
  hasDeadline,
}: {
  value?: boolean;
  onChange: (value: boolean) => void;
  gradingMode?: ThemeGradingMode;
  hasDeadline: boolean;
}) => {
  const { t } = useTranslation();
  if (gradingMode !== "pass_fail" && gradingMode !== "points") return null;
  const enabled = Boolean(value);
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel>{t("После дедлайна без сдачи")}</FieldLabel>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          type="button"
          variant={enabled ? "default" : "outline"}
          onClick={() => onChange(true)}
        >
          {t("Ставить автоматически")}
        </Button>
        <Button
          type="button"
          variant={!enabled ? "default" : "outline"}
          onClick={() => onChange(false)}
        >
          {t("Не ставить")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {gradingMode === "pass_fail"
          ? t("Если дедлайн прошёл и студент не сдал, поставить незачёт и отметить, что он не сдал вовремя.")
          : t("Если дедлайн прошёл и студент не сдал, поставить 0 баллов и отметить, что он не сдал вовремя.")}
      </p>
      {!hasDeadline ? (
        <p className="text-xs text-muted-foreground">
          {t("Без дедлайна это правило не срабатывает.")}
        </p>
      ) : null}
    </div>
  );
};

interface AddThemeGradingModeProps<T extends FieldValues> {
  control: Control<T>;
  error?: string;
}

export const AddThemeGradingMode = <T extends FieldValues>({
  control,
  error,
}: AddThemeGradingModeProps<T>) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor="grading_mode">{t("Режим оценивания")}</FieldLabel>
      <Controller
        name={"grading_mode" as Path<T>}
        control={control}
        rules={{ required: t("Выберите режим оценивания") as string }}
        render={({ field }) => (
          <GradingModeSelector
            value={field.value as ThemeGradingMode | undefined}
            onChange={field.onChange}
          />
        )}
      />
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  );
};
