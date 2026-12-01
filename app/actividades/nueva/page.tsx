import Link from "next/link";
import { ActivityForm } from "./activity-form";

export default function NewActivityPage() {
  return <div className="container narrow"><Link className="back" href="/">← Volver a actividades</Link><div className="page-heading"><span className="eyebrow">Nueva actividad</span><h1>¿Qué harán tus estudiantes?</h1><p>Registra el contexto y la evidencia. Usaremos estos datos para crear la lista de cotejo.</p></div><ActivityForm /></div>;
}
