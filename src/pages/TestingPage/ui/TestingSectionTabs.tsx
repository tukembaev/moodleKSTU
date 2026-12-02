import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { AppRoutes, RoutePath } from "shared/config/routeConfig/routePath";
import { Tabs, TabsList, TabsTrigger } from "shared/shadcn/ui/tabs";

export function TestingSectionTabs() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isBank = location.pathname.startsWith(RoutePath[AppRoutes.QUESTION_BANK]);

  return (
    <Tabs
      value={isBank ? "bank" : "tests"}
      onValueChange={(value) => {
        navigate(
          value === "bank"
            ? RoutePath[AppRoutes.QUESTION_BANK]
            : RoutePath[AppRoutes.TEST]
        );
      }}
    >
      <TabsList>
        <TabsTrigger value="tests">{t("Тестирование")}</TabsTrigger>
        <TabsTrigger value="bank">{t("Коллекция вопросов")}</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
