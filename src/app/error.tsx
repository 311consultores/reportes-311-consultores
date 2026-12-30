"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-md space-y-4 text-center">
        <h1 className="text-xl font-semibold tracking-tight">Algo salió mal</h1>
        <p className="meta">Esta pantalla no se pudo cargar. Pulsa «Reintentar»; si sigue igual, revisa tu conexión a internet o recarga la página. Si el problema continúa, avisa al Administrador y menciona la referencia de abajo.</p>
        {error.digest && <p className="meta">Referencia: {error.digest}</p>}
        <button className="btn" onClick={reset}>Reintentar</button>
      </div>
    </main>
  );
}
