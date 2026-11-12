import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Checkbox } from "shared/shadcn/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "shared/shadcn/ui/dialog";
import { Button } from "shared/shadcn/ui/button";
import { openTestEdit } from "shared/lib/navigation/hidden-ids";
import { Badge } from "shared/shadcn/ui/badge";
import { testQueries } from "../model/services/testQueryFactory";
import { TestCourse } from "../model/types/test";
import { testsCountLabel } from "./testsCountLabel";

const CourseTestsDialog = ({
  course,
  open,
  onOpenChange,
}: {
  course: TestCourse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const courseId = course?.id ?? null;
  const { data: courseTests, isLoading: courseTestsLoading } = useQuery({
    ...testQueries.allTest(courseId ?? undefined),
    enabled: open && !!courseId,
  });
  const { data: ownTests, isLoading: ownTestsLoading } = useQuery({
    ...testQueries.allTest(),
    enabled: open,
  });
  const { mutate: attachTests, isPending } = testQueries.attach_tests_to_course();

  const attachedIds = useMemo(
    () => new Set((courseTests ?? []).map((test) => test.id)),
    [courseTests]
  );
  const availableTests = useMemo(
    () => (ownTests ?? []).filter((test) => !attachedIds.has(test.id)),
    [ownTests, attachedIds]
  );

  const toggleTest = (testId: string, checked: boolean) => {
    setSelectedIds((current) => {
      if (checked) return current.includes(testId) ? current : [...current, testId];
      return current.filter((id) => id !== testId);
    });
  };

  const handleAttach = () => {
    if (!courseId || selectedIds.length === 0) return;
    attachTests(
      { course_id: courseId, test_ids: selectedIds },
      { onSuccess: () => setSelectedIds([]) }
    );
  };

  const handleCreate = () => {
    if (!courseId) return;
    onOpenChange(false);
    navigate(`/test/add-quiz?courseId=${courseId}`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setSelectedIds([]);
        onOpenChange(next);
      }}
    >
      <DialogContent className="flex max-h-[85vh] flex-col gap-4 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{course?.discipline_name}</DialogTitle>
          <DialogDescription>
            {course
              ? t("Прикреплено: {{count}}", {
                  count: testsCountLabel(courseTests?.length ?? course.tests_count, t),
                })
              : null}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-col gap-4">
          <Button type="button" className="w-full" onClick={handleCreate}>
            <Plus />
            {t("Создать новый тест")}
          </Button>

          <div className="flex min-h-0 flex-col gap-2">
            <p className="text-sm font-medium">{t("Тесты курса")}</p>
            {courseTestsLoading ? (
              <p className="text-sm text-muted-foreground">{t("Загрузка…")}</p>
            ) : courseTests && courseTests.length > 0 ? (
              <div className="max-h-40 overflow-y-auto rounded-lg border">
                <div className="flex flex-col">
                  {courseTests.map((test) => (
                    <div
                      key={test.id}
                      className="flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{test.title}</p>
                        <Badge variant="outline" className="mt-1">
                          {test.is_open ? t("Открыт") : t("Закрыт")}
                        </Badge>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openTestEdit(navigate, test.id)}
                      >
                        <Pencil />
                        {t("Редактировать")}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("К этому курсу пока не прикреплены тесты")}
              </p>
            )}
          </div>

          <div className="flex min-h-0 flex-col gap-2">
            <p className="text-sm font-medium">{t("Прикрепить существующий тест")}</p>
            {ownTestsLoading ? (
              <p className="text-sm text-muted-foreground">{t("Загрузка…")}</p>
            ) : availableTests.length > 0 ? (
              <>
                <div className="max-h-40 overflow-y-auto rounded-lg border">
                  <div className="flex flex-col">
                    {availableTests.map((test) => {
                      const checked = selectedIds.includes(test.id);
                      return (
                        <div
                          key={test.id}
                          role="button"
                          tabIndex={0}
                          className="flex cursor-pointer items-center gap-3 border-b px-3 py-2 last:border-b-0"
                          onClick={() => toggleTest(test.id, !checked)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              toggleTest(test.id, !checked);
                            }
                          }}
                        >
                          <Checkbox
                            checked={checked}
                            onClick={(event) => event.stopPropagation()}
                            onCheckedChange={(value) => toggleTest(test.id, value === true)}
                          />
                          <span className="min-w-0 truncate text-sm">{test.title}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={selectedIds.length === 0 || isPending}
                  onClick={handleAttach}
                >
                  {t("Прикрепить")}
                  {selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("Нет тестов, которые можно прикрепить")}
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CourseTestsDialog;
