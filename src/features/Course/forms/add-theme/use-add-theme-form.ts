import { useForm } from "react-hook-form";
import { useEffect, useState, useMemo } from "react";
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
  isTestThemeType,
  resolveThemeTypeLabel,
  TYPE_LABELS,
  getDefaultThemeDescription,
} from "./add-theme-constants";
import { requiredField } from "shared/lib/onFormInvalid";

export const useAddThemeForm = () => {
  const { t } = useTranslation();
  const [selectedType, setSelectedType] = useState<string>("");
  const [isCustomDescription, setIsCustomDescription] = useState(false);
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

  const applyAntiplagFields = () => {
    setValue("title", "Антиплагиат", { shouldValidate: true, shouldDirty: true });
    setIsCustomDescription(false);
    setValue("description", getDefaultThemeDescription(TYPE_LABELS.antiplag), { shouldDirty: true });
    setValue("grading_mode", undefined);
    setValue("opening_date", null, { shouldDirty: true });
    setValue("deadline", null, { shouldDirty: true });
    setValue("locked", false, { shouldDirty: true });
    setValue("max_points", undefined);
    setValue("week", 1);
  };

  const applyTemplateDescription = (typeLabel: string) => {
    setIsCustomDescription(false);
    setValue("description", getDefaultThemeDescription(typeLabel), {
      shouldDirty: true,
    });
    setValue("grading_mode", undefined);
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
    setSelectedType(nextType);
    setValue("type_less", nextType, { shouldValidate: true });
    if (isAntiplagiatThemeType(nextType)) {
      applyAntiplagFields();
    } else if (isAutoFilledThemeType(nextType)) {
      applyAutoFields(nextType);
    } else if (!isGradableThemeType(nextType)) {
      setValue("locked", false);
      setValue("max_points", 0);
      setValue("week", 1);
      setValue("grading_mode", "none");
    } else {
      applyTemplateDescription(nextType);
    }
  }, [typeParam, setValue, courseDetails]);

  const handleTypeChange = (value: string) => {
    const wasGradable = isGradableThemeType(selectedType);
    setSelectedType(value);
    setValue("type_less", value, { shouldValidate: true });
    clearErrors();

    if (isAntiplagiatThemeType(value)) {
      applyAntiplagFields();
    } else if (isAutoFilledThemeType(value)) {
      applyAutoFields(value);
    } else if (!isGradableThemeType(value)) {
      setIsCustomDescription(false);
      setValue("locked", false);
      setValue("max_points", 0);
      setValue("week", 1);
      setValue("grading_mode", "none");
    } else {
      applyTemplateDescription(value);
      setValue("max_points", undefined);
      if (!wasGradable) {
        setValue("week", undefined);
      }
    }
  };

  const enableCustomDescription = () => {
    setIsCustomDescription(true);
    setValue("description", "", { shouldDirty: true });
  };

  const restoreTemplateDescription = () => {
    setIsCustomDescription(false);
    setValue("description", getDefaultThemeDescription(selectedType), {
      shouldDirty: true,
    });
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
    isCustomDescription,
    enableCustomDescription,
    restoreTemplateDescription,
  };
};

