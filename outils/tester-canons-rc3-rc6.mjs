#!/usr/bin/env node
// Tests RC3 (étalonnage) et RC6 (équipage, paille-en-queue, dauphins) de « Canons du Barachois » : Chrome headless, rendu logiciel.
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

// --- RC3 : étalonnage
{ const r = await p.evaluate(() => { const c = h => { jeu.etalon.maj(0, { heure: h, nuit: 0, pluie: 0, orage: 0, brume: 0, remparts: 100 }); return jeu.etalon.couleur(); }; const m = c(10), d = c(18), n = c(1); jeu.etalon.maj(0, { heure: 10, orage: 1, remparts: 100 }); const o = jeu.etalon.couleur(); jeu.etalon.maj(0, { heure: 10, remparts: 100 }); return { m, d, n, o }; });
  const rgb = s => s.match(/[\d.]+/g).map(Number);
  t("Étalonnage : heure dorée (18 h) plus chaude et plus marquée que midi", rgb(r.d)[0] > 200 && rgb(r.d)[3] > rgb(r.m)[3], `${r.m} → ${r.d}`);
  t("Étalonnage : nuit bleutée", rgb(r.n)[2] > rgb(r.n)[0] + 40, r.n);
  t("Étalonnage : orage grisé", Math.abs(rgb(r.o)[0] - rgb(r.o)[2]) < 70, r.o);
  const dg = await p.evaluate(() => { jeu.etalon.maj(0.3, { heure: 10, remparts: 10 }); const el = [...document.body.children].filter(e => e.style.background.includes("255, 70, 30") || e.style.background.includes("255,70,30")); return el.length ? +el[0].style.opacity : -1; });
  t("Liseré de danger visible quand les remparts sont bas", dg > 0, "opacité " + dg);
}
// --- RC6 : faune au menu (calme), puis équipage en jeu
await p.evaluate(() => { jeu.vivant.test.forcerOiseau(); jeu.vivant.test.forcerDauphins(); });
await jusque(() => jeu.vivant.etat().oiseau === "vol" && jeu.vivant.etat().dauphins === "nage", 6000);
let e = await E(); t("Paille-en-queue en vol et dauphins qui nagent par temps calme", e.oiseau === "vol" && e.dauphins === "nage", `${e.oiseau} / ${e.dauphins}`);
await jusque(() => jeu.vivant.etat().sauts >= 1, 6000); e = await E(); t("Les dauphins sautent", e.sauts >= 1, "sauts " + e.sauts);
await p.screenshot({ path: "/tmp/rc/rc6-dauphins.png" });
await p.evaluate(() => jeu.vivant.test.plongeon());
t("Le paille-en-queue plonge pour pêcher quand tout est calme", await jusque(() => jeu.vivant.etat().plongeons >= 1, 16000), "plongeons " + (await E()).plongeons);
await p.tap("#jouer"); await att(400); await p.tap("#btnPos"); await att(2500);
e = await E(); t("Un servant par canon, au repos", e.equipe.length === 2 && e.equipe.every(s => s === "veille"), e.equipe.join(","));
await p.evaluate(() => jeu.vivant.test.forcerOiseau()); await jusque(() => jeu.vivant.etat().oiseau === "vol", 8000);
await p.screenshot({ path: "/tmp/rc/rc6-jeu.png" });
// tir : mèche puis chargement ; le bruit chasse l'oiseau
const vus = new Set(); await p.evaluate(() => jeu.tirer(innerWidth / 2, innerHeight * 0.45));
const d0 = Date.now(); while (Date.now() - d0 < 5500) { (await E()).equipe.forEach(s => vus.add(s)); await att(120); }
t("Servant : mèche allumée puis chargement à l'écouvillon", vus.has("meche") && vus.has("charge"), [...vus].join(","));
e = await E(); t("Le coup de canon fait fuir le paille-en-queue", e.fuites >= 1, "fuites " + e.fuites);
// danger : un boulet ennemi va tomber près d'un canon
await att(3000);
const abri = await p.evaluate(async () => { const c = jeu.canons[0].userData; jeu.ennemis.push({ x0: c.cx, y0: 0, x1: c.cx, y1: 0, px: c.cx, py: 0, arc: 0, s0: 1, s1: 1, deg: 0, canon: null, cible: null, t: 15, T: 30, mesh: { position: { copy() {} }, scale: { setScalar() {} } } }); await new Promise(r => setTimeout(r, 500)); const s = jeu.vivant.etat().equipe[0]; jeu.ennemis.pop(); return s; });
t("Servant : se met à l'abri devant un boulet ennemi", abri === "abri", abri);
await att(1500);
await p.evaluate(() => jeu.vivant.evt("coule", {})); await att(300); e = await E();
t("Servants : joie quand un navire coule", e.equipe.includes("joie"), e.equipe.join(","));
await att(2000);
await p.evaluate(() => jeu.detruireCanon(jeu.canons[0])); await att(300);
e = await E(); t("Canon détruit : son servant se met à l'abri hors du rempart", e.equipe[0] === "absent", e.equipe.join(","));
t("Canon détruit : le servant disparaît de l'écran", await jusque(() => jeu.vivant.etat().vis[0] < 0.1, 4000), "vis " + (await E()).vis[0]);
// tempête : l'oiseau ne reste pas
await p.evaluate(() => { jeu.vivant.test.forcerOiseau(); }); await jusque(() => jeu.vivant.etat().oiseau !== "absent", 12000);
await p.evaluate(() => { jeu.meteo.orage = 0.9; }); await att(1500);
e = await E(); t("Tempête : l'oiseau fuit ou reste à l'abri", ["fuite", "absent"].includes(e.oiseau), e.oiseau);
t("Aucune erreur de page ni de console", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));
await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
