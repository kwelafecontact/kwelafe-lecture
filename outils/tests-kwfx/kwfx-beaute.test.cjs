const test = require('node:test'), assert = require('node:assert'), path = require('path');
const B = require(path.join(__dirname, '..', '..', 'public', 'jeux-3d', 'commun', 'kwelafe-fx-beaute.js'));
const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? (s) => ({ width: String(s).length * 18 }) : () => {})), set: (t, k, v) => { t[k] = v; return true; } });

test('la lumière : jour franc à midi, nuit plafonnée, soir plus chaud que midi', () => {
  const midi = B.lumiere(12), nuit = B.lumiere(22), soir = B.lumiere(17.8);
  assert.strictEqual(midi.voileAlpha, 0); assert.strictEqual(midi.lueurAlpha, 0); assert.ok(midi.jour > 0.99);
  assert.ok(nuit.voileAlpha > 0.3 && nuit.voileAlpha <= 0.5, 'nuit lisible : voile plafonné à 50 %');
  assert.ok(nuit.nuit > 0.99); assert.ok(soir.lueurAlpha > 0.3 && soir.dore > 0.9);
});
test('la lumière est continue : pas de saut brutal d\'une minute à l\'autre', () => {
  let prev = B.lumiere(0).voileAlpha;
  for (let h = 0.02; h < 24; h += 0.02) { const a = B.lumiere(h).voileAlpha; assert.ok(Math.abs(a - prev) < 0.03, 'saut à ' + h.toFixed(2) + ' h'); prev = a; }
});
test('l\'intensité règle la force sans dépasser les plafonds', () => {
  assert.ok(B.lumiere(22, 1.3).voileAlpha >= B.lumiere(22, 1).voileAlpha); assert.ok(B.lumiere(22, 2).voileAlpha <= 0.5); assert.strictEqual(B.lumiere(22, 0).voileAlpha, 0);
});
test('le lambrequin se dessine dans les deux sens', () => { B.lambrequin(g, 0, 0, 800, 60, null, 1); B.lambrequin(g, 0, 500, 800, 40, ['#fff'], -1); });
test('la carte postale se compose (canvas simulé) avec le titre long et la légende sur plusieurs lignes', async () => {
  let blobPris = false;
  const c = { width: 0, height: 0, getContext: () => g, toBlob: (f) => { blobPris = true; f({ size: 123 }); } };
  const r = await B.cartePostale({ creerCanvas: (w, h) => { c.width = w; c.height = h; return c; }, titre: 'Marché forain', legende: 'J’ai fait le tour des marchés de l’île : 1240 € gagnés en 4 jours, avec deux camions.', source: { width: 800, height: 600 } });
  assert.ok(blobPris && r.size === 123); assert.deepStrictEqual([c.width, c.height], [1600, 1130]);
});
test('sans navigateur, installer renvoie un objet inerte qui ne plante pas', () => {
  const o = B.installer({}); assert.strictEqual(o.etat().actif, false); o.heure(18).haptique('leger').sons(true).regler({}).liberer();
});
test('le savoir dit les limites et les règles de lisibilité', () => {
  assert.strictEqual(B.savoir.sujet, 'beauté des jeux'); assert.ok(B.savoir.regles.some(r => /lecture|z-index|texte/i.test(r))); assert.ok(B.savoir.pieges.some(p => /iPhone/.test(p)));
});
