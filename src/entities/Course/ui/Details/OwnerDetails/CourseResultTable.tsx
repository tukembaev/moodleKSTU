import { useMutation, useQuery } from "@tanstack/react-query";
import { resolveGradingMode } from "features/Course/forms/add-theme/add-theme-constants";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { LuCheckCheck, LuDownload, LuTrash2 } from "react-icons/lu";
import { toast } from "sonner";
import { apiErrorDetailAsync } from "entities/Course/lib/apiErrorDetail";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { exportCoursePerformance } from "entities/Course/model/services/courseAPI";
import type { TablePerfomance } from "entities/Course/model/types/course";
import { UseConfirmationDialog } from "shared/components";
import { useAuth } from "shared/hooks";
import { fallbackSpreadsheetFileName } from "shared/lib/downloadFile";
import { useCourseId } from "shared/lib/navigation/hidden-ids";
import { Avatar, AvatarFallback, AvatarImage } from "shared/shadcn/ui/avatar";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import { Skeleton } from "shared/shadcn/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "shared/shadcn/ui/table";
import StudentDetailDialog from "./StudentCourseDetail";
import { studentAvatarSrc, studentInitials } from "./studentAvatar";

const RemoveStudentFromCourseButton = ({
  student,
  courseId,
  isPending,
  onRemove,
}: {
  student: TablePerfomance;
  courseId: string;
  isPending: boolean;
  onRemove: (student: TablePerfomance) => void;
}) => {
  const { t } = useTranslation();
  const name = `${student.first_name} ${student.last_name}`.trim();
  return (
    <UseConfirmationDialog
      title={t("Удалить студента с курса?")}
      description={t("{{name}} будет исключён из курса. Это действие нельзя отменить.", { name })}
      onConfirm={() => onRemove(student)}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive opacity-100 pointer-events-auto [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:pointer-events-auto [@media(hover:hover)]:focus-visible:opacity-100"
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

const CourseResultTable = () => {
  const { t } = useTranslation();
  const id = useCourseId();
  const { isStudent, isAuthenticated } = useAuth();
  const [exportForbidden, setExportForbidden] = useState(false);
  const { data, isLoading } = useQuery(
    courseQueries.allStudentPerfomance(id as string)
  );
  const { data: courseModules } = useQuery(
    courseQueries.courseModules(id || "")
  );

  const canExport =
    Boolean(id) && isAuthenticated && !isStudent && !exportForbidden;

  const { mutate: removeStudent, isPending: isRemovePending } =
    courseQueries.remove_student();

  const exportMutation = useMutation({
    mutationFn: () =>
      exportCoursePerformance(
        id as string,
        fallbackSpreadsheetFileName(courseModules?.discipline_name)
      ),
    onError: async (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        setExportForbidden(true);
      }
      toast.error(
        await apiErrorDetailAsync(error, t("Не удалось экспортировать ведомость"))
      );
    },
  });

  const exportButton = canExport ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="w-full sm:w-auto"
      disabled={exportMutation.isPending}
      onClick={() => exportMutation.mutate()}
    >
      {exportMutation.isPending ? (
        <Loader2 className="animate-spin" />
      ) : (
        <LuDownload />
      )}
      {exportMutation.isPending
        ? t("Экспортируем...")
        : t("Экспортировать в Excel")}
    </Button>
  ) : null;

  if (isLoading) {
    return (
      <div className="mt-4 flex flex-col gap-3">
        {exportButton ? (
          <div className="flex justify-end">{exportButton}</div>
        ) : null}
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-full min-w-[12rem]">{t("Имя студента")}</TableHead>
                <TableHead className="w-0 whitespace-nowrap text-center">{t("Группа")}</TableHead>
                <TableHead className="w-0 whitespace-nowrap text-center">{t("Баллы за задания")}</TableHead>
                <TableHead className="w-0 whitespace-nowrap text-center">{t("Баллы за тесты")}</TableHead>
                <TableHead className="w-0 whitespace-nowrap text-center">{t("Итого")}</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>

            <TableBody>
              {[...Array(5)].map((_, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Skeleton className="h-8 w-8 sm:h-10 sm:w-10 rounded-full shrink-0" />
                      <Skeleton className="h-4 sm:h-6 w-24 sm:w-32" />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 sm:h-6 w-16 sm:w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 sm:h-6 w-16 sm:w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 sm:h-6 w-16 sm:w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 sm:h-6 w-16 sm:w-20" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-6 sm:h-8 w-12 sm:w-16" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  const rows = (data ?? []).map((student) => {
    const pointsThemes = student.themes.filter(
      (theme) => resolveGradingMode(theme) === "points"
    );
    const themesPoints = pointsThemes.reduce((sum, theme) => sum + (theme.stud_points || 0), 0);
    const themesMaxPoints = pointsThemes.reduce((sum, theme) => sum + theme.max_points, 0);
    const studentTests = student.tests ?? [];
    const testsPoints = studentTests.reduce((sum, test) => sum + (test.result || 0), 0);
    const testsMaxPoints = studentTests.reduce((sum, test) => sum + test.max_points, 0);
    return {
      student,
      themesPoints,
      themesMaxPoints,
      testsPoints,
      testsMaxPoints,
    };
  });

  return (
    <div className="mt-4 flex flex-col gap-3">
      {exportButton ? (
        <div className="flex justify-end">{exportButton}</div>
      ) : null}
      <div className="flex flex-col gap-1.5 lg:hidden">
        {rows.map(({ student, themesPoints, themesMaxPoints, testsPoints, testsMaxPoints }) => (
          <div
            key={student.id}
            className="group flex items-center gap-2 rounded-lg border bg-card px-2.5 py-2"
          >
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarImage
                src={studentAvatarSrc(student)}
                alt={`${student.first_name} ${student.last_name}`}
              />
              <AvatarFallback className="bg-primary/10 text-xs text-primary">
                {studentInitials(student)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-medium leading-tight">
                  {`${student.first_name} ${student.last_name}`}
                </p>
                <RemoveStudentFromCourseButton
                  student={student}
                  courseId={id || ""}
                  isPending={isRemovePending}
                  onRemove={(item) => {
                    if (!id) return;
                    removeStudent({ courseId: id, studentId: item.id });
                  }}
                />
                {student.is_end && (
                  <Badge
                    variant="outline"
                    className="h-5 shrink-0 gap-1 px-1 text-[10px] text-muted-foreground"
                  >
                    <LuCheckCheck className="text-green-500" />
                    {t("Сдано")}
                  </Badge>
                )}
              </div>
              <p className="truncate text-[11px] text-muted-foreground">{student.group || "—"}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
                  {t("Задания")} {themesPoints}/{themesMaxPoints}
                </Badge>
                <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
                  {t("Тесты")} {testsPoints}/{testsMaxPoints}
                </Badge>
                <Badge className="h-5 px-1.5 text-[10px] font-semibold">
                  {themesPoints + testsPoints}/{student.max_points_course}
                </Badge>
              </div>
            </div>
            <StudentDetailDialog student={student} />
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-md border lg:block">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-full min-w-[12rem]">{t("Имя студента")}</TableHead>
              <TableHead className="w-0 whitespace-nowrap text-center">{t("Группа")}</TableHead>
              <TableHead className="w-0 whitespace-nowrap text-center">{t("Баллы за задания")}</TableHead>
              <TableHead className="w-0 whitespace-nowrap text-center">{t("Баллы за тесты")}</TableHead>
              <TableHead className="w-0 whitespace-nowrap text-center">{t("Итого")}</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map(({ student, themesPoints, themesMaxPoints, testsPoints, testsMaxPoints }) => {
              return (
                <TableRow key={student.id} className="group">
                  <TableCell className="w-full font-medium">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Avatar className="h-8 w-8 sm:h-10 sm:w-10 shrink-0">
                        <AvatarImage
                          src={studentAvatarSrc(student)}
                          alt={`${student.first_name} ${student.last_name}`}
                        />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs sm:text-sm">
                          {studentInitials(student)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <p className="truncate text-sm sm:text-base">{`${student.first_name} ${student.last_name}`}</p>
                          <RemoveStudentFromCourseButton
                            student={student}
                            courseId={id || ""}
                            isPending={isRemovePending}
                            onRemove={(item) => {
                              if (!id) return;
                              removeStudent({ courseId: id, studentId: item.id });
                            }}
                          />
                        </div>
                        {student.is_end && (
                          <Badge
                            variant="outline"
                            className="flex gap-1 px-1 sm:px-1.5 text-muted-foreground [&_svg]:size-3 w-fit mt-1 text-xs"
                          >
                            <LuCheckCheck className="text-green-500 dark:text-green-400" />
                            {t("Сдано")}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="w-0 whitespace-nowrap text-center text-sm sm:text-base">{student.group || '—'}</TableCell>
                  <TableCell className="w-0 whitespace-nowrap text-center">
                    <Badge variant="secondary" className="font-semibold text-xs sm:text-sm">
                      {themesPoints} / {themesMaxPoints}
                    </Badge>
                  </TableCell>
                  <TableCell className="w-0 whitespace-nowrap text-center">
                    <Badge variant="secondary" className="font-semibold text-xs sm:text-sm">
                      {testsPoints} / {testsMaxPoints}
                    </Badge>
                  </TableCell>
                  <TableCell className="w-0 whitespace-nowrap text-center">
                    <Badge className="font-semibold text-xs sm:text-sm">
                      {themesPoints + testsPoints} / {student.max_points_course}
                    </Badge>
                  </TableCell>
                  <TableCell className="w-0 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-1 sm:gap-2">
                      <StudentDetailDialog student={student} />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default CourseResultTable;
