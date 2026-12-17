"use client";

import { BarChart3, RefreshCw, Timer, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { EmptyState, ErrorNotice, PageHeader } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { useApi } from "@/hooks/use-api";
import { formatDuration, formatPercent } from "@/lib/format";
import type { CenterIndicators } from "@/lib/types";

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { request } = useApi();
  const allowed = user?.groups.includes("network-manager") ?? false;
  const [centers, setCenters] = useState<CenterIndicators[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!allowed) return;
    setError("");
    try { setCenters(await request<CenterIndicators[]>("/api/analytics/centers")); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible cargar los indicadores."); }
  }, [allowed, request]);

  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);

  return (
    <>
      <PageHeader eyebrow="Indicadores" title="Analítica de la red" description="Datos agregados por centro, sin información identificable de pacientes." action={allowed ? <button className="button button-secondary" onClick={load}><RefreshCw size={17} /> Actualizar</button> : undefined} />
      {!allowed && <ErrorNotice message="No tienes permisos para consultar los indicadores de la red." />}
      {error && <ErrorNotice message={error} />}
      {allowed && centers.length === 0 ? <EmptyState title="Sin indicadores todavía" detail="Los datos aparecerán cuando se registren eventos clínicos." /> : <section className="analytics-grid">{centers.map((center) => <article className="panel analytics-card" key={center.centerId}><div className="card-title-row"><div><span className="eyebrow">Centro</span><h2>{center.centerId}</h2></div><span className="quick-icon teal"><BarChart3 /></span></div><div className="metrics"><div><Users /><span><strong>{center.uniquePatients}</strong>Pacientes únicos</span></div><div><BarChart3 /><span><strong>{center.teleconsults}</strong>Teleconsultas</span></div><div><span><strong>{formatPercent(center.closeRate)}</strong>Tasa de cierre</span></div><div><Timer /><span><strong>{formatDuration(center.averageWaitSeconds)}</strong>Espera media</span></div></div></article>)}</section>}
    </>
  );
}
