/* KwMatch3 / Sync : synchronisation audiovisuelle (M3-V1-036). Pur et déterministe.
   Transforme les étapes du moteur de règles en un PLAN horodaté (ms) d'événements + sons, à partir des MÊMES durées que les animations
   (data.js presets.states). Les sons proposés sont des fichiers réels de la sonothèque ; l'association est une PROPOSITION à valider à l'oreille.
   V1.0 : le plan est produit et testé ; le rendu actuel (fx.js / plateau.js) n'en dépend pas encore. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  // événement -> fichier de assets/audio/kwfx (sans extension). Proposition, non validée à l'oreille.
  var SON = { 'piece.selected': 'selection', 'piece.swap': 'echange', 'piece.swap.invalid': 'erreur', 'piece.fall': 'chute', 'piece.land': 'atterrissage', 'match.resolved': 'pop', 'cascade.step': 'montee',
    'power.created': 'brillant', 'combo.resolved': 'kw-fusion', 'obstacle.destroyed': 'caillou', 'objective.completed': 'objectif', 'level.completed': 'niveau' };
  var SON_POUVOIR = { fusee_h: 'whoosh', fusee_v: 'whoosh', volcan: 'volcan', eclair: 'eclair', prisme: 'kw-explosion' };
  function ps() { return (M.DATA && M.DATA.presets) || { states: {}, reducedMotion: { durationMax: 90 } }; }
  function dur(nom, o) { var s = ps().states[nom] || {}, ms = s.ms != null ? s.ms : (s.msMin != null ? Math.round((s.msMin + s.msMax) / 2) : 0); return o && o.reduit ? Math.min(ms, ps().reducedMotion.durationMax) : ms; }
  // Le plan suit l'ordre des étapes : chaque étape commence quand la précédente se termine. Sons posés à l'instant de l'impact.
  function planifier(steps, opts) {
    opts = opts || {}; var suivi = new M.Events.Suivi(opts.progAvant || []), t = 0, plan = [];
    steps.forEach(function (st) {
      var debut = suivi.debut(st), fin = suivi.fin(st), d = 0;
      if (st.type === 'echange') d = dur('swap', opts); else if (st.type === 'vague') d = dur('match', opts); else if (st.type === 'gravite') d = (st.moves.length || st.spawns.length) ? dur('fall', opts) : 0;
      else if (st.type === 'melange') d = dur('swap', opts) * 2; else if (st.type === 'maillet') d = opts.reduit ? 50 : 180;
      debut.forEach(function (e) { plan.push({ t: t, evenement: e.nom, son: sonDe(e) }); });
      t += d;
      fin.forEach(function (e) { plan.push({ t: t, evenement: e.nom, son: sonDe(e) }); });
    });
    suivi.finSerie().forEach(function (e) { plan.push({ t: t, evenement: e.nom, son: null }); });
    return { dureeTotaleMs: t, evenements: plan };
  }
  function sonDe(e) {
    if (e.nom === 'power.activated') return SON_POUVOIR[e.data.power] || 'kw-explosion';
    if (e.nom === 'piece.fall' || e.nom === 'piece.land') return null; // un son par pièce serait inaudible : le son de chute/atterrissage se pose une fois par étape (voir sonsEtape)
    return SON[e.nom] || null;
  }
  // Un seul son de chute et un seul d'atterrissage par étape de gravité (pas un par pièce).
  function sonsEtape(plan) {
    var vus = {}, out = []; plan.evenements.forEach(function (e) { var s = e.son || ((e.evenement === 'piece.fall' || e.evenement === 'piece.land') ? SON[e.evenement] : null); if (!s) return; var cle = e.evenement.indexOf('piece.') === 0 ? e.evenement + '@' + e.t : e.evenement + '@' + e.t + s; if (vus[cle]) return; vus[cle] = 1; out.push({ t: e.t, son: s, evenement: e.evenement }); });
    return out;
  }
  M.Sync = { SON: SON, SON_POUVOIR: SON_POUVOIR, planifier: planifier, sonsEtape: sonsEtape, duree: dur };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
