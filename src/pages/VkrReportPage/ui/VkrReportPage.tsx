import { FileSpreadsheet, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DEPARTMENT_PERMISSION } from "entities/User/lib/permissions";
import { useHasPermission } from "entities/User/model/useHasPermission";
import AccessDenied from "shared/components/AccessDenied";

const VkrReportPage = () => {
  const { t } = useTranslation();
  const { hasAccess, isLoading } = useHasPermission(DEPARTMENT_PERMISSION);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!hasAccess) return <AccessDenied />;

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 pb-16 text-center">
      <div className="rounded-2xl bg-primary/10 p-4 text-primary">
        <FileSpreadsheet className="size-12 sm:size-16" />
      </div>
      <p className="mt-6 text-sm font-medium uppercase tracking-[0.16em] text-muted-foreground sm:text-base">
        {t("Отчет по ВКР")}
      </p>
      <h1 className="mt-3 max-w-4xl text-balance text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
        {t("На стадии разработки")}
      </h1>
    </div>
  );
};

export default VkrReportPage;
