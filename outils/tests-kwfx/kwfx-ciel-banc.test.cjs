const test = require('node:test'), assert = require('node:assert'), path = require('path');
const D = path.join(__dirname, '..', '..', 'public', 'jeux-3d', 'commun');
const S = require(path.join(D, 'kwelafe-fx-ciel.js'));
const B = require(path.join(D, 'kwelafe-fx-banc.js'));
const C = require(path.join(D, 'kwelafe-fx-cinema.js'));

test('soleil : se lève à l\'est, passe au nord à midi, se couche à l\'ouest', () => {
  const m = S.soleil(8), mi = S.soleil(12), s = S.soleil(17.5);
  assert.ok(m.dir[0] > 0 && s.dir[0] < 0, 'est le matin (x>0), ouest le soir (x<0)');
  assert.ok(mi.dir[2] < 0, 'au nord à midi (z<0)');
  assert.ok(mi.elevation > m.elevation && mi.elevation > s.elevation && mi.elevation <= 1.06, 'élévation maximale à midi, plafonnée');
  assert.ok(S.soleil(2).elevation < 0 && S.soleil(23).elevation < 0, 'sous l\'horizon la nuit');
});

test('jour : 0 la nuit, 1 en plein jour, continu', () => {
  assert.ok(S.jour(0) < 0.05 && S.jour(12) > 0.95);
  let prev = S.jour(0);
  for (let h = 0.05; h <= 24; h += 0.05) { const j = S.jour(h); assert.ok(Math.abs(j - prev) < 0.05, 'continu à ' + h); prev = j; }
});

test('palette : continue, minuit = 24 h, étoiles seulement la nuit, horizon chaud au couchant', () => {
  const a = S.palette(0), b = S.palette(24);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(a.zenith[i] - b.zenith[i]) < 1e-6);
  assert.ok(S.palette(12).etoiles === 0 && S.palette(23).etoiles > 0.8);
  const c = S.palette(18.3).horizon; assert.ok(c[0] > c[2], 'horizon rouge-orangé au couchant');
  let prev = S.palette(0).horizon;
  for (let h = 0.05; h <= 24; h += 0.05) { const p = S.palette(h).horizon; for (let i = 0; i < 3; i++) assert.ok(Math.abs(p[i] - prev[i]) < 0.12, 'horizon continu à ' + h); prev = p; }
});

test('lumières : jamais plus sombres que 24 %, direction unitaire, nuit bleutée', () => {
  for (let h = 0; h < 24; h += 0.25) {
    const L = S.lumieres(h), n = Math.hypot(L.dir[0], L.dir[1], L.dir[2]);
    assert.ok(Math.abs(n - 1) < 1e-6 && L.intensite >= 0.24 - 1e-9 && L.ciel >= 0.45 - 1e-9, 'à ' + h);
  }
  const nuit = S.lumieres(23).couleur; assert.ok(nuit[2] > nuit[0], 'lumière bleutée la nuit');
});

test('Croix du Sud : six étoiles vers le sud, au-dessus de l\'horizon', () => {
  const c = S.croix(); assert.strictEqual(c.length, 6);
  c.forEach(e => { assert.ok(e[1] > 0.2 && e[2] > 0, 'vers le sud (z>0) et haute'); assert.ok(Math.abs(Math.hypot(e[0], e[1], e[2]) - 1) < 1e-6); });
});

test('ciel : installateur inerte sans THREE, ou avec ?ciel=0, et shader équilibré', () => {
  const i = S.installer({}); assert.strictEqual(i.actif, false); i.maj(); i.heure(12); i.regler({}); i.liberer();
  const f = S.SHADERS.dome; assert.strictEqual((f.match(/\{/g) || []).length, (f.match(/\}/g) || []).length);
  assert.ok(f.includes('colorspace_fragment') && !f.includes('tonemapping_fragment'), 'convertit la couleur sans tonemapping');
  assert.ok(S.SHADERS.vertex.includes('p.w * 0.9999'), 'fond de scène');
  assert.ok(S.savoir.regles.length >= 2 && S.savoir.types.length === 5);
});

test('banc : statistiques, saccades, verdicts', () => {
  const lisse = Array(100).fill(16.7), s = B.stats(lisse);
  assert.ok(Math.abs(s.fps - 59.9) < 0.2 && s.saccades === 0 && B.verdict(s) === 'très fluide');
  const lourd = Array(100).fill(45), t = B.stats(lourd);
  assert.ok(t.fps < 25 && /trop lourd/.test(B.verdict(t)));
  const sacc = Array(95).fill(16.7).concat([80, 90, 100, 120, 70]), u = B.stats(sacc);
  assert.strictEqual(u.saccades, 5); assert.ok(u.p99 >= 80 && u.pire === 120);
  assert.strictEqual(B.verdict(B.stats([16, 16])), 'mesure trop courte');
  assert.strictEqual(B.stats([]).images, 0); assert.strictEqual(B.stats([NaN, -5, 99999]).images, 0, 'valeurs absurdes ignorées');
});

test('banc : niveau conseillé = le plus riche encore fluide', () => {
  const mk = (n, d) => ({ niveau: n, stats: B.stats(Array(80).fill(d)) });
  assert.strictEqual(B.conseiller([mk(3, 40), mk(2, 30), mk(1, 14), mk(0, 12)]), 1);
  assert.strictEqual(B.conseiller([mk(3, 14), mk(2, 14), mk(1, 12), mk(0, 12)]), 3);
  assert.strictEqual(B.conseiller([mk(3, 90), mk(2, 80), mk(1, 70), mk(0, 60)]), 0, 'si rien ne tient : le plus bas');
});

test('banc : inerte sans ?banc=1 et rapport lisible', () => {
  const i = B.installer({ cine: null }); assert.strictEqual(i.actif, false); assert.strictEqual(i.rapport(), '');
  const r = B.texteRapport({ nom: 'Test', date: '2026-12-06 12:00 UTC', appareil: { ecran: '390x844', ratio: 3, fenetre: '390x700', coeurs: 6, memoireGo: 4, tactile: true, gpu: 'SwiftShader', webgl: 'WebGL 2' }, logiciel: true, cine: { niveau: 3, adaptatif: true, fxaa: true }, libre: B.stats(Array(60).fill(20)), niveaux: [{ niveau: 3, stats: B.stats(Array(60).fill(20)) }], conseil: 3 });
  assert.ok(/rendu logiciel/.test(r) && /Niveau conseillé sur cet appareil : 3/.test(r) && /non Stable/i.test(r));
});

test('cinéma : passe FXAA présente, grain déplacé après, équilibre des accolades', () => {
  const f = C.SHADERS.final; assert.ok(f.includes('#ifndef FXAA'), 'grain seulement sans FXAA');
  assert.strictEqual((f.match(/\{/g) || []).length, (f.match(/\}/g) || []).length);
  assert.ok(f.includes('uGlow'), 'lueur réglable pour le ciel procédural');
});
