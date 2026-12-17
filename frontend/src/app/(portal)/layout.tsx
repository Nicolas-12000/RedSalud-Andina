import { AppShell } from "@/components/app-shell";
import { AuthGuard } from "@/components/auth-guard";
import { RouteAccessGuard } from "@/components/route-access-guard";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard><RouteAccessGuard><AppShell>{children}</AppShell></RouteAccessGuard></AuthGuard>;
}
