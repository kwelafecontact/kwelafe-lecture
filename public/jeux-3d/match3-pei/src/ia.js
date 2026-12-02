/* IA KwFX du jeu : « Régie » qui décide, pendant la partie, quels effets activer.
   Deux étages :
   1. Le vrai « Directeur d'effets » KwFX 5.4 (vendor/kwelafe-fx.js, copié tel quel, jamais modifié) tient le modèle du joueur :
      série de bons coups, erreurs, vitesse, rebond positif après des erreurs. Il rend une décision (intensité, pépite, série, raison).
   2. La Régie ci-dessous traduit cette décision en effets de KwFX Next 6.0 (vendor/kwelafe-fx-next.js) : forme de la combinaison,
      matière, chapitre, puissance du joueur, profil de qualité.
   Choix de conception :
   - Les textes que le Directeur 5.4 propose (créole non vérifié) ne sont jamais affichés : texte() et banniere() sont neutralisés sur
     l'instance seulement, le fichier du moteur reste intact. Les messages du jeu sont en français.
   - Le Directeur ne produit ni son ni secousse (le moteur Next s'en charge) : un seul son, une seule secousse.
   - Si le Directeur est absent, un modèle de repli local (même logique simplifiée) prend le relais : le jeu reste jouable et les effets restent décidés.
   - Chaque décision est notée dans le journal (raison en français) : visible avec ?debug=1 (KwM3.ia.journal). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};

  function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function maintenant() { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); }

  // Destruction choisie selon la matière (les noms existent dans KwFX Next : famille « destruction »).
  var DESTRUCTION_MATIERE = { fruit: ['organique', 'liquide'], vegetal: ['dissolution', 'poussiere'], cristal: ['fragmentation', 'prismatique'], bois: ['fragmentation'], pierre: ['fragmentation', 'poussiere'], metal: ['fragmentation'], verre: ['fragmentation', 'prismatique'] };

  function IA(opts) {
    opts = opts || {};
    this.fx = opts.fx || null; this.hote = opts.hote || null; this.debug = !!opts.debug;
    this.dir = null; this.source = 'repli';
    this.journal = []; this.stats = { decisions: 0, signatures: 0 };
    this.m = { serie: 0, erreursSuite: 0, aide: false, derniereBonne: 0, pepites: 0 };
    this.derniereSignature = 0; this.presqueDit = false; this.reduit = false;
    this._creerDirecteur(opts);
  }

  IA.prototype._creerDirecteur = function (opts) {
    var K = root.KwFX;
    if (!K || typeof K.init !== 'function' || !this.hote) return;
    try {
      this.dir = K.init({
        conteneur: this.hote, theme: 'fruits', public: 'enfant', mode: 'trankil', support: 'web',
        complement: true,            // le jeu a déjà ses particules (KwFX Next) : le Directeur n'ajoute que la mise en scène
        messages: false,             // pas de bannières
        sons: false, secousses: false, vibrations: false, ambiance: false, manga: 0, // un seul son, une seule secousse : ceux de KwFX Next
        rendu: 'canvas', bloom: false, ombres: false, particulesMax: 160, pauseAuto: false
      });
      // Textes créoles non vérifiés : jamais affichés (neutralisation sur l'instance, le moteur n'est pas modifié).
      this.dir.texte = function () { return null; };
      this.dir.banniere = function () { return null; };
      this.source = 'KwFX 5.4 Directeur';
    } catch (e) { this.dir = null; this.source = 'repli'; if (root.console && this.debug) root.console.warn('IA KwFX : Directeur indisponible', e); }
  };

  IA.prototype.regler = function (o) { if (o.reduit != null) this.reduit = !!o.reduit; };

  // ----- décisions -----
  IA.prototype._noter = function (type, dec, extra) {
    this.stats.decisions++;
    if (this.journal.length < 300) this.journal.push({ t: Math.round(maintenant()), type: type, k: +dec.k.toFixed(2), serie: dec.serie, raison: dec.raison, effets: extra || [], source: this.source });
  };

  // Demande une décision au Directeur (ou au repli). type : debut, bonne, combo, erreur, presque, pepite, victoire, defaite
  IA.prototype.decider = function (type, d) {
    d = d || {};
    var dec = { k: 0.3, serie: 0, pepite: false, aide: false, raison: '', multiplicateur: 1 }, r = null;
    if (this.dir) {
      try { r = this.dir.evenement(type, d); } catch (e) { r = null; }
      if (r) {
        dec.k = r.intensite || 0.3; dec.serie = r.serie || 0; dec.pepite = !!r.pepite; dec.raison = r.raison || ''; dec.multiplicateur = r.multiplicateur || 1;
        var e = this.dir.e || {}; this.m.erreursSuite = e.erreursSuite || 0; this.m.serie = e.serie || 0;
        dec.aide = !!e.aide || this.m.erreursSuite >= 2;
      }
    }
    if (!r) { // repli local : même esprit, plus simple
      var m = this.m, t = maintenant();
      if (type === 'debut') { m.serie = 0; m.erreursSuite = 0; m.aide = false; dec.raison = 'Début de partie.'; dec.k = 0; }
      else if (type === 'bonne' || type === 'combo') {
        if (type === 'bonne') { m.serie++; m.erreursSuite = 0; }
        var rapide = d.rapide || (m.derniereBonne && t - m.derniereBonne < 1300); m.derniereBonne = t;
        dec.k = borne(0.32 + m.serie * 0.06 + (rapide ? 0.12 : 0) + (type === 'combo' ? (d.n || 2) * 0.1 : 0), 0.2, 1);
        if (m.aide) { dec.k = Math.max(dec.k, 0.75); m.aide = false; dec.raison = 'Rebond positif après des erreurs : grosse célébration. '; }
        dec.raison += 'Série ' + m.serie + (type === 'combo' ? ', enchaînement x' + (d.n || 2) : '') + '.'; dec.serie = m.serie;
      } else if (type === 'erreur') { m.serie = 0; m.erreursSuite++; if (m.erreursSuite >= 2) m.aide = true; dec.k = 0.3; dec.raison = 'Coup refusé : retour doux, aide proche.'; dec.serie = 0; }
      else if (type === 'victoire') { dec.k = 0.8; dec.raison = 'Victoire.'; }
      else if (type === 'defaite') { dec.k = 0.3; dec.raison = 'Fin de partie : ton doux.'; }
      else if (type === 'presque') { dec.k = 0.4; dec.raison = 'Presque réussi.'; }
      else if (type === 'pepite') { dec.k = 1; dec.pepite = true; dec.raison = 'Bonus rare.'; }
      dec.aide = m.erreursSuite >= 2;
    }
    if (dec.aide) this.m.aideOn = true;
    if (type === 'bonne' || type === 'debut') this.m.aideOn = false;
    if (type === 'debut') { this.presqueDit = false; this.derniereSignature = 0; }
    this._noter(type, dec);
    return dec;
  };

  // Délai avant l'indice automatique : plus court quand le joueur enchaîne les erreurs.
  IA.prototype.delaiIndice = function () { return this.m.aideOn ? (this.m.erreursSuite >= 3 ? 2500 : 4000) : 7000; };
  IA.prototype.aideActive = function () { return !!this.m.aideOn; };

  // ----- plan d'une vague -----
  // v : étapes du moteur de règles. Renvoie { k, serie, destruction(c), extras[], zoom, hitstop, aberration }.
  IA.prototype.planVague = function (v, ctx, fx) {
    var n = v.index, premier = n === 1, centre = ctx.centrePlateau(), gx = null;
    if (v.groupes.length) gx = ctx.centre(v.groupes[0].cells); else if (v.activations.length) gx = ctx.px(v.activations[0].idx);
    gx = gx || centre;
    var dec = this.decider(premier ? 'bonne' : 'combo', { x: gx[0], y: gx[1], n: n, rapide: false });
    var k = dec.k, extras = [], plan = { k: k, serie: dec.serie, dec: dec, extras: extras, zoom: 0, hitstop: 0, aberration: 0 };
    var formes = v.groupes.map(function (g) { return fx.formeDe(g, ctx.cols); });
    var grosse = formes.some(function (f) { return f === '5' || f === 'T' || f === 'L' || f === 'carre'; });
    var fusion = v.activations.some(function (a) { return a.power.indexOf('fusion:') === 0; });
    var sig = fx.chapitre && fx.chapitre.signature, now = maintenant();

    // Plusieurs combinaisons en même temps
    if (v.groupes.length >= 3) extras.push({ nom: 'triple', pos: centre, echelle: 0.8 + 0.3 * k });
    else if (v.groupes.length === 2) extras.push({ nom: 'double', pos: centre, echelle: 0.8 + 0.3 * k });
    // Enchaînement
    if (n >= 3) extras.push({ nom: 'chaine', pos: centre, echelle: 0.8 });
    // Série forte ou grande combinaison : signature du chapitre (au plus une fois toutes les 3,5 s)
    if (sig && (k >= 0.6 || grosse || fusion || dec.pepite) && now - this.derniereSignature > 3500) { this.derniereSignature = now; this.stats.signatures++; extras.push({ signature: sig, pos: [gx[0], gx[1]], echelle: 0.6 + 0.4 * k }); }
    // Bonus rare décidé par le Directeur, ou prisme à forte intensité
    if (dec.pepite || (formes.indexOf('5') >= 0 && k >= 0.6)) extras.push({ nom: 'recompense:objetRare', pos: [gx[0], gx[1]], echelle: 0.8 });
    // Très forte intensité : super combo
    if (k >= 0.85 || n >= 4) extras.push({ nom: 'superCombo', pos: centre, echelle: 0.9 });
    // Mise en scène de la caméra
    if (grosse || fusion || v.activations.length) plan.zoom = 0.04 + 0.05 * k;
    if (k >= 0.7 && (grosse || fusion)) plan.hitstop = 55;
    if (fusion) plan.aberration = 1.4;
    // Destruction : selon la matière, l'intensité et les pouvoirs
    var self = this;
    plan.destruction = function (c, defaut) {
      if (v.activations.length) return v.activations.some(function (a) { return a.power === 'eclair'; }) ? 'energetique' : 'multicouche';
      if (v.groupes.some(function (g) { return g.kind === 'prisme'; })) return 'prismatique';
      var liste = DESTRUCTION_MATIERE[fx.matiere(c.t)] || [defaut], i = (k >= 0.55 ? 1 : 0) % liste.length;
      return liste[i] || defaut;
    };
    // Fusée plus fine quand l'intensité est élevée (la tête chercheuse vise une cible : paramètres vérifiés par le test d'effets)
    plan.fusee = k >= 0.75 ? 'pouvoir:projectileIntelligent' : null;
    this._noter('plan', dec, extras.map(function (e) { return e.nom || e.signature; }).concat(plan.zoom ? ['zoomImpact'] : [], plan.hitstop ? ['hitStop'] : []));
    return plan;
  };

  // Moment « presque » : peu de coups restants et objectif non atteint.
  IA.prototype.presque = function () {
    if (this.presqueDit) return null; this.presqueDit = true; return this.decider('presque', {});
  };
  IA.prototype.erreur = function () { return this.decider('erreur', {}); };
  IA.prototype.debut = function () { return this.decider('debut', {}); };
  IA.prototype.fin = function (resultat, d) { return this.decider(resultat === 'win' ? 'victoire' : 'defaite', d || {}); };

  IA.prototype.detruire = function () {
    if (this.dir) { try { this.dir.detruire(); } catch (e) {} this.dir = null; }
  };
  IA.prototype.suspendre = function () { if (this.dir && this.dir.pause) try { this.dir.pause(); } catch (e) {} };
  IA.prototype.reprendre = function () { if (this.dir && this.dir.reprendre) try { this.dir.reprendre(); } catch (e) {} else if (this.dir && this.dir.reprise) try { this.dir.reprise(); } catch (e) {} };

  M.IA = IA;
})(typeof window !== 'undefined' ? window : globalThis);
