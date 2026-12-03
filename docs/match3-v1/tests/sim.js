/* KwMatch3 V1.0 : simulation reproductible du moteur de règles (sans navigateur).
   Usage : node Tests/sim.js [dossierSrc] [nbEchangesMin] [graine]
   Vérifie des invariants après chaque coup. Sortie : JSON brut (stdout) + code retour 0/1.
   ATTENTION : test synthétique du module de règles, pas une certification navigateur. */
'use strict';
var path = require('path');
var SRC = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game', 'src'));
var MIN = +process.argv[3] || 10000;
var SEED = +process.argv[4] || 20261203;
require(path.join(SRC, 'rng.js')); require(path.join(SRC, 'rules.js')); require(path.join(SRC, 'data.js'));
var M = globalThis.KwM3, R = M.Rules, D = M.DATA;

var viol = {}, exemples = {}, stats = { niveaux: 0, parties: 0, echangesValides: 0, echangesInvalidesTentes: 0, invalidesAcceptes: 0, vagues: 0, maxVagues: 0, melanges: 0, impasses: 0, victoires: 0, defaites: 0, maillets: 0, garde200: 0, insolublesAuDepart: 0 };
function bad(code, ctx) { viol[code] = (viol[code] || 0) + 1; if (!exemples[code]) exemples[code] = ctx; }

function hashEtat(s) {
  var h = 2166136261 >>> 0;
  function mix(n) { h ^= (n | 0) + 0x9e3779b9; h = Math.imul(h, 16777619) >>> 0; }
  s.board.p.forEach(function (p) { if (!p) { mix(-1); return; } mix(p.id); mix(p.t == null ? -2 : String(p.t).length * 31 + String(p.t).charCodeAt(0)); mix(p.s ? p.s.charCodeAt(0) : 0); });
  s.board.o.forEach(function (o) { if (!o) { mix(-3); return; } mix(o.k.charCodeAt(0)); mix(o.hp); });
  mix(s.score); mix(s.movesLeft); mix(s.rng.getState());
  return h;
}
function egal(a, b) { return JSON.stringify(a.board) === JSON.stringify(b.board) && a.movesLeft === b.movesLeft && a.score === b.score && a.rng.getState() === b.rng.getState() && JSON.stringify(a.collected) === JSON.stringify(b.collected) && a.obstaclesCleared === b.obstaclesCleared; }

function invariants(s, ctx, apresResolution) {
  var b = s.board, n = b.p.length, i, seen = {};
  for (i = 0; i < n; i++) {
    var p = b.p[i], o = b.o[i];
    if (R.estBloqueur(b, i)) { if (p) bad('piece_sous_bloqueur', ctx); continue; }
    if (!p) { if (apresResolution) bad('case_vide_apres_resolution', ctx + ' i=' + i); continue; }
    if (seen[p.id]) bad('id_en_double', ctx); seen[p.id] = 1;
    if (p.s && p.s !== 'prisme' && p.t == null) bad('pouvoir_sans_type', ctx);
    if (p.t != null && s.pool.indexOf(p.t) < 0 && !p.s) bad('type_hors_pool', ctx);
    if (o && o.hp < 1) bad('obstacle_hp_invalide', ctx);
  }
  if (s.obstaclesCleared > s.obstaclesTotal) bad('obstacle_compte_deux_fois', ctx);
  var nbO = b.o.filter(Boolean).length;
  if (nbO + s.obstaclesCleared !== s.obstaclesTotal) bad('obstacles_incoherents', ctx + ' restants=' + nbO + ' detruits=' + s.obstaclesCleared + ' total=' + s.obstaclesTotal);
  if (s.movesLeft < 0) bad('coups_negatifs', ctx);
  Object.keys(s.collected).forEach(function (k) { if (s.collected[k] < 0) bad('collecte_negative', ctx); });
  if (apresResolution && s.status === 'playing') {
    if (R.motifs(b).length) bad('match_residuel_apres_resolution', ctx);
    if (!R.coupsLegaux(b).length && !s.flags.insoluble) bad('aucun_coup_sans_signalement', ctx);
  }
}

function coupsInvalidesTentes(s, rng, ctx) {
  // tente plusieurs échanges invalides : l'état doit rester strictement identique
  var b = s.board, n = b.p.length, legaux = R.coupsLegaux(b), set = {};
  legaux.forEach(function (m) { set[m.a + ',' + m.b] = 1; set[m.b + ',' + m.a] = 1; });
  for (var k = 0; k < 6; k++) {
    var a = rng.int(n), c;
    var mode = rng.int(3);
    if (mode === 0) c = rng.int(n);                       // souvent non adjacent
    else { var v = R.voisins(b, a); c = v[rng.int(v.length)]; }
    if (a === c) continue;
    var legal = set[a + ',' + c];
    var copie = R.cloneState(s);
    var res = R.jouerEchange(s, a, c);
    stats.echangesInvalidesTentes++;
    if (res.ok) {
      if (!legal) { stats.invalidesAcceptes++; bad('echange_invalide_accepte', ctx + ' ' + a + '->' + c); }
      return res; // un coup légal vient d'être joué : on rend la main
    }
    if (!egal(copie, s)) bad('etat_modifie_par_echange_refuse', ctx + ' ' + a + '->' + c + ' ' + res.raison);
  }
  return null;
}

function jouerPartie(level, seed, coupsMax, rngBot) {
  var s = R.creerPartie(level, { seed: seed });
  stats.parties++;
  if (s.status === 'insoluble') { stats.insolublesAuDepart++; bad('grille_initiale_insoluble', 'niveau ' + level.id + ' seed ' + seed); return 0; }
  var ctx = 'niv' + level.id + ' seed' + seed;
  invariants(s, ctx + ' init', true);
  if (R.motifs(s.board).length) bad('match_a_la_creation', ctx);
  var n = 0, coup = 0;
  while (s.status === 'playing' && coup < coupsMax) {
    coup++;
    var res = coupsInvalidesTentes(s, rngBot, ctx + ' coup' + coup);
    if (!res) {
      var legaux = R.coupsLegaux(s.board);
      if (!legaux.length) { stats.impasses++; bad('impasse_en_jeu', ctx); break; }
      var m = legaux[rngBot.int(legaux.length)];
      var avant = s.movesLeft;
      res = R.jouerEchange(s, m.a, m.b);
      if (!res.ok) { bad('coup_legal_refuse', ctx + ' ' + JSON.stringify(m) + ' ' + res.raison); break; }
      if (s.movesLeft !== avant - 1) bad('coup_non_decompte', ctx);
    }
    n++; stats.echangesValides++;
    stats.vagues += res.vagues; if (res.vagues > stats.maxVagues) stats.maxVagues = res.vagues;
    if (res.vagues >= 200) { stats.garde200++; bad('garde_200_atteinte', ctx); }
    res.steps.forEach(function (st) { if (st.type === 'melange') stats.melanges++; if (st.type === 'impasse') stats.impasses++; });
    // un maillet de temps en temps
    if (rngBot.int(25) === 0 && s.status === 'playing') {
      var cases = []; s.board.p.forEach(function (p, i) { if (p || s.board.o[i]) cases.push(i); });
      var mi = cases[rngBot.int(cases.length)], av = s.movesLeft, rm = R.jouerMaillet(s, mi);
      stats.maillets++;
      if (!rm.ok) bad('maillet_refuse', ctx); else if (s.movesLeft !== av) bad('maillet_consomme_coup', ctx);
    }
    invariants(s, ctx + ' coup' + coup, s.status === 'playing');
  }
  if (s.status === 'win') stats.victoires++; if (s.status === 'lose') stats.defaites++;
  return n;
}

function determinisme(level) {
  function run() {
    var s = R.creerPartie(level, { seed: 777 }), r = new M.Rng(5), h = [];
    for (var k = 0; k < 15 && s.status === 'playing'; k++) { var l = R.coupsLegaux(s.board); if (!l.length) break; var m = l[r.int(l.length)]; R.jouerEchange(s, m.a, m.b); h.push(hashEtat(s)); }
    return h.join(',');
  }
  if (run() !== run()) bad('non_deterministe', 'niveau ' + level.id);
}

var rngBot = new M.Rng(SEED), total = 0, tour = 0;
var t0 = Date.now();
while (total < MIN && tour < 40) {
  tour++;
  D.niveaux.forEach(function (lv) { total += jouerPartie(lv, lv.seed + tour * 9973, 400, rngBot); });
}
D.niveaux.forEach(determinisme);
stats.niveaux = D.niveaux.length;
var out = { src: SRC, graine: SEED, tours: tour, echangesValidesJoues: total, ms: Date.now() - t0, stats: stats, violations: viol, exemples: exemples };
console.log(JSON.stringify(out, null, 1));
process.exit(Object.keys(viol).length ? 1 : 0);
