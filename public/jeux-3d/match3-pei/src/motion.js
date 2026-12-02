/* Mouvement des pièces : état visuel indépendant de la case logique, animations par « canaux ».
   - Un canal = un seul mouvement actif à la fois. Lancer une animation sur un canal annule la précédente
     (sa promesse se résout avec { annule: true }) : une même pièce ne reçoit jamais deux animations contradictoires.
   - Canaux : pos (position en cases), def (déformation élastique : écrasement, étirement, rotation, décalage du doigt),
     fade (opacité et échelle).
   - Les unités de position sont des CASES, pas des pixels : un redimensionnement en cours d'animation ne casse rien.
   - Le temps vient d'une horloge injectable (testable sans navigateur) ; la boucle ne tourne que s'il y a du mouvement. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  var EASE = {
    lineaire: function (t) { return t; },
    sortieQuad: function (t) { return 1 - (1 - t) * (1 - t); },
    entreeQuad: function (t) { return t * t; },
    entreeSortie: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    sortieCubique: function (t) { return 1 - Math.pow(1 - t, 3); },
    sortieRetour: function (t) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    chute: function (t) { return t * t * (0.6 + 0.4 * t); } // accélération naturelle
  };

  // Élasticité par fruit : valeurs du fichier data/animation-presets.json, complétées par celles de src/piece-motion.js du pack.
  var PROFILS = { letchi: 1, mangue: 1.1, citron: 0.88, vanille: 0.72, feuille: 1.2, cristal: 0.32,
    ananas: 0.75, passion: 1, papaye: 1.05, jamblon: 0.85, volcan: 0.25, eclair: 0.55, prisme: 0.4 };
  if (M.DATA && M.DATA.presets && M.DATA.presets.profiles) Object.keys(M.DATA.presets.profiles).forEach(function(k){ PROFILS[k] = M.DATA.presets.profiles[k].elasticity; });
  function elasticite(type, special) {
    if (special === 'volcan') return PROFILS.volcan;
    if (special === 'eclair') return PROFILS.eclair;
    if (special === 'prisme') return PROFILS.prisme;
    return PROFILS[type] != null ? PROFILS[type] : 1;
  }

  // Durées du cahier des charges (data/animation-presets.json)
  var DUREES = { press: 85, release: 285, swap: 180, invalid: 190, match: 210, anticipation: 60, land: 200, fallMin: 130, fallMax: 380 };
  function dureeChute(cases) { return borne(Math.round(130 + 62 * (cases - 1)), DUREES.fallMin, DUREES.fallMax); }

  function Moteur(opts) {
    opts = opts || {};
    this.now = opts.now || function () { return (typeof performance !== 'undefined' ? performance.now() : Date.now()); };
    this.raf = opts.raf || (typeof requestAnimationFrame !== 'undefined' ? function (f) { return requestAnimationFrame(f); } : null);
    this.caf = opts.caf || (typeof cancelAnimationFrame !== 'undefined' ? function (h) { cancelAnimationFrame(h); } : null);
    this.reduit = false;
    this.actifs = [];       // animations en cours
    this.sales = [];        // visuels à réécrire dans le DOM
    this.surAppliquer = null;
    this._h = 0; this._tournant = false;
    var self = this; this._boucle = function () { self._h = 0; self.tick(self.now()); };
  }
  Moteur.prototype.visuel = function (init) {
    init = init || {};
    return { x: init.x || 0, y: init.y || 0, ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, alpha: init.alpha == null ? 1 : init.alpha, echelle: init.echelle == null ? 1 : init.echelle,
      tw: { pos: null, def: null, fade: null }, sale: true, data: init.data || null };
  };
  Moteur.prototype.regler = function (o) { if (o.reduit != null) this.reduit = !!o.reduit; };

  Moteur.prototype._marquer = function (v) { if (!v.sale) v.sale = true; if (this.sales.indexOf(v) < 0) this.sales.push(v); };
  Moteur.prototype._reveiller = function () {
    if (this._h || !this.raf) return;
    this._h = this.raf(this._boucle);
  };
  // Lance une animation de valeurs sur un canal. Remplace l'animation précédente du canal.
  Moteur.prototype._lancer = function (v, canal, vers, ms, ease, delai, frames) {
    var self = this;
    this.annuler(v, canal);
    return new Promise(function (resolve) {
      var de = {}, k;
      if (frames) { for (k in frames[0].v) de[k] = v[k]; } else { for (k in vers) de[k] = v[k]; }
      var anim = { v: v, canal: canal, de: de, vers: vers, frames: frames || null, ms: Math.max(1, ms), t0: self.now() + (delai || 0), ease: ease || EASE.sortieQuad, resolve: resolve, fini: false };
      v.tw[canal] = anim; self.actifs.push(anim); self._reveiller();
    });
  };
  Moteur.prototype.annuler = function (v, canal) {
    var canaux = canal ? [canal] : ['pos', 'def', 'fade'];
    for (var i = 0; i < canaux.length; i++) {
      var a = v.tw[canaux[i]];
      if (a) { a.fini = true; v.tw[canaux[i]] = null; var j = this.actifs.indexOf(a); if (j >= 0) this.actifs.splice(j, 1); a.resolve({ annule: true }); }
    }
  };
  // Mouvement en cases : vers = { x, y }
  Moteur.prototype.deplacer = function (v, vers, ms, ease, delai) {
    return this._lancer(v, 'pos', { x: vers.x, y: vers.y }, this.reduit ? Math.min(ms, 90) : ms, ease, delai);
  };
  // Déformation vers une pose : { sx, sy, rot, ox, oy }
  Moteur.prototype.deformer = function (v, pose, ms, ease) {
    var p = this._poseReduite(pose);
    return this._lancer(v, 'def', p, this.reduit ? Math.min(ms, 90) : ms, ease);
  };
  // Déformation par images clés : frames = [{ t:0..1, sx, sy, rot, ox, oy }]
  Moteur.prototype.imagesCles = function (v, frames, ms) {
    var self = this, fr = frames.map(function (f) { return { t: f.t, v: self._poseReduite({ sx: f.sx, sy: f.sy, rot: f.rot || 0, ox: f.ox || 0, oy: f.oy || 0 }) }; });
    return this._lancer(v, 'def', fr[fr.length - 1].v, this.reduit ? Math.min(ms, 90) : ms, EASE.lineaire, 0, fr);
  };
  Moteur.prototype.fondu = function (v, vers, ms, ease, delai) {
    return this._lancer(v, 'fade', vers, this.reduit ? Math.min(ms, 90) : ms, ease, delai);
  };
  // Réduction des mouvements : écart d'échelle plafonné à ±2,5 %, aucune rotation ni décalage.
  Moteur.prototype._poseReduite = function (p) {
    var o = {}, k;
    for (k in p) o[k] = p[k];
    if (this.reduit) {
      if ('sx' in o) o.sx = borne(o.sx, 0.975, 1.025);
      if ('sy' in o) o.sy = borne(o.sy, 0.975, 1.025);
      if ('rot' in o) o.rot = 0;
      if ('ox' in o) o.ox = 0;
      if ('oy' in o) o.oy = 0;
    }
    return o;
  };
  Moteur.prototype.poser = function (v, p) { var k; for (k in p) v[k] = p[k]; this._marquer(v); };
  Moteur.prototype.nombreActifs = function () { return this.actifs.length; };

  Moteur.prototype.tick = function (t) {
    var i, a, k;
    for (i = this.actifs.length - 1; i >= 0; i--) {
      a = this.actifs[i];
      if (a.fini) { this.actifs.splice(i, 1); continue; }
      if (t < a.t0) continue;
      var p = borne((t - a.t0) / a.ms, 0, 1), v = a.v;
      if (a.frames) {
        var fr = a.frames, j = 1; while (j < fr.length - 1 && p > fr[j].t) j++;
        var f0 = fr[j - 1].v, f1 = fr[j].v, span = fr[j].t - fr[j - 1].t, u = span > 0 ? borne((p - fr[j - 1].t) / span, 0, 1) : 1, e = EASE.entreeSortie(u);
        for (k in f1) v[k] = f0[k] + (f1[k] - f0[k]) * e;
      } else {
        var ee = a.ease(p);
        for (k in a.vers) v[k] = a.de[k] + (a.vers[k] - a.de[k]) * ee;
      }
      this._marquer(v);
      if (p >= 1) {
        if (a.frames) { var last = a.frames[a.frames.length - 1].v; for (k in last) v[k] = last[k]; }
        else for (k in a.vers) v[k] = a.vers[k];
        a.fini = true; v.tw[a.canal] = null; this.actifs.splice(i, 1); a.resolve({ annule: false });
      }
    }
    if (this.sales.length) {
      var s = this.sales; this.sales = [];
      for (i = 0; i < s.length; i++) { s[i].sale = false; if (this.surAppliquer) this.surAppliquer(s[i]); }
    }
    if (this.actifs.length) this._reveiller();
  };
  // Termine immédiatement toutes les animations (retour d'arrière-plan, changement d'orientation).
  Moteur.prototype.toutTerminer = function () {
    this.tick(this.now() + 1e9);
    this._h && this.caf && (this.caf(this._h), this._h = 0);
  };
  Moteur.prototype.toutAnnuler = function () {
    var copie = this.actifs.slice();
    for (var i = 0; i < copie.length; i++) { var a = copie[i]; if (a.v.tw[a.canal] === a) this.annuler(a.v, a.canal); }
    this.actifs.length = 0;
  };
  Moteur.prototype.detruire = function () { this.toutAnnuler(); if (this._h && this.caf) this.caf(this._h); this._h = 0; this.surAppliquer = null; this.sales.length = 0; };

  /* ---------- gestes : poses élastiques du cahier des charges ---------- */
  // Appui : écrasement 1.13 x 0.86 en 85 ms.
  function poseAppui(e) { return { sx: 1 + 0.13 * e, sy: 1 - 0.14 * e, rot: 0, ox: 0, oy: 0 }; }
  // Glissement : translation élastique limitée à 0,27 case, étirement dans le sens du geste, rotation <= 8 degrés.
  function poseGlisse(dx, dy, cell, e) {
    var x = borne(dx / cell, -0.27, 0.27), y = borne(dy / cell, -0.27, 0.27), m = Math.min(1, Math.hypot(x, y) / 0.27), h = Math.abs(x) >= Math.abs(y);
    return { ox: x, oy: y, rot: borne(x * 24, -8, 8), sx: 1 + (h ? 0.16 : -0.11) * m * e, sy: 1 + (h ? -0.11 : 0.16) * m * e };
  }
  // Relâchement : rebond amorti de 285 ms. Images clés du fichier de réglages, ramenées à l'élasticité du fruit.
  function imagesRelache(depart, e) {
    var s = function (k) { return 1 + (k - 1) * e; };
    return [
      { t: 0, sx: depart.sx, sy: depart.sy, rot: depart.rot, ox: depart.ox, oy: depart.oy },
      { t: 0.38, sx: s(0.94), sy: s(1.09), rot: 0, ox: 0, oy: 0 },
      { t: 0.72, sx: s(1.035), sy: s(0.975), rot: 0, ox: 0, oy: 0 },
      { t: 1, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }
    ];
  }

  M.Motion = { Moteur: Moteur, EASE: EASE, PROFILS: PROFILS, DUREES: DUREES, elasticite: elasticite, dureeChute: dureeChute,
    poseAppui: poseAppui, poseGlisse: poseGlisse, imagesRelache: imagesRelache, borne: borne };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
