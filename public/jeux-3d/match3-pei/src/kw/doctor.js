/* KwMatch3 / KwGameDoctor : diagnostics centralisés avec preuves (M3-V1-040).
   executer() renvoie un rapport JSON : chaque contrôle porte sa mesure et sa preuve. Rien n'est « ok » sans mesure.
   Utilisable en Node (tests) et dans le navigateur (?doctor=1 ou KwM3.Doctor.executer()). Ne modifie jamais la partie en cours. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};

  function ctl(id, nom, fn) {
    var o = { id: id, nom: nom, statut: 'ok', mesure: null, preuve: null };
    try { var r = fn(); o.statut = r.statut || (r.ok ? 'ok' : 'echec'); o.mesure = r.mesure === undefined ? null : r.mesure; o.preuve = r.preuve || null; }
    catch (e) { o.statut = 'echec'; o.preuve = 'exception : ' + String(e && e.message); }
    return o;
  }
  function simulation(n, graine) {
    var R = M.Rules, D = M.DATA, rng = new M.Rng(graine), joues = 0, viol = [], i = 0, nbParties = 0;
    while (joues < n && i < D.niveaux.length * 4) {
      var lv = D.niveaux[i++ % D.niveaux.length], s = R.creerPartie(lv, { seed: lv.seed + i * 13 }); nbParties++;
      if (s.status !== 'playing') { viol.push('insoluble niveau ' + lv.id); continue; }
      while (s.status === 'playing' && joues < n) {
        var l = R.coupsLegaux(s.board); if (!l.length) break; var m = l[rng.int(l.length)];
        var r = R.jouerEchange(s, m.a, m.b); joues++;
        if (!r.ok) { viol.push('coup légal refusé niveau ' + lv.id); break; }
        if (R.motifs(s.board).length && s.status === 'playing') viol.push('match résiduel niveau ' + lv.id);
        if (s.board.p.some(function (p, k) { return !p && !R.estBloqueur(s.board, k); })) viol.push('case vide niveau ' + lv.id);
        if (s.flags.garde_resolution || s.flags.garde_chaine) viol.push('garde de sécurité atteinte niveau ' + lv.id);
      }
    }
    return { joues: joues, parties: nbParties, violations: viol.slice(0, 10), nbViolations: viol.length };
  }

  // opts : { echanges: 300, graine: 1, existe: function(chemin) -> bool (ressources), maintenant: function -> ISO (date injectable) }
  function executer(opts) {
    opts = opts || {}; var R = M.Rules, D = M.DATA, P = M.Persistence, c = [];
    c.push(ctl('moteur.pur', 'Moteur de règles chargé', function () { return { ok: !!R && typeof R.jouerEchange === 'function', mesure: R && R.VERSION_REGLES, preuve: 'KwM3.Rules.VERSION_REGLES' }; }));
    c.push(ctl('niveaux.valides', 'niveaux valides', function () { var ids = D.assets.pieces.map(function (p) { return p.id; }), n = 0, e = []; D.niveaux.forEach(function (l) { var x = R.validerNiveau(l, ids); n++; if (x.length) e.push(l.id + ':' + x.join(',')); }); return { ok: n === D.niveaux.length && n >= 100 && !e.length, mesure: { niveaux: n, erreurs: e.slice(0, 5) }, preuve: 'Rules.validerNiveau' }; }));
    c.push(ctl('simulation.courte', 'Simulation courte reproductible', function () { var r = simulation(opts.echanges || 300, opts.graine || 1); return { ok: r.nbViolations === 0 && r.joues >= Math.min(opts.echanges || 300, 300), mesure: r, preuve: 'graine ' + (opts.graine || 1) }; }));
    c.push(ctl('profils.fruits', 'Profils physiques complets', function () { var e = M.FruitPhysics.verifier(); return { ok: !e.length, mesure: { pieces: M.FruitPhysics.tous().length, erreurs: e.slice(0, 5), sansDonneesPack: M.FruitPhysics.sansDonneesPack() }, preuve: 'FruitPhysics.verifier' }; }));
    c.push(ctl('evenements', 'API événementielle cohérente', function () {
      var s = R.creerPartie(D.niveaux[3], { seed: 3 }), l = R.coupsLegaux(s.board)[0], av = R.progression(s), r = R.jouerEchange(s, l.a, l.b), sv = new M.Events.Suivi(av), vus = {};
      r.steps.forEach(function (st) { M.Events.Suivi.prototype.debut.call(sv, st).concat(sv.fin(st)).forEach(function (e) { vus[e.nom] = 1; }); });
      var inconnus = Object.keys(vus).filter(function (n) { return M.Events.NOMS.indexOf(n) < 0; });
      return { ok: !inconnus.length && vus['piece.swap'] && vus['match.resolved'], mesure: { evenementsVus: Object.keys(vus), inconnus: inconnus }, preuve: 'Events.Suivi sur un coup réel' };
    }));
    c.push(ctl('persistance', 'Sauvegarde : aller-retour', function () {
      var m = {}, b = { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
      var st = new P.Stockage(b), s = R.creerPartie(D.niveaux[4], { seed: 8 }); st.sauverPartie(s); var back = st.chargerPartie(D.niveaux[4], M.Rng);
      return { ok: !!back && JSON.stringify(back.board) === JSON.stringify(s.board), mesure: { stockageOk: st.ok }, preuve: 'Persistence.sauverPartie/chargerPartie' };
    }));
    c.push(ctl('kwfx.adaptateur', 'Moteur KwFX Next disponible', function () {
      if (!root.document) return { statut: 'non_applicable', preuve: 'hors navigateur' };
      var K = root.KwFXNext; if (!K || typeof K.creer !== 'function') return { ok: false, mesure: { disponible: false }, preuve: 'KwFXNext absent : le jeu reste jouable (repli sans effets)' };
      return { ok: true, mesure: { version: typeof K.version === 'string' ? K.version : 'inconnue', nom: typeof K.nomVersion === 'string' ? K.nomVersion : null }, preuve: 'typeof KwFXNext.creer' };
    }));
    if (typeof opts.existe === 'function') c.push(ctl('ressources', 'Ressources graphiques présentes', function () {
      var manque = []; D.assets.pieces.forEach(function (p) { [p.png512, p.png256].forEach(function (f) { if (!opts.existe(f)) manque.push(f); }); });
      return { ok: !manque.length, mesure: { verifies: D.assets.pieces.length * 2, manquants: manque.slice(0, 8) }, preuve: 'existe() injecté' };
    }));
    var ko = c.filter(function (x) { return x.statut === 'echec'; });
    return { produit: M.Version ? M.Version.produit : 'KwMatch3', version: M.Version ? M.Version.version : '?', statutVersion: M.Version ? M.Version.statut : '?',
      date: typeof opts.maintenant === 'function' ? opts.maintenant() : new Date().toISOString(), ok: ko.length === 0, controles: c, echecs: ko.map(function (x) { return x.id; }) };
  }
  M.Doctor = { executer: executer, simulation: simulation };
  if (root.document && root.location && /[?&]doctor=1/.test(root.location.search || '')) root.addEventListener('load', function () { setTimeout(function () { try { root.KwDoctorRapport = executer(); if (root.console) root.console.log('KwGameDoctor', JSON.stringify(root.KwDoctorRapport)); } catch (e) { } }, 500); });
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
