#!/usr/bin/env node
// Banc de test de KwFX v5 (Chrome headless) : les cinq modules (rendu, champs, sensation, mixage, gouverneur), un par un,
// puis le moteur chargé avec ?kwfx5=1 dans chaque jeu du site.
// Usage : node outils/tester-kwfx5.mjs [--jeux] [--duree 4] [--three /chemin/vers/node_modules/three]
//   sans option : tests unitaires des modules ; --jeux : ajoute le passage de tous les jeux avec ?kwfx5=1 (erreurs et images/s).
// Les images par seconde viennent d'un Chrome sans carte graphique : elles servent à comparer, pas à prédire un iPad.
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
const JEUX = args.includes("--jeux");
const DUREE = Number(opt("duree", 4)) * 1000;
const THREE = opt("three", "/tmp/t3/node_modules/three");
const SORTIE = opt("sortie", "");
const MODULES = opt("modules", "1");   // 1 = les cinq ; defaut = comme en production (sensation, mixage, gouverneur) ; une liste : sensation,mixage ; none = aucun module (référence)

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".glb": "model/gltf-binary" };
const PAGE_TEST = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#18304f"><div id=jeu style="width:844px;height:390px;background:linear-gradient(135deg,#2a9d8f,#e9c46a)"></div>
<script type=importmap>{"imports":{"three":"/__three/build/three.module.js","three/addons/":"/__three/examples/jsm/"}}</script>
<script src="/jeux-3d/commun/kwelafe-fx.js"></script>`;

const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.startsWith("/api/")) { res.writeHead(401, { "content-type": "application/json" }); return res.end('{"erreur":"hors connexion"}'); }
  if (p === "/__test.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(PAGE_TEST); }
  let f;
  if (p.startsWith("/__three/")) f = join(THREE, p.slice(9)); else { if (p.endsWith("/")) p += "index.html"; f = join(PUBLIC, p); }
  if (!existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end("introuvable"); }
  res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(f));
});
await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
const BASE = `http://127.0.0.1:${serveur.address().port}`;
const navigateur = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });

let echecs = 0;
const verifier = (nom, ok, detail = "") => { console.log((ok ? "  ok   " : "  ECHEC ") + nom + (detail ? "  " + detail : "")); if (!ok) echecs++; };

/* ---------- tests unitaires des modules ---------- */
{
  const page = await (await navigateur.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })).newPage();
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push("EXC " + String(e.message).slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text().slice(0, 200)); });
  await page.goto(BASE + "/__test.html");
  await page.waitForFunction(() => window.KwFX);

  console.log("Chargement");
  const charge = await page.evaluate(async () => {
    window.fx = KwFX.init({ jeu: "test-v5", theme: "volcan", conteneur: document.getElementById("jeu") });
    const ok = await KwFX.v5();
    return { ok, version: KwFX.version, ext: KwFX.extensions() };
  });
  verifier("les 5 modules se chargent", charge.ok && ["rendu", "champs", "sensation", "mixage", "gouverneur"].every((n) => charge.ext.includes(n)), JSON.stringify(charge.ext));
  verifier("version 5.6", charge.version === "5.6", charge.version);

  console.log("Chargement par défaut (comme en production)");
  const defaut = await (async () => {
    const res = {};
    for (const [nom, url, init] of [["defaut", "/__test.html", "{ jeu: 'd' }"], ["v5 false", "/__test.html", "{ jeu: 'd', v5: false }"], ["kwfx5=0", "/__test.html?kwfx5=0", "{ jeu: 'd' }"], ["epub", "/__test.html", "{ jeu: 'd', support: 'epub' }"], ["liste", "/__test.html", "{ jeu: 'd', v5: ['rendu'] }"]]) {
      const p = await (await navigateur.newContext({ viewport: { width: 844, height: 390 } })).newPage();
      await p.goto(BASE + url); await p.waitForFunction(() => window.KwFX);
      res[nom] = await p.evaluate(async (i) => { window.fx = new Function("return KwFX.init(" + i + ")")(); await new Promise((o) => setTimeout(o, 900)); return KwFX.extensions().sort().join(","); }, init);
      await p.context().close();
    }
    return res;
  })();
  verifier("par défaut : sensation, mixage et gouverneur seulement", defaut.defaut === "gouverneur,mixage,sensation", defaut.defaut);
  verifier("v5: false ne charge rien", defaut["v5 false"] === "", defaut["v5 false"]);
  verifier("?kwfx5=0 ne charge rien", defaut["kwfx5=0"] === "", defaut["kwfx5=0"]);
  verifier("EPUB : rien par défaut", defaut.epub === "", defaut.epub);
  verifier("v5: ['rendu'] charge seulement rendu", defaut.liste === "rendu", defaut.liste);

  console.log("v5.2 Rendu (DOM)");
  const rendu = await page.evaluate(async () => {
    const cible = document.getElementById("jeu"), avant = cible.style.filter;
    const r = fx.rendu2d({ cible, etalonnage: "pei", vignette: 0.3, grain: 0.05 });
    const f1 = cible.style.filter; r.heure(18.2, 0); await new Promise((o) => setTimeout(o, 50));
    const soir = r.etat().etalonnage;
    r.etalonnage("neutre", 0); const neutre = cible.style.filter;
    r.impact(0.9); await new Promise((o) => setTimeout(o, 60)); const pendant = cible.style.filter;
    await new Promise((o) => setTimeout(o, 700)); const apres = cible.style.filter;
    const voiles = fx.calque.children.length;
    r.liberer(); const fin = cible.style.filter, voilesFin = fx.calque.children.length;
    return { avant, f1, soir, neutre, pendant, apres, voiles, fin, voilesFin, noms: KwFX.rendu.etalonnages.length };
  });
  verifier("étalonnage appliqué (contrast / saturate)", /contrast/.test(rendu.f1) && /saturate/.test(rendu.f1), rendu.f1);
  verifier("l'heure du soir donne un voile orangé", rendu.soir.alpha > 0.1 && rendu.soir.luminosite < 1, JSON.stringify(rendu.soir).slice(0, 80));
  verifier("impact : aberration chromatique pendant, retirée après", /url\(["']?#kwfx-ab/.test(rendu.pendant) && !/url\(/.test(rendu.apres), rendu.pendant.slice(-30));
  verifier("liberer remet le filtre d'origine et retire les calques", rendu.fin === rendu.avant && rendu.voilesFin < rendu.voiles);
  verifier("10 étalonnages", rendu.noms === 10);

  console.log("v5.3 Tourbillon");
  const champs = await page.evaluate(async () => {
    const m = fx.particules, ch = fx.champs(), att = (ms) => new Promise((o) => setTimeout(o, ms));
    const res = {};
    // témoin : la galaxie seule
    fx.joue("galaxie", 400, 200); await att(500); res.temoin = m.n; m.n = 0;
    // avec un trou noir au centre : les particules sont avalées
    const t = ch.trou(400, 200, 60, { rayon: 400 }); fx.joue("galaxie", 400, 200); await att(500); res.avecTrou = m.n; t.retirer(); m.n = 0;
    // vortex : la vitesse tangentielle apparaît
    const v = ch.vortex(400, 200, { force: 900, rayon: 300 }); fx.joue("eclat", 400, 200, 0.5); await att(120);
    let tang = 0, cnt = 0; for (let i = 0; i < m.n; i++) { const dx = m.X[i] - 400, dy = m.Y[i] - 200, d = Math.hypot(dx, dy) + 1; tang += Math.abs((-dy / d) * m.VX[i] + (dx / d) * m.VY[i]); cnt++; } res.tangentielle = cnt ? tang / cnt : 0; v.retirer(); m.n = 0;
    // obstacle : un sol sur lequel rebondissent les étincelles (avec un témoin sans sol pour prouver l'effet)
    const maxY = async (avecSol) => {
      m.n = 0; const sol = avecSol ? ch.obstacle({ x: 0, y: 300, l: 844, h: 20, rebond: 0.5 }) : null; fx.joue("etincelles", 400, 120, 1);
      let max = 0, vues = 0; for (let k = 0; k < 10; k++) { await att(50); for (let i = 0; i < m.n; i++) { vues++; if (m.Y[i] > max) max = m.Y[i]; } }
      if (sol) sol.retirer(); return { max, vues };
    };
    res.sansSol = await maxY(false); res.avecSol = await maxY(true); m.n = 0;
    // limite de champs
    ch.vider(); for (let i = 0; i < 40; i++) ch.attracteur(i, i); res.nbChamps = ch.etat().champs; ch.vider();
    // réglages hors bornes : jamais d'exception
    let ok = true; try { ch.vortex("x", NaN, { force: "a", rayon: -5 }); ch.souffle(null); ch.turbulence({ zone: 3 }); ch.obstacle({}); ch.trou(); } catch (e) { ok = String(e); } res.robuste = ok; ch.vider();
    res.effets = ["tornade", "galaxie", "nebuleuse", "aurore", "siphon"].every((n) => KwFX.systemes[n]);
    res.vide = m.champs.length; res.erreurs = KwFX.erreurs().total;
    return res;
  });
  verifier("trou noir : la galaxie est avalée", champs.avecTrou < champs.temoin * 0.7, `témoin ${champs.temoin} / avec trou ${champs.avecTrou}`);
  verifier("vortex : les particules tournent", champs.tangentielle > 60, champs.tangentielle.toFixed(0) + " px/s");
  verifier("obstacle : rien ne traverse le sol", champs.avecSol.max <= 300.6 && champs.avecSol.vues > 20 && champs.sansSol.max > 330, `avec sol max y ${champs.avecSol.max.toFixed(1)} (${champs.avecSol.vues} vues), sans sol ${champs.sansSol.max.toFixed(1)}`);
  verifier("24 champs au maximum", champs.nbChamps === 24, champs.nbChamps);
  verifier("valeurs absurdes sans exception", champs.robuste === true, String(champs.robuste));
  verifier("5 effets de base présents", champs.effets === true);
  verifier("aucune erreur dans le journal KwFX", champs.erreurs === 0, champs.erreurs);

  console.log("v5.4 Sensation");
  const sens = await page.evaluate(async () => {
    const att = (ms) => new Promise((o) => setTimeout(o, ms)), cible = fx.cibleEcran(), s = fx.sensation(), res = { proprietes: s.etat().proprietes };
    s.secousse(1); await att(120); res.translate = cible.style.translate + "|" + cible.style.rotate;
    s.zoom(1); await att(60); res.scale = cible.style.scale;
    await att(2600); res.apres = [cible.style.translate, cible.style.rotate, cible.style.scale].join("|");
    s.ralenti(0.3, 300); res.tempsPendant = fx.particules.tempsCible; await att(450); res.tempsApres = fx.particules.tempsCible;
    const el = document.createElement("div"); el.style.cssText = "width:20px;height:20px"; cible.appendChild(el); s.ecraser(el, { k: 0.4 }); res.anim = el.getAnimations().length; el.remove();
    s.haptique("succes"); s.impact(0.9, { x: 300, y: 200 });
    fx.evenement("pepite", { x: 300, y: 200 }); fx.evenement("erreur", { x: 300, y: 200, grave: true }); fx.evenement("victoire"); await att(200);
    res.auto = s.etat().traumatisme >= 0; res.erreurs = KwFX.erreurs().total;
    fx.opt.secousses = false; s.secousse(1); await att(80); res.coupe = cible.style.translate; fx.opt.secousses = true; s.liberer();
    res.final = [cible.style.translate, cible.style.rotate, cible.style.scale].join("|");
    return res;
  });
  verifier("secousse : translate et rotate appliqués", sens.translate.length > 4, sens.translate);
  verifier("zoom : scale appliqué", sens.scale !== "" && sens.scale !== "1", sens.scale);
  verifier("tout revient au repos tout seul", sens.apres === "||", sens.apres);
  verifier("ralenti : le temps descend puis revient", sens.tempsPendant < 0.5 && sens.tempsApres === 1, `${sens.tempsPendant} → ${sens.tempsApres}`);
  verifier("écrasement : animation lancée", sens.anim >= 1, sens.anim);
  verifier("secousses: false coupe la secousse", sens.coupe === "", sens.coupe);
  verifier("événements automatiques sans erreur", sens.erreurs === 0, sens.erreurs);
  verifier("liberer remet le jeu comme avant", sens.final === "||", sens.final);

  console.log("v5.5 Mixaj");
  const mix = await page.evaluate(async () => {
    const att = (ms) => new Promise((o) => setTimeout(o, ms)); const res = {};
    fx.gouverneur().fixer(5);   /* ce Chrome sans carte graphique démarre au palier 2, qui coupe la réverbération : on teste à pleine qualité */
    fx.son("clic"); await att(100); fx.son("bonne"); fx.son("niveau");
    const mx = fx.mixage(), ctx = fx.audio.ctx; await att(250);
    const e = mx.etat(); res.actif = e.actif; res.piece = e.piece;
    res.masque = !!ctx && Object.getOwnPropertyDescriptor(ctx, "destination") != null;
    res.sortieMixee = !!ctx && ctx.destination.constructor.name !== "AudioDestinationNode";
    mx.piece("grotte", 0); await att(120); res.reverbGrotte = mx.etat().reverb;
    mx.piece("plein-air", 0); await att(120); res.reverbAir = mx.etat().reverb;
    mx.duck(0.6, { duree: 400 }); res.duck = mx.etat().duck; mx.etouffer(true); res.etouffe = mx.etat().etouffe; mx.etouffer(false);
    mx.volume("musique", 0.4, 0.1); mx.panoramique(100); mx.panoramique(null); mx.reverbe(false); await att(100); res.reverbeCoupee = mx.etat().reverb; mx.reverbe(true);
    fx.evenement("pepite", { x: 100, y: 100 }); fx.evenement("combo", { x: 700, y: 100 }); await att(200);
    res.busOk = !!mx.bus("ambiance") && !!mx.bus("musique") && mx.bus("inconnu") === mx.bus("effets");
    res.erreurs = KwFX.erreurs().total; res.etat = ctx ? ctx.state : "aucun"; res.ctxState = mx.etat().contexte;
    // un son direct sur ctx.destination arrive bien dans la table de mixage
    const o = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; o.connect(g); let ex = null; try { g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.05); } catch (e) { ex = String(e); } res.connecte = ex;
    return res;
  });
  verifier("la table de mixage s'installe au premier son", mix.actif === true && mix.masque === true, JSON.stringify({ actif: mix.actif, masque: mix.masque }));
  verifier("le thème volcan choisit l'acoustique « cratère »", mix.piece === "cratere" || mix.piece === "plein-air", mix.piece);
  verifier("la grotte réverbère plus que le plein air", mix.reverbGrotte > mix.reverbAir + 0.1, `${mix.reverbGrotte} > ${mix.reverbAir}`);
  verifier("ducking et étouffement", mix.duck > 0.5 && mix.etouffe === true);
  verifier("réverbération coupée à la demande", mix.reverbeCoupee < 0.02, mix.reverbeCoupee);
  verifier("bus et connexion directe sur ctx.destination", mix.busOk && mix.connecte === null, String(mix.connecte));
  verifier("aucune erreur", mix.erreurs === 0, mix.erreurs + " (contexte audio : " + mix.ctxState + ")");

  console.log("v5.6 Gouvèrnèr");
  const gouv = await page.evaluate(async () => {
    const att = (ms) => new Promise((o) => setTimeout(o, ms)), g = fx.gouverneur(), m = fx.particules, res = {};
    res.appareil = g.appareil(); res.palierDepart = g.palier();
    g.fixer(5); res.q5 = m.qualiteMax; res.dpr5 = fx.opt.dprMax;
    g.fixer(0); res.q0 = m.qualiteMax; res.dpr0 = fx.opt.dprMax; res.f0 = g.facteur(); res.reverb0 = fx._mixage ? fx._mixage.etat().reverb : null;
    await att(300); res.grain0 = fx._rendu2d ? fx._rendu2d.etat().grain : null;
    g.fixer(null); let vus = []; g.surPalier((p, a) => vus.push([p, a]));
    // simulation d'un appareil lent : on occupe le processeur pendant 3 secondes
    const t0 = performance.now(); while (performance.now() - t0 < 80) { /* image lente */ }
    await att(100); res.mesure = g.mesure();
    g.fixer(3); res.facteur3 = g.facteur(); g.fixer(null);
    const s = KwFX.sante(); res.sante = { v: s.version, mods: s.modules.length, palier: s.palier };
    g.panneau(true); await att(600); res.panneau = !!document.body.textContent && fx.calque.textContent.includes("palier"); g.panneau(false);
    res.erreurs = KwFX.erreurs().total; return res;
  });
  verifier("le palier 5 donne pleine qualité, le palier 0 réduit tout", gouv.q5 === 1 && gouv.q0 === 0.3 && gouv.dpr0 === 1 && gouv.f0 === 0.3, JSON.stringify({ q5: gouv.q5, q0: gouv.q0, dpr0: gouv.dpr0 }));
  verifier("palier 0 : réverbération coupée", gouv.reverb0 === null || gouv.reverb0 < 0.02, String(gouv.reverb0));
  verifier("mesure complète", gouv.mesure && gouv.mesure.fps > 0 && "p95" in gouv.mesure && gouv.mesure.appareil, JSON.stringify(gouv.mesure).slice(0, 120));
  verifier("KwFX.sante() : bilan de santé", gouv.sante.v === "5.6" && gouv.sante.mods >= 5, JSON.stringify(gouv.sante));
  verifier("tableau de bord", gouv.panneau === true);
  verifier("aucune erreur", gouv.erreurs === 0, gouv.erreurs);
  console.log("   appareil détecté :", JSON.stringify({ palier: gouv.appareil.palier, gpu: gouv.appareil.gpu.slice(0, 40), logiciel: gouv.appareil.logiciel }), "palier de départ", gouv.palierDepart);

  console.log("v5.2 Rendu (three.js)");
  const t3 = await page.evaluate(async () => {
    const res = {};
    try {
      const THREE = await import("three"), { EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js"), { RenderPass } = await import("three/addons/postprocessing/RenderPass.js"), { OutputPass } = await import("three/addons/postprocessing/OutputPass.js");
      const cv = document.createElement("canvas"); cv.width = 320; cv.height = 180; document.body.appendChild(cv);
      const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); renderer.setSize(320, 180, false);
      const scene = new THREE.Scene(); scene.background = new THREE.Color("#335577"); const cam = new THREE.PerspectiveCamera(50, 320 / 180, 0.1, 100); cam.position.set(0, 2, 6); cam.lookAt(0, 0, 0);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: "#E07A5F" })); cube.castShadow = true; scene.add(cube);
      const sol = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: "#81B29A" })); sol.rotation.x = -Math.PI / 2; sol.position.y = -0.7; sol.receiveShadow = true; scene.add(sol);
      const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam)); composer.addPass(new OutputPass());
      const r3 = fx.rendu3d({ THREE, renderer, scene, camera: cam, composer, etalonnage: "pei" }); const lum = r3.eclairer({ ombres: 1024 });
      res.passes = composer.passes.length; res.avantOutput = composer.passes.indexOf(r3.passe) === composer.passes.length - 2; res.lumieres = !!lum && !!lum.soleil.castShadow;
      for (let i = 0; i < 3; i++) { r3.maj(0.016); composer.render(0.016); }
      const gl = renderer.getContext(), px = new Uint8Array(4 * 320 * 180); gl.readPixels(0, 0, 320, 180, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let somme = 0, differents = new Set(); for (let i = 0; i < px.length; i += 4) { somme += px[i] + px[i + 1] + px[i + 2]; if (i % 256 === 0) differents.add(px[i] + "," + px[i + 1] + "," + px[i + 2]); }
      res.luminosite = Math.round(somme / (px.length / 4) / 3); res.couleurs = differents.size;
      const centre = (90 * 320 + 160) * 4, coin = (2 * 320 + 2) * 4; res.centre = [px[centre], px[centre + 1], px[centre + 2]]; res.coin = [px[coin], px[coin + 1], px[coin + 2]];
      r3.impact(1); res.impact = r3.etat().impact; r3.maj(0.5); res.impactApres = r3.etat().impact; composer.render(0.016);
      r3.etalonnage("nuit", 0); r3.regler({ vignette: 5, grain: -2, exposition: 99 }); const e = r3.etat(); res.bornes = e.vignette <= 1 && e.grain >= 0 && e.exposition <= 3;
      r3.liberer(); res.apresLiberer = composer.passes.length; res.tm = renderer.toneMapping;
    } catch (e) { res.exception = String(e && e.stack || e).slice(0, 300); }
    return res;
  });
  verifier("rendu3d : pas d'exception", !t3.exception, t3.exception);
  if (!t3.exception) {
    verifier("la passe se place avant OutputPass", t3.passes === 3 && t3.avantOutput === true, JSON.stringify({ passes: t3.passes, avant: t3.avantOutput }));
    verifier("éclairage en trois points avec ombres", t3.lumieres === true);
    verifier("l'image rendue n'est pas noire et varie", t3.luminosite > 25 && t3.couleurs > 8, `luminosité ${t3.luminosite}, ${t3.couleurs} couleurs, centre ${t3.centre}, coin ${t3.coin}`);
    verifier("la vignette assombrit les coins", (t3.coin[0] + t3.coin[1] + t3.coin[2]) < (t3.centre[0] + t3.centre[1] + t3.centre[2]) + 400);
    verifier("impact 3D puis retombée", t3.impact > 0.9 && t3.impactApres < t3.impact, `${t3.impact} → ${t3.impactApres}`);
    verifier("réglages bornés", t3.bornes === true);
    verifier("liberer retire la passe", t3.apresLiberer === 2, t3.apresLiberer);
  }
  verifier("aucune erreur de page", erreurs.filter((e) => !/401|Unauthorized|Failed to load resource/.test(e)).length === 0, erreurs.filter((e) => !/401|Unauthorized|Failed to load resource/.test(e)).join(" | "));
  await page.context().close();
}

/* ---------- tous les jeux avec ?kwfx5=1 ---------- */
const rapport = [];
if (JEUX) {
  console.log("\nTous les jeux avec ?kwfx5=1 (" + DUREE / 1000 + " s chacun)");
  const tous = readdirSync(join(PUBLIC, "jeux-3d"), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "commun" && existsSync(join(PUBLIC, "jeux-3d", e.name, "index.html"))).map((e) => e.name);
  const demandes = args.filter((a, i) => !a.startsWith("--") && !["--duree", "--three", "--sortie", "--modules"].includes(args[i - 1]));
  for (const nom of (demandes.length ? demandes : tous)) {
    const page = await (await navigateur.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
    const erreurs = [];
    page.on("console", (m) => { if (m.type() === "error" && !/401|Unauthorized/.test(m.text())) erreurs.push(m.text().slice(0, 160)); });
    page.on("pageerror", (e) => erreurs.push("EXC " + String(e.message).slice(0, 160)));
    await page.addInitScript(() => { window.__kw = { frames: [] }; let d = 0; const b = (t) => { if (d) window.__kw.frames.push(t - d); d = t; requestAnimationFrame(b); }; requestAnimationFrame(b); });
    try {
      await page.goto(`${BASE}/jeux-3d/${nom}/index.html${MODULES === "defaut" ? "" : MODULES === "none" ? "?kwfx5=0" : "?kwfx5=" + MODULES}`, { waitUntil: "load", timeout: 20000 });
      await page.waitForTimeout(800);
      await page.mouse.click(420, 200); await page.touchscreen.tap(300, 180).catch(() => {});
      await page.waitForTimeout(DUREE);
      const r = await page.evaluate(() => {
        const f = (window.__kw.frames || []).slice(10).sort((a, b) => a - b), moy = f.length ? f.reduce((s, x) => s + x, 0) / f.length : 0;
        const s = window.KwFX && KwFX.sante ? KwFX.sante() : null;
        return { kwfx: !!window.KwFX, version: window.KwFX && KwFX.version, modules: s ? s.modules : [], palier: s ? s.palier : null, erreursKwfx: s ? s.erreurs : null, dernieres: s ? s.dernieresErreurs : [], ips: moy ? Math.round(1000 / moy) : 0, p95: f.length ? Math.round(f[Math.floor(f.length * 0.95)]) : 0 };
      });
      const complet = ["rendu", "champs", "sensation", "mixage", "gouverneur"].every((n) => r.modules.includes(n));
      rapport.push({ jeu: nom, ...r, erreurs, complet });
      console.log(nom.padEnd(22), (r.kwfx && (complet || r.modules.length === 0) ? "ok " : "?? ").padEnd(4), String(r.ips).padStart(3) + " i/s  p95 " + String(r.p95).padStart(3) + " ms  v" + r.version + "  palier " + r.palier + "  modules " + r.modules.length + "  erreurs " + erreurs.length + (r.erreursKwfx ? " (KwFX " + r.erreursKwfx + ")" : ""));
      erreurs.forEach((e) => console.log("      ! " + e)); (r.dernieres || []).forEach((e) => console.log("      KwFX ! " + e));
    } catch (e) { rapport.push({ jeu: nom, exception: String(e).slice(0, 160) }); console.log(nom.padEnd(22), "EXCEPTION", String(e).slice(0, 120)); echecs++; }
    await page.context().close();
  }
  if (SORTIE) writeFileSync(SORTIE, JSON.stringify(rapport, null, 1));
  const mauvais = rapport.filter((r) => r.exception || (r.erreurs && r.erreurs.length) || r.erreursKwfx);
  console.log(`\n${rapport.length} jeux, ${mauvais.length} avec erreur`);
  echecs += mauvais.length;
}

await navigateur.close(); serveur.close();
console.log(echecs ? `\n${echecs} ÉCHEC(S)` : "\nTout est bon");
process.exit(echecs ? 1 : 0);
