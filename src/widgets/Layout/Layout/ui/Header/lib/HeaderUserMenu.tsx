import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LogOutIcon, UserCircleIcon } from "lucide-react";
import { userQueries } from "entities/User";
import { useAuth } from "shared/hooks";
import { mergeProfileIntoSession, performLogout } from "shared/lib/auth";
import { cn } from "shared/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "shared/shadcn/ui/avatar";
import { Button } from "shared/shadcn/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "shared/shadcn/ui/popover";
import { Separator } from "shared/shadcn/ui/separator";
import { Skeleton } from "shared/shadcn/ui/skeleton";
import { AppsLauncherPanel, useLauncherApps } from "./AppsLauncher";

const menuActionClass = cn(
  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none transition-colors",
  "hover:bg-accent hover:text-accent-foreground",
  "focus-visible:bg-accent focus-visible:text-accent-foreground",
  "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
);

export function HeaderUserMenu() {
  const { t } = useTranslation();
  const auth_data = useAuth();
  const [open, setOpen] = useState(false);
  const launcherApps = useLauncherApps();
  const { data: me, isLoading } = useQuery({
    ...userQueries.me(),
    enabled: auth_data.isAuthenticated,
  });

  useEffect(() => {
    if (!me) return;
    mergeProfileIntoSession({
      first_name: me.first_name,
      last_name: me.last_name,
      email: me.email,
      avatar: me.avatar_url,
      username: me.username,
    });
  }, [me]);

  const onExit = () => {
    setOpen(false);
    void performLogout({ redirect: true });
  };

  const firstName = me?.first_name || auth_data?.first_name || "";
  const lastName = me?.last_name || auth_data?.last_name || "";
  const email = me?.email || auth_data?.email || "";
  const avatar = me?.avatar_url || auth_data?.avatar || "";
  const initials =
    `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "U";
  const displayName = `${firstName} ${lastName}`.trim() || me?.username || t("Профиль");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label={t("Аккаунт")}
        >
          {isLoading && !me ? (
            <Skeleton className="h-8 w-8 rounded-lg" />
          ) : (
            <Avatar className="h-8 w-8 rounded-lg">
              <AvatarImage
                src={avatar}
                alt={firstName}
                className="object-cover"
              />
              <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
            </Avatar>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(100vw-1.5rem,20rem)] rounded-xl p-2 shadow-xl"
      >
        <div className="flex items-center gap-2 px-2 py-1.5 text-left text-sm">
          <Avatar className="h-8 w-8 rounded-lg">
            <AvatarImage src={avatar} alt={firstName} className="object-cover" />
            <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left text-sm leading-tight">
            {isLoading && !me ? (
              <>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-1 h-3 w-36" />
              </>
            ) : (
              <>
                <span className="truncate font-medium">{displayName}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {email}
                </span>
              </>
            )}
          </div>
        </div>

        {launcherApps.length > 0 && (
          <>
            <Separator className="my-1" />
            <AppsLauncherPanel onNavigate={() => setOpen(false)} />
          </>
        )}
        <Separator className="my-1" />

        <NavLink
          to="/profile"
          className={menuActionClass}
          onClick={() => setOpen(false)}
        >
          <UserCircleIcon />
          {t("Профиль")}
        </NavLink>
        <button type="button" className={menuActionClass} onClick={onExit}>
          <LogOutIcon />
          {t("Выйти")}
        </button>
      </PopoverContent>
    </Popover>
  );
}
