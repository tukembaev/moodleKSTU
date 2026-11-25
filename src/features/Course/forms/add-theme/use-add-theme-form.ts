import { useForm } from "react-hook-form";
import { useEffect, useState, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { CreateThemePayload } from "../../model/types/course_payload";
import { testQueries } from "entities/Test/model/services/testQueryFactory";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { useFormParam } from "shared/hooks";
import { useCourseId } from "shared/lib/navigation/hidden-ids";
import {
  isAntiplagiatThemeType,
  isAutoFilledThemeType,
  isGradableThemeType,
  isPrefilledThemeType,
  isTestThemeType,
  resolveThemeTypeLabel,
  TYPE_LABELS,
  getDefaultThemeDescription,
  getNumberedThemeTitleKey,
} from "./add-theme-constants";
import { requiredField } from "shared/lib/onFormInvalid";

export const useAddThemeForm = () => {
  const { t } = useTranslation();
  const [selectedType, setSelectedType] = useState<string>("");
  const titleTouched = useRef(false);
  const descriptionTouched = useRef(false);
  const formCourseId = useFormParam("id");
  const storedCourseId = useCourseId();
  const courseId = formCourseId || storedCourseId;
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    control,
    unregister,
    clearErrors,
    getValues,
  } = useForm<CreateThemePayload>({
    defaultValues: {
      course: courseId || "",
      locked: false,
      opening_date: null,
      deadline: null,
    }
  });

  const typeParam = useFormParam("type");

  // Get course details to auto-generate title/description and number modules
  const { data: courseDetails } = useQuery(courseQueries.allTasks(courseId || null));

  // Get all tests
  const { data: allTests } = useQuery(testQueries.allTest());

  const userTests = useMemo(() => {
    if (!allTests) return [];
    return allTests;
  }, [allTests]);

  const countThemesOfType = (typeLabel: string) => {
    const canonical = resolveThemeTypeLabel(typeLabel);
    return (courseDetails?.detail ?? []).filter(
      (theme) => resolveThemeTypeLabel(theme.type_less) === canonical
    ).length;
  };

  const titleFor = (typeLabel: string) => {
    const key = getNumberedThemeTitleKey(typeLabel);
    if (!key) return "";
    return t(key, { n: countThemesOfType(typeLabel) + 1 });
  };

  const descriptionFor = (typeLabel: string) => t(getDefaultThemeDescription(typeLabel));

  const applyNumberedTemplates = (typeLabel: string) => {
    if (!isPrefilledThemeType(typeLabel)) return;
    if (!titleTouched.current) {
      const nextTitle = titleFor(typeLabel);
      if (getValues("title") !== nextTitle) {
        setValue("title", nextTitle, { shouldDirty: false, shouldValidate: false });
      }
    }
    if (!descriptionTouched.current) {
      const nextDescription = descriptionFor(typeLabel);
      if (getValues("description") !== nextDescription) {
        setValue("description", nextDescription, {
          shouldDirty: false,
          shouldValidate: false,
        });
      }
    }
  };

  const applyTypeDefaults = (value: string, wasGradable: boolean) => {
    if (isAntiplagiatThemeType(value)) {
      applyNumberedTemplates(value);
      setValue("grading_mode", undefined);
      setValue("opening_date", null, { shouldDirty: true });
      setValue("deadline", null, { shouldDirty: true });
      setValue("locked", false, { shouldDirty: true });
      setValue("max_points", undefined);
      setValue("week", 1);
      return;
    }

    if (isAutoFilledThemeType(value)) {
      applyAutoFields(value);
      return;
    }

    if (isPrefilledThemeType(value)) {
      applyNumberedTemplates(value);
      if (!isGradableThemeType(value)) {
        setValue("locked", false);
        setValue("max_points", 0);
        setValue("week", 1);
        setValue("grading_mode", "none");
      } else {
        setValue("grading_mode", undefined);
        setValue("max_points", undefined);
        if (!wasGradable) {
          setValue("week", undefined);
        }
      }
    }
  };

  const applyAutoFields = (typeLabel: string) => {
    const courseName = courseDetails?.discipline_name || "";
    const isModule = typeLabel === TYPE_LABELS.md;

    let title = typeLabel;
    if (isModule) {
      const existingThemes = courseDetails?.detail || [];
      const moduleCount = existingThemes.filter(
        (theme) => resolveThemeTypeLabel(theme.type_less) === TYPE_LABELS.md
      ).length;
      title = `${typeLabel} №${moduleCount + 1}`;
    }

    const description = courseName
      ? `${typeLabel} для ${courseName}`
      : typeLabel;

    setValue("title", title, { shouldValidate: true, shouldDirty: true });
    setValue("description", description, { shouldValidate: true, shouldDirty: true });
    setValue("opening_date", null, { shouldDirty: true });
    setValue("deadline", null, { shouldDirty: true });
    setValue("locked", false, { shouldDirty: true });
    setValue("max_points", 0);
    setValue("week", 1);
    setValue("grading_mode", "none");
  };

  useEffect(() => {
    if (!typeParam || typeParam === "type_less") return;
    const nextType = resolveThemeTypeLabel(typeParam);
    titleTouched.current = false;
    descriptionTouched.current = false;
    setSelectedType(nextType);
    setValue("type_less", nextType, { shouldValidate: true });
    applyTypeDefaults(nextType, false);
    // Defaults are applied once for the type passed in the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeParam]);

  useEffect(() => {
    if (!selectedType || !courseDetails) return;
    if (isAutoFilledThemeType(selectedType)) {
      applyAutoFields(selectedType);
      return;
    }
    applyNumberedTemplates(selectedType);
    // Refresh the generated number after the course themes load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseDetails, selectedType]);

  const handleTypeChange = (value: string) => {
    const wasGradable = isGradableThemeType(selectedType);
    titleTouched.current = false;
    descriptionTouched.current = false;
    setSelectedType(value);
    setValue("type_less", value, { shouldValidate: true });
    clearErrors();
    applyTypeDefaults(value, wasGradable);
  };

  const onTitleEdited = (value: string) => {
    if (!isPrefilledThemeType(selectedType)) return;
    titleTouched.current = value.trim() !== titleFor(selectedType);
  };

  const onDescriptionEdited = (value: string) => {
    if (!isPrefilledThemeType(selectedType)) return;
    descriptionTouched.current = value.trim() !== descriptionFor(selectedType);
  };

  const resolveThemeText = (data: CreateThemePayload) => {
    if (!isPrefilledThemeType(selectedType)) {
      return {
        title: data.title,
        description: data.description,
        descriptionIsCustom: false,
      };
    }
    const templateDescription = descriptionFor(selectedType);
    const description = data.description?.trim() || templateDescription;
    return {
      title: data.title?.trim() || titleFor(selectedType),
      description,
      descriptionIsCustom: description !== templateDescription,
    };
  };

  const isTestType = isTestThemeType(selectedType);
  const canReceivePoints = isGradableThemeType(selectedType);
  const isAutoFilled = isAutoFilledThemeType(selectedType);

  useEffect(() => {
    register("type_less", requiredField(t("Выберите тип занятия")));
  }, [register, t]);

  useEffect(() => {
    if (!canReceivePoints) {
      unregister("max_points");
      unregister("week");
    }
  }, [canReceivePoints, unregister]);

  useEffect(() => {
    if (!isTestType) {
      unregister("test_id");
      return;
    }
    unregister("title");
    unregister("description");
    unregister("max_points");
    unregister("week");
    register("test_id", requiredField(t("Выберите тест")));
    return () => unregister("test_id");
  }, [isTestType, register, unregister, t]);

  return {
    register,
    handleSubmit,
    errors,
    setValue,
    watch,
    control,
    selectedType,
    handleTypeChange,
    isTestType,
    canReceivePoints,
    isAutoFilled,
    userTests,
    onTitleEdited,
    onDescriptionEdited,
    resolveThemeText,
  };
};

