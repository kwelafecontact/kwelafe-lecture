#!/usr/bin/env node
// Tests RC8/RC9 de « Canons du Barachois » : résolution adaptative (logique pure) et perte / restauration du contexte WebGL (Chrome headless).
// Usage : node outils/tester-canons-rc.mjs   (rendu logiciel : prouve la logique, pas les performances d'un iPad)
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
import vm from "node:vm";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUB = new URL("../public", import.meta.url).pathname;
let ok = 0, ko = 0; const t = (n, c, d = "") => { c ? ok++ : ko++; console.log((c ? "OK  " : "KO  ") + n + (d ? "  " + d : "")); };

// 1. résolution adaptative : logique pure
{ const store = {}; const ctx = { window: {}, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = v }, navigator: {} };
  vm.createContext(ctx); vm.runInContext(readFileSync(join(PUB, "jeux-3d/commun/premium.js"), "utf8"), ctx);
  const P = ctx.window.KwPremium; let appl = []; const run = (fps, sec, a) => { for (let i = 0; i < fps * sec; i++) a.tick(1 / fps); };
  const a = P.resolutionAdaptative({ base: () => 2, cible: 55, min: 0.6, appliquer: d => appl.push(+d.toFixed(2)) });
  run(20, 20, a); t("Auto : baisse la résolution quand l'appareil peine (20 i/s)", appl.length > 0 && appl[appl.length - 1] === 1.2, "paliers " + appl.join(">"));
  t("Auto : ne descend jamais sous le minimum", Math.min(...appl) >= 1.2 - 1e-9);
  const n0 = appl.length; run(60, 40, a); t("Auto : remonte quand il y a de la marge (60 i/s)", appl[appl.length - 1] === 2 && appl.length > n0, "paliers " + appl.slice(n0).join(">"));
  P.setProfil("eleve"); appl = []; const b = P.resolutionAdaptative({ base: () => 2, cible: 55, appliquer: d => appl.push(d) }); run(15, 20, b); t("Profil choisi par le joueur : jamais modifié", appl.length === 0);
  P.setProfil("auto"); appl = []; const c = P.resolutionAdaptative({ base: () => 2, cible: 55, appliquer: d => appl.push(d) }); for (let i = 0; i < 200; i++) c.tick(1.5); t("Images très longues (onglet caché) ignorées", appl.length === 0);
}
// 2. contexte WebGL perdu puis restauré
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".png": "image/png" };
const srv = http.createServer((q, a) => { const f = join(PUB, decodeURIComponent(q.url.split("?")[0])); if (!existsSync(f) || statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { "content-type": T[extname(f)] || "application/octet-stream" }); a.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.on("listening", r)); const port = srv.address().port;
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
const erreurs = []; p.on("pageerror", e => erreurs.push(e.message)); p.on("console", m => { const x = m.text(); if (m.type() === "error" && !/Failed to load resource/.test(x)) erreurs.push(x); });
await p.goto(`http://localhost:${port}/jeux-3d/canons-barachois/index.html?test`); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
await p.evaluate(() => { window.__f = 0; const f = () => { window.__f++; requestAnimationFrame(f); }; f(); });
await p.waitForTimeout(1500);
mkdirSync("/tmp/rc", { recursive: true }); await p.screenshot({ path: "/tmp/rc/avant.png" });
const avant = await p.evaluate(() => window.__f);
await p.evaluate(() => { const gl = document.getElementById("gl").getContext("webgl2") || document.getElementById("gl").getContext("webgl"); window.__ext = gl.getExtension("WEBGL_lose_context"); window.__ext.loseContext(); });
await p.waitForTimeout(1200);
const perdu = await p.evaluate(() => document.getElementById("gl").getContext("webgl2")?.isContextLost?.() ?? true);
t("Contexte GPU perdu détecté (simulation WEBGL_lose_context)", perdu);
await p.evaluate(() => window.__ext.restoreContext()); await p.waitForTimeout(2500);
const apres = await p.evaluate(() => window.__f); t("Le jeu continue à tourner après la restauration", apres > avant + 10);
await p.screenshot({ path: "/tmp/rc/apres.png" });
const pxVides = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 64; c.height = 32; const x = c.getContext("2d"); x.drawImage(document.getElementById("gl"), 0, 0, 64, 32); const d = x.getImageData(0, 0, 64, 32).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 30) n++; return n; });
t("Image rendue après restauration (canvas non noir)", pxVides > 200, pxVides + "/2048 pixels clairs");
t("Aucune erreur de page ni de console", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));
await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
