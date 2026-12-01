"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveChecklistAction } from "@/app/actions";

export function ChecklistEditor({ activityId, initialIndicators, initialStatus }: { activityId: number; initialIndicators: string[]; initialStatus: "Borrador" | "Aprobado" }) {
  const router = useRouter();
  const [items, setItems] = useState(initialIndicators); const [message, setMessage] = useState(""); const [status, setStatus] = useState(initialStatus); const [pending, startTransition] = useTransition();
  const update = (index: number, value: string) => setItems(current => current.map((item, i) => i === index ? value : item));
  const remove = (index: number) => setItems(current => current.filter((_, i) => i !== index));
  const submit = (approve: boolean) => { setMessage(""); startTransition(async () => { const result = await saveChecklistAction(activityId, items, approve); if (result.error) setMessage(result.error); else { setStatus(result.status!); setMessage(approve ? "Lista de cotejo aprobada y guardada." : "Cambios guardados correctamente."); if (approve) router.refresh(); } }); };
  const locked = status === "Aprobado";
  return <section className={`editor card ${locked ? "locked" : ""}`}>
    {message && <div className={`alert ${message.includes("correctamente") || message.includes("aprobada") ? "success" : "error"}`} role="status">{message}</div>}
    <div className="table-wrap"><table><thead><tr><th>Indicador</th><th>Sí</th><th>No</th>{!locked && <th><span className="sr-only">Acciones</span></th>}</tr></thead><tbody>{items.map((item, index) => <tr key={index}><td><textarea aria-label={`Indicador ${index + 1}`} value={item} onChange={e => update(index, e.target.value)} rows={2} readOnly={locked} /></td><td><span className="check-box" /></td><td><span className="check-box" /></td>{!locked && <td><button type="button" className="icon-button" aria-label={`Eliminar indicador ${index + 1}`} onClick={() => remove(index)}>×</button></td>}</tr>)}</tbody></table></div>
    {!locked && <button type="button" className="add-button" onClick={() => setItems(current => [...current, ""])}>＋ Agregar indicador</button>}
    <div className="editor-actions"><span>{items.length} {items.length === 1 ? "indicador" : "indicadores"} · {status === "Aprobado" ? "Aprobada" : "Borrador"}</span>{!locked && <div><button className="button secondary" disabled={pending} onClick={() => submit(false)}>{pending ? "Guardando…" : "Guardar borrador"}</button><button className="button primary" disabled={pending} onClick={() => submit(true)}>Aprobar lista</button></div>}</div>
  </section>;
}
