import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Clock,
  FileWarning,
  Files,
  Percent,
} from "lucide-react";
import { Card, CardContent } from "shared/shadcn/ui/card";
import { AntiplagiatCheckItem } from "entities/Antiplagiat/model/antiplagiatTypes";

interface AntiplagiatStatsCardsProps {
  items: AntiplagiatCheckItem[];
  isLoading?: boolean;
}

export function AntiplagiatStatsCards({
  items,
  isLoading,
}: AntiplagiatStatsCardsProps) {
  const { t } = useTranslation();

  const stats = useMemo(() => {
    const total = items.length;
    let readyCount = 0;
    let inProgressCount = 0;
    let suspiciousCount = 0;
    let failedCount = 0;
    let totalOriginalitySum = 0;
    let originalityCount = 0;

    items.forEach((item) => {
      if (item.status === "READY") {
        readyCount++;
      } else if (item.status === "CHECKING" || item.status === "PENDING") {
        inProgressCount++;
      } else if (item.status === "FAILED") {
        failedCount++;
      }

      if (item.is_suspicious) {
        suspiciousCount++;
      }

      if (item.originality_percent != null) {
        const val = parseFloat(item.originality_percent);
        if (!Number.isNaN(val)) {
          totalOriginalitySum += val;
          originalityCount++;
        }
      }
    });

    const avgOriginality =
      originalityCount > 0
        ? (totalOriginalitySum / originalityCount).toFixed(1)
        : null;

    return {
      total,
      readyCount,
      inProgressCount,
      suspiciousCount,
      failedCount,
      avgOriginality,
    };
  }, [items]);

  const cards = [
    {
      title: t("Всего проверок"),
      value: stats.total,
      subtitle: t("отправленных файлов"),
      icon: Files,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/40",
    },
    {
      title: t("Успешно проверено"),
      value: stats.readyCount,
      subtitle: t("отчеты сформированы"),
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
    },
    {
      title: t("В процессе проверки"),
      value: stats.inProgressCount,
      subtitle: t("в очереди или обработке"),
      icon: Clock,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950/40",
    },
    {
      title: t("Подозрительные / Ошибки"),
      value: stats.suspiciousCount + stats.failedCount,
      subtitle:
        stats.suspiciousCount > 0
          ? t("{{count}} подозрительных", { count: stats.suspiciousCount })
          : t("требуют внимания"),
      icon: FileWarning,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-950/40",
    },
    {
      title: t("Средняя оригинальность"),
      value: stats.avgOriginality != null ? `${stats.avgOriginality}%` : "—",
      subtitle: t("по всем проверенным"),
      icon: Percent,
      color:
        stats.avgOriginality != null && parseFloat(stats.avgOriginality) >= 75
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-amber-600 dark:text-amber-400",
      bg: "bg-purple-50 dark:bg-purple-950/40",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Card key={i} className="border shadow-none">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {c.title}
                </span>
                <div className={`rounded-lg p-2 ${c.bg}`}>
                  <Icon className={`size-4 ${c.color}`} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight">
                  {isLoading ? "…" : c.value}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground truncate">
                {c.subtitle}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
