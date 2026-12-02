import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "shared/components/LanguageSwitcher";
import {
  DEPARTMENT_PERMISSION,
  LMS_BUGS_REPORT_PERMISSION,
} from "entities/User/lib/permissions";
import { useHasPermission } from "entities/User/model/useHasPermission";
import { useAuth } from "shared/hooks";
import { AppRoutes, RoutePath } from "shared/config/routeConfig/routePath";
import { cn } from "shared/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "shared/shadcn/ui/dropdown-menu";
import { HeaderNotifications } from "./lib/HeaderNotifications";
import { HeaderSearch } from "./lib/HeaderSearch";
import { HeaderUserMenu } from "./lib/HeaderUserMenu";
import { Link, NavLink, useLocation } from "react-router-dom";

const reportItemClass = (isActive: boolean) =>
  cn(isActive && "bg-accent text-accent-foreground");

const navLinkClass = (isActive: boolean) =>
  cn(
    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap",
    isActive
      ? "bg-accent text-accent-foreground"
      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
  );

const Header = () => {
  const { t } = useTranslation();
  const auth = useAuth();
  const location = useLocation();
  const isStudent = auth.isStudent;
  const { hasAccess: canSeeWorkload } = useHasPermission(DEPARTMENT_PERMISSION);
  const { hasAccess: canSeeBugs } = useHasPermission(LMS_BUGS_REPORT_PERMISSION);
  const canSeeGuide = !isStudent;
  const isReportsActive = [
    RoutePath[AppRoutes.WORKLOAD],
    RoutePath[AppRoutes.ANTIPLAGIAT],
    RoutePath[AppRoutes.VKR_REPORT],
  ].some((path) => location.pathname.startsWith(path));
  const isHelpActive = [
    RoutePath[AppRoutes.TECH_SUPPORT],
    RoutePath[AppRoutes.BUGS_REPORT],
    RoutePath[AppRoutes.GUIDE],
  ].some((path) => location.pathname.startsWith(path));
  const isTestingActive =
    location.pathname.includes(RoutePath[AppRoutes.TEST]) ||
    location.pathname.includes(RoutePath[AppRoutes.QUESTION_BANK]);

  if (!auth.isAuthenticated) {
    return null;
  }

  return (
    // на мобильных вся навигация живёт в MobileBottomNav, поэтому header скрыт
    <header className="hidden md:block py-4 px-4 border-b w-full sticky top-0 z-30 bg-background">
      <div className="flex justify-between items-center mx-auto">
        <div className="flex items-center gap-4">
          <nav className="flex items-center gap-1">
            <NavLink
              to={RoutePath[AppRoutes.TODAY]}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              {t("Сегодня")}
            </NavLink>
            <NavLink
              to={RoutePath[AppRoutes.COURSES]}
              className={({ isActive }) => navLinkClass(isActive)}
            >
              {t("Мои курсы")}
            </NavLink>
            {!isStudent && (
              <>
                <NavLink
                  to={RoutePath[AppRoutes.TEST]}
                  className={navLinkClass(isTestingActive)}
                >
                  {t("Тестирование")}
                </NavLink>
                {canSeeWorkload && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={cn(
                        navLinkClass(isReportsActive),
                        "inline-flex items-center gap-1"
                      )}
                    >
                      {t("Отчетность")}
                      <ChevronDown className="size-3.5 opacity-70" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-44">
                      <DropdownMenuItem asChild>
                        <Link
                          to={RoutePath[AppRoutes.WORKLOAD]}
                          className={reportItemClass(
                            location.pathname.startsWith(
                              RoutePath[AppRoutes.WORKLOAD]
                            )
                          )}
                        >
                          {t("Заполняемость")}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link
                          to={RoutePath[AppRoutes.ANTIPLAGIAT]}
                          className={reportItemClass(
                            location.pathname.startsWith(
                              RoutePath[AppRoutes.ANTIPLAGIAT]
                            )
                          )}
                        >
                          {t("Антиплагиат")}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link
                          to={RoutePath[AppRoutes.VKR_REPORT]}
                          className={reportItemClass(
                            location.pathname.startsWith(
                              RoutePath[AppRoutes.VKR_REPORT]
                            )
                          )}
                        >
                          {t("Отчет по ВКР")}
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </>
            )}
            <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(
                    navLinkClass(isHelpActive),
                    "inline-flex items-center gap-1"
                  )}
                >
                  {t("Помощь")}
                  <ChevronDown className="size-3.5 opacity-70" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-44">
                  <DropdownMenuItem asChild>
                    <Link
                      to={RoutePath[AppRoutes.TECH_SUPPORT]}
                      className={reportItemClass(
                        location.pathname.startsWith(
                          RoutePath[AppRoutes.TECH_SUPPORT]
                        )
                      )}
                    >
                      {t("Техподдержка")}
                    </Link>
                  </DropdownMenuItem>
                  {canSeeBugs && (
                    <DropdownMenuItem asChild>
                      <Link
                        to={RoutePath[AppRoutes.BUGS_REPORT]}
                        className={reportItemClass(
                          location.pathname.startsWith(
                            RoutePath[AppRoutes.BUGS_REPORT]
                          )
                        )}
                      >
                        {t("Ошибки")}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {canSeeGuide && (
                    <DropdownMenuItem asChild>
                      <Link
                        to={RoutePath[AppRoutes.GUIDE]}
                        className={reportItemClass(
                          location.pathname.startsWith(RoutePath[AppRoutes.GUIDE])
                        )}
                      >
                        {t("Руководство")}
                      </Link>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <HeaderSearch />
          <HeaderNotifications />
          <LanguageSwitcher />
          <HeaderUserMenu />
        </div>
      </div>
    </header>
  );
};

export default Header;
