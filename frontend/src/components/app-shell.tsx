"use client";

import {
  Activity,
  BarChart3,
  CalendarDays,
  FileHeart,
  FileKey2,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  RefreshCcw,
  ScrollText,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/contexts/auth-context";
import { formatRole } from "@/lib/format";
import { canAccessRoute, type PortalRoute } from "@/lib/access";

const navigation: Array<{ href: PortalRoute; label: string; icon: typeof LayoutDashboard }> = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/interconsultas", label: "Interconsultas", icon: Stethoscope },
  { href: "/episodios", label: "Episodios", icon: FileHeart },
  { href: "/recetas", label: "Recetas", icon: FileKey2 },
  { href: "/sincronizacion", label: "Sincronización", icon: RefreshCcw },
  { href: "/auditoria", label: "Auditoría", icon: ScrollText },
  { href: "/analitica", label: "Analítica", icon: BarChart3 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  async function logout() {
    await signOut();
    router.replace("/login");
  }

  return (
    <div className="app-frame">
      <button className="mobile-menu" onClick={() => setOpen(true)} aria-label="Abrir menú">
        <Menu size={22} />
      </button>
      {open && <button className="sidebar-backdrop" onClick={() => setOpen(false)} aria-label="Cerrar menú" />}

      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><HeartPulse size={23} /></span>
          <span><strong>RedSalud</strong><small>Andina</small></span>
          <button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Cerrar menú"><X /></button>
        </div>

        <div className="network-pill"><Activity size={15} /> Red rural conectada</div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          {navigation.filter((item) => user && canAccessRoute(user.groups, item.href)).map(({ href, label, icon: Icon }) => (
            <Link
              href={href}
              key={href}
              className={pathname === href ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} /> {label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">{user?.email.slice(0, 1).toUpperCase()}</div>
          <div className="user-copy">
            <strong>{user?.email.split("@")[0]}</strong>
            <span>{formatRole(user?.groups[0] ?? "")}</span>
          </div>
          <button onClick={() => void logout()} title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={18} /></button>
        </div>
      </aside>

      <main className="page-content">{children}</main>
    </div>
  );
}
