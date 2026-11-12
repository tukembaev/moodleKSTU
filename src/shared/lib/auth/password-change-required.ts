const STORAGE_KEY = "lms_password_change_required";

export type PendingPasswordChangeContext = {
  type: "employee" | "student";
  full_name?: string;
  avatar_url?: string;
  position?: string;
};

export type PendingPasswordChange = {
  username: string;
  password: string;
  email: string;
  pendingContexts: PendingPasswordChangeContext[] | null;
};

function isContext(value: unknown): value is PendingPasswordChangeContext {
  if (!value || typeof value !== "object") return false;
  const type = (value as { type?: unknown }).type;
  return type === "employee" || type === "student";
}

function parsePending(raw: string | null): PendingPasswordChange | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<PendingPasswordChange>;
    if (typeof data.username !== "string" || !data.username.trim()) return null;
    if (typeof data.password !== "string" || !data.password) return null;
    const pendingContexts = Array.isArray(data.pendingContexts)
      ? data.pendingContexts.filter(isContext)
      : null;
    return {
      username: data.username,
      password: data.password,
      email: typeof data.email === "string" ? data.email : "",
      pendingContexts: pendingContexts?.length ? pendingContexts : null,
    };
  } catch {
    return null;
  }
}

export function readPendingPasswordChange(): PendingPasswordChange | null {
  try {
    return parsePending(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function hasPendingPasswordChange(): boolean {
  return readPendingPasswordChange() !== null;
}

export function writePendingPasswordChange(value: PendingPasswordChange): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* storage недоступен */
  }
}

export function clearPendingPasswordChange(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}
