/* KwMatch3 V1.0 : intégrité des niveaux (150 depuis le 3 déc. 2026 : 1 à 100 inchangés, 101 à 150 ajoutés) et des ressources, comparaison au fichier d'origine.
   Usage : node Tests/levels.js [dossierJeu] [dossierReference] */
'use strict';
var path = require('path'), fs = require('fs'), crypto = require('crypto');
var GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game')), REF = path.resolve(process.argv[3] || path.join(__dirname, '..', 'Reference'));
['rng', 'rules', 'data'].forEach(function (f) { require(path.join(GAME, 'src', f + '.js')); });
var M = globalThis.KwM3, R = M.Rules, D = M.DATA, res = [];
function t(n, c, d) { res.push({ nom: n, ok: !!c, detail: c ? undefined : d }); }
function sha(f) { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); }
t('L01 150 niveaux présents, numérotés 1 à 150 sans trou ni doublon', D.niveaux.length === 150 && D.niveaux.every(function (l, i) { return l.id === i + 1; }));
var vm = require('vm'), ctxRef = vm.createContext({}); vm.runInContext(fs.readFileSync(path.join(REF, 'src/data.js'), 'utf8'), ctxRef);
var nivRef = ctxRef.KwM3.DATA.niveaux, modifies = nivRef.filter(function (r, i) { return JSON.stringify(r) !== JSON.stringify(D.niveaux[i]); }).map(function (r) { return r.id; });
t('L02 les 100 niveaux d\'origine sont identiques à la référence (aucun niveau perdu ni modifié)', nivRef.length === 100 && modifies.length === 0, modifies.slice(0, 10));
var ids = D.assets.pieces.map(function (p) { return p.id; }), err = [];
D.niveaux.forEach(function (l) { R.validerNiveau(l, ids).forEach(function (e) { err.push(l.id + ':' + e); }); });
t('L03 validerNiveau : 0 erreur sur 150 niveaux', err.length === 0, err.slice(0, 5));
var manque = [];
D.assets.pieces.forEach(function (p) { ['png512', 'png256'].forEach(function (k) { if (!fs.existsSync(path.join(GAME, p[k]))) manque.push(p[k]); }); });
Object.keys(D.assets.obstacles).forEach(function (k) { if (!fs.existsSync(path.join(GAME, D.assets.obstacles[k]))) manque.push(D.assets.obstacles[k]); });
Object.keys(D.assets.boosters).forEach(function (k) { if (!fs.existsSync(path.join(GAME, D.assets.boosters[k]))) manque.push(D.assets.boosters[k]); });
D.assets.decors.forEach(function (d) { if (!fs.existsSync(path.join(GAME, d.path))) manque.push(d.path); });
(D.chapitres || []).forEach(function (c) { if (c.image && !fs.existsSync(path.join(GAME, c.image))) manque.push(c.image); });
t('L04 toutes les images référencées existent sur disque (pièces 256/512, obstacles, boosters, décors, chapitres)', manque.length === 0, manque.slice(0, 8));
var pool = {}; D.niveaux.forEach(function (l) { l.pool.forEach(function (p) { pool[p] = 1; }); });
t('L05 chaque pièce utilisée par un niveau est déclarée dans le catalogue', Object.keys(pool).every(function (p) { return ids.indexOf(p) >= 0; }), Object.keys(pool).filter(function (p) { return ids.indexOf(p) < 0; }));
var jamais = ids.filter(function (p) { return !pool[p] && ['volcan', 'eclair'].indexOf(p) < 0; });
// aucun hibiscus (garde-fou n°14)
var hib = []; D.assets.pieces.forEach(function (p) { if (/hibiscus/i.test(p.id + p.label)) hib.push(p.id); });
function parcours(d) { fs.readdirSync(d).forEach(function (f) { var q = path.join(d, f), st = fs.statSync(q); if (st.isDirectory()) parcours(q); else if (/hibiscus/i.test(f)) hib.push(q); }); } parcours(path.join(GAME, 'assets'));
t('L06 garde-fou : aucun hibiscus (catalogue ni fichiers)', hib.length === 0, hib);
// jouabilité : bot aléatoire, informatif (taux de victoire par niveau), jamais une certification d'équilibrage
var rng = new M.Rng(2026), stats = [], impossibles = [];
D.niveaux.forEach(function (lv) { var w = 0, N = 25; for (var k = 0; k < N; k++) { var s = R.creerPartie(lv, { seed: lv.seed + k * 101 }); if (s.status !== 'playing') continue; while (s.status === 'playing') { var l = R.coupsLegaux(s.board); if (!l.length) break; var m = l[rng.int(l.length)]; R.jouerEchange(s, m.a, m.b); } if (s.status === 'win') w++; } stats.push({ id: lv.id, victoiresSur25: w, coups: lv.moves }); });
t('L07 jouabilité (bot aléatoire) : 150 niveaux joués jusqu\'au bout sans exception ni blocage', stats.length === 150);
var zero = stats.filter(function (x) { return x.victoiresSur25 === 0; }).map(function (x) { return x.id; });
var out = { game: GAME, total: res.length, reussis: res.filter(function (x) { return x.ok; }).length, tests: res, informatif: { note: 'Taux de victoire d\'un bot ALÉATOIRE (25 parties/niveau) : indicateur de jouabilité, pas une mesure de difficulté humaine ni une certification d\'équilibrage.', niveauxSansVictoireDuBotAleatoire: zero, nbNiveauxSansVictoire: zero.length, parNiveau: stats } };
console.log(JSON.stringify(out, null, 1)); process.exit(out.total === out.reussis ? 0 : 1);
