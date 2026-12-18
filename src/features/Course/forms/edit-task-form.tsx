import { useForm } from "react-hook-form";
import { Button } from "shared/shadcn/ui/button";
import { Input } from "shared/shadcn/ui/input";
import { FieldLabel } from "shared/components/FieldLabel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "shared/shadcn/ui/select";
import { ThemeTypeSelectItems } from "./add-theme/add-theme-type-select";
import { useHasAntiplagiatPermission } from "entities/User";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "shared/shadcn/ui/dialog";
import { Textarea } from "shared/shadcn/ui/textarea";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import {
  isGradableThemeType,
  resolveGradingMode,
  resolveThemeTypeLabel,
} from "./add-theme/add-theme-constants";
import { AutoFailAfterDeadline, GradingModeSelector } from "./add-theme/add-theme-grading-mode";
import type { ThemeGradingMode } from "entities/Course/model/types/course";
import { onFormInvalid, requiredField } from "shared/lib/onFormInvalid";
import { ThemeDateRangeField } from "./theme-date-range-field";
import { THEME_TITLE_MAX_LENGTH } from "./add-theme/add-theme-constants";

interface EditTaskFormData {
  week: string;
  title: string;
  max_points: number;
  grading_mode?: ThemeGradingMode;
  description: string;
  type_less: string;
  opening_date: number | null;
  deadline: number | null;
  auto_fail_after_deadline: boolean;
}

interface EditTaskFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskData?: {
    id: string;
    week: string;
    title: string;
    max_points: number;
    grading_mode?: ThemeGradingMode;
    description?: string;
    type_less: string;
    deadline?: string | number | null;
    locked?: boolean;
    open_date?: string | number | null;
    opening_date?: string | number | null;
    auto_fail_after_deadline?: boolean;
  };
}

const toTypeLabel = (value: string) => resolveThemeTypeLabel(value);

const toTimestamp = (value?: string | number | null) => {
  if (value == null || value === "") return undefined;
  if (typeof value === "number") {
    return Number.isNaN(value) ? undefined : value < 1e12 ? value * 1000 : value;
  }
  if (/^\d+$/.test(value.trim())) {
    const numeric = Number(value);
    return numeric < 1e12 ? numeric * 1000 : numeric;
  }
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? undefined : parsed;
};

export const EditTaskForm = ({
  open,
  onOpenChange,
  taskData,
}: EditTaskFormProps) => {
  const { t } = useTranslation();
  const { hasAccess: hasAntiplag } = useHasAntiplagiatPermission();
  const { mutate: editTheme, isPending } = courseQueries.edit_theme();
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
    unregister,
  } = useForm<EditTaskFormData>({
    defaultValues: {
      opening_date: null,
      deadline: null,
      auto_fail_after_deadline: false,
    },
  });

  const selectedWeek = watch("week");
  const selectedType = watch("type_less");
  const canReceivePoints = isGradableThemeType(selectedType);
  const gradingMode = watch("grading_mode");

  useEffect(() => {
    register("type_less", requiredField(t("Выберите тип занятия")));
  }, [register, t]);

  useEffect(() => {
    if (!canReceivePoints) {
      unregister("max_points");
      unregister("week");
      unregister("grading_mode");
      return;
    }
    register("grading_mode", requiredField(t("Выберите режим оценивания")));
    register("week", requiredField(t("Выберите неделю")));
  }, [canReceivePoints, register, unregister, t]);

  useEffect(() => {
    if (taskData) {
      setValue("week", String(taskData.week));
      setValue("title", taskData.title);
      setValue("max_points", taskData.max_points);
      setValue("grading_mode", resolveGradingMode(taskData));
      setValue("description", taskData.description || "");
      setValue("type_less", toTypeLabel(taskData.type_less));
      setValue(
        "opening_date",
        toTimestamp(taskData.open_date ?? taskData.opening_date) ?? null
      );
      setValue("deadline", toTimestamp(taskData.deadline) ?? null);
      setValue("auto_fail_after_deadline", Boolean(taskData.auto_fail_after_deadline));
    }
  }, [taskData, setValue]);

  const handleFormSubmit = (data: EditTaskFormData) => {
    if (!taskData?.id) return;

    editTheme(
      {
        id: taskData.id,
        data: {
          title: data.title,
          week: canReceivePoints ? Number(data.week) : Number(data.week) || 1,
          type_less: toTypeLabel(data.type_less),
          grading_mode: canReceivePoints ? data.grading_mode : "none",
          max_points:
            canReceivePoints && data.grading_mode === "points"
              ? data.max_points
              : 0,
          description: data.description,
          opening_date: data.opening_date ?? null,
          deadline: data.deadline ?? null,
          auto_fail_after_deadline:
            canReceivePoints &&
            (data.grading_mode === "pass_fail" || data.grading_mode === "points")
              ? Boolean(data.auto_fail_after_deadline)
              : false,
        },
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] min-w-0 flex-col overflow-hidden sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t("Редактировать задание")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit, onFormInvalid)} className="flex min-h-0 min-w-0 flex-col gap-4">
          <div className="min-w-0 space-y-4 overflow-y-auto pr-1">
          {/* Название темы */}
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="title">
              {t("Название темы")}
            </FieldLabel>
            <Input
              type="text"
              placeholder={t("Введите название темы")}
              maxLength={THEME_TITLE_MAX_LENGTH}
              {...register("title", {
                ...requiredField(t("Заполните название темы")),
                maxLength: {
                  value: THEME_TITLE_MAX_LENGTH,
                  message: t("Название темы слишком большое, сократите его"),
                },
              })}
            />
            {errors.title && (
              <span className="text-xs text-red-500">
                {errors.title.message || t("Название темы обязательно")}
              </span>
            )}
          </div>

          {/* Описание */}
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="description">{t("Описание")}</FieldLabel>
            <Textarea
              placeholder={t("Введите описание задания")}
              rows={4}
              {...register("description")}
            />
          </div>

          {canReceivePoints && (
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="grading_mode">{t("Режим оценивания")}</FieldLabel>
            <GradingModeSelector
              value={gradingMode}
              onChange={(mode) =>
                setValue("grading_mode", mode, { shouldValidate: true })
              }
            />
            {errors.grading_mode && (
              <span className="text-xs text-red-500">
                {t("Выберите режим оценивания")}
              </span>
            )}
          </div>
          )}

          {canReceivePoints && gradingMode === "points" && (
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="max_points">
              {t("Максимальные баллы")}
            </FieldLabel>
            <Input
              type="number"
              min="1"
              step="1"
              placeholder={t("Введите максимальные баллы")}
              {...register("max_points", {
                required: t("Укажите максимальные баллы"),
                valueAsNumber: true,
                min: {
                  value: 1,
                  message: t("Баллы должны быть не меньше 1"),
                },
              })}
            />
            {errors.max_points && (
              <span className="text-xs text-red-500">
                {errors.max_points.message || t("Максимальные баллы обязательны")}
              </span>
            )}
          </div>
          )}

          {canReceivePoints && (gradingMode === "pass_fail" || gradingMode === "points") && (
            <AutoFailAfterDeadline
              value={watch("auto_fail_after_deadline")}
              gradingMode={gradingMode}
              hasDeadline={Boolean(watch("deadline"))}
              onChange={(value) =>
                setValue("auto_fail_after_deadline", value, { shouldDirty: true })
              }
            />
          )}

          <div className={canReceivePoints ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : ""}>
            {canReceivePoints && (
            <div className="flex flex-col gap-2">
              <FieldLabel htmlFor="week">
                {t("Неделя")}
              </FieldLabel>
              <Select
                value={selectedWeek || undefined}
                onValueChange={(value) => setValue("week", value, { shouldValidate: true })}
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
              {errors.week && (
                <span className="text-xs text-red-500">{t("Неделя обязательна")}</span>
              )}
            </div>
            )}

            <div className="flex flex-col gap-2">
              <FieldLabel htmlFor="type_less">
                {t("Тип занятия")}
              </FieldLabel>
              <Select
                value={selectedType}
                onValueChange={(value) => {
                  setValue("type_less", value, { shouldValidate: true });
                  if (!isGradableThemeType(value)) {
                    setValue("max_points", 0);
                    setValue("week", "1");
                    setValue("grading_mode", "none");
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("Выберите тип занятия")} />
                </SelectTrigger>
                <SelectContent>
                  <ThemeTypeSelectItems showAntiplag={hasAntiplag} />
                </SelectContent>
              </Select>
              {errors.type_less && (
                <span className="text-xs text-red-500">
                  {t("Тип занятия обязателен")}
                </span>
              )}
            </div>
          </div>

          <ThemeDateRangeField
            openingDate={watch("opening_date")}
            deadline={watch("deadline")}
            onChange={({ opening_date, deadline }) => {
              setValue("opening_date", opening_date, { shouldDirty: true });
              setValue("deadline", deadline, { shouldDirty: true });
            }}
          />
          </div>

          <DialogFooter className="shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Отмена")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? t("Сохранение...") : t("Сохранить")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
