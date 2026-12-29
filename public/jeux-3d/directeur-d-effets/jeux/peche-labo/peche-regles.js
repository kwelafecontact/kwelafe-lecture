/* Les règles de la pêche à la ligne depuis une barque : lancer, attente, touche, ferrage, combat, épuisette, remise à l'eau.
   Calcul pur, en mètres, testé sous Node (tests/peche-pei.test.cjs). Repris du prototype « Pêche péi » apporté par KWélafé le 29 déc. 2026 (coupe en 2D), passé en trois dimensions.
   Tensions, durées et vitesses sont des repères de jeu, pas des mesures. y est la profondeur, positive vers le bas. */
(function (g) {
  'use strict';
  var LOIN = [2.4, 7.2], CASSE = 1, MOU = .13, borne = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  function Peche(o) {
    o = o || {};
    this.fond = o.fond || 5.8;                      // profondeur de l'eau
    this.poissons = o.poissons || function () { return []; };   // [{ x, z, y, force, ref }]
    this.frein = .48; this.profondeur = 3; this.courant = .4; this.mouline = false; this.temps = 0;
    this.h = { x: 0, y: 0, z: 0 }; this.pres = { x: 1.25, z: -.9 };   // l'hameçon, et l'endroit où l'on amène le poisson
    this.relaches = []; this.etat('pret', 'Glisse sur l’eau pour viser, puis relâche.');
  }
  var P = Peche.prototype;
  P.etat = function (e, dit) { this.phase = e; this.dit = dit; this.age = 0; };
  P.lancer = function (x, z, de) {
    if (this.phase !== 'pret') return false;
    var d = Math.hypot(x, z) || 1, k = borne(d, LOIN[0], LOIN[1]) / d; this.vise = { x: x * k, z: z * k }; this.de = de || { x: 0, y: -1.6, z: 0 };
    this.h = { x: this.de.x, y: this.de.y, z: this.de.z }; this.cible = null; this.tension = 0; this.mouline = false; this.etat('lancer', 'La ligne part.'); return true;
  };
  P.libre = function (dit) { this.cible = null; this.tension = 0; this.mouline = false; this.etat('pret', dit + '. Relance quand tu veux.'); };
  P.prete = function () { return this.phase === 'combat' && this.reste() < .5 && this.h.y < .55; };
  P.reste = function () { return Math.hypot(this.h.x - this.pres.x, this.h.z - this.pres.z); };
  /* le bouton : ferrer, prendre à l'épuisette, relâcher */
  P.agir = function () {
    if (this.phase === 'touche') { this.energie = 1; this.trop = this.mou = 0; this.tension = .42; this.etat('combat', 'Maintiens le moulinet, et relâche quand il part.'); return 'ferre'; }
    if (this.phase === 'combat') { if (this.prete()) { this.mouline = false; this.tension = .2; this.etat('prise', 'Dans l’épuisette, il reste dans l’eau. Regarde-le, puis relâche-le.'); return 'prise'; } this.dit = 'Amène-le d’abord en surface, contre la barque.'; return ''; }
    if (this.phase === 'prise') { this.relaches.unshift(this.cible.ref); this.libre('Il est reparti'); return 'relache'; }
    if (this.phase === 'attente' || this.phase === 'approche' || this.phase === 'descente') { this.libre('Ferré trop tôt, l’hameçon est vide'); return 'tot'; }
    return '';
  };
  P.pas = function (dt) {
    var h = this.h, c = this.cible, u, d, i, L, f, self = this; dt = borne(dt, 0, .05); this.temps += dt; this.age += dt;
    if (this.phase === 'lancer') {
      u = Math.min(1, this.age / .75); h.x = this.de.x + (this.vise.x - this.de.x) * u; h.z = this.de.z + (this.vise.z - this.de.z) * u; h.y = this.de.y * (1 - u) - 1.1 * Math.sin(u * Math.PI);
      if (u >= 1) { h.y = 0; this.etat('descente', 'Le plomb descend.'); this.plouf = true; }
    } else if (this.phase === 'descente') {
      h.y += 1.05 * dt; if (h.y >= Math.min(this.profondeur, this.fond)) this.etat('attente', 'Attends qu’un poisson vienne voir l’appât.');
    } else if (this.phase === 'attente' || this.phase === 'approche') {
      d = Math.min(this.profondeur, this.fond) - h.y; h.y += borne(d, -.5 * dt, 1.05 * dt); i = Math.hypot(h.x, h.z); if (i < LOIN[1]) h.x += this.courant * dt * .10 * Math.sign(h.x || 1);
      if (this.phase === 'attente' && this.age > 1.3) {
        L = this.poissons().map(function (q) { return { q: q, d: Math.hypot(q.x - h.x, q.z - h.z, 1.6 * (q.y - h.y)) }; }).filter(function (q) { return q.d < 7; }).sort(function (a, b) { return a.d - b.d; });
        if (L.length) { f = L[0].q; this.cible = { x: f.x, y: f.y, z: f.z, force: borne(f.force || 1, .7, 1.25), ref: f.ref }; this.etat('approche', 'Il approche. Attends la touche.'); }
        else this.dit = 'Personne à cette profondeur : change-la dans les réglages, ou attends.';
      } else if (this.phase === 'approche') {
        d = Math.hypot(c.x - h.x, c.y - h.y, c.z - h.z); u = Math.min(1, dt * (d > 1.2 ? 1.25 : .55) / (d || 1)); c.x += (h.x - c.x) * u; c.y += (h.y - c.y) * u; c.z += (h.z - c.z) * u;
        if (d < .04) this.etat('touche', 'Ferre maintenant !');
      }
    } else if (this.phase === 'touche') { if (this.age > 1.65) this.libre('Il a recraché l’appât'); }
    else if (this.phase === 'combat') {
      this.rush = Math.sin(this.age * 2.35 + c.force * 5) > .45 && this.energie > .16;
      this.energie = Math.max(0, this.energie - dt * (this.mouline ? .093 : .042) / (.7 + .3 * c.force));
      var tire = this.energie * (this.rush ? .56 : .13) * c.force, charge = .46 * this.frein + tire + (this.mouline ? .39 : 0) + .05 * Math.sin(this.temps * 3) * this.courant;
      this.tension += (charge - this.tension) * (1 - Math.exp(-7 * dt));
      this.trop = this.tension > CASSE ? this.trop + dt : 0; this.mou = this.tension < MOU ? this.mou + dt : 0;
      if (this.trop > .36) { this.libre('Le fil a cassé'); return; } if (this.mou > 1.4) { this.libre('Fil détendu, il s’est décroché'); return; }
      var gain = (this.mouline ? .96 * (.45 + this.frein) : 0) - tire * .90 * (1 - this.frein), D = this.reste(), ex = (this.pres.x - h.x) / (D || 1), ez = (this.pres.z - h.z) / (D || 1), v = borne(gain * dt, -9, D);
      if (D < .12 && v > 0) v = 0; h.x += ex * v; h.z += ez * v;
      var lat = Math.sin(this.age * 1.3 + c.force * 9) * tire * .8 * Math.min(1, D) * dt; h.x += -ez * lat; h.z += ex * lat;                 // il part de côté
      i = Math.hypot(h.x, h.z); if (i > 8) { h.x *= 8 / i; h.z *= 8 / i; }
      h.y = borne(h.y + dt * (tire * .40 - (this.mouline ? .38 : 0) + Math.sin(this.age * 3) * .05), .26, this.fond); c.x = h.x; c.y = h.y; c.z = h.z;
      this.dit = this.tension > .88 ? 'Relâche le moulinet !' : this.tension < .15 ? 'Retends le fil !' : this.prete() ? 'Il est là : l’épuisette !' : this.rush ? 'Il part : laisse filer.' : 'Mouline pour le rapprocher.';
    } else if (this.phase === 'prise') { h.x += (this.pres.x - h.x) * Math.min(1, dt * 4); h.z += (this.pres.z - h.z) * Math.min(1, dt * 4); h.y += (.36 - h.y) * Math.min(1, dt * 4); c.x = h.x; c.y = h.y; c.z = h.z; }
  };
  var API = { Peche: Peche, LOIN: LOIN }; if (typeof module === 'object' && module.exports) module.exports = API; else g.KwPeche = API;
})(typeof window !== 'undefined' ? window : globalThis);
