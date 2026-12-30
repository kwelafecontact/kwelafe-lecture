import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
import { CATEGORIES_STUDIO, JEUX_STUDIO, PAGES_JEUX_STUDIO } from "@/lib/studio";
import { jeuStudio, jeuxEnCours, VEDETTES_STUDIO, type JeuStudio } from "@/lib/studio-jeu";
import { aLePass } from "@/lib/pass-studio";
import { PASS, jeuDuPass } from "@/lib/studio-prix";
import { afficheV3 } from "@/lib/studio-v3";
import AccueilV3, { type JeuV3 } from "@/components/studio/AccueilV3";
import BienvenueInstallee from "@/components/studio/BienvenueInstallee";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jouer · Kwélafé Studio" };

/** Accueil de Kwélafé Studio, refonte de décembre 2026 (lot 1) :
 *  grande affiche à faire glisser, rayons en couleurs de l'île, vraies images des jeux. */
export default async function AccueilStudio({ searchParams }: { searchParams: Promise<{ apercu?: string }> }) {
  // Hors du mode Studio cette page n'existe pas : les jeux de Kwélafé sont sur /jeux
  if (!config.studio) redirect("/jeux");
  const session = await lireSession();
  const admin = !!session?.admin;

  // Le Pass : affiché quand la vente est ouverte, ou à l'éditeur qui demande l'aperçu (?apercu=1)
  const apercu = admin && (await searchParams).apercu === "1";
  const vente = config.studioVente || apercu;
  const possede = vente && !apercu && (await aLePass(session));
  const etiquette = (id: string) => (vente && !possede ? { etiquette: jeuDuPass(id) ? "Pass" as const : "Gratuit" as const } : {});

  const enV3 = (j: JeuStudio): JeuV3 => ({
    id: j.id, titre: j.titre, accroche: j.accroche, ...etiquette(j.id),
    carte: afficheV3(j.id, "c") || j.image, grande: afficheV3(j.id, "f") || j.image,
  });
  const ouverts = (ids: string[]) =>
    ids.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && !j.verrouille);

  const unes = ouverts(VEDETTES_STUDIO).map(enV3);
  const rayons = CATEGORIES_STUDIO.map((c) => ({
    id: c.id, titre: c.titre, accroche: c.accroche,
    jeux: (() => {
      // Le premier jeu garde la grande affiche ; les jeux qui ont leur propre page viennent juste après.
      const [tete, ...suite] = ouverts(c.jeux).map(enV3);
      const pages = PAGES_JEUX_STUDIO.filter((p) => p.rayon === c.id).map((p): JeuV3 => ({ id: p.id, titre: p.titre, accroche: p.accroche, lien: p.lien, carte: p.image, grande: null, ...etiquette(p.id) }));
      return [...(tete ? [tete] : []), ...pages, ...suite];
    })(),
  })).filter((r) => r.jeux.length > 0)
    // Charte : une bande bleu nuit, une bande jaune, et ainsi de suite
    .map((r, i) => ({ ...r, ton: (i % 2 ? "jaune" : "nuit") as "jaune" | "nuit" }));
  const bientot = JEUX_STUDIO
    .map((id) => jeuStudio(id, false))
    .filter((j): j is JeuStudio => !!j && j.verrouille)
    .map((j) => j.titre);
  const tousIds = new Set(rayons.flatMap((r) => r.jeux.map((j) => j.id)));
  const total = tousIds.size;
  const grands = [...tousIds].filter(jeuDuPass).length;
  const offre = vente ? { prix: PASS.prix, gratuits: total - grands, grands, possede, suffixe: apercu ? "?apercu=1" : "" } : null;
  const chantier = admin ? jeuxEnCours().map((j) => ({ id: j.id, titre: j.titre, fusion: j.fusion, image: afficheV3(j.id, "c") || j.image })) : [];

  return (
    <>
      {!session && <BienvenueInstallee />}
      <AccueilV3 unes={unes} rayons={rayons} bientot={bientot} total={total} admin={admin} chantier={chantier} offre={offre} />
    </>
  );
}
