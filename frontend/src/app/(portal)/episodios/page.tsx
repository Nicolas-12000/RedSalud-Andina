"use client";

import { Download, FileSearch, Paperclip, RefreshCw, Upload } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorNotice, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { useApi } from "@/hooks/use-api";
import { formatDate, formatLabel } from "@/lib/format";
import { episodeLabel, patientOptions, shortId } from "@/lib/selections";
import type { Episode, EpisodeSummary, PatientHistory } from "@/lib/types";

export default function EpisodesPage() {
  const { user } = useAuth();
  const { request, requestBlob } = useApi();
  const isPatient = user?.groups.includes("patient") ?? false;
  const [episodes, setEpisodes] = useState<EpisodeSummary[]>([]);
  const [episodeId, setEpisodeId] = useState("");
  const [patientId, setPatientId] = useState(isPatient ? user?.subject ?? "" : "");
  const [reason, setReason] = useState("");
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [history, setHistory] = useState<PatientHistory | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const canUpload = user?.groups.some((role) => role === "rural-doctor" || role === "specialist") ?? false;
  const patients = useMemo(() => patientOptions(episodes), [episodes]);

  const loadOptions = useCallback(async () => {
    setError("");
    try {
      const accessible = await request<EpisodeSummary[]>("/api/episodes");
      setEpisodes(accessible);
      setEpisodeId((current) => accessible.some((item) => item.id === current) ? current : accessible[0]?.id ?? "");
      setPatientId((current) => current || accessible[0]?.patientId || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible cargar tus episodios.");
    }
  }, [request]);

  useEffect(() => {
    const task = window.setTimeout(() => void loadOptions(), 0);
    return () => window.clearTimeout(task);
  }, [loadOptions]);

  async function searchEpisode(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setEpisode(null);
    try { setEpisode(await request<Episode>(`/api/episodes/${episodeId}`, { accessReason: reason })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible consultar el episodio."); }
    finally { setLoading(false); }
  }

  async function searchHistory(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setHistory(null);
    try { setHistory(await request<PatientHistory>(`/api/patients/${patientId}/legacy-history`, { accessReason: reason })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible consultar el historial previo."); }
    finally { setLoading(false); }
  }

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!episode || !file) return;
    setError("");
    const data = new FormData();
    data.set("file", file);
    try {
      await request(`/api/episodes/${episode.id}/attachments/${crypto.randomUUID()}`, { method: "PUT", body: data, timeoutMs: 60_000 });
      setFile(null);
      setEpisode(await request<Episode>(`/api/episodes/${episode.id}`, { accessReason: reason }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible adjuntar el archivo."); }
  }

  async function download(attachmentId: string, fileName: string) {
    setError("");
    try {
      const content = await requestBlob(`/api/attachments/${attachmentId}`, { accessReason: reason, timeoutMs: 60_000 });
      const url = URL.createObjectURL(content);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible descargar el adjunto."); }
  }

  return (
    <>
      <PageHeader eyebrow="Historia clínica" title="Episodios e historial" description="Selecciona un episodio de tu lista; cada lectura queda registrada con su motivo." action={<button className="button button-secondary" onClick={() => void loadOptions()}><RefreshCw size={17} /> Actualizar listas</button>} />
      <div className="two-column">
        <form className="panel stacked-form" onSubmit={searchEpisode}><h2>Episodio de la plataforma</h2><label>Episodio<select value={episodeId} onChange={(event) => setEpisodeId(event.target.value)} required disabled={episodes.length === 0}><option value="">Selecciona un episodio</option>{episodes.map((item) => <option key={item.id} value={item.id}>{episodeLabel(item)}</option>)}</select></label><label>Motivo de acceso<input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Seguimiento clínico" required /></label><button className="button button-primary" disabled={loading || !episodeId}><FileSearch size={18} /> Consultar episodio</button></form>
        <form className="panel stacked-form" onSubmit={searchHistory}><h2>Historial anterior</h2>{isPatient ? <div className="selection-summary"><span>Paciente</span><strong>Mi historial</strong></div> : <label>Paciente<select value={patientId} onChange={(event) => setPatientId(event.target.value)} required disabled={patients.length === 0}><option value="">Selecciona un paciente</option>{patients.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}<label>Motivo de acceso<input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Continuidad asistencial" required /></label><button className="button button-secondary" disabled={loading || !patientId}><FileSearch size={18} /> Consultar historial</button></form>
      </div>
      {error && <ErrorNotice message={error} />}

      {episode && <section className="episode-grid"><article className="panel episode-summary"><div className="card-title-row"><h2>Episodio clínico</h2><StatusBadge value={episode.status} /></div><dl><div><dt>Paciente</dt><dd>Paciente {shortId(episode.patientId)}</dd></div><div><dt>Centro</dt><dd>{episode.centerId}</dd></div><div><dt>Apertura</dt><dd>{formatDate(episode.openedAt)}</dd></div></dl></article><article className="panel"><h2>Datos clínicos</h2><div className="field-list">{Object.entries(episode.fields).map(([name, field]) => <div key={name}><span>{formatLabel(name)}</span><strong>{field.value}</strong><small>{formatDate(field.updatedAt)}</small></div>)}</div></article><article className="panel"><h2><Paperclip size={18} /> Adjuntos</h2>{episode.attachments.length === 0 ? <p className="muted">Sin archivos adjuntos.</p> : episode.attachments.map((attachment) => <div className="file-row" key={attachment.id}><Paperclip /><span><strong>{attachment.fileName}</strong><small>{attachment.contentType} · {Math.ceil(attachment.sizeBytes / 1024)} KB</small></span><button className="icon-button" aria-label={`Descargar ${attachment.fileName}`} onClick={() => void download(attachment.id, attachment.fileName)}><Download size={17} /></button></div>)}{canUpload && <form className="upload-form" onSubmit={upload}><label>Nuevo archivo<input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></label><button className="button button-secondary"><Upload size={17} /> Adjuntar</button></form>}</article></section>}

      {history && <section className="panel history-panel"><div className="card-title-row"><div><span className="eyebrow">Fuente: {formatLabel(history.source)}</span><h2>Historial clínico anterior</h2></div><small>Vigente hasta {formatDate(history.expiresAt)}</small></div>{history.episodes.length === 0 ? <EmptyState title="Sin episodios anteriores" /> : <div className="cards-list">{history.episodes.map((item) => <article className="consult-card" key={item.legacyEpisodeId}><div><h3>{item.date}</h3><p>{item.summary}</p></div></article>)}</div>}</section>}
    </>
  );
}
