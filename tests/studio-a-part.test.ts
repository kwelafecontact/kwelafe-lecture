import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { pageDeLecture } from "../pages-studio.js";
import { enPleinJeu, retourStudio } from "../lib/studio-nav";

// Dossiers de app/ qui servent à Studio. Un nouveau dossier doit être rangé ici ou dans pages-studio.js.
const STUDIO = new Set(["studio", "jeux", "bienvenue", "admin-studio", "auth", "api", "cgu", "confidentialite", "mentions-legales", "manifest-studio.webmanifest", "couv"]);

test("chaque page de l'app est rangée : Studio ou Lecture", () => {
  for (const d of readdirSync("app", { withFileTypes: true }).filter((d) => d.isDirectory())) {
    assert.notEqual(STUDIO.has(d.name), pageDeLecture(`/${d.name}`), `app/${d.name} : à ranger dans Studio ou dans pages-studio.js`);
  }
});

test("Retour mène toujours à une page qui existe dans Studio", () => {
  const pages = ["/studio/jeu/2048-pei", "/studio/categorie/enfants", "/studio/profil", "/studio/reglages", "/studio/badges", "/studio/carnet", "/studio/parent",
    "/studio/defis", "/studio/famille", "/studio/avis", "/studio/editeur", "/studio/editeur/quiz", "/jeux/quiz", "/jeux/famille", "/jeux/famille/quiz", "/jeux/devine-vite",
    "/jeux/album", "/jeux/tour-ile", "/jeux/ma-kaz", "/jeux/mots-fleches", "/cgu", "/admin-studio"];
  for (const p of pages) {
    const r = retourStudio(p);
    assert.notEqual(r, p, `${p} : Retour ne doit pas rester sur place`);
    assert.ok(existsSync(`app${r}/page.tsx`), `${p} : ${r} n'existe pas`);
    assert.equal(pageDeLecture(r), false);
  }
});

test("les jeux s'ouvrent en plein écran, pas les pages ordinaires", () => {
  for (const p of ["/jeux/3d/koup-koup", "/jeux/2048-pei"]) assert.equal(enPleinJeu(p), true, p);
  for (const p of ["/jeux", "/jeux/quiz", "/jeux/album", "/studio/jeu/2048-pei"]) assert.equal(enPleinJeu(p), false, p);
});

test("aucun lien vers Kwélafé Lecture dans le code de Studio", () => {
  const lire = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? lire(`${d}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${d}/${f.name}`] : []));
  for (const f of [...lire("app/studio"), ...lire("components/studio"), "app/bienvenue/page.tsx", "wrangler.studio.jsonc"]) {
    const s = readFileSync(f, "utf8");
    assert.ok(!/kwelafe-lecture\.kwelafe-contact|kwelafeUrl/.test(s), f);
    for (const m of s.matchAll(/href="(\/[^"]*)"/g)) if (f !== "app/bienvenue/page.tsx") assert.equal(pageDeLecture(m[1]), false, `${f} : ${m[1]}`);
  }
});
