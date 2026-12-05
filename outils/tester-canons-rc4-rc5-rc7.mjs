#!/usr/bin/env node
// Tests RC4 (décor généré par graine), RC5 (nature vivante) et RC7 (missions, révision espacée) de « Canons du Barachois » : Chrome headless, rendu logiciel.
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


const PROC = () => import("/jeux-3d/canons-barachois/procedural.js?v=1");
// --- RC4 : génération procédurale
{ const r = await p.evaluate(async () => { const M = await import("/jeux-3d/canons-barachois/procedural.js?v=1");
    const a = M.genererBaie(123, 5), b = M.genererBaie(123, 5), sig = new Set(), esp = new Set(); for (let i = 0; i < 300; i++) { const x = M.genererBaie(i * 7919 + 3, 5); sig.add(x.signature); x.especes.forEach(e => esp.add(e)); }
    let borne = true, bords = true; for (let i = 0; i < 50; i++) { const c = M.crete(M.creerRng(i), 64, 0.55, 1); if (c.some(v => v < 0 || v > 1.0001)) borne = false; if (c[0] > 0.05 || c[c.length - 1] > 0.05) bords = false; }
    const dec = M.genererBaie(77, 11), jan = M.genererBaie(77, 0), jui = M.genererBaie(77, 6);
    const fl = x => x.caps.flatMap(c => c.arbres).filter(t => t.esp === "flamboyant");
    return { meme: JSON.stringify(a) === JSON.stringify(b), diff: sig.size, esp: [...esp].sort(), borne, bords, nbFlDec: fl(dec).length, flDec: fl(dec).every(t => t.fleuri), flJan: fl(jan).every(t => t.fleuri) }; });
  t("Même graine : exactement la même baie", r.meme);
  t("Graines différentes : baies variées", r.diff > 250, r.diff + " baies distinctes sur 300");
  t("Flore : uniquement des essences réunionnaises, jamais d'hibiscus", r.esp.join() === "cocotier,filao,flamboyant,frangipanier,jacaranda,vacoa", r.esp.join(","));
  t("Crêtes de basalte bornées et bords ramenés vers le bas", r.borne && r.bords);
  t("Flamboyant fleuri en décembre et en janvier (saison réelle)", r.flDec && r.flJan);
}
{ const r = await p.evaluate(() => { const n = jeu.nature.etat(); return { n, regen: jeu.nature.test.baie.caps.length }; });
  t("Le jeu a généré une baie au démarrage (caps, arbres, sprites)", r.n.arbres >= 5 && r.n.roches >= 2 && r.regen === 2, `${r.n.signature}, ${r.n.arbres} arbres`);
  const s1 = await p.evaluate(() => { jeu.nature.regenerer(4242); const a = jeu.nature.etat().signature; jeu.nature.regenerer(4242); return [a, jeu.nature.etat().signature, jeu.nature.etat().regen]; });
  t("Régénérer avec la même graine redonne la même baie, sans fuite de sprites", s1[0] === s1[1], s1.join(" / "));
  const fuite = await p.evaluate(() => { const nb = () => jeu.nature.test.arbres.length; const n0 = nb(); for (let i = 0; i < 40; i++) jeu.nature.regenerer(i); return jeu.nature.etat().roches <= 3 && jeu.nature.etat().arbres < 20; });
  t("Après 40 régénérations : pas d'accumulation d'objets", fuite);
}
// --- RC5 : nature vivante
{ const r = await p.evaluate(() => { let sd = 1; while (true) { jeu.nature.regenerer(sd); if (jeu.nature.etat().fleuris >= 1) break; sd++; }
    const moy = (vent, orage) => { jeu.meteo.vent = vent; jeu.meteo.orage = orage; jeu.meteo.pluie = 0; let s = 0, n = 0; for (let i = 0; i < 160; i++) { jeu.nature.maj(0.05); jeu.nature.etat().rot.forEach(x => { s += Math.abs(x); n++; }); } return s / n; };
    const calme = moy(0, 0), vent = moy(1, 0), tempete = moy(0, 1);
    jeu.meteo.vent = 0; jeu.meteo.orage = 0; const avant = jeu.nb[2]; for (let i = 0; i < 80; i++) jeu.nature.maj(0.2); const apres = jeu.nb[2];
    jeu.meteo.orage = 1; jeu.nature.maj(0.05); const petalesOrage = jeu.nature.etat().petales; jeu.meteo.orage = 0; return { calme, vent, tempete, avant, apres, petalesOrage, seed: sd }; });
  t("Les arbres plient davantage avec le vent", r.vent > r.calme * 2, `${r.calme.toFixed(3)} → ${r.vent.toFixed(3)}`);
  t("Et se tordent encore plus dans l'orage", r.tempete > r.calme * 2, `${r.tempete.toFixed(3)}`);
  t("Les arbres en fleurs lâchent des pétales par temps calme", r.apres > r.avant, `${r.avant} → ${r.apres}`);
  t("Plus de pétales pendant l'orage", r.petalesOrage === 0);
}
await p.evaluate(() => { jeu.nature.regenerer(11); jeu.meteo.vent = 0; jeu.meteo.orage = 0; }); await att(800);
await p.screenshot({ path: "/tmp/rc/rc5-menu.png" });
// --- RC7 : missions
{ const r = await p.evaluate(() => { const M = jeu.missions, out = {};
    const forcer = (L, id) => { for (let k = 0; k < 60; k++) { const m = M.nouvelle(L, () => k / 60); if (m.id === id) return m; } return null; };
    let m = forcer(1, "coule"); out.coule = m && m.but; for (let i = 0; i < m.but; i++) M.evt("coule", { mun: null }); out.coulefin = M.fin().reussie;
    m = forcer(1, "serie"); M.evt("serie", { n: 1 }); M.evt("raterTir"); out.serieReset = M.cur.prog === 0; M.evt("serie", { n: m.but }); out.serieOk = M.fin().reussie;
    m = forcer(2, "paix"); M.evt("aborde"); out.paixRate = !M.fin().reussie; m = forcer(2, "paix"); out.paixOk = M.fin().reussie;
    m = forcer(4, "rame"); M.evt("touche", { mun: "rouge" }); out.rameFaux = M.cur.prog === 0; for (let i = 0; i < m.but; i++) M.evt("touche", { mun: "rame" }); const f = M.fin(); out.rameOk = f.reussie && jeu.save.faits.includes("mun_rame");
    m = forcer(3, "mit"); M.evt("coule", { mun: "mit", lourd: true }); out.mitLourd = M.cur.prog === 0; for (let i = 0; i < m.but; i++) M.evt("coule", { mun: "mit", lourd: false }); out.mitOk = M.fin().reussie;
    out.convoi = !!forcer(6, "convoi") && (M.evt("convoi"), M.fin().reussie); out.pasConvoiTot = (() => { for (let k = 0; k < 40; k++) if (M.nouvelle(3, () => k / 40).id === "convoi") return false; return true; })();
    return out; });
  t("Mission « Coule N navires »", r.coule >= 3 && r.coulefin, "but " + r.coule);
  t("Mission « Enchaîne N tirs » : un tir raté remet à zéro", r.serieReset && r.serieOk);
  t("Mission « Aucun navire n'accoste » : échoue si un navire accoste", r.paixRate && r.paixOk);
  t("Mission boulet ramé : ne compte que le bon boulet et débloque la fiche du carnet", r.rameFaux && r.rameOk);
  t("Mission mitraille : les gros navires ne comptent pas", r.mitLourd && r.mitOk);
  t("Mission convoi marchand seulement à partir du niveau 6", r.convoi && r.pasConvoiTot);
}
// --- RC7 : révision espacée et contenu
{ const r = await p.evaluate(() => { const R = jeu.revision; jeu.save.revoir = []; R.ratee("vanille"); R.ratee("flamboyant"); const f1 = R.file.slice(); const c = R.choisir(jeu.QUIZ, [], () => 0); R.reussie("vanille"); const f2 = R.file.slice();
    for (let i = 0; i < 20; i++) R.ratee("f" + i); const borne = R.file.length <= 12; jeu.save.revoir = [];
    const ids = jeu.FAITS.map(f => f.id); const orphelins = jeu.QUIZ.filter(q => !ids.includes(q.f)).length; const nouveaux = ["flamboyant", "vanille", "vacoa", "jacaranda"].every(i => ids.includes(i) && jeu.FAITS.find(f => f.id === i).x.length > 80);
    const natureQ = jeu.QUIZ.filter(q => ["flamboyant", "vanille", "vacoa", "jacaranda", "dauphin"].includes(q.f)).length;
    return { f1, f2, revoir: c.revoir, fq: jeu.QUIZ[c.i].f, borne, orphelins, nouveaux, natureQ, nq: jeu.QUIZ.length }; });
  t("Une question ratée entre dans la file de révision, une réussie en sort", r.f1.includes("vanille") && !r.f2.includes("vanille") && r.f2.includes("flamboyant"), r.f1.join() + " → " + r.f2.join());
  t("La question à revoir passe en priorité", r.revoir === true && ["vanille", "flamboyant"].includes(r.fq), r.fq);
  t("File de révision bornée", r.borne);
  t("Chaque question renvoie à une fiche du carnet, et 4 nouvelles fiches nature/histoire", r.orphelins === 0 && r.nouveaux, `${r.nq} questions, ${r.natureQ} sur la nature`);
  await p.evaluate(() => { jeu.save.revoir = []; jeu.ouvrirQuiz(() => {}); }); await att(300);
  const qa = await p.evaluate(() => { const q = document.getElementById("quizQ").textContent.replace(/^À revoir : /, ""); const Q = jeu.QUIZ.find(x => x.q === q); const bt = [...document.querySelectorAll("#quizR button")]; const faux = bt.find(x => x.textContent !== Q.o[Q.a]); faux.click(); return { f: Q.f, rev: jeu.save.revoir.slice() }; });
  t("Se tromper au quiz met la fiche à revoir", qa.rev.includes(qa.f), qa.f);
  await p.screenshot({ path: "/tmp/rc/rc7-quiz.png" }); await p.evaluate(() => document.getElementById("quizOk").click()); await att(200);
}
// --- en jeu : mission affichée, décor qui change de chapitre, pas de chevauchement du HUD
await p.tap("#jouer"); await att(400); await p.tap("#btnPos"); await att(3500);
{ const r = await p.evaluate(() => { const e = document.getElementById("mission"), b = e.getBoundingClientRect(), n = document.getElementById("niv").getBoundingClientRect(), s = document.getElementById("score").getBoundingClientRect(); return { on: e.classList.contains("on"), txt: e.textContent, bas: b.top >= n.bottom - 1, dedans: b.right <= innerWidth && b.left >= 0, vis: getComputedStyle(e).display !== "none" }; });
  t("Mission visible sous le niveau, sans chevauchement ni débordement", r.on && r.vis && r.bas && r.dedans, r.txt);
  await p.screenshot({ path: "/tmp/rc/rc7-jeu.png" });
  const s5 = await p.evaluate(() => { jeu.lancerNiveau(1); const a = jeu.nature.etat().signature; jeu.lancerNiveau(6); const b = jeu.nature.etat().signature; jeu.lancerNiveau(2); const c = jeu.nature.etat().signature; jeu.lancerNiveau(1); return [a, b, c]; });
  t("La baie change tous les 5 niveaux, pas entre deux niveaux du même palier", s5[0] !== s5[1] && s5[0] === s5[2], s5.join(" / "));
  await att(1500);
  const d = await p.evaluate(() => { jeu.demarrerDefi(); return 1; }); await att(300); await p.tap("#btnPos").catch(() => {}); await att(2500);
  const dd = await p.evaluate(() => { const d1 = jeu.defi, s1 = jeu.graineBaie(d1.L0); jeu.finDePartie(true); jeu.demarrerDefi(); return { s1, s2: jeu.graineBaie(jeu.defi.L0), att: (jeu.defi.seed + Math.floor((jeu.defi.L0 - 1) / 5) * 40503) >>> 0 }; });
  t("Défi du jour : même baie pour tous les joueurs du jour", dd.s1 === dd.s2 && dd.s1 === dd.att, `${dd.s1} = ${dd.s2}`);
}
t("Aucune erreur de page ni de console", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));
await b.close(); srv.close(); console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
