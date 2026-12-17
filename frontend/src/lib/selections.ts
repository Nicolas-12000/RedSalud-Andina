import { formatDate, formatLabel } from "@/lib/format";
import type { Consult, EpisodeSummary, PrescriptionSummary, Slot } from "@/lib/types";

export function shortId(value: string): string {
  return value.length > 8 ? `${value.slice(0, 8)}…` : value;
}

export function episodeLabel(episode: EpisodeSummary): string {
  return `${formatDate(episode.openedAt)} · ${formatLabel(episode.status)} · Paciente ${shortId(episode.patientId)}`;
}

export function consultLabel(consult: Consult): string {
  return `${formatLabel(consult.specialty)} · ${formatLabel(consult.status)} · ${formatDate(consult.updatedAt)}`;
}

export function prescriptionLabel(prescription: PrescriptionSummary): string {
  return `${formatLabel(prescription.status)} · ${prescription.signedAt ? formatDate(prescription.signedAt) : "Sin firmar"}`;
}

export function patientOptions(episodes: readonly EpisodeSummary[]): Array<{ id: string; label: string }> {
  const latest = new Map<string, EpisodeSummary>();
  for (const episode of episodes) {
    if (!latest.has(episode.patientId)) latest.set(episode.patientId, episode);
  }
  return [...latest.values()].map((episode) => ({
    id: episode.patientId,
    label: `Paciente ${shortId(episode.patientId)} · última atención ${formatDate(episode.openedAt)}`,
  }));
}

export function slotsForSpecialist(slots: readonly Slot[], specialistId: string): Slot[] {
  return specialistId ? slots.filter((slot) => slot.specialistId === specialistId) : [...slots];
}
