import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "shared/shadcn/ui/button";
import { Input } from "shared/shadcn/ui/input";

import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { LuCloudUpload, LuFileText } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { useFormParam } from "shared/hooks";
import { Card } from "shared/shadcn/ui/card";
import { FieldLabel, RichTextEditor } from "shared/components";
import { onFormInvalid } from "shared/lib/onFormInvalid";
import {
  COURSE_MATERIAL_FILE_ACCEPT,
  formatUploadMegabytes,
  isAllowedCourseMaterialFile,
  isUploadTooLarge,
  normalizeMaterialUrl,
  UPLOAD_FILE_MAX_BYTES,
} from "shared/lib/fileKind";
import { UploadMaterialPayload } from "../model/types/course_payload";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "shared/shadcn/ui/tabs";
import { isTextMaterial } from "entities/Course/lib/textMaterial";
import { richTextIsEmpty } from "shared/components/richText";
import { setMaterialDrawerWide } from "shared/lib/materialDrawerWidth";
import { cn } from "shared/lib/utils";

type MaterialTab = "file" | "text";

const DEFAULT_MATERIAL_DESCRIPTION = "Учебный материал";
const MATERIAL_DESCRIPTION_MAX_LENGTH = 500;

type TextMaterialPayload = {
  description: string;
};

const Add_Material_file = () => {
  const { t } = useTranslation();
  const themeId = useFormParam("id");
  const materialId = useFormParam("material");
  const editing = Boolean(materialId);
  const { data: themeMaterials, isPending: isLoadingMaterial } = useQuery({
    ...courseQueries.allTaskMaterials(themeId),
    enabled: Boolean(themeId && materialId),
  });
  const existing = useMemo(
    () =>
      themeMaterials?.find(
        (item) => item.id === materialId && isTextMaterial(item)
      ) ?? null,
    [themeMaterials, materialId]
  );
  const [tab, setTab] = useState<MaterialTab>(editing ? "text" : "file");
  const textLayout = editing || tab === "text";
  const [html, setHtml] = useState("");
  const [editorSeed, setEditorSeed] = useState<string | null>(editing ? null : "new");
  const descriptionSeeded = useRef(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<UploadMaterialPayload>({
    defaultValues: { description: "" },
  });
  const {
    register: registerText,
    handleSubmit: handleTextSubmit,
    setValue: setTextValue,
  } = useForm<TextMaterialPayload>({
    defaultValues: { description: "" },
  });
  const { mutate: add_material, isPending } = courseQueries.create_material();
  const { mutate: createText, isPending: isCreatingText } =
    courseQueries.create_text_material();
  const { mutate: updateText, isPending: isUpdatingText } =
    courseQueries.update_text_material();
  const isSavingText = isCreatingText || isUpdatingText;
  const navigate = useNavigate();

  useEffect(() => {
    setMaterialDrawerWide(editing || tab === "text");
    return () => setMaterialDrawerWide(false);
  }, [tab, editing]);

  useEffect(() => {
    if (!existing || editorSeed === existing.id) return;
    setTextValue("description", existing.description);
    setHtml(existing.content ?? "");
    setEditorSeed(existing.id);
  }, [existing, editorSeed, setTextValue]);

  useEffect(() => {
    setValue("course_detail", themeId || "");
  }, [themeId, setValue]);

  useEffect(() => {
    if (editing || descriptionSeeded.current) return;
    descriptionSeeded.current = true;
    const preset = t(DEFAULT_MATERIAL_DESCRIPTION);
    setValue("description", preset);
    setTextValue("description", preset);
  }, [editing, setTextValue, setValue, t]);

  const onSubmitFile = async (data: UploadMaterialPayload) => {
    const file = watch("file");
    const description = watch("description")?.trim() || t(DEFAULT_MATERIAL_DESCRIPTION);
    if (description.length > MATERIAL_DESCRIPTION_MAX_LENGTH) {
      toast.warning(t("Описание материала не длиннее 500 символов"));
      return;
    }

    const formData = new FormData();
    const url = normalizeMaterialUrl(data.url || "");
    if (file?.length) {
      if (!isAllowedCourseMaterialFile(file[0])) {
        toast.error(t("Можно загрузить PDF, изображение, PowerPoint, Excel или H5P."));
        return;
      }
      if (isUploadTooLarge(file[0])) {
        toast.error(
          t("Файл «{{name}}» слишком большой ({{size}} МБ). Максимум {{max}} МБ.", {
            name: file[0].name,
            size: formatUploadMegabytes(file[0].size),
            max: formatUploadMegabytes(UPLOAD_FILE_MAX_BYTES),
          })
        );
        return;
      }
      formData.append("file", file[0]);
    } else if (url) {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          throw new Error("bad protocol");
        }
      } catch {
        toast.error(t("Введите корректную ссылку"));
        return;
      }
      formData.append("url", url);
    } else {
      toast.warning(t("Добавьте файл или ссылку"));
      return;
    }
    formData.append("description", description);
    formData.append("course_detail", data.course_detail);

    add_material(formData);
    navigate(-1);
  };

  const onSubmitText = (data: TextMaterialPayload) => {
    if (!themeId) {
      toast.error(t("Не удалось определить тему"));
      return;
    }
    const content = html || existing?.content || "";
    if (richTextIsEmpty(content)) {
      toast.warning(t("Вставьте текст материала"));
      return;
    }
    const description = data.description.trim() || t(DEFAULT_MATERIAL_DESCRIPTION);
    if (description.length > MATERIAL_DESCRIPTION_MAX_LENGTH) {
      toast.warning(t("Описание материала не длиннее 500 символов"));
      return;
    }
    const payload = {
      description,
      content,
    };
    if (existing) {
      updateText(
        { id: existing.id, ...payload },
        { onSuccess: () => navigate(-1) }
      );
      return;
    }
    createText(
      { course_detail: themeId, ...payload },
      { onSuccess: () => navigate(-1) }
    );
  };

  return (
    <section className={cn("py-4", textLayout && "flex min-h-0 flex-1 flex-col overflow-hidden py-2")}>
      <Card className={cn("flex flex-col gap-4 p-6", textLayout && "min-h-0 flex-1")}>
        <Tabs
          value={editing ? "text" : tab}
          onValueChange={(value) => setTab(value as MaterialTab)}
          className={cn(textLayout && "min-h-0 flex-1")}
        >
          {!editing && (
            <TabsList className="w-full">
              <TabsTrigger value="file" className="flex-1">
                {t("Файл или ссылка")}
              </TabsTrigger>
              <TabsTrigger value="text" className="flex-1">
                {t("Текст")}
              </TabsTrigger>
            </TabsList>
          )}

          {!editing && (
          <TabsContent value="file">
            <form
              onSubmit={handleSubmit(onSubmitFile, onFormInvalid)}
              className="grid gap-4 pt-2"
            >
              <div className="flex flex-col gap-2">
                <FieldLabel htmlFor="course">
                  {t("Описание материала")}
                </FieldLabel>
                <Input
                  type="text"
                  maxLength={MATERIAL_DESCRIPTION_MAX_LENGTH}
                  placeholder={t("Введите описание")}
                  {...register("description")}
                />
                <p className="text-xs text-muted-foreground">
                  {t("Заполнено автоматически — нажмите на поле и измените, если нужно")}
                </p>
              </div>
              {!watch("file")?.length && (
                <div className="flex flex-col gap-2">
                  <FieldLabel htmlFor="course">{t("Ссылка на файл/видео/фото")}</FieldLabel>
                  <Input
                    type="text"
                    placeholder={t("Добавьте ссылку")}
                    {...register("url")}
                  />
                </div>
              )}
              {!watch("url")?.length && (
                <div className="flex flex-col gap-2">
                  <FieldLabel htmlFor="title">{t("Материал")}</FieldLabel>
                  <Input
                    type="file"
                    accept={COURSE_MATERIAL_FILE_ACCEPT}
                    placeholder={t("Выберите файл..")}
                    {...register("file", {
                      validate: (files) => {
                        if (!files?.length) return true;
                        return (
                          isAllowedCourseMaterialFile(files[0]) ||
                          t("Можно загрузить PDF, изображение, PowerPoint, Excel или H5P.")
                        );
                      },
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("Можно загрузить PDF, изображение, PowerPoint, Excel или H5P.")}
                  </p>
                  {errors.file && (
                    <span className="text-xs text-red-500">
                      {String(errors.file.message)}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="submit" className="w-full mt-4" disabled={isPending}>
                  <LuCloudUpload />{" "}
                  {isPending ? t("Загрузка...") : t("Загрузить материал")}
                </Button>
              </div>
            </form>
          </TabsContent>
          )}

          <TabsContent value="text" className="flex min-h-0 flex-col overflow-hidden">
            <form
              onSubmit={handleTextSubmit(onSubmitText, onFormInvalid)}
              className="flex min-h-0 flex-1 flex-col gap-4 pt-2"
            >
              <div className="flex shrink-0 flex-col gap-2">
                <FieldLabel htmlFor="text-description">
                  {t("Описание материала")}
                </FieldLabel>
                <Input
                  id="text-description"
                  type="text"
                  maxLength={MATERIAL_DESCRIPTION_MAX_LENGTH}
                  placeholder={t("Введите описание")}
                  {...registerText("description")}
                />
                <p className="text-xs text-muted-foreground">
                  {t("Заполнено автоматически — нажмите на поле и измените, если нужно")}
                </p>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-2">
                <FieldLabel required>{t("Текст материала")}</FieldLabel>
                {editorSeed ? (
                  <RichTextEditor
                    key={editorSeed}
                    initialContent={html}
                    onChange={setHtml}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {materialId && !isLoadingMaterial && !existing
                      ? t("Текст материала не найден")
                      : t("Загрузка текста...")}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="submit" className="w-full mt-4" disabled={isSavingText || !editorSeed}>
                  <LuFileText />{" "}
                  {isSavingText
                    ? t("Сохранение...")
                    : editing
                      ? t("Сохранить изменения")
                      : t("Сохранить текст")}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </Card>
    </section>
  );
};

export default Add_Material_file;
