import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getActivity, getChecklist, listApplications } from "@/lib/db";
import { ChecklistEditor } from "./checklist-editor";

export const dynamic = "force-dynamic";
export default async function InstrumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const activity = getActivity(Number(id)); if (!activity) notFound();
  const checklist = getChecklist(activity.id); if (!checklist) redirect(`/actividades/${activity.id}`);
  const applications = listApplications(checklist.id);
  return <div className="container wide"><Link className="back" href={`/actividades/${activity.id}`}>← Volver a la actividad</Link>
    <section className="detail-header checklist-heading"><div><span className="eyebrow">Lista de cotejo</span><h1>{activity.title}</h1><p>{checklist.status === "Aprobado" ? "Consulta los indicadores o aplica la lista en clase." : "Revisa los indicadores, guarda tus cambios y aprueba cuando esté lista."}</p></div><span className={`status big ${checklist.status === "Aprobado" ? "approved" : "draft"}`}>{checklist.status === "Aprobado" ? "Aprobada" : "Borrador"}</span></section>
    <section className="context-strip"><p className="class-line">{activity.schoolName ?? "Escuela pendiente"} <span>·</span> {activity.grade}.º {activity.groupName ?? "Grupo pendiente"}{activity.teacherName ? <> <span>·</span> {activity.teacherName}</> : null}</p><div><strong>Objetivo</strong><span>{activity.objective}</span></div><div><strong>Evidencia</strong><span>{activity.evidenceDescription}</span></div>{activity.groupAdjustment && <div><strong>Ajuste</strong><span>{activity.groupAdjustment}</span></div>}</section>
    {checklist.status === "Aprobado" && <section className="approved-actions"><div><span className="eyebrow">Siguiente paso</span><h2>Usar esta lista</h2></div><div className="button-row"><Link className="button primary" href={`/actividades/${activity.id}/instrumento/aplicar`}>Aplicar lista</Link><a className="button secondary" href={`/api/actividades/${activity.id}/pdf`}>Descargar PDF en blanco</a><Link className="button tertiary" href={`/actividades/${activity.id}/instrumento/imprimir`} target="_blank">Imprimir</Link></div></section>}
    <ChecklistEditor activityId={activity.id} initialIndicators={checklist.indicators} initialStatus={checklist.status} />
    {checklist.status === "Aprobado" && <section className="applications-section"><div className="section-heading"><div><span className="eyebrow">Historial</span><h2>Aplicaciones guardadas</h2></div><span className="count-label">{applications.length} {applications.length === 1 ? "aplicación" : "aplicaciones"}</span></div>{applications.length === 0 ? <div className="empty compact"><p>Aún no has aplicado esta lista.</p></div> : <div className="application-list">{applications.map((item) => <Link key={item.id} href={`/actividades/${activity.id}/instrumento/aplicaciones/${item.id}`} className="application-item"><div><strong>{item.subjectName}</strong><span>{item.subjectType} · {item.applicationDate}</span></div><span>Ver resultados →</span></Link>)}</div>}</section>}
  </div>;
}
