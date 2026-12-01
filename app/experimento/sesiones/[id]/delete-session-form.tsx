"use client";

import { useActionState } from "react";
import { deleteSessionAction } from "./delete-session-action";

export function DeleteSessionForm({ id }: { id: number }) {
  const [, action, pending] = useActionState(deleteSessionAction.bind(null, id), null);
  return (
    <form className="form card" action={action} onSubmit={(event) => {
      if (!window.confirm("¿Borrar esta sesión y sus eventos e incidencias? Esta acción es permanente.")) {
        event.preventDefault();
      }
    }}>
      <button type="submit" className="button secondary danger" disabled={pending}>
        {pending ? "Borrando…" : "Borrar sesión"}
      </button>
    </form>
  );
}
