import Link from "next/link";
import { notFound } from "next/navigation";
import { archiveActivityAction, duplicateActivityAction, generateChecklistAction } from "@/app/actions";
import { getActivity, getChecklist } from "@/lib/db";
import { SchoolDataForm } from "./school-data-form";

export const dynamic = "force-dynamic";
export default async function ActivityDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const activity = getActivity(Number(id)); if (!activity) notFound();
  const checklist = getChecklist(activity.id); const generate = generateChecklistAction.bind(null, activity.id);
  return <div className="container narrow"><Link className="back" href="/">← Volver a actividades</Link>
    <section className="detail-header"><div><span className="eyebrow">Actividad</span><h1>{activity.title}</h1><p className="class-line">{activity.schoolName ?? "Escuela pendiente"} <span>·</span> {activity.grade}.º {activity.groupName ?? "Grupo pendiente"} <span>·</span> {activity.evidenceType} <span>·</span> {activity.date}</p></div>{checklist && <span className={`status big ${checklist.status === "Aprobado" ? "approved" : "draft"}`}>{checklist.status === "Aprobado" ? "Lista aprobada" : "Borrador"}</span>}</section>
    <details className="actions-menu"><summary className="button secondary">⋮ Acciones</summary><div><Link href={`/actividades/${activity.id}/editar`}>Editar actividad</Link>{checklist&&<Link href={`/actividades/${activity.id}/instrumento`}>Ver instrumento y aplicaciones</Link>}<form action={duplicateActivityAction.bind(null,activity.id)}><label><input type="checkbox" name="includeChecklist" disabled={!checklist}/> Duplicar indicadores</label><button>Duplicar actividad</button></form><form action={archiveActivityAction.bind(null,activity.id)}><button className="danger">Archivar actividad</button></form></div></details>
    <section className="detail-sheet"><dl><div className="detail-block"><dt>Objetivo de aprendizaje</dt><dd>{activity.objective}</dd></div><div className="detail-block"><dt>Evidencia esperada</dt><dd>{activity.evidenceDescription}</dd></div>{activity.groupAdjustment && <div className="detail-block note"><dt>Ajuste al grupo</dt><dd>{activity.groupAdjustment}</dd></div>}{activity.teacherName && <div className="detail-meta"><dt>Docente</dt><dd>{activity.teacherName}</dd></div>}</dl>{(!activity.groupName || !activity.schoolName) && <SchoolDataForm activityId={activity.id} groupName={activity.groupName} schoolName={activity.schoolName} teacherName={activity.teacherName} />}</section>
    <section className="next-step"><div><span className="eyebrow">Siguiente paso</span><h2>{checklist ? (checklist.status === "Aprobado" ? "La lista está lista para usar" : "Continúa editando el borrador") : "Prepara la lista de cotejo"}</h2><p>{checklist ? `${checklist.indicators.length} indicadores guardados.` : "Crearemos indicadores observables a partir del objetivo y la evidencia."}</p></div>{checklist ? <Link className="button primary" href={`/actividades/${activity.id}/instrumento`}>{checklist.status === "Aprobado" ? "Abrir lista aprobada" : "Continuar borrador"}</Link> : <form action={generate}><button className="button primary">Generar lista de cotejo</button></form>}</section>
  </div>;
}
