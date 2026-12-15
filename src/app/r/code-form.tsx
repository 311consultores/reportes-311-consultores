"use client";

import { useActionState } from "react";
import { enterCode } from "@/app/actions/review-access";

export function CodeForm() {
  const [state, action, pending] = useActionState(enterCode, undefined);
  return (
    <form action={action} className="space-y-4">
      <label className="sr-only" htmlFor="code">Código de 4 números</label>
      <input id="code" name="code" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="one-time-code" autoFocus required placeholder="0000"
        className="input text-center font-mono text-3xl tracking-[0.5em]" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(0, 4); }} />
      {state?.error && <p role="alert" className="text-center text-sm text-destructive">{state.error}</p>}
      <button type="submit" className="btn w-full" disabled={pending}>{pending ? "Abriendo…" : "Abrir mi revisión"}</button>
    </form>
  );
}
