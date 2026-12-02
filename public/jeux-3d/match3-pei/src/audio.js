/* Sons du pack (WAV synthétiques originaux) : uniquement les sons de geste, déclenchés après une interaction.
   Les effets de combinaison, de pouvoir et de victoire ont leurs propres sons dans KwFX Next : on ne les double pas.
   Aucune voix. Désactivable. Aucun son avant le premier toucher. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  function Sons(base) {
    this.base = base || 'assets/audio/'; this.actif = true; this.debloque = false; this.pool = {}; this.volume = 0.5;
    this.noms = ['press', 'swap'];
  }
  // À appeler dans un gestionnaire d'événement tactile ou clavier (politique des navigateurs).
  Sons.prototype.debloquer = function () {
    if (this.debloque || typeof Audio === 'undefined') return;
    this.debloque = true;
    var self = this;
    this.noms.forEach(function (n) {
      var liste = [];
      for (var i = 0; i < 3; i++) { var a = new Audio(self.base + n + '.wav'); a.preload = 'auto'; a.volume = self.volume; liste.push(a); }
      self.pool[n] = { liste: liste, i: 0 };
    });
  };
  Sons.prototype.jouer = function (nom, vol) {
    if (!this.actif || !this.debloque) return;
    var p = this.pool[nom]; if (!p) return;
    var a = p.liste[p.i = (p.i + 1) % p.liste.length];
    try { a.volume = Math.min(1, (vol == null ? 1 : vol) * this.volume); a.currentTime = 0; var r = a.play(); if (r && r.catch) r.catch(function () {}); } catch (e) {}
  };
  Sons.prototype.regler = function (o) { if (o.actif != null) this.actif = !!o.actif; };
  Sons.prototype.detruire = function () { this.pool = {}; };
  M.Sons = Sons;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
