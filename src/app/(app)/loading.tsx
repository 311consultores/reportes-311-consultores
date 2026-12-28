/** Esqueleto que se ve mientras se abre cualquier pantalla (en lugar de una pantalla en blanco). */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="h-8 w-56 rounded-xl bg-black/10 dark:bg-white/10" />
      <div className="flex gap-2">
        <div className="h-9 w-28 rounded-xl bg-black/5 dark:bg-white/10" />
        <div className="h-9 w-28 rounded-xl bg-black/5 dark:bg-white/10" />
        <div className="h-9 w-28 rounded-xl bg-black/5 dark:bg-white/10" />
      </div>
      <div className="card space-y-3 p-0">
        <div className="h-11 rounded-t-2xl bg-black/5 dark:bg-white/5" />
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="mx-5 flex items-center gap-4 py-2">
            <div className="h-4 w-24 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-4 flex-1 rounded bg-black/5 dark:bg-white/10" />
            <div className="h-4 w-20 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-6 w-20 rounded-full bg-black/5 dark:bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
