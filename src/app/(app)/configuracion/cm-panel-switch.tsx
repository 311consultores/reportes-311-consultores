"use client";

import { useState, useTransition } from "react";
import { saveCmPanelUsers } from "@/app/actions/settings";

type Person = { id: string; name: string; role: string };
const ROLE: Record<string, string> = { ADMIN: "Administrador", EDITOR: "Editor", PROJECT_311: "PROJECT 311", TEAM_311: "TEAM 311" };

/** Interruptor del piloto por persona: quién usa el nuevo panel del Content Manager. */
export function CmPanelSwitch({ people, initial }: { people: Person[]; initial: string[] }) {
  const [on, setOn] = useState<string[]>(initial);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const toggle = (id: string) => setOn((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-black/5 rounded-xl border border-black/5 dark:divide-white/10 dark:border-white/10">
        {people.map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[#007AFF]" checked={on.includes(p.id)} onChange={() => toggle(p.id)} />
              <span className="flex-1 font-medium">{p.name}</span>
              <span className="text-xs text-zinc-500">{ROLE[p.role] ?? p.role}</span>
            </label>
          </li>
        ))}
        {people.length === 0 && <li className="px-3 py-3 text-sm text-zinc-500">No hay personas del equipo activas.</li>}
      </ul>
      <div className="flex items-center gap-3">
        <button type="button" className="btn" disabled={pending} onClick={() => start(async () => {
          const r = await saveCmPanelUsers(on);
          setMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: "Piloto guardado" });
        })}>{pending ? "Guardando…" : "Guardar"}</button>
        {msg && <span className={msg.ok ? "text-sm text-[#248A3D]" : "text-sm text-destructive"}>{msg.text}</span>}
      </div>
    </div>
  );
}
