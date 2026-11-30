import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePermissions } from "entities/User";
import { useAuth } from "shared/hooks";
import { cn } from "shared/lib/utils";
import { filterLauncherApps } from "./apps-launcher";

export function useLauncherApps() {
  const auth = useAuth();
  const { permissions } = usePermissions();

  return useMemo(
    () => filterLauncherApps(Boolean(auth.isStudent), permissions),
    [auth.isStudent, permissions]
  );
}

interface AppsLauncherPanelProps {
  onNavigate?: () => void;
  className?: string;
}

export function AppsLauncherPanel({
  onNavigate,
  className,
}: AppsLauncherPanelProps) {
  const { t } = useTranslation();
  const apps = useLauncherApps();

  if (apps.length === 0) return null;

  return (
    <div className={className}>
      <div className="mb-1 px-2 pt-1">
        <p className="text-sm font-semibold tracking-tight">{t("Приложения")}</p>
        <p className="text-xs text-muted-foreground">
          {t("Внешние сервисы университета")}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {apps.map((app) => {
          const Icon = app.icon;
          return (
            <a
              key={app.id}
              href={app.href}
              target="_blank"
              rel="noopener noreferrer"
              title={t(app.description)}
              onClick={() => onNavigate?.()}
              className={cn(
                "group flex flex-col items-center gap-2 rounded-xl px-1.5 py-2.5 text-center",
                "transition-colors hover:bg-accent focus-visible:outline-none",
                "focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <span
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-xl shadow-sm",
                  "ring-1 ring-black/5 transition-transform group-hover:scale-[1.04] dark:ring-white/10",
                  app.tone
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="line-clamp-2 min-h-8 text-[12px] font-medium leading-tight text-foreground">
                {t(app.title)}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
