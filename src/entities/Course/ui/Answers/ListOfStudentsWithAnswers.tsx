import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  currentSubmissionIdFromStudent,
  groupsFromStudent,
} from "entities/Course/lib/answerSubmissions";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { StudentsAnswers, TablePerfomance, ThemeGradingMode } from "entities/Course/model/types/course";
import { Remark, RemarkStatus, remarksQueries } from "entities/Remarks";
import { isSubmittableTheme, resolveGradingMode } from "features/Course/forms/add-theme/add-theme-constants";
import { SetComment } from "features/Course/hooks/SetComment";
import { SetMark } from "features/Course/hooks/SetMark";
import { ChevronDown, ChevronRight } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LuCheckCheck,
  LuFile,
  LuKeyRound,
  LuLaugh,
  LuLock,
  LuLockOpen,
  LuMeh,
  LuMessageCircleWarning,
  LuMessageSquare,
  LuSearch,
  LuShieldCheck,
  LuThumbsUp,
  LuTrash2,
  LuUsers,
  LuX
} from "react-icons/lu";
import { SpringPopupList, UseConfirmationDialog, UseTooltip } from "shared/components";
import { cn } from "shared/lib/utils";
import { useCourseId } from "shared/lib/navigation/hidden-ids";
import { Avatar, AvatarFallback, AvatarImage } from "shared/shadcn/ui/avatar";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import { Card, CardContent, CardHeader } from "shared/shadcn/ui/card";
import { Checkbox } from "shared/shadcn/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "shared/shadcn/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "shared/shadcn/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "shared/shadcn/ui/empty";
import { Skeleton } from "shared/shadcn/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "shared/shadcn/ui/table";
import { AnswerVersionList } from "./AnswerVersionList";
import { MissedDeadlineBadge } from "../MissedDeadlineBadge";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { isAntiplagiatThemeType } from "features/Course/forms/add-theme/add-theme-constants";
import { useHasAntiplagiatPermission } from "entities/User";
import { checkAntiplagiatFile } from "entities/Antiplagiat/api/antiplagiatAPI";
import { AntiplagiatBadge } from "entities/Antiplagiat/ui/AntiplagiatBadge";

import {
  StudentGroupDots,
  StudentGroupFilterBar,
} from "./StudentGroupFilterBar";
import {
  studentActiveGroupDots,
  studentMatchesActiveGroups,
  type StudentFilterGroupColorId,
  useCourseStudentGroups,
} from "./studentFilterGroups";

type RemarksUiStatus = "none" | "pending" | "responded";
type StudentsListMode = "answers" | "access";

const mockAvatarUrl = (seed: string | number) =>
  `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(String(seed))}`;

const studentAvatarSrc = (student: StudentsAnswers) => {
  const avatar = student.avatar?.trim();
  return avatar || mockAvatarUrl(student.user_id || student.fullname);
};

const studentInitials = (fullname: string) =>
  fullname
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

const StudentListAvatar = ({
  student,
  dots,
  className,
  fallbackClassName,
}: {
  student: StudentsAnswers;
  dots: StudentFilterGroupColorId[];
  className?: string;
  fallbackClassName?: string;
}) => (
  <div
    className={cn(
      "flex shrink-0 items-center overflow-visible",
      dots.length > 0 && "gap-2"
    )}
  >
    <StudentGroupDots dots={dots} />
    <Avatar className={className}>
      <AvatarImage src={studentAvatarSrc(student)} alt={student.fullname} />
      <AvatarFallback className={fallbackClassName}>
        {studentInitials(student.fullname)}
      </AvatarFallback>
    </Avatar>
  </div>
);

const ExpandableNameSearch = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const expanded = hovered || focused;

  return (
    <div
      className={cn(
        "flex h-9 shrink-0 items-center overflow-hidden rounded-full border border-dotted bg-background shadow-xs transition-[width] duration-300 ease-out",
        expanded ? "w-[220px]" : "w-9"
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => inputRef.current?.focus()}
        aria-label={t("Поиск по имени")}
        className="flex size-9 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        <LuSearch className="size-4" />
      </button>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setHovered(false);
        }}
        placeholder={t("Поиск по имени...")}
        className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
};

const rosterStudent = (
  student: TablePerfomance,
  themeId: string,
  courseId: string,
  locked: boolean,
  maxPoints: number
): StudentsAnswers => {
  const userId = Number(student.id);
  return {
    id: String(student.id),
    first_name: student.first_name,
    last_name: student.last_name,
    middle_name: student.middle_name ?? "",
    avatar: student.avatar ?? "",
    role: student.role,
    position: student.position ?? "",
    email: student.email,
    bio: student.bio ?? "",
    number_phone: student.number_phone ?? "",
    telegram_username: student.telegram_username ?? "",
    group: student.group ?? "",
    group_by: student.group_by,
    fullname: [student.last_name, student.first_name, student.middle_name]
      .filter(Boolean)
      .join(" "),
    locked,
    task: themeId,
    max_points: maxPoints,
    created_at: "",
    user_id: userId,
    course_id: courseId,
    status: false,
    points: null,
    missed_deadline: false,
    remarks: 0,
    pending_remarks: 0,
    files: [],
  };
};

const mergeEnrolledStudents = (
  answers: StudentsAnswers[],
  roster: TablePerfomance[] | undefined,
  themeId: string,
  courseId: string,
  locked: boolean,
  maxPoints: number
) => {
  const map = new Map<number, StudentsAnswers>();
  (Array.isArray(roster) ? roster : []).forEach((student) => {
    const userId = Number(student.id);
    if (!Number.isFinite(userId)) return;
    map.set(userId, rosterStudent(student, themeId, courseId, locked, maxPoints));
  });
  answers.forEach((student) => {
    map.set(student.user_id, {
      ...student,
      files: student.files ?? [],
      course_id: student.course_id || courseId,
      task: student.task || themeId,
    });
  });
  return [...map.values()];
};

const areAllStudentsLocked = (students: StudentsAnswers[]) =>
  students.length > 0 && students.every((student) => Boolean(student.locked));

const areAllStudentsUnlocked = (students: StudentsAnswers[]) =>
  students.length > 0 && students.every((student) => !student.locked);

const getRemarksUiStatus = (
  student: StudentsAnswers,
  remarks: Remark[]
): RemarksUiStatus => {
  const openRemarks = remarks.filter(
    (remark) =>
      Number(remark.student_id) === Number(student.user_id) &&
      String(remark.status).toLowerCase() !== RemarkStatus.APPROVED
  );

  if (openRemarks.length > 0) {
    const awaitingTeacher = openRemarks.some((remark) => {
      const status = String(remark.status).toLowerCase();
      if (status === RemarkStatus.RESPONDED || status === "student_replied") {
        return true;
      }
      const messages = remark.messages ?? [];
      const lastMessage = messages[messages.length - 1];
      return String(lastMessage?.sender_role ?? "").toLowerCase() === "student";
    });
    return awaitingTeacher ? "responded" : "pending";
  }

  if ((student.responded_remarks ?? 0) > 0) return "responded";
  if ((student.pending_remarks ?? 0) > 0) return "pending";
  return "none";
};

const StudentRemarksBadge = ({
  status,
  student,
  theme_id,
  compact = false,
  interactive = true,
}: {
  status: RemarksUiStatus;
  student: StudentsAnswers;
  theme_id?: string | null;
  compact?: boolean;
  interactive?: boolean;
}) => {
  const { t } = useTranslation();
  const title =
    status === "responded"
      ? t("Проверить ответ студента")
      : status === "pending"
        ? t("Замечания по работе")
        : t("Добавить замечание");

  const badge = (
    <Badge
      variant="outline"
      className={`gap-1 text-xs ${
        interactive ? "cursor-pointer" : "pointer-events-none cursor-default opacity-80"
      } ${
        compact ? "" : "flex px-1.5 text-muted-foreground [&_svg]:size-3"
      } ${
        status === "responded"
          ? "bg-blue-50 text-blue-700 border-blue-300 shadow-sm dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-700"
          : status === "pending"
            ? "bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800"
            : compact
              ? ""
              : ""
      }`}
    >
      {status === "responded" ? (
        <>
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
          </span>
          <LuMessageSquare className="text-blue-600 dark:text-blue-400" />
          {compact ? t("Ответил") : t("Студент ответил")}
        </>
      ) : status === "pending" ? (
        <>
          <LuMeh className="text-orange-500 dark:text-orange-400" />
          {compact ? t("Замечание") : t("Есть замечания")}
        </>
      ) : (
        <>
          <LuLaugh className="text-green-500 dark:text-green-400" />
          {compact ? t("Ок") : t("Замечаний нет")}
        </>
      )}
    </Badge>
  );

  if (!interactive) return badge;

  return (
    <SetComment
      text={title}
      id={student.id}
      theme_id={theme_id}
      student_id={student.user_id}
      submission_id={currentSubmissionIdFromStudent(student)}
    >
      {badge}
    </SetComment>
  );
};

const AccessInfoBadge = ({
  locked,
  compact = false,
}: {
  locked: boolean;
  compact?: boolean;
}) => {
  const { t } = useTranslation();
  return (
  <Badge
    variant="outline"
    className={`gap-1 text-xs pointer-events-none cursor-default opacity-80 ${
      compact ? "" : "flex px-1.5 text-muted-foreground [&_svg]:size-3"
    } ${
      locked
        ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800"
        : "bg-green-50 text-green-600 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-800"
    }`}
  >
    {locked ? (
      <>
        <LuLock className={compact ? "h-3 w-3" : undefined} />
        {compact ? t("Закрыт") : t("Доступ запрещен")}
      </>
    ) : (
      <>
        <LuKeyRound
          className={
            compact
              ? "h-3 w-3"
              : "text-green-500 dark:text-green-400"
          }
        />
        {compact ? t("Открыт") : t("Доступ открыт")}
      </>
    )}
  </Badge>
  );
};

const AccessToggle = ({
  locked,
  disabled,
  onChange,
  className,
  compact = false,
}: {
  locked: boolean;
  disabled?: boolean;
  onChange: (locked: boolean) => void;
  className?: string;
  compact?: boolean;
}) => {
  const { t } = useTranslation();
  return (
  <div
    className={cn(
      "inline-flex shrink-0 items-center rounded-full border bg-muted/40 p-0.5",
      disabled && "opacity-60",
      className
    )}
    onClick={(event) => event.stopPropagation()}
  >
      <button
      type="button"
      disabled={disabled}
      aria-pressed={locked}
      onClick={() => onChange(true)}
      className={cn(
        "flex items-center gap-1 rounded-full font-medium transition-colors disabled:cursor-not-allowed",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        locked
          ? "bg-red-500 text-white shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <LuLock className="h-3 w-3" />
      {t("Закрыт")}
    </button>
    <button
      type="button"
      disabled={disabled}
      aria-pressed={!locked}
      onClick={() => onChange(false)}
      className={cn(
        "flex items-center gap-1 rounded-full font-medium transition-colors disabled:cursor-not-allowed",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        !locked
          ? "bg-green-500 text-white shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <LuLockOpen className="h-3 w-3" />
      {t("Открыт")}
    </button>
  
  </div>
  );
};

const SubmissionStatusBadge = ({
  student,
  interactive = true,
  compact = false,
  gradingMode,
  themeId,
}: {
  student: StudentsAnswers;
  interactive?: boolean;
  compact?: boolean;
  gradingMode?: ThemeGradingMode;
  themeId?: string | null;
}) => {
  const { t } = useTranslation();
  const mode = gradingMode ?? resolveGradingMode(student);
  const isPassFail = mode === "pass_fail";
  const submitted = (student.files?.length ?? 0) > 0;
  const hasSavedPoints = !isPassFail && student.points !== null && student.points !== undefined;
  const label = isPassFail
    ? student.passed === true
      ? t("Зачтено")
      : student.passed === false
        ? t("Не зачтено")
        : submitted
          ? t("На проверке")
          : t("Не сдано")
    : hasSavedPoints
      ? t("Сдано на {{points}}", { points: student.points })
      : submitted
        ? t("На проверке")
        : t("Не сдано");
  const isPositive = isPassFail
    ? student.passed === true
    : hasSavedPoints && Number(student.points) > 0;
  const badge = (
    <Badge
      variant="outline"
      className={`gap-1 text-xs ${
        interactive ? "cursor-pointer" : "pointer-events-none cursor-default opacity-80"
      } ${
        compact ? "" : "flex px-1.5 text-muted-foreground [&_svg]:size-3"
      } ${
        isPositive
          ? "bg-green-50 text-green-600 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-800"
          : ""
      }`}
    >
      {isPositive ? (
        <LuThumbsUp
          className={
            compact
              ? "h-3 w-3"
              : "text-green-500 dark:text-green-400"
          }
        />
      ) : label === t("Не сдано") ? (
        <LuX className={compact ? "h-3 w-3" : undefined} />
      ) : null}
      {label}
    </Badge>
  );

  if (!interactive) return badge;

  return (
    <SetMark
      text={isPassFail ? t("Выставить зачет") : t("Выставить баллы")}
      points={student.points ?? 0}
      max_points={student.max_points}
      comment={student.comment}
      gradingMode={mode}
      passed={student.passed}
      id={student.id || undefined}
      userId={student.user_id}
      taskId={themeId || student.task || undefined}
    >
      {badge}
    </SetMark>
  );
};

const RemoveStudentFromCourseButton = ({
  student,
  courseId,
  isPending,
  onRemove,
}: {
  student: StudentsAnswers;
  courseId: string;
  isPending: boolean;
  onRemove: (student: StudentsAnswers) => void;
}) => {
  const { t } = useTranslation();
  return (
    <UseConfirmationDialog
      title={t("Удалить студента с курса?")}
      description={t("{{name}} будет исключён из курса. Это действие нельзя отменить.", { name: student.fullname })}
      onConfirm={() => onRemove(student)}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-100 pointer-events-auto [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:focus-visible:opacity-100 [@media(hover:hover)]:focus-visible:pointer-events-auto"
          disabled={isPending || !courseId}
          onClick={(event) => event.stopPropagation()}
          aria-label={t("Удалить из курса")}
        >
          <LuTrash2 />
        </Button>
      }
    />
  );
};

const ListOfStudentsWithAnswers = ({
  data,
  isLoading,
  error,
  refetch,
  theme_id,
  mode = "answers",
}: {
  data: StudentsAnswers[];
  isLoading?: boolean;
  refetch: () => void;
  error?: Error | null;
  theme_id?: string | null;
  mode?: StudentsListMode;
}) => {
  const { t } = useTranslation();
  const isAccessMode = mode === "access";
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const fallbackCourseId = useCourseId();

  const toggleExpand = (studentId: string) => {
    setExpandedId(expandedId === studentId ? null : studentId);
  };

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value.toLowerCase());
  };

  const courseIdForTheme = String(
    data.find((student) => student.course_id)?.course_id || fallbackCourseId || ""
  );
  const { data: courseDetails } = useQuery({
    ...courseQueries.allTasks(courseIdForTheme || null),
    enabled: Boolean(courseIdForTheme && theme_id),
  });
  const {
    data: roster,
    isLoading: isRosterLoading,
    error: rosterError,
  } = useQuery(courseQueries.allStudentPerfomance(courseIdForTheme || null));
  const currentTheme = courseDetails?.detail?.find(
    (task) => task.id === theme_id
  );
  const storedThemeLocked = currentTheme?.locked;
  const canReceivePoints = isSubmittableTheme(currentTheme);
  const uniqueData: StudentsAnswers[] = useMemo(
    () =>
      mergeEnrolledStudents(
        data,
        roster,
        theme_id || "",
        courseIdForTheme,
        Boolean(storedThemeLocked),
        currentTheme?.max_points ?? 0
      ),
    [
      data,
      roster,
      theme_id,
      courseIdForTheme,
      storedThemeLocked,
      currentTheme?.max_points,
    ]
  );
  const currentGradingMode = resolveGradingMode(currentTheme);

  const { data: themeRemarks = [] } = useQuery({
    ...remarksQueries.byTheme(theme_id ?? null),
    enabled: !!theme_id && canReceivePoints,
  });
  const { hasAccess: hasAntiplagPermission } = useHasAntiplagiatPermission();
  const isAntiplagTheme = Boolean(
    currentTheme && isAntiplagiatThemeType(currentTheme.type_less)
  );
  const canSendToAntiplag = hasAntiplagPermission && isAntiplagTheme;

  const { mutate: sendToAntiplagiat, isPending: isSendingAntiplag } = useMutation({
    mutationFn: ({ media_id, user_id }: { media_id: string; user_id?: number }) =>
      checkAntiplagiatFile({ media_id, user_id }),
    onSuccess: () => {
      toast.success(t("Файл отправлен на проверку в Антиплагиат"));
      refetch();
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        error?.message ||
        t("Ошибка отправки на проверку");
      toast.error(msg);
    },
  });


  const {
    groups,
    activeGroupIds,
    isLoading: isGroupsLoading,
    isPending: isGroupsPending,
    addGroup,
    editGroup,
    removeGroup,
    toggleGroup,
  } = useCourseStudentGroups(courseIdForTheme || null);

  const filteredData = uniqueData.filter(
    (student) =>
      student.fullname.toLowerCase().includes(searchQuery) &&
      studentMatchesActiveGroups(student.user_id, groups, activeGroupIds)
  );

  const groupDotsFor = (userId: number) =>
    studentActiveGroupDots(userId, groups, activeGroupIds);
  
  const { mutate: change_permission, isPending: isPermissionPending } =
    courseQueries.edit_permission();
  const { mutate: setAccessForAll, isPending: isAccessPending } =
    courseQueries.set_theme_access_for_all();
  const { mutate: editTheme, isPending: isThemeEditPending } =
    courseQueries.edit_theme();
  const { mutate: removeStudent, isPending: isRemovePending } =
    courseQueries.remove_student();

  const isThemeClosed = areAllStudentsLocked(uniqueData);
  const isThemeOpen = areAllStudentsUnlocked(uniqueData);
  const syncedThemeKey = useRef<string | null>(null);

  useEffect(() => {
    syncedThemeKey.current = null;
    setSelectedUserIds([]);
  }, [theme_id]);

  useEffect(() => {
    if (
      !theme_id ||
      uniqueData.length === 0 ||
      typeof storedThemeLocked !== "boolean" ||
      isLoading ||
      isPermissionPending ||
      isAccessPending ||
      isThemeEditPending
    ) {
      return;
    }
    if (isThemeClosed === storedThemeLocked) return;
    const key = `${theme_id}:${isThemeClosed}`;
    if (syncedThemeKey.current === key) return;
    syncedThemeKey.current = key;
    editTheme({
      id: theme_id,
      data: { locked: isThemeClosed },
      silent: true,
    });
  }, [
    theme_id,
    uniqueData.length,
    isThemeClosed,
    storedThemeLocked,
    isLoading,
    isPermissionPending,
    isAccessPending,
    isThemeEditPending,
    editTheme,
  ]);

  const handlePermission = (student: StudentsAnswers, locked?: boolean) => {
    const nextLocked = locked ?? !student.locked;
    if (student.locked === nextLocked) return;
    const nextStudents = uniqueData.map((item) =>
      item.user_id === student.user_id ? { ...item, locked: nextLocked } : item
    );
    const nextThemeClosed = areAllStudentsLocked(nextStudents);
    const currentlyThemeClosed = areAllStudentsLocked(uniqueData);

    change_permission({
      id: student.task,
      data: {
        locked: nextLocked,
        users: [student.user_id],
      },
      ...(nextThemeClosed !== currentlyThemeClosed
        ? { themeLocked: nextThemeClosed }
        : {}),
    });
  };

  const handleAccessForAll = (locked: boolean) => {
    const taskId = theme_id || uniqueData[0]?.task;
    if (!taskId) return;
    setAccessForAll({
      id: taskId,
      locked,
      users: uniqueData.map((student) => student.user_id),
    });
  };

  const toggleStudentSelected = (userId: number, checked: boolean) => {
    setSelectedUserIds((prev) => {
      if (checked) {
        return prev.includes(userId) ? prev : [...prev, userId];
      }
      return prev.filter((id) => id !== userId);
    });
  };

  const filteredSelectedCount = filteredData.filter((student) =>
    selectedUserIds.includes(student.user_id)
  ).length;
  const allFilteredSelected =
    filteredData.length > 0 && filteredSelectedCount === filteredData.length;
  const someFilteredSelected =
    filteredSelectedCount > 0 && !allFilteredSelected;

  const toggleSelectAllFiltered = (checked: boolean) => {
    const filteredIds = filteredData.map((student) => student.user_id);
    if (checked) {
      setSelectedUserIds((prev) => [...new Set([...prev, ...filteredIds])]);
      return;
    }
    const filteredIdSet = new Set(filteredIds);
    setSelectedUserIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
  };

  const handleAccessForSelected = (locked: boolean) => {
    const taskId = theme_id || uniqueData[0]?.task;
    if (!taskId || selectedUserIds.length === 0) return;

    const selectedSet = new Set(selectedUserIds);
    const nextStudents = uniqueData.map((item) =>
      selectedSet.has(item.user_id) ? { ...item, locked } : item
    );
    const nextThemeClosed = areAllStudentsLocked(nextStudents);
    const currentlyThemeClosed = areAllStudentsLocked(uniqueData);

    change_permission(
      {
        id: taskId,
        data: {
          locked,
          users: selectedUserIds,
        },
        ...(nextThemeClosed !== currentlyThemeClosed
          ? { themeLocked: nextThemeClosed }
          : {}),
      },
      {
        onSuccess: () => setSelectedUserIds([]),
      }
    );
  };

  const handleRemoveStudent = (student: StudentsAnswers) => {
    const courseId = String(student.course_id || fallbackCourseId || "");
    if (!courseId || !student.user_id) return;
    removeStudent({
      courseId,
      studentId: student.user_id,
    });
  };

  const studentCourseId = (student: StudentsAnswers) =>
    String(student.course_id || fallbackCourseId || "");

  // Render card skeleton for loading state (mobile/tablet)
  const renderCardSkeleton = () => (
    <div className="flex flex-col gap-1.5">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-center gap-2 rounded-lg border px-2.5 py-2">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-6 w-24 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );

  // Render student cards for mobile/tablet
  const renderStudentCards = () => (
    <div className="space-y-1.5">
      {filteredData.length === 0 ? (
        <Empty className="min-h-48 border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LuUsers />
            </EmptyMedia>
            <EmptyTitle>{t("Студенты не найдены")}</EmptyTitle>
            <EmptyDescription>
              {t("Измените поиск или выбранные группы.")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <SpringPopupList>
          {filteredData.map((student) => {
            const hasUnreadFiles = student.files.some((file) => !file.is_read?.is_read);
            const isExpanded = expandedId === student.id;
            const remarksStatus = getRemarksUiStatus(student, themeRemarks);
            const card = (
                <Card className={`group gap-0 overflow-hidden py-0 shadow-none transition-all duration-300 ${
                  isExpanded && !isAccessMode
                    ? "ring-2 ring-primary/20"
                    : canReceivePoints && remarksStatus === "responded"
                      ? "ring-2 ring-blue-300/80 dark:ring-blue-700/60"
                      : ""
                }`}>
                  <CardHeader className="gap-1 px-2.5 py-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <div className="flex min-w-[9rem] flex-1 items-center gap-2">
                        {isAccessMode && (
                        <Checkbox
                          checked={selectedUserIds.includes(student.user_id)}
                          onCheckedChange={(checked) =>
                            toggleStudentSelected(student.user_id, !!checked)
                          }
                          onClick={(event) => event.stopPropagation()}
                          aria-label={t("Выбрать {{name}}", { name: student.fullname })}
                          className="shrink-0"
                        />
                        )}
                        <StudentListAvatar
                          student={student}
                          dots={groupDotsFor(student.user_id)}
                          className="h-8 w-8"
                          fallbackClassName="bg-primary/10 text-primary text-xs"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="font-medium text-sm leading-tight truncate">{student.fullname}</p>
                            {!isAccessMode && (
                            <RemoveStudentFromCourseButton
                              student={student}
                              courseId={studentCourseId(student)}
                              isPending={isRemovePending}
                              onRemove={handleRemoveStudent}
                            />
                            )}
                            {!isAccessMode && student.files.length > 0 && (hasUnreadFiles ? (
                              <UseTooltip text={t("Есть непрочитанные файлы")}>
                                <Badge className="gap-1 bg-orange-50 text-orange-600 border-orange-200 text-xs px-1.5 py-0 shrink-0 dark:bg-orange-950/30 dark:text-orange-400 dark:border-orange-800">
                                  <LuMessageCircleWarning className="h-3 w-3" />
                                  {t("Новое")}
                                </Badge>
                              </UseTooltip>
                            ) : (
                              <UseTooltip text={t("Все файлы просмотрены")}>
                                <LuCheckCheck className="h-4 w-4 text-blue-500 shrink-0" />
                              </UseTooltip>
                            ))}
                          </div>
                          <p className="truncate text-[11px] leading-tight text-muted-foreground">{student.group}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1 shrink-0">
                        {!isAccessMode && student.files.length > 0 && (() => {
                          const firstFile = student.files[0];
                          if (firstFile.antiplagiat) {
                            return (
                              <AntiplagiatBadge
                                ap={firstFile.antiplagiat}
                                answersQueryKey={["answer-task", theme_id]}
                              />
                            );
                          }
                          if (canSendToAntiplag) {
                            return (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 px-2 text-xs text-primary border-primary/30 hover:bg-primary/10 shadow-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  sendToAntiplagiat({
                                    media_id: firstFile.id,
                                    user_id: student.user_id,
                                  });
                                }}
                                disabled={isSendingAntiplag}
                              >
                                <LuShieldCheck className="size-3.5 shrink-0" />
                                <span className="hidden sm:inline">{t("Отправить на Антиплагиат")}</span>
                                <span className="sm:hidden">{t("Антиплагиат")}</span>
                              </Button>
                            );
                          }
                          return null;
                        })()}
                        {isAccessMode && (
                          <AccessToggle
                            compact
                            locked={Boolean(student.locked)}
                            disabled={isPermissionPending}
                            onChange={(locked) => handlePermission(student, locked)}
                          />
                        )}
                        {!isAccessMode && student.files.length > 0 && (
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0">
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </Button>
                          </CollapsibleTrigger>
                        )}
                      </div>
                    </div>
                    
                    {!isAccessMode && (
                    <div className="flex flex-wrap gap-1">
                      {canReceivePoints && (
                      <div className="flex flex-wrap items-center gap-1">
                      <SubmissionStatusBadge
                        gradingMode={currentGradingMode}
                        student={student}
                        interactive={!isAccessMode}
                        compact
                        themeId={theme_id}
                      />
                      <MissedDeadlineBadge missed={student.missed_deadline} />
                      </div>
                      )}
                      
                      <AccessInfoBadge locked={Boolean(student.locked)} compact />
                      
                      {canReceivePoints && (
                      <StudentRemarksBadge
                        status={remarksStatus}
                        student={student}
                        theme_id={theme_id}
                        compact
                        interactive={!isAccessMode}
                      />
                      )}
                    </div>
                    )}
                  </CardHeader>
                  
                  {/* Files section */}
                  {!isAccessMode && (
                  <CollapsibleContent>
                    <CardContent className="px-2.5 pt-0 pb-2">
                      <div className="pt-3 border-t border-border/50 space-y-2">
                        <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <LuFile className="h-3.5 w-3.5" />
                          {t("Файлы ({{count}})", { count: student.files.length })}
                        </p>
                        <AnswerVersionList
                          groups={groupsFromStudent(student)}
                          layout="stack"
                          fileClassName="w-full max-w-full"
                          markAsReadOnOpen
                          onRead={refetch}
                          answersQueryKey={["answer-task", theme_id]}
                          isAntiplagiatTheme={isAntiplagTheme}
                          onSendToAntiplag={
                            canSendToAntiplag
                              ? (fileId) =>
                                  sendToAntiplagiat({
                                    media_id: fileId,
                                    user_id: student.user_id,
                                  })
                              : undefined
                          }
                        />
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                  )}
                </Card>
            );

            if (isAccessMode) {
              return <div key={student.user_id}>{card}</div>;
            }

            return (
              <Collapsible
                key={student.user_id}
                open={isExpanded}
                onOpenChange={() => toggleExpand(student.id)}
              >
                {card}
              </Collapsible>
            );
          })}
        </SpringPopupList>
      )}
    </div>
  );

  // Render table skeleton for loading state (desktop)
  const renderTableSkeleton = () => (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {isAccessMode && <TableHead className="w-10" />}
            <TableHead className="w-[300px]">{t("Имя студента")}</TableHead>
            {canReceivePoints && (
              <TableHead className="w-[100px]">{t("Статус сдачи")}</TableHead>
            )}
            {!isAccessMode && <TableHead>{t("Доступ")}</TableHead>}
            {canReceivePoints && (
              <TableHead className="w-[130px]">{t("Замечания")}</TableHead>
            )}
            {isAccessMode && <TableHead className="w-[180px]" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...Array(5)].map((_, index) => (
            <TableRow key={index} className="py-2">
              {isAccessMode && (
                <TableCell>
                  <Skeleton className="h-4 w-4" />
                </TableCell>
              )}
              <TableCell className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-4 w-40" />
              </TableCell>
              {canReceivePoints && (
                <TableCell>
                  <Skeleton className="h-4 w-16" />
                </TableCell>
              )}
              {!isAccessMode && (
                <TableCell>
                  <Skeleton className="h-4 w-12" />
                </TableCell>
              )}
              {canReceivePoints && (
                <TableCell>
                  <Skeleton className="h-4 w-25" />
                </TableCell>
              )}
              {isAccessMode && (
                <TableCell>
                  <Skeleton className="h-8 w-28 ml-auto" />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  // Render table for desktop
  const renderTable = () => (
    <div className="rounded-md border">
      <Table>
        <TableHeader className="bg-muted">
          <TableRow className="hover:bg-transparent">
            {isAccessMode && (
            <TableHead className="w-10">
              <Checkbox
                checked={
                  allFilteredSelected
                    ? true
                    : someFilteredSelected
                      ? "indeterminate"
                      : false
                }
                onCheckedChange={(checked) =>
                  toggleSelectAllFiltered(checked === true)
                }
                aria-label={t("Выбрать всех студентов")}
                disabled={filteredData.length === 0}
              />
            </TableHead>
            )}
            <TableHead className="w-[150px]">{t("Студент")}</TableHead>
            {canReceivePoints && (
              <TableHead className="w-[130px]">{t("Статус сдачи")}</TableHead>
            )}
            {!isAccessMode && (
              <TableHead className="w-[130px]">{t("Доступ")}</TableHead>
            )}
            {canReceivePoints && (
              <TableHead className="w-[130px]">{t("Замечания")}</TableHead>
            )}
            <TableHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {filteredData.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={canReceivePoints ? 5 : 3}
                className="h-24 text-center text-muted-foreground"
              >
                {t("Студенты не найдены. Измените поиск или выбранные группы.")}
              </TableCell>
            </TableRow>
          ) : (
          filteredData.map((student) => {
            const remarksStatus = getRemarksUiStatus(student, themeRemarks);
            const answersColSpan = canReceivePoints ? 5 : 3;
            return (
            <React.Fragment key={student.user_id}>
              <TableRow
                className={`group ${expandedId === student.id && !isAccessMode ? "border-b-0" : ""} ${
                  canReceivePoints && remarksStatus === "responded"
                    ? "bg-blue-50/70 dark:bg-blue-950/20"
                    : ""
                }`}
              >
                {isAccessMode && (
                <TableCell className="w-10">
                  <Checkbox
                    checked={selectedUserIds.includes(student.user_id)}
                    onCheckedChange={(checked) =>
                      toggleStudentSelected(student.user_id, !!checked)
                    }
                    onClick={(event) => event.stopPropagation()}
                    aria-label={t("Выбрать {{name}}", { name: student.fullname })}
                  />
                </TableCell>
                )}
                <TableCell className="font-medium flex items-center gap-3 overflow-visible">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <StudentListAvatar
                      student={student}
                      dots={groupDotsFor(student.user_id)}
                      fallbackClassName="bg-primary/10 text-primary text-xs"
                    />

                    <p className="truncate">{student.fullname}</p>
                    {!isAccessMode && (
                    <RemoveStudentFromCourseButton
                      student={student}
                      courseId={studentCourseId(student)}
                      isPending={isRemovePending}
                      onRemove={handleRemoveStudent}
                    />
                    )}
                  </div>

                  {!isAccessMode && student.files.length > 0 && (student.files.some((file) => !file.is_read?.is_read) ? (
                    <UseTooltip text={t("Новый не просмотренный файл!")}>
                      <LuMessageCircleWarning className="text-orange-500" />
                    </UseTooltip>
                  ) : (
                    <UseTooltip text={t("Все файлы просмотренны")}>
                      <LuCheckCheck className="text-blue-500" />
                    </UseTooltip>
                  ))}
                </TableCell>
                {canReceivePoints && (
                <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                    <SubmissionStatusBadge
                        gradingMode={currentGradingMode}
                      student={student}
                      interactive={!isAccessMode}
                      themeId={theme_id}
                    />
                    <MissedDeadlineBadge missed={student.missed_deadline} />
                    </div>
                </TableCell>
                )}
                {!isAccessMode && (
                <TableCell>
                  <AccessInfoBadge locked={Boolean(student.locked)} />
                </TableCell>
                )}
                {canReceivePoints && (
                <TableCell>
                  <StudentRemarksBadge
                    status={remarksStatus}
                    student={student}
                    theme_id={theme_id}
                    interactive={!isAccessMode}
                  />
                </TableCell>
                )}

                <TableCell className="text-right">
                  {isAccessMode ? (
                    <div className="flex items-center justify-end">
                      <AccessToggle
                        locked={Boolean(student.locked)}
                        disabled={isPermissionPending}
                        onChange={(locked) => handlePermission(student, locked)}
                      />
                    </div>
                  ) : (
                  <div className="flex items-center justify-end gap-2">
                    {!isAccessMode && student.files.length > 0 && (() => {
                      const firstFile = student.files[0];
                      if (firstFile.antiplagiat) {
                        return (
                          <AntiplagiatBadge
                            ap={firstFile.antiplagiat}
                            answersQueryKey={["answer-task", theme_id]}
                          />
                        );
                      }
                      if (canSendToAntiplag) {
                        return (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 px-2.5 text-xs text-primary border-primary/30 hover:bg-primary/10 shadow-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              sendToAntiplagiat({
                                media_id: firstFile.id,
                                user_id: student.user_id,
                              });
                            }}
                            disabled={isSendingAntiplag}
                          >
                            <LuShieldCheck className="size-3.5 shrink-0" />
                            {t("Отправить на Антиплагиат")}
                          </Button>
                        );
                      }
                      return null;
                    })()}
                    {student.files.length > 0 && (
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center cursor-pointer text-muted-foreground hover:text-foreground"
                        onClick={() => toggleExpand(student.id)}
                      >
                        {expandedId === student.id ? (
                          <ChevronDown strokeWidth={1} />
                        ) : (
                          <ChevronRight strokeWidth={1} />
                        )}
                      </button>
                    )}
                  </div>
                  )}
                </TableCell>
              </TableRow>

              {!isAccessMode && expandedId === student.id && student.files.length > 0 && (
                <TableRow
                  key={`expanded-${student.id}`}
                  className="hover:bg-transparent"
                >
                  <TableCell colSpan={answersColSpan} className="pt-0 pb-3">
                    <div className="py-1">
                      <AnswerVersionList
                        groups={groupsFromStudent(student)}
                        fileClassName="min-w-[240px] flex-1 max-w-md"
                        markAsReadOnOpen
                        onRead={refetch}
                        answersQueryKey={["answer-task", theme_id]}
                        isAntiplagiatTheme={isAntiplagTheme}
                        onSendToAntiplag={
                          canSendToAntiplag
                            ? (fileId) =>
                                sendToAntiplagiat({
                                  media_id: fileId,
                                  user_id: student.user_id,
                                })
                            : undefined
                        }
                      />
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </React.Fragment>
            );
          })
          )}
        </TableBody>
      </Table>
    </div>
  );

  const waitingForStudents =
    Boolean(isLoading) || (data.length === 0 && isRosterLoading);

  if (waitingForStudents) {
    return (
      <>
        {/* Mobile skeleton */}
        <div className="block lg:hidden">
          {renderCardSkeleton()}
        </div>
        {/* Desktop skeleton */}
        <div className="hidden lg:block">
          {renderTableSkeleton()}
        </div>
      </>
    );
  }

  if (uniqueData.length === 0 && (error || rosterError)) {
    return (
      <p className="text-center">
        {(error || rosterError)?.message}
      </p>
    );
  }

  if (!uniqueData.length) {
    return (
      <Empty className="h-full min-h-48 border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LuUsers />
          </EmptyMedia>
          <EmptyTitle>{t("Пока нет студентов")}</EmptyTitle>
          <EmptyDescription>
            {t("Студенты появятся здесь после записи на курс.")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Access summary */}
      {isAccessMode && (
        <div className="grid grid-cols-3 gap-1.5">
          <div className="flex flex-col gap-0.5 rounded-md border bg-muted/30 px-2 py-1.5">
            <span className="text-[10px] leading-tight text-muted-foreground sm:text-xs">{t("Всего студентов")}</span>
            <span className="text-base font-semibold leading-none">{uniqueData.length}</span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-md border border-green-200 bg-green-50 px-2 py-1.5 dark:border-green-800 dark:bg-green-950/30">
            <span className="flex items-center gap-1 text-[10px] leading-tight text-green-700 sm:text-xs dark:text-green-400">
              <LuLockOpen className="h-3 w-3 shrink-0" /> {t("Доступ открыт")}
            </span>
            <span className="text-base font-semibold leading-none text-green-700 dark:text-green-400">
              {uniqueData.filter((student) => !student.locked).length}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 dark:border-red-800 dark:bg-red-950/30">
            <span className="flex items-center gap-1 text-[10px] leading-tight text-red-700 sm:text-xs dark:text-red-400">
              <LuLock className="h-3 w-3 shrink-0" /> {t("Доступ закрыт")}
            </span>
            <span className="text-base font-semibold leading-none text-red-700 dark:text-red-400">
              {uniqueData.filter((student) => student.locked).length}
            </span>
          </div>
        </div>
      )}

      {/* Search and filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <ExpandableNameSearch value={searchQuery} onChange={handleSearch} />
          <StudentGroupFilterBar
            groups={groups}
            activeGroupIds={activeGroupIds}
            students={uniqueData}
            isLoading={isGroupsLoading}
            isPending={isGroupsPending || !courseIdForTheme}
            onToggleGroup={toggleGroup}
            onRemoveGroup={removeGroup}
            onCreateGroup={addGroup}
            onEditGroup={editGroup}
          />
        </div>

        {isAccessMode && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedUserIds.length > 0 && (
              <Badge variant="secondary" className="gap-1 text-xs">
                {t("Выбрано: {{count}}", { count: selectedUserIds.length })}
              </Badge>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <LuShieldCheck className="text-primary" />
                  {t("Действия с доступом")}
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  disabled={isAccessPending || isThemeOpen}
                  onClick={() => handleAccessForAll(false)}
                >
                  <LuLockOpen className="text-green-500" />
                  {t("Открыть доступ всем")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isAccessPending || isThemeClosed}
                  onClick={() => handleAccessForAll(true)}
                >
                  <LuLock className="text-red-500" />
                  {t("Закрыть доступ всем")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={isPermissionPending || selectedUserIds.length === 0}
                  onClick={() => handleAccessForSelected(false)}
                >
                  <LuLockOpen className="text-green-500" />
                  {t("Открыть выбранным")}
                  {selectedUserIds.length > 0 ? ` (${selectedUserIds.length})` : ""}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isPermissionPending || selectedUserIds.length === 0}
                  onClick={() => handleAccessForSelected(true)}
                >
                  <LuLock className="text-red-500" />
                  {t("Закрыть выбранным")}
                  {selectedUserIds.length > 0 ? ` (${selectedUserIds.length})` : ""}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {/* Mobile and Tablet view (cards) */}
      <div className="block lg:hidden space-y-3">
        {isAccessMode && filteredData.length > 0 && (
          <div className="flex items-center gap-2">
            <Checkbox
              checked={
                allFilteredSelected
                  ? true
                  : someFilteredSelected
                    ? "indeterminate"
                    : false
              }
              onCheckedChange={(checked) =>
                toggleSelectAllFiltered(checked === true)
              }
              aria-label={t("Выбрать всех студентов")} />
            <span className="text-sm text-muted-foreground">{t("Выбрать всех на странице")}</span>
          </div>
        )}
        {renderStudentCards()}
      </div>

      {/* Desktop view (table) */}
      <div className="hidden lg:block">
        {renderTable()}
      </div>
    </div>
  );
};

export default ListOfStudentsWithAnswers;
