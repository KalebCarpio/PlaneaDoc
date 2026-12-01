import { getActivity, getApplication, getChecklist } from "@/lib/db";
import { createChecklistPdf, fileSlug } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const activity = getActivity(Number(id)); if (!activity) return new Response("Actividad no encontrada", { status: 404 });
  const checklist = getChecklist(activity.id); if (!checklist || checklist.status !== "Aprobado") return new Response("La lista no está aprobada", { status: 409 });
  const applicationId = new URL(request.url).searchParams.get("application"); const application = applicationId ? getApplication(Number(applicationId)) : null;
  if (applicationId && (!application || application.checklistId !== checklist.id)) return new Response("Aplicación no encontrada", { status: 404 });
  const pdf = await createChecklistPdf(activity, checklist, application);
  const suffix = application ? `-${fileSlug(application.subjectName)}` : ""; const group = activity.groupName ? `${activity.grade}${fileSlug(activity.groupName)}` : `${activity.grade}`;
  const filename = `lista-de-cotejo-${fileSlug(activity.title)}-${group}${suffix}.pdf`;
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" } });
}
