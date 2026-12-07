#!/usr/bin/env node
// Test navigateur (Chrome headless, rendu logiciel SwiftShader) du module KwFX Forêt dense : construit la forêt avec le vrai three.js du dépôt,
// vérifie l'absence d'erreur, le nombre d'appels de dessin, la libération, et prend des captures paysage ET portrait (dossier de sortie : 1er argument).
import http from "node:http"; import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public"); const SORTIE = process.argv[2] || "/tmp/cap"; mkdirSync(SORTIE, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript; charset=utf-8" };
const PAGE = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><canvas id=c></canvas>
<script src="/jeux-3d/commun/kwelafe-fx-flore-biblio.js"></script><script src="/jeux-3d/commun/kwelafe-fx-flore-monde.js"></script><script src="/jeux-3d/commun/kwelafe-fx-foret-dense.js"></script>
<script type=module>import * as THREE from "/jeux-3d/commun/three.module.js"; window.THREE = THREE; window.pret = true;</script>`;
const srv = http.createServer((q, r) => { if (q.url.startsWith("/__t.html")) { r.writeHead(200, { "content-type": "text/html" }); return r.end(PAGE); }
  const f = join(PUBLIC, decodeURIComponent(q.url.split("?")[0])); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let ok = 0, ko = 0; const t = (n, c, d) => { if (c) ok++; else { ko++; console.log("ÉCHEC", n, d || ""); } };
const erreurs = [];
for (const [nom, w, h] of [["paysage", 960, 540], ["portrait", 540, 960]]) {
  const page = await nav.newPage({ viewport: { width: w, height: h } }); page.on("pageerror", (e) => erreurs.push(nom + " " + e)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(nom + " " + m.text()); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/__t.html`); await page.waitForFunction("window.pret === true", null, { timeout: 20000 });
  const r = await page.evaluate(({ w, h }) => {
    const T = window.THREE, F = window.KwFX_FORET_DENSE, o = {};
    const canvas = document.getElementById("c"); const rend = new T.WebGLRenderer({ canvas, antialias: false }); rend.setSize(w, h, false); canvas.style.width = w + "px"; canvas.style.height = h + "px";
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(65, w / h, 0.1, 400);
    scene.add(new T.HemisphereLight(0xdcebdc, 0x4a5a3c, 2.0)); const sun = new T.DirectionalLight(0xfff1c8, 1.4); sun.position.set(30, 60, 20); scene.add(sun);
    const sol = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshLambertMaterial({ color: 0x2f4a26 })); sol.rotation.x = -Math.PI / 2; scene.add(sol);
    const sentier = [{ x: -60, z: 0 }, { x: -20, z: 4 }, { x: 20, z: -2 }, { x: 60, z: 6 }];
    const plan = F.planifier({ profil: "bebour", graine: 7, qualite: "moyen", sentier }); o.instances = plan.instances.length; o.parStrate = plan.parStrate; o.percees = plan.percees.length;
    const t0 = performance.now(); const foret = F.appliquer(T, scene, plan, { meteo: "brume", heure: 11 }); o.construction = Math.round(performance.now() - t0);
    cam.position.set(-34, 1.7, 2.2); cam.lookAt(0, 3.5, 2); for (let i = 0; i < 4; i++) foret.maj(0.016, cam);
    rend.render(scene, cam); o.stats = foret.stats(); o.appelsRendu = rend.info.render.calls; o.triangles = rend.info.render.triangles;
    o.gl = rend.getContext().getError();
    window.__foret = foret; window.__rend = rend; window.__scene = scene; window.__cam = cam; window.__plan = plan; return o;
  }, { w, h });
  await page.screenshot({ path: join(SORTIE, `foret-dense-${nom}.png`) });
  t(nom + " : forêt construite", r.instances > 1500, r.instances);
  t(nom + " : peu d'appels de dessin (< 24, dont 2 pour les racines et les lianes du pied)", r.appelsRendu < 24, r.appelsRendu);
  t(nom + " : aucune erreur WebGL", r.gl === 0, r.gl);
  console.log(nom, JSON.stringify(r));
  if (nom === "paysage") {
    const q = await page.evaluate(() => {
      const f = window.__foret, o = {}; o.moyen = f.stats().instances; f.regler("faible"); o.faible = f.stats().instances; f.regler("moyen"); o.retour = f.stats().instances;
      window.__rend.render(window.__scene, window.__cam); o.apresRegler = window.__rend.info.render.calls;
      const ge = window.__rend.info.memory.geometries; f.liberer(); o.geoApres = window.__rend.info.memory.geometries; o.geoAvant = ge; o.fog = window.__scene.fog; o.enfants = window.__scene.children.length; return o;
    });
    t("régler faible retire des plantes", q.faible < q.moyen, JSON.stringify(q)); t("régler moyen les remet", q.retour === q.moyen, JSON.stringify(q));
    t("libérer : plus de brume ni de groupe", q.fog === null && q.enfants === 3, JSON.stringify(q)); console.log("qualité", JSON.stringify(q));
  }
  await page.close();
}
t("aucune erreur de page", erreurs.length === 0, erreurs.join(" | "));
await nav.close(); srv.close(); console.log(ko ? `${ko} échec(s), ${ok} réussis` : `${ok} tests réussis`); process.exit(ko ? 1 : 0);
