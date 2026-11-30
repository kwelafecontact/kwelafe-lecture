import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import CadreJeu3D from "@/components/jeux/CadreJeu3D";
import { config } from "@/lib/config";
import { jeu3d } from "@/lib/jeux/jeux3d";

export const dynamic = "force-dynamic";

export default async function EssaiJeu3D({ params }: { params: Promise<{ jeu: string }> }) {
  const { jeu } = await params;
  const j = jeu3d(jeu);
  if (!config.studio || !j) notFound();
  if ((await cookies()).get("kw_essai")?.value !== `3d:${j.id}`) redirect(`/studio/essai/${encodeURIComponent("3d:" + j.id)}`);
  return <CadreJeu3D src={`/jeux-3d/${j.id}/index.html`} titre={j.titre} />;
}
