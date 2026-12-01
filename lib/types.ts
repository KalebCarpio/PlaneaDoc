export const EVIDENCE_TYPES = [
  "Exposición oral",
  "Producto escrito",
  "Ejercicio práctico",
  "Trabajo en equipo",
  "Otra",
] as const;

export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export type Activity = {
  id: number;
  title: string;
  grade: number;
  groupName: string | null;
  schoolName: string | null;
  teacherName: string | null;
  date: string;
  objective: string;
  evidenceType: EvidenceType;
  evidenceDescription: string;
  groupAdjustment: string | null;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
};

export type Checklist = {
  id: number;
  activityId: number;
  status: "Borrador" | "Aprobado";
  indicators: string[];
  createdAt: string;
  updatedAt: string;
  revision: number;
};

export type ChecklistApplication = {
  id: number;
  checklistId: number;
  subjectType: "Alumno" | "Equipo";
  subjectName: string;
  applicationDate: string;
  responses: boolean[];
  observations: string | null;
  createdAt: string;
  indicatorsSnapshot: string[];
};

export const SESSION_MODES = ["Ensayo interno", "Demostración", "Sesión experimental con docente"] as const;
export type SessionMode = (typeof SESSION_MODES)[number];
export type ExperimentSession = {
  id: number; participantCode: string; mode: SessionMode; startedAt: string; endedAt: string | null;
  mvpVersion: string; device: string; profileConfirmed: boolean; consentConfirmed: boolean;
  assignedActivityId: number | null; observer: string; status: "Activa" | "Pausada" | "Finalizada" | "Abandonada" | "Suspendida";
  taskCompleted: boolean | null; helpReceived: boolean | null; comprehensionConfirmed: boolean | null;
  comprehensionResponse: string | null; difficultyScreen: string | null; observedBehavior: string | null;
  priorExperience: string | null; comments: string | null; incidents: string | null; abandonmentReason: string | null;
  eligible: boolean | null; interpretable: boolean | null; suggestedAdjustments: string | null;
};
export type ExperimentEvent = { id: number; sessionId: number; participantCode: string; mode: SessionMode; occurredAt: string; mvpVersion: string; screen: string; eventType: string; result: string; detail: string | null };
