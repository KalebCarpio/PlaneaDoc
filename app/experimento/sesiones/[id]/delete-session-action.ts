"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { deleteExperimentSession } from "@/lib/db";

export async function deleteSessionAction(id: number, _previous: null, formData: FormData): Promise<null> {
  void formData;
  deleteExperimentSession(id);
  const cookieStore = await cookies();
  if (cookieStore.get("planeadoc_experiment_session")?.value === String(id)) {
    cookieStore.delete("planeadoc_experiment_session");
  }
  revalidatePath("/experimento");
  redirect("/experimento");
}
