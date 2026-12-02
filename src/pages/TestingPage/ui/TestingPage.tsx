import { TestCourseList, TestList } from "entities/Test";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "shared/hooks";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "shared/shadcn/ui/tabs";
import { TestingSectionTabs } from "./TestingSectionTabs";

const TestingPage = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const auth = useAuth();
  const [view, setView] = useState("courses");
  const isStudent = Boolean(auth?.isStudent);
  const isTestSubRoute =
    location.pathname.includes("/test/pass") ||
    location.pathname.includes("/test/add-quiz") ||
    location.pathname.includes("/test/edit") ||
    location.pathname.includes("/test/quiz-result") ||
    location.pathname.includes("/test/quiz");

  if (isStudent && !isTestSubRoute) {
    return <Navigate to="/courses" replace />;
  }

  return (
    <div>
      {!isTestSubRoute ? (
        <div className="flex flex-col">
          <TestingSectionTabs />
          <h2 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight text-left">
            {t("Мои тесты")}
          </h2>
          <p className="mt-1.5 mb-4 text-lg text-muted-foreground">
            {view === "courses"
              ? t("Курсы и прикреплённые к ним тесты")
              : t("Все тесты, которые вы создали или загружали")}
          </p>
          <Tabs value={view} onValueChange={setView}>
            <TabsList>
              <TabsTrigger value="courses">{t("По курсам")}</TabsTrigger>
              <TabsTrigger value="tests">{t("Все тесты")}</TabsTrigger>
            </TabsList>
            <TabsContent value="courses" className="mt-4">
              <TestCourseList />
            </TabsContent>
            <TabsContent value="tests" className="mt-4">
              <TestList />
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <Outlet />
      )}
    </div>
  );
};

export default TestingPage;
