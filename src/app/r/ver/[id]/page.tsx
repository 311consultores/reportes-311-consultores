import { redirect } from "next/navigation";
import { getPass } from "@/lib/review-access";
import { loadReviewData } from "@/lib/review-data";
import { getHelpWhatsapp } from "@/lib/review-help";
import { ReviewViewerV2 } from "@/app/(app)/revisiones/[id]/review-viewer-v2";

export const dynamic = "force-dynamic";

/** La revisión del cliente (sin usuario): se abre con el pase que da el código o el enlace directo. */
export default async function PublicReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pass = await getPass(id);
  if (!pass) redirect("/r");
  const loaded = await loadReviewData({ id, status: { not: "BORRADOR" } }, "CLIENT");
  if (!loaded) redirect("/r");
  return <ReviewViewerV2 data={loaded.data} meId="cliente" reviewerName={pass.name} whatsapp={await getHelpWhatsapp(`Hola, tengo una duda con mi revisión «${loaded.data.title}».`)} />;
}
