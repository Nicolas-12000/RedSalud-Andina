"use client";

import { BellRing, Clock3, RefreshCw, Search, Send } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorNotice, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { useApi } from "@/hooks/use-api";
import { formatDate, formatLabel } from "@/lib/format";
import { consultLabel, episodeLabel, shortId } from "@/lib/selections";
import type { Alert, Consult, EpisodeSummary, Slot } from "@/lib/types";

export default function InterconsultasPage() {
  const { user } = useAuth();
  const { request } = useApi();
  const manager = user?.groups.includes("network-manager") ?? false;
  const ruralDoctor = user?.groups.includes("rural-doctor") ?? false;
  const specialist = user?.groups.includes("specialist") ?? false;
  const [consults, setConsults] = useState<Consult[]>([]);
  const [episodes, setEpisodes] = useState<EpisodeSummary[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selected, setSelected] = useState<Consult | null>(null);
  const [lookupId, setLookupId] = useState("");
  const [episodeId, setEpisodeId] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [scheduleConsultId, setScheduleConsultId] = useState("");
  const [slotId, setSlotId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedEpisode = useMemo(() => episodes.find((item) => item.id === episodeId), [episodeId, episodes]);
  const scheduleConsult = useMemo(() => consults.find((item) => item.id === scheduleConsultId), [consults, scheduleConsultId]);
  const schedulableConsults = useMemo(() => consults.filter((item) => item.status === "REQUESTED"), [consults]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (manager) {
        const pending = await request<Consult[]>("/api/interconsultas/pending?olderThan=PT24H");
        setConsults(pending);
      } else {
        const [accessibleConsults, accessibleEpisodes, availableSpecialties, currentAlerts] = await Promise.all([
          request<Consult[]>("/api/interconsultas"),
          ruralDoctor ? request<EpisodeSummary[]>("/api/episodes") : Promise.resolve([]),
          ruralDoctor ? request<string[]>("/api/agenda/specialties") : Promise.resolve([]),
          ruralDoctor || specialist ? request<Alert[]>("/api/interconsultas/alerts") : Promise.resolve([]),
        ]);
        setConsults(accessibleConsults);
        setEpisodes(accessibleEpisodes);
        setSpecialties(availableSpecialties);
        setAlerts(currentAlerts);
        setLookupId((current) => accessibleConsults.some((item) => item.id === current) ? current : accessibleConsults[0]?.id ?? "");
        setEpisodeId((current) => accessibleEpisodes.some((item) => item.id === current) ? current : accessibleEpisodes[0]?.id ?? "");
        setSpecialty((current) => current || availableSpecialties[0] || "");
        setScheduleConsultId((current) => accessibleConsults.some((item) => item.id === current && item.status === "REQUESTED") ? current : accessibleConsults.find((item) => item.status === "REQUESTED")?.id ?? "");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible cargar las interconsultas.");
    } finally {
      setLoading(false);
    }
  }, [manager, request, ruralDoctor, specialist]);

  useEffect(() => {
    const task = window.setTimeout(() => void loadOverview(), 0);
    return () => window.clearTimeout(task);
  }, [loadOverview]);

  useEffect(() => {
    const task = window.setTimeout(async () => {
      if (!scheduleConsult?.specialty) {
        setSlots([]);
        setSlotId("");
        return;
      }
      try {
        const params = new URLSearchParams({ specialty: scheduleConsult.specialty, size: "50" });
        const available = await request<Slot[]>(`/api/agenda/slots?${params}`);
        setSlots(available);
        setSlotId((current) => available.some((item) => item.id === current) ? current : available[0]?.id ?? "");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "No fue posible cargar los horarios disponibles.");
      }
    }, 0);
    return () => window.clearTimeout(task);
  }, [request, scheduleConsult]);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setError("");
    try { setSelected(await request<Consult>(`/api/interconsultas/${lookupId}`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible consultar la interconsulta."); }
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!selectedEpisode) return setError("Selecciona un episodio disponible.");
    setError("");
    try {
      const created = await request<Consult>(`/api/interconsultas/${crypto.randomUUID()}`, { method: "PUT", body: { episodeId: selectedEpisode.id, patientId: selectedEpisode.patientId, specialty } });
      setSelected(created);
      await loadOverview();
      setLookupId(created.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible crear la interconsulta."); }
  }

  async function schedule(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const updated = await request<Consult>(`/api/interconsultas/${scheduleConsultId}/schedule`, { method: "POST", body: { bookingId: crypto.randomUUID(), slotId } });
      setSelected(updated);
      await loadOverview();
      setLookupId(updated.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible programar la interconsulta."); }
  }

  async function transition(action: "attend" | "close") {
    if (!selected) return;
    setError("");
    try {
      const updated = await request<Consult>(`/api/interconsultas/${selected.id}/${action}`, { method: "POST" });
      setSelected(updated);
      await loadOverview();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible actualizar la interconsulta."); }
  }

  return (
    <>
      <PageHeader eyebrow="Seguimiento" title="Interconsultas" description="Selecciona tus solicitudes y horarios sin ingresar identificadores internos." action={<button className="button button-secondary" onClick={() => void loadOverview()} disabled={loading}><RefreshCw size={17} /> Actualizar</button>} />
      {error && <ErrorNotice message={error} />}

      {!manager && <form className="search-bar panel" onSubmit={lookup}><label><span>Interconsulta</span><select value={lookupId} onChange={(event) => setLookupId(event.target.value)} required disabled={consults.length === 0}><option value="">Selecciona una interconsulta</option>{consults.map((consult) => <option key={consult.id} value={consult.id}>{consultLabel(consult)}</option>)}</select></label><button className="button button-primary" disabled={!lookupId}><Search size={18} /> Ver detalle</button></form>}

      {ruralDoctor && <section className="two-column">
        <form className="panel stacked-form" onSubmit={create}><h2>Nueva interconsulta</h2><label>Episodio<select value={episodeId} onChange={(event) => setEpisodeId(event.target.value)} required disabled={episodes.length === 0}><option value="">Selecciona un episodio</option>{episodes.map((episode) => <option key={episode.id} value={episode.id}>{episodeLabel(episode)}</option>)}</select></label>{selectedEpisode && <div className="selection-summary"><span>Paciente asociado</span><strong>Paciente {shortId(selectedEpisode.patientId)}</strong></div>}<label>Especialidad<select value={specialty} onChange={(event) => setSpecialty(event.target.value)} required disabled={specialties.length === 0}><option value="">Selecciona una especialidad</option>{specialties.map((item) => <option key={item} value={item}>{formatLabel(item)}</option>)}</select></label><button className="button button-primary" disabled={!selectedEpisode || !specialty}><Send size={17} /> Solicitar</button></form>
        <form className="panel stacked-form" onSubmit={schedule}><h2>Programar interconsulta</h2><label>Interconsulta pendiente<select value={scheduleConsultId} onChange={(event) => setScheduleConsultId(event.target.value)} required disabled={schedulableConsults.length === 0}><option value="">Selecciona una solicitud</option>{schedulableConsults.map((consult) => <option key={consult.id} value={consult.id}>{consultLabel(consult)}</option>)}</select></label><label>Horario disponible<select value={slotId} onChange={(event) => setSlotId(event.target.value)} required disabled={slots.length === 0}><option value="">Selecciona un horario</option>{slots.map((slot) => <option key={slot.id} value={slot.id}>{formatDate(slot.startAt)} · Especialista {shortId(slot.specialistId)}</option>)}</select></label><button className="button button-primary" disabled={!scheduleConsultId || !slotId}>Programar</button></form>
      </section>}

      {selected && <article className="panel consult-detail"><div className="card-title-row"><div><span className="eyebrow">Interconsulta</span><h2>{formatLabel(selected.specialty)}</h2></div><StatusBadge value={selected.status} /></div><dl><div><dt>Paciente</dt><dd>Paciente {shortId(selected.patientId)}</dd></div><div><dt>Actualización</dt><dd>{formatDate(selected.updatedAt)}</dd></div></dl>{specialist && <div className="button-row">{selected.status === "SCHEDULED" && <button className="button button-primary" onClick={() => void transition("attend")}>Marcar atendida</button>}{selected.status === "ATTENDED" && <button className="button button-primary" onClick={() => void transition("close")}>Cerrar interconsulta</button>}</div>}</article>}

      {manager && <section className="cards-list">{consults.length === 0 ? <EmptyState title="Todo está al día" detail="No hay interconsultas pendientes por seguimiento." /> : consults.map((consult) => <article className="consult-card" key={consult.id}><div className="consult-icon"><Clock3 /></div><div><div className="card-title-row"><h3>{formatLabel(consult.specialty)}</h3><StatusBadge value={consult.status} /></div><p>Paciente {shortId(consult.patientId)}</p><small>Último movimiento: {formatDate(consult.updatedAt)}</small></div></article>)}</section>}
      {(ruralDoctor || specialist) && <section className="cards-list">{alerts.length === 0 ? <EmptyState title="Sin alertas" detail="No tienes notificaciones pendientes." /> : alerts.map((alert) => <article className="consult-card" key={alert.id}><div className="consult-icon coral"><BellRing /></div><div><h3>{formatLabel(alert.kind)}</h3><p>{alert.message}</p><small>{formatDate(alert.createdAt)}</small></div></article>)}</section>}
    </>
  );
}
