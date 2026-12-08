import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
import { CATEGORIES_STUDIO } from "@/lib/studio";
import { jeuStudio, type JeuStudio } from "@/lib/studio-jeu";
import { SCENE_DEFAUT, COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import IcoV2 from "@/components/v2/IcoV2";
import { Scene } from "@/components/v2/Scene";
import CadreV2 from "@/components/studio/CadreV2";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const c = CATEGORIES_STUDIO.find((x) => x.id === cat);
  return { title: c ? `${c.titre} · Kwélafé Studio` : "Jeux · Kwélafé Studio" };
}

const TEINTES = [COULEURS.vert, COULEURS.lagon, COULEURS.prune, COULEURS.ocre];

export default async function CategorieStudio({ params }: { params: Promise<{ cat: string }> }) {
  if (!config.studio) redirect("/jeux");
  const { cat } = await params;
  const i = CATEGORIES_STUDIO.findIndex((x) => x.id === cat);
  if (i < 0) notFound();
  const c = CATEGORIES_STUDIO[i];
  const session = await lireSession();
  const admin = !!session?.admin;
  const jeux = c.jeux.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && !j.verrouille);
  const image = jeux.find((j) => j.image)?.image || SCENE_DEFAUT.image;

  return (
    <CadreV2>
      <Entete titre={c.titre} retour="/studio" accueil="/studio" monEspace="/studio/profil" portail="Jeux" />
      <div className="v2-bandeau">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" width={820} height={132} />
      </div>
      <p style={{ textAlign: "center", fontSize: 13.5, color: "var(--v2-doux)", margin: "6px 26px 0" }}>{c.accroche}</p>
      <div className="v2-scenes v2-anime">
        {jeux.map((j) => (
          <Scene key={j.id} href={`/studio/jeu/${j.id}`} nom={j.titre} image={j.image || SCENE_DEFAUT.image} couleur={TEINTES[i % TEINTES.length]} />
        ))}
      </div>
      {jeux.length === 0 && <div className="v2-encadre"><p>Les jeux de cette catégorie arrivent bientôt.</p></div>}
      <div style={{ textAlign: "center", margin: "22px 16px 10px" }}>
        <Link href="/studio" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>
          <IcoV2 n="retour" t={14} c="#18432d" />Tous les jeux
        </Link>
      </div>
    </CadreV2>
  );
}
