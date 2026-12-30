import { notFound, redirect } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { config } from "@/lib/config";
import { modeAcces } from "@/lib/jeux/gratuits";
import { jeuGratuitDuJour } from "@/lib/studio-defis";
import { jeuPublie } from "@/lib/jeux/publies";
import { peutJouer } from "@/lib/pass-studio";
import { jeu3d } from "@/lib/jeux/jeux3d";
import CadreJeu3D from "@/components/jeux/CadreJeu3D";

export const dynamic = "force-dynamic";

// Jeux 3D « Jeux péi » : le jeu (fichiers statiques de public/jeux-3d) s'ouvre en plein écran.
export default async function PageJeu3D({ params }: { params: Promise<{ jeu: string }> }) {
  const { jeu } = await params;
  const j = jeu3d(jeu);
  if (!j) notFound();
  const { session, abonne } = await contexte({ suite: `/jeux/3d/${jeu}` });
  if (!session.admin && !jeuPublie(j.id, true)) redirect("/studio");
  const acces = modeAcces(j.id, true, { abonne, admin: !!session.admin, demo: !!config.demo, studio: config.studio, jeuDuJour: jeuGratuitDuJour() });
  if (acces === "ferme") redirect("/studio");
  if (!(await peutJouer(session, j.id))) redirect(`/studio/jeu/${j.id}`);
  return <CadreJeu3D src={`/jeux-3d/${j.id}/index.html`} titre={j.titre} jeu={j.id} essai={acces === "essai"} />;
}
