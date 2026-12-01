import Link from "next/link";
import { notFound } from "next/navigation";
import { getActivity, getApplication, getChecklist } from "@/lib/db";

export const dynamic = "force-dynamic";
export default async function ApplicationDetail({ params }: { params: Promise<{ id: string; applicationId: string }> }) {
  const { id, applicationId } = await params; const activity = getActivity(Number(id)); const application = getApplication(Number(applicationId)); const checklist = activity ? getChecklist(activity.id) : null;
  if (!activity || !application || !checklist || application.checklistId !== checklist.id) notFound();
  return <div className="container wide"><Link className="back" href={`/actividades/${activity.id}/instrumento`}>← Volver a la lista</Link>
    <section className="detail-header"><div><span className="eyebrow">Aplicación guardada</span><h1>{application.subjectName}</h1><p>{application.subjectType} · {application.applicationDate}</p></div><span className="status big approved">Completada</span></section>
    <section className="result-summary"><div><strong>{application.responses.filter(Boolean).length}</strong><span>Sí</span></div><div><strong>{application.responses.filter(value => !value).length}</strong><span>No</span></div><div><strong>{application.responses.length}</strong><span>Total</span></div></section>
    <section className="card results-table"><table><thead><tr><th>Indicador</th><th>Sí</th><th>No</th></tr></thead><tbody>{(application.indicatorsSnapshot.length?application.indicatorsSnapshot:checklist.indicators).map((indicator, index) => <tr key={index}><td>{indicator}</td><td>{application.responses[index] ? "✓" : ""}</td><td>{application.responses[index] ? "" : "✓"}</td></tr>)}</tbody></table>{application.observations && <div className="saved-observations"><strong>Observaciones</strong><p>{application.observations}</p></div>}</section>
    <div className="button-row end"><a className="button primary" href={`/api/actividades/${activity.id}/pdf?application=${application.id}`}>Descargar PDF</a><Link className="button secondary" target="_blank" href={`/actividades/${activity.id}/instrumento/imprimir?application=${application.id}`}>Imprimir</Link></div>
  </div>;
}
