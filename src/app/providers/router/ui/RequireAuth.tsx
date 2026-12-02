import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { hasPendingPasswordChange } from "shared/lib/auth/password-change-required";
import { getActiveContext, hasAuthSession } from "shared/lib/auth";

export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const isPublicPage =
    location.pathname === "/" || location.pathname === "/pipeline";
  const authed = hasAuthSession() && Boolean(getActiveContext());

  if (hasPendingPasswordChange() && !isPublicPage) {
    return <Navigate to="/" replace />;
  }

  if (!authed && !isPublicPage) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
