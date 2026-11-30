import { CATALOGUE } from "@/lib/jeux/catalogue";
import { JEUX_3D } from "@/lib/jeux/jeux3d";
import { jeuPublie } from "@/lib/jeux/publies";
import { ficheStudio, imageStudio } from "@/lib/studio-fiches";
import { CATEGORIES_STUDIO } from "@/lib/studio";

export type JeuStudio = { id: string; titre: string; accroche: string; lien: string; image: string; troisD: boolean };

/** Un jeu de Studio à partir de son identifiant (avec ou sans « 3d: »), ou null s'il n'est pas publié. */
export function jeuStudio(id: string, admin = false): JeuStudio | null {
  const f = ficheStudio(id);
  if (!f) return null;
  const nom = id.replace("3d:", "");
  const j = f.troisD ? JEUX_3D.find((x) => x.id === nom) : CATALOGUE.find((x) => x.id === nom);
  if (!j || !(admin || jeuPublie(nom, !!f.troisD))) return null;
  return { id: nom, titre: j.titre, accroche: j.accroche, lien: f.troisD ? `/jeux/3d/${nom}` : `/jeux/${nom}`, image: imageStudio(nom, f.vedette), troisD: !!f.troisD };
}

/** Catégories (sans le « 3d: ») où figure un jeu. */
export const categoriesDe = (nom: string) => CATEGORIES_STUDIO.filter((c) => c.jeux.some((x) => x.replace("3d:", "") === nom));

/** Les jeux mis en avant sur l'accueil. */
export const VEDETTES_STUDIO = ["pete-petard-v3", "zardin-pei", "mariaz-la-vanille-v2", "koup-koup", "oussa-i-le"];
