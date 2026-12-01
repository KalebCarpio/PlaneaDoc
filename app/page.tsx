import Link from "next/link";
import { listActivities, getChecklist } from "@/lib/db";

export const dynamic = "force-dynamic";
const formatDate = (date: string) => new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)).replaceAll(".", "");

export default function Home() {
  const activities = listActivities();
  return <div className="container">
    <section className="hero activities-hero"><div><h1>Actividades</h1><p>Consulta y organiza tus actividades e instrumentos de evaluación.</p></div></section>
    {activities.length === 0 ? <section className="empty"><div className="empty-icon">✎</div><h2>Aún no hay actividades</h2><p>Crea la primera para convertirla en un instrumento de evaluación claro y editable.</p><Link className="button primary" href="/actividades/nueva">Crear mi primera actividad</Link></section> :
      <section className="activity-list" aria-label="Actividades guardadas"><div className="activity-list-head" aria-hidden="true"><span>Actividad</span><span>Grado y grupo</span><span>Fecha</span><span>Lista de cotejo</span><span /></div>{activities.map((activity) => { const checklist = getChecklist(activity.id); return <Link href={`/actividades/${activity.id}`} className="activity-row" key={activity.id}>
        <div className="activity-title"><strong>{activity.title}</strong><span>{activity.evidenceType}</span></div><span className="activity-grade">{activity.grade}.º{activity.groupName ? ` ${activity.groupName}` : ""}</span><span className="activity-date">{formatDate(activity.date)}</span>{checklist ? <span className={`status ${checklist.status === "Aprobado" ? "approved" : "draft"}`}>{checklist.status === "Aprobado" ? "Aprobada" : "Borrador"}</span> : <span className="status pending">Sin lista</span>}<span className="row-action">Ver actividad</span>
      </Link>; })}</section>}
  </div>;
}
