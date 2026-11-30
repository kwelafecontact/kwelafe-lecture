#!/usr/bin/env node
// Audit automatique des jeux Kwélafé : compte des indicateurs par jeu (statique, sans navigateur).
// Usage : node outils/audit-jeux.mjs [--json]
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const RACINE = new URL("..", import.meta.url).pathname;
const lire = (f) => { try { return readFileSync(f, "utf8"); } catch { return ""; } };
const nb = (txt, re) => (txt.match(re) || []).length;

function fichiersDe(dir, exts, profondeur = 3) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (profondeur > 0 && !/^(sons|voix|models|lib|images|fonds)$/.test(e.name)) out.push(...fichiersDe(p, exts, profondeur - 1)); }
    else if (exts.some((x) => e.name.endsWith(x)) && !/kwelafe-fx|pixi|three\.|\.min\./.test(e.name)) out.push(p);
  }
  return out;
}

function analyser(nom, fichiers, type) {
  const txt = fichiers.map(lire).join("\n");
  const fxVersion = (txt.match(/kwelafe-fx(-441)?\.js/) || [""])[0];
  const ev = new Set();
  for (const m of txt.matchAll(/(?:evenement|ev|fx|Kw\.ev|KwFX\.[a-z]+)\(\s*['"`]([a-zéè_]+)['"`]/g)) ev.add(m[1]);
  return {
    nom, type,
    fichiers: fichiers.map((f) => relative(RACINE, f)),
    lignes: txt.split("\n").length,
    kwfx: fxVersion || "aucun",
    evenements: [...ev].sort(),
    setInterval: nb(txt, /setInterval\s*\(/g),
    setTimeout: nb(txt, /setTimeout\s*\(/g),
    raf: nb(txt, /requestAnimationFrame\s*\(/g),
    visibilite: /visibilitychange/.test(txt),
    reduceMotion: nb(txt, /prefers-reduced-motion/g),
    zoneInteractive: /zone-interactive/.test(txt),
    safeArea: /safe-area-inset/.test(txt),
    letchis: nb(txt, /letchi/gi),
    objectifs: nb(txt, /objectif/gi),
    localStorageNu: nb(txt, /localStorage\.(get|set)Item/g),
    try: nb(txt, /\btry\s*\{/g),
    removeListener: nb(txt, /removeEventListener/g),
    addListener: nb(txt, /addEventListener/g),
    audioCtx: nb(txt, /new (window\.)?(Audio)?Context|AudioContext\(/g),
    newAudio: nb(txt, /new Audio\(/g),
    polices: [...new Set([...txt.matchAll(/font-family\s*:\s*([^;}"]+)/g)].map((m) => m[1].trim().split(",")[0].replace(/['"]/g, "")))].slice(0, 6),
    googleFonts: /fonts\.googleapis/.test(txt),
    fontDisplay: /font-display/.test(txt),
    tiretLong: nb(txt, /—/g),
  };
}

const resultats = [];
const d3 = join(RACINE, "public/jeux-3d");
for (const e of readdirSync(d3, { withFileTypes: true })) {
  if (!e.isDirectory() || e.name === "commun") continue;
  const f = fichiersDe(join(d3, e.name), [".html", ".js"]);
  if (f.length) resultats.push(analyser(e.name, f, "html"));
}
const dj = join(RACINE, "lib/jeux/jeux");
for (const f of readdirSync(dj)) resultats.push(analyser(f.replace(/\.ts$/, ""), [join(dj, f)], "2d"));
resultats.push(analyser("koup-koup-2foi", [...fichiersDe(join(RACINE, "lib/jeux/koupkoup"), [".ts"]), join(RACINE, "components/jeux/KoupKoup.tsx")], "react"));

if (process.argv.includes("--json")) console.log(JSON.stringify(resultats, null, 1));
else {
  console.log("jeu".padEnd(26), "type".padEnd(6), "fx".padEnd(18), "lig".padStart(5), "sI".padStart(3), "raf".padStart(4), "vis", "red", "zone", "safe", "letc", "obj", "tiret");
  for (const r of resultats) console.log(r.nom.padEnd(26), r.type.padEnd(6), r.kwfx.padEnd(18), String(r.lignes).padStart(5), String(r.setInterval).padStart(3), String(r.raf).padStart(4), r.visibilite ? " ok" : " --", String(r.reduceMotion).padStart(3), r.zoneInteractive ? "  ok" : "  --", r.safeArea ? "  ok" : "  --", String(r.letchis).padStart(4), String(r.objectifs).padStart(3), String(r.tiretLong).padStart(4));
}
