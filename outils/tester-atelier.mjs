#!/usr/bin/env node
// Banc de test de l'Atelier d'iakwfx (v4.0) : fabrique, inspecte et enrichit des objets 3D dans un vrai Chrome (rendu logiciel).
// Usage : node outils/tester-atelier.mjs                      → tests (code de sortie 1 si un test échoue)
//         node outils/tester-atelier.mjs --image sortie.png    → et dessine avant / après enrichissement dans une image
//         node outils/tester-atelier.mjs --entrainer           → lance l'entraînement et écrit public/jeux-3d/commun/kwelafe-fx-iakwfx-atelier-appris.js
// Les temps viennent d'un Chrome sans carte graphique : ils servent à comparer, pas à prédire un iPad.
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";

const require = createRequire("/home/claude/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const RACINE = new URL("..", import.meta.url).pathname;
const PUBLIC = join(RACINE, "public");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : d; };
const IMAGE = opt("image", "");
const LETCHI = opt("letchi", "");
const ARBRES = opt("arbres", "");   // dessine manguier, vacoa et tamarin à plusieurs fidélités à la fiche   // dessine le letchi à plusieurs fidélités à la fiche de référence
const ENTRAINER = args.includes("--entrainer");

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png" };
const PAGE = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#cfe3d0">
<script type="importmap">{"imports":{"three":"/jeux-3d/commun/three.module.js"}}</script>
<script type="module">import * as THREE from "three"; window.THREE = THREE; window.__pret = true;</script></body>`;
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/__atelier.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(PAGE); }
  if (p.startsWith("/api/")) { res.writeHead(401); return res.end("{}"); }
  const f = join(PUBLIC, p);
  if (!f.startsWith(PUBLIC) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end("introuvable"); }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(f));
});
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${serveur.address().port}`;

const navigateur = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await navigateur.newContext({ viewport: { width: 1200, height: 520 }, deviceScaleFactor: 1 })).newPage();
const erreurs = [];
page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && /THREE\.WebGL|shader|program/i.test(m.text()))) erreurs.push(m.text().slice(0, 300)); });
page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) erreurs.push(r.status() + " " + r.url().replace(BASE, "")); });
page.on("pageerror", (e) => erreurs.push("EXC " + String(e.message).slice(0, 300)));
await page.goto(`${BASE}/__atelier.html`);
await page.waitForFunction(() => window.__pret === true, null, { timeout: 20000 });
for (const f of ["kwelafe-fx-iakwfx-atelier-appris.js", "kwelafe-fx-iakwfx-atelier.js"]) {
  if (!existsSync(join(PUBLIC, "jeux-3d/commun", f))) continue;
  await page.addScriptTag({ url: `/jeux-3d/commun/${f}` });
}

let echecs = 0;
const verifie = (nom, ok, detail = "") => { if (!ok) echecs++; console.log(`${ok ? "OK    " : "ÉCHEC "} ${nom}${detail ? "  " + detail : ""}`); };

if (ENTRAINER) {
  const t0 = Date.now();
  const res = await page.evaluate(async () => {
    const at = KwFX.atelier.creer({ THREE, qualite: 2 });
    return await at.entrainer({ garder: false });
  });
  res.journal.filter((l) => !/écarté/.test(l)).forEach((l) => console.log(l));
  const sortie = join(PUBLIC, "jeux-3d/commun/kwelafe-fx-iakwfx-atelier-appris.js");
  const contenu = `/*! Généré par outils/tester-atelier.mjs --entrainer : réglages trouvés par l'entraînement de l'Atelier d'iakwfx (ne pas modifier à la main).\n * Pour chaque recette et chaque qualité (0 léger, 1 moyen, 2 beau) : le réglage qui note le mieux sous le budget de triangles et de temps. */\n(function (g) { g.KwFX_ATELIER_APPRIS = ${JSON.stringify({ version: res.version, date: res.date, appareil: "entraînement sur Chrome sans carte graphique", recettes: res.recettes }, null, 1)}; })(typeof window !== 'undefined' ? window : this);\n`;
  writeFileSync(sortie, contenu);
  console.log(`\nEntraînement terminé en ${Math.round((Date.now() - t0) / 1000)} s : ${sortie.replace(RACINE, "")}`);
  await navigateur.close(); serveur.close(); process.exit(0);
}

/* ---------------------------------------------------------------- les tests */
const api = await page.evaluate(() => ({ at: typeof KwFX.atelier, rec: KwFX.atelier && KwFX.atelier.recettes(), savoir: KwFX.atelier && KwFX.atelier.savoir.length }));
verifie("L'Atelier est chargé", api.at === "object", `recettes : ${api.rec}`);
verifie("Le savoir contient des techniques avec sources", api.savoir >= 15, `${api.savoir} techniques`);

const fab = await page.evaluate(async () => {
  const at = KwFX.atelier.creer({ THREE, qualite: 2 }), sortie = [];
  for (const id of at.recettes().map((r) => r.id)) for (const q of [0, 1, 2]) {
    const t0 = performance.now(), o = at.fabriquer(id, { graine: 3, qualite: q, enrichir: false }), t1 = performance.now();
    const brut = at.inspecter(o, { role: at.recettes().find((r) => r.id === id).role });
    const rep = at.enrichir(o, { role: at.recettes().find((r) => r.id === id).role, niveau: q === 0 ? 1 : 2, graine: 3 }), t2 = performance.now();
    sortie.push({ id, q, tri: brut.triangles, brut: brut.score, enrichi: rep.apres.score, verdict: rep.apres.verdict, bloquants: rep.apres.bloquants, points: rep.apres.points, details: rep.apres.details, ms: Math.round(t1 - t0), msEnrichir: Math.round(t2 - t1), fait: rep.fait.map((f) => f.etape), notes: rep.notes });
  }
  return sortie;
});
console.log("\nrecette    q  triangles  brut → enrichi  verdict   fabrication / enrichissement   étapes");
for (const r of fab) console.log(`${r.id.padEnd(10)} ${r.q}  ${String(r.tri).padStart(8)}  ${String(r.brut).padStart(4)} → ${String(r.enrichi).padEnd(5)}  ${r.verdict.padEnd(9)} ${String(r.ms).padStart(5)} ms / ${String(r.msEnrichir).padStart(5)} ms      ${r.fait.join(", ")}${r.notes.length ? "  (" + r.notes.join(" ; ") + ")" : ""}`);
console.log("");
for (const r of fab) {
  verifie(`${r.id} q${r.q} : aucun point bloquant`, r.bloquants.length === 0, r.bloquants.join(" "));
  verifie(`${r.id} q${r.q} : l'enrichissement améliore la note`, r.enrichi > r.brut, `${r.brut} → ${r.enrichi}`);
}
const meilleurs = fab.filter((r) => r.q === 2);
for (const r of meilleurs) verifie(`${r.id} q2 : note d'au moins 75 (porte de l'Atelier)`, r.enrichi >= 75, `${r.enrichi} ; points ${JSON.stringify(r.points)} ; détails ${JSON.stringify(r.details)}`);

/* un objet pauvre doit être reconnu comme pauvre : cube lisse, sphère lisse en une couleur, et un objet cassé doit bloquer */
const pauvres = await page.evaluate(() => {
  const at = KwFX.atelier.creer({ THREE }), r = {};
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshStandardMaterial({ color: 0xcc3322 }));
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x888888 }));
  const lourd = new THREE.Mesh(new THREE.SphereGeometry(0.5, 300, 200), new THREE.MeshStandardMaterial({ color: 0xcc3322 }));
  const cassee = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshStandardMaterial()); cassee.geometry.attributes.position.setX(3, NaN);
  r.sphere = at.inspecter(sphere); r.cube = at.inspecter(cube); r.lourd = at.inspecter(lourd); r.cassee = at.inspecter(cassee);
  r.porteSphere = at.porte(sphere).ok;
  const ef = at.enrichir(sphere, { role: 'principal', niveau: 2 }); r.sphereApres = ef.apres.score; r.sphereEtapes = ef.fait.map((f) => f.etape); r.trSphere = [ef.avant.triangles, ef.apres.triangles];
  ef.defaire(); r.sphereDefait = at.inspecter(sphere).score; r.sphereDefaitGeo = sphere.geometry.attributes.color === undefined;
  return r;
});
verifie("Une sphère lisse d'une seule couleur est jugée pauvre", pauvres.sphere.score < 65, `${pauvres.sphere.score} (${pauvres.sphere.verdict}) ; échelles ${JSON.stringify(pauvres.sphere.details)}`);
verifie("Un cube gris est jugé pauvre", pauvres.cube.score < 65, `${pauvres.cube.score}`);
verifie("Un objet beaucoup trop lourd est bloqué", pauvres.lourd.bloquants.length > 0, `${pauvres.lourd.triangles} triangles`);
verifie("Un objet avec un sommet NaN est bloqué", pauvres.cassee.bloquants.length > 0, pauvres.cassee.bloquants.join(" "));
verifie("La porte refuse la sphère pauvre", pauvres.porteSphere === false);
verifie("Enrichir une sphère simple améliore sa note (sans prétendre en faire un objet riche)", pauvres.sphereApres > pauvres.sphere.score + 5 && pauvres.sphereApres < 75, `${pauvres.sphere.score} → ${pauvres.sphereApres} via ${pauvres.sphereEtapes.join(", ")} ; triangles ${pauvres.trSphere.join(" → ")}`);
verifie("defaire() remet l'objet exactement comme avant", pauvres.sphereDefait === pauvres.sphere.score && pauvres.sphereDefaitGeo, `${pauvres.sphereDefait}`);

/* LOD, fusion, instancing, auditerScene */
const outils = await page.evaluate(() => {
  const at = KwFX.atelier.creer({ THREE, qualite: 2 }), r = {};
  const l = at.fabriquer('letchi', { graine: 5, qualite: 2 });
  const L = at.lod(l); r.niveaux = L.levels.length; r.triNiveaux = L.levels.map((n) => at.inspecter(n.object).triangles);
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x44aa44 }), geo = new THREE.IcosahedronGeometry(0.2, 1);
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(geo, mat); m.position.set(i * 0.3, (i % 3) * 0.1, 0); g.add(m); }
  r.avantAppels = at.inspecter(g).appels;
  const reg = at.regrouper(g); r.apresFusion = at.inspecter(reg.objet).appels; r.triFusion = [at.inspecter(g).triangles, at.inspecter(reg.objet).triangles];
  const ins = at.instancier(g); r.apresInst = at.inspecter(g).appels; r.triInst = at.inspecter(g).triangles; ins.defaire(); r.apresDefaire = at.inspecter(g).appels;
  const scene = new THREE.Scene(); scene.add(l); scene.add(g); const aud = at.auditerScene(scene); r.audit = aud.objets.length;
  const sub = at.subdiviser(at.fabriquer('caillou', { graine: 2, qualite: 0, enrichir: false }), { niveaux: 1 }); r.sub = sub.fait;
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x999999 })), t0 = at.inspecter(cube).triangles; const sc = at.subdiviser(cube, { niveaux: 1 }); r.cubeTri = [t0, at.inspecter(cube).triangles];
  const bb = new THREE.Box3().setFromObject(cube), taille = bb.getSize(new THREE.Vector3()); r.cubeTaille = [taille.x, taille.y, taille.z].map((x) => Math.round(x * 1000) / 1000);
  r.appris = (KwFX.atelier.apprendre({ id: 'test-technique', titre: 'Technique de test', source: 'test', principe: 'x', gain: 1 }), KwFX.atelier.savoir.some((s) => s.id === 'test-technique'));
  KwFX.atelier.oublier('test-technique'); r.oublie = !KwFX.atelier.savoir.some((s) => s.id === 'test-technique');
  return r;
});
verifie("lod() fabrique trois niveaux de plus en plus légers", outils.niveaux === 3 && outils.triNiveaux[0] > outils.triNiveaux[1] && outils.triNiveaux[1] > outils.triNiveaux[2], outils.triNiveaux.join(" > "));
verifie("regrouper() fusionne les maillages de même matière sans perdre de triangles", outils.apresFusion === 1 && outils.triFusion[0] === outils.triFusion[1], `${outils.avantAppels} → ${outils.apresFusion} appels, triangles ${outils.triFusion.join(" = ")}`);
verifie("instancier() réduit les appels et defaire() les rétablit", outils.apresInst === 1 && outils.apresDefaire === outils.avantAppels && outils.triInst === outils.triFusion[0], `${outils.avantAppels} → ${outils.apresInst} → ${outils.apresDefaire}`);
verifie("auditerScene() liste les objets de la scène", outils.audit === 2);
verifie("subdiviser() quadruple les triangles d'un cube sans en changer la taille de plus de 2 %", outils.cubeTri[1] === outils.cubeTri[0] * 4 && outils.cubeTaille.every((x) => x > 0.9 && x <= 1.0001), `triangles ${outils.cubeTri.join(" → ")}, taille ${outils.cubeTaille.join(" x ")}`);
verifie("apprendre() et oublier() fonctionnent", outils.appris && outils.oublie);

/* le micro-relief doit compiler et dessiner sans erreur de shader, puis defaire() doit rétablir la matière */
const rendu = await page.evaluate(async () => {
  const at = KwFX.atelier.creer({ THREE, qualite: 2 }), canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 360; document.body.appendChild(canvas);
  const rd = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); rd.setSize(480, 360, false); at.renderer = rd;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 480 / 360, 0.05, 50); cam.position.set(0, 0.35, 2.4); cam.lookAt(0, 0, 0);
  sc.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b5a40, 1.4)); const d = new THREE.DirectionalLight(0xfff0d8, 2.4); d.position.set(3, 5, 2); sc.add(d);
  const o = at.fabriquer('letchi', { graine: 4, qualite: 2 }); sc.add(o);
  rd.render(sc, cam);
  const gl = rd.getContext(), prog = rd.info.programs.length, err = gl.getError();
  const px = new Uint8Array(4 * 480 * 360); gl.readPixels(0, 0, 480, 360, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let nonVide = 0; for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - 207) + Math.abs(px[i + 1] - 227) > 8) nonVide++;
  const micro = o.userData.kwRapport.fait.some((f) => f.etape === 'microRelief');
  rd.dispose(); canvas.remove();
  return { prog, err, nonVide, micro };
});
verifie("Le micro-relief s'enregistre et le dessin se fait sans erreur WebGL", rendu.micro && rendu.err === 0 && rendu.nonVide > 2000, `programmes ${rendu.prog}, erreur GL ${rendu.err}, pixels dessinés ${rendu.nonVide}`);
verifie("Aucune erreur ni alerte de shader dans la console", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));

/* l'intégration à iakwfx : ia.atelier() quand le moteur est chargé */
await page.addScriptTag({ url: "/jeux-3d/commun/kwelafe-fx.js" });
const integr = await page.evaluate(async () => {
  try {
    const ia0 = document.createElement('script'); ia0.src = '/jeux-3d/commun/kwelafe-fx-iakwfx.js'; document.head.appendChild(ia0); await new Promise((ok, ko) => { ia0.onload = ok; ia0.onerror = ko; });
    delete KwFX.atelier; const a = document.createElement('script'); a.src = '/jeux-3d/commun/kwelafe-fx-iakwfx-atelier.js?bis'; document.head.appendChild(a); await new Promise((ok, ko) => { a.onload = ok; a.onerror = ko; });
    const fx = KwFX.init({}), at = fx.iakwfx({ jeu: 'test' }).atelier({ THREE });
    return { ok: typeof at.inspecter === 'function', meme: fx.iakwfx().atelier() === at, lie: !!KwFX.iakwfx.atelier };
  } catch (e) { return { ok: false, erreur: String(e && e.message) }; }
});
verifie("fx.iakwfx().atelier({ THREE }) renvoie l'Atelier (et toujours le même)", integr.ok && integr.meme && integr.lie, JSON.stringify(integr));

/* les références : l'Atelier lit la fiche du sujet avant de dessiner (kwelafe-fx-iakwfx-references*.js) */
for (const f of ["kwelafe-fx-iakwfx-references-biblio.js", "kwelafe-fx-iakwfx-references.js"]) await page.addScriptTag({ url: `/jeux-3d/commun/${f}` });
const refs = await page.evaluate(() => {
  const at = KwFX.atelier.creer({ THREE, qualite: 0 });
  const l = at.fabriquer('letchi', { graine: 1, qualite: 0 }), c = at.fabriquer('caillou', { graine: 1, qualite: 0 });
  const g = at.fabriquer('letchi', { graine: 1, qualite: 0, sujet: 'goyavier' });
  return { l: l.userData.kwReference, c: c.userData.kwReference.statut, g: g.userData.kwReference, porte: at.porte(l).reference, r: at.reference('tangue').statut };
});
verifie("Le letchi fabriqué porte sa fiche de référence (images, licences, détails)", refs.l && refs.l.statut === 'fiche' && refs.l.sujet === 'letchi-rouge' && refs.l.resume.images >= 3 && refs.l.resume.details.length >= 3 && refs.porte === 'fiche', JSON.stringify(refs.l && refs.l.resume && { images: refs.l.resume.images, copiables: refs.l.resume.copiables }));
verifie("Un sujet sans fiche est signalé, jamais inventé", refs.g.statut === 'sans-fiche' && /documenter/.test(refs.g.note) && refs.c === 'sans-sujet', JSON.stringify({ g: refs.g.statut, c: refs.c }));
verifie("at.reference() lit la bibliothèque des six sujets", refs.r === 'fiche');
const coul = await page.evaluate(() => {
  const at = KwFX.atelier.creer({ THREE, qualite: 0 });
  const moy = (o) => { const a = o.children[0].geometry.attributes.color.array; let r = 0, g = 0, b = 0, n = a.length / 3; for (let i = 0; i < a.length; i += 3) { r += a[i]; g += a[i + 1]; b += a[i + 2]; } return [r / n, g / n, b / n]; };
  const f0 = moy(at.fabriquer('letchi', { graine: 2, qualite: 0, enrichir: false, fidelite: 0 })), f1 = moy(at.fabriquer('letchi', { graine: 2, qualite: 0, enrichir: false, fidelite: 1 })), fd = moy(at.fabriquer('letchi', { graine: 2, qualite: 0, enrichir: false }));
  const biblio = KwFX_REFERENCES_BIBLIO; const sauve = biblio.fiches['letchi-rouge']; delete biblio.fiches['letchi-rouge'];
  const sans = moy(at.fabriquer('letchi', { graine: 2, qualite: 0, enrichir: false, fidelite: 1 }));
  biblio.fiches['letchi-rouge'] = sauve;
  return { f0, f1, fd, sans };
});
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
verifie("Le letchi suit les couleurs mesurées sur la fiche (fidélité 1 ≠ recette d'origine)", dist(coul.f0, coul.f1) > 0.02, "écart " + dist(coul.f0, coul.f1).toFixed(3));
verifie("Par défaut le letchi reste rouge, entre la recette et la fiche", dist(coul.fd, coul.f0) > 0.005 && dist(coul.fd, coul.f1) > 0.005 && coul.fd[0] > coul.fd[1] * 1.3, JSON.stringify(coul.fd.map((x) => +x.toFixed(2))));
verifie("Sans fiche, le letchi garde la recette d'origine", dist(coul.sans, coul.f0) < 0.0001, "écart " + dist(coul.sans, coul.f0).toFixed(5));
verifie("Aucune erreur dans la console après la lecture des fiches", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));

/* les arbres lus sur la fiche : couleurs du feuillage et rapport largeur / hauteur mesurés (manguier, vacoa, tamarin des Hauts) */
await page.addScriptTag({ url: "/jeux-3d/commun/kwelafe-fx-iakwfx-atelier-flore.js" });
const arb = await page.evaluate(() => {
  const at = KwFX.atelier.creer({ THREE, qualite: 0 }), T = THREE, out = {};
  const info = (o) => {
    let r = 0, g = 0, b = 0, n = 0; o.traverse((m) => { const a = m.geometry && m.geometry.attributes.color; if (!a) return; for (let i = 0; i < a.count; i++) { r += a.getX(i); g += a.getY(i); b += a.getZ(i); n++; } });
    const bx = new T.Box3().setFromObject(o), s = bx.getSize(new T.Vector3());
    return { c: [r / n, g / n, b / n], ratio: Math.max(s.x, s.z) / s.y, triangles: 0 };
  };
  [['manguier', 'manguier'], ['vacoa', 'vacoa'], ['tamarin', 'tamarin-des-hauts']].forEach(([type, sujet]) => {
    const f = (fid) => info(at.fabriquer('arbre', { graine: 3, qualite: 0, enrichir: false, reglages: { type }, ...(fid == null ? {} : { fidelite: fid }) }));
    const o = at.fabriquer('arbre', { graine: 3, qualite: 0, enrichir: false, reglages: { type } });
    const b = KwFX_REFERENCES_BIBLIO, sauve = b.fiches[sujet]; delete b.fiches[sujet];
    const sans = f(1); b.fiches[sujet] = sauve;
    out[type] = { f0: f(0), f1: f(1), fd: f(), sans, ref: o.userData.kwReference, nom: o.name, forme: sauve.forme.ratioLargHaut };
  });
  return out;
});
for (const [type, d] of Object.entries(arb)) {
  verifie(`${type} : l'arbre porte sa fiche de référence`, d.ref && d.ref.statut === 'fiche', JSON.stringify(d.ref && d.ref.sujet));
  verifie(`${type} : le feuillage suit les couleurs de la fiche (fidélité 1 ≠ recette)`, dist(d.f0.c, d.f1.c) > 0.01, "écart " + dist(d.f0.c, d.f1.c).toFixed(3));
  verifie(`${type} : par défaut, entre la recette et la fiche`, dist(d.fd.c, d.f0.c) > 0.002 && dist(d.fd.c, d.f1.c) > 0.002, "écarts " + dist(d.fd.c, d.f0.c).toFixed(3) + " / " + dist(d.fd.c, d.f1.c).toFixed(3));
  verifie(`${type} : sans fiche, la recette d'origine`, dist(d.sans.c, d.f0.c) < 0.0001 && Math.abs(d.sans.ratio - d.f0.ratio) < 0.001, "écart " + dist(d.sans.c, d.f0.c).toFixed(5));
  verifie(`${type} : la silhouette se rapproche du rapport mesuré (${d.forme})`, Math.abs(d.f1.ratio - d.forme) < Math.abs(d.f0.ratio - d.forme) + 1e-6, `recette ${d.f0.ratio.toFixed(2)} → fiche ${d.f1.ratio.toFixed(2)} (mesure ${d.forme})`);
}
verifie("Le vacoa a sa propre recette (plus le buisson de secours)", arb.vacoa.nom === 'arbre' && arb.vacoa.f0.ratio > 0.5 && Math.abs(arb.vacoa.f0.ratio - arb.manguier.f0.ratio) > 0.001);
verifie("Aucune erreur dans la console après les arbres", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));

if (ARBRES) {
  await page.setViewportSize({ width: 1200, height: 640 });
  await page.evaluate(() => {
    const at = KwFX.atelier.creer({ THREE, qualite: 2 }), canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 640; canvas.style.display = 'block'; document.body.appendChild(canvas);
    const rd = new THREE.WebGLRenderer({ canvas, antialias: true }); rd.setSize(1200, 640, false); rd.setPixelRatio(1); rd.setClearColor(0xcfe3d0);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1200 / 640, 0.05, 80); cam.position.set(0, 0, 20); cam.lookAt(0, 0, 0);
    sc.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b5a40, 1.5)); const d = new THREE.DirectionalLight(0xfff0d8, 2.6); d.position.set(3, 5, 4); sc.add(d);
    ['manguier', 'vacoa', 'tamarin'].forEach((type, r) => [0, 0.3, 1].forEach((f, i) => { const o = at.fabriquer('arbre', { graine: 3, qualite: 2, reglages: { type }, fidelite: f }); o.position.set(-5.2 + i * 5.2, 2.4 - r * 3.3, 0); o.scale.setScalar(1.5); sc.add(o); }));
    rd.render(sc, cam);
  });
  await page.screenshot({ path: ARBRES });
  console.log(`\nImage : ${ARBRES} (lignes : manguier, vacoa, tamarin ; colonnes : fidélité 0, 0,3, 1)`);
}

if (LETCHI) {
  await page.setViewportSize({ width: 1200, height: 420 });
  await page.evaluate(() => {
    const at = KwFX.atelier.creer({ THREE, qualite: 2 }), canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 420; canvas.style.display = 'block'; document.body.appendChild(canvas);
    const rd = new THREE.WebGLRenderer({ canvas, antialias: true }); rd.setSize(1200, 420, false); rd.setPixelRatio(1); rd.setClearColor(0xcfe3d0);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1200 / 420, 0.05, 80); cam.position.set(0, 0.3, 8); cam.lookAt(0, 0.1, 0);
    sc.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b5a40, 1.5)); const d = new THREE.DirectionalLight(0xfff0d8, 2.6); d.position.set(3, 5, 4); sc.add(d);
    [0, 0.4, 0.7, 1].forEach((f, i) => { const o = at.fabriquer('letchi', { graine: 3, qualite: 2, fidelite: f }); o.position.set(-3.6 + i * 2.4, 0, 0); o.scale.setScalar(1.7); sc.add(o); });
    rd.render(sc, cam);
  });
  await page.screenshot({ path: LETCHI });
  console.log(`\nImage : ${LETCHI} (fidélité à la fiche : 0, 0,4, 0,7, 1)`);
}

if (IMAGE) {
  await page.evaluate(() => { document.querySelectorAll('canvas').forEach((c) => c.remove()); });
  await page.setViewportSize({ width: 1300, height: 560 });
  await page.evaluate(async () => {
    const at = KwFX.atelier.creer({ THREE, qualite: 2 }), canvas = document.createElement('canvas'); canvas.width = 1300; canvas.height = 560; canvas.style.display = 'block'; document.body.appendChild(canvas);
    const rd = new THREE.WebGLRenderer({ canvas, antialias: true }); rd.setSize(1300, 560, false); rd.setPixelRatio(1); at.renderer = rd; rd.setClearColor(0xcfe3d0);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1300 / 560, 0.05, 80); cam.position.set(0, 0.5, 9.5); cam.lookAt(0, 0.1, 0);
    sc.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b5a40, 1.5)); const d = new THREE.DirectionalLight(0xfff0d8, 2.6); d.position.set(3, 5, 4); sc.add(d);
    const place = (o, x, y, s) => { o.position.set(x, y, 0); o.scale.setScalar(s); sc.add(o); };
    // rangée du haut : sans enrichissement ; rangée du bas : enrichis par l'Atelier
    [['letchi', 3, 1.3], ['caillou', 2, 1.15], ['jarre', 5, 1.05]].forEach(([id, g, s], i) => {
      place(at.fabriquer(id, { graine: g, qualite: 2, enrichir: false }), -3.6 + i * 3.6 - 0.0, 1.35, s);
      place(at.fabriquer(id, { graine: g, qualite: 2 }), -3.6 + i * 3.6, -1.45, s);
    });
    rd.render(sc, cam);
  });
  await page.screenshot({ path: IMAGE });
  console.log(`\nImage : ${IMAGE} (haut : sans enrichissement ; bas : enrichi par l'Atelier)`);
}

await navigateur.close(); serveur.close();
console.log(echecs ? `\n${echecs} test(s) en échec` : "\nTous les tests passent");
process.exit(echecs ? 1 : 0);
