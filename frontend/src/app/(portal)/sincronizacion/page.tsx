"use client";

import { CloudUpload } from "lucide-react";
import { FormEvent, useState } from "react";

import { ErrorNotice, PageHeader, StatusBadge } from "@/components/ui";
import { useApi } from "@/hooks/use-api";
import type { SyncEvent, SyncEventType, SyncResult } from "@/lib/types";

const eventTypes: SyncEventType[] = ["EPISODE_OPENED", "FIELD_UPDATED", "EPISODE_STATUS_CHANGED", "BOOKING_REQUEST", "PRESCRIPTION_SIGN"];

export default function SyncPage() {
  const { request } = useApi();
  const [aggregateId, setAggregateId] = useState("");
  const [patientId, setPatientId] = useState("");
  const [sequence, setSequence] = useState(0);
  const [type, setType] = useState<SyncEventType>("EPISODE_OPENED");
  const [field, setField] = useState("");
  const [value, setValue] = useState("");
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState("");

  async function synchronize(event: FormEvent) {
    event.preventDefault();
    setError("");
    const item: SyncEvent = {
      eventId: crypto.randomUUID(), aggregateId, sequence, type, occurredAt: new Date().toISOString(),
      patientId: patientId || undefined, field: field || undefined, value: value || undefined,
    };
    try { setResult((await request<SyncResult[]>("/api/sync/events", { method: "POST", body: [item] }))[0]); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible sincronizar el evento."); }
  }

  return (
    <>
      <PageHeader eyebrow="Modo sin conexión" title="Sincronización de eventos" description="Reenvía de forma idempotente eventos capturados en un centro con conectividad limitada." />
      {error && <ErrorNotice message={error} />}
      <form className="panel stacked-form wide-form" onSubmit={synchronize}><div className="form-grid"><label>Episodio o agregado<input value={aggregateId} onChange={(event) => setAggregateId(event.target.value)} required /></label><label>Paciente<input value={patientId} onChange={(event) => setPatientId(event.target.value)} /></label><label>Secuencia<input type="number" min="0" value={sequence} onChange={(event) => setSequence(Number(event.target.value))} required /></label><label>Tipo<select value={type} onChange={(event) => setType(event.target.value as SyncEventType)}>{eventTypes.map((eventType) => <option key={eventType}>{eventType}</option>)}</select></label><label>Campo<input value={field} onChange={(event) => setField(event.target.value)} placeholder="Opcional" /></label><label>Valor<input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Opcional o estado destino" /></label></div><button className="button button-primary"><CloudUpload size={18} /> Sincronizar evento</button></form>
      {result && <article className="panel result-card"><div className="card-title-row"><h2>Resultado</h2><StatusBadge value={result.status} /></div><p>{result.message}</p>{result.conflict && <p className="warning-copy">El servidor conservó el valor autoritativo y registró el conflicto.</p>}</article>}
    </>
  );
}
