import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CourseCardSkeleton } from "entities/Course";
import { SpringPopupList } from "shared/components";
import { testQueries } from "../model/services/testQueryFactory";
import { TestCourse } from "../model/types/test";
import CourseTestsDialog from "./CourseTestsDialog";
import { testsCountLabel } from "./testsCountLabel";

const TestCourseList = () => {
  const { t } = useTranslation();
  const { data: courses, isLoading } = useQuery(testQueries.testCourses());
  const [selectedCourse, setSelectedCourse] = useState<TestCourse | null>(null);

  return (
    <div>
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SpringPopupList>
            {Array.from({ length: 4 }).map((_, index) => (
              <CourseCardSkeleton key={index} />
            ))}
          </SpringPopupList>
        </div>
      ) : courses && courses.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const initial = (course.discipline_name || "?").trim().charAt(0).toUpperCase();
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedCourse(course)}
                className="group flex h-fit min-w-0 flex-col gap-3 self-start rounded-2xl border bg-card p-3 text-left shadow-sm transition-all duration-300 hover:border-foreground/15 hover:shadow-md"
              >
                <div className="relative overflow-hidden rounded-xl bg-muted/70 p-4 dark:bg-muted/40">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -right-1 -bottom-4 select-none text-8xl leading-none font-bold text-foreground/[0.06]"
                  >
                    {initial}
                  </span>
                  <div className="relative flex flex-col gap-3">
                    <h3 className="min-w-0 break-words text-xl leading-snug font-semibold tracking-tight">
                      {course.discipline_name}
                    </h3>
                    {course.organization_name ? (
                      <p className="truncate text-sm text-muted-foreground">
                        {course.organization_name}
                      </p>
                    ) : null}
                    <p className="w-fit rounded-lg border bg-background/80 px-2.5 py-1.5 text-sm font-medium">
                      {testsCountLabel(course.tests_count, t)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("Пока нет курсов")}</p>
      )}

      <CourseTestsDialog
        course={selectedCourse}
        open={selectedCourse !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCourse(null);
        }}
      />
    </div>
  );
};

export default TestCourseList;
