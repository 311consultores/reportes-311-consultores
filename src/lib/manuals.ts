/** Manuales de uso en PDF y quién puede descargarlos. */
export const MANUALS = [
  { id: "editor", file: "Manual-de-uso-311-Consultores.pdf", label: "Manual del Editor" },
  { id: "admin", file: "Manual-ADMINISTRADOR.pdf", label: "Manual del Administrador" },
  { id: "project", file: "Manual-PROJECT-311.pdf", label: "Manual de PROJECT 311" },
] as const;

export function manualsFor(role: string) {
  const ids: string[] = role === "ADMIN" ? ["admin", "editor"] : role === "EDITOR" ? ["editor"] : role === "PROJECT_311" ? ["project"] : [];
  return MANUALS.filter((m) => ids.includes(m.id));
}
