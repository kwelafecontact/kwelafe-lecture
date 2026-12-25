// Liste des fichiers des jeux téléchargeables (bouton « Télécharger ») : public/jeux-3d/<jeu>/hors-ligne.json.
// Lancé à chaque construction du site : dès qu'un fichier change, la version change, et le jeu propose la mise à jour.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const JEUX = ["paille-en-queue", "papang-news", "papang-aujourdhui"];
const RACINE = "public/jeux-3d";
const IGNORE = /(^|\/)(hors-ligne\.json|apercu[^/]*\.(jpg|png|webp)|[^/]*\.md)$/;

const tous = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tous(path.posix.join(d, e.name)) : [path.posix.join(d, e.name)]));

export function fichiersDe(jeu) {
  const vus = new Set();
  const file = tous(path.posix.join(RACINE, jeu)).filter((f) => !IGNORE.test(f));
  while (file.length) {
    const f = file.pop();
    if (vus.has(f)) continue;
    vus.add(f);
    if (!/\.(html|js|mjs|css)$/.test(f)) continue;
    // Les fichiers empruntés aux dossiers voisins (commun/ surtout) : chemins relatifs cités dans le code.
    const texte = fs.readFileSync(f, "utf8");
    const dehors = !f.startsWith(`${RACINE}/${jeu}/`);
    for (const [, ref] of texte.matchAll(/["'`(]((?:\.\.?\/)[A-Za-z0-9_@./-]+)/g)) {
      if (!dehors && !ref.startsWith("../")) continue;
      const c = path.posix.normalize(path.posix.join(path.posix.dirname(f), ref)).replace(/\/$/, "");
      if (!c.startsWith(`${RACINE}/`) || c === RACINE || IGNORE.test(c) || !fs.existsSync(c)) continue;
      if (fs.statSync(c).isFile()) file.push(c);
      // la réserve des plantes : Papang ne prend que sa planche lointaine
      else if (/\/commun\/reserve$/.test(c)) file.push(`${c}/plantes-loin.webp`);
      else if (/\/(addons|credits|carte-3d-reunion\/pres)$/.test(c)) file.push(...tous(c).filter((x) => !IGNORE.test(x)));
    }
  }
  return [...vus].sort();
}

export function listeDe(jeu) {
  const fichiers = fichiersDe(jeu).map((f) => {
    const b = fs.readFileSync(f);
    return { u: f.slice("public".length), t: b.length, h: crypto.createHash("sha1").update(b).digest("hex").slice(0, 16) };
  });
  const version = crypto.createHash("sha1").update(fichiers.map((f) => `${f.u}:${f.h}`).join("\n")).digest("hex").slice(0, 12);
  return { jeu, version, taille: fichiers.reduce((n, f) => n + f.t, 0), fichiers };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const jeu of JEUX) {
    if (!fs.existsSync(path.join(RACINE, jeu))) continue;
    const l = listeDe(jeu);
    fs.writeFileSync(path.join(RACINE, jeu, "hors-ligne.json"), JSON.stringify(l));
    console.log(`${jeu} : ${l.fichiers.length} fichiers, ${(l.taille / 1e6).toFixed(0)} Mo, version ${l.version}`);
  }
}
