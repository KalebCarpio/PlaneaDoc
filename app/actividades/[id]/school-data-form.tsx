"use client";
import { useActionState } from "react";
import { updateSchoolDataAction } from "@/app/actions";

export function SchoolDataForm({ activityId, groupName, schoolName, teacherName }: { activityId: number; groupName: string | null; schoolName: string | null; teacherName: string | null }) {
  const action = updateSchoolDataAction.bind(null, activityId);
  const [state, formAction, pending] = useActionState(action, {});
  return <form action={formAction} className="school-form">
    <div className="section-heading"><div><span className="eyebrow">Completar expediente</span><h2>Datos escolares</h2></div><p>Estos datos aparecerán en la lista y en los PDF.</p></div>
    {state.error && <div className="alert error">{state.error}</div>}{state.success && <div className="alert success">{state.success}</div>}
    <div className="form-grid"><label>Grupo <span>*</span><input name="groupName" required defaultValue={groupName ?? ""} placeholder="Ej. B" /></label><label>Docente <em>Opcional</em><input name="teacherName" defaultValue={teacherName ?? ""} placeholder="Ej. Profa. Laura Martínez" /></label></div>
    <label>Escuela <span>*</span><input name="schoolName" required defaultValue={schoolName ?? ""} placeholder="Ej. Escuela Primaria Benito Juárez" /></label>
    <button className="button secondary" disabled={pending}>{pending ? "Guardando…" : "Guardar datos escolares"}</button>
  </form>;
}
