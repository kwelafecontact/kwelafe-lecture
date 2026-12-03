/* KwMatch3 V1.0 : tests de la sauvegarde (profil et partie en cours) avec un stockage simulé.
   Usage : node Tests/persistence.js [dossierSrc] */
'use strict';
var path = require('path'), SRC = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game', 'src'));
['rng', 'rules', 'data', 'persistence'].forEach(function (f) { require(path.join(SRC, f + '.js')); });
var M = globalThis.KwM3, R = M.Rules, P = M.Persistence, D = M.DATA, res = [];
function t(n, c, d) { res.push({ nom: n, ok: !!c, detail: c ? undefined : d }); }
function backend(init) { var m = Object.assign({}, init || {}); return { m: m, getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; }

// 1. profil
var s = new P.Stockage(backend()); var pr = s.charger(); t('S01 profil par défaut : niveau 1 débloqué, aucune étoile', pr.debloque === 1 && Object.keys(pr.etoiles).length === 0);
pr.debloque = 12; pr.etoiles['3'] = 2; s.sauver(pr); t('S02 aller-retour du profil', new P.Stockage(s.backend).charger().debloque === 12 && new P.Stockage(s.backend).charger().etoiles['3'] === 2);
var b = backend({ 'kwelafe.match3.pei': '{pas du json' }); s = new P.Stockage(b); pr = s.charger(); t('S03 profil illisible : défaut + alerte, sans exception', pr.debloque === 1 && !!s.alerte, s.alerte);
b = backend({ 'kwelafe.match3.pei': JSON.stringify({ v: 99, debloque: 50 }) }); s = new P.Stockage(b); pr = s.charger(); t('S04 sauvegarde d\'une version future : ignorée proprement', pr.debloque === 1 && !!s.alerte);
b = backend({ 'kwelafe.match3.pei': JSON.stringify({ debloque: 7, stars: { '1': 3 }, best: { '1': 4500 } }) }); s = new P.Stockage(b); pr = s.charger(); t('S05 migration v0 (anciens noms de champs) : progression conservée', pr.debloque === 7 && pr.etoiles['1'] === 3 && pr.meilleur['1'] === 4500, JSON.stringify(pr));
pr = P.assainir({ v: 1, debloque: 9999, etoiles: { '1': 99, '2': -4, 'abc': 3, '__proto__': 5, '300': 2 }, meilleur: { '1': 'x' }, boosters: { maillet: -5, echange: 1e9 }, reglages: { mouvement: 'pirate', qualite: 'infinie', son: 0 } });
t('S06 données altérées assainies (valeurs hors bornes remplacées par le défaut, clés étrangères, énumérations)', pr.debloque === 1 && pr.etoiles['1'] === undefined && pr.etoiles['2'] === undefined && !pr.etoiles.abc && pr.boosters.maillet === 0 && pr.boosters.echange === 0 && pr.reglages.mouvement === 'auto' && pr.reglages.qualite === 'auto', JSON.stringify(pr));
t('S07 pas de pollution de prototype', ({}).polluted === undefined && Object.getPrototypeOf(pr.etoiles) === Object.prototype);
var plein = { getItem: function () { return null; }, setItem: function () { throw new Error('QuotaExceededError'); }, removeItem: function () {} };
s = new P.Stockage(plein); var ok = s.sauver(P.profilDefaut()); t('S08 quota plein / navigation privée : pas d\'exception, mémoire de session utilisée', ok === false && s.charger().debloque === 1);
s = new P.Stockage(null); t('S09 aucun stockage disponible : le jeu continue (mémoire de session)', s.ok === false && s.charger().debloque === 1);

// 2. partie en cours
function partieMilieu(lv, seed, coups) { var st = R.creerPartie(lv, { seed: seed }), r = new M.Rng(seed + 1); for (var i = 0; i < coups && st.status === 'playing'; i++) { var l = R.coupsLegaux(st.board); if (!l.length) break; var m = l[r.int(l.length)]; R.jouerEchange(st, m.a, m.b); } return st; }
function egal(a, c) { return JSON.stringify([a.board, a.movesLeft, a.score, a.collected, a.obstaclesCleared, a.rng.getState()]) === JSON.stringify([c.board, c.movesLeft, c.score, c.collected, c.obstaclesCleared, c.rng.getState()]); }
var mauvais = 0, n = 0, d = '';
D.niveaux.forEach(function (lv) { var st = partieMilieu(lv, lv.seed, 3); if (st.status !== 'playing') return; n++;
  var sto = new P.Stockage(backend()); sto.sauverPartie(st); var back = sto.chargerPartie(lv, M.Rng);
  if (!back || !egal(st, back)) { mauvais++; d = 'niveau ' + lv.id; }
  // la partie restaurée doit continuer exactement comme l'originale
  if (back) { var r1 = R.coupsLegaux(st.board)[0], r2 = R.coupsLegaux(back.board)[0]; if (r1 && r2) { R.jouerEchange(st, r1.a, r1.b); R.jouerEchange(back, r2.a, r2.b); if (!egal(st, back)) { mauvais++; d = 'divergence niveau ' + lv.id; } } }
});
t('S10 sauvegarde -> reprise identique et continuation identique, ' + n + ' parties sur les 100 niveaux', mauvais === 0 && n > 80, d + ' n=' + n);
var lvO = D.niveaux.filter(function (l) { return l.obstacles.some(function (o) { return o.type === 'cadenas'; }); })[0], stO = partieMilieu(lvO, 9, 2), sto2 = new P.Stockage(backend());
sto2.sauverPartie(stO); t('S11 partie avec cadenas / obstacles : restaurée', !!sto2.chargerPartie(lvO, M.Rng) && sto2.partieEnCours() === lvO.id);

var lv1 = D.niveaux[3], base = P.serialiser(partieMilieu(lv1, 5, 2));
function altere(f) { var o = JSON.parse(JSON.stringify(base)); f(o); var sto = new P.Stockage(backend({ 'kwelafe.match3.pei.partie': JSON.stringify(o) })); try { return sto.chargerPartie(lv1, M.Rng); } catch (e) { return 'EXC'; } }
var cas = {
  'mauvais niveau': function (o) { o.niveau = 99; }, 'mauvaise taille': function (o) { o.rows = 3; }, 'plateau tronqué': function (o) { o.p.pop(); },
  'identifiant en double': function (o) { o.p[1][0] = o.p[0][0]; }, 'type hors pool': function (o) { o.p[0][1] = 'ananas_inconnu'; }, 'pouvoir inconnu': function (o) { o.p[0][2] = 'superbombe'; },
  'coups à zéro': function (o) { o.coups = 0; }, 'coups négatifs': function (o) { o.coups = -3; }, 'score absurde': function (o) { o.score = 1e12; }, 'pièce sans type ni prisme': function (o) { o.p[0][1] = null; o.p[0][2] = null; },
  'case vide sans bloqueur': function (o) { o.p[0] = null; }, 'obstacle inconnu': function (o) { o.o[0] = ['dragon', 1]; }, 'obstacle hp 0': function (o) { o.o[0] = ['liane', 0]; }, 'version future': function (o) { o.v = 5; }, 'pool modifié': function (o) { o.pool = ['x', 'y', 'z']; }
}, mal = [];
Object.keys(cas).forEach(function (k) { var r = altere(cas[k]); if (r !== null) mal.push(k + (r === 'EXC' ? ' (exception)' : ' (acceptée)')); });
t('S12 15 sauvegardes de partie altérées : toutes refusées (null), aucune exception', mal.length === 0, mal.join('; '));
['', 'null', '[]', '"texte"', '{"v":1}', '{"v":1,"niveau":4}'].forEach(function (txt, i) { var sto = new P.Stockage(backend({ 'kwelafe.match3.pei.partie': txt })); var ok = true; try { ok = sto.chargerPartie(lv1, M.Rng) === null; sto.partieEnCours(); } catch (e) { ok = false; } t('S13.' + i + ' contenu de partie invalide ' + JSON.stringify(txt) + ' : null sans exception', ok); });
var out = { src: SRC, total: res.length, reussis: res.filter(function (x) { return x.ok; }).length, tests: res };
console.log(JSON.stringify(out, null, 1)); process.exit(out.total === out.reussis ? 0 : 1);
