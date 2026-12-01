"use client";
import { useState, useTransition } from "react";
import { createApplicationAction } from "@/app/actions";

export function ApplicationForm({ activityId, indicators }: { activityId: number; indicators: string[] }) {
  const [responses, setResponses] = useState<Array<boolean | null>>(indicators.map(() => null));
  const [error, setError] = useState(""); const [pending, startTransition] = useTransition();
  const setResponse = (index: number, value: boolean) => setResponses(current => current.map((item, i) => i === index ? value : item));
  return <form className="application-form" action={(formData) => { setError(""); startTransition(async () => { const result = await createApplicationAction(activityId, responses, formData); if (result?.error) setError(result.error); }); }}>
    <section className="card application-person"><h2>¿A quién evaluarás?</h2><div className="form-grid"><fieldset><legend>Tipo <span>*</span></legend><div className="segmented"><label><input type="radio" name="subjectType" value="Alumno" defaultChecked /> Alumno</label><label><input type="radio" name="subjectType" value="Equipo" /> Equipo</label></div></fieldset><label>Fecha de aplicación <span>*</span><input type="date" name="applicationDate" required /></label></div><label>Nombre del alumno o equipo <span>*</span><input name="subjectName" required placeholder="Escribe el nombre" /></label></section>
    {error && <div className="alert error" role="alert">{error}</div>}
    <section className="response-list" aria-label="Indicadores a evaluar">{indicators.map((indicator, index) => <article className="response-card" key={index}><div><span className="indicator-number">{index + 1}</span><p>{indicator}</p></div><fieldset><legend className="sr-only">Respuesta para indicador {index + 1}</legend><label className={responses[index] === true ? "selected yes" : ""}><input type="radio" name={`response-${index}`} checked={responses[index] === true} onChange={() => setResponse(index, true)} /> Sí</label><label className={responses[index] === false ? "selected no" : ""}><input type="radio" name={`response-${index}`} checked={responses[index] === false} onChange={() => setResponse(index, false)} /> No</label></fieldset></article>)}</section>
    <section className="card observations"><label>Observaciones <em>Opcional</em><textarea name="observations" rows={4} placeholder="Registra comentarios sobre esta aplicación" /></label></section>
    <div className="sticky-submit"><span>{responses.filter(item => item !== null).length} de {indicators.length} respuestas</span><button className="button primary" disabled={pending}>{pending ? "Guardando…" : "Guardar aplicación"}</button></div>
  </form>;
}
