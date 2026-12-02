import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LifeBuoy, Loader2 } from "lucide-react";
import { techSupportQueries } from "entities/TechSupport";
import { TECH_SUPPORT_PERMISSION } from "entities/User/lib/permissions";
import { useHasPermission } from "entities/User/model/useHasPermission";
import { useAuth } from "shared/hooks";
import { Card } from "shared/shadcn/ui/card";
import { cn } from "shared/lib/utils";
import { CreateTicketForm } from "./CreateTicketForm";
import { TechSupportChat } from "./TechSupportChat";
import { TechSupportTicketList } from "./TechSupportTicketList";

const TechSupportPage = () => {
  const { t } = useTranslation();
  const auth = useAuth();
  const { hasAccess: isModerator } = useHasPermission(TECH_SUPPORT_PERMISSION);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: tickets = [], isLoading } = useQuery({
    ...techSupportQueries.list(),
    enabled: auth.isAuthenticated,
  });

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-primary/10 p-2 text-primary">
            <LifeBuoy className="size-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("Техподдержка")}
          </h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            "Опишите, в каком разделе платформы возникла проблема. Ответ придёт в этом чате."
          )}
        </p>
      </div>

      <CreateTicketForm onCreated={(ticket) => setSelectedId(ticket.id)} />

      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className={cn("gap-0 py-0", selectedId && "hidden lg:block")}>
          <div className="border-b px-3 py-3 text-sm font-semibold">
            {isModerator ? t("Все обращения") : t("Мои обращения")}
          </div>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <TechSupportTicketList
              tickets={tickets}
              selectedId={selectedId}
              showAuthor={isModerator}
              onSelect={setSelectedId}
            />
          )}
        </Card>

        <Card className={cn("gap-0 py-0", !selectedId && "hidden lg:block")}>
          {selectedId ? (
            <TechSupportChat
              ticketId={selectedId}
              isModerator={isModerator}
              onBack={() => setSelectedId(null)}
            />
          ) : (
            <p className="px-4 py-16 text-center text-sm text-muted-foreground">
              {t("Выберите обращение")}
            </p>
          )}
        </Card>
      </div>
    </div>
  );
};

export default TechSupportPage;
