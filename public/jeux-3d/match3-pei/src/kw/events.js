/* KwMatch3 / KwFXBridge : API événementielle V1.0 (M3-V1-008, M3-V1-035).
   Le jeu DIT ce qui se passe ; KwFX choisit les effets. Ce module est pur (aucun accès navigateur) :
   - Suivi : transforme les étapes du moteur de règles en événements nommés, dans l'ordre, sans jamais modifier l'état.
   - bus  : diffusion vers n'importe quel auditeur (adaptateur KwFX, diagnostic, tests). Une erreur d'auditeur n'arrête jamais le jeu.
   - CORRESPONDANCE : où chaque événement est AUJOURD'HUI traité dans le code historique (aucun nom n'est présumé exister dans KwFX).
   Documentation : Documentation/EVENEMENTS.md */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};

  var NOMS = ['piece.selected', 'piece.swap', 'piece.swap.invalid', 'piece.fall', 'piece.land', 'match.detected', 'match.resolved',
    'cascade.start', 'cascade.step', 'cascade.end', 'power.created', 'power.activated', 'combo.resolved', 'obstacle.destroyed',
    'objective.completed', 'level.completed', 'level.restarted'];

  // Statut réel au 3 déc. 2026. « couvert » = un effet/son existe déjà ; « partiel » ; « a_brancher » = événement émis mais aucun effet dédié.
  var CORRESPONDANCE = {
    'piece.selected': { statut: 'partiel', historique: 'App.surTap + onEvt.appui (son « tink »), Plateau.selection', fn: ['surTap', 'selection'] },
    'piece.swap': { statut: 'couvert', historique: 'Plateau.animerEchange + son « swap »', fn: ['animerEchange'] },
    'piece.swap.invalid': { statut: 'couvert', historique: 'Fx.refus + Plateau.animerRefus', fn: ['refus', 'animerRefus'] },
    'piece.fall': { statut: 'couvert', historique: 'Plateau.animerGravite (corps ressort KwFX Next)', fn: ['animerGravite'] },
    'piece.land': { statut: 'couvert', historique: 'Plateau.animerGravite (atterrissage, son « atterrissage »)', fn: ['animerGravite'] },
    'match.detected': { statut: 'couvert', historique: 'Fx.vague (forme de la combinaison)', fn: ['vague'] },
    'match.resolved': { statut: 'couvert', historique: 'Fx.vague + Plateau.animerVague', fn: ['vague', 'animerVague'] },
    'cascade.start': { statut: 'partiel', historique: 'Fx._chaine (multiplicateur de série), Fx.texteSerie', fn: ['_chaine', 'texteSerie'] },
    'cascade.step': { statut: 'couvert', historique: 'Fx._chaine + Fx.texteSerie', fn: ['_chaine', 'texteSerie'] },
    'cascade.end': { statut: 'couvert', historique: 'App._jouerEtapes (fx.chaine = 1)', fn: ['_jouerEtapes'] },
    'power.created': { statut: 'couvert', historique: 'Fx.vague (création) + Plateau.animerVague', fn: ['vague'] },
    'power.activated': { statut: 'couvert', historique: 'Fx.vague (activations) + IA.Régie', fn: ['vague'] },
    'combo.resolved': { statut: 'couvert', historique: 'Fx.vague (fusionPouvoirs) + toast « Fusion de pouvoirs ! »', fn: ['vague'] },
    'obstacle.destroyed': { statut: 'partiel', historique: 'Plateau.animerVague (dégâts), destruction par matière dans IA', fn: ['animerVague'] },
    'objective.completed': { statut: 'a_brancher', historique: 'Aucun effet dédié (jauge HUD via Fx.jauge)', fn: ['jauge'] },
    'level.completed': { statut: 'couvert', historique: 'Fx.victoire + App._terminer', fn: ['victoire', '_terminer'] },
    'level.restarted': { statut: 'partiel', historique: 'App.lancer (Fx.vider, IA.debut)', fn: ['lancer', 'vider'] }
  };

  /* ---------- bus ---------- */
  var ecouteurs = {}, journal = [], stats = { emis: 0, erreursAuditeur: 0, ignores: 0 }, MAX_JOURNAL = 200, MAX_ECOUTEURS = 50;
  function on(nom, fn) {
    if (typeof fn !== 'function') return function () { };
    var l = ecouteurs[nom] = ecouteurs[nom] || [];
    if (l.length >= MAX_ECOUTEURS) { stats.ignores++; return function () { }; }
    l.push(fn); return function () { off(nom, fn); };
  }
  function off(nom, fn) { var l = ecouteurs[nom]; if (!l) return; var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }
  function emit(nom, data) {
    stats.emis++;
    if (journal.length >= MAX_JOURNAL) journal.shift();
    journal.push({ nom: nom, n: stats.emis });
    [nom, '*'].forEach(function (cle) {
      var l = ecouteurs[cle]; if (!l) return;
      l.slice().forEach(function (fn) { try { fn(nom, data); } catch (e) { stats.erreursAuditeur++; } });
    });
  }
  function publier(evts) { if (evts) evts.forEach(function (e) { emit(e.nom, e.data); }); }
  function reinitialiser() { ecouteurs = {}; journal = []; stats = { emis: 0, erreursAuditeur: 0, ignores: 0 }; }

  /* ---------- suivi des étapes ---------- */
  // progAvant : R.progression(état) AVANT le coup (pour détecter le franchissement d'un objectif).
  function Suivi(progAvant) {
    this.prog = (progAvant || []).map(function (p) { return { type: p.type, piece: p.piece, count: p.count, value: p.value || 0, done: !!p.done }; });
    this.cascade = false; this.vagues = 0;
  }
  Suivi.prototype.debut = function (st) {
    var ev = [], self = this;
    if (!st) return ev;
    if (st.type === 'echange') ev.push({ nom: 'piece.swap', data: { a: st.a, b: st.b, libre: !!st.libre } });
    else if (st.type === 'vague') {
      self.vagues++;
      if (st.groupes && st.groupes.length) ev.push({ nom: 'match.detected', data: { index: st.index, groupes: st.groupes.map(function (g) { return { kind: g.kind, type: g.type, cells: g.cells.slice(), anchor: g.anchor }; }) } });
      if (st.index >= 2) {
        if (!self.cascade) { self.cascade = true; ev.push({ nom: 'cascade.start', data: { index: st.index } }); }
        ev.push({ nom: 'cascade.step', data: { index: st.index, multiplicateur: st.multiplicateur } });
      }
      (st.crees || []).forEach(function (c) { ev.push({ nom: 'power.created', data: { idx: c.idx, special: c.special, type: c.t } }); });
      (st.activations || []).forEach(function (a) {
        if (String(a.power).indexOf('fusion:') === 0) ev.push({ nom: 'combo.resolved', data: { idx: a.idx, paire: String(a.power).slice(7), zone: a.zone.slice() } });
        else ev.push({ nom: 'power.activated', data: { idx: a.idx, power: a.power, zone: a.zone.slice() } });
      });
      ev.push({ nom: 'match.resolved', data: { index: st.index, effaces: (st.cleared || []).length, scoreDelta: st.scoreDelta, score: st.score, collecte: st.collecte } });
      var detruits = (st.degats || []).filter(function (d) { return d.detruit; });
      detruits.forEach(function (d) { ev.push({ nom: 'obstacle.destroyed', data: { idx: d.idx, k: d.k } }); });
      self.prog.forEach(function (p, k) {
        if (p.done) return;
        if (p.type === 'collect') p.value += (st.collecte && st.collecte[p.piece]) || 0; else p.value += detruits.length;
        if (p.value >= p.count) { p.done = true; ev.push({ nom: 'objective.completed', data: { index: k, type: p.type, piece: p.piece || null } }); }
      });
    } else if (st.type === 'gravite') {
      (st.moves || []).forEach(function (m) { ev.push({ nom: 'piece.fall', data: { id: m.id, from: m.from, to: m.to, spawn: false } }); });
      (st.spawns || []).forEach(function (s) { ev.push({ nom: 'piece.fall', data: { id: s.id, from: null, to: s.idx, spawn: true } }); });
    } else if (st.type === 'fin' && st.resultat === 'win') ev.push({ nom: 'level.completed', data: { resultat: 'win' } });
    return ev;
  };
  // À appeler quand l'animation de l'étape est terminée.
  Suivi.prototype.fin = function (st) {
    var ev = [];
    if (st && st.type === 'gravite') {
      (st.moves || []).forEach(function (m) { ev.push({ nom: 'piece.land', data: { id: m.id, idx: m.to } }); });
      (st.spawns || []).forEach(function (s) { ev.push({ nom: 'piece.land', data: { id: s.id, idx: s.idx } }); });
    }
    return ev;
  };
  Suivi.prototype.finSerie = function () { return this.cascade ? [{ nom: 'cascade.end', data: { vagues: this.vagues } }] : []; };

  M.Events = { NOMS: NOMS, CORRESPONDANCE: CORRESPONDANCE, Suivi: Suivi, on: on, off: off, emit: emit, publier: publier, journal: function () { return journal.slice(); }, stats: function () { return Object.assign({}, stats); }, reinitialiser: reinitialiser };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
