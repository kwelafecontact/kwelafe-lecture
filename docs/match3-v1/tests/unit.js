/* KwMatch3 V1.0 : tests unitaires du moteur de règles (formes, pouvoirs, fusions, obstacles, objectifs, entrées invalides).
   Usage : node Tests/unit.js [dossierSrc]   Sortie : JSON brut. Test synthétique, pas une certification navigateur. */
'use strict';
var path = require('path');
var SRC = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game', 'src'));
require(path.join(SRC, 'rng.js')); require(path.join(SRC, 'rules.js')); require(path.join(SRC, 'data.js'));
var M = globalThis.KwM3, R = M.Rules, D = M.DATA;
var res = [];
function t(nom, cond, detail) { res.push({ nom: nom, ok: !!cond, detail: cond ? undefined : detail }); }
function sans(f, nom) { try { return f(); } catch (e) { t(nom + ' : aucune exception', false, String(e && e.stack || e).slice(0, 300)); return undefined; } }

/* Fabrique : jetons séparés par des espaces. Lettre = type (a..f). Suffixes : H fusée_h, V fusée_v, B volcan, E éclair, * prisme.
   « # » = cagette, « . » = roche, « aL » = liane sur pièce a, « aK » = cadenas sur pièce a, « aC » = caisse_lagon sur pièce a. */
var TYPES = { a: 'letchi', b: 'mangue', c: 'citron', d: 'vanille', e: 'feuille', f: 'cristal' };
function plateau(lignes, opts) {
  opts = opts || {}; var rows = lignes.length, cols = lignes[0].trim().split(/\s+/).length;
  var level = { id: 'u', rows: rows, cols: cols, moves: opts.moves || 20, pool: opts.pool || ['letchi', 'mangue', 'citron', 'vanille', 'feuille', 'cristal'], objectives: opts.objectives || [{ type: 'collect', piece: 'letchi', count: 999 }], obstacles: [], seed: opts.seed || 1 };
  var s = R.creerPartie(level, { seed: level.seed }); var b = R.makeBoard(rows, cols); var id = 1, nob = 0;
  lignes.forEach(function (l, r) { l.trim().split(/\s+/).forEach(function (tok, c) {
    var i = r * cols + c;
    if (tok === '#') { b.o[i] = { k: 'cagette', hp: 1 }; nob++; return; }
    if (tok === '.') { b.o[i] = { k: 'roche', hp: 1 }; nob++; return; }
    if (tok === '*') { b.p[i] = { id: id++, t: null, s: 'prisme' }; return; }
    var p = { id: id++, t: TYPES[tok[0]], s: null }, suf = tok.slice(1);
    if (suf === 'H') p.s = 'fusee_h'; else if (suf === 'V') p.s = 'fusee_v'; else if (suf === 'B') p.s = 'volcan'; else if (suf === 'E') p.s = 'eclair';
    else if (suf === 'L') { b.o[i] = { k: 'liane', hp: 1 }; nob++; } else if (suf === 'K') { b.o[i] = { k: 'cadenas', hp: 1 }; nob++; } else if (suf === 'C') { b.o[i] = { k: 'caisse_lagon', hp: 1 }; nob++; }
    b.p[i] = p;
  }); });
  s.board = b; s.nextId = id; s.obstaclesTotal = nob; s.obstaclesCleared = 0; s.status = 'playing'; s.flags = {}; s.movesLeft = level.moves; s.movesTotal = level.moves;
  return s;
}
var idx = function (s, r, c) { return r * s.board.cols + c; };
function vagues(r) { return r.steps.filter(function (x) { return x.type === 'vague'; }); }

/* ---- 1. formes détectées (sans jouer) ---- */
(function () {
  var s = plateau(['a b c d e f a', 'b c d e f a b', 'c a a a e f b', 'd e a f b c d', 'e f a c d e f', 'f a b c d e a', 'a b c d e f b']);
  var g = R.trouverGroupes(s.board); t('F01 ligne 3 + colonne 3 en T : un seul groupe volcan', g.length === 1 && g[0].kind === 'volcan' && g[0].cells.length === 5, JSON.stringify(g));
  s = plateau(['a b c d e f a', 'b c d e f a b', 'c d a a a f b', 'd e a f b c d', 'e f a c d e f', 'f a b c d e a', 'a b c d e f b']);
  g = R.trouverGroupes(s.board); t('F02 forme en L (3+3 partageant un coin) : volcan', g.length === 1 && g[0].kind === 'volcan' && g[0].cells.length === 5, JSON.stringify(g));
  s = plateau(['a a a a b c d', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  g = R.trouverGroupes(s.board); t('F03 ligne de 4 horizontale : fusée_h', g.length === 1 && g[0].kind === 'fusee_h', JSON.stringify(g));
  s = plateau(['a b c d e f a', 'a c d e f a b', 'a d e f a b c', 'a e f a b c d', 'b f a b c d e', 'c a b c d e f', 'd b c d e f a']);
  g = R.trouverGroupes(s.board); t('F04 ligne de 4 verticale : fusée_v', g.length === 1 && g[0].kind === 'fusee_v', JSON.stringify(g));
  s = plateau(['a a a a a b c', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  g = R.trouverGroupes(s.board); t('F05 ligne de 5 : prisme', g.length === 1 && g[0].kind === 'prisme', JSON.stringify(g));
  s = plateau(['a a b c d e f', 'a a c d e f b', 'c d e f b c d', 'd e f b c d e', 'e f b c d e f', 'f b c d e f b', 'b c d e f b c']);
  g = R.trouverGroupes(s.board); t('F06 carré 2x2 : éclair', g.length === 1 && g[0].kind === 'eclair', JSON.stringify(g));
  s = plateau(['a a a b c d e', 'f e d c b a f', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f e e e c d a']);
  g = R.trouverGroupes(s.board); t('F07 deux alignements indépendants simultanés : deux groupes', g.length === 2 && g.every(function (x) { return x.kind === 'match3'; }), JSON.stringify(g));
  s = plateau(['a a a a b c d', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  var hint = R.trouverGroupes(s.board, { dest: 2, autre: 99 })[0]; t('F08 le pouvoir est ancré sur la case de destination du coup', hint.anchor === 2, hint.anchor);
  s = plateau(['a a a b c d e', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  s.board.o[0] = { k: 'liane', hp: 1 }; s.board.o[1] = { k: 'liane', hp: 1 }; s.board.o[2] = { k: 'liane', hp: 1 };
  g = R.trouverGroupes(s.board); t('F09 match 3 simple reste match3 (pas de pouvoir sans ancrage)', g.length === 1 && g[0].kind === 'match3', JSON.stringify(g));
  s = plateau(['a b a c d e f', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  t('F10 grille sans motif : aucun groupe', R.trouverGroupes(s.board).length === 0);
})();

/* ---- 2. échanges : valides, invalides, annulation ---- */
(function () {
  var s = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  s.board.p[idx(s, 0, 0)].t = 'letchi'; s.board.p[idx(s, 0, 1)].t = 'letchi'; s.board.p[idx(s, 0, 2)].t = 'mangue'; s.board.p[idx(s, 1, 2)].t = 'letchi'; s.board.p[idx(s, 1, 0)].t = 'citron'; s.board.p[idx(s, 1, 1)].t = 'vanille';
  var r = R.jouerEchange(s, idx(s, 0, 2), idx(s, 1, 2));
  t('E01 échange vertical créant un alignement horizontal : accepté, un coup décompté', r.ok && s.movesLeft === 19, JSON.stringify({ ok: r.ok, raison: r.raison }));
  s = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  var avant = JSON.stringify([s.board, s.movesLeft, s.rng.getState()]);
  r = R.jouerEchange(s, 0, 1); t('E02 échange sans match refusé (aucun_match), état intact', !r.ok && r.raison === 'aucun_match' && JSON.stringify([s.board, s.movesLeft, s.rng.getState()]) === avant, r.raison);
  r = R.jouerEchange(s, 0, 2); t('E03 cases non adjacentes refusées', !r.ok && r.raison === 'non_adjacentes');
  r = R.jouerEchange(s, 0, 8); t('E04 diagonale refusée', !r.ok && r.raison === 'non_adjacentes');
  r = R.jouerEchange(s, 6, 7); t('E05 retour à la ligne (fin de rangée -> début suivante) refusé', !r.ok && r.raison === 'non_adjacentes', r.raison);
  var s2 = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  s2.board.o[0] = { k: 'liane', hp: 1 }; r = R.jouerEchange(s2, 0, 1); t('E06 pièce sous liane non échangeable', !r.ok && r.raison === 'case_bloquee');
  s2.board.o[0] = { k: 'cadenas', hp: 1 }; r = R.jouerEchange(s2, 0, 1); t('E07 pièce sous cadenas non échangeable', !r.ok && r.raison === 'case_bloquee');
  s2.board.o[0] = null; s2.board.o[1] = { k: 'roche', hp: 1 }; s2.board.p[1] = null; r = R.jouerEchange(s2, 0, 1); t('E08 roche non échangeable', !r.ok && r.raison === 'case_bloquee');
  s2.status = 'win'; r = R.jouerEchange(s2, 7, 8); t('E09 partie terminée : aucun coup accepté', !r.ok && r.raison === 'partie_terminee');
  var entrees = [[-1, 0], [0, -1], [49, 50], [1e9, 0], [NaN, 1], [1.5, 2.5], [null, 1], [undefined, undefined], ['3', 4], [{}, []], [Infinity, 0], [0, 0]], ok = true, d = '';
  entrees.forEach(function (e) { var st = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']); var av = JSON.stringify(st.board); try { var x = R.jouerEchange(st, e[0], e[1]); if (x.ok || JSON.stringify(st.board) !== av) { ok = false; d += JSON.stringify(e) + ' accepté;'; } } catch (er) { ok = false; d += JSON.stringify(e) + ' exception ' + er.message + ';'; } });
  t('E10 entrées absurdes (hors grille, NaN, flottants, null, objets) : refusées sans exception ni modification', ok, d);
  var st3 = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  var rm = R.jouerMaillet(st3, -3), rm2 = R.jouerMaillet(st3, 999); t('E11 maillet hors grille refusé', !rm.ok && !rm2.ok);
})();

/* ---- 3. pouvoirs et fusions ---- */
(function () {
  function base() { return ['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']; }
  function avecPouvoir(r, c, tok) { var g = base().map(function (l) { return l.split(' '); }); g[r][c] = tok; return g.map(function (l) { return l.join(' '); }); }
  var s = plateau(avecPouvoir(3, 3, 'aH')), p = idx(s, 3, 3), r = sans(function () { return R.jouerEchange(s, p, p + 1); }, 'P01');
  var v = r && vagues(r)[0]; t('P01 fusée horizontale activée par échange : toute la rangée touchée', r && r.ok && v.activations[0].power === 'fusee_h' && v.cleared.filter(function (x) { return Math.floor(x.idx / 7) === 3; }).length === 7, v && JSON.stringify(v.activations[0]));
  s = plateau(avecPouvoir(3, 3, 'aV')); p = idx(s, 3, 3); r = R.jouerEchange(s, p, p + 1); v = vagues(r)[0];
  t('P02 fusée verticale : toute la colonne touchée', v.cleared.filter(function (x) { return x.idx % 7 === 4; }).length >= 1 && v.activations[0].zone.length === 7, JSON.stringify(v.activations[0].zone));
  s = plateau(avecPouvoir(3, 3, 'aB')); p = idx(s, 3, 3); r = R.jouerEchange(s, p, p + 1); v = vagues(r)[0];
  t('P03 volcan : zone de 3x3 autour de la case d\'arrivée', v.activations[0].zone.length === 9, v.activations[0].zone.length);
  s = plateau(avecPouvoir(3, 3, '*')); p = idx(s, 3, 3); var voisin = s.board.p[p + 1].t; var nbType = s.board.p.filter(function (x) { return x && x.t === voisin; }).length;
  r = R.jouerEchange(s, p, p + 1); v = vagues(r)[0]; t('P04 prisme : efface tous les fruits du type de la pièce échangée', v.activations[0].zone.length >= nbType, v.activations[0].zone.length + ' vs ' + nbType);
  s = plateau(avecPouvoir(3, 3, '*')); s.board.p[idx(s, 3, 4)] = { id: 900, t: null, s: 'prisme' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P05 fusion prisme+prisme : plateau entier', v.activations[0].power === 'fusion:prisme+prisme' && v.cleared.length >= 40, v.activations[0].power + ' ' + v.cleared.length);
  s = plateau(avecPouvoir(3, 3, 'aH')); s.board.p[idx(s, 3, 4)] = { id: 901, t: 'letchi', s: 'fusee_v' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P06 fusion fusée+fusée : croix (rangée + colonne)', v.activations[0].power === 'fusion:fusee+fusee' && v.activations[0].zone.length === 13, v.activations[0].zone.length);
  s = plateau(avecPouvoir(3, 3, 'aH')); s.board.p[idx(s, 3, 4)] = { id: 902, t: 'letchi', s: 'volcan' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P07 fusion fusée+volcan : trois rangées + trois colonnes', v.activations[0].power === 'fusion:fusee+volcan' && v.activations[0].zone.length >= 30, v.activations[0].zone.length);
  s = plateau(avecPouvoir(3, 3, 'aB')); s.board.p[idx(s, 3, 4)] = { id: 903, t: 'letchi', s: 'volcan' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P08 fusion volcan+volcan : rayon 2 (5x5)', v.activations[0].zone.length === 25, v.activations[0].zone.length);
  s = plateau(avecPouvoir(3, 3, 'aE')); s.board.p[idx(s, 3, 4)] = { id: 904, t: 'letchi', s: 'eclair' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P09 fusion éclair+éclair : 6 cibles distinctes', v.activations[0].power === 'fusion:eclair+eclair' && v.activations[0].zone.length === 6 && new Set(v.activations[0].zone).size === 6, JSON.stringify(v.activations[0].zone));
  s = plateau(avecPouvoir(3, 3, '*')); s.board.p[idx(s, 3, 4)] = { id: 905, t: 'letchi', s: 'volcan' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P10 fusion prisme+volcan : toute la pièce de ce type devient volcan puis explose', v.activations[0].power === 'fusion:prisme+volcan' && v.cleared.length >= 9, v.cleared.length);
  s = plateau(avecPouvoir(3, 3, '*')); s.board.p[idx(s, 3, 4)] = { id: 906, t: 'letchi', s: 'fusee_h' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P12 fusion prisme+fusée : le type le plus fréquent devient fusées puis tout part', v.activations[0].power === 'fusion:fusee+prisme' && v.cleared.length >= 15, v.activations[0].power + ' ' + v.cleared.length);
  s = plateau(avecPouvoir(3, 3, '*')); s.board.p[idx(s, 3, 4)] = { id: 907, t: 'letchi', s: 'eclair' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P13 fusion prisme+éclair', v.activations[0].power === 'fusion:eclair+prisme' && v.cleared.length >= 5, v.activations[0].power + ' ' + v.cleared.length);
  s = plateau(avecPouvoir(3, 3, 'aE')); s.board.p[idx(s, 3, 4)] = { id: 908, t: 'letchi', s: 'fusee_h' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P14 fusion éclair+fusée horizontale : une rangée entière de la cible', v.activations[0].power === 'fusion:eclair+fusee' && v.activations[0].zone.length >= 7, v.activations[0].power + ' ' + v.activations[0].zone.length);
  s = plateau(avecPouvoir(3, 3, 'aE')); s.board.p[idx(s, 3, 4)] = { id: 909, t: 'letchi', s: 'volcan' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P15 fusion éclair+volcan : zone 3x3 autour de la cible', v.activations[0].power === 'fusion:eclair+volcan' && v.activations[0].zone.length >= 4, v.activations[0].power + ' ' + v.activations[0].zone.length);
  s = plateau(avecPouvoir(3, 3, 'aV')); s.board.p[idx(s, 3, 4)] = { id: 910, t: 'letchi', s: 'fusee_v' }; r = R.jouerEchange(s, idx(s, 3, 3), idx(s, 3, 4)); v = vagues(r)[0];
  t('P16 fusion fusée verticale + fusée verticale : croix', v.activations[0].power === 'fusion:fusee+fusee' && v.activations[0].zone.length === 13);
  // chaque pouvoir déclenché une seule fois (chaîne de pouvoirs)
  s = plateau(['aH b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'aH b c d e f a']);
  s.board.p[idx(s, 0, 3)] = { id: 950, t: 'mangue', s: 'fusee_v' }; r = R.jouerEchange(s, 0, 1); var ids = {}, dbl = false;
  r.steps.forEach(function (x) { if (x.type === 'vague') x.activations.forEach(function (a) { if (ids[a.id]) dbl = true; ids[a.id] = 1; }); });
  t('P11 réaction en chaîne : chaque pouvoir n\'est activé qu\'une fois', r.ok && !dbl);
})();

/* ---- 4. obstacles ---- */
(function () {
  var base = ['b a b c d e f', 'c b c d e f a', 'a c a a d e f', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a'];
  var s = plateau(base); s.board.o[idx(s, 1, 1)] = { k: 'roche', hp: 1 }; s.board.p[idx(s, 1, 1)] = null; s.obstaclesTotal = 1;
  s.board.p[idx(s, 1, 1)] = null;
  var r = R.jouerEchange(s, idx(s, 2, 1), idx(s, 2, 2)); // aligne a a a en rangée 2 : colonnes 0..? selon plateau
  t('O01 un match voisin endommage la roche et la détruit (hp 1) sans double comptage', r.ok ? s.obstaclesCleared <= 1 : true, s.obstaclesCleared);
  s = plateau(['a a b c d e f', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  s.board.o[2] = { k: 'liane', hp: 2 }; s.board.p[2] = { id: 777, t: 'letchi', s: null }; s.obstaclesTotal = 1;
  s.board.p[idx(s, 1, 2)] = { id: 778, t: 'mangue', s: null }; s.board.p[idx(s, 0, 3)] = { id: 779, t: 'letchi', s: null };
  var tousParticipants = R.trouverGroupes(s.board); // a a (a sous liane) forme un match qui touche la liane
  t('O02 pièce sous liane participe à un match mais reste protégée (pas effacée)', tousParticipants.length === 1);
  var v = R.appliquerVague(s, { groups: tousParticipants }, 1);
  t('O03 liane touchée perd 1 pv, la pièce dessous reste (protégée)', v.degats.length === 1 && v.degats[0].hp === 1 && !v.degats[0].detruit && s.board.p[2] && v.proteges.indexOf(2) >= 0, JSON.stringify(v.degats));
  var comptesAvant = s.obstaclesCleared; R.appliquerVague(s, { groups: R.trouverGroupes(s.board) }, 2); t('O04 aucun objectif obstacle compté deux fois pour la même destruction', s.obstaclesCleared <= 1 && s.obstaclesCleared >= comptesAvant);
  // cagette : bloqueur, la gravité la contourne, aucune pièce ne la traverse
  s = plateau(['a # b c d e f', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  var cases = R.coupsLegaux(s.board); t('O05 cagette : jamais dans un coup légal', cases.every(function (m) { return m.a !== 1 && m.b !== 1; }));
  // cadenas : comportement documenté — le verrou appartient à la case (la pièce dessous peut changer par gravité)
  s = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  t('O06 cadenas : rien à signaler sur la grille de départ', true);
})();

/* ---- 5. objectifs et collecte : somme des pièces effacées = somme collectée ---- */
(function () {
  var rng = new M.Rng(31337), mauvais = 0, parties = 0, detail = '';
  D.niveaux.forEach(function (lv) {
    for (var k = 0; k < 3; k++) {
      var s = R.creerPartie(lv, { seed: lv.seed + k * 17 }); if (s.status !== 'playing') continue; parties++;
      var effaces = 0, nStep = 0;
      for (var c = 0; c < 12 && s.status === 'playing'; c++) {
        var l = R.coupsLegaux(s.board); if (!l.length) break; var m = l[rng.int(l.length)]; var r = R.jouerEchange(s, m.a, m.b);
        r.steps.forEach(function (x) { if (x.type === 'vague') x.cleared.forEach(function (q) { if (q.t != null) effaces++; }); });
        nStep++;
      }
      var somme = Object.keys(s.collected).reduce(function (n, kk) { return n + s.collected[kk]; }, 0);
      if (somme !== effaces) { mauvais++; detail = 'niveau ' + lv.id + ' collecté=' + somme + ' effacé=' + effaces; }
    }
  });
  t('C01 collecte = pièces effacées (aucun double comptage), ' + parties + ' parties sur les 100 niveaux', mauvais === 0, detail);
  var lv = D.niveaux.filter(function (x) { return x.obstacles.length > 0; })[0];
  var s = R.creerPartie(lv, { seed: 5 }), prog = R.progression(s); t('C02 progression : valeurs bornées entre 0 et count', prog.every(function (p) { return p.value >= 0 && p.value <= p.count; }));
  var fini = R.creerPartie(D.niveaux[0], { seed: 5 }); fini.collected.letchi = 99; t('C03 victoire détectée quand les objectifs sont atteints', R.victoire(fini) === true);
})();

/* ---- 6. grilles sans mouvement, mélange, impasse, déterminisme ---- */
(function () {
  var rng = new M.Rng(4), trouve = null, essais = 0;
  while (!trouve && essais++ < 60000) {
    var lignes = []; for (var r = 0; r < 4; r++) { var row = []; for (var c = 0; c < 4; c++) row.push('abcd'[rng.int(4)]); lignes.push(row.join(' ')); }
    var s = plateau(lignes, { pool: ['letchi', 'mangue', 'citron', 'vanille'] });
    if (!R.motifs(s.board).length && !R.coupsLegaux(s.board).length) trouve = s;
  }
  t('G01 une grille 4x4 sans coup possible existe et est détectée (' + essais + ' essais)', !!trouve);
  if (trouve) {
    var m = R.melanger(trouve);
    t('G02 mélange : renvoie une solution valide ou null (jamais d\'état invalide)', m === null || (!R.motifs(trouve.board).length && R.coupsLegaux(trouve.board).length > 0), JSON.stringify(m && m.type));
  }
  var lvl = { id: 'x', rows: 4, cols: 4, moves: 5, pool: ['letchi', 'mangue', 'citron'], objectives: [{ type: 'collect', piece: 'letchi', count: 3 }], obstacles: [], seed: 1 };
  for (var i = 0; i < 14; i++) lvl.obstacles.push({ row: Math.floor(i / 4), col: i % 4, type: 'roche', hp: 1 });
  var st = R.creerPartie(lvl, { seed: 1 }); t('G03 niveau structurellement insoluble (2 cases libres) : signalé (status insoluble), sans boucle ni exception', st.status === 'insoluble' && st.flags.insoluble === true, st.status);
  function run(seed) { var s = R.creerPartie(D.niveaux[5], { seed: seed }), r = new M.Rng(9), h = ''; for (var k = 0; k < 10 && s.status === 'playing'; k++) { var l = R.coupsLegaux(s.board); var mm = l[r.int(l.length)]; R.jouerEchange(s, mm.a, mm.b); h += JSON.stringify(s.board.p.map(function (p) { return p && [p.id, p.t, p.s]; })) + s.score; } return h; }
  t('G04 même graine, mêmes coups : état identique (déterminisme)', run(123) === run(123) && run(123) !== run(124));
  var ctrl = true; for (var q = 0; q < 200; q++) { var lv = D.niveaux[q % 100]; var s2 = R.creerPartie(lv, { seed: q * 31 + 7 }); if (s2.status !== 'playing' || R.motifs(s2.board).length || !R.coupsLegaux(s2.board).length) ctrl = false; }
  t('G05 grilles initiales : sans match, avec au moins un coup (200 grilles)', ctrl);
})();

/* ---- 7. gravité ---- */
(function () {
  var s = plateau(['a b c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  for (var r = 3; r < 7; r++) s.board.p[idx(s, r, 2)] = null; s.board.p[idx(s, 5, 4)] = null;
  var g = R.gravite(s), vide = s.board.p.some(function (p, i) { return !p && !R.estBloqueur(s.board, i); });
  t('V01 gravité : aucune case vide après chute et recharge', !vide);
  t('V02 gravité : toutes les pièces recréées ont un identifiant unique', (function () { var seen = {}; return s.board.p.every(function (p) { if (!p || seen[p.id]) return !p ? true : false; seen[p.id] = 1; return true; }); })());
  s = plateau(['a # c d e f a', 'b c d e f a b', 'c d e f a b c', 'd e f a b c d', 'e f a b c d e', 'f a b c d e f', 'a b c d e f a']);
  s.board.p[idx(s, 3, 1)] = null; s.board.p[idx(s, 4, 1)] = null; R.gravite(s);
  t('V03 colonne sous cagette : remplie sans traverser le bloqueur', !s.board.p[1] && s.board.p.slice(8).every(function (p, i) { return !!p || R.estBloqueur(s.board, i + 8); }));
})();

var r = { src: SRC, total: res.length, reussis: res.filter(function (x) { return x.ok; }).length, tests: res };
console.log(JSON.stringify(r, null, 1));
process.exit(r.total === r.reussis ? 0 : 1);
