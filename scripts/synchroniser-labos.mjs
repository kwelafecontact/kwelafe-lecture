// Met à jour les Labos péi du site (public/jeux-3d/labos-pei) depuis kwelafe-game-studio/jeux/labos-pei.
// Usage : node scripts/synchroniser-labos.mjs [chemin-du-Studio]   (défaut : ../kwelafe-game-studio)
// Garde vignette.webp ; retire les fichiers disparus du Studio ; ajoute dans commun/ les fichiers three.js manquants, sans jamais en remplacer un.
import fs from "node:fs";
import path from "node:path";

const studio = process.argv[2] || "../kwelafe-game-studio", jeux = path.join(studio, "jeux"), src = path.join(jeux, "labos-pei"), dst = path.join("public", "jeux-3d", "labos-pei");
if (!fs.existsSync(path.join(src, "index.html"))) { console.error(`Introuvable : ${src}/index.html`); process.exit(1); }
const EXCLUS = new Set(["LISEZ-MOI.md", "apercu.jpg", "apercu-paysage.jpg"]), GARDES = new Set(["vignette.webp"]);
const COMMUN = ["GLTFLoader.js", "BufferGeometryUtils.js", "SkeletonUtils.js", "addons/controls/OrbitControls.js", "addons/loaders/GLTFLoader.js", "addons/objects/Sky.js", "addons/utils/BufferGeometryUtils.js", "addons/utils/SkeletonUtils.js"];
const liste = (d, r = "") => fs.existsSync(path.join(d, r)) ? fs.readdirSync(path.join(d, r), { withFileTypes: true }).flatMap((e) => { const p = r ? `${r}/${e.name}` : e.name; return e.isDirectory() ? liste(d, p) : [p]; }) : [];
let copies = 0, retires = 0, ajoutes = 0;
const voulus = new Set(liste(src).filter((f) => !EXCLUS.has(f)));
for (const f of voulus) {
  let b = fs.readFileSync(path.join(src, f)); const y = path.join(dst, f);
  // Le pilon n'a pas de page à lui sur le site : son labo est dans le Directeur d'effets.
  if (f === "index.html") b = Buffer.from(b.toString("utf8").replace("../pilon-de-lave/index.html", "../directeur-d-effets/jeux/kwfx-pierre-labo/index.html"));
  if (fs.existsSync(y) && fs.readFileSync(y).equals(b)) continue;
  fs.mkdirSync(path.dirname(y), { recursive: true }); fs.writeFileSync(y, b); copies++;
}
for (const f of liste(dst)) if (!voulus.has(f) && !GARDES.has(f)) { fs.rmSync(path.join(dst, f)); retires++; }
for (const f of COMMUN) { const y = path.join("public", "jeux-3d", "commun", f); if (!fs.existsSync(y)) { fs.mkdirSync(path.dirname(y), { recursive: true }); fs.copyFileSync(path.join(jeux, "commun", f), y); ajoutes++; } }
// La réserve péi (fruits, légumes et bêtes communs) : toujours à jour, les ateliers la lisent dans commun/reserve/.
{ const de = path.join(jeux, "commun", "reserve"), vers = path.join("public", "jeux-3d", "commun", "reserve"), noms = liste(de);
  for (const f of noms) { const b = fs.readFileSync(path.join(de, f)), y = path.join(vers, f); if (fs.existsSync(y) && fs.readFileSync(y).equals(b)) continue; fs.mkdirSync(path.dirname(y), { recursive: true }); fs.writeFileSync(y, b); ajoutes++; }
  for (const f of liste(vers)) if (!noms.includes(f)) { fs.rmSync(path.join(vers, f)); retires++; } }
console.log(`Labos péi : ${copies} fichier(s) mis à jour, ${retires} retiré(s), ${ajoutes} ajouté(s) dans commun/.`);
