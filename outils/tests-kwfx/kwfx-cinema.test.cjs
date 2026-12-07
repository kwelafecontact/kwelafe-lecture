const test = require('node:test'), assert = require('node:assert'), path = require('path');
const C = require(path.join(__dirname, '..', '..', 'public', 'jeux-3d', 'commun', 'kwelafe-fx-cinema.js'));

test('l\'étalonnage est continu : pas de saut brutal d\'une minute à l\'autre', () => {
  let prev = C.grade(0);
  for (let h = 0.02; h <= 24; h += 0.02) {
    const g = C.grade(h);
    assert.ok(Math.abs(g.exposition - prev.exposition) < 0.03, 'exposition continue à ' + h);
    assert.ok(Math.abs(g.saturation - prev.saturation) < 0.03, 'saturation continue à ' + h);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(g.chaud[i] - prev.chaud[i]) < 0.04, 'teinte chaude continue à ' + h);
    prev = g;
  }
});

test('l\'étalonnage : nuit plus sombre que le jour, soir plus chaud que midi, minuit = 24 h', () => {
  const midi = C.grade(12), nuit = C.grade(23), soir = C.grade(18.4);
  assert.ok(nuit.exposition < midi.exposition && nuit.exposition >= 0.6, 'nuit sombre mais jouable');
  assert.ok(soir.chaud[0] > soir.chaud[2], 'le soir est chaud : plus de rouge que de bleu');
  assert.ok(midi.chaud[2] > 0.9 && midi.chaud[0] < 1.1, 'midi quasi neutre');
  const a = C.grade(0), b = C.grade(24);
  assert.ok(Math.abs(a.exposition - b.exposition) < 1e-9);
});

test('l\'intensité 0 coupe l\'étalonnage (rendu neutre), 1 le donne en entier', () => {
  const n = C.grade(18.4, 0), p = C.grade(18.4, 1);
  assert.strictEqual(n.exposition, 1); assert.strictEqual(n.saturation, 1);
  assert.deepStrictEqual(n.chaud, [1, 1, 1]);
  assert.ok(p.exposition !== 1 && p.chaud[0] > 1.2);
});

test('la profondeur de champ : nette à la mise au point, floue ailleurs, bornée à 0..1', () => {
  assert.strictEqual(C.coc(6, 6, 0.3), 0);
  assert.ok(C.coc(12, 6, 0.3) > 0 && C.coc(30, 6, 0.3) > C.coc(12, 6, 0.3));
  assert.ok(C.coc(3, 6, 0.3) > 0, 'l\'avant se floute aussi');
  for (const z of [0.001, 0.1, 6, 100, 1e9]) { const c = C.coc(z, 6, 1); assert.ok(c >= 0 && c <= 1); }
  assert.strictEqual(C.coc(0, 6, 0.3) <= 1, true, 'z nul ne casse rien');
});

test('la profondeur du tampon redonne la distance : 0 → proche, 1 → loin, croissant', () => {
  assert.ok(Math.abs(C.lineariser(0, 0.1, 100) - 0.1) < 1e-9);
  assert.ok(Math.abs(C.lineariser(1, 0.1, 100) - 100) < 1e-6);
  let prev = 0; for (let d = 0; d <= 1; d += 0.05) { const z = C.lineariser(d, 0.0004, 14); assert.ok(z >= prev); prev = z; }
});

test('la qualité adaptative : descend après 2 s lentes, remonte après 14 s calmes, jamais d\'un coup', () => {
  const G = C.gouverneur(3); let t = 0;
  for (let i = 0; i < 70; i++) { t += 50; G.image(50, t); }
  assert.ok(G.niveau < 3, 'des images à 50 ms font baisser la qualité');
  const apres = G.niveau;
  for (let i = 0; i < 60; i++) { t += 10; G.image(10, t); }
  assert.ok(G.niveau >= apres, 'on ne remonte pas tout de suite');
  const G2 = C.gouverneur(1); let t2 = 100000;
  for (let i = 0; i < 1000; i++) { t2 += 16; G2.image(16, t2); }
  assert.strictEqual(G2.niveau, 2, '16 s calmes : un seul niveau de gagné');
  for (let i = 0; i < 1000; i++) { t2 += 16; G2.image(16, t2); }
  assert.strictEqual(G2.niveau, 3, 'puis le suivant, un niveau à la fois');
});

test('la qualité adaptative : le niveau 0 est le plancher, trois baisses en une minute verrouillent', () => {
  const G = C.gouverneur(3); let t = 0;
  for (let i = 0; i < 400; i++) { t += 60; G.image(60, t); }
  assert.strictEqual(G.niveau, 0, 'plancher = rendu direct d\'origine');
  assert.ok(G.verrou, 'trois baisses en une minute : verrou');
  for (let i = 0; i < 3000; i++) { t += 10; G.image(10, t); }
  assert.strictEqual(G.niveau, 0, 'verrouillé, on ne remonte plus (appareil qui chauffe)');
});

test('la qualité fixée (?cine=2) ne bouge jamais', () => {
  const G = C.gouverneur(3, 2); let t = 0;
  for (let i = 0; i < 400; i++) { t += 80; G.image(80, t); }
  assert.strictEqual(G.niveau, 2);
  for (let i = 0; i < 4000; i++) { t += 5; G.image(5, t); }
  assert.strictEqual(G.niveau, 2);
});

test('les niveaux : du plus riche au rendu direct, le flou part en premier', () => {
  const N = C.NIVEAUX; assert.strictEqual(N.length, 4);
  assert.ok(N[3].flou && !N[2].flou && N[2].rayons && N[2].ao);
  assert.ok(N[1].bloom && !N[1].ao && !N[0].bloom && !N[0].ao && !N[0].rayons && !N[0].flou);
});

test('sans WebGL2 ou sans THREE : le jeu garde son rendu d\'origine', () => {
  const appels = [];
  const renderer = { capabilities: { isWebGL2: false }, render: (s, c) => appels.push([s, c]), toneMapping: 0 };
  const I = C.installer({ THREE: {}, renderer, scene: 'S', camera: 'C' });
  assert.strictEqual(I.actif, false);
  I.rendre(); assert.deepStrictEqual(appels, [['S', 'C']]);
  assert.strictEqual(I.niveau(), 0); assert.strictEqual(I.mise(5), null); assert.strictEqual(I.etat().actif, false);
  assert.doesNotThrow(() => { I.heure(18); I.regler({ bloom: 1 }); I.activer(false); I.liberer(); });
  const J = C.installer({}); assert.strictEqual(J.actif, false); assert.doesNotThrow(() => J.rendre());
});

test('les shaders : accolades et parenthèses équilibrées, uniformes déclarés, pas de variable oubliée', () => {
  for (const [nom, src] of Object.entries(C.SHADERS)) {
    const o = (src.match(/\{/g) || []).length, f = (src.match(/\}/g) || []).length;
    assert.strictEqual(o, f, nom + ' : accolades');
    assert.strictEqual((src.match(/\(/g) || []).length, (src.match(/\)/g) || []).length, nom + ' : parenthèses');
  }
  const F = C.SHADERS.final;
  for (const u of ['tCouleur', 'tProf', 'tBloomA', 'tBloomB', 'uRes', 'uNear', 'uFar', 'uTanFov', 'uSoleilVue', 'uSoleilEcran', 'uSoleilVis', 'uBloom', 'uAO', 'uAORayon', 'uBrume', 'uBrumeCoul', 'uSoleilCoul', 'uRayons', 'uMise', 'uOuverture', 'uFlouMax', 'uExpo', 'uExpoCiel', 'uTonal', 'uSat', 'uChaud', 'uFroid', 'uVig', 'uGrain', 'uTemps']) {
    assert.ok(new RegExp('uniform [a-z0-9]+ ' + u + '\\b|uniform [^;]*\\b' + u + '\\b').test(F), 'uniforme ' + u + ' déclaré');
  }
  assert.ok(/#ifdef FLOU/.test(F) && /#ifdef AO/.test(F) && /#ifdef RAYONS/.test(F) && /#ifdef BLOOM/.test(F), 'les effets se coupent à la compilation');
});

test('le ciel garde sa couleur d\'origine : il ne passe pas par la tonalité ACES', () => {
  assert.ok(/ciel \? clamp\(col \* uExpoCiel/.test(C.SHADERS.final));
});

test('le savoir iakwfx décrit le module, ses pièges et sa règle de repli', () => {
  const S = C.savoir;
  assert.strictEqual(S.moduleNom, 'kwelafe-fx-cinema.js');
  assert.ok(S.types.length >= 6 && S.regles.some(r => /repli|origine/i.test(r)));
  assert.ok(S.pieges.some(p => /iPhone|iPad/.test(p)), 'dit que la fluidité sur iPhone/iPad n\'est pas prouvée');
});
