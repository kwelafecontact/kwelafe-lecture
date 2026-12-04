// Met à jour lib/jeux/derniere-fusion.ts : pour chaque jeu, la date de la dernière fusion (commit de main) qui l'a touché.
// Sert à classer la section « Jeux en cours de réalisation » de l'accueil Studio (administrateurs) : le plus récent en premier.
// À relancer après des fusions : node scripts/derniere-fusion-jeux.mjs   (git avec un historique d'au moins quelques centaines de commits)
import { execSync } from "node:child_process";
import fs from "node:fs";

const ids = (f) => [...fs.readFileSync(f, "utf8").matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]);
const jeux = [...ids("lib/jeux/jeux3d.ts").map((i) => ({ cle: `3d:${i}`, id: i, d: true })), ...ids("lib/jeux/catalogue.ts").map((i) => ({ cle: i, id: i, d: false }))];

const brut = execSync('git log --name-only --format="@@%H|%cI|%s"', { encoding: "utf8", maxBuffer: 1 << 28 });
const commits = brut.split("@@").filter(Boolean).map((b) => {
  const [t, ...f] = b.split("\n");
  const [h, date, ...s] = t.split("|");
  return { date, titre: s.join("|"), fichiers: f.filter(Boolean) };
}).filter((c) => c.fichiers.length <= 60); // on ignore les commits en vrac qui touchent tout le catalogue

const sortie = {};
for (const j of jeux) {
  const re = j.d ? new RegExp(`(^|/)jeux-3d/${j.id}/|(^|/)${j.id}(/|\\.)`) : new RegExp(`(^|/)${j.id}(/|\\.)`);
  for (const c of commits) { // du plus récent au plus ancien
    if (c.fichiers.some((f) => re.test(f) && (j.d || !/jeux-3d\//.test(f)))) {
      const pr = (c.titre.match(/\(#(\d+)\)\s*$/) || [])[1];
      sortie[j.cle] = { date: c.date, pr: pr ? Number(pr) : null };
      break;
    }
  }
}
const lignes = Object.entries(sortie).sort((a, b) => b[1].date.localeCompare(a[1].date))
  .map(([k, v]) => `  "${k}": { date: "${v.date}", pr: ${v.pr} },`);
fs.writeFileSync("lib/jeux/derniere-fusion.ts",
`// Généré par scripts/derniere-fusion-jeux.mjs : dernière fusion dans main touchant chaque jeu (clé « 3d:id » pour les jeux 3D).
// Sert à classer « Jeux en cours de réalisation » dans Studio (administrateurs) : les plus récents d'abord.
export const DERNIERE_FUSION: Record<string, { date: string; pr: number | null }> = {
${lignes.join("\n")}
};
`);
console.log(`${lignes.length} jeux datés`);
