#!/usr/bin/env node
// Test navigateur des jeux branchés sur KwFX Cascade (Canyoning Trou de Fer, Pêche de rivière) : zéro erreur, la cascade est bien appelée, captures paysage et portrait.
// usage : node outils/tester-cascade-jeux.mjs <dossier de sortie>
import http from "node:http"; import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/home/claude/.npm-global/lib/node_modules/")("playwright");
const PUBLIC = join(new URL("..", import.meta.url).pathname, "public"); const SORTIE = process.argv[2] || "/tmp/cap-jeux"; mkdirSync(SORTIE, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".svg": "image/svg+xml" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(PUBLIC, p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const port = srv.address().port;
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
let ok = 0, ko = 0; const t = (n, c, d) => { if (c) ok++; else { ko++; console.log("ÉCHEC", n, d || ""); } };
const JEUX = [["canyoning-trou-de-fer", async (page) => { await page.click("#b-jouer"); await page.waitForTimeout(2500); }], ["peche-riviere", async (page) => { await page.waitForTimeout(3000); await page.getByRole("button", { name: "Jouer", exact: true }).first().click(); await page.waitForTimeout(5000); }]];
for (const [jeu, demarrer] of JEUX) for (const [orient, w, h] of [["paysage", 960, 540], ["portrait", 540, 960]]) {
  const page = await nav.newPage({ viewport: { width: w, height: h } }); const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|favicon|net::ERR/.test(m.text())) erreurs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/jeux-3d/${jeu}/`, { waitUntil: "load" });
  await page.evaluate(() => { const C = window.KwFX_CASCADE; window.__appels = { chute: 0, riv: 0, dern: null, derr: null }; if (!C) return;
    const a = C.dessiner2D, b = C.dessinerRiviere2D; C.dessiner2D = function (c, o) { window.__appels.chute++; window.__appels.dern = o; return a.apply(this, arguments); }; C.dessinerRiviere2D = function (c, o) { window.__appels.riv++; window.__appels.derr = o; return b.apply(this, arguments); }; });
  t(jeu + " " + orient + " : module chargé", await page.evaluate(() => !!window.KwFX_CASCADE && typeof window.KwFX_CASCADE.dessiner2D === "function"));
  await demarrer(page); await page.waitForTimeout(800);
  const ap = await page.evaluate(() => window.__appels);
  t(jeu + " " + orient + " : la chute est dessinée par le module", ap.chute > 5, JSON.stringify(ap));
  t(jeu + " " + orient + " : zone de chute dans l'écran", !!ap.dern && ap.dern.x >= 0 && ap.dern.x + ap.dern.w <= w + 1 && ap.dern.h > 20, JSON.stringify(ap.dern));
  t(jeu + " " + orient + " : zéro erreur", erreurs.length === 0, erreurs.slice(0, 3).join(" | "));
  await page.screenshot({ path: join(SORTIE, `${jeu}-${orient}.png`) });
  await page.close();
}
await nav.close(); srv.close(); console.log(ko ? `${ko} échec(s), ${ok} réussis` : `${ok} tests réussis`); process.exit(ko ? 1 : 0);
