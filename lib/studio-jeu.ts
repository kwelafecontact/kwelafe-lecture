import { CATALOGUE } from "@/lib/jeux/catalogue";
import { JEUX_3D } from "@/lib/jeux/jeux3d";
import { jeuPublie } from "@/lib/jeux/publies";
import { ficheStudio, imageStudio, aCaptures } from "@/lib/studio-fiches";
import { CATEGORIES_STUDIO } from "@/lib/studio";

export type JeuStudio = { id: string; titre: string; accroche: string; lien: string; image: string | null; fond: string; troisD: boolean; verrouille: boolean };

/** Un jeu de Studio à partir de son identifiant (avec ou sans « 3d: »). Les jeux pas terminés sont renvoyés avec verrouille = true. */
export function jeuStudio(id: string, _admin = false): JeuStudio | null {
  const nom = id.replace("3d:", "");
  const f = ficheStudio(id);
  // Sans fiche rédigée, l'identifiant « 3d: » dit s'il s'agit d'un jeu 3D ; sinon on cherche dans les deux listes.
  const troisD = f ? !!f.troisD : id.startsWith("3d:") || (!CATALOGUE.some((x) => x.id === nom) && JEUX_3D.some((x) => x.id === nom));
  const j = troisD ? JEUX_3D.find((x) => x.id === nom) : CATALOGUE.find((x) => x.id === nom);
  if (!j) return null;
  const image = aCaptures(nom) ? imageStudio(nom, f!.vedette) : (j as { image?: string }).image || null;
  return { id: nom, titre: j.titre, accroche: j.accroche, lien: troisD ? `/jeux/3d/${nom}` : `/jeux/${nom}`, image, fond: j.fond, troisD, verrouille: !jeuPublie(nom, troisD) };
}

/** Catégories (sans le « 3d: ») où figure un jeu. */
export const categoriesDe = (nom: string) => CATEGORIES_STUDIO.filter((c) => c.jeux.some((x) => x.replace("3d:", "") === nom));

/** Les jeux mis en avant sur l'accueil. */
export const VEDETTES_STUDIO = ["pete-petard-v3", "mariaz-la-vanille-v2", "koup-koup"]; // Nouvel an, M. Edmond Albius, Koup Koup 2 foi (demande du 1/12/2026)
