import Link from "next/link";
import type { ReactNode } from "react";

type Action = { href: string; label: string };

/** Pantalla o lista vacía: dice qué pasó y qué hacer, con el botón correspondiente. */
export function EmptyState({ title, hint, action, className = "" }: { title: string; hint?: ReactNode; action?: Action; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-1.5 px-4 py-8 text-center ${className}`}>
      <p className="font-medium text-zinc-700 dark:text-zinc-200">{title}</p>
      {hint && <p className="meta max-w-md">{hint}</p>}
      {action && <Link href={action.href} className="btn-outline mt-2">{action.label}</Link>}
    </div>
  );
}

/** Renglón de tabla vacía con el mismo mensaje y botón. */
export function EmptyRow({ colSpan, ...rest }: { colSpan: number; title: string; hint?: ReactNode; action?: Action }) {
  return (
    <tr>
      <td colSpan={colSpan} className="td p-0"><EmptyState {...rest} /></td>
    </tr>
  );
}
