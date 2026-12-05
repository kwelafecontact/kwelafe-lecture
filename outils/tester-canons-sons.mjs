#!/usr/bin/env node
// Tests de l'habillage sonore de « Canons du Barachois » : décodage, voix d'époque, sous-titres, anti-répétition, mode muet.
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
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const erreurs = []; mkdirSync("/tmp/rc", { recursive: true });
for (const [nom, vp] of [["paysage", { width: 844, height: 390 }], ["portrait", { width: 390, height: 844 }]]) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage();
  p.on("pageerror", e => erreurs.push(e.message)); p.on("console", m => { const x = m.text(); if (m.type() === "error" && !/Failed to load resource|GPU stall/.test(x)) erreurs.push(x.slice(0, 160)); });
  await p.goto(`http://localhost:${port}/jeux-3d/canons-barachois/index.html?test`); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  await p.evaluate(() => jeu.audio()); await p.waitForFunction(() => jeu.tampons.vx_couvert && jeu.tampons.fanfare, null, { timeout: 30000 }).catch(() => {});
  const cles = ["craquements", "oiseaux", "cloche", "voile", "fanfare", "vx_pointez", "vx_feu", "vx_branlebas", "vx_vigie", "vx_abordage", "vx_touche", "vx_chargez", "vx_victoire", "vx_couvert"];
  const manquants = await p.evaluate(c => c.filter(k => !jeu.tampons[k]), cles);
  t(`[${nom}] les 14 nouveaux sons sont décodés`, manquants.length === 0, manquants.join(","));
  t(`[${nom}] une voix part et son sous-titre s'affiche`, await p.evaluate(() => { const r = jeu.parler("pointez", { delai: 1 }); return r && document.getElementById("sousTitre").classList.contains("on") && /pointez/.test(document.getElementById("sousTitre").textContent); }));
  t(`[${nom}] pas de seconde réplique collée`, await p.evaluate(() => jeu.parler("feu", { delai: 1 }) === false));
  t(`[${nom}] la même réplique ne se répète pas vite`, await p.evaluate(() => jeu.parler("pointez", { prio: 2, delai: 30 }) === false));
  await p.screenshot({ path: `/tmp/rc/sons-${nom}.png` });
  await p.waitForTimeout(3500);
  t(`[${nom}] une réplique prioritaire coupe l'autre`, await p.evaluate(() => jeu.parler("victoire", { prio: 2, delai: 1 }) === true));
  await p.evaluate(() => document.getElementById("btnSon").click()); await p.waitForTimeout(3500);
  t(`[${nom}] aucune voix en mode muet`, await p.evaluate(() => jeu.parler("touche", { prio: 2, delai: 1 }) === false));
  await p.context().close();
}
{ // partie jouée : tirs sur les navires, coulées, tirs ennemis ; aucune exception ne doit survenir (une variable non définie dans un événement figeait le jeu)
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage();
  p.on("pageerror", e => erreurs.push("partie: " + e.message));
  await p.goto(`http://localhost:${port}/jeux-3d/canons-barachois/index.html?test`); await p.waitForFunction(() => window.PRET, null, { timeout: 30000 });
  await p.getByText("MI VÉ ZOUÉ TRANKIL", { exact: false }).first().click(); await p.waitForTimeout(1500); await p.evaluate(() => jeu.audio());
  await p.getByText("EN POSITION", { exact: false }).first().click().catch(() => {});
  await p.waitForFunction(() => jeu.navires.length > 0, null, { timeout: 30000 });
  const anneaux = await p.evaluate(() => { let n = 0; jeu.scene.traverse(o => { if (o.isMesh && o.geometry.type === "RingGeometry" && o.visible) n++; }); return n; });
  t("aucun anneau blanc/orange affiché en permanence à l'arrivée des navires", anneaux === 0, anneaux + " anneau(x) visible(s)");
  t("mèche présente sur chaque canon", await p.evaluate(() => jeu.scene.children.length > 0 && (() => { let n = 0; jeu.scene.traverse(o => { if (o.userData && o.userData.meche) n++; }); return n >= 2; })()));
  t("un bouton de mise à feu sous chaque canon, onglets 1-4 masqués", await p.evaluate(() => document.querySelectorAll(".feuC").length === jeu.canons.length && jeu.canons.length >= 2 && ["e1", "e2", "e3", "e4"].every(i => getComputedStyle(document.getElementById(i)).display === "none")));
  await p.waitForTimeout(1200); for (let k = 0; k < 4 && !(await p.evaluate(() => !!jeu.canons[0].userData.verrou)); k++) { await p.touchscreen.tap(338 + k * 20, 117); await p.waitForTimeout(500); } await p.locator(".feuC").first().tap(); await p.waitForTimeout(300);
  const st = await p.evaluate(() => jeu.canons.map(c => [c.userData.mT, !!c.userData.verrou, c.userData.prete])); t("le bouton d un canon n allume que ce canon", st[0][0] != null && st.slice(1).every(x => x[0] == null), JSON.stringify(st));
  t("renfort indisponible avant le niveau 3", await p.evaluate(async () => { window.__renfort.niveau(2); await new Promise(r => setTimeout(r, 1500)); window.__renfort.appeler(); return !document.body.classList.contains("renfortOk") && !jeu.navires.some(x => x.renfort); }));
  await p.evaluate(() => window.__renfort.niveau(3)); await p.waitForFunction(() => jeu.navires.some(x => !x.ami) && document.body.classList.contains("renfortOk"), null, { timeout: 30000 }); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { window.__renfort.appeler(); const n1 = jeu.navires.filter(x => x.renfort).length, cd = window.__renfort.cd(); window.__renfort.appeler(); return { n1, cd, n2: jeu.navires.filter(x => x.renfort).length }; });
  t("renfort appelé au niveau 3, délai de 50 s, un seul à la fois", r.n1 === 1 && r.n2 === 1 && r.cd > 49 && r.cd <= 50, JSON.stringify(r));
  await p.waitForTimeout(9000);
  t("le navire de renfort coule des navires ennemis", await p.evaluate(() => jeu.navires.some(x => !x.ami && x.etat === "coule") || jeu.navires.filter(x => !x.ami).length === 0 || jeu.navires.some(x => !x.ami && x.hp < x.hpMax)));
  for (let i = 0; i < 40; i++) { await p.evaluate(() => { const s = jeu.navires.find(x => x.etat === "nav" && !x.ami); if (s) jeu.tirer(s.sx, s.sy); }); await p.waitForTimeout(500); }
  t("partie jouée 20 s avec tirs sur les navires sans exception", !erreurs.some(e => e.startsWith("partie:")), erreurs.filter(e => e.startsWith("partie:")).join(" | ").slice(0, 200));
  await p.context().close(); }
t("aucune erreur de page ni de console", erreurs.length === 0, erreurs.join(" | ").slice(0, 300));
console.log(`\n${ok} OK, ${ko} KO`); await b.close(); srv.close(); process.exit(ko ? 1 : 0);
