/* KwMatch3 / Pool : réutilisation d'objets (particules, éléments) avec comptage anti-fuite (M3-V1-039). Générique, réutilisable par les autres jeux. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  function Pool(creer, reinit, max) {
    this.creer = creer; this.reinit = reinit || function () { }; this.max = max || 512; this.libres = []; this.usage = new Set();
    this.s = { crees: 0, acquis: 0, rendus: 0, pic: 0, doublesRetours: 0, etrangers: 0, rejetes: 0 };
  }
  Pool.prototype.acquerir = function () {
    var o = this.libres.pop(); if (!o) { o = this.creer(); this.s.crees++; }
    this.usage.add(o); this.s.acquis++; if (this.usage.size > this.s.pic) this.s.pic = this.usage.size; return o;
  };
  Pool.prototype.rendre = function (o) {
    if (!this.usage.has(o)) { if (this.libres.indexOf(o) >= 0) this.s.doublesRetours++; else this.s.etrangers++; return false; }
    this.usage.delete(o); this.s.rendus++;
    try { this.reinit(o); } catch (e) { /* un objet qui ne se réinitialise pas est abandonné */ return false; }
    if (this.libres.length >= this.max) { this.s.rejetes++; return true; } this.libres.push(o); return true;
  };
  Pool.prototype.stats = function () { return Object.assign({ enUsage: this.usage.size, libres: this.libres.length }, this.s); };
  // Fuite = objets jamais rendus après un scénario censé tout libérer.
  Pool.prototype.fuites = function () { return this.usage.size; };
  M.Pool = Pool;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
