"use client";

import { FileSignature, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorNotice, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { useApi } from "@/hooks/use-api";
import { formatDate } from "@/lib/format";
import { episodeLabel, prescriptionLabel, shortId } from "@/lib/selections";
import type { EpisodeSummary, Prescription, PrescriptionSummary } from "@/lib/types";

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const { request } = useApi();
  const specialist = user?.groups.includes("specialist") ?? false;
  const [prescriptions, setPrescriptions] = useState<PrescriptionSummary[]>([]);
  const [episodes, setEpisodes] = useState<EpisodeSummary[]>([]);
  const [prescriptionId, setPrescriptionId] = useState("");
  const [episodeId, setEpisodeId] = useState("");
  const [content, setContent] = useState("");
  const [reason, setReason] = useState("");
  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [error, setError] = useState("");
  const selectedEpisode = useMemo(() => episodes.find((item) => item.id === episodeId), [episodeId, episodes]);

  const loadOptions = useCallback(async () => {
    setError("");
    try {
      const [accessiblePrescriptions, accessibleEpisodes] = await Promise.all([
        request<PrescriptionSummary[]>("/api/prescriptions"),
        request<EpisodeSummary[]>("/api/episodes"),
      ]);
      setPrescriptions(accessiblePrescriptions);
      setEpisodes(accessibleEpisodes);
      setPrescriptionId((current) => accessiblePrescriptions.some((item) => item.id === current) ? current : accessiblePrescriptions[0]?.id ?? "");
      setEpisodeId((current) => accessibleEpisodes.some((item) => item.id === current) ? current : accessibleEpisodes[0]?.id ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible cargar las recetas disponibles.");
    }
  }, [request]);

  useEffect(() => {
    const task = window.setTimeout(() => void loadOptions(), 0);
    return () => window.clearTimeout(task);
  }, [loadOptions]);

  async function read(event: FormEvent) {
    event.preventDefault();
    setError("");
    try { setPrescription(await request<Prescription>(`/api/prescriptions/${prescriptionId}`, { accessReason: reason })); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible consultar la receta."); }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!selectedEpisode) return setError("Selecciona un episodio disponible.");
    setError("");
    try {
      const saved = await request<Prescription>(`/api/prescriptions/${crypto.randomUUID()}`, { method: "PUT", body: { episodeId: selectedEpisode.id, patientId: selectedEpisode.patientId, content } });
      setPrescription(saved);
      await loadOptions();
      setPrescriptionId(saved.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible guardar la receta."); }
  }

  async function sign() {
    if (!prescription) return;
    setError("");
    try {
      const signed = await request<Prescription>(`/api/prescriptions/${prescription.id}/sign`, { method: "POST" });
      setPrescription(signed);
      await loadOptions();
      setPrescriptionId(signed.id);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible firmar la receta."); }
  }

  return (
    <>
      <PageHeader eyebrow="Farmacia" title="Recetas clínicas" description="Consulta tus recetas desde una lista y prepara nuevas prescripciones según tu perfil." action={<button className="button button-secondary" onClick={() => void loadOptions()}><RefreshCw size={17} /> Actualizar listas</button>} />
      {error && <ErrorNotice message={error} />}
      <div className="two-column">
        <form className="panel stacked-form" onSubmit={read}><h2>Consultar receta</h2>{prescriptions.length === 0 ? <EmptyState title="No hay recetas disponibles" detail="Las recetas asociadas a este perfil aparecerán aquí." /> : <><label>Receta<select value={prescriptionId} onChange={(event) => setPrescriptionId(event.target.value)} required><option value="">Selecciona una receta</option>{prescriptions.map((item) => <option key={item.id} value={item.id}>{prescriptionLabel(item)}</option>)}</select></label><label>Motivo de acceso<input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Seguimiento del tratamiento" required /></label><button className="button button-secondary" disabled={!prescriptionId}><Search size={17} /> Consultar</button></>}</form>
        {specialist && <form className="panel stacked-form" onSubmit={save}><h2>Preparar borrador</h2><label>Episodio<select value={episodeId} onChange={(event) => setEpisodeId(event.target.value)} required disabled={episodes.length === 0}><option value="">Selecciona un episodio</option>{episodes.map((item) => <option key={item.id} value={item.id}>{episodeLabel(item)}</option>)}</select></label>{selectedEpisode && <div className="selection-summary"><span>Paciente asociado</span><strong>Paciente {shortId(selectedEpisode.patientId)}</strong></div>}<label>Indicación<textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={4000} required /></label><button className="button button-primary" disabled={!selectedEpisode}><FileSignature size={17} /> Guardar borrador</button></form>}
      </div>
      {prescription && <article className="panel prescription-card"><div className="card-title-row"><div><span className="eyebrow">Prescripción</span><h2>Receta clínica</h2></div><StatusBadge value={prescription.status} /></div><p className="prescription-content">{prescription.content}</p><dl><div><dt>Paciente</dt><dd>Paciente {shortId(prescription.patientId)}</dd></div><div><dt>Firma</dt><dd>{prescription.signedAt ? formatDate(prescription.signedAt) : "Pendiente"}</dd></div></dl>{specialist && prescription.status !== "SIGNED" && <button className="button button-primary" onClick={() => void sign()}><ShieldCheck size={17} /> Firmar y enviar a farmacia</button>}</article>}
    </>
  );
}
