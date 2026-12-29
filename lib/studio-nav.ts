// Kwélafé Studio : où mène « Retour » sur chaque page, et quelles pages appartiennent à Studio (29/12/2026).
// Fichier sans dépendance : lu par l'interface et par les tests. worker-jeux.js applique la même liste en ligne.

/** Un jeu ouvert en plein écran : /jeux/3d/<jeu> ou /jeux/<jeu 2D>. Les autres pages de /jeux sont des pages ordinaires. */
const PAGES_JEUX = new Set(["quiz", "famille", "devine-vite", "album", "tour-ile", "ma-kaz", "ile", "mots-fleches", "nout-leritaz"]);
export function enPleinJeu(chemin: string): boolean {
  const m = chemin.match(/^\/jeux\/([^/]+)(?:\/([^/]+))?/);
  return !!m && (m[1] === "3d" ? !!m[2] : !PAGES_JEUX.has(m[1]));
}

/** La page du dessus. Toujours une page de Studio, jamais l'historique du navigateur : on sait où on va. */
export function retourStudio(chemin: string): string {
  if (/^\/studio\/(badges|carnet|parent|defis|famille|avis)/.test(chemin)) return "/studio/profil";
  if (/^\/studio\/editeur\/./.test(chemin)) return "/studio/editeur";
  if (/^\/jeux\/famille\/./.test(chemin) || chemin === "/jeux/devine-vite") return "/jeux/famille";
  if (/^\/(cgu|confidentialite|mentions-legales|admin-studio)/.test(chemin)) return "/studio/reglages";
  return "/studio";
}

/** L'onglet allumé dans la barre du bas. */
export function ongletStudio(chemin: string): "jouer" | "espace" | "reglages" {
  if (/^\/studio\/(profil|badges|carnet|parent|defis|famille|avis)|^\/jeux\/(album|tour-ile|ma-kaz|ile)/.test(chemin)) return "espace";
  if (/^\/studio\/(reglages|editeur)|^\/(cgu|confidentialite|mentions-legales|admin-studio)/.test(chemin)) return "reglages";
  return "jouer";
}
