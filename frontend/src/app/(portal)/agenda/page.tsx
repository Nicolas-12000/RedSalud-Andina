"use client";

import { CalendarPlus, RefreshCw, UserRoundCheck } from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorNotice, PageHeader } from "@/components/ui";
import { useAuth } from "@/contexts/auth-context";
import { useApi } from "@/hooks/use-api";
import { formatDate, formatLabel } from "@/lib/format";
import { patientOptions, shortId, slotsForSpecialist } from "@/lib/selections";
import type { Booking, EpisodeSummary, Slot, SpecialistOption } from "@/lib/types";

export default function AgendaPage() {
  const { user } = useAuth();
  const { request } = useApi();
  const isPatient = user?.groups.includes("patient") ?? false;
  const isRuralDoctor = user?.groups.includes("rural-doctor") ?? false;
  const canCreate = user?.groups.includes("specialist") ?? false;
  const canBook = isPatient || isRuralDoctor;
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [specialty, setSpecialty] = useState(user?.specialty ?? "");
  const [specialists, setSpecialists] = useState<SpecialistOption[]>([]);
  const [specialistId, setSpecialistId] = useState("");
  const [episodes, setEpisodes] = useState<EpisodeSummary[]>([]);
  const [patientId, setPatientId] = useState(isPatient ? user?.subject ?? "" : "");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");

  const patients = useMemo(() => patientOptions(episodes), [episodes]);
  const visibleSlots = useMemo(() => slotsForSpecialist(slots, specialistId), [slots, specialistId]);

  const loadInitialOptions = useCallback(async () => {
    setError("");
    try {
      const [availableSpecialties, accessibleEpisodes] = await Promise.all([
        request<string[]>("/api/agenda/specialties"),
        isRuralDoctor ? request<EpisodeSummary[]>("/api/episodes") : Promise.resolve([]),
      ]);
      setSpecialties(availableSpecialties);
      setEpisodes(accessibleEpisodes);
      setSpecialty((current) => current || availableSpecialties[0] || "");
      setPatientId((current) => current || accessibleEpisodes[0]?.patientId || "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible cargar las opciones de agenda.");
    }
  }, [isRuralDoctor, request]);

  const search = useCallback(async () => {
    if (!specialty) {
      setSlots([]);
      setSpecialists([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ specialty, size: "50" });
      const [availableSlots, availableSpecialists] = await Promise.all([
        request<Slot[]>(`/api/agenda/slots?${params}`),
        request<SpecialistOption[]>(`/api/agenda/specialists?${new URLSearchParams({ specialty })}`),
      ]);
      setSlots(availableSlots);
      setSpecialists(availableSpecialists);
      setSpecialistId((current) => availableSpecialists.some((item) => item.specialistId === current) ? current : "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible consultar la agenda.");
    } finally {
      setLoading(false);
    }
  }, [request, specialty]);

  useEffect(() => {
    const task = window.setTimeout(() => void loadInitialOptions(), 0);
    return () => window.clearTimeout(task);
  }, [loadInitialOptions]);

  useEffect(() => {
    const task = window.setTimeout(() => void search(), 0);
    return () => window.clearTimeout(task);
  }, [search]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await request<Slot>("/api/agenda/slots", { method: "POST", body: { startAt: new Date(startAt).toISOString(), endAt: new Date(endAt).toISOString() } });
      setShowCreate(false);
      await loadInitialOptions();
      await search();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible crear el cupo.");
    }
  }

  async function book(slotId: string) {
    if (!patientId) return setError("Selecciona el paciente antes de reservar.");
    setError("");
    try {
      setBooking(await request<Booking>(`/api/agenda/bookings/${crypto.randomUUID()}`, { method: "PUT", body: { slotId, patientId } }));
      await search();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible reservar el cupo.");
    }
  }

  return (
    <>
      <PageHeader eyebrow="Disponibilidad" title="Agenda de especialistas" description="Elige especialidad, profesional y horario desde las opciones disponibles." action={canCreate ? <button className="button button-secondary" onClick={() => setShowCreate(!showCreate)}><CalendarPlus size={18} /> Nuevo cupo</button> : undefined} />
      {showCreate && <form className="inline-form panel" onSubmit={create}><label>Inicio<input type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required /></label><label>Fin<input type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required /></label><button className="button button-primary">Crear cupo</button></form>}
      <div className="selection-grid panel">
        <label><span>Especialidad</span><select value={specialty} onChange={(event) => setSpecialty(event.target.value)} disabled={specialties.length === 0}><option value="">Selecciona una especialidad</option>{specialties.map((item) => <option key={item} value={item}>{formatLabel(item)}</option>)}</select></label>
        <label><span>Especialista</span><select value={specialistId} onChange={(event) => setSpecialistId(event.target.value)} disabled={specialists.length === 0}><option value="">Todos los especialistas</option>{specialists.map((item) => <option key={item.specialistId} value={item.specialistId}>Especialista {shortId(item.specialistId)} · próximo {formatDate(item.nextAvailableAt)}</option>)}</select></label>
        {isRuralDoctor && <label><span>Paciente</span><select value={patientId} onChange={(event) => setPatientId(event.target.value)} disabled={patients.length === 0}><option value="">Selecciona un paciente</option>{patients.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}
        {isPatient && <div className="selection-summary"><span>Reserva para</span><strong>Mi cuenta de paciente</strong></div>}
        <button className="button button-secondary" onClick={() => void search()} disabled={loading || !specialty}><RefreshCw size={18} /> {loading ? "Actualizando…" : "Actualizar"}</button>
      </div>
      {error && <ErrorNotice message={error} />}
      {booking && <div className="success-notice"><UserRoundCheck size={18} /><span>Reserva confirmada para {formatDate(booking.bookedAt)}.</span></div>}
      <section className="panel table-panel">
        {visibleSlots.length === 0 ? <EmptyState title="Sin cupos disponibles" detail={specialty ? "Prueba otra especialidad o actualiza más tarde." : "Selecciona una especialidad para ver la disponibilidad."} /> : <div className="table-wrap"><table><thead><tr><th>Especialidad</th><th>Inicio</th><th>Fin</th><th>Especialista</th>{canBook && <th>Acción</th>}</tr></thead><tbody>{visibleSlots.map((slot) => <tr key={slot.id}><td><strong>{formatLabel(slot.specialty)}</strong></td><td>{formatDate(slot.startAt)}</td><td>{formatDate(slot.endAt)}</td><td>Especialista {shortId(slot.specialistId)}</td>{canBook && <td><button className="button button-secondary" onClick={() => void book(slot.id)} disabled={!patientId}>Reservar</button></td>}</tr>)}</tbody></table></div>}
      </section>
    </>
  );
}
