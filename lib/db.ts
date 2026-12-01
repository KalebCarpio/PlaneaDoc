import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import type { Activity, Checklist, ChecklistApplication, ExperimentEvent, ExperimentSession, SessionMode } from "./types";

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, "planeadoc.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    grade INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 6),
    date TEXT NOT NULL,
    objective TEXT NOT NULL,
    evidence_type TEXT NOT NULL,
    evidence_description TEXT NOT NULL,
    group_adjustment TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS checklists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL UNIQUE REFERENCES activities(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'Borrador' CHECK (status IN ('Borrador', 'Aprobado')),
    indicators TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const activityColumns = db.prepare("PRAGMA table_info(activities)").all() as { name: string }[];
const existingColumns = new Set(activityColumns.map((column) => column.name));
if (!existingColumns.has("group_name")) db.exec("ALTER TABLE activities ADD COLUMN group_name TEXT");
if (!existingColumns.has("school_name")) db.exec("ALTER TABLE activities ADD COLUMN school_name TEXT");
if (!existingColumns.has("teacher_name")) db.exec("ALTER TABLE activities ADD COLUMN teacher_name TEXT");
if (!existingColumns.has("updated_at")) db.exec("ALTER TABLE activities ADD COLUMN updated_at TEXT NOT NULL DEFAULT '1970-01-01 00:00:00'");
if (!existingColumns.has("archived")) db.exec("ALTER TABLE activities ADD COLUMN archived INTEGER NOT NULL DEFAULT 0");
const checklistColumns = new Set((db.prepare("PRAGMA table_info(checklists)").all() as {name:string}[]).map(c => c.name));
if (!checklistColumns.has("revision")) db.exec("ALTER TABLE checklists ADD COLUMN revision INTEGER NOT NULL DEFAULT 1");
db.exec(`
  CREATE TABLE IF NOT EXISTS checklist_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    checklist_id INTEGER NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
    subject_type TEXT NOT NULL CHECK (subject_type IN ('Alumno', 'Equipo')),
    subject_name TEXT NOT NULL,
    application_date TEXT NOT NULL,
    responses TEXT NOT NULL,
    observations TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_applications_checklist ON checklist_applications(checklist_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS experiment_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, participant_code TEXT NOT NULL, mode TEXT NOT NULL,
    started_at TEXT NOT NULL, ended_at TEXT, mvp_version TEXT NOT NULL, device TEXT NOT NULL,
    profile_confirmed INTEGER NOT NULL, consent_confirmed INTEGER NOT NULL, assigned_activity_id INTEGER REFERENCES activities(id),
    observer TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Activa', task_completed INTEGER, help_received INTEGER,
    comprehension_confirmed INTEGER, comprehension_response TEXT, difficulty_screen TEXT, observed_behavior TEXT,
    prior_experience TEXT, comments TEXT, incidents TEXT, abandonment_reason TEXT, eligible INTEGER,
    interpretable INTEGER, suggested_adjustments TEXT
  );
  CREATE TABLE IF NOT EXISTS experiment_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER NOT NULL REFERENCES experiment_sessions(id),
    participant_code TEXT NOT NULL, mode TEXT NOT NULL, occurred_at TEXT NOT NULL, mvp_version TEXT NOT NULL,
    screen TEXT NOT NULL, event_type TEXT NOT NULL, result TEXT NOT NULL, detail TEXT,
    dedupe_key TEXT UNIQUE
  );
  CREATE TABLE IF NOT EXISTS experiment_incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT, session_id INTEGER REFERENCES experiment_sessions(id), participant_code TEXT NOT NULL,
    occurred_at TEXT NOT NULL, incident_type TEXT NOT NULL, screen TEXT NOT NULL, description TEXT NOT NULL,
    action_taken TEXT NOT NULL, session_effect TEXT NOT NULL, status TEXT NOT NULL
  );
`);
const appColumns = new Set((db.prepare("PRAGMA table_info(checklist_applications)").all() as {name:string}[]).map(c => c.name));
if (!appColumns.has("indicators_snapshot")) db.exec("ALTER TABLE checklist_applications ADD COLUMN indicators_snapshot TEXT");
db.exec("UPDATE checklist_applications SET indicators_snapshot = (SELECT indicators FROM checklists WHERE checklists.id = checklist_applications.checklist_id) WHERE indicators_snapshot IS NULL");

type ActivityRow = {
  id: number; title: string; grade: number; date: string; objective: string;
  evidence_type: Activity["evidenceType"]; evidence_description: string;
  group_adjustment: string | null; created_at: string;
  group_name: string | null; school_name: string | null; teacher_name: string | null;
  updated_at: string; archived: number;
};
type ChecklistRow = {
  id: number; activity_id: number; status: Checklist["status"];
  indicators: string; created_at: string; updated_at: string; revision: number;
};

const mapActivity = (row: ActivityRow): Activity => ({
  id: row.id, title: row.title, grade: row.grade, date: row.date,
  objective: row.objective, evidenceType: row.evidence_type,
  evidenceDescription: row.evidence_description,
  groupAdjustment: row.group_adjustment, createdAt: row.created_at,
  groupName: row.group_name, schoolName: row.school_name, teacherName: row.teacher_name,
  updatedAt: row.updated_at, archived: Boolean(row.archived),
});
const mapChecklist = (row: ChecklistRow): Checklist => ({
  id: row.id, activityId: row.activity_id, status: row.status,
  indicators: JSON.parse(row.indicators) as string[],
  createdAt: row.created_at, updatedAt: row.updated_at,
  revision: row.revision,
});

export function listActivities() {
  return (db.prepare("SELECT * FROM activities WHERE archived = 0 ORDER BY date DESC, id DESC").all() as ActivityRow[]).map(mapActivity);
}
export function getActivity(id: number) {
  const row = db.prepare("SELECT * FROM activities WHERE id = ?").get(id) as ActivityRow | undefined;
  return row ? mapActivity(row) : null;
}
export function createActivity(input: Omit<Activity, "id" | "createdAt" | "updatedAt" | "archived">) {
  const result = db.prepare(`INSERT INTO activities
    (title, grade, group_name, school_name, teacher_name, date, objective, evidence_type, evidence_description, group_adjustment)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(input.title, input.grade, input.groupName, input.schoolName, input.teacherName, input.date, input.objective, input.evidenceType,
      input.evidenceDescription, input.groupAdjustment);
  return getActivity(Number(result.lastInsertRowid))!;
}

export function updateActivity(id: number, input: Omit<Activity, "id" | "createdAt" | "updatedAt" | "archived">) {
  const tx = db.transaction(() => {
    const checklist = getChecklist(id);
    db.prepare(`UPDATE activities SET title=?,grade=?,group_name=?,school_name=?,teacher_name=?,date=?,objective=?,evidence_type=?,evidence_description=?,group_adjustment=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(input.title,input.grade,input.groupName,input.schoolName,input.teacherName,input.date,input.objective,input.evidenceType,input.evidenceDescription,input.groupAdjustment,id);
    if (checklist?.status === "Aprobado") db.prepare("UPDATE checklists SET status='Borrador', revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE activity_id=?").run(id);
    return getActivity(id);
  }); return tx();
}
export function duplicateActivity(id: number, includeChecklist: boolean) {
  const source=getActivity(id); if(!source) throw new Error("Actividad no encontrada.");
  const copy=createActivity({title:`Copia de ${source.title}`,grade:source.grade,groupName:source.groupName,schoolName:source.schoolName,teacherName:source.teacherName,date:source.date,objective:source.objective,evidenceType:source.evidenceType,evidenceDescription:source.evidenceDescription,groupAdjustment:source.groupAdjustment});
  const checklist=getChecklist(id); if(includeChecklist && checklist) createChecklistOnce(copy.id,[...checklist.indicators]);
  return copy;
}
export function archiveActivity(id:number){ db.prepare("UPDATE activities SET archived=1,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id); }

export function updateActivitySchoolData(id: number, input: { groupName: string; schoolName: string; teacherName: string | null }) {
  db.prepare("UPDATE activities SET group_name = ?, school_name = ?, teacher_name = ? WHERE id = ?")
    .run(input.groupName, input.schoolName, input.teacherName, id);
  return getActivity(id);
}
export function getChecklist(activityId: number) {
  const row = db.prepare("SELECT * FROM checklists WHERE activity_id = ?").get(activityId) as ChecklistRow | undefined;
  return row ? mapChecklist(row) : null;
}
export function createChecklistOnce(activityId: number, indicators: string[]) {
  db.prepare(`INSERT OR IGNORE INTO checklists (activity_id, indicators) VALUES (?, ?)`)
    .run(activityId, JSON.stringify(indicators));
  return getChecklist(activityId)!;
}
export function saveChecklist(activityId: number, indicators: string[], approve: boolean) {
  const transaction = db.transaction(() => {
    const current = getChecklist(activityId);
    if (!current) throw new Error("No existe la lista de cotejo.");
    const status = approve ? "Aprobado" : current.status;
    db.prepare(`UPDATE checklists SET indicators = ?, status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE activity_id = ?`).run(JSON.stringify(indicators), status, activityId);
    return getChecklist(activityId)!;
  });
  return transaction();
}

type ApplicationRow = { id: number; checklist_id: number; subject_type: "Alumno" | "Equipo"; subject_name: string; application_date: string; responses: string; observations: string | null; created_at: string; indicators_snapshot:string };
const mapApplication = (row: ApplicationRow): ChecklistApplication => ({
  id: row.id, checklistId: row.checklist_id, subjectType: row.subject_type,
  subjectName: row.subject_name, applicationDate: row.application_date,
  responses: JSON.parse(row.responses) as boolean[], observations: row.observations,
  createdAt: row.created_at, indicatorsSnapshot: JSON.parse(row.indicators_snapshot || "[]"),
});
export function listApplications(checklistId: number) {
  return (db.prepare("SELECT * FROM checklist_applications WHERE checklist_id = ? ORDER BY application_date DESC, id DESC").all(checklistId) as ApplicationRow[]).map(mapApplication);
}
export function getApplication(id: number) {
  const row = db.prepare("SELECT * FROM checklist_applications WHERE id = ?").get(id) as ApplicationRow | undefined;
  return row ? mapApplication(row) : null;
}
export function createApplication(input: Omit<ChecklistApplication, "id" | "createdAt">) {
  const result = db.prepare(`INSERT INTO checklist_applications
    (checklist_id, subject_type, subject_name, application_date, responses, observations, indicators_snapshot)
    VALUES (?, ?, ?, ?, ?, ?, ?)`) 
    .run(input.checklistId, input.subjectType, input.subjectName, input.applicationDate, JSON.stringify(input.responses), input.observations, JSON.stringify(input.indicatorsSnapshot));
  return getApplication(Number(result.lastInsertRowid))!;
}

const bool=(v:number|null)=>v===null?null:Boolean(v);
type SessionRow={id:number;participant_code:string;mode:SessionMode;started_at:string;ended_at:string|null;mvp_version:string;device:string;profile_confirmed:number;consent_confirmed:number;assigned_activity_id:number|null;observer:string;status:ExperimentSession["status"];task_completed:number|null;help_received:number|null;comprehension_confirmed:number|null;comprehension_response:string|null;difficulty_screen:string|null;observed_behavior:string|null;prior_experience:string|null;comments:string|null;incidents:string|null;abandonment_reason:string|null;eligible:number|null;interpretable:number|null;suggested_adjustments:string|null};
type EventRow={id:number;session_id:number;participant_code:string;mode:SessionMode;occurred_at:string;mvp_version:string;screen:string;event_type:string;result:string;detail:string|null};
function mapSession(r:SessionRow):ExperimentSession{return {id:r.id,participantCode:r.participant_code,mode:r.mode,startedAt:r.started_at,endedAt:r.ended_at,mvpVersion:r.mvp_version,device:r.device,profileConfirmed:Boolean(r.profile_confirmed),consentConfirmed:Boolean(r.consent_confirmed),assignedActivityId:r.assigned_activity_id,observer:r.observer,status:r.status,taskCompleted:bool(r.task_completed),helpReceived:bool(r.help_received),comprehensionConfirmed:bool(r.comprehension_confirmed),comprehensionResponse:r.comprehension_response,difficultyScreen:r.difficulty_screen,observedBehavior:r.observed_behavior,priorExperience:r.prior_experience,comments:r.comments,incidents:r.incidents,abandonmentReason:r.abandonment_reason,eligible:bool(r.eligible),interpretable:bool(r.interpretable),suggestedAdjustments:r.suggested_adjustments};}
export function listExperimentSessions(){return (db.prepare("SELECT * FROM experiment_sessions ORDER BY started_at DESC").all() as SessionRow[]).map(mapSession)}
export function getExperimentSession(id:number){const r=db.prepare("SELECT * FROM experiment_sessions WHERE id=?").get(id) as SessionRow|undefined;return r?mapSession(r):null}
export function createExperimentSession(input:{participantCode:string;mode:SessionMode;mvpVersion:string;device:string;profileConfirmed:boolean;consentConfirmed:boolean;assignedActivityId:number|null;observer:string}){const now=new Date().toISOString();const result=db.prepare(`INSERT INTO experiment_sessions(participant_code,mode,started_at,mvp_version,device,profile_confirmed,consent_confirmed,assigned_activity_id,observer) VALUES(?,?,?,?,?,?,?,?,?)`).run(input.participantCode,input.mode,now,input.mvpVersion,input.device,+input.profileConfirmed,+input.consentConfirmed,input.assignedActivityId,input.observer);const s=getExperimentSession(Number(result.lastInsertRowid))!;recordExperimentEvent(s.id,"/experimento","SESSION_START","Éxito",null);return s}
export function recordExperimentEvent(sessionId:number,screen:string,eventType:string,result:string,detail:string|null,dedupeKey?:string){const s=getExperimentSession(sessionId);if(!s)return null;const r=db.prepare(`INSERT OR IGNORE INTO experiment_events(session_id,participant_code,mode,occurred_at,mvp_version,screen,event_type,result,detail,dedupe_key) VALUES(?,?,?,?,?,?,?,?,?,?)`).run(sessionId,s.participantCode,s.mode,new Date().toISOString(),s.mvpVersion,screen,eventType,result,detail,dedupeKey??null);return r.changes}
export function listExperimentEvents(sessionId?:number){const rows=(sessionId?db.prepare("SELECT * FROM experiment_events WHERE session_id=? ORDER BY occurred_at").all(sessionId):db.prepare("SELECT * FROM experiment_events ORDER BY occurred_at").all()) as EventRow[];return rows.map(r=>({id:r.id,sessionId:r.session_id,participantCode:r.participant_code,mode:r.mode,occurredAt:r.occurred_at,mvpVersion:r.mvp_version,screen:r.screen,eventType:r.event_type,result:r.result,detail:r.detail} as ExperimentEvent))}
export function addObserverEvent(sessionId:number,type:"DOUBT_RECORDED"|"HELP_RECEIVED"|"ERROR_OCCURRED",detail:string){return recordExperimentEvent(sessionId,"/experimento/observador",type,"Registrado",detail)}
export function finalizeExperimentSession(id:number,input:Record<string,unknown>){db.prepare(`UPDATE experiment_sessions SET ended_at=?,status=?,task_completed=?,help_received=?,comprehension_confirmed=?,comprehension_response=?,difficulty_screen=?,observed_behavior=?,prior_experience=?,comments=?,incidents=?,abandonment_reason=?,eligible=?,interpretable=?,suggested_adjustments=? WHERE id=?`).run(new Date().toISOString(),input.status,+Boolean(input.taskCompleted),+Boolean(input.helpReceived),+Boolean(input.comprehensionConfirmed),input.comprehensionResponse||null,input.difficultyScreen||null,input.observedBehavior||null,input.priorExperience||null,input.comments||null,input.incidents||null,input.abandonmentReason||null,+Boolean(input.eligible),+Boolean(input.interpretable),input.suggestedAdjustments||null,id);recordExperimentEvent(id,"/experimento/observador","SESSION_END","Éxito",null);return getExperimentSession(id)}
export function experimentSummary(){const sessions=listExperimentSessions();const experimental=sessions.filter(s=>s.mode==="Sesión experimental con docente");const events=listExperimentEvents();const favorable=experimental.filter(s=>s.eligible===true&&s.interpretable===true&&s.taskCompleted===true&&s.helpReceived===false&&s.comprehensionConfirmed===true).length;const durations=experimental.filter(s=>s.endedAt).map(s=>(Date.parse(s.endedAt!)-Date.parse(s.startedAt))/60000).sort((a,b)=>a-b);return {total:sessions.length,experimental:experimental.length,eligible:experimental.filter(s=>s.eligible===true).length,completed:experimental.filter(s=>s.taskCompleted===true).length,favorable,unfavorable:experimental.filter(s=>s.interpretable===true&&s.eligible===true).length-favorable,uninterpretable:experimental.filter(s=>s.interpretable===false).length,doubts:events.filter(e=>e.eventType==="DOUBT_RECORDED").length,helps:events.filter(e=>e.eventType==="HELP_RECEIVED").length,failures:events.filter(e=>e.eventType==="ERROR_OCCURRED").length,median:durations.length?(durations[Math.floor((durations.length-1)/2)]+durations[Math.ceil((durations.length-1)/2)])/2:null}}

export function deleteExperimentSession(id: number) {
  return db.transaction(() => {
    db.prepare("DELETE FROM experiment_events WHERE session_id = ?").run(id);
    db.prepare("DELETE FROM experiment_incidents WHERE session_id = ?").run(id);
    return db.prepare("DELETE FROM experiment_sessions WHERE id = ?").run(id).changes;
  })();
}

export default db;
