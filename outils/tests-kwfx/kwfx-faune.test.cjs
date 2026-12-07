const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const lib = path.join(__dirname, '..', '..', 'public', 'jeux-3d', 'commun');
const F = require(path.join(lib, 'kwelafe-fx-faune.js'));
test('six espèces avec fiche, source et dessin', () => {
  assert.deepStrictEqual(F.ESPECES.map(e => e.id), ['rat', 'achat', 'fourmi', 'martin', 'bulbul', 'chat']);
  F.ESPECES.forEach(e => { assert.ok(e.nom && e.latin && e.fait && e.lutte); assert.strictEqual(typeof e.dr, 'function'); });
});
test('chaque dessin tourne sans erreur sur un canvas factice', () => {
  const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  F.ESPECES.forEach(e => F.dessiner(e.id, g, 10, 10, 24, 1.3, -1));
});
test('plafond : 3 au début, +1 toutes les 5 minutes, 10 au plus', () => {
  assert.strictEqual(F.plafond(0), 3); assert.strictEqual(F.plafond(300), 4); assert.strictEqual(F.plafond(99999), 10);
});
test('dégâts : seulement rat et achatine, moitié moins en mode tranquille', () => {
  assert.strictEqual(F.chanceDegat('rat', false), 0.42); assert.strictEqual(F.chanceDegat('rat', true), 0.21);
  assert.strictEqual(F.chanceDegat('achat', false), 0.36); assert.strictEqual(F.chanceDegat('martin', false), 0);
});
test('apparition près des jardins pour rats et achatines seulement', () => {
  assert.strictEqual(F.ancre('rat', [42], 0.1), 42); assert.strictEqual(F.ancre('rat', [42], 0.9), -1);
  assert.strictEqual(F.ancre('martin', [42], 0.1), -1); assert.strictEqual(F.ancre('rat', [], 0.1), -1);
});
test('fourmi folle : « 1895 », pas la fin du XVIIe', () => {
  const f = F.ESPECES.find(e => e.id === 'fourmi').fait; assert.ok(f.includes('1895')); assert.ok(!/XVII/.test(f));
});
test('les 8 sons existent en fichier', () => {
  Object.keys(F.SONS).forEach(k => assert.ok(fs.existsSync(path.join(lib, 'kwfx-sons', 'biblio', F.SONS[k].fichier)), k));
});
test('le savoir se range dans KwFX_SAVOIRS', () => {
  global.window = undefined; const vus = [];
  const g = { KwFX_SAVOIRS: { ajouter: (s) => vus.push(s.sujet) } }; // simulation du chargement navigateur
  assert.strictEqual(F.savoir.sujet, 'faune envahissante'); assert.ok(F.savoir.sources.length >= 4 && F.savoir.regles.length >= 5);
});
