import { Navigate, Outlet, useLocation } from "react-router";
import { useEffect } from "react";
import { useAuthStore, isSessionExpired } from "@/stores/auth-store";

/** Redirects to /login if user is not authenticated */
export function ProtectedRoute() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const loginAt = useAuthStore((s) => s.loginAt);
  const lastActivityAt = useAuthStore((s) => s.lastActivityAt);
  const logout = useAuthStore((s) => s.logout);
  const touchActivity = useAuthStore((s) => s.touchActivity);
  const routerLocation = useLocation();

  useEffect(() => {
    const onActivity = () => touchActivity();
    const events: Array<keyof WindowEventMap> = [
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "mousemove",
    ];

    events.forEach((evt) => window.addEventListener(evt, onActivity, { passive: true }));
    const interval = window.setInterval(() => {
      if (isSessionExpired(useAuthStore.getState().loginAt, useAuthStore.getState().lastActivityAt)) {
        sessionStorage.setItem("inventra-session-expired", "1");
        logout();
      }
    }, 60_000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onActivity));
      window.clearInterval(interval);
    };
  }, [logout, touchActivity]);

  if (!accessToken) {
    return <Navigate to="/login" state={{ from: routerLocation }} replace />;
  }

  if (isSessionExpired(loginAt, lastActivityAt)) {
    sessionStorage.setItem("inventra-session-expired", "1");
    logout();
    return <Navigate to="/login" state={{ sessionExpired: true }} replace />;
  }

  return <Outlet />;
}

/** Redirects to /dashboard if user IS authenticated (for login/register) */
export function GuestRoute() {
  const accessToken = useAuthStore((s) => s.accessToken);

  if (accessToken) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

/** Redirects to /onboarding if user has no company selected */
export function CompanyRoute() {
  const companyId = useAuthStore((s) => s.companyId);

  if (!companyId) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}
