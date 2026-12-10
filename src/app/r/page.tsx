import { getLogo311Key } from "@/lib/branding";
import { PortalBrand } from "@/components/portal-brand";
import { CodeForm } from "./code-form";

export default async function CodePage() {
  const hasLogo = !!(await getLogo311Key().catch(() => null));
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm space-y-6 p-8">
        <div className="space-y-3 text-center">
          <PortalBrand hasLogo={hasLogo} />
          <h1 className="text-xl font-semibold tracking-tight">Revisa tus publicaciones</h1>
          <p className="meta">Escribe el código de 4 números que te mandamos para abrir tu revisión.</p>
        </div>
        <CodeForm />
      </div>
    </main>
  );
}
