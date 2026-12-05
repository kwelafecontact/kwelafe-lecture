#!/usr/bin/env node
// Tests de la qualité premium de « Canons du Barachois » (oiseau 3D articulé, artilleurs, navires) : Chrome headless, rendu logiciel.
// Les comportements sont des règles (machines à états) : ces tests vérifient les transitions, pas un apprentissage.
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUB = new URL("../public", import.meta.url).pathname;
let ok = 0, ko = 0; const t = (n, c, d = "") => { c ? ok++ : ko++; console.log((c ? "OK  " : "KO  ") + n + (d ? "  " + d : "")); };
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".webp": "image/webp", ".png": "image/png" };
const srv = http.createServer((q, a) => { const f = join(PUB, decodeURIComponent(q.url.split("?")[0])); if (!existsSync(f) || statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { "content-type": T[extname(f)] || "application/octet-stream" }); a.end(readFileSync(f)); }).listen(0);
await new Promise(r => srv.on("listening", r)); const port = srv.address().port;
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage();
const erreurs = []; p.on("pageerror", e => erreurs.push(e.message)); p.on("console", m => { const x = m.text(); if (["error", "warning"].includes(m.type()) && !/Failed to load resource|GPU stall|THREE\.Clock/.test(x)) erreurs.push(x.slice(0, 160)); });
mkdirSync("/tmp/rc", { recursive: true });
await p.goto(`http://localhost:${port}/jeux-3d/canons-barachois/index.html?test`); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
const E = () => p.evaluate(() => jeu.vivant.etat()), att = ms => p.waitForTimeout(ms);
const jusque = async (f, ms = 8000) => { const d = Date.now(); while (Date.now() - d < ms) { if (await p.evaluate(f)) return true; await att(150); } return false; };
await att(500);
await p.evaluate(() => jeu.vivant.test.forcerOiseau());
t("L'oiseau 3D apparaît en vol", await jusque(() => jeu.vivant.etat().oiseau === "vol", 12000));
const a0 = (await E()).aile; await att(4000); const a1 = (await E()).aile;
t("Les ailes battent (phase et nombre de battements augmentent)", a1.phi > a0.phi + 3, `${a0.flaps} -> ${a1.flaps}`);
t("Segments d'aile selon le profil KwFX (5 à 12)", a1.segments >= 5 && a1.segments <= 12, String(a1.segments));
t("Le battement reste dans une amplitude naturelle", a1.amp > 0 && a1.amp <= 1.05);
await p.evaluate(() => jeu.vivant.test.plongeon());
const plonge = await jusque(() => { jeu.vivant.test.plongeon(); return jeu.vivant.etat().oiseau === "plongeon"; }, 40000);
if (plonge) { await att(300); const a2 = (await E()).aile; t("Plongeon : ailes repliées et corps incliné vers le bas", a2.repli > 0.5 && Math.abs(a2.pitch) > 0.3, `repli ${a2.repli.toFixed(2)} tangage ${a2.pitch.toFixed(2)}`); } else t("Plongeon déclenché", false);
const m = await p.evaluate(() => ({ cv: (() => { const c = document.createElement("canvas"); return 0; })(), draw: typeof jeu.vivant.etat === "function" }));
t("Aucune erreur de page ni de console", erreurs.length === 0, erreurs.slice(0, 2).join(" | "));
console.log(`\n${ok} réussis, ${ko} échoués`);
await b.close(); srv.close(); process.exit(ko ? 1 : 0);
