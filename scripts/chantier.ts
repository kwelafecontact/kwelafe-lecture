// Verrouille l'adresse des jeux encore en chantier (9/12/2026).
// Les fichiers de public/jeux-3d sont servis directement par Cloudflare : sans ce verrou, n'importe qui
// qui connaît l'adresse d'un jeu pas encore ouvert pouvait le jouer. Ce script calcule la liste des jeux
// en chantier pour chaque application (Kwélafé et Studio), l'écrit dans chantier.json (lu par worker-jeux.js)
// et dans la zone « run_worker_first » des deux fichiers wrangler, pour que ces adresses-là, et elles seules,
// passent par worker-jeux.js (les jeux ouverts restent servis sans réveiller le worker).
// Lancé automatiquement avant chaque build (npm run build). `--verifier` ne change rien et échoue si les fichiers sont périmés.
import { readFileSync, writeFileSync } from "node:fs";
import { JEUX_3D } from "../lib/jeux/jeux3d";
import { JEUX_STUDIO_OUVERTS } from "../lib/jeux/publies";
import { JEUX_DU_PASS } from "../lib/studio-prix";

const ids = JEUX_3D.map((j) => j.id);
// Décision du 13/12/2026 : sur Kwélafé Lecture, tous les jeux sont fermés au public (éditeur seul). Studio garde ses jeux ouverts.
const app = [...ids].sort();
const studio = ids.filter((id) => !JEUX_STUDIO_OUVERTS.has(`3d:${id}`)).sort();

const MAX_REGLES = 100; // limite de Cloudflare pour run_worker_first
// Pages hors ligne : « html_handling: none » ne sert plus /hors-ligne pour hors-ligne.html, worker-jeux.js s'en charge.
const FIXES = ["/hors-ligne", "/studio-hors-ligne"];
// Wrangler refuse les règles redondantes : « kar-pei-tour* » couvre déjà « kar-pei-tour-3d* ».
const sansRedondance = (liste: string[]) => liste.filter((id) => !liste.some((autre) => autre !== id && id.startsWith(autre)));
// La page de chaque jeu 3D de Studio passe aussi par le worker, pour le Pass (les autres fichiers du jeu restent servis directement).
const regles = (liste: string[], tout = false) => [...FIXES, ...(tout ? ["/jeux-3d/*"] : ["/jeux-3d/*/index.html", ...sansRedondance(liste).map((id) => `/jeux-3d/${id}*`)])];

const DEBUT = "// CHANTIER-DEBUT (généré par scripts/chantier.ts, ne pas modifier à la main)";
const FIN = "// CHANTIER-FIN";
const bloc = (liste: string[], tout = false) => `${DEBUT}\n    "run_worker_first": [\n${regles(liste, tout).map((r) => `      "${r}"`).join(",\n")}\n    ]\n    ${FIN}`;

const fichiers: { chemin: string; contenu: string }[] = [];
for (const [chemin, liste] of [["wrangler.jsonc", app], ["wrangler.studio.jsonc", studio]] as const) {
  const tout = chemin === "wrangler.jsonc";
  if (regles(liste, tout).length > MAX_REGLES) throw new Error(`Trop de jeux en chantier pour ${chemin} (${regles(liste, tout).length} > ${MAX_REGLES}) : ouvrir ou regrouper des jeux.`);
  const texte = readFileSync(chemin, "utf8");
  const motif = new RegExp(`${DEBUT.replace(/[()/.*+?^${}|[\]\\]/g, "\\$&")}[\\s\\S]*?${FIN}`);
  if (!motif.test(texte)) throw new Error(`${chemin} : zone CHANTIER-DEBUT / CHANTIER-FIN introuvable.`);
  fichiers.push({ chemin, contenu: texte.replace(motif, bloc(liste, tout)) });
}
fichiers.push({ chemin: "chantier.json", contenu: JSON.stringify({ app, studio, pass: [...JEUX_DU_PASS].sort() }, null, 2) + "\n" });

const verifier = process.argv.includes("--verifier");
let perime = false;
for (const f of fichiers) {
  let actuel = "";
  try { actuel = readFileSync(f.chemin, "utf8"); } catch { /* fichier absent */ }
  if (actuel !== f.contenu) {
    perime = true;
    if (!verifier) writeFileSync(f.chemin, f.contenu);
  }
}
if (verifier && perime) { console.error("chantier.json ou les fichiers wrangler sont périmés : lancer `node --import tsx scripts/chantier.ts`."); process.exit(1); }
console.log(`Jeux en chantier verrouillés : ${app.length} dans Kwélafé, ${studio.length} dans Studio.`);
