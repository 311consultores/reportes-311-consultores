"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { Notice } from "@/components/toaster";

type State = { error?: string; ok?: boolean; id?: string } | undefined;

export function ActionForm({
  action,
  submitLabel,
  className,
  children,
  onSuccess,
  successMessage = "Guardado correctamente",
  resetOnSuccess = true,
}: {
  action: (prev: State, fd: FormData) => Promise<State>;
  submitLabel: string;
  className?: string;
  children: React.ReactNode;
  /** Se ejecuta al guardar con éxito (después de limpiar el formulario). Recibe lo que devolvió la acción (por ejemplo, el id creado). */
  onSuccess?: (state: State) => void;
  successMessage?: string;
  /** Limpia el formulario al guardar (desactívalo en formularios de edición, que deben conservar los valores). */
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form
      ref={ref}
      className={className}
      // React 19 vacía el formulario tras cada <form action>; se envía a mano para conservar
      // lo escrito cuando hay un error de validación y limpiar solo cuando se guarda.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      <Notice error={state?.error} />
      <Notice msg={state?.ok ? { ok: true, text: successMessage } : null} />
      <div>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Guardando…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
