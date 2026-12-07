const test = require('node:test'), assert = require('node:assert'), path = require('path');
const P = require(path.join(__dirname, '..', '..', 'public', 'jeux-3d', 'commun', 'kwelafe-fx-plaisir.js'));
const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {})), set: (t, k, v) => { t[k] = v; return true; } });
test('chaque moment de jeu déclenche une récompense reconnue', () => {
  Object.keys(P.MOMENTS).forEach(k => assert.ok(P.RECOMPENSES.includes(P.MOMENTS[k].evenement), k));
});
test('celebrer envoie un événement et un effet à KwFX', () => {
  const v = []; const fx = { evenement: (t) => v.push('e:' + t), joue: (n) => v.push('j:' + n) };
  const r = P.celebrer(fx, 'pousse', 10, 20); assert.deepStrictEqual(v, ['e:trouve', 'j:feuilles']); assert.strictEqual(r.texte, 'Ça pousse !');
  assert.strictEqual(P.celebrer(fx, 'inconnu', 0, 0), null);
});
test('les dessins de décor tournent sans erreur', () => {
  P.refletsMer(g, 3.2, 800, 600, () => true, 70); P.ombresNuages(g, 5, 800, 600, 4); P.papillons(g, 2, { x: 0, y: 0, l: 400, h: 300 }, 4); P.pailleEnQueue(g, 1, 50, 50, 1.2);
});
test('masquerSous cache puis rend le canvas', () => {
  const c = { style: {} }; P.masquerSous(c, true); assert.strictEqual(c.style.visibility, 'hidden'); P.masquerSous(c, false); assert.strictEqual(c.style.visibility, '');
});
test('le savoir est complet et dit la limite de la mesure', () => {
  assert.strictEqual(P.savoir.sujet, 'plaisir de jeu'); assert.ok(P.savoir.regles.length >= 6 && P.savoir.sources.length >= 2);
  assert.ok(P.savoir.pieges.some(p => /iPhone/.test(p)));
});
