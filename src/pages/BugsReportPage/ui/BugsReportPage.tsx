import { format } from "date-fns";
import { Bug, Download, Loader2, RefreshCw, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LMS_BUGS_REPORT_PERMISSION } from "entities/User/lib/permissions";
import { useHasPermission } from "entities/User/model/useHasPermission";
import AccessDenied from "shared/components/AccessDenied";
import { getDateLocale } from "shared/config/i18n/dateLocale";
import { cn } from "shared/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "shared/shadcn/ui/alert-dialog";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import { Checkbox } from "shared/shadcn/ui/checkbox";
import { Input } from "shared/shadcn/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "shared/shadcn/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "shared/shadcn/ui/table";
import {
  deleteBugReport,
  getAllBugReportDetails,
  getBugReport,
  getBugReports,
  markBugReportRead,
} from "../model/bugReportAPI";
import { bugReportsToMarkdown, downloadTextFile } from "../model/bugReportMarkdown";
import {
  BugReportDetail,
  reportPeopleCount,
  reportPeopleNames,
  reportWhen,
} from "../model/types";

const listKey = (query: string, page: number) => ["bug-reports", query, page] as const;

function formatWhen(value: string, language: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "dd.MM.yyyy HH:mm", { locale: getDateLocale(language) });
}

function pretty(value: unknown) {
  if (value == null || value === "") return "—";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function isTruncated(value: unknown): boolean {
  return Boolean(
    value &&
      typeof value === "object" &&
      "_truncated" in value &&
      (value as { _truncated?: boolean })._truncated
  );
}

function JsonBlock({
  title,
  value,
}: {
  title: string;
  value: unknown;
}) {
  const { t } = useTranslation();
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium">{title}</h3>
      {isTruncated(value) && (
        <p className="text-xs text-muted-foreground">
          {t("Тело обрезано, показаны первые 32 КБ")}
        </p>
      )}
      <pre className="max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs leading-relaxed break-all whitespace-pre-wrap">
        {pretty(value)}
      </pre>
    </section>
  );
}

function ReportSheet({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const markedId = useRef<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["bug-reports", "detail", id],
    queryFn: () => getBugReport(id as string),
    enabled: Boolean(id),
  });

  const markRead = useMutation({
    mutationFn: markBugReportRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["bug-reports"] });
    },
    onError: (_error, reportId) => {
      if (markedId.current === reportId) markedId.current = null;
    },
  });

  const remove = useMutation({
    mutationFn: deleteBugReport,
    onSuccess: () => {
      setConfirmDelete(false);
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["bug-reports"] });
    },
  });

  const detail = detailQuery.data;
  const { mutate: markAsRead } = markRead;

  useEffect(() => {
    if (!id || !detail || detail.id !== id || detail.is_read) return;
    if (markedId.current === detail.id) return;
    markedId.current = detail.id;
    markAsRead(detail.id);
  }, [id, detail, markAsRead]);

  return (
    <>
      <Sheet open={Boolean(id)} onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>
              {detail ? reportPeopleNames(detail) || t("Ошибки") : t("Ошибки")}
            </SheetTitle>
            <SheetDescription>
              {detail
                ? `${detail.method} ${detail.path}`
                : t("Загрузка")}
            </SheetDescription>
          </SheetHeader>

          {detailQuery.isLoading && (
            <div className="flex justify-center py-10">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {detailQuery.isError && (
            <p className="px-4 text-sm text-destructive">
              {t("Не удалось загрузить отчёт")}
            </p>
          )}

          {detail && <ReportBody detail={detail} language={i18n.language} />}

          {detail && (
            <div className="mt-auto p-4">
              <Button
                variant="destructive"
                className="w-full"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-4" />
                {t("Удалить")}
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Удалить отчёт?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Запись исчезнет из таблицы.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Отмена")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending || !id}
              onClick={(event) => {
                event.preventDefault();
                if (id) remove.mutate(id);
              }}
            >
              {t("Удалить")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function ReportBody({
  detail,
  language,
}: {
  detail: BugReportDetail;
  language: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4 px-4 pb-2">
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-muted-foreground">{t("Первый раз")}</dt>
          <dd>{formatWhen(detail.created_at, language)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("Последний раз")}</dt>
          <dd>{formatWhen(reportWhen(detail), language)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("Код")}</dt>
          <dd>{detail.status_code ?? t("Сеть")}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("Людей")}</dt>
          <dd>{reportPeopleCount(detail)}</dd>
        </div>
      </dl>
      <div className="text-sm">
        <p className="text-muted-foreground">{t("Кто столкнулся")}</p>
        {(detail.people ?? []).length > 0 ? (
          <ul className="mt-1 flex flex-col gap-1">
            {(detail.people ?? []).map((person) => (
              <li key={`${person.full_name}-${person.created_at}`}>
                {person.full_name || "—"}
                <span className="text-muted-foreground">
                  {" "}
                  · {formatWhen(person.last_seen_at, language)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>{detail.full_name || "—"}</p>
        )}
      </div>
      {detail.page_url && (
        <div className="text-sm">
          <p className="text-muted-foreground">{t("Страница")}</p>
          <p className="break-all">{detail.page_url}</p>
        </div>
      )}
      {detail.error_message && (
        <div className="text-sm">
          <p className="text-muted-foreground">{t("Сообщение об ошибке")}</p>
          <p className="break-all">{detail.error_message}</p>
        </div>
      )}
      <JsonBlock title={t("Payload")} value={detail.request_body} />
      <JsonBlock title={t("Response")} value={detail.response_body} />
      <JsonBlock title={t("Заголовки запроса")} value={detail.request_headers} />
      <JsonBlock title={t("Заголовки ответа")} value={detail.response_headers} />
    </div>
  );
}

const BugsReportPage = () => {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { hasAccess, isLoading: isPermLoading } = useHasPermission(
    LMS_BUGS_REPORT_PERMISSION
  );
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const reports = useQuery({
    queryKey: listKey(query, page),
    queryFn: () => getBugReports({ q: query, page }),
    enabled: hasAccess,
  });

  const removeSelected = useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(ids.map((id) => deleteBugReport(id)));
      const failedIds = ids.filter((_, index) => results[index].status === "rejected");
      return { failedIds, ids };
    },
    onSuccess: ({ failedIds, ids }) => {
      const failed = new Set(failedIds);
      setConfirmBulk(false);
      setSelectedIds((current) => {
        const next = new Set(current);
        ids.forEach((id) => {
          if (!failed.has(id)) next.delete(id);
        });
        return next;
      });
      if (selectedId && ids.includes(selectedId) && !failed.has(selectedId)) {
        setSelectedId(null);
      }
      void queryClient.invalidateQueries({ queryKey: ["bug-reports"] });
      if (failedIds.length > 0) toast.error(t("Не удалось удалить часть отчётов"));
    },
  });

  const downloadAll = async () => {
    setDownloading(true);
    try {
      const details = await getAllBugReportDetails();
      if (details.length === 0) {
        toast.message(t("Ошибок пока нет"));
        return;
      }
      const day = new Date().toISOString().slice(0, 10);
      downloadTextFile(`bug-reports-${day}.md`, bugReportsToMarkdown(details));
    } catch {
      toast.error(t("Не удалось скачать ошибки"));
    } finally {
      setDownloading(false);
    }
  };

  if (isPermLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!hasAccess) return <AccessDenied />;

  const rows = reports.data?.results ?? [];
  const selectedOnPage = rows.filter((row) => selectedIds.has(row.id)).length;
  const allOnPageSelected = rows.length > 0 && selectedOnPage === rows.length;

  const togglePage = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      rows.forEach((row) => {
        if (checked) next.add(row.id);
        else next.delete(row.id);
      });
      return next;
    });
  };

  const toggleRow = (id: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-primary/10 p-2 text-primary">
              <Bug className="size-6 sm:size-7" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {t("Ошибки")}
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground sm:text-base">
            {t("Что сломалось у пользователей при создании и изменении")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {selectedIds.size > 0 && (
            <Button
              variant="destructive"
              size="sm"
              className="h-9 gap-2 rounded-xl text-xs font-medium"
              onClick={() => setConfirmBulk(true)}
              disabled={removeSelected.isPending}
            >
              <Trash2 className="size-3.5" />
              {t("Удалить выбранные")} ({selectedIds.size})
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 rounded-xl text-xs font-medium"
            onClick={() => void downloadAll()}
            disabled={downloading}
          >
            {downloading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5" />
            )}
            {downloading ? t("Готовим файл...") : t("Скачать все ошибки")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 rounded-xl text-xs font-medium"
            onClick={() => void reports.refetch()}
            disabled={reports.isFetching}
          >
            <RefreshCw className={cn("size-3.5", reports.isFetching && "animate-spin")} />
            {t("Обновить данные")}
          </Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("Поиск по ФИО")}
          className="pl-9"
        />
      </div>

      {reports.isError && (
        <p className="text-sm text-destructive">{t("Не удалось загрузить отчёты")}</p>
      )}

      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allOnPageSelected ? true : selectedOnPage > 0 ? "indeterminate" : false}
                  onCheckedChange={(value) => togglePage(value === true)}
                  disabled={rows.length === 0}
                  aria-label={t("Выбрать все")}
                />
              </TableHead>
              <TableHead>{t("ФИО")}</TableHead>
              <TableHead>{t("Людей")}</TableHead>
              <TableHead>{t("Дата")}</TableHead>
              <TableHead>{t("Метод")}</TableHead>
              <TableHead>{t("Адрес")}</TableHead>
              <TableHead>{t("Код")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.isLoading && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </TableCell>
              </TableRow>
            )}
            {!reports.isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  {t("Ошибок пока нет")}
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className="cursor-pointer"
                onClick={() => setSelectedId(row.id)}
              >
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.has(row.id)}
                    onCheckedChange={(value) => toggleRow(row.id, value === true)}
                    aria-label={t("Выбрать")}
                  />
                </TableCell>
                <TableCell className={cn("max-w-[280px]", !row.is_read && "font-semibold")}>
                  <span className="inline-flex items-center gap-2">
                    {!row.is_read && (
                      <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                    )}
                    <span className="truncate" title={reportPeopleNames(row) || undefined}>
                      {reportPeopleNames(row) || "—"}
                    </span>
                  </span>
                </TableCell>
                <TableCell>{reportPeopleCount(row)}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatWhen(reportWhen(row), i18n.language)}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{row.method}</Badge>
                </TableCell>
                <TableCell className="max-w-[280px] truncate" title={row.path}>
                  {row.path}
                </TableCell>
                <TableCell>{row.status_code ?? t("Сеть")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {(reports.data?.previous || reports.data?.next) && (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!reports.data?.previous}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            {t("Назад")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!reports.data?.next}
            onClick={() => setPage((current) => current + 1)}
          >
            {t("Дальше")}
          </Button>
        </div>
      )}

      <ReportSheet id={selectedId} onClose={() => setSelectedId(null)} />

      <AlertDialog open={confirmBulk} onOpenChange={setConfirmBulk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Удалить выбранные отчёты?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Выбранные записи исчезнут из таблицы.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Отмена")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={removeSelected.isPending || selectedIds.size === 0}
              onClick={(event) => {
                event.preventDefault();
                removeSelected.mutate([...selectedIds]);
              }}
            >
              {t("Удалить")} ({selectedIds.size})
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BugsReportPage;
