export type UserRole =
  | "patient"
  | "rural-doctor"
  | "specialist"
  | "auditor"
  | "network-manager";

export interface AuthUser {
  subject: string;
  email: string;
  username: string;
  groups: UserRole[];
  center?: string;
  specialty?: string;
}

export interface HealthResponse {
  status: string;
  groups: string[];
}

export interface Slot {
  id: string;
  specialistId: string;
  specialty: string;
  startAt: string;
  endAt: string;
}

export interface SpecialistOption {
  specialistId: string;
  specialty: string;
  nextAvailableAt: string;
}

export interface Booking {
  id: string;
  slotId: string;
  patientId: string;
  specialistId: string;
  specialty: string;
  bookedAt: string;
}

export type ConsultStatus = "REQUESTED" | "SCHEDULED" | "ATTENDED" | "CLOSED";

export interface Consult {
  id: string;
  episodeId: string;
  patientId: string;
  requestedBy: string;
  specialty: string;
  status: ConsultStatus;
  bookingId?: string;
  specialistId?: string;
  updatedAt: string;
}

export interface Alert {
  id: string;
  consultId: string;
  kind: string;
  message: string;
  createdAt: string;
}

export interface CenterIndicators {
  centerId: string;
  teleconsults: number;
  uniquePatients: number;
  interconsultasRequested: number;
  interconsultasClosed: number;
  closeRate?: number;
  averageWaitSeconds?: number;
}

export interface Episode {
  id: string;
  patientId: string;
  centerId: string;
  doctorSubject: string;
  status: string;
  openedAt: string;
  admittedAt?: string;
  fields: Record<string, { value: string; updatedAt: string }>;
  attachments: Array<{
    id: string;
    episodeId: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
  }>;
}

export interface EpisodeSummary {
  id: string;
  patientId: string;
  centerId: string;
  status: string;
  openedAt: string;
}

export interface Prescription {
  id: string;
  episodeId: string;
  patientId: string;
  prescriberSubject: string;
  content: string;
  status: string;
  contentHash?: string;
  signedAt?: string;
}

export interface PrescriptionSummary {
  id: string;
  episodeId: string;
  patientId: string;
  status: string;
  signedAt?: string;
}

export interface PatientHistory {
  patientId: string;
  episodes: Array<{ legacyEpisodeId: string; date: string; summary: string }>;
  documents: Array<{ documentId: string; title: string; type: string }>;
  freshAt: string;
  expiresAt: string;
  source: "VIEW" | "LEGACY_DIRECT" | "STALE_VIEW";
}

export interface ReadReport {
  reportVersion: string;
  resourceType: string;
  resourceId: string;
  reads: Array<{ actor: string; occurredAt: string; reason: string }>;
  contentHash: string;
}

export type SyncEventType =
  | "EPISODE_OPENED"
  | "FIELD_UPDATED"
  | "EPISODE_STATUS_CHANGED"
  | "BOOKING_REQUEST"
  | "PRESCRIPTION_SIGN";

export interface SyncEvent {
  eventId: string;
  aggregateId: string;
  sequence: number;
  type: SyncEventType;
  occurredAt: string;
  patientId?: string;
  field?: string;
  value?: string;
  baseUpdatedAt?: string;
}

export interface SyncResult {
  eventId: string;
  status: "APPLIED" | "REJECTED";
  message: string;
  conflict: boolean;
}
