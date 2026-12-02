import { useTranslation } from "react-i18next";
import { TechSupportCategory, TechSupportTicket } from "entities/TechSupport";
import { Badge } from "shared/shadcn/ui/badge";
import { cn } from "shared/lib/utils";

const CATEGORY_LABEL: Record<TechSupportCategory, string> = {
  course: "Курс",
  theme: "Создание темы",
  test: "Тест",
  other: "Другое",
};

function formatWhen(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface TechSupportTicketListProps {
  tickets: TechSupportTicket[];
  selectedId: string | null;
  showAuthor: boolean;
  onSelect: (id: string) => void;
}

export function TechSupportTicketList({
  tickets,
  selectedId,
  showAuthor,
  onSelect,
}: TechSupportTicketListProps) {
  const { t } = useTranslation();

  if (tickets.length === 0) {
    return (
      <p className="px-3 py-8 text-center text-sm text-muted-foreground">
        {t("Обращений пока нет")}
      </p>
    );
  }

  return (
    <ul className="flex max-h-[32rem] flex-col overflow-y-auto">
      {tickets.map((ticket) => {
        const active = ticket.id === selectedId;
        return (
          <li key={ticket.id}>
            <button
              type="button"
              onClick={() => onSelect(ticket.id)}
              className={cn(
                "flex w-full flex-col gap-1 border-b px-3 py-3 text-left transition-colors last:border-b-0",
                active ? "bg-accent" : "hover:bg-accent/50"
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {t(CATEGORY_LABEL[ticket.category] ?? ticket.category)}
                </span>
                <Badge variant={ticket.status === "open" ? "default" : "secondary"}>
                  {ticket.status === "open" ? t("Открыто") : t("Закрыто")}
                </Badge>
              </span>
              {showAuthor && (
                <span className="truncate text-xs text-muted-foreground">
                  {ticket.author_name}
                </span>
              )}
              <span className="line-clamp-2 text-sm text-muted-foreground">
                {ticket.preview}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {formatWhen(ticket.last_message_at || ticket.created_at)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
