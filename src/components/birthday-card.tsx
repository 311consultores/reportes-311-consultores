"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MessageCirclePlus, Trash2, X } from "lucide-react";
import { deleteBirthdayMessage, leaveBirthdayMessage } from "@/app/actions/birthday";

type Msg = { id: string; body: string; mine: boolean; fromName: string; avatar: ReactNode };

/** Tarjeta de cumpleaños con felicitación, mensajes del equipo y botón para dejar uno (menos a quien cumple años). */
export function BirthdayCard({ dayKey, personId, firstName, isMe, avatar, messages }: { dayKey: string; personId: string; firstName: string; isMe: boolean; avatar: ReactNode; messages: Msg[] }) {
  const router = useRouter();
  const [hidden, setHidden] = useState(true); // se decide al montar: la persona puede cerrarlo y no vuelve a salir ese día
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const key = `bday-${dayKey}`;

  useEffect(() => {
    let closed = false;
    try { closed = localStorage.getItem(key) === "1"; } catch { /* sin almacenamiento */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHidden(closed);
  }, [key]);
  if (hidden) return null;

  async function send() {
    setBusy(true); setErr(undefined);
    const r = await leaveBirthdayMessage(personId, text);
    setBusy(false);
    if (r.error) return setErr(r.error);
    setText(""); setWriting(false); router.refresh();
  }

  return (
    <section className="bday relative overflow-hidden rounded-3xl p-5 text-white shadow-[0_10px_40px_rgb(175,82,222,0.35)] sm:p-7" aria-label={`Cumpleaños de ${firstName}`}>
      <button type="button" aria-label="Cerrar" onClick={() => { try { localStorage.setItem(key, "1"); } catch { /* */ } setHidden(true); }} className="absolute right-3 top-3 rounded-full bg-black/20 p-1.5 hover:bg-black/30"><X size={16} /></button>
      <span aria-hidden className="bday-confetti pointer-events-none absolute inset-0 select-none text-2xl">
        <i style={{ left: "6%", animationDelay: "0s" }}>🎉</i><i style={{ left: "22%", animationDelay: "1.2s" }}>🎈</i><i style={{ left: "40%", animationDelay: "0.6s" }}>✨</i>
        <i style={{ left: "58%", animationDelay: "1.8s" }}>🎂</i><i style={{ left: "76%", animationDelay: "0.3s" }}>🎊</i><i style={{ left: "92%", animationDelay: "1.5s" }}>🎈</i>
      </span>
      <div className="relative flex flex-wrap items-center gap-5">
        <div className="shrink-0">{avatar}</div>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{isMe ? `¡Feliz cumpleaños, ${firstName}! 🎂` : `¡Hoy cumple años ${firstName}! 🎂`}</h2>
          <p className="mt-1 max-w-xl text-white/90">{isMe ? "Todo el equipo de 311 Consultores te desea un día increíble. ¡Gracias por ser parte de esta familia!" : `Todo el equipo de 311 Consultores le desea un día increíble. Déjale unas palabras para hacerle el día.`}</p>
          {!isMe && !writing && <button type="button" onClick={() => setWriting(true)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#8E3FC9] shadow hover:bg-white/90"><MessageCirclePlus size={16} /> Dejar un mensaje</button>}
        </div>
      </div>
      {writing && (
        <div className="relative mt-4 space-y-2 rounded-2xl bg-white/15 p-3 backdrop-blur">
          <label className="sr-only" htmlFor={`bm-${personId}`}>Tu mensaje</label>
          <textarea id={`bm-${personId}`} rows={3} maxLength={280} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Escríbele algo bonito a ${firstName}…`} className="w-full resize-none rounded-xl border-0 bg-white p-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400" />
          <div className="flex items-center justify-between gap-2 text-xs">
            <span>{text.length} / 280</span>
            <span className="flex gap-2">
              <button type="button" className="rounded-full bg-white/20 px-3 py-1.5 font-medium hover:bg-white/30" onClick={() => setWriting(false)}>Cancelar</button>
              <button type="button" disabled={busy || text.trim().length < 2} className="rounded-full bg-white px-4 py-1.5 font-semibold text-[#8E3FC9] disabled:opacity-60" onClick={send}>{busy ? "Enviando…" : "Enviar"}</button>
            </span>
          </div>
          {err && <p className="rounded-lg bg-black/25 px-2 py-1 text-xs">{err}</p>}
        </div>
      )}
      {messages.length > 0 && (
        <ul className="relative mt-4 grid gap-2 sm:grid-cols-2">
          {messages.map((m) => (
            <li key={m.id} className="rounded-2xl bg-white/90 p-3 text-sm text-zinc-800 shadow-sm">
              <p className="whitespace-pre-wrap">{m.body}</p>
              <p className="mt-2 flex items-center gap-2 text-xs text-zinc-500">{m.avatar}<span className="min-w-0 flex-1 truncate font-medium">{m.fromName}</span>
                {m.mine && <button type="button" aria-label="Borrar mi mensaje" className="rounded p-1 hover:bg-black/5" onClick={async () => { await deleteBirthdayMessage(m.id); router.refresh(); }}><Trash2 size={13} /></button>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
