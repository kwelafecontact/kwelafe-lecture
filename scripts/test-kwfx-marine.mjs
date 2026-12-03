// Vérifie le module KwFX Marine (v5.7) sans navigateur : node scripts/test-kwfx-marine.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code = fs.readFileSync(new URL('../public/jeux-3d/commun/kwelafe-fx-marine.js', import.meta.url), 'utf8');
const exts = [];
const KwFX = { extension: (n, f) => exts.push([n, f]) };
const sandbox = { KwFX, console, Math, Float32Array, Map, Number, Array, Object, Promise, setTimeout };
sandbox.window = sandbox; vm.createContext(sandbox); vm.runInContext(code, sandbox);
assert.equal(exts.length, 1); assert.equal(exts[0][0], 'marine'); assert.equal(KwFX.marine.version, '5.7');
const fx = { detruire() { return 'ok'; } }; exts[0][1](fx);
const mer = fx.marine({ perf: 'balanced' }); assert.equal(fx.marine(), mer);
let t = 0;
for (let i = 0; i < 60 * 120; i++) { t += 1 / 60; mer.etape(1 / 60, t); }   // deux minutes simulées
const e = mer.etat(); for (const k of ['rough', 'wind', 'pluie', 'ciel', 'heure']) assert.ok(Number.isFinite(e[k]), k);
for (const k of ['heave', 'roll', 'pitch']) assert.ok(Number.isFinite(mer.bateau[k]) && Math.abs(mer.bateau[k]) < 5, k);
assert.ok(Number.isFinite(mer.hauteur(3, 4, t)));
const out = mer.champ(1, 2, t); assert.equal(out.length, 8); assert.ok(out.every(Number.isFinite));
mer.meteo.reset(); for (let i = 0; i < 60 * 300; i++) mer.meteo.step(1 / 60, 5); assert.equal(mer.meteo.label, 'Orage au large');
const p = mer.perf; p.select('auto'); for (let i = 0; i < 6; i++) p.observe(20); assert.equal(p.target, 30); for (let i = 0; i < 8; i++) p.observe(30); assert.equal(p.target, 60);
assert.ok(mer.prise.begin({ id: 'thon', kg: 20 }, 5, 10));
fx.detruire(); assert.ok(mer._mort); assert.equal(fx._marine, null);
console.log('KwFX Marine : tous les contrôles réussis');
