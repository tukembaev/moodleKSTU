import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AntiplagiatCheck, AntiplagiatStatus } from "entities/Course/model/types/course";
import {
  refreshAntiplagiatCheck,
  retryAntiplagiatCheck,
  getCertificateUrl,
} from "entities/Antiplagiat/api/antiplagiatAPI";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LuCircleAlert,
  LuCircleCheck,
  LuClock,
  LuDownload,
  LuExternalLink,
  LuRefreshCw,
  LuShieldCheck,
  LuCircleX,
} from "react-icons/lu";
import { cn } from "shared/lib/utils";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "shared/shadcn/ui/popover";
import { Separator } from "shared/shadcn/ui/separator";

// ─────────────────────────────────────────────
//  Вспомогательные функции
// ─────────────────────────────────────────────

/** Вернуть числовое значение процента или null */
function parsePercent(value: string | null | undefined): number | null {
  if (value == null) return null;
  const n = parseFloat(value);
  return Number.isNaN(n) ? null : n;
}

/** Форматировать процент для вывода */
function fmtPct(value: string | null | undefined): string {
  const n = parsePercent(value);
  return n == null ? "—" : `${n.toFixed(1)}%`;
}

/** Цвет значка originality */
function originalityColor(originality: number | null): string {
  if (originality == null) return "text-muted-foreground";
  if (originality >= 75) return "text-green-600 dark:text-green-400";
  if (originality >= 50) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

/** Фон-варианты значка по статусу */
function badgeVariant(ap: AntiplagiatCheck): {
  bg: string;
  border: string;
  text: string;
} {
  switch (ap.status) {
    case "READY":
      if (ap.is_suspicious)
        return {
          bg: "bg-red-50 dark:bg-red-950/30",
          border: "border-red-300 dark:border-red-700",
          text: "text-red-700 dark:text-red-300",
        };
      return {
        bg: "bg-green-50 dark:bg-green-950/30",
        border: "border-green-300 dark:border-green-700",
        text: "text-green-700 dark:text-green-300",
      };
    case "CHECKING":
    case "PENDING":
      return {
        bg: "bg-blue-50 dark:bg-blue-950/30",
        border: "border-blue-300 dark:border-blue-700",
        text: "text-blue-700 dark:text-blue-300",
      };
    case "FAILED":
      return {
        bg: "bg-orange-50 dark:bg-orange-950/30",
        border: "border-orange-300 dark:border-orange-700",
        text: "text-orange-700 dark:text-orange-300",
      };
    default:
      return {
        bg: "bg-muted/40",
        border: "border-border",
        text: "text-muted-foreground",
      };
  }
}

/** Иконка значка */
function StatusIcon({
  status,
  isSuspicious,
  className,
}: {
  status: AntiplagiatStatus;
  isSuspicious?: boolean;
  className?: string;
}) {
  const cls = cn("shrink-0", className);
  if (status === "READY" && isSuspicious)
    return <LuCircleAlert className={cn(cls, "text-red-600 dark:text-red-400")} />;
  if (status === "READY")
    return <LuShieldCheck className={cn(cls, "text-green-600 dark:text-green-400")} />;
  if (status === "CHECKING" || status === "PENDING")
    return (
      <LuClock className={cn(cls, "animate-pulse text-blue-600 dark:text-blue-400")} />
    );
  if (status === "FAILED")
    return <LuCircleX className={cn(cls, "text-orange-500 dark:text-orange-400")} />;
  return <LuCircleCheck className={cn(cls, "text-muted-foreground")} />;
}

// ─────────────────────────────────────────────
//  Строка-метрика в popover
// ─────────────────────────────────────────────

function MetricRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-semibold tabular-nums", highlight && "text-base")}>
        {value}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
//  Основной компонент
// ─────────────────────────────────────────────

interface AntiplagiatBadgeProps {
  ap: AntiplagiatCheck;
  /** QueryKey списка ответов (для инвалидации после refresh/retry) */
  answersQueryKey?: unknown[];
  className?: string;
}

export function AntiplagiatBadge({
  ap,
  answersQueryKey,
  className,
}: AntiplagiatBadgeProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const originality = parsePercent(ap.originality_percent);
  const { bg, border, text } = badgeVariant(ap);

  const invalidate = () => {
    if (answersQueryKey) {
      queryClient.invalidateQueries({ queryKey: answersQueryKey });
    }
  };

  const { mutate: doRefresh, isPending: isRefreshing } = useMutation({
    mutationFn: () => refreshAntiplagiatCheck(ap.id),
    onSuccess: invalidate,
  });

  const { mutate: doRetry, isPending: isRetrying } = useMutation({
    mutationFn: () => retryAntiplagiatCheck(ap.id),
    onSuccess: invalidate,
  });

  // ── Кнопка-значок ──────────────────────────────────────────────────
  const trigger = (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        bg,
        border,
        text,
        className
      )}
      aria-label={t("Антиплагиат: {{status}}", { status: ap.status_display })}
    >
      <StatusIcon status={ap.status} isSuspicious={ap.is_suspicious} className="size-3" />

      {ap.status === "READY" && originality != null ? (
        <span className={originalityColor(originality)}>
          {t("Ориг. {{pct}}", { pct: `${originality.toFixed(0)}%` })}
        </span>
      ) : ap.status === "CHECKING" || ap.status === "PENDING" ? (
        <span>{t("Проверяется…")}</span>
      ) : ap.status === "FAILED" ? (
        <span>{t("Ошибка")}</span>
      ) : (
        <span>{t("Не поддерживается")}</span>
      )}
    </button>
  );

  // ── Содержимое popover ─────────────────────────────────────────────
  const popoverContent = (
    <PopoverContent
      align="start"
      side="bottom"
      className="w-64 p-3"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Заголовок */}
      <div className="mb-2 flex items-center gap-1.5">
        <LuShieldCheck className="size-3.5 text-primary shrink-0" />
        <p className="text-xs font-semibold">{t("Антиплагиат")}</p>
        {ap.is_suspicious && (
          <Badge
            variant="outline"
            className="ml-auto border-red-300 bg-red-50 text-red-700 text-[10px] px-1.5 dark:bg-red-950/30 dark:border-red-700 dark:text-red-300"
          >
            {t("Подозрительный")}
          </Badge>
        )}
      </div>

      {/* Статус */}
      <p className={cn("text-xs mb-2", text)}>{ap.status_display}</p>

      {/* Метрики (только при READY) */}
      {ap.status === "READY" && (
        <>
          <Separator className="my-2" />
          <div className="space-y-1.5">
            <MetricRow
              label={t("Оригинальность")}
              value={fmtPct(ap.originality_percent)}
              highlight
            />
            <MetricRow label={t("Заимствования")} value={fmtPct(ap.plagiarism_percent)} />
            <MetricRow label={t("Цитирование")} value={fmtPct(ap.legal_percent)} />
            <MetricRow
              label={t("Самоцитирование")}
              value={fmtPct(ap.self_cite_percent)}
            />
          </div>
        </>
      )}

      {/* Ошибка */}
      {ap.status === "FAILED" && ap.fail_details && (
        <>
          <Separator className="my-2" />
          <p className="text-xs text-muted-foreground break-words">{ap.fail_details}</p>
        </>
      )}

      {/* Кнопки действий */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {/* Обновить результаты */}
        {ap.can_refresh && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 gap-1 px-2 text-[11px]"
            disabled={isRefreshing}
            onClick={() => doRefresh()}
          >
            <LuRefreshCw className={cn("size-3", isRefreshing && "animate-spin")} />
            {t("Обновить")}
          </Button>
        )}

        {/* Повторить при ошибке */}
        {ap.can_retry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 gap-1 px-2 text-[11px]"
            disabled={isRetrying}
            onClick={() => doRetry()}
          >
            <LuRefreshCw className={cn("size-3", isRetrying && "animate-spin")} />
            {t("Повторить")}
          </Button>
        )}

        {/* Скачать справку (PDF) */}
        {ap.status === "READY" && ap.certificate_url && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 gap-1 px-2 text-[11px]"
            asChild
          >
            <a
              href={getCertificateUrl(ap.id)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <LuDownload className="size-3" />
              {t("Справка PDF")}
            </a>
          </Button>
        )}

        {/* Открыть отчёт в системе Антиплагиат */}
        {ap.status === "READY" &&
          ap.report_links?.full_readonly && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-6 gap-1 px-2 text-[11px]"
              asChild
            >
              <a
                href={
                  ap.report_links.full_editable ||
                  ap.report_links.full_readonly
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                <LuExternalLink className="size-3" />
                {t("Отчёт")}
              </a>
            </Button>
          )}
      </div>
    </PopoverContent>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      {popoverContent}
    </Popover>
  );
}
