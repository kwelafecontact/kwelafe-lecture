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
await p.evaluate(() => jeu.vivant.test.forcerOiseau()); await att(2500);
t("Le paille-en-queue est retiré du jeu (jamais affiché)", (await E()).oiseau === "absent");
t("Précompilation GPU faite au démarrage", await p.evaluate(() => typeof window.PRECHAUFFE_MS === "number"), String(await p.evaluate(() => window.PRECHAUFFE_MS)));
await p.tap("#jouer"); await att(400); await p.tap("#btnPos"); await att(1200);
const nav = await p.evaluate(() => { const types = ["sloop","brig","vict","schoon","otter","frigate","transp","rais","boad","marchand","fantome","tresor"]; const r = []; for (const ty of types) { try { jeu.faireApparaitre({ type: ty }); const s = jeu.navires[jeu.navires.length - 1]; let n = 0; s.m.grp.traverse(() => n++); r.push([ty, n]); } catch (e) { r.push([ty, "ERR " + e.message]); } } return r; });
t("Tous les types de navires se construisent", nav.every(x => typeof x[1] === "number"), nav.filter(x => typeof x[1] !== "number").join(" ; "));
const maxObj = Math.max(...nav.filter(x => typeof x[1] === "number").map(x => x[1]));
t("Peu d'objets par navire (détails fusionnés)", maxObj < 160, "max " + maxObj);
const m = await p.evaluate(() => ({ cv: (() => { const c = document.createElement("canvas"); return 0; })(), draw: typeof jeu.vivant.etat === "function" }));
const prog = await p.evaluate(() => { const n0 = jeu.renderer.info.programs.length; const ids = ["sloop", "frigate", "brig", "vict"]; const S = []; for (const id of ids) { try { const s = jeu.faireApparaitre({ type: id }); jeu.placerNavire(s); S.push(s); } catch (e) {} } jeu.renderer.render(jeu.scene, jeu.camera); return { n0, n1: jeu.renderer.info.programs.length, nb: S.length }; });
t("Aucun shader à compiler à l'arrivée d'un navire (pas de gel en jeu)", prog.nb > 0 && prog.n1 === prog.n0, `${prog.n0} -> ${prog.n1}`);
t("Aucune erreur de page ni de console", erreurs.length === 0, erreurs.slice(0, 2).join(" | "));
console.log(`\n${ok} réussis, ${ko} échoués`);
await b.close(); srv.close(); process.exit(ko ? 1 : 0);
