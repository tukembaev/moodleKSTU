import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authByGoogle } from "shared/lib/auth";
import { getPostLoginPath } from "shared/lib/navigation/hidden-ids";
import i18n from "shared/config/i18n/i18n";
import { getApiErrorMessage } from "./api-error";
import {
  buildGoogleOAuthUrlOrThrow,
  consumeExpectedGoogleNonce,
  getGoogleOAuthClientId,
} from "./google-oauth";

/**
 * После редиректа Google в URL есть `#id_token=...` — обмениваем на сессию.
 * Модульные флаги нужны из‑за React Strict Mode (двойной mount): hash очищается один раз,
 * второй проход всё ещё видит токен в памяти и не дублирует запрос.
 */
let googleOAuthTokenFromHash: string | null = null;
let googleOAuthExchangeStarted = false;

export const useGoogleToken = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const oauthError = hashParams.get("error");
    if (oauthError) {
      const desc = hashParams.get("error_description") ?? oauthError;
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname + window.location.search
      );
      toast.error(i18n.t("Вход через Google отменён"), { description: desc });
      return;
    }

    const expectedNonce = consumeExpectedGoogleNonce();
    const nonceFromHash = hashParams.get("nonce");
    if (expectedNonce && nonceFromHash && expectedNonce !== nonceFromHash) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname + window.location.search
      );
      toast.error(i18n.t("Не удалось подтвердить Google-сессию"), {
        description: i18n.t("Ошибка nonce. Повторите вход через Google."),
      });
      return;
    }

    const idTokenFromHash = hashParams.get("id_token");
    const accessTokenFromHash = hashParams.get("access_token");
    const fromHash = idTokenFromHash ?? accessTokenFromHash;
    if (fromHash) {
      googleOAuthTokenFromHash = fromHash;
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname + window.location.search
      );
    }

    const idToken = googleOAuthTokenFromHash;
    if (!idToken) return;

    if (googleOAuthExchangeStarted) return;
    googleOAuthExchangeStarted = true;

    void (async () => {
      try {
        setLoading(true);
        const result = await authByGoogle(idToken);
        googleOAuthTokenFromHash = null;

        if (result.requiresContextSelection) {
          window.dispatchEvent(
            new CustomEvent("auth:needs-context", {
              detail: result.availableContexts,
            })
          );
          return;
        }

        toast.success(i18n.t("Вход через Google выполнен"));
        window.location.href = getPostLoginPath();
      } catch (err) {
        googleOAuthExchangeStarted = false;
        googleOAuthTokenFromHash = null;
        const message = getApiErrorMessage(
          err,
          i18n.t("Проверьте настройки OAuth или войдите по ПИН.")
        );
        setError(message);
        toast.error(i18n.t("Не удалось войти через Google"), {
          description: message,
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const authenticate = () => {
    try {
      if (!getGoogleOAuthClientId()) {
        toast.error(i18n.t("Не настроен Google OAuth"), {
          description: i18n.t(
            "Задайте VITE_GOOGLE_CLIENT_ID в .env.local и перезапустите dev-сервер."
          ),
        });
        return;
      }
      setLoading(true);
      window.location.href = buildGoogleOAuthUrlOrThrow();
    } catch (e) {
      setLoading(false);
      toast.error(
        e instanceof Error
          ? e.message
          : i18n.t("Не удалось открыть вход через Google")
      );
    }
  };

  return { loading, error, authenticate };
};
