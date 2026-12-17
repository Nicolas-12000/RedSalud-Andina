"use client";

import { Search, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";

import { EmptyState, ErrorNotice, PageHeader } from "@/components/ui";
import { useApi } from "@/hooks/use-api";
import { formatDate } from "@/lib/format";
import type { ReadReport } from "@/lib/types";

export default function AuditPage() {
  const { request } = useApi();
  const [resourceType, setResourceType] = useState("EPISODE");
  const [resourceId, setResourceId] = useState("");
  const [report, setReport] = useState<ReadReport | null>(null);
  const [error, setError] = useState("");

  async function search(event: FormEvent) {
    event.preventDefault();
    setError("");
    try { setReport(await request<ReadReport>(`/api/audit/resources/${encodeURIComponent(resourceType)}/${encodeURIComponent(resourceId)}/reads`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible generar el reporte."); }
  }

  return (
    <>
      <PageHeader eyebrow="Cumplimiento" title="Auditoría de lecturas" description="Consulta quién accedió a un recurso clínico y el motivo declarado." />
      <form className="search-bar panel" onSubmit={search}><label><span>Tipo de recurso</span><select value={resourceType} onChange={(event) => setResourceType(event.target.value)}><option>EPISODE</option><option>ATTACHMENT</option><option>PRESCRIPTION</option><option>LEGACY_HISTORY</option></select></label><label><span>Identificador</span><input value={resourceId} onChange={(event) => setResourceId(event.target.value)} required /></label><button className="button button-primary"><Search size={17} /> Generar reporte</button></form>
      {error && <ErrorNotice message={error} />}
      {report && <section className="panel table-panel"><div className="card-title-row"><div><span className="eyebrow">Versión {report.reportVersion}</span><h2>Lecturas registradas</h2></div><span className="hash-pill"><ShieldCheck size={15} /> {report.contentHash.slice(0, 12)}…</span></div>{report.reads.length === 0 ? <EmptyState title="Sin lecturas registradas" /> : <div className="table-wrap"><table><thead><tr><th>Actor</th><th>Fecha</th><th>Motivo</th></tr></thead><tbody>{report.reads.map((entry, index) => <tr key={`${entry.actor}-${entry.occurredAt}-${index}`}><td className="mono">{entry.actor}</td><td>{formatDate(entry.occurredAt)}</td><td>{entry.reason}</td></tr>)}</tbody></table></div>}</section>}
    </>
  );
}
