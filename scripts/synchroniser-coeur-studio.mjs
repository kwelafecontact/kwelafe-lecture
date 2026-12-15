// Met à jour les copies du Cœur KwFX du site à partir du Studio (kwelafe-game-studio/jeux/paille-en-queue/lib/commun).
// Usage : node scripts/synchroniser-coeur-studio.mjs [chemin-du-Studio] [--verifier] [--completer]   (défaut : ../kwelafe-game-studio)
// Pour chaque dossier de public/ qui contient kwelafe-fx-coeur.js : met à jour le chargeur et les modules du socle déjà présents.
// Un module du socle absent du dossier n'est ajouté qu'avec --completer (certains jeux le chargent depuis ../commun/). Les modules en option ne sont jamais touchés : certains ont une version propre au site.
// Letchi Express n'est jamais touché (décision de KWélafé du 13 déc. 2026). --verifier ne change rien et sort en 1 s'il reste un écart.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const args = process.argv.slice(2), verifier = args.includes("--verifier"), completer = args.includes("--completer");
const studio = args.find((a) => !a.startsWith("--")) ?? "../kwelafe-game-studio";
const src = path.resolve(studio, "jeux/paille-en-queue/lib/commun");
if (!fs.existsSync(path.join(src, "kwelafe-fx-coeur.js"))) { console.error(`Introuvable : ${src}/kwelafe-fx-coeur.js`); process.exit(1); }
const coeur = createRequire(import.meta.url)(path.join(src, "kwelafe-fx-coeur.js"));
const fichiers = ["kwelafe-fx-coeur.js", ...coeur.catalogue().filter((m) => m.socle).map((m) => m.fichier)];
const INTERDITS = ["letchi-express"];

const dossiers = [];
(function chercher(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const x = path.join(d, e.name);
    if (INTERDITS.includes(e.name)) continue;
    if (fs.existsSync(path.join(x, "kwelafe-fx-coeur.js"))) dossiers.push(x);
    chercher(x);
  }
})("public");

let ecarts = 0;
for (const d of dossiers.sort()) {
  const faits = [];
  for (const f of fichiers) {
    const a = fs.readFileSync(path.join(src, f)), cible = path.join(d, f);
    if (!fs.existsSync(cible) ? !completer : Buffer.compare(a, fs.readFileSync(cible)) === 0) continue;
    ecarts++; faits.push(f.replace("kwelafe-fx-", "").replace(".js", ""));
    if (!verifier) fs.copyFileSync(path.join(src, f), cible);
  }
  if (faits.length) console.log(`${d} : ${faits.length} ${verifier ? "écart(s)" : "copie(s)"} (${faits.join(", ")})`);
}
console.log(`Cœur v${coeur.version} · ${dossiers.length} dossiers · ${ecarts} ${verifier ? "écart(s)" : "fichier(s) copiés"}`);
if (verifier && ecarts) process.exit(1);
