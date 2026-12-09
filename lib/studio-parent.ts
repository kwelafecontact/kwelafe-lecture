// Espace parent de Kwélafé Studio : ce que le compte a joué et découvert, sans classement ni comparaison.
// Le temps passé n'est pas mesuré : on montre les parties jouées et les jours de jeu.
import { tous } from "./cf";
import { jourRun } from "./activite";
import { bilanStudio } from "./studio-profil";
import { FICHES, COLLECTIONS, reste } from "./studio-carnet-donnees";
import { BADGES } from "./studio-badges";
import { titreOuvert } from "./studio-jeu";
import { JEUX_STUDIO } from "./studio";
import { totalDefisReussis } from "./studio-defis";

export async function bilanParent(cid: string) {
  const b = await bilanStudio(cid);
  const jours = Array.from({ length: 7 }, (_, i) => jourRun(i - 6));
  const lignes = await tous<{ jour: string; parties: number }>("SELECT jour, SUM(parties) AS parties FROM activite_jeux WHERE client_id = ? AND jour >= ? GROUP BY jour", cid, jours[0]);
  const parJour = jours.map((j) => ({ jour: j, parties: lignes.find((l) => l.jour === j)?.parties || 0 }));
  const parJeu = b.stats.parJeu;
  // Jeux ouverts au public seulement : un jeu en chantier n'est ni compté ni recommandé.
  const ouverts = JEUX_STUDIO.filter((j) => titreOuvert(j) !== null).map((j) => j.replace("3d:", "")).filter((j, i, a) => a.indexOf(j) === i);
  const utilises = ouverts
    .map((j) => ({ id: j, titre: titreOuvert(j) || j, parties: parJeu[j] || 0 })).filter((j) => j.parties > 0).sort((a, c) => c.parties - a.parties);

  // Recommandations : la collection la moins avancée, et le jeu qui débloque sa prochaine fiche
  const recos: string[] = [];
  const manquantes = COLLECTIONS.map((c) => ({ c, fs: FICHES.filter((f) => f.collection === c.id) }))
    .map(({ c, fs }) => ({ c, reste: fs.filter((f) => reste(f, parJeu, b.stats.total) > 0), total: fs.length }))
    .filter((x) => x.reste.length > 0).sort((a, c) => c.reste.length / c.total - a.reste.length / a.total);
  for (const m of manquantes.slice(0, 2)) {
    const f = m.reste[0];
    const jeu = f.jeu === "*" ? null : titreOuvert(f.jeu);
    recos.push(jeu ? `Pour découvrir « ${m.c.titre} », essayer ${jeu}.` : `Pour compléter « ${m.c.titre} », jouer à quelques parties de plus.`);
  }
  const jamais = ouverts.find((j) => !(parJeu[j] > 0));
  if (jamais) recos.push(`Un jeu pas encore essayé : ${titreOuvert(jamais)}.`);
  if (b.parties >= 1 && utilises.length === 1) recos.push("Varier les jeux aide à découvrir plus de notions : essayer un autre jeu cette semaine.");

  return {
    parJour, utilises, recos,
    joursJoues: parJour.filter((j) => j.parties > 0).length,
    partiesSemaine: parJour.reduce((a, j) => a + j.parties, 0),
    badges: BADGES.filter((x) => b.badges.includes(x.id)).map((x) => x.nom),
    notions: FICHES.filter((f) => b.fiches.includes(f.id)).map((f) => f.titre),
    collections: b.collections, defis: await totalDefisReussis(cid), niveau: b.niveau,
  };
}
