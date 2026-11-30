import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import CadreJeu from "@/components/jeux/CadreJeu";
import { config } from "@/lib/config";
import { fiche } from "@/lib/jeux/catalogue";

export const dynamic = "force-dynamic";

// Essai gratuit sans compte (mode Studio) : autorisé seulement après /studio/essai/<jeu>.
export default async function EssaiJeu({ params }: { params: Promise<{ jeu: string }> }) {
  const { jeu } = await params;
  const f = fiche(jeu);
  if (!config.studio || !f || f.troisD) notFound();
  if ((await cookies()).get("kw_essai")?.value !== jeu) redirect(`/studio/essai/${jeu}`);
  return <CadreJeu id={jeu} recordInitial={0} donneesInitiales={{}} />;
}
