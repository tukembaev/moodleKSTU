import { useTranslation } from "react-i18next";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  Mail,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import {
  AntiplagiatCheckItem,
  resolveAntiplagiatUrl,
  useRefreshAntiplagiatCheckMutation,
  useRetryAntiplagiatCheckMutation,
} from "entities/Antiplagiat";
import { cn } from "shared/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "shared/shadcn/ui/avatar";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "shared/shadcn/ui/dialog";
import { Separator } from "shared/shadcn/ui/separator";

interface AntiplagiatDetailDialogProps {
  item: AntiplagiatCheckItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function parsePct(val: string | number | null | undefined): number {
  if (val == null) return 0;
  const num = typeof val === "number" ? val : parseFloat(val);
  return Number.isNaN(num) ? 0 : num;
}

function formatPct(val: string | number | null | undefined): string {
  if (val == null) return "—";
  const num = typeof val === "number" ? val : parseFloat(val);
  return Number.isNaN(num) ? "—" : `${num.toFixed(1)}%`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AntiplagiatDetailDialog({
  item,
  open,
  onOpenChange,
}: AntiplagiatDetailDialogProps) {
  const { t } = useTranslation();
  const refreshMutation = useRefreshAntiplagiatCheckMutation();
  const retryMutation = useRetryAntiplagiatCheckMutation();

  if (!item) return null;

  const originality = parsePct(item.originality_percent);
  const plagiarism = parsePct(item.plagiarism_percent);
  const legal = parsePct(item.legal_percent);
  const selfCite = parsePct(item.self_cite_percent);

  const studentInitials =
    `${item.student.first_name?.[0] || ""}${item.student.last_name?.[0] || ""}`.toUpperCase() ||
    "ST";

  const certificateFullUrl = resolveAntiplagiatUrl(item.certificate_url);
  const pdfReportFullUrl = resolveAntiplagiatUrl(item.pdf_report_url);
  const studentFileFullUrl = resolveAntiplagiatUrl(item.file_info?.file_url);

  const isUpdating = refreshMutation.isPending || retryMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:rounded-2xl">
        <DialogHeader className="space-y-1 text-left">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">
                {t("Детальный отчет Антиплагиат")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                ID проверки: <span className="font-mono">{item.id}</span>
                {item.doc_id != null && (
                  <> · Doc ID: <span className="font-mono">{item.doc_id}</span></>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Студент и задание */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Блок студента */}
          <div className="rounded-xl border bg-muted/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <User className="size-3.5" />
                {t("Студент")}
              </span>
              {item.student.group && (
                <Badge variant="secondary" className="font-normal text-xs">
                  {item.student.group}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Avatar className="size-10 border shadow-xs">
                <AvatarImage
                  src={resolveAntiplagiatUrl(item.student.avatar) || undefined}
                  alt={item.student.fullname}
                />
                <AvatarFallback>{studentInitials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">
                  {item.student.fullname}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                  <Mail className="size-3 shrink-0" />
                  {item.student.email}
                </p>
              </div>
            </div>
          </div>

          {/* Блок задания / курса */}
          <div className="rounded-xl border bg-muted/20 p-3.5 space-y-2">
            <div className="flex items-center text-xs font-semibold text-muted-foreground uppercase tracking-wider gap-1.5">
              <BookOpen className="size-3.5" />
              {t("Задание и курс")}
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-sm truncate">
                {item.task_info?.task_title || t("Задание курса")}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {item.task_info?.course_title || t("Курс")}
              </p>
              {item.task_info?.organization && (
                <p className="text-[11px] text-muted-foreground/80 truncate">
                  {item.task_info.organization}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Файл и статус */}
        <div className="rounded-xl border p-3.5 bg-background space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <FileText className="size-5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" title={item.file_info?.file_name}>
                  {item.file_info?.file_name || t("Документ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("Отправлен")}: {formatDate(item.file_info?.created_at || item.created_at)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {studentFileFullUrl && (
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
                  <a href={studentFileFullUrl} target="_blank" rel="noreferrer" download>
                    <Download className="size-3.5" />
                    {t("Скачать файл")}
                  </a>
                </Button>
              )}
            </div>
          </div>

          <Separator />

          {/* Индикатор статуса */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{t("Статус проверки")}:</span>
            <div className="flex items-center gap-1.5 font-medium">
              {item.status === "READY" && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-4" />
                  {item.status_display || t("Проверено")}
                </span>
              )}
              {item.status === "CHECKING" && (
                <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                  <RotateCw className="size-4 animate-spin" />
                  {item.status_display || t("Проверяется")}
                </span>
              )}
              {item.status === "PENDING" && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <Clock className="size-4" />
                  {item.status_display || t("В очереди")}
                </span>
              )}
              {item.status === "FAILED" && (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <XCircle className="size-4" />
                  {item.status_display || t("Ошибка проверки")}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Результаты проверки / Проценты */}
        {item.status === "READY" && (
          <div className="rounded-xl border p-4 space-y-4 bg-muted/10">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {t("Результаты анализа оригинальности")}
              </span>
              <span
                className={cn(
                  "text-2xl font-black",
                  originality >= 75
                    ? "text-emerald-600 dark:text-emerald-400"
                    : originality >= 50
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-rose-600 dark:text-rose-400"
                )}
              >
                {formatPct(item.originality_percent)}
              </span>
            </div>

            {/* Визуальная составная шкала */}
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded-full bg-muted overflow-hidden flex shadow-inner">
                <div
                  style={{ width: `${Math.min(100, originality)}%` }}
                  className="bg-emerald-500 h-full transition-all"
                  title={`${t("Оригинальность")}: ${formatPct(item.originality_percent)}`}
                />
                <div
                  style={{ width: `${Math.min(100 - originality, plagiarism)}%` }}
                  className="bg-rose-500 h-full transition-all"
                  title={`${t("Заимствования")}: ${formatPct(item.plagiarism_percent)}`}
                />
                <div
                  style={{ width: `${Math.min(100, legal)}%` }}
                  className="bg-sky-500 h-full transition-all"
                  title={`${t("Цитирование")}: ${formatPct(item.legal_percent)}`}
                />
                <div
                  style={{ width: `${Math.min(100, selfCite)}%` }}
                  className="bg-purple-500 h-full transition-all"
                  title={`${t("Самоцитирование")}: ${formatPct(item.self_cite_percent)}`}
                />
              </div>
            </div>

            {/* 4 показателя */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
              <div className="rounded-lg border bg-background p-2.5">
                <div className="text-xs text-muted-foreground mb-0.5">
                  {t("Оригинальность")}
                </div>
                <div className="font-bold text-base text-emerald-600 dark:text-emerald-400">
                  {formatPct(item.originality_percent)}
                </div>
              </div>
              <div className="rounded-lg border bg-background p-2.5">
                <div className="text-xs text-muted-foreground mb-0.5">
                  {t("Заимствования")}
                </div>
                <div className="font-bold text-base text-rose-600 dark:text-rose-400">
                  {formatPct(item.plagiarism_percent)}
                </div>
              </div>
              <div className="rounded-lg border bg-background p-2.5">
                <div className="text-xs text-muted-foreground mb-0.5">
                  {t("Цитирование")}
                </div>
                <div className="font-bold text-base text-sky-600 dark:text-sky-400">
                  {formatPct(item.legal_percent)}
                </div>
              </div>
              <div className="rounded-lg border bg-background p-2.5">
                <div className="text-xs text-muted-foreground mb-0.5">
                  {t("Самоцитирование")}
                </div>
                <div className="font-bold text-base text-purple-600 dark:text-purple-400">
                  {formatPct(item.self_cite_percent)}
                </div>
              </div>
            </div>

            {/* Оценка AI (если есть) */}
            {item.score_ai != null && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 dark:bg-amber-950/20 p-3 flex items-center justify-between text-xs text-amber-900 dark:text-amber-300">
                <span>{t("Вероятность генерации нейросетью (AI-текст)")}:</span>
                <span className="font-semibold text-sm">
                  {formatPct(item.score_ai)}
                </span>
              </div>
            )}

            {/* Предупреждение о подозрительности */}
            {item.is_suspicious && (
              <div className="rounded-xl border border-rose-300 bg-rose-50/80 dark:bg-rose-950/40 p-3.5 flex items-start gap-3 text-rose-800 dark:text-rose-300">
                <ShieldAlert className="size-5 shrink-0 mt-0.5 text-rose-600" />
                <div className="space-y-1 text-xs">
                  <p className="font-bold">
                    {t("Документ содержит признаки искусственной маскировки!")}
                  </p>
                  <p className="text-rose-700/90 dark:text-rose-300/90 leading-relaxed">
                    {t(
                      "Система Антиплагиат выявила аномалии (замена символов, скрытый или перекрывающийся текст, модификация шрифтов для обхода алгоритма проверки)."
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Ошибка проверки */}
        {item.status === "FAILED" && (
          <div className="rounded-xl border border-rose-300 bg-rose-50/80 dark:bg-rose-950/40 p-4 space-y-2 text-rose-800 dark:text-rose-300">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <XCircle className="size-4 text-rose-600" />
              {t("Ошибка при обработке документа")}
            </div>
            {item.fail_details && (
              <p className="text-xs bg-rose-100 dark:bg-rose-900/40 p-2.5 rounded-lg font-mono whitespace-pre-wrap break-words">
                {item.fail_details}
              </p>
            )}
          </div>
        )}

        {/* Ссылки на отчеты и документы */}
        <div className="space-y-2.5">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {t("Документы и отчеты Антиплагиат")}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {certificateFullUrl && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-10 border-primary/30 hover:bg-primary/5 text-xs font-medium"
                asChild
              >
                <a href={certificateFullUrl} target="_blank" rel="noreferrer">
                  <Award className="size-4 text-primary" />
                  <span className="truncate">{t("Справка (Сертификат PDF)")}</span>
                  <ExternalLink className="size-3.5 ml-auto opacity-70" />
                </a>
              </Button>
            )}

            {pdfReportFullUrl && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-10 text-xs font-medium"
                asChild
              >
                <a href={pdfReportFullUrl} target="_blank" rel="noreferrer">
                  <FileCheck className="size-4 text-emerald-600" />
                  <span className="truncate">{t("Полный PDF-отчет")}</span>
                  <ExternalLink className="size-3.5 ml-auto opacity-70" />
                </a>
              </Button>
            )}

            {item.report_links?.full_readonly && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-10 text-xs font-medium"
                asChild
              >
                <a
                  href={item.report_links.full_readonly}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink className="size-4 text-blue-600" />
                  <span className="truncate">{t("Интерактивный отчет (web)")}</span>
                  <ExternalLink className="size-3.5 ml-auto opacity-70" />
                </a>
              </Button>
            )}

            {item.report_links?.short && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-10 text-xs font-medium"
                asChild
              >
                <a
                  href={item.report_links.short}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileText className="size-4 text-amber-600" />
                  <span className="truncate">{t("Краткий отчет")}</span>
                  <ExternalLink className="size-3.5 ml-auto opacity-70" />
                </a>
              </Button>
            )}

            {item.report_links?.summary && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-10 text-xs font-medium"
                asChild
              >
                <a
                  href={item.report_links.summary}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileText className="size-4 text-purple-600" />
                  <span className="truncate">{t("Сводка отчета")}</span>
                  <ExternalLink className="size-3.5 ml-auto opacity-70" />
                </a>
              </Button>
            )}

            {item.report_links?.full_editable && (
              <Button
                variant="outline"
                className="justify-start gap-2 h-10 text-xs font-medium"
                asChild
              >
                <a
                  href={item.report_links.full_editable}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink className="size-4 text-violet-600" />
                  <span className="truncate">{t("Редактор отчета (эксперт)")}</span>
                  <ExternalLink className="size-3.5 ml-auto opacity-70" />
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Временные метки */}
        <div className="rounded-lg bg-muted/40 p-3 text-[11px] text-muted-foreground space-y-1">
          <div className="flex justify-between">
            <span>{t("Отправлено в систему")}:</span>
            <span>{formatDate(item.created_at)}</span>
          </div>
          {item.ready_time && (
            <div className="flex justify-between">
              <span>{t("Завершение проверки")}:</span>
              <span>{formatDate(item.ready_time)}</span>
            </div>
          )}
          {item.last_checked_at && (
            <div className="flex justify-between">
              <span>{t("Последний опрос статуса")}:</span>
              <span>{formatDate(item.last_checked_at)}</span>
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-2 sm:justify-between items-center">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            {t("Закрыть")}
          </Button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {item.can_refresh && (
              <Button
                variant="secondary"
                size="sm"
                className="gap-1.5 flex-1 sm:flex-none"
                disabled={isUpdating}
                onClick={() => refreshMutation.mutate(item.id)}
              >
                <RefreshCw
                  className={cn(
                    "size-3.5",
                    refreshMutation.isPending && "animate-spin"
                  )}
                />
                {t("Обновить статус")}
              </Button>
            )}

            {item.can_retry && (
              <Button
                variant="default"
                size="sm"
                className="gap-1.5 flex-1 sm:flex-none"
                disabled={isUpdating}
                onClick={() => retryMutation.mutate(item.id)}
              >
                <RotateCw
                  className={cn(
                    "size-3.5",
                    retryMutation.isPending && "animate-spin"
                  )}
                />
                {t("Повторить проверку")}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
