import { useQuery } from "@tanstack/react-query";
import {
  blockedUploadCaption,
  canUploadAnswerFiles,
  groupAnswerFiles,
} from "entities/Course/lib/answerSubmissions";
import { resolveStudentThemeAccess } from "entities/Course/lib/themeStudentAccess";
import { TeacherGradeComment } from "entities/Course/lib/teacherComment";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { FileAnswer } from "entities/Course/model/types/course";
import { remarksQueries } from "entities/Remarks";
import { ThemeResultLabel } from "../ThemeResultLabel";
import { MissedDeadlineBadge } from "../MissedDeadlineBadge";
import { isSubmittableTheme, isAntiplagiatThemeType, isPassFailTheme } from "features/Course/forms/add-theme/add-theme-constants";
import { DragEvent, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LuChevronDown, LuUpload } from "react-icons/lu";
import { useCourseId } from "shared/lib/navigation/hidden-ids";
import { cn } from "shared/lib/utils";
import { Skeleton } from "shared/shadcn/ui/skeleton";
import { toast } from "sonner";
import {
  formatUploadMegabytes,
  isUploadTooLarge,
  splitMaterialFiles,
  UPLOAD_FILE_MAX_BYTES,
} from "shared/lib/fileKind";
import { AddAnswerCard } from "./AddAnswerCard";
import { AnswerVersionList } from "./AnswerVersionList";

const fileCardClass = "w-full sm:min-w-[240px] sm:flex-1 sm:max-w-md";

const SingleStudentAnswers = ({
  data,
  isLoading,
  error,
  id,
  collapsible = false,
  open = true,
  onOpenChange,
}: {
  data: FileAnswer[];
  isLoading: boolean;
  error: Error | null;
  id: string;
  collapsible?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) => {
  const { t } = useTranslation();
  const { mutate: add_answer } = courseQueries.create_answer();
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);
  const courseId = useCourseId();
  const { data: courseDetails } = useQuery(courseQueries.allTasks(courseId || null));
  const theme = courseDetails?.detail?.find((item) => item.id === id);
  const canReceivePoints = isSubmittableTheme(theme);
  const { data: themeRemarks = [] } = useQuery({
    ...remarksQueries.byTheme(id),
    enabled: canReceivePoints,
  });

  const groups = useMemo(() => groupAnswerFiles(data), [data]);
  const isAntiplag = Boolean(theme && isAntiplagiatThemeType(theme?.type_less));
  const { canSubmit, notYetOpen } = resolveStudentThemeAccess(theme, true);
  const canUpload =
    canReceivePoints &&
    canSubmit &&
    canUploadAnswerFiles(data) &&
    (!isAntiplag || data.length === 0);
  const blockedCaption = isAntiplag && data.length >= 1
    ? t("Вы уже отправили файл на проверку (допустим только один файл)")
    : canSubmit
      ? blockedUploadCaption(themeRemarks)
      : t("Новые файлы отправить нельзя");

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    if (!canUpload) return;
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!canUpload) return;
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!canUpload) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    if (!canUpload) return;

    const files = Array.from(e.dataTransfer.files);

    if (files.length === 0) {
      toast.error(t("Файлы не найдены"));
      return;
    }

    const { accepted, rejected } = splitMaterialFiles(files);
    if (rejected.length) {
      toast.error(
        t("{{count}} файл(ов) пропущены: допустимы только PDF и изображения", {
          count: rejected.length,
        })
      );
    }
    if (!accepted.length) return;
    const oversized = accepted.find(isUploadTooLarge);
    if (oversized) {
      toast.error(
        t("Файл «{{name}}» слишком большой ({{size}} МБ). Максимум {{max}} МБ.", {
          name: oversized.name,
          size: formatUploadMegabytes(oversized.size),
          max: formatUploadMegabytes(UPLOAD_FILE_MAX_BYTES),
        })
      );
      return;
    }
    const acceptedFiles =
      isAntiplag && accepted.length > 1
        ? (toast.info(t("Для Антиплагиата разрешён только один файл. Загружен первый файл.")),
           accepted.slice(0, 1))
        : accepted;

    const formData = new FormData();
    acceptedFiles.forEach((file, index) => {
      formData.append(`list_files[${index}]`, file, file.name);
    });
    formData.append("task", id);
    add_answer(formData);
  };

  if (error) {
    return (
      <div className="text-center p-8 text-destructive">{error.message}</div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex min-h-0 flex-col px-3 lg:px-4",
        (!collapsible || open) && "h-full",
        (!collapsible || open) ? "pb-3 sm:pb-4" : "pb-1",
        canUpload && isDragging && "ring-2 ring-primary ring-inset"
      )}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {canUpload && isDragging && (
        <div className="absolute inset-0 bg-primary/10 backdrop-blur-sm z-10 flex items-center justify-center pointer-events-none">
          <div className="bg-background border-2 border-dashed border-primary rounded-lg p-8 flex flex-col items-center gap-3">
            <LuUpload size={48} className="text-primary" />
            <p className="text-lg font-semibold">{t("Перетащите файлы сюда")}</p>
            <p className="text-sm text-muted-foreground">
              {t("Можно загрузить PDF или изображение. Рекомендуется PDF.")}
            </p>
          </div>
        </div>
      )}

      <div className="mb-2 flex shrink-0 flex-col gap-2 sm:mb-3">
        <button
          type="button"
          disabled={!collapsible}
          onClick={() => onOpenChange?.(!open)}
          className={cn(
            "flex w-full items-center justify-between gap-2 text-left",
            collapsible &&
              "min-h-10 rounded-lg px-1 -mx-1 active:bg-accent/50 lg:pointer-events-none lg:min-h-0 lg:px-0 lg:mx-0"
          )}
        >
          <p className="min-w-0 truncate text-base font-semibold sm:text-lg">
            {t("Мои файлы")}
          </p>
          <span className="flex shrink-0 items-center gap-2">
            {canReceivePoints && theme?.missed_deadline ? <MissedDeadlineBadge missed /> : null}
            {canReceivePoints && isPassFailTheme(theme) && theme?.passed != null ? (
              <ThemeResultLabel
                gradingMode="pass_fail"
                passed={theme.passed}
                className="text-sm"
              />
            ) : canReceivePoints && !isPassFailTheme(theme) && theme?.result != null && theme.result !== "—" ? (
              <p className="text-sm text-muted-foreground">
                {t("Оценка: {{result}}", { result: theme.result })}
                {theme.max_points != null ? ` / ${theme.max_points}` : ""}
              </p>
            ) : null}
            {collapsible && (
              <LuChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform lg:hidden",
                  open && "rotate-180"
                )}
              />
            )}
          </span>
        </button>
        {canReceivePoints && (!collapsible || open) && <TeacherGradeComment comment={theme?.comment} />}
      </div>

      {(!collapsible || open) && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className={cn("h-14 rounded-xl", fileCardClass)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <AnswerVersionList
                groups={groups}
                fileClassName={fileCardClass}
                deleteFallback
                currentExtra={canUpload ? <AddAnswerCard themeId={id} /> : null}
                answersQueryKey={["student-answer-task", id]}
                isAntiplagiatTheme={isAntiplag}
              />
              {canReceivePoints &&
              !notYetOpen &&
              !canUpload &&
              (!canSubmit || data.length > 0) ? (
                <p className="text-xs text-muted-foreground">{blockedCaption}</p>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SingleStudentAnswers;
