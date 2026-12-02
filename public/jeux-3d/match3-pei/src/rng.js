/* Générateur pseudo-aléatoire déterministe (mulberry32).
   Même graine = même suite, ce qui rend les parties et les tests reproductibles.
   L'état est un simple entier : il se sauvegarde et se restaure sans perte. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};

  function Rng(seed) { this.s = (seed >>> 0) || 1; }
  // Renvoie un nombre dans [0, 1).
  Rng.prototype.next = function () {
    this.s = (this.s + 0x6D2B79F5) | 0;
    var t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Entier dans [0, n).
  Rng.prototype.int = function (n) { return Math.floor(this.next() * n); };
  Rng.prototype.pick = function (arr) { return arr[this.int(arr.length)]; };
  // Mélange de Fisher-Yates sur place.
  Rng.prototype.shuffle = function (arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = this.int(i + 1), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };
  Rng.prototype.getState = function () { return this.s | 0; };
  Rng.prototype.setState = function (s) { this.s = s | 0; return this; };
  Rng.prototype.clone = function () { var r = new Rng(1); r.s = this.s; return r; };

  M.Rng = Rng;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
