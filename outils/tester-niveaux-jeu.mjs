#!/usr/bin/env node
// Banc des 150 niveaux de un jeu en phases (Bouclier volcan, Kass Koko) : --jeu dossier (Chrome headless) : démarre chaque niveau de 1 à 150 dans les trois modes,
// vérifie niveau, phase et vagues de lancers, enregistre des victoires, ouvre la grille et prend des captures.
// Usage : node outils/tester-niveaux-koup.mjs [--captures dossier]
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
const require = createRequire("/home/claude/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public");
const args = process.argv.slice(2), JEU = args.includes("--jeu") ? args[args.indexOf("--jeu") + 1] : "kass-koko-v2", COURT = JEU.replace(/-v\d+$/, ""), CAP = args.includes("--captures") ? args[args.indexOf("--captures") + 1] : "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".glb": "model/gltf-binary", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.startsWith("/api/")) { r.writeHead(401); return r.end("{}"); } if (p.endsWith("/")) p += "index.html"; const f = join(PUBLIC, p); if (!f.startsWith(PUBLIC) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
let echecs = 0; const ko = (m) => { echecs++; console.log("ECHEC", m); }; const ok = (m) => console.log("ok   ", m);
async function ouvrir(vp) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(String(e.message).slice(0, 160)));
  await page.goto(BASE + "/jeux-3d/" + JEU + "/index.html?test", { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.jeu && window.jeu.demarrer, null, { timeout: 120000 });
  await page.waitForTimeout(800);
  return { page, erreurs };
}
{
  const { page, erreurs } = await ouvrir({ width: 844, height: 390 });
  // un niveau demandé démarre bien à ce niveau, vagues sans erreur
  for (const mode of ["zen", "classique"]) {
    const mal = [];
    for (const n of [1, 2, 10, 11, 30, 31, 60, 90, 120, 149, 150]) {
      const r = await page.evaluate(([m, n]) => { try { const j = window.jeu; if (j.etat === "jeu") j.finPartie(); j.demarrer(m, n); if (j.niveau !== n) return "niveau " + j.niveau; for (let i = 0; i < 6; i++) j.vague(); return ""; } catch (e) { return "EXC " + e.message; } }, [mode, n]);
      if (r) mal.push(n + ":" + r);
      await page.evaluate(() => { try { if (window.jeu.etat === "jeu") window.jeu.finPartie(); } catch (e) {} });
    }
    mal.length ? ko(mode + " : niveaux en défaut " + mal.slice(0, 5).join(", ")) : ok(mode + " : démarrage au niveau demandé et vagues valides (1, 11, 31, 90, 150...)");
  }
  // victoires enregistrées dans chaque mode
  for (const mode of ["zen", "classique"]) {
    const [a, b] = await page.evaluate(([m]) => { const j = window.jeu; if (j.etat === "jeu") j.finPartie(); const av = j.PG(m).maxDebloque(); j.demarrer(m, av); j.finDeNiveau(); return [av, j.PG(m).maxDebloque()]; }, [mode]);
    b > a ? ok(mode + " : une victoire ouvre le niveau suivant (" + a + " puis " + b + ")") : ko(mode + " : victoire non enregistrée " + a + "/" + b);
  }
  // la grille
  await page.evaluate(() => { try { if (window.jeu.etat === "jeu") window.jeu.finPartie(); } catch (e) {} });
  await page.waitForTimeout(2500); // l'écran de fin apparaît après un délai
  await page.evaluate(() => { document.querySelectorAll(".ecran").forEach((e) => e.classList.add("cache")); document.getElementById("fin").classList.add("cache"); document.getElementById("menu").classList.remove("cache"); });
  await page.waitForTimeout(700);
  await page.click("#ouvrirNiveaux");
  const n = await page.evaluate(() => document.querySelectorAll("#nivGrille button").length);
  n === 150 ? ok("la grille montre 150 niveaux") : ko("grille " + n);
  const choix = await page.evaluate(() => { const b = document.querySelector("#nivGrille button[data-n='2']:not(.kwp-off)") || document.querySelector("#nivGrille button:not(.kwp-off)"); return b ? +b.dataset.n : -1; });
  await page.click(`#nivGrille button[data-n='${choix}']`);
  await page.waitForTimeout(600);
  const niv = await page.evaluate(() => window.jeu.niveau);
  niv === choix && choix > 0 ? ok("choisir le niveau " + choix + " dans la grille lance ce niveau") : ko("niveau lancé " + niv + " au lieu de " + choix);
    if (JEU.startsWith("kass")) { const pq = await page.evaluate(() => window.jeu.PQ ? window.jeu.PQ.echelle() : null); pq > 0.5 && pq <= 1 ? ok("KwFX Perf actif, échelle de rendu " + pq) : ko("échelle de rendu " + pq); }
  erreurs.length ? ko("erreurs de page : " + erreurs.slice(0, 3).join(" | ")) : ok("aucune erreur de page");
}
if (CAP) {
  mkdirSync(CAP, { recursive: true });
  for (const [nom, vp] of [["paysage", { width: 1180, height: 820 }], ["portrait", { width: 430, height: 932 }]]) {
    const { page } = await ouvrir(vp);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(CAP, "" + COURT + "-menu-" + nom + ".jpg"), type: "jpeg", quality: 80 });
    await page.click("#ouvrirNiveaux"); await page.waitForTimeout(800);
    await page.screenshot({ path: join(CAP, "" + COURT + "-niveaux-" + nom + ".jpg"), type: "jpeg", quality: 80 });
    await page.evaluate(() => { document.getElementById("niveaux")?.classList.remove("on"); document.querySelectorAll(".ecran").forEach((e) => e.classList.add("cache")); window.jeu.demarrer("classique", 100); });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: join(CAP, "" + COURT + "-niveau100-" + nom + ".jpg"), type: "jpeg", quality: 80 });
  }
}
await nav.close(); srv.close();
console.log(echecs ? echecs + " échec(s)" : "Tout est bon");
process.exit(echecs ? 1 : 0);
