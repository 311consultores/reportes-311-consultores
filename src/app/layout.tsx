import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { DialogProvider } from "@/components/dialogs";
import { Toaster } from "@/components/toaster";
import { prisma } from "@/lib/prisma";
import { TEXT_SIZE_KEY } from "@/lib/text-size";

export const metadata: Metadata = {
  title: "Portal de Operaciones",
  description: "Portal de Operaciones de 311 CONSULTORES",
  applicationName: "Portal 311",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Portal 311", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Cliente: siempre claro. Editor/Admin: automático según el sistema hasta que elijan un modo con el botón.
  const user = await getCurrentUser();
  const theme = user?.role === "CLIENTE" ? "light" : (user?.theme ?? undefined);

  const large = user && user.role !== "CLIENTE" ? (await prisma.appSetting.findUnique({ where: { key: TEXT_SIZE_KEY(user.id) } }))?.value === "large" : false;

  return (
    <html lang="es" data-theme={theme} data-text={large ? "large" : undefined}>
      <body>
        <DialogProvider>{children}</DialogProvider>
        <Toaster />
      </body>
    </html>
  );
}
