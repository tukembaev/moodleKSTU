import { FormEvent, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import {
  techSupportQueries,
  useSendTechSupportMessage,
  useUpdateTechSupportStatus,
} from "entities/TechSupport";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import { Textarea } from "shared/shadcn/ui/textarea";
import { cn } from "shared/lib/utils";

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface TechSupportChatProps {
  ticketId: string;
  isModerator: boolean;
  onBack: () => void;
}

export function TechSupportChat({
  ticketId,
  isModerator,
  onBack,
}: TechSupportChatProps) {
  const { t } = useTranslation();
  const bottomRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const { data: ticket, isLoading, isError } = useQuery(
    techSupportQueries.detail(ticketId)
  );
  const sendMessage = useSendTechSupportMessage();
  const updateStatus = useUpdateTechSupportStatus();

  useEffect(() => {
    setText("");
  }, [ticketId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [ticket?.messages.length, ticketId]);

  const closed = ticket?.status === "closed";
  const canWrite = Boolean(ticket) && (isModerator || !closed);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message || !canWrite) return;
    sendMessage.mutate(
      { id: ticketId, text: message },
      { onSuccess: () => setText("") }
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        {t("Не удалось открыть обращение")}
      </p>
    );
  }

  return (
    <div className="flex min-h-[24rem] flex-col">
      <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="mb-1 text-xs text-muted-foreground lg:hidden"
          >
            {t("Назад")}
          </button>
          <p className="truncate text-sm font-semibold">{ticket.author_name}</p>
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {ticket.description}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant={closed ? "secondary" : "default"}>
            {closed ? t("Закрыто") : t("Открыто")}
          </Badge>
          {isModerator && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={updateStatus.isPending}
              onClick={() =>
                updateStatus.mutate({
                  id: ticket.id,
                  status: closed ? "open" : "closed",
                })
              }
            >
              {closed ? t("Открыть обращение") : t("Закрыть обращение")}
            </Button>
          )}
        </div>
      </div>

      <div className="flex max-h-[28rem] flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {ticket.messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "max-w-[85%] rounded-xl px-3 py-2 text-sm",
              message.is_staff
                ? "self-start bg-muted"
                : "self-end bg-primary text-primary-foreground"
            )}
          >
            <div className="mb-1 flex items-center gap-2 text-[11px] opacity-80">
              <span>{message.sender_name}</span>
              {message.is_staff && (
                <span className="rounded-full bg-background/70 px-1.5 py-0.5 text-[10px] text-foreground">
                  {t("Сотрудник поддержки")}
                </span>
              )}
            </div>
            <p className="whitespace-pre-wrap">{message.text}</p>
            <p className="mt-1 text-[10px] opacity-70">{formatWhen(message.created_at)}</p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="flex flex-col gap-2 border-t p-4">
        {closed && !isModerator && (
          <p className="text-xs text-muted-foreground">{t("Обращение закрыто")}</p>
        )}
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("Написать ответ")}
          rows={3}
          maxLength={4000}
          disabled={!canWrite}
        />
        <div>
          <Button type="submit" disabled={!canWrite || !text.trim() || sendMessage.isPending}>
            {sendMessage.isPending && <Loader2 className="size-4 animate-spin" />}
            {t("Ответить")}
          </Button>
        </div>
      </form>
    </div>
  );
}
