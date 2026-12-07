#!/usr/bin/env node
// Planche des formes de plantes de KwFX Forêt dense : une plante de chaque forme, de près (Chrome SwiftShader). Usage : node outils/planche-foret-dense.mjs [dossier]
import http from "node:http"; import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public"); const SORTIE = process.argv[2] || "/tmp/cap"; mkdirSync(SORTIE, { recursive: true });
const PAGE = `<!doctype html><meta charset=utf-8><body style="margin:0"><canvas id=c></canvas><script src="/jeux-3d/commun/kwelafe-fx-flore-biblio.js"></script><script src="/jeux-3d/commun/kwelafe-fx-flore-monde.js"></script><script src="/jeux-3d/commun/kwelafe-fx-foret-dense.js"></script><script type=module>import * as THREE from "/jeux-3d/commun/three.module.js"; window.THREE=THREE; window.pret=true;</script>`;
const srv = http.createServer((q, r) => { if (q.url.startsWith("/__p.html")) { r.writeHead(200, { "content-type": "text/html" }); return r.end(PAGE); } const f = join(PUBLIC, decodeURIComponent(q.url.split("?")[0])); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript; charset=utf-8" }[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage({ viewport: { width: 1280, height: 640 } }); const err = []; page.on("pageerror", (e) => err.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load/.test(m.text())) err.push(m.text()); });
await page.goto(`http://127.0.0.1:${srv.address().port}/__p.html`); await page.waitForFunction("window.pret===true");
const lignes = [["tamarin-des-hauts", "bois-de-couleurs-des-hauts", "agarista", "grand-natte"], ["palmiste-rouge", "fougeresol", "branle-vert", "latanier-rouge"], ["fanjan", "fougeresol", "fanjan-male", "mahot"], ["herbe-poa", "jonc-machaerina", "foulsapate-marron", "mahot-fleuri"]];
for (let l = 0; l < 4; l++) {
  const r = await page.evaluate(({ l, ligne }) => {
    const T = THREE, F = KwFX_FORET_DENSE, c = document.getElementById("c"), rend = new T.WebGLRenderer({ canvas: c, antialias: true }); rend.setSize(1280, 640, false); c.style.width = "1280px";
    const sc = new T.Scene(); sc.background = new T.Color(0xaec2b4); sc.fog = new T.FogExp2(0xaec2b4, 0.004); sc.add(new T.HemisphereLight(0xdcebdc, 0x4a5a3c, 2.2)); const s = new T.DirectionalLight(0xfff1c8, 1.6); s.position.set(20, 40, 30); sc.add(s);
    const sol = new T.Mesh(new T.PlaneGeometry(200, 60), new T.MeshLambertMaterial({ color: 0x35502e })); sol.rotation.x = -Math.PI / 2; sc.add(sol);
    let x = -ligne.length * (l >= 2 ? 2.2 : 4.5) + (l >= 2 ? 2.2 : 4.5), tri = 0, info = [];
    ligne.forEach((id) => { const M = KwFX_FLORE_MONDE.meta[id] || { h: [0.5, 1.2] }, f = F.formeEspece(id), col = F.couleurEspece(id), h = (id === "herbe-poa" ? 0.4 : id === "jonc-machaerina" ? 1.0 : id === "foulsapate-marron" || id === "mahot-fleuri" ? 3 : (M.h[0] + M.h[1]) / 2), g = F.geometrie(T, f, 0.8, col, F.fleurEspece(id)), m = F.materiau(T), me = new T.Mesh(g, m), w = F.LARGEUR[f] * h; me.scale.set(w, h, w); me.position.set(x, 0, 0); sc.add(me); x += (l >= 2 ? 4.4 : 9); tri += g.index.count / 3; info.push(id + "(" + f + " " + col + "):" + g.index.count / 3); });
    const cam = new T.PerspectiveCamera(40, 2, 0.1, 300); cam.position.set(0, l >= 2 ? 2.4 : l ? 3 : 6, l >= 2 ? (l === 3 ? 11 : 13) : 34); cam.lookAt(0, l >= 2 ? 2.2 : l ? 1.8 : 4.5, 0); rend.render(sc, cam); return info.join(" ");
  }, { l, ligne: lignes[l] });
  console.log("ligne", l, r); await page.screenshot({ path: join(SORTIE, `planche-formes-${l}.png`) });
}
console.log("erreurs:", err.length ? err.join(" | ") : "aucune"); await nav.close(); srv.close();
