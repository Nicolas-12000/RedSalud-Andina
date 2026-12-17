"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/contexts/auth-context";
import { canAccessRoute, routeRoles, type PortalRoute } from "@/lib/access";

export function RouteAccessGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() as PortalRoute;
  const router = useRouter();
  const { user } = useAuth();
  const isKnownRoute = pathname in routeRoles;
  const allowed = Boolean(user && (!isKnownRoute || canAccessRoute(user.groups, pathname)));

  useEffect(() => {
    if (user && !allowed) router.replace("/dashboard");
  }, [allowed, router, user]);

  if (!allowed) return <main className="centered-page"><p className="muted">Redirigiendo a una sección disponible…</p></main>;
  return children;
}
