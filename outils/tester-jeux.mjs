#!/usr/bin/env node
// Banc de test des jeux HTML Kwélafé (Chrome headless) : erreurs console, KwFX, images/s, tâches longues.
// Usage : node outils/tester-jeux.mjs [jeu1 jeu2 ...] [--sortie fichier.json] [--duree 6] [--iakwfx]
// --maitre : un joueur automatique joue (touchers et glissés au hasard) et le Maître de jeu (iakwfx v2) mesure le plaisir de jeu : note du jeu seul, note avec le Maître, faiblesses, ajouts.
//            Ajouter --sans-maitre pour mesurer sans que le Maître ajoute quoi que ce soit (observation seule). Durée conseillée : --duree 25.
// --oeuvre : comme --maitre, puis le Maître d'œuvre (iakwfx v5) mène la chaîne sur le jeu : cahier des charges noté avec les vraies mesures, durée de vie, porte de livraison.
// --bot : le joueur automatique joue SANS le Maître (référence pour mesurer le coût du Maître : comparer les images par seconde avec --maitre)
// --iakwfx : fait passer chaque jeu devant l'IA iakwfx (gendarme qualité AAA : boutons, stabilité, letchis, conception) et affiche sa note.
// Les chiffres viennent d'un Chrome sans carte graphique (rendu logiciel) : ils servent à comparer
// « avant / après », pas à prédire les images par seconde d'un iPad.
import http from "node:http";
import { readFileSync, existsSync, statSync, readdirSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";

const require = createRequire("/home/claude/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const RACINE = new URL("..", import.meta.url).pathname;
const PUBLIC = join(RACINE, "public");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : d; };
const DUREE = Number(opt("duree", 6)) * 1000;
const SORTIE = opt("sortie", "");
const IAKWFX = args.includes("--iakwfx");
const OEUVRE = args.includes("--oeuvre");
const MAITRE = args.includes("--maitre") || OEUVRE;
const SANS_MAITRE = args.includes("--sans-maitre");
const AMORCE = (opt("amorce", "") || "").split(",").filter(Boolean);   // sélecteurs cliqués dans l'ordre après le chargement (menus à passer pour entrer dans la partie)
const PRESSE = (opt("presse", "") || "").split(",").filter(Boolean);   // boutons que le joueur automatique presse de temps en temps (ex. la mèche du canon)
const BOT = args.includes("--bot");   // le joueur automatique joue sans le Maître : sert de référence pour mesurer le coût du Maître
const demandes = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1]?.startsWith("--") && !["--iakwfx", "--maitre", "--sans-maitre", "--oeuvre", "--bot"].includes(args[i - 1])));

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".webmanifest": "application/json" };
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.startsWith("/api/")) { res.writeHead(401, { "content-type": "application/json" }); return res.end('{"erreur":"hors connexion"}'); }
  if (p.endsWith("/")) p += "index.html";
  const f = join(PUBLIC, p);
  if (!f.startsWith(PUBLIC) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end("introuvable"); }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(f));
});
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${serveur.address().port}`;

const tous = readdirSync(join(PUBLIC, "jeux-3d"), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "commun" && existsSync(join(PUBLIC, "jeux-3d", e.name, "index.html"))).map((e) => e.name);
const jeux = demandes.length ? demandes : tous;

const navigateur = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const rapport = [];
for (const nom of jeux) {
  const page = await (await navigateur.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: Number(opt("dsf", 2)), hasTouch: true, isMobile: true })).newPage();
  const erreurs = [], avert = [], echecs = [];
  page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text().slice(0, 200)); if (m.type() === "warning") avert.push(m.text().slice(0, 120)); });
  page.on("pageerror", (e) => erreurs.push("EXC " + String(e.message).slice(0, 200)));
  page.on("requestfailed", (r) => { if (!/googleapis|gstatic/.test(r.url())) echecs.push(r.url().replace(BASE, "").slice(0, 100)); });
  page.on("response", (r) => { if (r.status() >= 400 && !/\/api\//.test(r.url()) && !/googleapis|gstatic/.test(r.url())) echecs.push(r.status() + " " + r.url().replace(BASE, "").slice(0, 100)); });
  await page.addInitScript(() => {
    window.__kw = { longues: [], frames: [], fin: 0 };
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__kw.longues.push(Math.round(e.duration)))).observe({ entryTypes: ["longtask"] }); } catch {}
    let dernier = 0;
    const boucle = (t) => { if (dernier) window.__kw.frames.push(t - dernier); dernier = t; requestAnimationFrame(boucle); };
    requestAnimationFrame(boucle);
  });
  const t0 = Date.now();
  let charge = true;
  try { await page.goto(`${BASE}/jeux-3d/${nom}/index.html${OEUVRE ? "?oeuvre=1" : MAITRE ? "?maitre=1" : ""}`, { waitUntil: "load", timeout: 30000 }); } catch (e) { charge = false; erreurs.push("CHARGEMENT " + e.message.slice(0, 100)); }
  const tCharge = Date.now() - t0;
  await page.waitForTimeout(1500);
  // un toucher au centre pour lancer le jeu (écran d'accueil)
  if (AMORCE.length) { for (const sel of AMORCE) { try { await page.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); }, sel); } catch {} await page.waitForTimeout(700); } } else { try { await page.touchscreen.tap(422, 200); } catch {} }
  await page.evaluate(() => { window.__kw.frames.length = 0; window.__kw.longues.length = 0; });
  if (MAITRE || BOT) {
    // le joueur automatique : touchers et glissés partout sur l'écran, sauf sous la pastille de l'IA (en bas à gauche)
    if (MAITRE && SANS_MAITRE) await page.evaluate(() => { if (window.kwmaitre) window.kwmaitre.opt.auto = false; });
    const fin = Date.now() + DUREE;
    while (Date.now() < fin) {
      const x = 110 + Math.random() * 640, y = 60 + Math.random() * 270;
      try {
        if (Math.random() < 0.7) await page.touchscreen.tap(x, y);
        else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + (Math.random() - 0.5) * 220, y + (Math.random() - 0.5) * 120, { steps: 6 }); await page.mouse.up(); }
      } catch {}
      if (PRESSE.length && Math.random() < 0.4) { try { await page.evaluate((l) => { const e = document.querySelector(l[Math.floor(Math.random() * l.length)]); if (e) e.click(); }, PRESSE); } catch {} }
      await page.waitForTimeout(250 + Math.random() * 350);
    }
  } else await page.waitForTimeout(DUREE);
  const m = await page.evaluate(() => {
    const f = window.__kw.frames.slice(5), n = f.length || 1;
    const moy = f.reduce((a, b) => a + b, 0) / n, tri = [...f].sort((a, b) => a - b);
    return {
      fps: Math.round(1000 / (moy || 16.7)), p95: Math.round(tri[Math.floor(n * 0.95)] || 0), pire: Math.round(tri[n - 1] || 0),
      longues: window.__kw.longues.length, pireLongue: Math.max(0, ...window.__kw.longues),
      kwfx: !!window.KwFX, version: window.KwFX && (window.KwFX.version || window.KwFX.VERSION) || null,
      canvas: document.querySelectorAll("canvas").length, boutons: document.querySelectorAll("button").length,
      mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    };
  });
  let ia = null;
  if (IAKWFX && m.kwfx) {
    try {
      await page.addScriptTag({ url: `${BASE}/jeux-3d/commun/kwelafe-fx-iakwfx-catalogue.js` });
      await page.addScriptTag({ url: `${BASE}/jeux-3d/commun/kwelafe-fx-iakwfx.js` });
      ia = await page.evaluate(async (id) => { const r = await window.KwFX.iakwfx.auditer({ jeu: id, duree: 2500 }); return { total: r.total, verdict: r.verdict, bloquants: r.bloquants, notes: r.notes.map((n) => n.categorie + " " + n.note + "/" + n.sur).join(" · ") }; }, nom);
    } catch (e) { ia = { total: 0, verdict: "ERREUR iakwfx", bloquants: [String(e.message).slice(0, 100)], notes: "" }; }
  } else if (IAKWFX) ia = { total: 0, verdict: "REFUSÉ", bloquants: ["KwFX n'est pas utilisé dans ce jeu"], notes: "" };
  let maitre = null;
  if (MAITRE) {
    maitre = await page.evaluate(() => { const m = window.kwmaitre; if (!m) return { erreur: "Maître absent (KwFX ou iakwfx non chargé dans ce jeu)" }; const r = m.rapport(); return { plaisir: r.plaisir, naturel: r.plaisirNaturel, verdict: r.verdict, insuffisant: r.mesureInsuffisante, faiblesses: r.faiblesses.map((f) => f.constat + (f.remedeNom ? " → " + f.remedeNom + (f.applique ? " (fait)" : "") : "")), ajouts: r.journal.filter((j) => j.action === "ajoute").map((j) => j.id), mesures: r.mesures }; });
  }
  let oeuvre = null;
  if (OEUVRE) {
    oeuvre = await page.evaluate(async () => {
      const o = window.kwoeuvre; if (!o) return { erreur: "Maître d'œuvre absent (KwFX ou iakwfx non chargé dans ce jeu)" };
      await o.mesurer(); o.chaine.tout(); const c = o.cahier(), l = o.livraison(), h = o.etat.sim ? o.etat.sim.heures.total : null;
      return { moyenne: c.moyenne, verdict: c.verdict, aMesurer: c.aMesurer.length, faibles: c.faibles.map((x) => x.texte + " : " + x.note), parSection: c.parSection.map((x) => x.section + " " + (x.moyenne ?? "?")), heures: h, livrable: l.ok, message: l.message, etapes: o.etapes().map((e) => e.nom + " : " + e.statut) };
    });
  }
  rapport.push({ jeu: nom, maitre, oeuvre, charge, tCharge, ...m, iakwfx: ia, erreurs: [...new Set(erreurs)].slice(0, 6), echecs: [...new Set(echecs)].slice(0, 6) });
  console.log(`${nom.padEnd(22)} ${charge ? "ok " : "KO "} ${String(tCharge).padStart(5)}ms  ${String(m.fps).padStart(3)} i/s  p95 ${String(m.p95).padStart(3)}ms  longues ${m.longues} (max ${m.pireLongue})  KwFX ${m.kwfx ? "oui" : "non"}  erreurs ${erreurs.length}  ressources KO ${echecs.length}`);
  for (const e of [...new Set(erreurs)].slice(0, 3)) console.log("      ! " + e);
  if (maitre) {
    if (maitre.erreur) console.log("      maître : " + maitre.erreur);
    else {
      const mm = maitre.mesures;
      console.log(`      maître  plaisir ${maitre.naturel}→${maitre.plaisir}/100 ${maitre.verdict}${maitre.insuffisant ? " (mesure courte)" : ""}  réactivité ${mm.reactivite ?? "?"}  rythme ${mm.recompensesParMin ?? "?"}/min  plus long silence ${(mm.plusLongSilenceMs / 1000).toFixed(1)}s  variété ${mm.varietes}  entrées ${mm.entrees}`);
      if (maitre.ajouts.length) console.log("        + ajouts : " + maitre.ajouts.join(", "));
      for (const f of maitre.faiblesses.slice(0, 3)) console.log("        · " + f);
    }
  }
  if (oeuvre) {
    if (oeuvre.erreur) console.log("      œuvre : " + oeuvre.erreur);
    else { console.log(`      œuvre   cahier ${oeuvre.moyenne}/10 ${oeuvre.verdict}  durée de vie ${oeuvre.heures ?? "?"} h  ${oeuvre.livrable ? "LIVRABLE" : "pas livrable"}`); console.log("        " + oeuvre.parSection.join(" · ")); for (const f of oeuvre.faibles.slice(0, 4)) console.log("        · sous 8 : " + f); console.log("        → " + oeuvre.message); }
  }
  if (ia) { console.log(`      iakwfx ${ia.total}/100 ${ia.verdict}  ${ia.notes}`); for (const b of ia.bloquants.slice(0, 3)) console.log("        ✗ " + b); }
  await page.context().close();
}
await navigateur.close(); serveur.close();
if (SORTIE) writeFileSync(SORTIE, JSON.stringify(rapport, null, 1));
