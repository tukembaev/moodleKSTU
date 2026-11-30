import {
  ABITURIENT_PERMISSION_PREFIX,
  ADM_HR_SERVICE_PERMISSION,
  ADM_PERMISSIONS_ADMIN,
  hasPermission,
  hasPermissionPrefix,
  type PermissionMode,
} from "entities/User/lib/permissions";
import {
  BookMarked,
  Building2,
  ClipboardList,
  QrCode,
  Shield,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { ExternalRoutes } from "shared/config/routeConfig/routePath";

export type LauncherAppId =
  | "unet"
  | "admissions"
  | "hr"
  | "adm-admin"
  | "dormitory"
  | "qr";

export type LauncherAppConfig = {
  id: LauncherAppId;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  tone: string;
  permission?: string | readonly string[];
  /** Совпадение по префиксу, например `abiturient:`. */
  permissionPrefix?: string;
  permissionMode?: PermissionMode;
  student?: boolean;
  employee?: boolean;
};

const HR_ACCESS_PERMISSIONS = [
  ADM_HR_SERVICE_PERMISSION,
  ADM_PERMISSIONS_ADMIN,
] as const;

export const LAUNCHER_APPS: LauncherAppConfig[] = [
  {
    id: "unet",
    title: "Unet",
    description: "Портал Unet",
    href: ExternalRoutes.UNET,
    icon: BookMarked,
    tone: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    student: true,
    employee: true,
  },
  {
    id: "admissions",
    title: "Приёмная комиссия",
    description: "Онлайн-сервис приёмной комиссии",
    href: ExternalRoutes.ABITURIENT_COMMISSION,
    icon: ClipboardList,
    tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    permission: ADM_PERMISSIONS_ADMIN,
    permissionPrefix: ABITURIENT_PERMISSION_PREFIX,
    permissionMode: "any",
    employee: true,
  },
  {
    id: "hr",
    title: "Отдел кадров",
    description: "Кадровый учёт (adm.kstu.kg)",
    href: ExternalRoutes.HR_DEPARTMENT,
    icon: UsersRound,
    tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    permission: HR_ACCESS_PERMISSIONS,
    permissionMode: "any",
    employee: true,
  },
  {
    id: "adm-admin",
    title: "Администратор",
    description: "Админ-панель ADM",
    href: ExternalRoutes.ADM_PORTAL,
    icon: Shield,
    tone: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    permission: ADM_PERMISSIONS_ADMIN,
    employee: true,
  },
  {
    id: "dormitory",
    title: "Общежитие",
    description: "Портал общежития uPortal",
    href: ExternalRoutes.DORMITORY,
    icon: Building2,
    tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    student: true,
    employee: true,
  },
  {
    id: "qr",
    title: "Аудитории",
    description: "QR-сервис аудиторий",
    href: ExternalRoutes.QR_AUDITORIUMS,
    icon: QrCode,
    tone: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
    student: true,
    employee: true,
  },
];

export function filterLauncherApps(
  isStudent: boolean,
  permissions: readonly string[] | undefined
): LauncherAppConfig[] {
  return LAUNCHER_APPS.filter((app) => {
    if (isStudent) {
      if (!app.student) return false;
    } else if (app.employee === false) {
      return false;
    }

    const hasSlugRule = app.permission !== undefined;
    const hasPrefixRule = Boolean(app.permissionPrefix);
    if (!hasSlugRule && !hasPrefixRule) return true;

    const mode = app.permissionMode ?? "any";
    const slugOk = hasSlugRule
      ? hasPermission(permissions, app.permission ?? [], mode)
      : false;
    const prefixOk = hasPrefixRule
      ? hasPermissionPrefix(permissions, app.permissionPrefix ?? "")
      : false;

    if (mode === "all") {
      return (!hasSlugRule || slugOk) && (!hasPrefixRule || prefixOk);
    }
    return slugOk || prefixOk;
  });
}
