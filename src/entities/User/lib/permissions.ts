export const DEPARTMENT_PERMISSION = "it:department";
export const ANTIPLAGIAT_PERMISSION = "permission:antiplag";

export function hasPermission(
  permissions: string[] | undefined | null,
  permission: string
): boolean {
  return Boolean(permissions?.includes(permission));
}

export function hasDepartmentAccess(
  permissions: string[] | undefined | null
): boolean {
  return hasPermission(permissions, DEPARTMENT_PERMISSION);
}

export function hasAntiplagiatAccess(
  permissions?: string[] | null,
  customPermission?: string[] | null
): boolean {
  const check = (list?: string[] | null) =>
    Boolean(
      list?.some((p) => {
        const lower = String(p).toLowerCase().trim();
        return (
          lower === "permission:antiplag" ||
          lower === "antiplag" ||
          lower === "antiplagiat" ||
          lower === "permission:antiplagiat"
        );
      })
    );
  return check(permissions) || check(customPermission);
}
