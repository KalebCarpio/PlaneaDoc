import type { Activity } from "./types";

const clean = (text: string) => text.trim().replace(/[.!?]+$/, "");
const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase("es-MX") + text.slice(1);

export function generateIndicators(activity: Activity): string[] {
  const objective = lowerFirst(clean(activity.objective));
  const evidence = lowerFirst(clean(activity.evidenceDescription));
  const combined = `${activity.objective} ${activity.evidenceDescription}`.toLocaleLowerCase("es-MX");
  const visualSupport = combined.match(/maqueta|cartel|lámina|diapositiva|material visual|modelo/)?.[0];

  switch (activity.evidenceType) {
    case "Exposición oral":
      return [
        `Expone información relacionada con el objetivo: ${objective}`,
        visualSupport
          ? `Usa ${/^(maqueta|lámina|diapositiva)$/.test(visualSupport) ? "la" : "el"} ${visualSupport} para ${objective}`
          : `Explica sus ideas de manera clara durante la exposición`,
        `Presenta la evidencia esperada: ${evidence}`,
        `Responde preguntas sobre lo expuesto con información de la actividad`,
      ];
    case "Producto escrito":
      return [
        `Incluye en el producto información relacionada con: ${objective}`,
        `Presenta por escrito la evidencia esperada: ${evidence}`,
        `Organiza las ideas para que el contenido sea legible y comprensible`,
        `Revisa que el producto responda al objetivo de la actividad`,
      ];
    case "Ejercicio práctico":
      return [
        `Realiza las acciones necesarias para ${objective}`,
        `Muestra el procedimiento seguido en el ejercicio`,
        `Obtiene un resultado relacionado con la evidencia: ${evidence}`,
        `Verifica que su resultado responda a lo solicitado`,
      ];
    case "Trabajo en equipo":
      return [
        `Participa en las tareas del equipo para ${objective}`,
        `Aporta ideas relacionadas con la evidencia: ${evidence}`,
        `Escucha y considera las aportaciones de sus compañeros`,
        `Contribuye a presentar el resultado acordado por el equipo`,
      ];
    default:
      return [
        `Realiza una acción observable relacionada con: ${objective}`,
        `Presenta la evidencia esperada: ${evidence}`,
        `Explica cómo su evidencia responde al objetivo de la actividad`,
      ];
  }
}
