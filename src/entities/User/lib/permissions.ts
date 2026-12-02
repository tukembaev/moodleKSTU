export const DEPARTMENT_PERMISSION = "it:department";
export const TECH_SUPPORT_PERMISSION = "permission:lmstechsupport";
export const ANTIPLAGIAT_PERMISSION = "permission:antiplag";
export const ANTIPLAG_PERMISSION = ANTIPLAGIAT_PERMISSION;
export const LMS_BUGS_REPORT_PERMISSION = "permission:lmsbugsreport";

export const ADM_PERMISSIONS_ADMIN = "adm:permissions" as const;
export const ADM_HR_SERVICE_PERMISSION = "adm:hr:service" as const;
export const ADM_SUPPORT_SERVICE_PERMISSION = "adm:support:service" as const;
export const ADM_COS_SERVICE_PERMISSION = "adm:cos:service" as const;

export const ABITURIENT_PERMISSION_PREFIX = "abiturient:" as const;

export type PermissionMode = "all" | "any";

export function hasPermission(
  permissions: readonly string[] | undefined | null,
  permission: string | readonly string[],
  mode: PermissionMode = "any"
): boolean {
  const required = typeof permission === "string" ? [permission] : permission;
  if (required.length === 0) return false;
  const owned = permissions ?? [];
  return mode === "all"
    ? required.every((item) => owned.includes(item))
    : required.some((item) => owned.includes(item));
}

export function hasPermissionPrefix(
  permissions: readonly string[] | undefined | null,
  prefix: string
): boolean {
  const normalized = prefix.toLowerCase();
  return Boolean(
    permissions?.some((item) =>
      String(item).toLowerCase().trim().startsWith(normalized)
    )
  );
}

export function hasDepartmentAccess(
  permissions: string[] | undefined | null
): boolean {
  return hasPermission(permissions, DEPARTMENT_PERMISSION);
}

export function hasAntiplagiatAccess(
  permissions?: string[] | null
): boolean {
  return Boolean(
    permissions?.some((p) => {
      const lower = String(p).toLowerCase().trim();
      return (
        lower === "permission:antiplag" ||
        lower === "antiplag" ||
        lower === "antiplagiat" ||
        lower === "permission:antiplagiat"
      );
    })
  );
}
