import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LuBan, LuRotateCcw, LuX } from "react-icons/lu";
import { UseConfirmationDialog } from "shared/components";
import { cn } from "shared/lib/utils";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import { testQueries } from "entities/Test/model/services/testQueryFactory";

const actionButtonClass =
  "h-auto min-h-8 w-full justify-center whitespace-normal px-2.5 py-1.5 text-center leading-tight";

interface TestResultActionsProps {
  testId: string | null;
  courseId: string | null;
  studentId: number;
  hasResult: boolean;
  retakeAllowed?: boolean;
  /** Extra actions rendered in the same adaptive button grid. */
  children?: ReactNode;
  className?: string;
}

export const TestResultActions = ({
  testId,
  courseId,
  studentId,
  hasResult,
  retakeAllowed = false,
  children,
  className,
}: TestResultActionsProps) => {
  const { t } = useTranslation();
  const { mutate: resetResult, isPending: isResetting } = testQueries.reset_result();
  const { mutate: allowRetake, isPending: isAllowing } = testQueries.allow_retake();
  const { mutate: cancelRetake, isPending: isCancelling } = testQueries.cancel_retake();

  if (!testId || !courseId || studentId <= 0) return <>{children}</>;

  const payload = { test_id: testId, student_id: studentId, course_id: courseId };
  const busy = isResetting || isAllowing || isCancelling;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      {retakeAllowed && (
        <Badge
          variant="outline"
          className="h-auto w-fit whitespace-normal bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20"
        >
          {t("Пересдача разрешена")}
        </Badge>
      )}
      <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,13.5rem),1fr))] gap-2">
        {children}
        {retakeAllowed && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            className={actionButtonClass}
            onClick={() => cancelRetake(payload)}
          >
            <LuX className="h-4 w-4 shrink-0" />
            <span className="min-w-0">{t("Отменить")}</span>
          </Button>
        )}
        {hasResult && !retakeAllowed && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            className={actionButtonClass}
            onClick={() => allowRetake(payload)}
          >
            <LuRotateCcw className="h-4 w-4 shrink-0" />
            <span className="min-w-0">{t("Разрешить пересдачу")}</span>
          </Button>
        )}
        {hasResult && (
          <div className="min-w-0">
            <UseConfirmationDialog
              title={t("Аннулировать результат?")}
              description={t(
                "Результат студента будет удалён, баллы за тест обнулятся. Он сможет пройти тест заново."
              )}
              onConfirm={() => resetResult(payload)}
              trigger={
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  className={cn(actionButtonClass, "text-destructive hover:text-destructive")}
                >
                  <LuBan className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">{t("Аннулировать")}</span>
                </Button>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TestResultActions;
