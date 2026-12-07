#!/usr/bin/env node
// Test navigateur (Chrome headless, rendu logiciel SwiftShader) du module KwFX Cascade : construit chaque cascade avec le vrai three.js du dépôt,
// vérifie l'absence d'erreur (shaders compilés), le nombre d'appels de dessin, la météo, régler, libérer, et prend des captures paysage ET portrait
// (dossier de sortie : 1er argument).
import http from "node:http"; import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public"); const SORTIE = process.argv[2] || "/tmp/cap-cascade"; mkdirSync(SORTIE, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript; charset=utf-8" };
const PAGE = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><canvas id=c></canvas>
<script src="/jeux-3d/commun/kwelafe-fx-cascade.js"></script>
<script type=module>import * as THREE from "/jeux-3d/commun/three.module.js"; window.THREE = THREE; window.pret = true;</script>`;
const srv = http.createServer((q, r) => { if (q.url.startsWith("/__t.html")) { r.writeHead(200, { "content-type": "text/html" }); return r.end(PAGE); }
  const f = join(PUBLIC, decodeURIComponent(q.url.split("?")[0])); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let ok = 0, ko = 0; const t = (n, c, d) => { if (c) ok++; else { ko++; console.log("ÉCHEC", n, d || ""); } };
const erreurs = [];
const SCENES = [["voile", "normal", 9], ["langevin", "normal", 9], ["prisme", "normal", 9], ["torrent", "normal", 9], ["voile", "crue", 12], ["voile", "sec", 12]];
for (const [orient, w, h] of [["paysage", 960, 540], ["portrait", 540, 960]]) {
  const page = await nav.newPage({ viewport: { width: w, height: h } }); page.on("pageerror", (e) => erreurs.push(orient + " " + e)); page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !/Failed to load resource|GPU stall|SwiftShader|Automatic fallback/.test(m.text())) erreurs.push(orient + " " + m.text()); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/__t.html`); await page.waitForFunction("window.pret === true", null, { timeout: 20000 });
  await page.evaluate(({ w, h }) => {
    const T = window.THREE; const canvas = document.getElementById("c"); const rend = new T.WebGLRenderer({ canvas, antialias: false }); rend.setSize(w, h, false); canvas.style.width = w + "px"; canvas.style.height = h + "px";
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, w / h, 0.1, 500);
    scene.add(new T.HemisphereLight(0xdcebf0, 0x4a5a3c, 2.2)); const sun = new T.DirectionalLight(0xfff1c8, 1.5); sun.position.set(-30, 60, 40); scene.add(sun);
    const sol = new T.Mesh(new T.PlaneGeometry(260, 260, 130, 130), new T.MeshLambertMaterial({ color: 0x41603a, flatShading: true })); sol.rotation.x = -Math.PI / 2; scene.add(sol);
    window.__s = { T, rend, scene, cam, sol, eau: null, plan: null };
    window.__monter = (profil, meteo, heure) => {
      const S = window.__s, C = window.KwFX_CASCADE; if (S.eau) S.eau.liberer();
      const plan = C.planifier({ profil, type: "complexe", graine: 7, qualite: "moyen", longueurLit: 70 }); S.plan = plan;
      const pos = S.sol.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = -pos.getY(i); pos.setZ(i, C.niveauEau(plan, x, z) - 0.18 - C.creusement(plan, x, z)); } pos.needsUpdate = true; S.sol.geometry.computeVertexNormals();
      S.eau = C.appliquer(S.T, S.scene, plan, { meteo, heure, lumiere: false }); S.scene.background = new S.T.Color(plan.ciel); S.scene.fog = new S.T.FogExp2(new S.T.Color(plan.ciel), 0.004);
      const b = plan.bassin, dist = Math.max(16, b.rayon * 1.25 + 5 + plan.hauteur * 0.5), cy = 4.2, cz = b.z + dist, ty = Math.min(plan.hauteur * 0.3, 15);
      S.cam.position.set(0, cy, cz); S.cam.rotation.order = "YXZ"; S.cam.rotation.set(Math.atan2(ty - cy, cz), 0, 0);
      for (let i = 0; i < 90; i++) S.eau.maj(0.033, S.cam);   // 3 secondes d'eau : les particules se répartissent
      S.rend.render(S.scene, S.cam);
      return { stats: S.eau.stats(), appels: S.rend.info.render.calls, triangles: S.rend.info.render.triangles, gl: S.rend.getContext().getError(), prog: S.rend.info.programs.length };
    };
  }, { w, h });
  for (const [profil, meteo, heure] of SCENES) {
    if (orient === "portrait" && !(profil === "voile" && meteo === "normal") && !(profil === "langevin")) continue;
    const r = await page.evaluate(([p, m, hh]) => window.__monter(p, m, hh), [profil, meteo, heure]);
    await page.screenshot({ path: join(SORTIE, `cascade-${profil}-${meteo}-${orient}.png`) });
    t(`${orient} ${profil}/${meteo} : aucune erreur WebGL`, r.gl === 0, r.gl);
    t(`${orient} ${profil}/${meteo} : peu d'appels de dessin (< 16)`, r.appels < 16 && r.appels >= 5, r.appels);
    t(`${orient} ${profil}/${meteo} : des brins et des gouttes`, r.stats.brins > 5 && r.stats.particules > 20, JSON.stringify(r.stats));
    console.log(orient, profil, meteo, JSON.stringify({ appels: r.appels, tri: r.triangles, ...r.stats }));
  }
  if (orient === "paysage") {
    await page.evaluate(() => window.__monter("voile", "normal", 9));
    const q = await page.evaluate(() => {
      const S = window.__s, e = S.eau, o = {}; o.moyen = e.stats().brins; e.regler("faible"); o.faible = e.stats().brins; e.regler("moyen"); o.retour = e.stats().brins; e.regler("eleve"); o.eleve = e.stats().brins; e.regler("moyen");
      e.meteo("crue"); o.crue = e.ambiance().crue; e.meteo("sec"); o.sec = e.ambiance().debit; e.meteo("inconnue"); o.inconnue = e.ambiance().debit; e.meteo("normal");
      for (let i = 0; i < 30; i++) e.maj(0.033, S.cam); S.rend.render(S.scene, S.cam); o.glApres = S.rend.getContext().getError();
      const g = S.rend.info.memory.geometries; e.liberer(); o.geoAvant = g; o.geoApres = S.rend.info.memory.geometries; o.enfants = S.scene.children.filter(c => c.name === "KwFX-cascade").length; return o;
    });
    t("régler faible retire des brins", q.faible < q.moyen, JSON.stringify(q)); t("régler moyen les remet", q.retour === q.moyen, JSON.stringify(q)); t("élevé n'en retire pas", q.eleve >= q.moyen, JSON.stringify(q));
    t("météo : la crue est brune (crue = 1), l'étiage coule peu", q.crue === 1 && q.sec < 0.6, JSON.stringify(q)); t("météo inconnue : on garde la précédente", q.inconnue === q.sec, JSON.stringify(q));
    t("aucune erreur WebGL après maj", q.glApres === 0, q.glApres); t("libérer : le groupe est retiré de la scène", q.enfants === 0, JSON.stringify(q)); console.log("qualité", JSON.stringify(q));
  }
  await page.close();
}
t("aucune erreur de page ni de shader", erreurs.length === 0, erreurs.slice(0, 5).join(" | "));
await nav.close(); srv.close(); console.log(ko ? `${ko} échec(s), ${ok} réussis` : `${ok} tests réussis`); process.exit(ko ? 1 : 0);
