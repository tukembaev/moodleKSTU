import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Button } from "shared/shadcn/ui/button";
import { Input } from "shared/shadcn/ui/input";

import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { isSubmittableTheme, isAntiplagiatThemeType } from "features/Course/forms/add-theme/add-theme-constants";

import { useFormParam } from "shared/hooks";
import { Card } from "shared/shadcn/ui/card";
import { FieldLabel } from "shared/components/FieldLabel";
import { UploadAnswerPayload } from "../model/types/course_payload";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { LuCloudUpload } from "react-icons/lu";
import { useCourseId } from "shared/lib/navigation/hidden-ids";
import {
  blockedUploadCaption,
  canUploadAnswerFiles,
} from "entities/Course/lib/answerSubmissions";
import { resolveStudentThemeAccess } from "entities/Course/lib/themeStudentAccess";
import { remarksQueries } from "entities/Remarks";
import {
  formatUploadMegabytes,
  isAllowedMaterialFile,
  isUploadTooLarge,
  MATERIAL_FILE_ACCEPT,
  splitMaterialFiles,
  UPLOAD_FILE_MAX_BYTES,
} from "shared/lib/fileKind";
import { toast } from "sonner";


const Add_Answer_Theme = () => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,

    setValue,
    watch,
  } = useForm<UploadAnswerPayload>();
  const { mutate: add_answer, isPending } = courseQueries.create_answer();

  const taskId = useFormParam("id");
  const courseId = useCourseId();
  const { data: courseDetails } = useQuery({
    ...courseQueries.allTasks(courseId || null),
    enabled: Boolean(courseId && taskId),
  });
  const theme = courseDetails?.detail?.find((item) => item.id === taskId);
  const canReceivePoints = Boolean(theme && isSubmittableTheme(theme));
  const isAntiplag = Boolean(theme && isAntiplagiatThemeType(theme.type_less));
  const { data: myFiles = [], isLoading: answersLoading } = useQuery({
    ...courseQueries.allStudentAnswers(taskId || null),
    enabled: Boolean(taskId) && canReceivePoints,
  });
  const { data: themeRemarks = [] } = useQuery({
    ...remarksQueries.byTheme(taskId || null),
    enabled: Boolean(taskId) && canReceivePoints,
  });
  const { canSubmit } = resolveStudentThemeAccess(theme, true);
  const remarkBlocks = themeRemarks.some((remark) => {
    const status = String(remark.status ?? "").toLowerCase();
    return status === "pending" || status === "responded" || status === "approved";
  });
  const canUpload =
    canReceivePoints &&
    canSubmit &&
    !answersLoading &&
    canUploadAnswerFiles(myFiles) &&
    !remarkBlocks;

  useEffect(() => {
    setValue("task", taskId || "");
  }, [taskId, setValue]);

  const onSubmit = async () => {
    if (!theme || !isSubmittableTheme(theme)) return;
    const files = watch("list_files");
    const task = watch("task");
    const formData = new FormData();

    const fileArray = files ? Array.from(files) : [];
    const { accepted, rejected } = splitMaterialFiles(fileArray);

    if (rejected.length) {
      toast.error(t("Можно загрузить только PDF или изображения"));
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
        ? (toast.error(t("Можно отправить только один файл")), accepted.slice(0, 1))
        : accepted;

    acceptedFiles.forEach((file, index) => {
      formData.append(`list_files[${index}]`, file, file.name);
    });
    formData.append("task", task || taskId || "");

    add_answer(formData);
  };

  if (!theme) return null;

  if (!canReceivePoints) {
    return (
      <section className="py-4">
        <Card className="p-6 text-sm text-muted-foreground">
          {t("Для этого типа занятия загрузка файлов не нужна.")}
        </Card>
      </section>
    );
  }

  if (!canUpload) {
    return (
      <section className="py-4">
        <Card className="p-6 text-sm text-muted-foreground">
          {answersLoading
            ? t("Загрузка...")
            : canSubmit
              ? blockedUploadCaption(themeRemarks)
              : t("Новые файлы отправить нельзя")}
        </Card>
      </section>
    );
  }

  return (
    <section className="py-4">
      <Card className="flex flex-col gap-4 p-6 ">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="file">
{isAntiplag ? t("Материал (выберите 1 файл)") : t("Материалы (выберите несколько файлов)")}
            </FieldLabel>
            <Input
              type="file"
              multiple={!isAntiplag}
              accept={MATERIAL_FILE_ACCEPT}
              {...register("list_files", {
                validate: (value) => {
                  const selected = value ? Array.from(value) : [];
                  if (!selected.length) return true;
                  return (
                    selected.every(isAllowedMaterialFile) ||
                    t("Можно загрузить только PDF или изображения")
                  );
                },
              })}
            />
            <p className="text-xs text-muted-foreground">
{isAntiplag ? t("Для Антиплагиата разрешён только 1 файл (.pdf, .docx, .doc и т.д.)") : t("Можно загрузить PDF или изображение. Рекомендуется PDF.")}
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
           
            <Button type="submit" className="w-full mt-4" disabled={isPending || !canUpload}>
              <LuCloudUpload />{" "}
              {isPending ? t("Загрузка...") : t("Загрузить материал")}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
};

export default Add_Answer_Theme;
