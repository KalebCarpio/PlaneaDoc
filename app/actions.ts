"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { addObserverEvent, archiveActivity, createActivity, createApplication, createChecklistOnce, createExperimentSession, duplicateActivity, finalizeExperimentSession, getActivity, getChecklist, recordExperimentEvent, saveChecklist, updateActivity, updateActivitySchoolData } from "@/lib/db";
import { generateIndicators } from "@/lib/generator";
import { EVIDENCE_TYPES, type EvidenceType } from "@/lib/types";

export type FormState = { error?: string; success?: string };

const required = (value: FormDataEntryValue | null) => typeof value === "string" ? value.trim() : "";
async function activeEvent(screen:string,type:string,result="Éxito",detail:string|null=null){const id=Number((await cookies()).get("planeadoc_experiment_session")?.value);if(id)recordExperimentEvent(id,screen,type,result,detail)}

export async function createActivityAction(_: FormState, formData: FormData): Promise<FormState> {
  return persistActivity(null, formData);
}
async function persistActivity(id:number|null, formData:FormData):Promise<FormState>{
  const title = required(formData.get("title"));
  const date = required(formData.get("date"));
  const objective = required(formData.get("objective"));
  const evidenceType = required(formData.get("evidenceType")) as EvidenceType;
  const evidenceDescription = required(formData.get("evidenceDescription"));
  const groupAdjustment = required(formData.get("groupAdjustment")) || null;
  const groupName = required(formData.get("groupName"));
  const schoolName = required(formData.get("schoolName"));
  const teacherName = required(formData.get("teacherName")) || null;
  const grade = Number(formData.get("grade"));
  if (!title || !date || !objective || !evidenceDescription || !evidenceType || !groupName || !schoolName) {
    return { error: "Completa todos los campos obligatorios." };
  }
  if (!Number.isInteger(grade) || grade < 1 || grade > 6) return { error: "Selecciona un grado válido." };
  if (!EVIDENCE_TYPES.includes(evidenceType)) return { error: "Selecciona un tipo de evidencia válido." };
  const payload={ title, date, objective, evidenceType, evidenceDescription, groupAdjustment, grade, groupName, schoolName, teacherName };
  const activity = id ? updateActivity(id,payload) : createActivity(payload);
  if(!activity)return {error:"No fue posible guardar la actividad."};
  await activeEvent(`/actividades/${activity.id}`,id?"ACTIVITY_EDITED":"ACTIVITY_CREATED");
  redirect(`/actividades/${activity.id}`);
}
export async function updateActivityAction(id:number,_:FormState,formData:FormData){return persistActivity(id,formData)}
export async function duplicateActivityAction(id:number,formData:FormData){const copy=duplicateActivity(id,formData.get("includeChecklist")==="on");await activeEvent(`/actividades/${copy.id}`,"ACTIVITY_DUPLICATED");redirect(`/actividades/${copy.id}/editar`)}
export async function archiveActivityAction(id:number){archiveActivity(id);revalidatePath("/");redirect("/")}

export async function updateSchoolDataAction(activityId: number, _: FormState, formData: FormData): Promise<FormState> {
  const groupName = required(formData.get("groupName"));
  const schoolName = required(formData.get("schoolName"));
  const teacherName = required(formData.get("teacherName")) || null;
  if (!groupName || !schoolName) return { error: "Captura el grupo y el nombre de la escuela." };
  updateActivitySchoolData(activityId, { groupName, schoolName, teacherName });
  revalidatePath(`/actividades/${activityId}`);
  return { success: "Datos escolares guardados." };
}

export async function generateChecklistAction(activityId: number) {
  const activity = getActivity(activityId);
  if (!activity) throw new Error("Actividad no encontrada.");
  createChecklistOnce(activityId, generateIndicators(activity));
  await activeEvent(`/actividades/${activityId}`,"INSTRUMENT_REQUESTED");await activeEvent(`/actividades/${activityId}/instrumento`,"DRAFT_GENERATED");
  revalidatePath(`/actividades/${activityId}`);
  redirect(`/actividades/${activityId}/instrumento`);
}

export async function saveChecklistAction(activityId: number, indicators: string[], approve: boolean) {
  const cleaned = indicators.map((item) => item.trim()).filter(Boolean);
  if (cleaned.length === 0) return { error: "Agrega al menos un indicador con texto." };
  if (cleaned.length !== indicators.length) return { error: "Elimina o completa las filas vacías antes de guardar." };
  const previous=getChecklist(activityId)?.indicators??[];
  const checklist = saveChecklist(activityId, cleaned, approve);
  if(cleaned.length>previous.length)await activeEvent(`/actividades/${activityId}/instrumento`,"INDICATOR_ADDED");
  if(cleaned.length<previous.length)await activeEvent(`/actividades/${activityId}/instrumento`,"INDICATOR_DELETED");
  if(cleaned.some((v,i)=>previous[i]!==v)&&cleaned.length===previous.length)await activeEvent(`/actividades/${activityId}/instrumento`,"INDICATOR_EDITED");
  await activeEvent(`/actividades/${activityId}/instrumento`,approve?"INSTRUMENT_APPROVED":"DRAFT_SAVED");
  revalidatePath(`/actividades/${activityId}`);
  revalidatePath(`/actividades/${activityId}/instrumento`);
  return { ok: true, status: checklist.status };
}

export async function createApplicationAction(activityId: number, responses: Array<boolean | null>, formData: FormData) {
  const checklist = getChecklist(activityId);
  if (!checklist || checklist.status !== "Aprobado") return { error: "La lista debe estar aprobada antes de aplicarla." };
  const subjectType = required(formData.get("subjectType"));
  const subjectName = required(formData.get("subjectName"));
  const applicationDate = required(formData.get("applicationDate"));
  const observations = required(formData.get("observations")) || null;
  if (subjectType !== "Alumno" && subjectType !== "Equipo") return { error: "Selecciona si evaluarás a un alumno o a un equipo." };
  if (!subjectName || !applicationDate) return { error: "Captura el nombre y la fecha de aplicación." };
  if (responses.length !== checklist.indicators.length || responses.some((response) => response === null)) return { error: "Marca Sí o No en todos los indicadores." };
  const application = createApplication({ checklistId: checklist.id, subjectType, subjectName, applicationDate, responses: responses as boolean[], observations, indicatorsSnapshot: checklist.indicators });
  revalidatePath(`/actividades/${activityId}/instrumento`);
  redirect(`/actividades/${activityId}/instrumento/aplicaciones/${application.id}`);
}

export async function startExperimentAction(_:FormState,formData:FormData):Promise<FormState>{
 const participantCode=required(formData.get("participantCode")).toUpperCase();const mode=required(formData.get("mode"));const profile=formData.get("profileConfirmed")==="on";const consent=formData.get("consentConfirmed")==="on";
 if(!/^DOC-[A-Z0-9-]{2,12}$/.test(participantCode))return {error:"Usa un código anónimo con formato DOC-01."};
 if(!["Ensayo interno","Demostración","Sesión experimental con docente"].includes(mode))return {error:"Selecciona una modalidad válida."};
 if(mode==="Sesión experimental con docente"&&(!profile||!consent))return {error:"Confirma perfil y verificación del consentimiento antes de iniciar."};
 const session=createExperimentSession({participantCode,mode:mode as never,mvpVersion:required(formData.get("mvpVersion")),device:required(formData.get("device")),profileConfirmed:profile,consentConfirmed:consent,assignedActivityId:Number(formData.get("assignedActivityId"))||null,observer:required(formData.get("observer"))});(await cookies()).set("planeadoc_experiment_session",String(session.id),{httpOnly:true,sameSite:"strict"});redirect(`/experimento/sesiones/${session.id}`)
}
export async function observerEventAction(sessionId:number,_:FormState,formData:FormData):Promise<FormState>{const type=required(formData.get("type")) as "DOUBT_RECORDED"|"HELP_RECEIVED"|"ERROR_OCCURRED";const detail=required(formData.get("detail"));if(!detail)return {error:"Describe brevemente el evento."};addObserverEvent(sessionId,type,detail);revalidatePath(`/experimento/sesiones/${sessionId}`);return {success:"Evento registrado."}}
export async function finishExperimentAction(sessionId:number,_:FormState,formData:FormData):Promise<FormState>{const status=required(formData.get("status"));finalizeExperimentSession(sessionId,{status,taskCompleted:formData.get("taskCompleted")==="on",helpReceived:formData.get("helpReceived")==="on",comprehensionConfirmed:formData.get("comprehensionConfirmed")==="on",comprehensionResponse:required(formData.get("comprehensionResponse")),difficultyScreen:required(formData.get("difficultyScreen")),observedBehavior:required(formData.get("observedBehavior")),priorExperience:required(formData.get("priorExperience")),comments:required(formData.get("comments")),incidents:required(formData.get("incidents")),abandonmentReason:required(formData.get("abandonmentReason")),eligible:formData.get("eligible")==="on",interpretable:formData.get("interpretable")==="on",suggestedAdjustments:required(formData.get("suggestedAdjustments"))});(await cookies()).delete("planeadoc_experiment_session");revalidatePath("/experimento");redirect("/experimento")}
