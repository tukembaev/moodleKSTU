import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  MoreHorizontal,
  RefreshCw,
  RotateCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "shared/shadcn/ui/dropdown-menu";
import { Input } from "shared/shadcn/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "shared/shadcn/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "shared/shadcn/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "shared/shadcn/ui/tooltip";
import { AntiplagiatDetailDialog } from "./AntiplagiatDetailDialog";

interface AntiplagiatTableProps {
  items: AntiplagiatCheckItem[];
  isLoading?: boolean;
}

type SortField = "created_at" | "originality" | "student_name";
type SortOrder = "asc" | "desc";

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
    return d.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AntiplagiatTable({ items }: AntiplagiatTableProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [suspiciousFilter, setSuspiciousFilter] = useState<string>("ALL");
  const [originalityFilter, setOriginalityFilter] = useState<string>("ALL");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [selectedItem, setSelectedItem] = useState<AntiplagiatCheckItem | null>(
    null
  );
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const refreshMutation = useRefreshAntiplagiatCheckMutation();
  const retryMutation = useRetryAntiplagiatCheckMutation();

  const handleOpenDetail = (item: AntiplagiatCheckItem) => {
    setSelectedItem(item);
    setIsDetailOpen(true);
  };

  // Фильтрация
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((item) => {
      // Поиск по студенту, email, группе, файлу, заданию, курсу
      if (q) {
        const studentName = (item.student.fullname || "").toLowerCase();
        const email = (item.student.email || "").toLowerCase();
        const group = (item.student.group || "").toLowerCase();
        const fileName = (item.file_info?.file_name || "").toLowerCase();
        const taskTitle = (item.task_info?.task_title || "").toLowerCase();
        const courseTitle = (item.task_info?.course_title || "").toLowerCase();

        const match =
          studentName.includes(q) ||
          email.includes(q) ||
          group.includes(q) ||
          fileName.includes(q) ||
          taskTitle.includes(q) ||
          courseTitle.includes(q);

        if (!match) return false;
      }

      // Фильтр по статусу
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }

      // Фильтр по подозрительности
      if (suspiciousFilter === "SUSPICIOUS" && !item.is_suspicious) {
        return false;
      }
      if (suspiciousFilter === "CLEAN" && item.is_suspicious) {
        return false;
      }

      // Фильтр по оригинальности
      if (originalityFilter !== "ALL") {
        const orig = parsePct(item.originality_percent);
        if (originalityFilter === "HIGH" && orig < 75) return false;
        if (originalityFilter === "MEDIUM" && (orig < 50 || orig >= 75))
          return false;
        if (originalityFilter === "LOW" && orig >= 50) return false;
      }

      return true;
    });
  }, [items, search, statusFilter, suspiciousFilter, originalityFilter]);

  // Сортировка
  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      let cmp = 0;
      if (sortField === "created_at") {
        const dateA = new Date(a.created_at).getTime() || 0;
        const dateB = new Date(b.created_at).getTime() || 0;
        cmp = dateA - dateB;
      } else if (sortField === "originality") {
        const origA = parsePct(a.originality_percent);
        const origB = parsePct(b.originality_percent);
        cmp = origA - origB;
      } else if (sortField === "student_name") {
        const nameA = a.student.fullname || "";
        const nameB = b.student.fullname || "";
        cmp = nameA.localeCompare(nameB, "ru");
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [filteredItems, sortField, sortOrder]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "ALL" ||
    suspiciousFilter !== "ALL" ||
    originalityFilter !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setSuspiciousFilter("ALL");
    setOriginalityFilter("ALL");
  };

  // Экспорт текущей таблицы в CSV
  const handleExportCsv = () => {
    const headers = [
      "ID",
      "Студент",
      "Email",
      "Группа",
      "Задание",
      "Курс",
      "Файл",
      "Статус",
      "Оригинальность %",
      "Плагиат %",
      "Цитирование %",
      "Самоцитирование %",
      "Подозрительный",
      "Дата проверки",
    ];

    const rows = sortedItems.map((item) => [
      item.id,
      `"${item.student.fullname || ""}"`,
      `"${item.student.email || ""}"`,
      `"${item.student.group || ""}"`,
      `"${item.task_info?.task_title || ""}"`,
      `"${item.task_info?.course_title || ""}"`,
      `"${item.file_info?.file_name || ""}"`,
      item.status,
      item.originality_percent || "",
      item.plagiarism_percent || "",
      item.legal_percent || "",
      item.self_cite_percent || "",
      item.is_suspicious ? "Да" : "Нет",
      item.ready_time || item.created_at || "",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(";"), ...rows.map((e) => e.join(";"))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `antiplagiat_checks_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Панель фильтров и поиска */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
          {/* Поиск */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t(
                "Поиск по студенту, email, группе, файлу или заданию..."
              )}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 h-9 text-sm rounded-xl"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Быстрый экспорт в CSV */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="h-9 gap-1.5 rounded-xl text-xs font-medium"
              disabled={sortedItems.length === 0}
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">{t("Экспорт")} CSV</span>
              <span className="sm:hidden">CSV</span>
            </Button>
          </div>
        </div>

        {/* Строка селектов / фильтров */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          {/* Фильтр по статусу */}
          <div className="w-[150px]">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 text-xs rounded-lg">
                <SelectValue placeholder={t("Статус")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("Все статусы")}</SelectItem>
                <SelectItem value="READY">{t("Проверено (READY)")}</SelectItem>
                <SelectItem value="CHECKING">
                  {t("В процессе (CHECKING)")}
                </SelectItem>
                <SelectItem value="PENDING">{t("В очереди (PENDING)")}</SelectItem>
                <SelectItem value="FAILED">{t("Ошибка (FAILED)")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Фильтр по подозрительности */}
          <div className="w-[160px]">
            <Select
              value={suspiciousFilter}
              onValueChange={setSuspiciousFilter}
            >
              <SelectTrigger className="h-8 text-xs rounded-lg">
                <SelectValue placeholder={t("Подозрительность")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("Все документы")}</SelectItem>
                <SelectItem value="SUSPICIOUS">
                  {t("Только подозрительные")}
                </SelectItem>
                <SelectItem value="CLEAN">{t("Без аномалий")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Фильтр по оригинальности */}
          <div className="w-[165px]">
            <Select
              value={originalityFilter}
              onValueChange={setOriginalityFilter}
            >
              <SelectTrigger className="h-8 text-xs rounded-lg">
                <SelectValue placeholder={t("Оригинальность")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("Любая оригинальность")}</SelectItem>
                <SelectItem value="HIGH">
                  {t("Высокая (≥ 75%)")}
                </SelectItem>
                <SelectItem value="MEDIUM">
                  {t("Средняя (50 – 74%)")}
                </SelectItem>
                <SelectItem value="LOW">
                  {t("Низкая (< 50%)")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Сортировка */}
          <div className="w-[170px] ml-auto">
            <Select
              value={`${sortField}:${sortOrder}`}
              onValueChange={(val) => {
                const [field, order] = val.split(":") as [SortField, SortOrder];
                setSortField(field);
                setSortOrder(order);
              }}
            >
              <SelectTrigger className="h-8 text-xs rounded-lg">
                <SelectValue placeholder={t("Сортировка")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_at:desc">
                  {t("Сначала новые")}
                </SelectItem>
                <SelectItem value="created_at:asc">
                  {t("Сначала старые")}
                </SelectItem>
                <SelectItem value="originality:desc">
                  {t("Оригинальность: ↓")}
                </SelectItem>
                <SelectItem value="originality:asc">
                  {t("Оригинальность: ↑")}
                </SelectItem>
                <SelectItem value="student_name:asc">
                  {t("Студент (А-Я)")}
                </SelectItem>
                <SelectItem value="student_name:desc">
                  {t("Студент (Я-А)")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <X className="size-3.5" />
              {t("Сбросить")}
            </Button>
          )}
        </div>
      </div>

      {/* Информация о количестве */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>
          {t("Отображено проверок")}:{" "}
          <strong className="text-foreground">{sortedItems.length}</strong>{" "}
          {items.length !== sortedItems.length && (
            <span>
              ({t("из")} {items.length})
            </span>
          )}
        </span>
      </div>

      {/* Сама Таблица */}
      <div className="rounded-2xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-[260px] font-semibold text-xs">
                {t("Студент")}
              </TableHead>
              <TableHead className="w-[220px] font-semibold text-xs">
                {t("Задание и курс")}
              </TableHead>
              <TableHead className="w-[200px] font-semibold text-xs">
                {t("Документ")}
              </TableHead>
              <TableHead className="w-[180px] font-semibold text-xs">
                {t("Оригинальность")}
              </TableHead>
              <TableHead className="w-[140px] font-semibold text-xs">
                {t("Статус")}
              </TableHead>
              <TableHead className="w-[130px] font-semibold text-xs">
                {t("Дата")}
              </TableHead>
              <TableHead className="w-[120px] text-right font-semibold text-xs">
                {t("Действия")}
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {sortedItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-44 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <ShieldCheck className="size-8 text-muted-foreground/50" />
                    <p className="text-sm font-medium">
                      {hasActiveFilters
                        ? t("По вашему запросу проверки не найдены")
                        : t("Список проверок пуст")}
                    </p>
                    {hasActiveFilters && (
                      <Button
                        variant="link"
                        size="sm"
                        onClick={resetFilters}
                        className="text-xs"
                      >
                        {t("Сбросить фильтры")}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              sortedItems.map((item) => {
                const orig = parsePct(item.originality_percent);
                const plag = parsePct(item.plagiarism_percent);
                const legal = parsePct(item.legal_percent);
                const selfCite = parsePct(item.self_cite_percent);

                const certificateUrl = resolveAntiplagiatUrl(
                  item.certificate_url
                );
                const fileDownloadUrl = resolveAntiplagiatUrl(
                  item.file_info?.file_url
                );

                const studentInitials =
                  `${item.student.first_name?.[0] || ""}${item.student.last_name?.[0] || ""}`.toUpperCase() ||
                  "ST";

                return (
                  <TableRow
                    key={item.id}
                    className="hover:bg-muted/30 transition-colors group cursor-pointer"
                    onClick={() => handleOpenDetail(item)}
                  >
                    {/* Студент */}
                    <TableCell className="align-middle">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 shrink-0 border">
                          <AvatarImage
                            src={
                              resolveAntiplagiatUrl(item.student.avatar) ||
                              undefined
                            }
                            alt={item.student.fullname}
                          />
                          <AvatarFallback className="text-[10px]">
                            {studentInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-xs truncate">
                              {item.student.fullname}
                            </span>
                            {item.student.group && (
                              <Badge
                                variant="outline"
                                className="text-[10px] px-1 py-0 h-4 font-normal shrink-0"
                              >
                                {item.student.group}
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {item.student.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Задание / Курс */}
                    <TableCell className="align-middle">
                      <div className="space-y-0.5">
                        <p
                          className="font-medium text-xs truncate max-w-[200px]"
                          title={item.task_info?.task_title || ""}
                        >
                          {item.task_info?.task_title || "—"}
                        </p>
                        <p
                          className="text-[11px] text-muted-foreground truncate max-w-[200px]"
                          title={item.task_info?.course_title || ""}
                        >
                          {item.task_info?.course_title || "—"}
                        </p>
                      </div>
                    </TableCell>

                    {/* Файл */}
                    <TableCell className="align-middle">
                      <div className="flex items-center gap-2 max-w-[190px]">
                        <FileText className="size-4 shrink-0 text-muted-foreground" />
                        <span
                          className="text-xs truncate font-medium text-foreground"
                          title={item.file_info?.file_name}
                        >
                          {item.file_info?.file_name || "—"}
                        </span>
                        {fileDownloadUrl && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <a
                                  href={fileDownloadUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  download
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-muted-foreground hover:text-primary transition-colors shrink-0"
                                >
                                  <Download className="size-3.5" />
                                </a>
                              </TooltipTrigger>
                              <TooltipContent>
                                {t("Скачать отправленный файл")}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </TableCell>

                    {/* Оригинальность и показатели */}
                    <TableCell className="align-middle">
                      {item.status === "READY" ? (
                        <div className="space-y-1.5 max-w-[150px]">
                          <div className="flex items-center justify-between">
                            <span
                              className={cn(
                                "text-xs font-bold",
                                orig >= 75
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : orig >= 50
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-rose-600 dark:text-rose-400"
                              )}
                            >
                              {formatPct(item.originality_percent)}
                            </span>

                            {item.is_suspicious && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="inline-flex items-center gap-0.5 rounded px-1 py-0.2 bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-semibold">
                                      <ShieldAlert className="size-3" />
                                      {t("Аномалии")}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs">
                                    {t(
                                      "Обнаружены признаки искусственной маскировки текста (подозрительный документ)"
                                    )}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>

                          {/* Мини-шкала процентов */}
                          <div
                            className="h-1.5 w-full rounded-full bg-muted overflow-hidden flex"
                            title={`${t("Оригинальность")}: ${formatPct(
                              item.originality_percent
                            )} | ${t("Плагиат")}: ${formatPct(
                              item.plagiarism_percent
                            )} | ${t("Цитирование")}: ${formatPct(
                              item.legal_percent
                            )}`}
                          >
                            <div
                              style={{ width: `${Math.min(100, orig)}%` }}
                              className="bg-emerald-500 h-full"
                            />
                            <div
                              style={{
                                width: `${Math.min(100 - orig, plag)}%`,
                              }}
                              className="bg-rose-500 h-full"
                            />
                            <div
                              style={{ width: `${Math.min(100, legal)}%` }}
                              className="bg-sky-500 h-full"
                            />
                            <div
                              style={{ width: `${Math.min(100, selfCite)}%` }}
                              className="bg-purple-500 h-full"
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>

                    {/* Статус */}
                    <TableCell className="align-middle">
                      {item.status === "READY" && (
                        <Badge
                          variant="outline"
                          className="border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 text-[11px] font-medium gap-1"
                        >
                          <CheckCircle2 className="size-3" />
                          {t("Проверено")}
                        </Badge>
                      )}
                      {item.status === "CHECKING" && (
                        <Badge
                          variant="outline"
                          className="border-blue-300 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300 text-[11px] font-medium gap-1"
                        >
                          <RotateCw className="size-3 animate-spin" />
                          {t("Проверяется")}
                        </Badge>
                      )}
                      {item.status === "PENDING" && (
                        <Badge
                          variant="outline"
                          className="border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 text-[11px] font-medium gap-1"
                        >
                          <Clock className="size-3" />
                          {t("В очереди")}
                        </Badge>
                      )}
                      {item.status === "FAILED" && (
                        <Badge
                          variant="outline"
                          className="border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 text-[11px] font-medium gap-1"
                        >
                          <XCircle className="size-3" />
                          {t("Ошибка")}
                        </Badge>
                      )}
                    </TableCell>

                    {/* Дата */}
                    <TableCell className="align-middle text-xs text-muted-foreground">
                      {formatDate(item.ready_time || item.created_at)}
                    </TableCell>

                    {/* Действия */}
                    <TableCell
                      className="align-middle text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {/* Кнопка "Справка" */}
                        {certificateUrl && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 text-primary hover:bg-primary/10 rounded-lg"
                                  asChild
                                >
                                  <a
                                    href={certificateUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    <Award className="size-4" />
                                  </a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                {t("Сертификат (PDF справка)")}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}

                        {/* Кнопка "Отчет" */}
                        {item.report_links?.full_readonly && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg"
                                  asChild
                                >
                                  <a
                                    href={item.report_links.full_readonly}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    <ExternalLink className="size-4" />
                                  </a>
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                {t("Открыть отчет в Антиплагиат")}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}

                        {/* Кнопка подробнее */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 rounded-lg"
                          onClick={() => handleOpenDetail(item)}
                        >
                          <Eye className="size-4" />
                        </Button>

                        {/* Выпадающее меню */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-lg"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 text-xs">
                            <DropdownMenuLabel className="text-xs">
                              {t("Действия")}
                            </DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => handleOpenDetail(item)}
                            >
                              <Eye className="size-3.5 mr-2" />
                              {t("Подробный отчет")}
                            </DropdownMenuItem>

                            {item.can_refresh && (
                              <DropdownMenuItem
                                onClick={() => refreshMutation.mutate(item.id)}
                              >
                                <RefreshCw className="size-3.5 mr-2" />
                                {t("Обновить статус")}
                              </DropdownMenuItem>
                            )}

                            {item.can_retry && (
                              <DropdownMenuItem
                                onClick={() => retryMutation.mutate(item.id)}
                              >
                                <RotateCw className="size-3.5 mr-2" />
                                {t("Повторить проверку")}
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {certificateUrl && (
                              <DropdownMenuItem asChild>
                                <a
                                  href={certificateUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <Award className="size-3.5 mr-2" />
                                  {t("Справка (PDF)")}
                                </a>
                              </DropdownMenuItem>
                            )}

                            {fileDownloadUrl && (
                              <DropdownMenuItem asChild>
                                <a
                                  href={fileDownloadUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  download
                                >
                                  <Download className="size-3.5 mr-2" />
                                  {t("Скачать исходный файл")}
                                </a>
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Модальное окно с деталями */}
      <AntiplagiatDetailDialog
        item={selectedItem}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
      />
    </div>
  );
}
