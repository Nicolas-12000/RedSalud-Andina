export function formatDate(value?: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatDuration(seconds?: number): string {
  if (seconds == null) return "Sin datos";
  if (seconds < 60) return `${Math.round(seconds)} s`;
  return `${Math.round(seconds / 60)} min`;
}

export function formatPercent(value?: number): string {
  if (value == null) return "Sin datos";
  return new Intl.NumberFormat("es-CO", { style: "percent", maximumFractionDigits: 1 }).format(value);
}

const roleLabels: Record<string, string> = {
  patient: "Paciente",
  "rural-doctor": "Médico rural",
  specialist: "Especialista",
  auditor: "Auditor",
  "network-manager": "Gestor de red",
};

export function formatRole(role: string): string {
  return roleLabels[role] ?? "Usuario";
}

export function formatLabel(value: string): string {
  const normalized = value.toLowerCase().replaceAll("_", " ").replaceAll("-", " ");
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}
