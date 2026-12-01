import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getActivity, getChecklist } from "@/lib/db";
import { ApplicationForm } from "./application-form";

export const dynamic = "force-dynamic";
export default async function ApplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const activity = getActivity(Number(id)); if (!activity) notFound();
  const checklist = getChecklist(activity.id); if (!checklist || checklist.status !== "Aprobado") redirect(`/actividades/${activity.id}/instrumento`);
  return <div className="container wide"><Link className="back" href={`/actividades/${activity.id}/instrumento`}>← Volver a la lista</Link>
    <section className="detail-header"><div><span className="eyebrow">Nueva aplicación</span><h1>Aplicar lista</h1><p>{activity.title} · {activity.grade}.º {activity.groupName ?? ""}</p></div></section>
    <ApplicationForm activityId={activity.id} indicators={checklist.indicators} />
  </div>;
}
