import { useTranslation } from "react-i18next";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "shared/shadcn/ui/dialog";
  import { SetMark } from "features/Course/hooks/SetMark";
  import { useState } from "react";
  import { TablePerfomance, ThemeGradingMode } from "entities/Course/model/types/course";
  import { resolveGradingMode } from "features/Course/forms/add-theme/add-theme-constants";
  import { ThemeResultLabel } from "entities/Course/ui/ThemeResultLabel";
  import { MissedDeadlineBadge } from "entities/Course/ui/MissedDeadlineBadge";
  import { TeacherGradeComment } from "entities/Course/lib/teacherComment";
  import { Badge } from "shared/shadcn/ui/badge";
  import { Button } from "shared/shadcn/ui/button";
  import { LuCheck, LuX } from "react-icons/lu";
  import { LuEye } from "react-icons/lu";
  import { TestResultActions } from "entities/Test/ui/lib/TestResultActions";
  import { useCourseId } from "shared/lib/navigation/hidden-ids";
  import { Avatar, AvatarFallback, AvatarImage } from "shared/shadcn/ui/avatar";
  import { studentAvatarSrc, studentInitials } from "./studentAvatar";

const StudentDetailDialog = ({ student }: { student: TablePerfomance }) => {
  const { t, i18n } = useTranslation();
    const [open, setOpen] = useState(false);
    
    // Подсчет баллов за все задания
    const gradedThemes = student.themes.filter(
      (theme) => resolveGradingMode(theme) !== "none"
    );
    const pointsThemes = gradedThemes.filter(
      (theme) => resolveGradingMode(theme) === "points"
    );
    const studentTests = student.tests ?? [];
    const courseId = useCourseId();
    const testsPoints = studentTests.reduce((sum, test) => sum + (test.result || 0), 0);
    const testsMaxPoints = studentTests.reduce((sum, test) => sum + test.max_points, 0);
    const totalPoints =
      pointsThemes.reduce((sum, theme) => sum + (theme.stud_points || 0), 0) + testsPoints;
    const totalMaxPoints =
      pointsThemes.reduce((sum, theme) => sum + theme.max_points, 0) + testsMaxPoints;
  
    const TaskListItem = ({
      title,
      points,
      maxPoints,
      id,
      deadline,
      comment,
      gradingMode,
      passed,
      themeId,
      studentId,
      missedDeadline,
    }: {
      title: string;
      points: number | null;
      maxPoints: number;
      id?: string | null;
      deadline?: string;
      comment?: string | null;
      gradingMode: ThemeGradingMode;
      passed?: boolean | null;
      themeId: string;
      studentId: number;
      missedDeadline?: boolean;
    }) => {
      const isPassFail = gradingMode === "pass_fail";
      const isPassed = isPassFail
        ? passed === true
        : points !== null && points >= maxPoints * 0.5;
      
      return (
        <SetMark
          text={title}
          id={id ?? undefined}
          max_points={maxPoints}
          points={points ?? 0}
          comment={comment}
          gradingMode={gradingMode}
          passed={passed}
          userId={studentId}
          taskId={themeId}
        >
          <div className="flex items-center justify-between py-2 sm:py-3 px-3 sm:px-4 border-b last:border-b-0 hover:bg-muted/50 transition-colors cursor-pointer gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="shrink-0">
                {isPassed ? (
                  <LuCheck className="w-3 h-3 sm:w-4 sm:h-4 text-green-600 dark:text-green-400" />
                ) : (
                  <LuX className="w-3 h-3 sm:w-4 sm:h-4 text-red-600 dark:text-red-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-medium text-xs sm:text-sm truncate">{title}</p>
                  <MissedDeadlineBadge missed={missedDeadline} />
                </div>
                {deadline && (
                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                    {t("Дата сдачи: {{date}}", {
                      date: new Date(deadline).toLocaleDateString(
                        i18n.language === "en" ? "en-US" : i18n.language === "ky" ? "ky-KG" : "ru-RU"
                      ),
                    })}
                  </p>
                )}
                <TeacherGradeComment comment={comment} compact className="mt-1 max-w-none" />
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Badge variant={isPassed ? "default" : "destructive"} className="font-semibold text-xs">
                {isPassFail ? (
                  <ThemeResultLabel
                    gradingMode={gradingMode}
                    passed={passed}
                    submitted={Boolean(id)}
                    className="text-inherit"
                  />
                ) : (
                  <>
                    {points ?? 0} / {maxPoints}
                  </>
                )}
              </Badge>
            </div>
          </div>
        </SetMark>
      );
    };
  
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <LuEye className="w-4 h-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto p-4 sm:p-6" hideClose>
          <DialogHeader>
            <DialogTitle className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              
               
              <div className="min-w-0 flex gap-2">
                 <Avatar className="w-8 h-8 sm:w-10 sm:h-10 shrink-0">
                <AvatarImage
                  src={studentAvatarSrc(student)}
                  alt={`${student.first_name} ${student.last_name}`}
                />
                <AvatarFallback className="bg-primary/10 text-primary text-xs sm:text-sm">
                  {studentInitials(student)}
                </AvatarFallback>
              </Avatar>
              
                <div className="flex flex-col">
                  <p className="text-base sm:text-lg truncate">{`${student.first_name} ${student.last_name}`}</p>
                <p className="text-xs sm:text-sm text-muted-foreground font-normal">{student.group || '—'}</p>
                </div>
                
              </div>
              
               <Badge variant="outline" className="text-sm sm:text-lg font-bold shrink-0">
                    {totalPoints} / {totalMaxPoints}
                  </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              {t("Детальная статистика успеваемости студента")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 sm:space-y-6">
            {/* Все задания */}
            {gradedThemes.length > 0 ? (
                  <div className="border rounded-lg overflow-hidden">
                    {gradedThemes.map((theme) => (
                      <TaskListItem
                        key={theme.id}
                        title={theme.title}
                        points={theme.stud_points ?? null}
                        maxPoints={theme.max_points}
                        id={theme.id_answer_task}
                        deadline={theme.due_date || undefined}
                        comment={theme.comment}
                        gradingMode={resolveGradingMode(theme)}
                        passed={theme.passed}
                        themeId={theme.id}
                        studentId={student.id}
                        missedDeadline={theme.missed_deadline}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {t("Нет доступных заданий")}
                  </p>
                )}
            {studentTests.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm sm:text-base font-semibold">{t("Тесты")}</h3>
                <div className="border rounded-lg overflow-hidden">
                  {studentTests.map((test) => {
                    const hasResult = test.result !== null && test.result !== undefined;
                    const statusLabel = test.needsReview
                      ? t("На проверке")
                      : !hasResult
                        ? t("Не сдано")
                        : test.passed === true
                          ? t("Пройден")
                          : t("Не пройден");
                    return (
                      <div
                        key={test.id}
                        className="flex min-w-0 flex-col gap-2 border-b px-3 py-2 last:border-b-0 sm:px-4 sm:py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-xs sm:text-sm truncate">{test.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <Badge
                              variant={
                                test.passed === true && !test.needsReview
                                  ? "default"
                                  : "outline"
                              }
                              className="text-xs"
                            >
                              {statusLabel}
                            </Badge>
                            <Badge variant="secondary" className="font-semibold text-xs">
                              {test.result ?? 0} / {test.max_points}
                            </Badge>
                          </div>
                          <TeacherGradeComment comment={test.comment} compact className="mt-1 max-w-none" />
                        </div>
                        <TestResultActions
                          className="min-w-0"
                          testId={test.id}
                          courseId={courseId}
                          studentId={student.id}
                          hasResult={hasResult}
                          retakeAllowed={test.retakeAllowed === true}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {/* <Card>
              <CardHeader className="px-4 sm:p-6">
                <CardTitle className="flex items-center justify-between gap-2 text-base sm:text-lg">
                  <span>{t("Задания курса")}</span>
                
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {t("Общая успеваемость по всем заданиям")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6 pt-0">
                
              </CardContent>
            </Card> */}
          </div>
        </DialogContent>
      </Dialog>
    );
  };
  export default StudentDetailDialog;