"use client";

import { Activity, ArrowUpRight, BarChart3, CalendarDays, FileHeart, FileKey2, RefreshCcw, ScrollText, ShieldCheck, Stethoscope, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { apiRequest } from "@/lib/api";
import { formatRole } from "@/lib/format";
import type { HealthResponse } from "@/lib/types";
import { canAccessRoute, type PortalRoute } from "@/lib/access";

const quickLinks: Array<{ href: PortalRoute; title: string; detail: string; icon: typeof CalendarDays; tone: string }> = [
  { href: "/agenda", title: "Consultar agenda", detail: "Busca disponibilidad por especialidad", icon: CalendarDays, tone: "teal" },
  { href: "/interconsultas", title: "Interconsultas", detail: "Revisa solicitudes y alertas", icon: Stethoscope, tone: "blue" },
  { href: "/episodios", title: "Episodio clínico", detail: "Consulta información con trazabilidad", icon: FileHeart, tone: "coral" },
  { href: "/recetas", title: "Recetas", detail: "Gestiona prescripciones clínicas", icon: FileKey2, tone: "blue" },
  { href: "/sincronizacion", title: "Sincronización", detail: "Envía eventos capturados sin conexión", icon: RefreshCcw, tone: "teal" },
  { href: "/auditoria", title: "Auditoría", detail: "Consulta quién accedió a un recurso", icon: ScrollText, tone: "coral" },
  { href: "/analitica", title: "Analítica", detail: "Revisa indicadores de la red", icon: BarChart3, tone: "blue" },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    apiRequest<HealthResponse>("/actuator/health").then(setHealth).catch(() => setHealth(null));
  }, []);

  return (
    <>
      <PageHeader eyebrow="Panel clínico" title={`Hola, ${user?.email.split("@")[0] ?? "equipo"}`} description="Esta es la situación general de la red de atención." />

      <section className="hero-card">
        <div><span className="hero-kicker"><ShieldCheck size={16} /> Sesión protegida</span><h2>La red está lista para atender.</h2><p>Los servicios de atención están conectados y disponibles para tu jornada.</p></div>
        <div className="health-orb"><Activity /><strong>{health?.status === "UP" ? "Activa" : "…"}</strong><span>Disponibilidad</span></div>
      </section>

      <section className="section-block">
        <div className="section-title"><div><span className="eyebrow">Accesos rápidos</span><h2>¿Qué necesitas hacer?</h2></div></div>
        <div className="quick-grid">
          {quickLinks.filter((item) => user && canAccessRoute(user.groups, item.href)).map(({ href, title, detail, icon: Icon, tone }) => (
            <Link href={href} className="quick-card" key={href}>
              <span className={`quick-icon ${tone}`}><Icon /></span><div><h3>{title}</h3><p>{detail}</p></div><ArrowUpRight className="quick-arrow" />
            </Link>
          ))}
        </div>
      </section>

      <section className="info-strip">
        <div><Users /><span><strong>Perfil activo</strong>{user?.groups.map(formatRole).join(", ") || "Sin perfil asignado"}</span></div>
        <div><ShieldCheck /><span><strong>Protección de datos</strong>Información clínica resguardada</span></div>
        <div><Activity /><span><strong>Acceso seguro</strong>Identidad verificada</span></div>
      </section>
    </>
  );
}
