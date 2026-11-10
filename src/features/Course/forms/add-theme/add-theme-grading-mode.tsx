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
