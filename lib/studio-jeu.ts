import { CATALOGUE } from "@/lib/jeux/catalogue";
import { JEUX_3D, JEUX_3D_LISTE } from "@/lib/jeux/jeux3d";
import { jeuPublie } from "@/lib/jeux/publies";
import { DERNIERE_FUSION } from "@/lib/jeux/derniere-fusion";
import { ficheStudio, imageStudio, aCaptures } from "@/lib/studio-fiches";
import { visuelChantier } from "@/lib/studio-v3";
import { CATEGORIES_STUDIO, JEUX_STUDIO } from "@/lib/studio";

export type JeuStudio = { id: string; titre: string; accroche: string; lien: string; image: string | null; fond: string; troisD: boolean; verrouille: boolean };

/** Un jeu de Studio à partir de son identifiant (avec ou sans « 3d: »). Les jeux pas terminés sont renvoyés avec verrouille = true. */
export function jeuStudio(id: string, admin = false): JeuStudio | null {
  const nom = id.replace("3d:", "");
  const f = ficheStudio(id);
  // Sans fiche rédigée, l'identifiant « 3d: » dit s'il s'agit d'un jeu 3D ; sinon on cherche dans les deux listes.
  const troisD = f ? !!f.troisD : id.startsWith("3d:") || (!CATALOGUE.some((x) => x.id === nom) && JEUX_3D.some((x) => x.id === nom));
  const j = troisD ? JEUX_3D.find((x) => x.id === nom) : CATALOGUE.find((x) => x.id === nom);
  if (!j) return null;
  const image = aCaptures(nom) ? imageStudio(nom, f!.vedette) : (j as { image?: string }).image || visuelChantier(nom);
  return { id: nom, titre: j.titre, accroche: j.accroche, lien: troisD ? `/jeux/3d/${nom}` : `/jeux/${nom}`, image, fond: j.fond, troisD, verrouille: !admin && !jeuPublie(nom, troisD) };
}

/** Le titre d'un jeu seulement s'il est ouvert au public : un jeu encore en chantier ne doit jamais
 *  apparaître dans un profil, un bilan ou une recommandation (décision du 9/12/2026). */
export function titreOuvert(id: string): string | null {
  const j = jeuStudio(id, false);
  return j && !j.verrouille ? j.titre : null;
}

/** Catégories (sans le « 3d: ») où figure un jeu. */
export const categoriesDe = (nom: string) => CATEGORIES_STUDIO.filter((c) => c.jeux.some((x) => x.replace("3d:", "") === nom));

/** Les jeux mis en avant sur l'accueil. */
export const VEDETTES_STUDIO = ["pete-petard-v3", "mariaz-la-vanille-v2", "koup-koup"]; // Nouvel an, M. Edmond Albius, Koup Koup 2 foi (demande du 1/12/2026)

/** Pour l'éditeur : tous les jeux du code (2D et 3D) qui ne sont dans aucune catégorie de Studio. */
export function jeuxHorsCategories(): JeuStudio[] {
  const deja = new Set(JEUX_STUDIO.map((x) => x.replace("3d:", "") + (x.startsWith("3d:") ? "#3d" : "")));
  const ids = [
    ...CATALOGUE.map((j) => j.id).filter((id) => !deja.has(id)),
    ...JEUX_3D_LISTE.map((j) => `3d:${j.id}`).filter((id) => !deja.has(id.replace("3d:", "") + "#3d")),
  ];
  return ids.map((id) => jeuStudio(id, true)).filter((j): j is JeuStudio => !!j);
}

export type JeuEnCours = JeuStudio & { fusion: string | null; pr: number | null };

/** Pour l'éditeur : les jeux pas encore ouverts au public (donc encore en chantier), le plus récemment fusionné d'abord. */
export function jeuxEnCours(): JeuEnCours[] {
  const cles = [
    ...JEUX_3D_LISTE.map((j) => `3d:${j.id}`),
    ...CATALOGUE.map((j) => j.id),
  ];
  return cles
    .filter((cle) => !jeuPublie(cle.replace("3d:", ""), cle.startsWith("3d:")))
    .map((cle): JeuEnCours | null => {
      const j = jeuStudio(cle, true);
      const f = DERNIERE_FUSION[cle];
      return j ? { ...j, fusion: f?.date ?? null, pr: f?.pr ?? null } : null;
    })
    .filter((j): j is JeuEnCours => !!j)
    .sort((a, b) => (b.fusion ?? "").localeCompare(a.fusion ?? ""));
}
