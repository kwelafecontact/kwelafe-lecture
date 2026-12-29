// Kwélafé Studio est une app à part (29/12/2026) : les pages de Kwélafé Lecture, qui vivent dans le même dépôt,
// ne s'ouvrent pas à l'adresse de Studio. Lu par worker-jeux.js, vérifié par tests/studio-a-part.test.ts.
const LECTURE = new Set([
  "admin", "age", "apprendre", "c", "catalogue", "classe", "compte", "decouvrir", "ecole", "enfants", "etablissement",
  "gratuit", "lire", "livre", "livres", "mes-livres-hors-ligne", "noel", "nouveau", "parents", "portails",
  "premiere-page", "recherche", "reglages", "savoirs", "tableau-blanc", "test", "univers",
]);
/** Vrai si ce chemin est une page de Kwélafé Lecture. */
export const pageDeLecture = (chemin) => LECTURE.has(chemin.split("/")[1] || "");
