import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tu revisión | 311 Consultores", robots: { index: false, follow: false } };

/** Zona pública para los clientes: entran con el código de su revisión, sin usuario ni contraseña. Siempre en modo claro. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.setAttribute("data-theme","light")` }} />
      {children}
    </>
  );
}
