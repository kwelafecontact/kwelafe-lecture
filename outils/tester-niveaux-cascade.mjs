#!/usr/bin/env node
// Banc des 150 niveaux de Cascade Péi (Chrome headless) : lance chaque niveau de 1 à 150 dans les deux modes,
// vérifie objectifs, coups et temps, enregistre une victoire, ouvre la grille et prend des captures (paysage, portrait).
// Usage : node outils/tester-niveaux-cascade.mjs [--captures dossier]
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
const require = createRequire("/home/claude/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public");
const args = process.argv.slice(2), CAP = args.includes("--captures") ? args[args.indexOf("--captures") + 1] : "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.startsWith("/api/")) { r.writeHead(401); return r.end("{}"); } if (p.endsWith("/")) p += "index.html"; const f = join(PUBLIC, p); if (!f.startsWith(PUBLIC) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
let echecs = 0; const ko = (m) => { echecs++; console.log("ECHEC", m); }; const ok = (m) => console.log("ok   ", m);
async function ouvrir(vp) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(String(e.message).slice(0, 160)));
  await page.goto(BASE + "/jeux-3d/cascade-pei-v2/index.html?test", { waitUntil: "load" });
  await page.waitForFunction(() => window.jeu && window.jeu.CELL > 0, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  return { page, erreurs };
}
{
  const { page, erreurs } = await ouvrir({ width: 844, height: 390 });
  for (const calme of [true, false]) {
    const mal = [];
    for (let n = 1; n <= 150; n++) {
      const r = await page.evaluate(([c, n]) => { try { jeu.demarre(c, n); const G = jeu.G; if (G.niv !== n) return "niveau " + G.niv; if (!G.goals.length) return "aucun objectif"; if (G.goals.some((g) => !(g.n > 0 && isFinite(g.n)))) return "objectif invalide"; if (!(G.coups > 0)) return "coups " + G.coups; if (!c && !(G.tmax > 0)) return "temps " + G.tmax; return ""; } catch (e) { return "EXC " + e.message; } }, [calme, n]);
      if (r) mal.push(n + ":" + r);
    }
    mal.length ? ko((calme ? "trankil" : "problème") + " niveaux en défaut " + mal.slice(0, 6).join(", ")) : ok((calme ? "trankil" : "problème") + " : les niveaux 1 à 150 se lancent avec objectifs, coups et temps valides");
  }
  // une victoire enregistrée ouvre le niveau suivant
  const av = await page.evaluate(() => { jeu.demarre(true, 1); return jeu.PG(true).maxDebloque(); });
  await page.evaluate(() => { jeu.gagne(); });
  const ap = await page.evaluate(() => jeu.PG(true).maxDebloque());
  ap > av ? ok("une victoire ouvre le niveau suivant (" + av + " puis " + ap + ")") : ko("victoire non enregistrée " + av + " puis " + ap);
  // la grille
  await page.evaluate(() => { document.getElementById("bMenu")?.click(); });
  await page.evaluate(() => { document.querySelectorAll(".ecran").forEach((e) => e.classList.add("cache")); document.getElementById("menu").classList.remove("cache"); });
  await page.click("#bNiveaux");
  const n = await page.evaluate(() => document.querySelectorAll("#nivGrille button").length);
  n === 150 ? ok("la grille montre 150 niveaux") : ko("la grille montre " + n + " boutons");
  const verr = await page.evaluate(() => document.querySelectorAll("#nivGrille .kwp-off").length);
  verr > 100 ? ok("les niveaux non gagnés sont verrouillés (" + verr + ")") : ko("verrouillage " + verr);
  await page.click("#nivGrille button[data-n='2']");
  await page.waitForTimeout(600);
  const niv = await page.evaluate(() => jeu.G && jeu.G.niv);
  niv === 2 ? ok("choisir le niveau 2 dans la grille lance le niveau 2") : ko("niveau lancé " + niv);
  const ech = await page.evaluate(() => jeu.ECH);
  ech > 0.5 && ech <= 1 ? ok("KwFX Perf actif, échelle de rendu " + ech) : ko("échelle de rendu " + ech);
  erreurs.length ? ko("erreurs de page : " + erreurs.slice(0, 3).join(" | ")) : ok("aucune erreur de page");
}
if (CAP) {
  mkdirSync(CAP, { recursive: true });
  for (const [nom, vp] of [["paysage", { width: 1180, height: 820 }], ["portrait", { width: 430, height: 932 }]]) {
    const { page } = await ouvrir(vp);
    await page.screenshot({ path: join(CAP, "cascade-menu-" + nom + ".jpg"), type: "jpeg", quality: 80 });
    await page.click("#bNiveaux"); await page.waitForTimeout(500);
    await page.screenshot({ path: join(CAP, "cascade-niveaux-" + nom + ".jpg"), type: "jpeg", quality: 80 });
    await page.evaluate(() => jeu.demarre(true, 100)); await page.waitForTimeout(2500);
    await page.screenshot({ path: join(CAP, "cascade-niveau100-" + nom + ".jpg"), type: "jpeg", quality: 80 });
  }
}
await nav.close(); srv.close();
console.log(echecs ? echecs + " échec(s)" : "Tout est bon");
process.exit(echecs ? 1 : 0);
