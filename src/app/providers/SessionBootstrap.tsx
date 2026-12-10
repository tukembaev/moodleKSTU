import { useEffect, useState, type ReactNode } from "react";
import { hasPendingPasswordChange } from "shared/lib/auth/password-change-required";
import { getCurrentUserAndSyncPasswordFlag } from "entities/User/model/userAPI";
import {
  getActiveContext,
  hasAuthSession,
  restoreSessionFromCookie,
} from "shared/lib/auth";
import {
  captureHiddenIdsFromLocation,
  getPostLoginPath,
} from "shared/lib/navigation/hidden-ids";
import { Loader2 } from "lucide-react";

function hasGoogleOAuthHash() {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash;
  return hash.includes("id_token") || hash.includes("access_token");
}

function stashInviteFromCurrentUrl() {
  if (typeof window === "undefined") return;
  captureHiddenIdsFromLocation(window.location.pathname, window.location.search);
}

/**
 * If another UNET app already authenticated the user (shared cookie),
 * hydrate local `user` before rendering the rest of the app.
 */
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(() => {
    if (typeof window !== "undefined" && hasPendingPasswordChange()) {
      return false;
    }
    if (typeof window !== "undefined" && window.location.pathname === "/") {
      return false;
    }
    return hasAuthSession() && Boolean(getActiveContext());
  });

  useEffect(() => {
    let cancelled = false;
    stashInviteFromCurrentUrl();

    const run = async () => {
      if (hasGoogleOAuthHash()) {
        if (!cancelled) setReady(true);
        return;
      }

      if (
        hasPendingPasswordChange() &&
        window.location.pathname !== "/" &&
        window.location.pathname !== "/pipeline"
      ) {
        window.location.replace("/");
        return;
      }

      const onLoginPage = window.location.pathname === "/";

      if (onLoginPage || !(hasAuthSession() && getActiveContext())) {
        try {
          const restored = await restoreSessionFromCookie();
          if (
            restored?.requiresContextSelection &&
            window.location.pathname !== "/"
          ) {
            window.location.replace("/");
            return;
          }
        } catch {
          // anonymous visitor
        }
      }

      // Источник правды для смены пароля — GET /me (после F5 / cookie-SSO).
      if (hasAuthSession() && getActiveContext()) {
        try {
          await getCurrentUserAndSyncPasswordFlag();
        } catch {
          // /me недоступен — остаётся кеш; 401 обработает интерцептор
        }
      }

      if (hasPendingPasswordChange() && window.location.pathname !== "/") {
        window.location.replace("/");
        return;
      }

      if (
        window.location.pathname === "/" &&
        hasAuthSession() &&
        getActiveContext() &&
        !hasPendingPasswordChange()
      ) {
        window.location.replace(getPostLoginPath());
        return;
      }

      if (!cancelled) setReady(true);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="h-dvh w-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
