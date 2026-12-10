// Copie un jeu du Studio (kwelafe-game-studio/jeux/<dossier>) dans public/jeux-3d/<dossier> et le place en tête de
// « Jeux en cours de réalisation » (vue éditeur) en le datant maintenant (heure de Paris).
// Usage : node scripts/publier-jeu-studio.mjs <dossier> [chemin-du-Studio]   (défaut : ../kwelafe-game-studio)
// Copie index.html, les kwelafe-fx*.js, sons/, kwfx-sons/, img/ et autres fichiers d'exécution ; pas la doc ni les aperçus.
// Garde la vignette.webp et les autres fichiers déjà présents. Déclarer le jeu dans lib/jeux/jeux3d.ts reste à faire s'il est nouveau.
import fs from "node:fs";
import path from "node:path";

const [dossier, studio = "../kwelafe-game-studio"] = process.argv.slice(2);
if (!dossier) { console.error("Usage : node scripts/publier-jeu-studio.mjs <dossier> [chemin-du-Studio]"); process.exit(1); }
const src = path.join(studio, "jeux", dossier), dst = path.join("public", "jeux-3d", dossier);
if (!fs.existsSync(path.join(src, "index.html"))) { console.error(`Introuvable : ${src}/index.html`); process.exit(1); }
const ignore = /^(LISEZ-MOI\.md|RAPPORT.*\.md|PROMPTS.*\.md|apercu.*\.jpg)$/;
fs.mkdirSync(dst, { recursive: true });
let n = 0;
const copier = (a, b) => {
  for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    if (ignore.test(e.name)) continue;
    const x = path.join(a, e.name), y = path.join(b, e.name);
    if (e.isDirectory()) { fs.mkdirSync(y, { recursive: true }); copier(x, y); } else { fs.copyFileSync(x, y); n++; }
  }
};
copier(src, dst);

const cle = `3d:${dossier}`;
const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(new Date()).replace(" ", "T") + ":00";
const dec = -new Date().toLocaleString("en", { timeZone: "Europe/Paris", timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)/)[1];
const fuseau = `${dec <= 0 ? "+" : "-"}${String(Math.abs(dec)).padStart(2, "0")}:00`;
const f = "lib/jeux/derniere-fusion.ts";
let s = fs.readFileSync(f, "utf8").split("\n").filter((l) => !l.includes(`"${cle}":`));
const i = s.findIndex((l) => l.startsWith("export const DERNIERE_FUSION"));
s.splice(i + 1, 0, `  "${cle}": { date: "${date}${fuseau}", pr: null },`);
fs.writeFileSync(f, s.join("\n"));
const declare = fs.readFileSync("lib/jeux/jeux3d.ts", "utf8").includes(`id: "${dossier}"`);
console.log(`${n} fichiers copiés dans ${dst} · en tête de « En cours de réalisation » : ${date}${fuseau}` + (declare ? "" : " · ATTENTION : jeu absent de lib/jeux/jeux3d.ts, à déclarer"));
