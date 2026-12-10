/**
 * Принудительная смена пароля.
 *
 * Источник правды — бэкенд: поле `must_change_password` в ответах
 * `POST users/auth`, `POST users/auth/google` и `GET users/me`.
 * Фронт НЕ вычисляет флаг сам (например, сравнением логина и пароля).
 *
 * Значение кешируется в localStorage только для быстрого первого рендера,
 * но после логина / старта сессии всегда перезаписывается из `GET /me`.
 */

const STORAGE_KEY = "lms_must_change_password";

export function readMustChangePassword(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeMustChangePassword(value: boolean | undefined | null): void {
  try {
    if (value) {
      localStorage.setItem(STORAGE_KEY, "1");
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* storage недоступен */
  }
}

export function clearMustChangePassword(): void {
  writeMustChangePassword(false);
}

/** Алиас для гардов роутинга. */
export function hasPendingPasswordChange(): boolean {
  return readMustChangePassword();
}
