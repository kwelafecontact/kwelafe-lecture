// Kwélafé Studio, refonte de décembre 2026 : les affiches en haute définition.
// Chaque affiche montre le vrai jeu, capturé en pleine partie (28-29/12/2026), sans menu ni score.
// Trois fichiers par jeu dans public/studio/v3 : <id>-f.webp (grande), <id>-c.webp (carte), <id>-t.webp (écran titre).

/** Les jeux qui ont leurs affiches v3. Un jeu absent de cette liste retombe sur sa vignette habituelle. */
export const AFFICHES_V3 = new Set([
  "2048-pei", "bichik-rush-v2", "blocs-de-kaz", "bouclier-volcan-v2", "cascade-pei-v2",
  "coulee-de-lave", "defrichage-pei", "fusion-pei", "kar-pei", "kass-koko-v2",
  "kel-fri-sa", "koup-kann-v2", "koup-koup", "let-melanze", "mariaz-la-vanille-v2",
  "match3-pei", "memory-faune-pei", "memory-pei", "pete-petard-v3", "pourquoi-enfants",
  "puzzle-pei", "rekolt-la", "route-littoral", "tap-tap-moustik", "zoizodoku",
]);

/** L'affiche d'un jeu : t = carte des rayons, f = grande image (une, fiche), a = écran titre. */
export function afficheV3(id: string, taille: "c" | "f" | "t" = "c"): string | null {
  const nom = id.replace("3d:", "");
  return AFFICHES_V3.has(nom) ? `/studio/v3/${nom}-${taille}.webp` : null;
}

/** Jeux en réalisation qui n'avaient aucune image : capture d'une vraie partie (29/12/2026), dans public/studio/v3/chantier. */
export const VISUELS_CHANTIER = new Set([
  "atelier-cuisine-pei", "baleines-de-saint-gilles", "bonbons-coco", "canyoning-trou-de-fer", "cyclone-alerte",
  "ecailler-poisson", "jus-de-canne", "koup-pilon", "marche-forain", "mo-du-jour",
  "moringue-battle", "parapente-saint-leu", "peche-au-gros", "rougail-master", "safari-endemique",
  "sirandane-duel", "ti-train-lontan", "tisaneur", "traversee-gr-r2", "usine-de-canne",
  "vanille-de-bourbon", "zistoir-dominos",
]);
export const visuelChantier = (id: string): string | null => (VISUELS_CHANTIER.has(id) ? `/studio/v3/chantier/${id}.webp` : null);
