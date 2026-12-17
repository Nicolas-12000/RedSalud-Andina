import { CircleAlert, Inbox } from "lucide-react";
import { formatLabel } from "@/lib/format";

export function PageHeader({ eyebrow, title, description, action }: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="page-header">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      {action}
    </header>
  );
}

export function EmptyState({ title = "Sin resultados", detail = "No encontramos información para mostrar." }) {
  return <div className="empty-state"><Inbox size={28} /><strong>{title}</strong><span>{detail}</span></div>;
}

export function ErrorNotice({ message }: { message: string }) {
  return <div className="error-notice" role="alert"><CircleAlert size={18} /><span>{message}</span></div>;
}

export function StatusBadge({ value }: { value: string }) {
  const labels: Record<string, string> = {
    REQUESTED: "Solicitada",
    SCHEDULED: "Programada",
    ATTENDED: "Atendida",
    CLOSED: "Cerrada",
    WAITING: "En espera",
    ADMITTED: "Admitido",
    IN_PROGRESS: "En atención",
    COMPLETED: "Finalizado",
    DRAFT: "Borrador",
    SIGNED: "Firmada",
    APPLIED: "Aplicado",
    REJECTED: "Rechazado",
  };
  return <span className={`status-badge status-${value.toLowerCase()}`}>{labels[value] ?? formatLabel(value)}</span>;
}
