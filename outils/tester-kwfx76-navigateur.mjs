#!/usr/bin/env node
// Test navigateur (Chrome headless, rendu logiciel) de la fusion KwFX V5.8 + V7.6 : charge les vrais fichiers déployés dans l'ordre documenté,
// vérifie que le noyau historique (5.8) est intact, que la façade 7.6 expose tout, et que session, rendu 2D, GPU WebGL2 et KwUnreal fonctionnent.
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public");
const TYPES = { ".html": "text/html", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { if (q.url.startsWith("/__test.html")) { r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html><meta charset=utf-8><title>t</title><canvas id=c width=320 height=240></canvas>"); } const f = join(PUBLIC, decodeURIComponent(q.url.split("?")[0])); if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const B = `http://127.0.0.1:${srv.address().port}/jeux-3d/commun/`;
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage(); const reponsesKO = [];
const surveille = (pg) => pg.on("response", (x) => { if (x.status() >= 400 && !/favicon/.test(x.url())) reponsesKO.push(x.status() + " " + x.url()); }); surveille(page);
const erreurs = []; page.on("pageerror", (e) => erreurs.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) erreurs.push(m.text()); });
await page.setContent("<canvas id=c width=320 height=240></canvas><canvas id=f width=320 height=240></canvas>");
const ordre = ["kwelafe-fx.js", "kwfx-v75/kwfx-v73.browser.js", "kwfx-v76/native/engine.js", "kwfx-v76/native/gpu-world.js", "kwfx-v76/native/world-environment.js", "kwfx-v76/native/gpu-unified.js", "kwfx-v76/native/gpu-production.js", "kwfx-v76/native/integration.js", "kwfx-v76/native/session.js",
  "kwfx-v76/native/scene-graph.js", "kwfx-v76/native/entity.js", "kwfx-v76/native/camera.js", "kwfx-v76/native/resource.js", "kwfx-v76/native/render-pipeline.js", "kwfx-v76/native/scene-gpu.js", "kwfx-v76/native/art-direction.js", "kwfx-v76/native/art-supervisor.js", "kwfx-v76/native/material-director.js", "kwfx-v76/native/material-library.js", "kwfx-v76/native/procedural-texture.js",
  "kwfx-v76/KwFX/render3d/kw-3d.js", "kwfx-v76/KwFX/render2d/kw-2d.js", "kwfx-v76/KwFX/hybrid/kw-hybrid.js", "kwfx-v76/KwFX/procedural/kw-spatial.js", "kwfx-v76/KwFX/procedural/kw-procedural.js", "kwfx-v76/KwFX/universal/kw-universal.js", "kwfx-v76/KwFX/terrain/kw-terrain.js", "kwfx-v76/KwFX/unreal/kw-unreal.js", "kwfx-unified.js"];
const base = `http://127.0.0.1:${srv.address().port}/jeux-3d/commun/`;
for (const s of ordre) { try { await page.addScriptTag({ url: base + s }); } catch (e) { erreurs.push("chargement " + s + " : " + e.message); } }
const r = await page.evaluate(async () => {
  const o = {}; const K = window.KwFX, U = K.unified;
  o.noyau = K.version; o.unified = U.version; o.facade = Object.keys(U).length;
  o.historiqueIntact = ["init", "v5", "sante"].every((k) => typeof K[k] === "function");
  o.manquants = ["createRenderer", "createSession", "createSceneGraph", "createEntitySystem", "createCamera", "createResourceManager", "createRenderPipeline", "createArtDirection", "createMaterialDirector", "createArtSupervisor", "createMaterialLibrary", "unrealBridge", "terrain", "procedural", "hybrid", "render2D", "render3D", "generateTexture", "createCore", "loadLegacyModules", "status"].filter((k) => typeof U[k] !== "function");
  try { o.noyauModerne = typeof U.createCore({ mode: "2.5d", reducedMotion: false }).frame; } catch (e) { o.noyauModerneErr = String(e); }
  try { const s = U.createSession(document.getElementById("c"), { options: { backend: "canvas", mode: "2d" } }); for (let i = 0; i < 10; i++) s.tick(16); o.session2d = "ok"; s.dispose(); } catch (e) { o.session2dErr = String(e); }
  try { const s = U.createSession(document.getElementById("f"), { options: { backend: "gpu", mode: "3d", experimental: true, fallbackCanvas: undefined } }); o.sessionGpuBackend = s.backend || (s.engine && "engine"); for (let i = 0; i < 5; i++) s.tick(16); o.sessionGpu = "ok"; s.dispose(); } catch (e) { o.sessionGpuErr = String(e); }
  try { o.texture = U.generateTexture({ width: 16, height: 16, kind: "noise", seed: 1 }) ? "ok" : "vide"; } catch (e) { o.textureErr = String(e).slice(0, 120); }
  try { o.unreal = Object.keys(U.unrealBridge()).length; } catch (e) { o.unrealErr = String(e); }
  try { o.terrain = Object.keys(U.terrain()).slice(0, 6); o.procedural = Object.keys(U.procedural()).slice(0, 6); } catch (e) { o.terrainErr = String(e); }
  try { o.status = U.status(); } catch (e) { o.statusErr = String(e); }
  return o;
});
// Chargeur kw76-charge.js : même résultat, dans une page vierge
const p2 = await nav.newPage(); surveille(p2); const e2 = []; p2.on("pageerror", (e) => e2.push(String(e))); p2.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) e2.push(m.text()); });
await p2.goto(`http://127.0.0.1:${srv.address().port}/__test.html`);
for (const s of ["kwelafe-fx.js", "kwfx-unified.js", "kwfx-v76/kw76-charge.js"]) await p2.addScriptTag({ url: base + s });
r.chargeur = await p2.evaluate(async () => { const c = await KwFX76.charger(["session", "scene", "art", "terrain", "hybride", "unreal"]); if (!window.KwFXSession) return { charges: c.charges, manquants: c.manquants }; const U = KwFX.unified; const s = U.createSession(document.getElementById("c"), { options: { backend: "canvas", mode: "2d" } }); s.tick(16); s.dispose(); return { charges: c.charges.length, manquants: c.manquants, terrain: !!U.terrain(), unreal: !!U.unrealBridge(), hybrid: !!U.hybrid(), scene: !!U.createSceneGraph() }; });
if (e2.length) erreurs.push(...e2);
console.log(JSON.stringify(r, null, 1)); if (reponsesKO.length) erreurs.push(...reponsesKO);
console.log("erreurs page :", erreurs.length ? erreurs : "aucune");
await nav.close(); srv.close();
process.exit(erreurs.length || r.manquants.length || Object.keys(r).some((k) => k.endsWith("Err")) ? 1 : 0);
