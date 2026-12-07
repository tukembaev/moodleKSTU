import { FC, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { useAuth, useForm } from "shared/hooks";
import { TaskGroup } from "./TaskGroup";
import { Plus } from "lucide-react";
import { FormQuery } from "shared/config/formConfig/formQuery";
import { useCourseId } from "shared/lib/navigation/hidden-ids";
import type { ThemeGradingMode } from "entities/Course/model/types/course";
import { Test, resolveTestPassed, getTestMinPoints } from "entities/Test/model/types/test";
import {
  TYPE_LABELS,
  TYPE_LABEL_ORDER,
  resolveThemeTypeLabel,
} from "features/Course/forms/add-theme/add-theme-constants";

export type CourseItemKind = "theme" | "test";

export interface SelectedCourseItem {
  kind: CourseItemKind;
  id: string;
}

export interface CourseListTask {
  id: string;
  title: string;
  week: string;
  result: string;
  max_points: number;
  grading_mode?: ThemeGradingMode;
  status: boolean;
  locked: boolean;
  type_less: string;
  deadline: string;
  active_remarks_count: number;
  open_date?: string;
  opening_date?: string | number | null;
  description?: string;
  discipline_name?: string;
  is_favorite?: boolean;
  itemKind: CourseItemKind;
  is_open?: boolean | null;
  passed?: boolean | null;
  missed_deadline?: boolean;
  auto_fail_after_deadline?: boolean;
  min_points?: number;
  comment?: string | null;
  needsReview?: boolean | null;
  retakeAllowed?: boolean | null;
  created_at?: string;
  opens_at?: string | null;
  closes_at?: string | null;
  submittedAt?: string | null;
}

const createdAtTime = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) return Number.POSITIVE_INFINITY;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY;
};

interface TasksListProps {
  courseId: string | null;
  selectedTaskId: string | null;
  onItemClick: (
    taskId: string,
    kind: CourseItemKind,
    meta?: {
      passed: boolean | null;
      is_open: boolean | null;
      locked?: boolean;
      needsReview?: boolean | null;
      retakeAllowed?: boolean | null;
    }
  ) => void;
}

export const TasksList: FC<TasksListProps> = ({
  courseId,
  selectedTaskId,
  onItemClick,
}) => {
  const { t } = useTranslation();
  const auth_data = useAuth();
  const openForm = useForm();
  const id = useCourseId();
  const isStudent = Boolean(auth_data?.isStudent);

  const { data: courseDetails } = useQuery(
    courseQueries.allTasks(courseId || null)
  );

  const { data: courseTests } = useQuery(
    courseQueries.courseTests(courseId || null)
  );

  const tasks = courseDetails?.detail || [];

  const uniqueTasks = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => {
      if (!map.has(task.id)) {
        map.set(task.id, task);
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => createdAtTime(a.created_at) - createdAtTime(b.created_at)
    );
  }, [tasks]);

  const testTasks = useMemo<CourseListTask[]>(() => {
    if (!courseTests || courseTests.length === 0) return [];

    return courseTests.map((test: Test) => ({
      id: test.id,
      title: test.title,
      week: "",
      result: test.result !== null ? test.result.toString() : "—",
      max_points: test.max_points,
      status: test.status,
      locked: test.is_open === false,
      type_less: TYPE_LABELS.test,
      deadline: test.closes_at || "",
      active_remarks_count: 0,
      open_date: test.opens_at || undefined,
      opens_at: test.opens_at,
      closes_at: test.closes_at,
      submittedAt: test.submittedAt,
      description: test.description || "",
      discipline_name: "",
      is_favorite: false,
      itemKind: "test" as const,
      is_open: test.is_open,
      passed: resolveTestPassed({
        result: test.result,
        minPoints: getTestMinPoints(test),
        passed: test.passed,
        needsReview: test.needsReview,
      }),
      min_points: getTestMinPoints(test),
      comment: test.comment,
      needsReview: test.needsReview ?? null,
      retakeAllowed: test.retakeAllowed ?? false,
    }));
  }, [courseTests]);

  const groupedTasks = useMemo(() => {
    const groups: Record<string, CourseListTask[]> = {};

    if (testTasks.length > 0) {
      groups[TYPE_LABELS.test] = testTasks;
    }

    uniqueTasks.forEach((task) => {
      const type = resolveThemeTypeLabel(task.type_less);
      if (!groups[type]) {
        groups[type] = [];
      }
      groups[type].push({
        ...task,
        itemKind: "theme",
      });
    });

    const ordered: Record<string, CourseListTask[]> = {};
    for (const label of TYPE_LABEL_ORDER) {
      if (groups[label]?.length) {
        ordered[label] = groups[label];
      }
    }
    for (const [label, items] of Object.entries(groups)) {
      if (!ordered[label] && items.length) {
        ordered[label] = items;
      }
    }
    return ordered;
  }, [uniqueTasks, testTasks]);

  const hasTypeLessGroup = Object.keys(groupedTasks).some(
    (key) => key.toLowerCase() === "type_less"
  );

  return (
    <div className="h-full min-h-0 space-y-3 overflow-y-auto pr-1 sm:space-y-4 sm:pr-2">
      {!isStudent && !hasTypeLessGroup && (
        <button
          type="button"
          onClick={() =>
            openForm(FormQuery.ADD_THEME, {
              type: "type_less",
              id: id || "",
            })
          }
          className="flex w-full items-center gap-2.5 rounded-lg border border-dashed border-border bg-background px-3 py-1.5 text-left transition-colors hover:bg-muted/40"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
            <Plus className="size-3.5" />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {t("Добавить новую тему или тест")}
          </span>
          <span className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">
            {t("Добавить")}
          </span>
        </button>
      )}

      {Object.entries(groupedTasks).map(([type, typeTasks]) => (
        <TaskGroup
          key={type}
          title={type}
          tasks={typeTasks}
          isStudent={isStudent}
          onItemClick={onItemClick}
          selectedTaskId={selectedTaskId}
          isTestsGroup={type === TYPE_LABELS.test}
        />
      ))}

      {Object.keys(groupedTasks).length === 0 && isStudent && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg">{t("Задания пока не добавлены")}</p>
        </div>
      )}
    </div>
  );
};
