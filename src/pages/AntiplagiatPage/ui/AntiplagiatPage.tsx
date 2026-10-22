import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import {
  antiplagiatQueries,
} from "entities/Antiplagiat";
import { DEPARTMENT_PERMISSION } from "entities/User/lib/permissions";
import { useHasPermission } from "entities/User/model/useHasPermission";
import AccessDenied from "shared/components/AccessDenied";
import { Button } from "shared/shadcn/ui/button";
import { AntiplagiatStatsCards } from "./AntiplagiatStatsCards";
import { AntiplagiatTable } from "./AntiplagiatTable";

const AntiplagiatPage = () => {
  const { t } = useTranslation();
  const { hasAccess, isLoading: isPermLoading } =
    useHasPermission(DEPARTMENT_PERMISSION);

  const {
    data: checks = [],
    isLoading: isDataLoading,
    isRefetching,
    refetch,
  } = useQuery({
    ...antiplagiatQueries.checks(),
    enabled: hasAccess,
  });

  if (isPermLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!hasAccess) {
    return <AccessDenied />;
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Шапка страницы */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="size-6 sm:size-7" />
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              {t("Антиплагиат")}
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-base text-muted-foreground">
            {t(
              "Реестр всех проверок студенческих работ на заимствования, детальные отчеты и сертификаты"
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isRefetching || isDataLoading}
            className="h-9 gap-2 rounded-xl text-xs font-medium"
          >
            <RefreshCw
              className={`size-3.5 ${
                isRefetching || isDataLoading ? "animate-spin" : ""
              }`}
            />
            {t("Обновить данные")}
          </Button>
        </div>
      </div>

      {/* KPI карточки */}
      <AntiplagiatStatsCards items={checks} isLoading={isDataLoading} />

      {/* Таблица проверок */}
      <AntiplagiatTable items={checks} isLoading={isDataLoading} />
    </div>
  );
};

export default AntiplagiatPage;
