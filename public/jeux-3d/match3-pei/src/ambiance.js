/* Match-3 Péi : ambiance vivante et apaisante, branchée sur KwFX Perf (/jeux-3d/commun/kwelafe-fx-perf.js).
 * Des pétales et des lucioles dérivent derrière le plateau, portés par un vent sans à-coups (curl noise de KwFX Perf).
 * KwFX Perf règle aussi la résolution du canevas selon les images par seconde : l'ambiance baisse seule avant que le jeu ne ralentisse.
 * Aucun toucher n'est capté (pointer-events: none). Repli : sans KwFX Perf, sans canvas ou avec « Mouvement réduit », le jeu fonctionne comme avant. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var DOC = root.document;
  var TEINTES = { // par décor : couleurs des pétales (hibiscus, frangipanier, braises du volcan, feuilles de canne…)
    lagon: ['#ffd9e6', '#fff4c9', '#ffffff'], hauts: ['#ffe3ee', '#fff1c0', '#d9f2c8'], cascade: ['#d8f4ff', '#ffffff', '#ffe9f1'],
    cirque: ['#ffe1c8', '#fff2c9', '#f4d3e0'], volcan: ['#ffb36b', '#ff7a45', '#ffe08a'], canne: ['#e4f3b9', '#fff2b3', '#ffffff'], defaut: ['#ffd9e6', '#fff4c9', '#ffffff']
  };

  function Ambiance(opts) {
    opts = opts || {};
    this.scene = opts.scene; this.apres = opts.apres || null; this.reduit = opts.reduit || function () { return false; };
    this.P = root.KwFX_PERF || null; this.actif = false; this.canvas = null; this.ctx = null; this.n = opts.n || 34;
    this.teintes = TEINTES.defaut; this.t = 0; this.raf = 0; this.dernier = 0; this.perf = null; this.parts = []; this.visible = false;
    if (!DOC || !this.scene || !this.P) return;
    var cv = this.canvas = DOC.createElement('canvas'); cv.className = 'ambiance'; cv.setAttribute('aria-hidden', 'true');
    if (this.apres && this.apres.parentNode === this.scene) this.scene.insertBefore(cv, this.apres.nextSibling); else this.scene.insertBefore(cv, this.scene.firstChild);
    this.ctx = cv.getContext('2d'); if (!this.ctx) { this.canvas = null; return; }
    var self = this;
    try { this.perf = this.P.installer({ canvas: cv, nom: 'match3-pei', min: 0.5, max: 1, surRedim: function () { self.visible = true; } }); } catch (e) { this.perf = null; }
    this.pool = this.P.pool(function () { return { x: 0, y: 0, r: 4, a: 1, c: '#fff', ph: 0, v: 1, type: 0 }; }, null, 64);
    this.actif = true;
    this._boucle = function (t) { self._image(t); };
  }
  Ambiance.prototype.decor = function (nomDecor) { this.teintes = TEINTES[nomDecor] || TEINTES.defaut; this.parts.forEach(function (p) { p._c = null; }); };
  Ambiance.prototype.demarrer = function () {
    if (!this.actif || this.raf) return; this.dernier = 0; var self = this; this.raf = root.requestAnimationFrame(function (t) { self._image(t); });
  };
  Ambiance.prototype.arreter = function () { if (this.raf) { root.cancelAnimationFrame(this.raf); this.raf = 0; } if (this.ctx && this.canvas) this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); };
  Ambiance.prototype._nouvelle = function (p, init) {
    var P = this.P, hasard = Math.random, c = this.teintes;
    p.type = hasard() < 0.72 ? 0 : 1; // 0 : pétale, 1 : luciole
    p.x = hasard(); p.y = init ? hasard() : -0.05 - hasard() * 0.1; p.r = p.type ? 1.6 + hasard() * 1.6 : 4 + hasard() * 4; p.ph = hasard() * 6.28; p.v = 0.35 + hasard() * 0.5;
    p.c = p.type ? '#fff2a8' : c[Math.floor(hasard() * c.length)]; p.a = p.type ? 0.8 : 0.55 + hasard() * 0.3; return p;
  };
  Ambiance.prototype._image = function (t) {
    this.raf = 0; if (!this.actif) return;
    var dtMs = this.dernier ? t - this.dernier : 16.7; this.dernier = t;
    if (this.perf && this.perf.actif) this.perf.image(t);
    var cv = this.canvas, g = this.ctx, W = cv.width, H = cv.height;
    if (DOC.hidden || this.reduit() || !W || !H) { if (!DOC.hidden) { g.clearRect(0, 0, W, H); } var s0 = this; this.raf = root.requestAnimationFrame(function (tt) { s0._image(tt); }); return; }
    var dt = Math.min(dtMs, 50) / 1000; this.t += dt;
    while (this.parts.length < this.n) this.parts.push(this._nouvelle(this.pool.prendre(), true));
    g.clearRect(0, 0, W, H);
    if (root.KwFX_PLAISIR && root.KwFX_PLAISIR.ombresNuages) root.KwFX_PLAISIR.ombresNuages(g, this.t, W, H, 3); // ombres douces de nuages (KwFX Plaisir)
    var P = this.P, u = Math.min(W, H) / 400;
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], v = P.curl2(p.x * 2.2, p.y * 2.2, this.t * 0.07, 11);
      p.x += (v.x * 0.045 + 0.004) * dt * p.v * 6; p.y += (0.022 + (p.type ? 0.004 * Math.sin(this.t + p.ph) : 0.018) + v.y * 0.03) * dt * p.v * 2.4;
      if (p.type) p.y -= 0.03 * dt; // les lucioles flottent plutôt qu'elles ne tombent
      if (p.y > 1.06 || p.y < -0.12 || p.x < -0.08 || p.x > 1.08) { this._nouvelle(p, false); if (p.type) p.y = 0.6 + Math.random() * 0.45; continue; }
      var x = p.x * W, y = p.y * H, r = p.r * u, a = p.a * (p.type ? 0.55 + 0.45 * Math.sin(this.t * 2.2 + p.ph) : 1);
      g.globalAlpha = Math.max(0, Math.min(1, a));
      if (p.type) { g.fillStyle = p.c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.globalAlpha = a * 0.25; g.beginPath(); g.arc(x, y, r * 3.2, 0, 6.2832); g.fill(); }
      else { g.save(); g.translate(x, y); g.rotate(this.t * 0.6 * p.v + p.ph); g.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(this.t * 1.4 + p.ph))); g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, r * 1.5, r, 0, 0, 6.2832); g.fill(); g.restore(); }
    }
    g.globalAlpha = 1;
    var self = this; this.raf = root.requestAnimationFrame(function (tt) { self._image(tt); });
  };
  Ambiance.prototype.etat = function () { return { actif: this.actif, n: this.parts.length, perf: this.perf && this.perf.actif ? this.perf.etat && this.perf.etat() : null, pool: this.pool ? this.pool.stats() : null }; };
  Ambiance.prototype.detruire = function () { this.arreter(); this.actif = false; try { if (this.perf && this.perf.liberer) this.perf.liberer(); } catch (e) {} if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas); this.canvas = null; };
  M.Ambiance = Ambiance;
})(typeof window !== 'undefined' ? window : globalThis);
