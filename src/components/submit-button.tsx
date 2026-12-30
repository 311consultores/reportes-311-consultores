"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

/** Botón de envío para formularios con acción de servidor: se desactiva y muestra «Procesando…» mientras trabaja (evita el doble clic). */
export function SubmitButton({ children, className = "btn", pendingLabel = "Procesando…", ...rest }: { children: React.ReactNode; className?: string; pendingLabel?: string } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type" | "className">) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={cn(className)} disabled={pending || rest.disabled} aria-busy={pending} {...rest}>
      {pending ? pendingLabel : children}
    </button>
  );
}
