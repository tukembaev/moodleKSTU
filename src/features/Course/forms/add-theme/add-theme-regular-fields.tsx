import { UseFormRegister, FieldErrors, Control, Controller, UseFormSetValue, UseFormWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FieldLabel } from "shared/components/FieldLabel";
import { Input } from "shared/shadcn/ui/input";
import { Textarea } from "shared/shadcn/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "shared/shadcn/ui/select";
import { CreateThemePayload } from "../../model/types/course_payload";
import { requiredField } from "shared/lib/onFormInvalid";
import { ThemeDateRangeField } from "../theme-date-range-field";
import { Button } from "shared/shadcn/ui/button";
import { AddThemeGradingMode } from "./add-theme-grading-mode";

interface AddThemeRegularFieldsProps {
  register: UseFormRegister<CreateThemePayload>;
  errors: FieldErrors<CreateThemePayload>;
  isTestType: boolean;
  control: Control<CreateThemePayload>;
  canReceivePoints: boolean;
  isAutoFilled?: boolean;
  setValue: UseFormSetValue<CreateThemePayload>;
  watch: UseFormWatch<CreateThemePayload>;
  isCustomDescription?: boolean;
  onEnableCustomDescription?: () => void;
  onRestoreTemplateDescription?: () => void;
}

export const AddThemeRegularFields = ({
  register,
  errors,
  control,
  canReceivePoints,
  isAutoFilled = false,
  setValue,
  watch,
  isCustomDescription = false,
  onEnableCustomDescription,
  onRestoreTemplateDescription,
}: AddThemeRegularFieldsProps) => {
  const { t } = useTranslation();
  const gradingMode = watch("grading_mode");

  if (isAutoFilled) {
    return null;
  }

  return (
    <>
      {canReceivePoints && (
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="week">
          {t("Неделя")}
        </FieldLabel>
        <Controller
          name="week"
          control={control}
          rules={requiredField(t("Выберите неделю"))}
          render={({ field }) => (
            <Select
              onValueChange={(value) => field.onChange(parseInt(value, 10))}
              value={field.value ? String(field.value) : undefined}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("Выберите неделю")} />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 16 }, (_, i) => i + 1).map((week) => (
                  <SelectItem key={week} value={week.toString()}>
                    {t("Неделя {{week}}", { week })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.week && (
          <span className="text-xs text-red-500">{t("Выберите неделю")}</span>
        )}
      </div>
      )}

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="title">
          {t("Название")}
        </FieldLabel>
        <Textarea
          placeholder={t("Введите название")}
          className="resize-none break-words w-full max-w-full"
          style={{ wordBreak: "break-word", overflowWrap: "break-word" }}
          {...register("title", requiredField(t("Заполните название")))}
        />
        {errors.title && (
          <span className="text-xs text-red-500">{t("Название обязательно")}</span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="description">{t("Описание")}</FieldLabel>
          {canReceivePoints &&
            (isCustomDescription ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRestoreTemplateDescription}
              >
                {t("Вернуть шаблон")}
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onEnableCustomDescription}
              >
                {t("Написать вручную")}
              </Button>
            ))}
        </div>
        <Textarea
          placeholder={t("Введите описание")}
          className="resize-none break-words w-full max-w-full read-only:cursor-not-allowed read-only:opacity-60"
          style={{ wordBreak: "break-word", overflowWrap: "break-word" }}
          readOnly={canReceivePoints && !isCustomDescription}
          {...register(
            "description",
            canReceivePoints ? {} : requiredField(t("Заполните описание"))
          )}
          rows={4}
        />
        {errors.description && (
          <span className="text-xs text-red-500">{t("Описание обязательно")}</span>
        )}
      </div>

      {canReceivePoints && (
        <AddThemeGradingMode
          control={control}
          error={errors.grading_mode ? t("Выберите режим оценивания") : undefined}
        />
      )}

      {canReceivePoints && gradingMode === "points" && (
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="max_points">
          {t("Макс. баллы")}
        </FieldLabel>
        <Input
          type="number"
          min={1}
          step={1}
          placeholder={t("Введите баллы")}
          {...register("max_points", {
            required: t("Укажите количество баллов"),
            valueAsNumber: true,
            validate: (value) =>
              (typeof value === "number" && Number.isFinite(value) && value >= 1) ||
              t("Баллы должны быть не меньше 1"),
          })}
        />
        {errors.max_points && (
          <span className="text-xs text-red-500">
            {errors.max_points.message || t("Укажите количество баллов")}
          </span>
        )}
      </div>
      )}

      <ThemeDateRangeField
        openingDate={watch("opening_date")}
        deadline={watch("deadline")}
        onChange={({ opening_date, deadline }) => {
          setValue("opening_date", opening_date, { shouldDirty: true });
          setValue("deadline", deadline, { shouldDirty: true });
        }}
      />
    </>
  );
};
