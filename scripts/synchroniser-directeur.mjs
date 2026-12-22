// Met à jour le Directeur d'effets du site (public/jeux-3d/directeur-d-effets) depuis kwelafe-game-studio/directeur-v1.
// Usage : node scripts/synchroniser-directeur.mjs [chemin-du-Studio]   (défaut : ../kwelafe-game-studio)
// Copie tout ce qui s'ouvre dans un navigateur ; laisse de côté les outils de bureau, les jeux lourds publiés ailleurs
// et tout fichier de plus de 20 Mo (limite des fichiers du site). Garde vignette.webp et ce qui n'existe que sur le site.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const studio = process.argv[2] || "../kwelafe-game-studio";
const src = path.join(studio, "directeur-v1"), dst = path.join("public", "jeux-3d", "directeur-d-effets");
if (!fs.existsSync(path.join(src, "index.html"))) { console.error(`Introuvable : ${src}/index.html`); process.exit(1); }
const LIMITE = 20 * 1024 * 1024;
const EXCLUS = new Set(["DEMARRER.md", "DEMARRER.py", "Directeur-Kwelafe.html", "LIRE-MOI.md", "LISEZ-MOI-CHATGPT.md", "requirements-qa.txt",
  "tools", "workspace", "supervision", "studios", "studio4", "regie", "kwlibrary", "materials", "kwbotany",
  "jeux/letchi-express", "jeux/papang-news", "jeux/labos-pei"]);
let copies = 0, inchanges = 0, trop = [];
const marcher = (rel) => {
  const a = path.join(src, rel);
  for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (EXCLUS.has(r)) continue;
    if (e.isDirectory()) { marcher(r); continue; }
    const x = path.join(src, r), y = path.join(dst, r), t = fs.statSync(x).size;
    if (t > LIMITE) { trop.push(`${r} (${(t / 1048576).toFixed(1)} Mo)`); continue; }
    if (fs.existsSync(y) && fs.statSync(y).size === t && fs.readFileSync(y).equals(fs.readFileSync(x))) { inchanges++; continue; }
    fs.mkdirSync(path.dirname(y), { recursive: true }); fs.copyFileSync(x, y); copies++;
  }
};
marcher("");
// Des labos du Directeur se servent de fichiers des Labos péi (dossier écarté plus haut, il est publié à part) : la flamme de la cuisine, l'alambic du feu de bois,
// l'établi, les fiches et les modèles du géranium et du sucre de Bourbon. L'outil du Studio sait lesquels : on ne copie que ceux-là.
const { liste } = createRequire(import.meta.url)(path.resolve(studio, "outils/directeur-paquet.cjs"));
for (const [r, de] of liste().fichiers.filter(([a]) => a.startsWith("jeux/labos-pei/"))) {
  const x = path.join(studio, de), y = path.join(dst, r);
  if (fs.existsSync(y) && fs.readFileSync(y).equals(fs.readFileSync(x))) { inchanges++; continue; }
  fs.mkdirSync(path.dirname(y), { recursive: true }); fs.copyFileSync(x, y); copies++;
}
console.log(`Directeur : ${copies} fichier(s) mis à jour, ${inchanges} déjà identiques.`);
if (trop.length) console.log("Laissés de côté (trop gros) :\n  " + trop.join("\n  "));
