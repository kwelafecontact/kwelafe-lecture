/* KwFX Potager 1.2 (KwFX_POTAGER, 22 et 23 décembre 2026) : les légumes et les fruits du potager et de la kour, de la graine à la récolte, puis à la fin de la plante.
 * Méthode : les vraies règles, puis de vraies données, puis l'image obéit au calcul.
 *  - Le calcul (pur, testé sous Node) avance jour après jour : température de l'île (normales de Gillot, moins 0,65 °C par 100 m), chaleur reçue (degrés-jours),
 *    eau de la terre (bilan de type FAO-56 : pluie, arrosage, évaporation, part facilement utilisable), soif, pousse nœud par nœud, feuilles qui vieillissent, fleurs, nouaison, fruits, racines.
 *  - Les organes sont modelés dans Blender d'après des photos (outils/potager-blender/, jeux/potager-labo/modeles/). La couleur des feuilles vient de leurs pigments (KwFX_PLANTES.feuilleOptique).
 * Usage :
 *   const pied = KwFX_POTAGER.semer('margoze', { altitude: 200, mois: 9, graine: 3 }); pied.avancer(60); pied.arroser(8); pied.recolter();
 *   const R = KwFX_POTAGER.creer({ THREE, scene, organes: { treille: gltf.scene } }); R.poser(pied, { x: 0, z: 0 }); R.maj(dt, camera);
 * Demande kwelafe-fx-plantes.js (climat et couleur des feuilles). Les fiches sont dans jeux/potager-labo/potager-fiches.js (KwFX_POTAGER.inscrire).
 * Preuves : 'source' (publiée, avec son lien), 'calcul', 'repere' (choisi ou relevé sur photo, à valider). Statut et limites : documentation/KWFX-POTAGER.md */
(function (g) {
  'use strict';
  var VERSION = '1.2', PI = Math.PI, TAU = 2 * PI, OR = 137.50776 * PI / 180, HAUT = [0, 1, 0], ESPECES = {}, ORDRE = [], INVENTAIRE = [], SOURCES = {};
  var K = g.KwFX_PLANTES || (typeof require !== 'undefined' ? require('./kwelafe-fx-plantes.js') : null);
  var borne = function (x, a, b) { return x < a ? a : x > b ? b : x; }, lisse = function (x) { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
  function hach(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function crx(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function plus(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function tourner(v, u, a) { var c = Math.cos(a), s = Math.sin(a), w = crx(u, v), d = dot(u, v) * (1 - c); return [v[0] * c + w[0] * s + u[0] * d, v[1] * c + w[1] * s + u[1] * d, v[2] * c + w[2] * s + u[2] * d]; }
  function perp(d) { return norm(crx(d, Math.abs(d[1]) < .9 ? HAUT : [1, 0, 0])); }
  function lin(h) { return [1, 3, 5].map(function (i) { var c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); }
  function melange(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  /* dégradé [[t, '#couleur'], ...] */
  function degrade(l, t) { if (!l.c) l.c = l.map(function (x) { return lin(x[1]); }); if (t <= l[0][0]) return l.c[0]; for (var i = 1; i < l.length; i++) if (t <= l[i][0]) return melange(l.c[i - 1], l.c[i], (t - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l.c[l.length - 1]; }
  var cacheO = {}; function optique(chl, car, ant, brun) { var k = [chl * .5 | 0, car * .7 | 0, ant * 1.5 | 0, brun * 16 | 0].join(); if (!cacheO[k]) { var o = K.feuilleOptique({ chl: chl, car: car, ant: ant, brun: brun }); cacheO[k] = { d: o.dessus, t: o.transmise, s: o.dessous }; } return cacheO[k]; }

  /* ================================================================== la vie : un pied, jour après jour */
  function chaleur(E, T) { var t = E.T; if (T <= t.b || T >= t.x) return 0; return T <= t.o ? (T - t.b) / (t.o - t.b) : Math.max(.25, 1 - (T - t.o) / (t.x - t.o) * .75); }   /* 1 = une journée à la bonne température */
  function Pied(E, o) {
    o = o || {}; this.E = E; this.id = E.id; this.graine = o.graine || 1; this.altitude = o.altitude == null ? E.alt[2] : o.altitude; this.mois = o.mois || E.semis[0]; this.auto = o.arrosage !== 'moi';
    this.jo0 = K.NORMALES ? [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][Math.floor(this.mois) - 1] + 14 : 0; this.climat = K.climat({ altitude: this.altitude, graine: this.graine * 7 + 1 }); this.compost = o.compost == null ? 1 : o.compost;
    this.j = 0; this.tv = 0; this.cq = 0; this.TV = [0]; this.CQ = [0]; this.dr = 0; this.soif = 0; this.sec = 0; this.mort = null; this.cueillis = {}; this.recolte = { nombre: 0, grammes: 0 }; this.eau = { pluie: 0, arrosage: 0, bue: 0, perdue: 0 }; this.couvert = .02; this.temps = this.climat.jour(0, this.jo0); this.version = 0; this.moy = 0;
    if (E.arch.type === 'liane') this.sq = squelette(E, this.graine); if (E.arch.type === 'arbuste') this.ar = { N: [], T: [], F: [], suite: 0, dern: 0 };
  }
  Pied.prototype.zr = function () { var e = E_eau(this.E); return .12 + (e.zr - .12) * lisse(this.tv / (this.E.jours.fleur * 1.2)); };   /* profondeur des racines */
  function E_eau(E) { return E.eau; }
  Pied.prototype.taw = function () { return 140 * this.zr(); };        /* eau que la terre garde pour la plante : 140 mm par mètre (repère, sol brun de l'île) */
  Pied.prototype.arroser = function (mm) { var q = Math.min(this.dr, mm); this.dr -= q; this.eau.arrosage += mm; this.eau.perdue += mm - q; this.soif = this.stress(); this.version++; return q; };
  Pied.prototype.stress = function () { var t = this.taw(), r = this.E.eau.p * t; return this.dr <= r ? 0 : borne((this.dr - r) / (t - r), 0, 1); };
  Pied.prototype.jour = function () {
    if (this.mort != null) { this.j++; this.version++; return this; } var E = this.E, W = this.temps = this.climat.jour(this.j, (this.jo0 + this.j) % 365);
    var et0 = borne(.0023 * (W.T + 17.8) * Math.sqrt(Math.max(1, W.Tx - W.Tn)) * (15.2 * (.72 + .28 * Math.cos(TAU * ((this.jo0 + this.j) % 365 + 10) / 365))) * (.55 + .5 * W.soleil), .8, 8);   /* Hargreaves, rayonnement du ciel à 21° sud */
    var kc = .30 + (E.eau.kc - .30) * this.couvert, t = this.taw(), bu, tombe = Math.min(W.mm, this.dr + 0); this.dr -= tombe; this.eau.pluie += W.mm; this.eau.perdue += W.mm - tombe;
    bu = et0 * kc * (1 - this.stress()); this.dr = Math.min(t, this.dr + bu + et0 * .12);   /* la terre nue s'évapore aussi */ this.eau.bue += bu;
    if (this.auto && this.dr > E.eau.p * t * .92) { this.eau.arrosage += this.dr; this.dr = 0; }
    this.soif = this.stress(); this.sec = this.soif > .80 ? this.sec + 1 : Math.max(0, this.sec - 2); var ch = chaleur(E, W.T), q = (1 - .85 * this.soif) * (.55 + .45 * this.compost) * (.80 + .20 * W.soleil / .9), dv = ch * (1 - .55 * this.soif);
    this.moy = this.moy * .9 + ch * .1; this.tv += dv; this.cq += borne(q, 0, 1.05) * dv; this.j++; this.TV.push(this.tv); this.CQ.push(this.cq); this.version++;
    if (this.ar) rythme(this);
    if (this.sec > (E.eau.tient || 9) || (W.T < E.T.b - 3)) this.meurt(this.sec ? 'la soif' : 'le froid'); else if (!E.vivace && E.jours.fin && this.tv > E.jours.fin * (.94 + .12 * hach(this.graine, 5))) this.meurt('la fin de sa vie');
    return this;
  };
  Pied.prototype.meurt = function (c) { this.mort = this.j; this.cause = c; };
  Pied.prototype.avancer = function (n) { for (var i = 0; i < n; i++) this.jour(); return this; };
  Pied.prototype.jusqua = function (tv, max) { for (var i = 0; i < (max || 1500) && this.tv < tv && this.mort == null; i++) this.jour(); return this; };
  /* qualité moyenne de la pousse entre deux âges (eau, compost, soleil) : un organe né pendant une sécheresse reste petit */
  Pied.prototype.cumul = function (tv) { if (tv >= this.tv) return this.cq; if (tv <= 0) return 0; var a = 0, b = this.TV.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (this.TV[m] <= tv) a = m; else b = m; } var d = this.TV[b] - this.TV[a]; return this.CQ[a] + (d > 0 ? (this.CQ[b] - this.CQ[a]) * (tv - this.TV[a]) / d : 0); };
  Pied.prototype.q = function (a, b) { b = Math.min(b, this.tv); return b - a < .05 ? 1 : borne((this.cumul(b) - this.cumul(a)) / (b - a) / .95, .05, 1.05); };
  Pied.prototype.jourDe = function (tv) { for (var i = 0; i < this.TV.length; i++) if (this.TV[i] >= tv) return i; return null; };
  Pied.prototype.etape = function () {
    var E = this.E, J = E.jours, t = this.tv; if (this.mort != null) return this.cause === 'la fin de sa vie' ? 'La plante a fini sa vie' : 'Morte : ' + this.cause; if (t < J.levee) return E.naissance.type === 'graine' ? 'Graine en terre' : 'Reprise'; if (E.naissance.coty && t < J.levee + 7) return 'Levée';
    if (E.vivace) { if (t < J.levee + 150) return 'Jeune plant'; var P = this.plan(); if (E.recolteDe === 'fruit' ? P.bons.length : P.murs) return E.recolteDe === 'fruit' ? 'En récolte' : 'En fruit'; if (P.fleurs > 2) return 'En fleur'; if (P.fruits) return 'Les fruits grossissent'; if (E.recolteDe === 'feuilles' && t >= J.recolte) return 'Bon à cueillir'; if (P.boutons) return 'En bouton'; return t < J.fleur ? 'Il grandit' : 'Il se repose'; }
    if (t < J.fleur * .45) return 'Jeune plant'; if (E.recolteDe === 'feuilles' && t >= J.recolte && t < J.fleur) return 'Bonne à cueillir'; if (t < J.fleur) return 'Elle grandit'; if (E.recolteDe === 'racine') return t >= J.recolte ? 'Prête à arracher' : 'Les racines gonflent'; if (t < J.recolte) return 'En fleur'; return E.jours.fin && t > E.jours.fin * .88 ? 'Elle s\'épuise' : 'En récolte';
  };
  Pied.prototype.plan = function () { if (this._v !== this.version) { this._p = plan(this); this._v = this.version; var a = this.E.surface || .5; this.couvert = borne(this._p.surface / a * .55, .02, 1); } return this._p; };
  /* les dates d'un arbre, en jours : elles viennent de ses vraies poussées, pas d'un nombre fixe */
  Pied.prototype.dates = function () {
    var E = this.E, J = E.jours, f = this.ar && this.ar.F.filter(function (x) { return x.fl; })[0], tf = f ? f.tv + E.fleur.dFl + (E.fleur.n1 || 0) * E.arch.phyl + 1.5 : J.fleur, tr = E.recolteDe === 'feuilles' ? J.recolte : tf + E.fleur.dur * .75 + E.fruit.dR + 1; return { levee: this.jourDe(J.levee) || this.j, fleur: this.jourDe(tf) || this.j, recolte: this.jourDe(tr) || this.j, fin: this.j };
  };
  /* les jours où l'on voit des fleurs ou des fruits mûrs sur cet arbre, poussée par poussée */
  Pied.prototype.moments = function (quoi) {
    var E = this.E, fl = E.fleur, FR = E.fruit, m = (fl.a === 'bout' ? E.arch.nu * .9 : ((fl.n1 || 0) + Math.min(fl.n2, E.arch.nu)) / 2) * E.arch.phyl, moi = this; return this.ar.F.filter(function (x) { return x.fl > .05; }).map(function (x) { return moi.jourDe(x.tv + fl.dFl + m + (quoi === 'fleur' ? fl.dur * .5 : fl.dur * .75 + (FR.cueilliVert ? Math.max(FR.dR * 1.15, FR.dF * .92) : FR.dM * .98))); }).filter(function (j) { return j != null; });
  };
  /* récolte : les fruits bons à cueillir, ou les feuilles, ou la racine (qui arrache la plante) ; rend { nombre, grammes, quoi } */
  Pied.prototype.recolter = function () {
    var p = this.plan(), E = this.E, n = 0, gr = 0, moi = this; p.bons.forEach(function (b) { if (!moi.cueillis[b.cle]) { moi.cueillis[b.cle] = 1; n++; gr += b.g; } });
    if (E.recolteDe === 'racine' && this.tv >= E.jours.recolte * .8 && !this.arrache) { p.racines.forEach(function (b) { n++; gr += b.g; }); this.arrache = true; }
    if (E.recolteDe === 'feuilles' && p.feuillesBonnes.length && !(E.vivace && this.tv < E.jours.recolte)) { (E.cueille ? p.feuillesBonnes.slice(-E.cueille) : p.feuillesBonnes).forEach(function (b) { moi.cueillis[b.cle] = moi.tv; n++; gr += b.g; }); }
    this.recolte.nombre += n; this.recolte.grammes += gr; this.version++; return { nombre: n, grammes: Math.round(gr), quoi: E.mange };
  };

  /* ================================================================== le plan : la liste des organes, leur place et leur couleur, sans image */
  var PAILLE = lin('#b0935f');
  function Plan() { this.sec = 0; this.r0 = null; this.o = {}; this.surface = 0; this.haut = 0; this.large = 0; this.appui = 0; this.feuilles = 0; this.boutons = 0; this.fleurs = 0; this.fruits = 0; this.murs = 0; this.bons = []; this.racines = []; this.feuillesBonnes = []; this.vue = { fleur: [], fruit: [], feuille: [], racine: [], masque: [] }; }
  Plan.prototype.liste = function (nom) { return this.o[nom] || (this.o[nom] = { m: [], c: [], t: [], a: [], n: 0 }); };
  Plan.prototype.pose = function (nom, p, y, z, k, c, tr, bout, kx) {
    var l = this.liste(nom); y = norm(y); z = plus(z, y, -dot(z, y)); if (Math.hypot(z[0], z[1], z[2]) < 1e-4) z = perp(y); z = norm(z); var x = crx(y, z), q = kx || 1; l.m.push(x[0] * k * q, x[1] * k * q, x[2] * k * q, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k * q, z[1] * k * q, z[2] * k * q, 0, p[0], p[1], p[2], 1);
    l.c.push(c[0], c[1], c[2]); tr = tr || [0, 0, 0]; l.t.push(tr[0], tr[1], tr[2]); l.a.push(bout == null ? 1 : bout, hach(p[0] * 91 + l.n, p[1] * 57 + p[2] * 33)); l.n++;
  };
  Plan.prototype.tronc = function (nom, a, b, r0, r1, c, roulis) {
    if (this.sec && nom !== 'commun.gaulette') c = melange(c, PAILLE, this.sec * .9);
    var d = plus(b, a, -1), L = Math.hypot(d[0], d[1], d[2]); if (L < 1e-5) return; d = norm(d); var l = this.liste(nom), z = roulis ? tourner(perp(d), d, roulis) : perp(d), x = crx(d, z), e = Math.min(r0 * .35, L * .2); L += 2 * e; l.m.push(x[0] * r0, x[1] * r0, x[2] * r0, 0, d[0] * L, d[1] * L, d[2] * L, 0, z[0] * r0, z[1] * r0, z[2] * r0, 0, a[0] - d[0] * e, a[1] - d[1] * e, a[2] - d[2] * e, 1);
    l.c.push(c[0], c[1], c[2]); l.t.push(0, 0, 0); l.a.push(r1 / r0, 0); l.n++; if (nom === 'commun.gaulette') { this.appui = Math.max(this.appui, b[1]); return; } if (b[1] > this.haut) this.haut = b[1]; this.large = Math.max(this.large, Math.hypot(b[0], b[2]));
  };
  /* tube courbe : une suite de points */
  Plan.prototype.fil = function (pts, r0, r1, c, nom) { for (var i = 1; i < pts.length; i++) { var a = (i - 1) / (pts.length - 1), b = i / (pts.length - 1); this.tronc(nom || 'commun.tige', pts[i - 1], pts[i], r0 + (r1 - r0) * a, r0 + (r1 - r0) * b, c); } };

  /* la feuille : elle s'ouvre, verdit, mûrit, jaunit, sèche puis tombe. a = âge, vie = durée, q = qualité à la naissance */
  function teinte(E, a, vie, h, q, S) {
    var f = E.feuille, chl = f.chl * (.42 + .58 * lisse(a / (f.dF * 1.3))) * (.86 + .28 * h) * (.62 + .38 * q), car = f.car || 10, ant = (f.antJ || 0) * (1 - lisse(a / (f.dF * .8))) + (f.ant || 0), brun = 0, r = (vie - a) / (vie * .16); if (S.mort != null) r = Math.min(r, .9 - (S.j - S.mort) / (E.eau.tient || 9) * 1.4);
    if (E.jaunit) r = Math.min(r, 1.02 - 1.02 * lisse((S.tv - E.jaunit[0] - h * .55 * (E.jaunit[1] - E.jaunit[0])) / (.45 * (E.jaunit[1] - E.jaunit[0]))));   /* la liane ou la touffe jaunit tout entière avant l'arrachage */
    if (S.soif > .55) r = Math.min(r, 1.25 - S.soif * .5); if (r < 1) { var s = 1 - Math.max(0, r); chl *= 1 - .93 * lisse(s * 1.35); car *= 1 - .25 * s; ant += (f.antV || 0) * s; brun = .55 * lisse(s * 2.2 - 1.25); } return optique(chl, car, ant, brun);
  }
  /* une feuille : p attache, d axe de la tige, rad direction sortante ; rend sa taille */
  function feuille(E, S, P, cle, tn, p, d, rad, ech, o) {
    var f = E.feuille, a = S.tv - tn; if (a <= 0) return 0; var h = hach(S.graine * 3.1 + cle * .37, cle * 1.7), vie = f.vie * (.86 + .28 * h); if (o && o.renouv && a > vie + 5) { var tour = Math.floor(a / (vie + 5)); tn += tour * (vie + 5); a = S.tv - tn; ech *= .88; } var cu = S.cueillis['f' + cle]; if (cu && S.tv > cu - .01) return 0; if (S.mort != null && S.j - S.mort > 9 + 38 * h && !f.reste) return 0;
    var paille = f.reste && a > vie; if (a > vie && !paille) { if (a < vie + 9 && P.vue && h < .45 && !(o && o.reste)) sol(E, P, p, cle, ech * f.k, (a - vie) / 9, S); return 0; }
    var q = S.q(tn, tn + f.dF), ouv = lisse(a / f.dF), s = f.k * ech * (.10 + .90 * ouv) * (.45 + .55 * q) * (.90 + .20 * h), i, y, z, C = teinte(E, a, vie, h, q, S), vieux = lisse((a / vie - .55) / .45), fane = f.reste ? S.soif * .6 + (S.mort != null ? .18 : 0) : S.soif * (f.fane == null ? 1 : f.fane) + (S.mort != null ? 1 : 0);
    if (f.reste && (paille || S.mort != null)) { var sch = paille ? lisse((a - vie) / 10) : lisse((S.j - S.mort) / 10); C = { d: melange(C.d, PAILLE, .8 * sch), t: C.t }; }
    if (o && o.y) { y = o.y; z = o.z; } else { i = (o && o.incl != null ? o.incl : f.incl0 + (f.inclF - f.incl0) * lisse(a / (f.dI || f.dF * 1.6))) + vieux * (f.chute == null ? .35 : f.chute) + (paille ? .22 * lisse((a - vie) / 14) : 0) + (h - .5) * .18; y = plus([d[0] * Math.cos(i), d[1] * Math.cos(i), d[2] * Math.cos(i)], rad, Math.sin(i)); z = plus([d[0] * Math.sin(i), d[1] * Math.sin(i), d[2] * Math.sin(i)], rad, -Math.cos(i)); }
    if (fane > .02) { var ax = norm(crx(y, HAUT)), an = -Math.min(1.5, fane * 1.15); if (isFinite(ax[0])) { var y2 = tourner(y, ax, an); if (y2[1] > -.96) { y = y2; z = tourner(z, ax, an); } } }
    if (f.tord && a < vie) z = tourner(z, y, (h - .5) * f.tord); if (S.ecarte) { var ce = f.centre || [f.long * .55, 0, f.long * .55], m_ = plus(plus(p, y, ce[0] * s), z, ce[1] * s), r_ = ce[2] * s, v_ = plus(m_, S.ecarte.o, -1), t_ = dot(v_, S.ecarte.w); if (t_ > -r_ && Math.sqrt(Math.max(0, dot(v_, v_) - t_ * t_)) < r_ + .034) { P.feuilles++; return s; } }   /* une main qui écarte les feuilles devant ce qu'on regarde */ P.pose(E.id + '.feuille', p, y, z, s, C.d, C.t, 1 - .30 * borne(fane, 0, 1)); P.feuilles++; P.surface += f.aire * s * s; var bout = plus(p, y, (f.long || .1) * s); if (bout[1] > P.haut) P.haut = bout[1]; P.large = Math.max(P.large, Math.hypot(bout[0], bout[2]));
    if (ouv > .4) P.vue.masque.push([p, y, s]); if (paille) { P.feuilles--; return s; } if (ouv > .9 && vieux < .3) P.vue.feuille.push({ p: p, y: y, z: z, k: s }); if (E.recolteDe === 'feuilles' && ouv > .8 && a < vie * .75 && !(o && o.garde)) P.feuillesBonnes.push({ cle: 'f' + cle, g: (f.g || 1.5) * s * s }); return s;
  }
  /* feuille tombée : elle brunit au pied */
  function sol(E, P, p, cle, k, t, S) { var a = hach(cle, 2.2) * TAU, r = .05 + .22 * hach(cle, 7.7), q = [p[0] * .55 + Math.cos(a) * r, .006 + .004 * hach(cle, 1), p[2] * .55 + Math.sin(a) * r], C = optique(3, 5, 0, .35 + .6 * t); if (E.arch.surface && E.arch.surface !== 'sol') q = [p[0] + Math.cos(a) * r, q[1], p[2] + .1 + Math.sin(a) * r]; if (S.coupe) { var zp = S.sq && S.sq.S ? S.sq.S.pied[1] : 0; q[2] = zp - Math.abs(q[2] - zp) - k * (E.feuille.long || .1) * .9; } P.pose(E.id + '.feuille', q, [Math.cos(a), .06, Math.sin(a)], HAUT, k * .8, C.d, C.t, .72); }

  /* fleurs et fruits : les nœuds qui peuvent fleurir sont rangés par date, la plante n'en nourrit qu'un certain nombre à la fois */
  function fructifier(E, S, P, N) {
    var F = E.fleur, R = E.fruit; if (!F) return; N.sort(function (a, b) { return a.t - b.t; }); var charge = [], tv = S.tv, max = R ? R.charge : 0, fini = S.mort != null ? S.j - S.mort : 0; if (fini > (E.eau.tient || 9) * 2.2) return;
    N.forEach(function (n) {
      var t0 = n.t, a = tv - t0, h = hach(n.cle * 1.31 + S.graine, 4.4), h2 = hach(n.cle, S.graine * 2.7), male = F.male && h2 < F.male, pf = F.petit ? F.petit : 1, y = n.y, z = n.z || HAUT; if (a < -F.dB) return; var fk = (F.k || 1) * (.92 + .16 * h);
      if (a < 0) { P.boutons++; P.pose(E.id + '.bouton', n.p, y, z, fk * (.35 + .65 * lisse(1 + a / F.dB)), [1, 1, 1]); return; }
      if (a < F.dur * (F.long || 1)) { P.fleurs++; P.pose(E.id + (male ? '.male' : '.fleur'), n.p, y, z, fk * (.80 + .20 * lisse(a / F.dur * 3)), [1, 1, 1]); P.vue.fleur.push(F.profil ? { p: plus(n.p, y, F.profil), y: norm([y[0] + (Math.abs(y[0]) + Math.abs(y[2]) < .02 ? .1 : 0), .12, y[2]]), k: fk, male: male } : { p: n.p, y: y, k: fk, male: male }); if (!male && !R) return; }
      if (male || !R) return; var af = a - F.dur * .75, nb = R.grappe ? R.grappe.n : 1, q0 = S.q(t0 - 6, t0 + 6); if (af <= 0 && !R.grappe) return; if (h > (R.noue || .7) * (.35 + .65 * q0)) return;       /* la fleur a coulé */
      charge = charge.filter(function (x) { return x > t0; }); if (charge.length >= max) return; charge.push(t0 + R.dF);
      for (var i = 0; i < nb; i++) {
        var ai = af - (R.grappe ? i * R.grappe.pas : 0), cle = n.cle + (nb > 1 ? '_' + i : ''); if (ai <= 0) continue; if (S.cueillis[cle]) continue; var hh = hach(n.cle + i * 3.3, 9.1), q = S.q(t0, t0 + R.dF), k = R.k * (.055 + .945 * Math.pow(lisse(Math.min(1, ai / R.dF) * .5 + .5) * 2 - 1, .85)) * (.55 + .45 * q) * (.90 + .20 * hh), m = ai / R.dM; if (R.dT && ai > R.dM + R.dT * (.7 + .6 * hh)) continue;
        var p = n.p, yf = R.port === 'pend' ? norm([(hh - .5) * .22, -1, (hach(i, n.cle) - .5) * .22]) : R.port === 'dresse' ? norm(plus(y, HAUT, .9)) : R.port === 'suit' ? y : y;
        if (R.grappe) { var u = (i + 1) / nb, L = R.grappe.L; if (R.grappe.port === 'bout') { p = plus(n.p, y, L); var ab = n.cle * 1.7 + i * PI; yf = norm([Math.cos(ab) * .42, -.90 + .25 * hh, Math.sin(ab) * .42]); } else if (R.grappe.port === 'pend') { p = plus(plus(n.p, y, L * .45 * Math.min(1, u * 1.6)), [0, -1, 0], L * .75 * u * u); yf = R.grappe.ecart ? norm([Math.cos(i * 2.6 + n.cle) * R.grappe.ecart, -1, Math.sin(i * 2.6 + n.cle) * R.grappe.ecart]) : norm([Math.cos(i * 2.6 + n.cle) * .75, -.75, Math.sin(i * 2.6 + n.cle) * .75]); } else if (R.grappe.port === 'corymbe') { var ec = .15 + 1.05 * Math.sqrt((i + .3) / nb), pc = tourner(perp(y), y, i * OR + n.cle), c0 = plus(n.p, y, .016); yf = norm(plus([y[0] * Math.cos(ec), y[1] * Math.cos(ec), y[2] * Math.cos(ec)], pc, Math.sin(ec))); p = plus(c0, yf, L * (.75 + .25 * hh)); P.tronc('commun.tige', c0, p, .0009, .0007, lin(E.arch.vert || '#93ad58')); } else { p = plus(n.p, y, L * (.35 + .65 * u)); yf = norm(plus([Math.cos(i * OR + n.cle) * .8, R.grappe.leve || -.2, Math.sin(i * OR + n.cle) * .8], y, .25)); } }
        var pf2 = plus(p, yf, (R.ped || 0) * k), c = degrade(R.couleurs, m), zf = [Math.cos(n.cle * 2.1 + i), .1, Math.sin(n.cle * 2.1 + i)];
        if (E.vivace && R.port === 'pend' && !R.grappe) { var lh = Math.hypot(y[0], y[2]) || 1, dh = [y[0] / lh, 0, y[2] / lh], ec2 = R.long * k * .24 + .004; yf = norm([dh[0] * .42 + (hh - .5) * .25, -1, dh[2] * .42 + (h - .5) * .25]); pf2 = plus(plus(p, dh, ec2), yf, (R.ped || 0) * k + .004); P.tronc('commun.tige', p, pf2, .0011, .0011, lin(E.arch.vert || '#93ad58')); }   /* le fruit pend à côté du rameau, il ne le traverse pas */
        if (R.port === 'sol') { yf = norm([.10 * Math.cos(n.cle), -1, .10 * Math.sin(n.cle)]); pf2 = [n.p[0] + .02, (R.haut || .16) * k, n.p[2]]; }
        if (fini) c = melange(c, lin('#6a4a2a'), Math.min(.8, fini / 20)); var or = m > (R.sec || 9) ? '.sec' : '.fruit'; P.pose(E.id + or, pf2, yf, zf, k, c); P.fruits++; var g_ = R.g * Math.pow(k / R.k, 3), bon = ai >= R.dR && (!R.dP || ai <= R.dP); if (m >= 1) P.murs++; if (bon) P.bons.push({ cle: cle, g: g_ }); P.vue.fruit.push({ p: pf2, y: yf, k: k, g: g_, mur: m, bon: bon });
        if (R.suite) R.suite(P, pf2, yf, k, m, S);
      }
      if (R.grappe && R.grappe.port !== 'corymbe' && af > 0) { var ra = R.grappe, pts = [n.p]; for (var u2 = 1; u2 <= 4; u2++) { var w = u2 / 4; pts.push(ra.port === 'pend' ? plus(plus(n.p, y, ra.L * .45 * Math.min(1, w * 1.6)), [0, -1, 0], ra.L * .75 * w * w) : plus(n.p, y, ra.L * w)); } P.fil(pts, ra.r || .0011, (ra.r || .0011) * .7, lin(E.arch.vert || '#93ad58')); }
    });
  }

  /* ------------------------------------------------------------------ port dressé : tige, rameaux, fourches */
  /* hauteur de la tigelle : les cotylédons, puis la vraie tige, partent de son sommet */
  function tigelle(E, tv) { var B = E.naissance.coty, J = E.jours.levee; return B && B.h ? B.h * lisse((tv - J * .55) / (J * .45 + 3)) : 0; }
  function dresse(E, S, P) {
    var A = E.arch, tv = S.tv, N = [], G = S.graine, cle = 0, t0 = E.jours.levee, jeune = .13 + .87 * lisse((tv - t0) / (E.jours.fleur * .5)), bois = lin(A.bois || '#8a7a5a'), vert = lin(A.vert || '#8aa552'), nf = 0, pousses = {}, penche = (hach(G, 1) - .5) * (A.penche || .10), az0 = hach(G, 2) * TAU;
    function axe(ord, tb, p, d, ref, k0, vig, id, reste) {
      var k, nmax = Math.round((ord ? (reste != null ? reste : A.ram ? A.ram.n : 4) : A.nMax) * (ord ? .8 + .4 * hach(id, G) : 1)), ph = A.phyl * (ord && A.ram && A.ram.lent || 1), pts = 0; for (k = 0; k < nmax; k++) {
        var tn = tb + k * ph, K_ = k0 + k, c = id * 61 + k, hh = hach(c, G); if (tn > tv) break; var rk = Math.min(1, .30 + .70 * K_ / (A.enr || 6)), fin = ord ? 1 : 1 - .45 * lisse((k - nmax * .75) / (nmax * .25)), e = lisse((tv - tn) / (A.dE || 9)), q = S.q(tn, tn + 9), L = A.en * rk * fin * vig * (ord ? (A.ram && A.ram.en || .8) : 1) * (.55 + .45 * q) * (.88 + .24 * hh) * e, az = A.phyllo === 'opposee' ? (K_ % 2) * PI / 2 : A.phyllo === 'rangs' ? (K_ % 2) * PI + (hh - .5) * .5 : K_ * (A.div || OR);
        d = norm(plus(plus(d, HAUT, (A.trop == null ? .10 : A.trop) * (ord ? 1 : .6)), tourner(ref, d, hh * TAU), (A.zig || .06) * (hh - .3))); if (!ord && k === 0) d = pousses[id] || norm([penche, 1, penche * .6]);
        if (A.rampe && ord) { var co = A.rampe * lisse(k / 5); d = norm([d[0], d[1] * (1 - co) - co * .5, d[2]]); if (p[1] + d[1] * L < .022) d = norm([d[0], borne((.022 - p[1]) / Math.max(L, .004), -.9, .5), d[2]]); } ref = norm(plus(ref, d, -dot(ref, d)));
        var ag = tv - tn, r1 = (A.r * (ord ? Math.pow(A.ram && A.ram.r || .55, Math.min(ord, 3)) : 1) - A.rb) * Math.pow(lisse(ag / (A.dR || E.jours.fleur * 1.3)), .8) * Math.pow(1 - k / (nmax + 1), A.eff == null ? .55 : A.eff) + A.rb, r2 = (A.r * (ord ? Math.pow(A.ram && A.ram.r || .55, Math.min(ord, 3)) : 1) - A.rb) * Math.pow(lisse(Math.max(0, ag - ph) / (A.dR || E.jours.fleur * 1.3)), .8) * Math.pow(1 - (k + 1) / (nmax + 1), A.eff == null ? .55 : A.eff) + A.rb; r1 *= (.7 + .3 * q) * jeune; r2 *= (.7 + .3 * q) * jeune;
        var b = plus(p, d, L), lig = A.ligne ? lisse((ag - A.ligne) / (A.ligne * .8)) : 0; P.tronc(lig > .5 && A.ecorce ? A.ecorce : A.tige || 'commun.tige', p, b, r1, Math.max(r2, A.rb * jeune), melange(vert, bois, lig), K_ * 1.7); p = b; if (!ord && k === nmax - 1 || k === nmax - 1) pts = 1;
        var rad = norm(tourner(ref, d, az)), lf = Math.min(1, (A.lf0 || .35) + (1 - (A.lf0 || .35)) * K_ / (A.lfn || 6)) * (ord ? (A.ram && A.ram.lf || .85) : 1) * (ord ? 1 : 1 - (A.lfin || .15) * lisse((k - nmax * .7) / (nmax * .3))), nb = A.phyllo === 'opposee' ? 2 : 1;
        for (var w = 0; w < nb; w++) { var rd = w ? [-rad[0], -rad[1], -rad[2]] : rad, nue = A.nu && ord === 0 && k < A.nu; if (!nue || A.gaine) { if (!nue) feuille(E, S, P, c + w * .5, tn, plus(p, rd, r2 * .8), d, rd, lf * Math.sqrt(vig), A.renouv != null && ord >= A.renouv ? { renouv: 1 } : null); if (A.gaine) P.pose(E.id + '.gaine', plus(p, d, -L * .02), d, rd, Math.max(r2, .004) * 1.05, teinte(E, tv - tn, E.feuille.vie * 1.2, hh, q, S).d, [0, 0, 0], 1, 1); } }
        var fl = E.fleur; if (fl && fl.a === 'aisselle' && K_ >= fl.n1 && ord >= (fl.ord || 0) && (K_ - fl.n1) % (fl.pas || 1) === 0 && !(fl.nf && K_ >= fl.nf)) { for (var cyc = 0; cyc < (fl.cycle ? 8 : 1); cyc++) { var tcz = tn + fl.dFl + cyc * (fl.cycle || 0) * (.85 + .3 * hach(c, cyc)); if (cyc && tcz > tv + fl.dB) break; var az2 = tourner(rad, d, fl.cote || .5), y = norm(plus([d[0] * .55, d[1] * .55, d[2] * .55], az2, fl.ec || .8)); if (fl.port === 'pend') y = norm([az2[0] * .75, -.55, az2[2] * .75]); if (fl.leve) y = norm(plus(y, HAUT, fl.leve)); N.push({ t: tcz, p: plus(p, az2, r2 * .9), y: y, z: d, cle: c + 7000 + cyc * 20011 }); } }
        if (A.ram && ord < A.ram.ordre && K_ >= A.ram.de && K_ <= A.ram.a && k < nmax - 1 && hach(c, G + 3.3) < A.ram.part) for (w = 0; w < nb; w++) { rd = w ? [-rad[0], -rad[1], -rad[2]] : rad; if (hach(c + w, 8.8) > .9) continue; var an = A.ram.angle * (.85 + .3 * hach(c, 1.1)), db = norm(plus([d[0] * Math.cos(an), d[1] * Math.cos(an), d[2] * Math.cos(an)], rd, Math.sin(an))); axe(ord + 1, tn + A.ram.ret * A.phyl, p, db, norm(crx(db, d)), Math.max(1, K_ - A.ram.de), vig * (A.ram.vig || .75) * (.85 + .3 * hach(c, 5)), id * 7 + k + 1 + w * 3, null); }
        if (A.fourche && k === nmax - 1) { var fo = A.fourche, no = ord + 1; if (fl && fl.a === 'fourche' && ord >= (fl.ord || 0)) { nf++; N.push({ t: tn + fl.dFl, p: p, y: fl.port === 'pend' ? norm([rad[0] * .7, -.6, rad[2] * .7]) : norm(plus(d, rad, .5)), z: d, cle: c + 7000 }); if (fl.cycle) for (var cy = 1; cy < 12; cy++) { var tcy = tn + fl.dFl + cy * fl.cycle * (.85 + .3 * hach(c, cy)); if (tcy > tv + fl.dB) break; N.push({ t: tcy, p: p, y: fl.port === 'pend' ? norm([rad[0] * .7, -.6, rad[2] * .7]) : norm(plus(d, rad, .5)), z: d, cle: c + 7000 + cy * 20011 }); } } if (no <= fo.ordre) for (w = 0; w < fo.n; w++) { var a2 = az + w * TAU / fo.n, r3 = norm(tourner(ref, d, a2)), g2 = fo.angle * (w ? 1 : .6) * (.8 + .4 * hach(c, w + 2.2)), d2 = norm(plus([d[0] * Math.cos(g2), d[1] * Math.cos(g2), d[2] * Math.cos(g2)], r3, Math.sin(g2))); if (w && hach(c, w * 3.7 + G) > (fo.part || 1)) continue; axe(no, tn + ph, p, d2, norm(crx(d2, d)), K_ + 1, vig * (w ? fo.vig || .85 : .95), id * 5 + w + 1, fo.pousse); } }
      }
      if (E.fleur && E.fleur.a === 'bout' && pts && ord <= (E.fleur.ordM == null ? 9 : E.fleur.ordM)) N.push({ t: tb + nmax * ph + E.fleur.dFl, p: p, y: d, z: ref, cle: id * 61 + 9001 });
      if (E.panache && ord === 0 && pts) { var te = tv - (tb + nmax * ph); if (te > 0) P.pose(E.id + '.male', p, d, ref, .25 + .75 * lisse(te / 9), S.mort != null || te > 45 ? lin('#c9a878') : [1, 1, 1]); }
      return p;
    }
    P.r0 = ((A.r - A.rb) * Math.pow(lisse((tv - t0) / (A.dR || E.jours.fleur * 1.3)), .8) + A.rb) * jeune; if (tv > t0) axe(0, t0, [0, Math.max(.004, tigelle(E, tv)), 0], HAUT, [Math.cos(az0), 0, Math.sin(az0)], 0, .94 + .12 * hach(G, 3), 1);
    if (A.touffe) for (var i = 0; i < A.touffe.n; i++) { var F_ = A.touffe, ti = t0 + F_.de + i * F_.pas * (.8 + .4 * hach(i, G + 2)), ai = i * OR + hach(G, 6) * 6, di = F_.d * Math.sqrt((i + 1) / F_.n) * (.85 + .3 * hach(i, G)), id2 = 1000 + i * 37; if (tv <= ti) continue; pousses[id2] = norm([Math.cos(ai) * F_.penche, 1, Math.sin(ai) * F_.penche]); axe(0, ti, [Math.cos(ai) * di, .002, Math.sin(ai) * di], pousses[id2], [Math.cos(ai + 1.57), 0, Math.sin(ai + 1.57)], F_.k0 == null ? 3 : F_.k0, F_.vig * (.86 + .26 * hach(i, G + 5)), id2); }
    if (E.coeur && tv > t0) E.coeur(P, S, [0, 0, 0], tv - t0, 1, 1, az0, OUTILS); fructifier(E, S, P, N);
    if (A.tuteur) { var h = A.tuteur; P.tronc('commun.gaulette', [.045, -.25, -.02], [.045, h, -.02], .010, .009, [1, 1, 1]); }
  }

  /* ------------------------------------------------------------------ lianes : la tige cherche la lumière sur sa treille, sa claie ou le sol */
  function surface(A) {
    var H = A.h || 1.9, X = A.lx || 2.4, Z = A.lz || 2.0; if (A.surface === 'tipi') { var R0 = A.r0 || .34, dem = PI * R0 * .8, an = function (u) { return u / dem * PI; }; return { u: [-dem, dem], v: [0, H], de: [0, .05], pied: [0, R0 + .02], cap: PI / 2, tipi: R0, cotes: 1, p: function (u, v) { var q = R0 * (1 - .84 * v / H) + .012; return [Math.sin(an(u)) * q, v, Math.cos(an(u)) * q]; }, nf: function (u) { return [Math.sin(an(u)), .18, Math.cos(an(u))]; }, n: [0, 0, 1] }; } if (A.surface === 'claie') return { u: [-X / 2, X / 2], v: [0, H], de: [0, .05], pied: [0, .05], cap: PI / 2, p: function (u, v) { return [u, v, 0]; }, n: [0, 0, 1], cotes: 1 }; if (A.surface === 'treille') return { u: [-X / 2, X / 2], v: [-Z / 2, Z / 2], de: [-X / 2 + .12, -Z / 2 + .12], pied: [-X / 2 + .24, -Z / 2 + .22], cap: PI / 4, poteau: H, p: function (u, v) { return [u, H + .015, v]; }, n: HAUT }; return { u: [-X / 2, X / 2], v: [-Z / 2, Z / 2], de: [0, 0], pied: [0, 0], cap: 0, sol: 1, p: function (u, v) { return [u, .018, v]; }, n: HAUT };
  }
  /* tous les nœuds de la vie de la liane, posés dans l'ordre où ils naissent : chacun voit l'ombre de ceux d'avant */
  function squelette(E, G) {
    var A = E.arch, F = surface(A), m = .20, nu = Math.ceil((F.u[1] - F.u[0]) / m) + 2, nv = Math.ceil((F.v[1] - F.v[0]) / m) + 2, O = new Float32Array(nu * nv), file = [], N = [], na = 0, cel = function (u, v) { return borne(Math.floor((u - F.u[0]) / m) + 1, 0, nu - 1) * nv + borne(Math.floor((v - F.v[0]) / m) + 1, 0, nv - 1); }, total = A.total || 1500, apex = A.apex || 5, Tc = new Float32Array(nu * nv), vf = E.feuille.vie, fin = E.jours.fin || 900, voir = function (i, t) { return O[i] * Math.exp(-Math.max(0, t - Tc[i]) / vf); };
    function pousser(t, u, v, cap, ord, vig, par, y) { file.push({ t: t, u: u, v: v, cap: cap, ord: ord, vig: vig, k: 0, ax: na++, par: par, y: y || 0, c: hach(na, G) * TAU }); }
    var nt = A.tiges || 1; for (var i = 0; i < nt; i++) pousser(E.jours.levee + i * 5, F.de[0] + (nt > 1 ? (i - (nt - 1) / 2) * .22 : 0), F.de[1], F.sol ? i * TAU / nt + hach(G, i) : F.cap + (nt > 1 ? (i - (nt - 1) / 2) * -.35 : (hach(G, i) - .5) * .5), 0, 1, -1);
    while (file.length && N.length < total) {
      var b = 0; for (i = 1; i < file.length; i++) if (file[i].t < file[b].t) b = i; var a = file[b], c = a.ax * 61 + a.k, hh = hach(c, G + .7), L = A.en * Math.min(1, .35 + .65 * a.k / 6 + (a.ord ? .25 : 0)) * a.vig * (.85 + .3 * hh), p, d, n = F.n, av = a.pt;
      if (F.poteau && a.ord === 0 && a.y < F.poteau) { a.y += L * .92; a.c += L * 9; p = [F.de[0] + .032 * Math.cos(a.c), Math.min(a.y, F.poteau + .01), F.de[1] + .032 * Math.sin(a.c)]; n = norm([Math.cos(a.c), .15, Math.sin(a.c)]); a.mur = 1; }
      else {
        a.mur = 0; var best = null, bs = 1e9; for (i = -6; i <= 6; i++) { var cp = a.cap + i * .36, u = a.u + Math.cos(cp) * L, v = a.v + Math.sin(cp) * L, u2 = a.u + Math.cos(cp) * (L + .28), v2 = a.v + Math.sin(cp) * (L + .28), s = voir(cel(u, v), a.t) + voir(cel(u2, v2), a.t) * .9 + Math.abs(i) * (Math.abs(i) > 2 ? .22 : .10) + hach(c * 1.3, i + 5) * .35; if (F.cotes) s -= Math.sin(cp) * (a.v < F.v[1] * .85 ? .55 : -.10); if (u < F.u[0] || u > F.u[1]) s += 9; if (v < F.v[0] || v > F.v[1]) s += 9; if (u2 < F.u[0] || u2 > F.u[1]) s += 1.6; if (v2 < F.v[0] || v2 > F.v[1]) s += F.cotes && v2 < F.v[0] ? 3 : 1.6; if (s < bs) { bs = s; best = [cp, u, v]; } }
        if (bs > 9 && file.length > 1) { file.splice(b, 1); continue; } a.cap = best[0]; a.u = best[1]; a.v = best[2]; if (F.nf) n = norm(F.nf(a.u, a.v)); p = F.p(a.u, a.v); p = plus(p, n, F.sol ? .010 * hach(c, 3) : F.cotes ? (a.k % 2 ? .012 : -.012) : .010 + .012 * Math.min(3, voir(cel(a.u, a.v), a.t))); var ic = cel(a.u, a.v); O[ic] = voir(ic, a.t) + .40 * a.vig; Tc[ic] = a.t;
      }
      d = norm(plus(p, av ? av : F.poteau || F.cotes ? [p[0], p[1] - .1, p[2]] : [0, .02, 0], -1)); N.push({ t: a.t, p: p, d: d, n: n, k: a.k, ord: a.ord, ax: a.ax, cle: c, prev: a.pn == null ? -1 : a.pn, vig: a.vig, mur: a.mur, uv: [a.u, a.v], par: a.k ? null : a.par }); a.pn = N.length - 1; a.pt = p; var ra = A.ram;
      if (a.t > fin) break; if (ra && file.length < apex && a.k >= ra.de && !(a.mur && !ra.bas) && hach(c, G + 9.1) < ra.part) { var cot = hach(c, 6.6) < .5 ? 1 : -1, su = a.u, sv = a.v, sp = p, si = N.length - 1, sm = voir(cel(a.u, a.v), a.t) - .15; for (i = 0; i < 9; i++) { var it = Math.floor(hach(c, i * 1.7 + 11) * N.length), nt2 = N[it]; if (nt2.mur) continue; var ov = voir(cel(nt2.uv[0], nt2.uv[1]), a.t); if (ov < sm) { sm = ov; su = nt2.uv[0]; sv = nt2.uv[1]; sp = nt2.p; si = it; } } file.push({ t: a.t + ra.ret * A.phyl, u: a.mur ? F.de[0] : su, v: a.mur ? F.de[1] : sv, cap: a.cap + cot * (.7 + .5 * hh), ord: Math.min(ra.ordre, a.ord + 1), vig: Math.max(.72, a.vig * .90), k: 0, ax: na++, par: si, y: 9, c: 0, pt: sp, pn: null }); }
      a.k++; a.t += A.phyl * (a.ord ? 1.15 : 1) * (.9 + .2 * hh); if (a.k > (a.ord ? (ra && ra.n || 26) : A.nMax)) { file.splice(b, 1); if (!file.length) { var i0 = Math.max(0, N.length - 1 - Math.floor(hach(c, 2.4) * Math.min(120, N.length * .6))), n0 = N[i0]; if (n0 && !n0.mur) file.push({ t: a.t, u: n0.uv[0], v: n0.uv[1], cap: hach(c, 5.5) * TAU, ord: Math.min(ra ? ra.ordre : 1, 1), vig: .85, k: 0, ax: na++, par: i0, y: 9, c: 0, pt: n0.p, pn: null }); } }
    }
    N.S = F; return N;
  }
  function liane(E, S, P) {
    var A = E.arch, L = S.sq, F = L.S, tv = S.tv, N = [], G = S.graine, vert = lin(A.vert || '#8aa552'), bois = lin(A.bois || '#a08a62'), fl = E.fleur, hy = tigelle(E, tv); support(P, A, F); P.r0 = (A.r - A.rb) * Math.pow(lisse((tv - E.jours.levee) / (A.dR || 90)), .8) + A.rb;
    var vus = []; for (var i = 0; i < L.length; i++) {
      var n = L[i]; if (n.t > tv) continue; var a = tv - n.t, e = lisse(a / 6), de = n.prev >= 0 ? n.prev : n.par != null && n.par >= 0 ? n.par : -1, sol0 = [F.pied[0], hy, F.pied[1]], dep = de >= 0 ? vus[de] : sol0, p = plus(dep, plus(n.p, de >= 0 ? L[de].p : [F.pied[0], hy, F.pied[1]], -1), .15 + .85 * e), r = (A.r * Math.pow(.72, n.ord) - A.rb) * Math.pow(lisse(a / (A.dR || 90)), .8) + A.rb, lg = lisse((a - (A.ligne || 90)) / 60) * (A.ligne ? 1 : 0); vus[i] = p; P.tronc(lg > .6 && !A.tige ? 'commun.bois' : A.tige || 'commun.tige', dep, p, r, Math.max(A.rb, r * .94), melange(vert, bois, lg), i * .7);
      var az = hach(n.cle, G) * TAU, cote = n.k % 2 ? 1 : -1, lat = norm(crx(n.d, n.n)), y, z, f = E.feuille; if (F.sol) { y = norm([lat[0] * cote * .32 + (hach(n.cle, 2) - .5) * .3, 1, lat[2] * cote * .32 + (hach(n.cle, 4) - .5) * .3]); z = norm([-Math.cos(az), .1, -Math.sin(az)]); }
      else if (F.tipi) { y = norm([lat[0] * cote * .55 + n.n[0] * .85, .42 + .3 * hach(n.cle, 3), lat[2] * cote * .55 + n.n[2] * .85]); z = norm([-n.n[0] * .5, .95, -n.n[2] * .5]); }
      else if (F.cotes && !n.mur) { var fc = hach(n.cle, 1.9) < .72 ? 1 : -1; y = norm([lat[0] * cote * .55 + (hach(n.cle, 2) - .5) * .4, .62, fc * (.75 + .35 * hach(n.cle, 3))]); z = norm([-y[0] * .3, .95, -y[2] * .55]); }
      else if (n.mur) { y = norm([n.n[0] * .8, .65, n.n[2] * .8]); z = norm([-n.n[0], .9, -n.n[2]]); } else { y = norm([lat[0] * cote * .45 + (hach(n.cle, 2) - .5) * .35, .95, lat[2] * cote * .45 + (hach(n.cle, 4) - .5) * .35]); z = norm([-Math.cos(az), .1, -Math.sin(az)]); }
      var ech = Math.min(1, .38 + .62 * n.k / 7 + (n.ord ? .35 : 0)) * Math.pow(.90, n.ord) * (.8 + .2 * n.vig); feuille(E, S, P, n.cle, n.t, p, n.d, n.n, ech, { y: y, z: z }); if (A.paire && n.k > A.paire) feuille(E, S, P, n.cle + .5, n.t + .6, p, n.d, n.n, ech * .96, { y: norm([y[0] - 2 * lat[0] * cote * .55, y[1], y[2] - 2 * lat[2] * cote * .55]), z: z }); if (E.noeud) E.noeud(P, S, n, p, a, lat, OUTILS);
      if (A.vrille && !F.sol && n.k > 3 && a > 3 && a < 60 && n.cle % 2 === 0) { var yv = norm(plus(plus(lat, n.n, .35), n.d, .6)); P.pose(E.id + '.vrille', p, [yv[0] * -cote, yv[1], yv[2] * -cote], n.n, (.4 + .6 * lisse((a - 3) / 8)) * .8, melange(vert, bois, lisse((a - 30) / 25))); }
      if (fl && n.k >= (n.ord ? fl.n1r == null ? 2 : fl.n1r : fl.n1) && n.k % (fl.pas || 1) === 0 && !n.mur) { var b = F.cotes ? norm([lat[0] * -cote * .5, .10, hach(n.cle, 1.9) < .72 ? 1 : -1]) : F.sol ? norm([lat[0] * -cote * .5, 1, lat[2] * -cote * .5]) : norm([lat[0] * cote * -.7, fl.male && hach(n.cle + 7000, G * 2.7) < fl.male || !E.fruit ? 1 : -.8, lat[2] * cote * -.7]); if (fl.leve) b = norm(plus(b, HAUT, fl.leve)); N.push({ t: n.t + fl.dFl, p: p, y: b, z: HAUT, cle: n.cle + 7000 }); }
    }
    fructifier(E, S, P, N);
  }
  /* treille en gaulettes, claie, ou rien */
  function support(P, A, F) {
    var B = [1, 1, 1], g_ = function (a, b, r) { P.tronc('commun.gaulette', a, b, r, r * .85, B, a[0] * 3 + b[2]); }, X = F.u[1], i; if (F.tipi) { var Ht = F.v[1], np = 5, pc = function (j, v) { var a = (j + .5) / np * TAU, q = F.tipi * (1 - .84 * v / Ht); return [Math.sin(a) * q, v, Math.cos(a) * q]; }; for (i = 0; i < np; i++) { var hi = pc(i, Ht + .16); g_(pc(i, -.25), [hi[0] * -.6, hi[1], hi[2] * -.6], .0125); } [.32, .72, 1.12, 1.52, 1.9].forEach(function (v, k) { if (v < Ht) for (var j = 0; j < np; j++) g_(pc(j, v + .02 * hach(j, k)), pc(j + 1, v + .02 * hach(j + 1, k)), .0042); }); return; } if (F.poteau) { var H = F.poteau, Z = F.v[1]; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { g_([c[0] * (X - .12), -.3, c[1] * (Z - .12)], [c[0] * (X - .12), H, c[1] * (Z - .12)], .022); }); [-1, 1].forEach(function (s) { g_([-X, H - .025, s * (Z - .12)], [X, H - .025, s * (Z - .12)], .017); }); for (i = 0; i < 7; i++) { var x = -X + .10 + (2 * X - .2) * i / 6; g_([x, H - .005, -Z], [x + .02, H - .005, Z], .0095); } for (i = 0; i < 4; i++) { var z = -Z + .3 + (2 * Z - .6) * i / 3; g_([-X, H + .008, z], [X, H + .008, z + .02], .0075); } }
    else if (F.cotes) { var V = F.v[1]; for (i = 0; i < 3; i++) g_([-X + X * i, -.3, 0], [-X + X * i + .01, V + .10, 0], .019); for (i = 0; i < 6; i++) g_([-X - .06, .28 + (V - .28) * i / 5, .014], [X + .06, .30 + (V - .30) * i / 5, .014], .0085); for (i = 0; i < 8; i++) { x = -X + .14 + (2 * X - .28) * i / 7; g_([x, 0, -.012], [x + .03, V, -.012], .0065); } }
  }

  /* ------------------------------------------------------------------ les petits arbres de la kour
   * Un arbre ne pousse pas nœud après nœud toute l'année : il pousse par poussées. Des pousses neuves sortent ensemble, durcissent, puis l'arbre se repose.
   * À chaque poussée, chaque bourgeon regarde la lumière qui lui reste sous les feuilles déjà là : au soleil il fait une longue pousse et des rameaux, à l'ombre il sèche et tombe.
   * Les fleurs viennent avec certaines poussées, à certains mois : ce sont les saisons de l'arbre. Le bois grossit avec tout ce qu'il a porté (règle des tuyaux). */
  var NX = 64, NY = 56, OMB = new Float32Array(NX * NX * NY);
  function rythme(S) {
    var E = S.E, A = E.arch, R = S.ar, tv = S.tv, J = E.jours, d = (S.jo0 + S.j) % 365, an = Math.floor((S.jo0 + S.j) / 365); if (tv < J.levee) return;
    if (!R.F.length) { var az = hach(S.graine, 2) * TAU, pe = (hach(S.graine, 1) - .5) * (A.penche || .12); R.base = [0, tigelle(E, 1e3) || .01, 0]; R.T.push({ n: -1, d: norm([pe, 1, pe * .6]), ref: [Math.cos(az), 0, Math.sin(az)], ord: 0, vig: .94 + .12 * hach(S.graine, 3), k: 0, deb: 0 }); poussee(S, 0); R.suite = tv + A.jeune[0]; return; }
    if (A.taille && d === Math.round((A.taille.mois - 1) * 30.4)) tailler(S);
    if (tv < A.jeune[1]) { if (tv >= R.suite && S.soif < .6) { poussee(S, tv >= J.fleur ? A.jeune[2] || 0 : 0); R.suite = tv + A.jeune[0] * (.85 + .3 * hach(R.F.length, S.graine)); } return; }
    A.mois.forEach(function (m, i) { var q = Math.round((m[0] - 1) * 30.4 + (hach(an * 7.1 + i, S.graine) - .5) * 12); if (d === (q % 365 + 365) % 365 && S.soif < .6 && tv - R.dern > 18) poussee(S, tv >= J.fleur ? m[1] : 0); });
  }
  /* l'ombre : dans chaque petite case d'air, combien de feuilles par mètre carré */
  function poussee(S, part) {
    var E = S.E, A = E.arch, R = S.ar, N = R.N, tv = S.tv, G = S.graine, f = E.feuille, M = A.maille || .13, no = R.F.length, ad = lisse(tv / A.adulte), jv = (.40 + .60 * ad) * (1 - (A.calme == null ? .5 : A.calme) * lisse((tv - A.adulte * .8) / (E.jours.fin - A.adulte * .8))), opp = A.phyllo === 'opposee', la = f.aire * f.k * f.k * (opp ? 2 : 1) / (M * M), i, T = R.T, suite = [], fl = E.fleur;
    var cel = function (x, y, z) { var a = Math.floor(x / M) + NX / 2, b = Math.floor(y / M), c = Math.floor(z / M) + NX / 2; return a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NX ? -1 : (a * NX + c) * NY + b; }, lire = function (x, y, z) { var c = cel(x, y, z); return c < 0 ? 0 : OMB[c]; };
    OMB.fill(0); for (i = 0; i < N.length; i++) { var n = N[i]; if (n.coupe > tv && tv - n.t < f.vie) { var c = cel(n.p[0], n.p[1], n.p[2]); if (c >= 0) OMB[c] += la * n.vig; } }
    var plancher = Math.max(.07, (A.degage || 0) * 1.25 * ad), RAY = [[0, 1, 0], [.62, .78, 0], [-.62, .78, 0], [0, .78, .62], [0, .78, -.62]], lum = function (p) { var s = 0; for (var a = 0; a < 5; a++) { var r = RAY[a], o = 0; for (var k = 1; k < 9; k++) o += lire(p[0] + r[0] * M * k, p[1] + r[1] * M * k, p[2] + r[2] * M * k); s += Math.exp(-.5 * o); } return s / 5; };
    R.F.push({ tv: tv, j: S.j, fl: part }); R.dern = tv;
    function pousse(q, L) {   /* une pousse entière, du bourgeon q */
      var p = q.n < 0 ? R.base : N[q.n].p, h0 = hach(q.n + 7, G + no), v = q.vig * (.45 + .55 * L), nu = Math.max(2, Math.round(A.nu * (.70 + .30 * ad) * (.55 + .55 * L) * (.85 + .3 * h0) * (q.ord ? 1 : 1.1))), d = q.d, best = 1e9, b0 = d, u = perp(d), k, fleurit = part && L > .22 && hach(q.n * 1.7, no * 3.1 + G) < part * (.55 + .45 * L);
      for (k = -1; k < 6; k++) { var g = k < 0 ? d : norm(plus(d, tourner(u, d, k * PI / 3 + h0), .55)), s = (k < 0 ? 0 : .12) + hach(k + 2, q.n + G) * .18 - g[1] * (A.trop || .2) * .8; for (var w = 1; w < 4; w++) s += .5 * lire(p[0] + g[0] * M * 1.4 * w, p[1] + g[1] * M * 1.4 * w, p[2] + g[2] * M * 1.4 * w); if (s < best) { best = s; b0 = g; } }
      d = norm(plus(d, b0, .8)); var ref = norm(plus(q.ref, d, -dot(q.ref, d))), par = q.n, deb = N.length;
      for (k = 0; k < nu; k++) {
        var x = (k + .5) / nu, hh = hach(deb + k, G + 1.7), pas = A.en * jv * v * (.55 + .75 * Math.sin(PI * (.18 + .70 * x))) * (.88 + .24 * hh); d = norm(plus(plus(d, HAUT, ((A.trop || .2) * (1 - x) - (A.arque || 0) * x * (q.ord ? 1 : .2)) * 1.6 / nu), tourner(ref, d, hh * TAU), (A.zig || .07) * hh)); if (p[1] + d[1] * pas < plancher && d[1] < .30) d = norm([d[0], .34, d[2]]); ref = norm(plus(ref, d, -dot(ref, d))); p = plus(p, d, pas);
        var o = { p: p, par: par, t: tv + k * A.phyl, d: d, ref: ref, K: q.k + k, ord: q.ord, vig: v, u: k, nu: nu, nc: 0, coupe: 1e9, fl: 0 }; if (par >= 0) N[par].nc++; par = N.length; N.push(o); var c = cel(p[0], p[1], p[2]); if (c >= 0) OMB[c] += la * v; if (fleurit && fl.a === 'aisselle' && k >= fl.n1 && k <= fl.n2) o.fl = o.t + fl.dFl;
      }
      if (fleurit && fl.a === 'bout') N[par].fl = N[par].t + fl.dFl;
      suite.push({ n: par, d: d, ref: ref, ord: q.ord, vig: q.vig * (!q.ord && ad > .5 && A.tete || .985), k: q.k + nu, deb: deb, bout: fleurit && fl.a === 'bout' });
    }
    var place = Math.max(1, Math.round(A.max * Math.pow(ad, 1.35))) - T.length; T.forEach(function (q) {
      var L = q.n < 0 ? 1 : lum(N[q.n].p), k; if (q.ord && (L < (A.ombre || .15) || A.degage && ad > .6 && N[q.n].p[1] < A.degage)) { secher(N, q.n, tv); return; }
      if (!q.bout) pousse(q, L); if (q.n < 0) return; var m = 0, R_ = A.ram, haut = A.tronc * Math.min(1, .5 + tv / 400);   /* les bourgeons du bout de la pousse d'avant donnent des rameaux */
      for (k = q.n - (q.bout ? 0 : 1); k >= q.deb && m < R_.n + (q.bout ? 1 : 0); k--) {
        var n = N[k]; if (n.p[1] < haut || n.coupe < 1e9) continue; if (place <= 0 && !(q.bout && !m)) break; var h = hach(k * 1.9, G + no * .7), Lk = lum(n.p); if (h > R_.part * (.25 + .75 * Lk) + (q.bout && !m ? 1 : 0)) continue; var an = R_.angle * (.8 + .4 * hach(k, 1.1)), az = opp ? n.K * PI / 2 + (h < .5 * R_.part ? 0 : PI) : n.K * (A.div || OR), rd = tourner(n.ref, n.d, az), db = norm(plus([n.d[0] * Math.cos(an), n.d[1] * Math.cos(an), n.d[2] * Math.cos(an)], rd, Math.sin(an))); m++; place--;
        pousse({ n: k, d: db, ref: norm(crx(db, n.d)), ord: q.ord + 1, vig: Math.max(A.vmin || .55, q.vig * (R_.vig || .86) * (.92 + .16 * h)), k: 0, deb: 0 }, Lk);
      }
    }); R.T = suite;
  }
  /* un rameau à l'ombre sèche, casse et tombe, jusqu'à la première fourche vivante */
  function secher(N, i, tv) { while (i >= 0 && N[i].nc <= 0 && N[i].ord > 0) { N[i].coupe = tv + 6 + 40 * hach(i, 3.3); i = N[i].par; if (i >= 0) N[i].nc--; } }
  /* la taille : on coupe tout ce qui dépasse, l'arbre repart en bouquet de pousses sous la coupe */
  function tailler(S) {
    var A = S.E.arch, R = S.ar, N = R.N, tv = S.tv, H = A.taille.h, haut = 0, i; N.forEach(function (n) { if (n.coupe > tv) haut = Math.max(haut, n.p[1]); }); if (haut < H * 1.35) return; var bas = {};
    for (i = 0; i < N.length; i++) { var n = N[i]; if (n.coupe <= tv) continue; var pc = n.par >= 0 && N[n.par].coupe <= tv; if (pc || n.p[1] > H) { n.coupe = tv; if (!pc && n.par >= 0) { bas[n.par] = 1; N[n.par].nc--; } } }
    R.T = R.T.filter(function (q) { return q.n < 0 || N[q.n].coupe > tv; }); var B_ = Object.keys(bas).sort(function (a, b) { return N[b].vig * (N[b].ord ? 1 : 2) + hach(+b, 1) * .3 - N[a].vig * (N[a].ord ? 1 : 2) - hach(+a, 1) * .3; }), par = B_.length * 3 <= A.max ? 3 : 2; B_.forEach(function (k) { k = +k; var n = N[k], q0 = perp(n.d); if (R.T.length + par > A.max) { secher(N, k, tv - 6); return; } for (var a = 0; a < par; a++) { var rd = tourner(q0, n.d, a * 2.1 + hach(k, a)), db = norm(plus(n.d, rd, .75)); R.T.push({ n: k, d: db, ref: norm(crx(db, n.d)), ord: n.ord + 1, vig: .92, k: 0, deb: N.length }); } }); R.suite = Math.min(R.suite, tv + 9);
  }
  function arbuste(E, S, P) {
    var A = E.arch, R = S.ar, N = R.N, tv = S.tv, G = S.graine, f = E.feuille, fl = E.fleur, FR = E.fruit, n = 0, i, vert = lin(A.vert || '#8aa552'), bois = lin(A.bois || '#8a7a5a'), jeuneB = lin(A.jeuneBois || A.bois || '#8a7a5a'), cand = [], opp = A.phyllo === 'opposee', base = [0, Math.max(.004, tigelle(E, tv)), 0], cote = E.id + '.feuille';
    while (n < N.length && N[n].t < tv + 60) n++; var W = new Float32Array(n), V = new Array(n), K_ = new Int32Array(n), pe = A.pe || .43; for (i = n - 1; i >= 0; i--) { if (tv > N[i].t) W[i] += lisse((tv - N[i].t) / (A.dR || 90)) * N[i].vig; if (N[i].par >= 0) W[N[i].par] += W[i]; } var ray = function (k) { return A.rb * Math.pow(Math.max(.4, W[k]), pe); }; P.r0 = n ? ray(0) : A.rb; if (tv > 150 && n) { base = [0, -.05, 0]; }
    for (i = 0; i < n; i++) {
      var q = N[i]; if (q.t > tv || q.coupe <= tv) { V[i] = null; continue; } var a = tv - q.t, e = .05 + .95 * lisse(a / (A.dE || 12)), p0 = q.par < 0 ? R.base : V[q.par], pp = q.par < 0 ? R.base : N[q.par].p; if (!p0) continue; var p = V[i] = plus(p0, plus(q.p, pp, -1), e), vieuxB = lisse((a - A.ligne) / (A.ligne * .6));
      if (a < A.ligne || q.nc !== 1 || q.u % 3 === 2 || q.u === q.nu - 1 || i === 0) { var an = q.par < 0 ? -1 : K_[q.par], pa = an < 0 ? base : V[an], r1 = ray(i), r0 = an < 0 ? r1 * (tv > 150 ? 1.45 : 1.12) : Math.min(ray(an), r1 * 1.16), ec = vieuxB > .5; P.tronc(ec ? A.ecorce || 'commun.bois' : 'commun.tige', pa, p, r0, r1, ec ? melange(jeuneB, bois, lisse(a / (A.ligne * 5))) : melange(vert, jeuneB, vieuxB * 2), i * 1.7); K_[i] = i; } else K_[i] = q.par < 0 ? -1 : K_[q.par];
      if (a < f.vie * 1.16 + 9) {
        var ii = f.incl0 + (f.inclF - f.incl0) * lisse(a / (f.dI || f.dF * 1.6)) + (f.chute || 0) * lisse((a / f.vie - .55) / .45), lf = (A.lf0 || .72) + (1 - (A.lf0 || .72)) * Math.min(1, q.u / 2.5), az = opp ? q.K * PI / 2 : q.K * (A.div || OR), rad0 = tourner(q.ref, q.d, az), rr = ray(i) * .8;
        for (var w = 0; w < (opp ? 2 : 1); w++) { var rad = w ? [-rad0[0], -rad0[1], -rad0[2]] : rad0, y = plus([q.d[0] * Math.cos(ii), q.d[1] * Math.cos(ii), q.d[2] * Math.cos(ii)], rad, Math.sin(ii)); if (A.pend) y = plus(y, HAUT, -A.pend * lisse(a / f.dF)); y = norm(y); var z = plus([q.d[0] * Math.sin(ii), q.d[1] * Math.sin(ii), q.d[2] * Math.sin(ii)], rad, -Math.cos(ii)), fa = A.face == null ? .6 : A.face; z = norm(plus([z[0] * (1 - fa), z[1] * (1 - fa), z[2] * (1 - fa)], HAUT, fa)); if (Math.abs(dot(z, y)) > .97) z = perp(y); feuille(E, S, P, i * 2 + w, q.t, plus(p, rad, rr), q.d, rad, lf * Math.pow(q.vig, .4), { y: y, z: z }); }
        if (A.epine && a > 3 && a < A.ligne * 1.3 && hach(i, 6.1) < A.epine.part) { var de = norm(plus(tourner(rad0, q.d, .5), q.d, .35)), pe0 = plus(p, de, rr); P.tronc('commun.tige', pe0, plus(pe0, de, A.epine.L * lisse(a / 12) * (.6 + .6 * hach(i, 2.7))), .00095, .00012, melange(vert, lin('#9a7a4a'), lisse((a - 90) / 120))); }
      }
      if (q.fl && tv > q.fl - fl.dB && tv < q.fl + fl.dur + (FR ? FR.dM + (FR.dT || 40) * 1.4 + 20 : 9)) { var nb = fl.n || 1, r2 = tourner(q.ref, q.d, opp ? q.K * PI / 2 : q.K * (A.div || OR)); for (w = 0; w < nb; w++) { var rw = opp && w % 2 ? [-r2[0], -r2[1], -r2[2]] : opp ? r2 : tourner(r2, q.d, (w - (nb - 1) / 2) * .9), yf = fl.a === 'bout' ? norm(plus(q.d, HAUT, .5)) : norm(plus(plus(rw, q.d, .55 + .35 * w), HAUT, fl.leve || 0)); cand.push({ t: q.fl + w * 1.7, p: plus(p, rw, ray(i) * (fl.a === 'bout' ? 0 : .9)), y: yf, z: q.d, cle: 500000 + i * 8 + w }); } }
    }
    fructifier(E, S, P, cand);
  }

  /* ------------------------------------------------------------------ touffes et rosettes : songe, safran péi, oignon, chou de Chine, ananas */
  function touffe(E, S, P) {
    var A = E.arch, tv = S.tv, G = S.graine, f = E.feuille, vert = lin(A.vert || '#a9c46a'); function pied(id, t0, x, z, vig) {
      if (tv <= t0) return; var a0 = hach(id, G) * TAU, n = A.nMax, base = [x, 0, z], hc = 0, mat = E.tombe ? lisse((tv - E.tombe) / 12) : 0, k, tf = tv - t0, ps = A.fausse || 0, hp = 0;
      for (k = 0; k < n; k++) {
        var tn = t0 + k * A.phyl, a = tv - tn; if (a <= 0) break; var c = id * 131 + k, hh = hach(c, G), az = A.phyllo === 'rangs' ? a0 + (k % 2) * PI + (hh - .5) * .35 : a0 + k * (A.div || OR), rad = [Math.cos(az), 0, Math.sin(az)], ech = Math.min(1, (A.lf0 || .3) + (1 - (A.lf0 || .3)) * k / (A.lfn || 6)) * (A.lfin ? 1 - A.lfin * lisse((k - n * .7) / (n * .3)) : 1) * vig, q = S.q(tn, tn + f.dF), hb = (A.dh || .004) * k;
        if (ps) { var h1 = ps * vig * Math.min(1, .25 + k / 6) * lisse(a / f.dF) * (.6 + .4 * q); hp = Math.max(hp, a < f.vie ? h1 : 0); hb = h1; }
        var i0 = f.incl0 + (f.inclF - f.incl0) * lisse(a / f.dI) * (.75 + .5 * hh); if (mat) i0 = i0 + (1.52 - i0) * mat * (.75 + .25 * hh); var ps2 = [base[0] + rad[0] * (A.r0 || .01), base[1] + hb + .002, base[2] + rad[2] * (A.r0 || .01)];
        if (mat > .5 && f.vie) { ps2[1] = Math.max(ps2[1], .012); } feuille(E, S, P, c, tn, ps2, HAUT, rad, ech, { incl: i0, reste: 1, garde: k >= tf / A.phyl - 3 }); hc = hb;
      }
      if (ps && hp > .01) P.fil([[x, -.01, z], [x + .004, hp * .5, z], [x, hp, z]], (A.rp || .012) * vig * lisse(tf / 25), (A.rp || .012) * .75 * vig * lisse(tf / 25), vert);
      if (E.coeur) E.coeur(P, S, base, tf, vig, id, a0, OUTILS); return hc;
    }
    pied(1, E.jours.levee - (A.avance || 0), 0, 0, 1); if (A.rejets) for (var i = 0; i < A.rejets.n; i++) { var a = i * OR + hach(G, 6) * 6, d = A.rejets.d * (.75 + .5 * hach(i, G)); pied(i + 2, E.jours.levee + A.rejets.de + i * A.rejets.pas * (.8 + .4 * hach(i, G + 2)), Math.cos(a) * d, Math.sin(a) * d, A.rejets.vig * (.85 + .25 * hach(i, G + 5))); }
  }

  /* ------------------------------------------------------------------ sous la terre : graine, plantule, racines, tubercules */
  function dessous(E, S, P) {
    var tv = S.tv, J = E.jours, B = E.naissance, G = S.graine, pr = B.prof || .025, bl = lin('#d9cba6'), i, x0 = 0, z0 = 0; if (E.arch.type === 'liane') { x0 = S.sq.S.pied[0]; z0 = S.sq.S.pied[1]; } var cz = S.coupe ? function (z) { return Math.abs(z) * .8 + .012; } : function (z) { return z; }, O = function (x, y, z) { return [x0 + x, y, z0 + (y < 0 ? cz(z) : z)]; }, ger = lisse(tv / J.levee);
    if (B.type === 'graine' && tv < J.levee + 26) { var c = melange(lin(B.coul || '#b98a5a'), lin('#5a4030'), lisse((tv - J.levee) / 20)); if (tv < J.levee + 16) P.pose('commun.' + (B.forme || 'ronde'), O(0, -pr, 0), [.9, .25, .3], HAUT, B.L * (1 + .12 * ger), c); }
    if (B.type === 'fruit') P.pose(E.id + '.fruit', O(-.02, .012, .03), [.55, .28, .75], HAUT, .95, melange(lin('#c3d48a'), lin('#8a6a3a'), lisse((tv - 20) / 70)));
    if (B.type === 'bouture') P.tronc(B.bois ? 'commun.bois' : 'commun.tige', O(-.05, -.09, 0), O(.012, .035, 0), B.r || .010, (B.r || .010) * .95, lin(B.coul || '#a08a62'));
    if (B.montre && tv < J.fleur) P.pose(E.id + '.' + B.montre, O(.004, -pr, 0), B.axe || [.45, -.75, .30], HAUT, B.L * (1 - .25 * lisse(tv / J.fleur)), [1, 1, 1]);
    /* la plantule : crochet, tigelle, cotylédons */
    if (B.coty && tv > J.levee * .55) { var t = tv - J.levee, hy = tigelle(E, tv), vieC = B.coty.vie || 26; if (B.coty.h && !(E.vivace && tv > 150) && !(S.mort != null && P.r0 == null)) { var rt = Math.max(B.coty.r || .0014, P.r0 || 0); P.fil([O(0, -pr, 0), O(.002, hy * .4, .001), O(0, hy, 0)], rt, rt * .97, melange(lin(B.coty.tige || '#b9c98a'), lin(E.arch.bois || E.arch.vert || '#a9b070'), lisse((tv - J.levee) / 50))); } if (t > -1 && t < vieC) { var ou = lisse((t + 1) / 5), C = teinte({ feuille: { chl: 30, car: 9, dF: 6 }, eau: E.eau }, Math.max(.2, t), vieC, .5, 1, S); for (i = 0; i < 2; i++) { var an = i * PI + G, y = norm([Math.cos(an) * (.15 + .95 * ou), 1.05 - .75 * ou, Math.sin(an) * (.15 + .95 * ou)]); P.pose('commun.cotyledon', O(0, hy, 0), y, plus(HAUT, y, -y[1]), B.coty.L * (.35 + .65 * lisse((t + 1) / 9)), C.d, C.t, 1, B.coty.W || 1); } P.haut = Math.max(P.haut, hy + B.coty.L * .7); } if (P.haut < .02) P.haut = .02; }
    /* le chevelu : une racine qui plonge, des latérales */
    var zr = S.zr() * .9, n = E.eau.lat || 11, rr = lin('#cdbb92'), cr = lisse(tv / (J.fleur * .8)); if (E.vivace) rr = melange(rr, lin('#8a6a48'), cr); if (S.arrache) return; var piv = E.eau.pivot, bout = zr * lisse(tv / (J.levee * 2.2) * .5 + cr * .5); if (tv > J.levee * .3) {
      if (piv) P.fil([O(0, -pr, 0), O(.006, -bout * .35, .004), O(-.004, -bout * .7, 0), O(.004, -bout, .004)], E.arch.r ? Math.max(.0012, E.arch.r * .7 * cr) : .002, .0006, rr);
      for (i = 0; i < n; i++) { var h = hach(i, G + .3), q = lisse((tv - J.levee * .6 - i * 1.6) / (J.fleur * .7)); if (q <= .02) continue; var a = i * OR, dep = piv ? -pr - bout * .75 * (i / n) : -pr * .6, L = zr * (piv ? .75 : 1.05) * (.6 + .6 * h) * q, ou2 = piv ? 1.15 : .35 + .9 * h, p = [Math.cos(a) * .004, dep, Math.sin(a) * .004], pts = [O(p[0], p[1], p[2])]; for (var s = 1; s <= 4; s++) { var u = s / 4, w = ou2 * (1 - .45 * u); pts.push(O(p[0] + Math.cos(a + .35 * Math.sin(s * 2.1 + i)) * L * u * Math.sin(w), dep - L * u * Math.cos(w), p[2] + Math.sin(a + .35 * Math.sin(s * 2.1 + i)) * L * u * Math.sin(w))); } P.fil(pts, E.vivace ? Math.max(.0013, (P.r0 || 0) * .42 * (.6 + .6 * h)) : .0013, .0004, rr); }
    }
    var R = E.racine; if (R) for (i = 0; i < R.n; i++) { var t1 = R.de + i * (R.pas || 0), g_ = lisse((tv - t1) / R.dG); if (g_ <= .01) continue; var hh = hach(i * 2.7, G + 1.1), q2 = S.q(t1, t1 + R.dG), k = R.k * (.10 + .90 * Math.pow(g_, .8)) * (.45 + .55 * q2) * (.82 + .36 * hh), a3 = i * OR + G, or = R.organe2 && i % 2 ? E.id + '.racine2' : E.id + '.racine', y3 = R.axe || norm([Math.cos(a3) * Math.sin(R.ouv), -Math.cos(R.ouv), Math.sin(a3) * Math.sin(R.ouv)]), y3b = S.coupe ? (y3 = [y3[0], y3[1], Math.abs(y3[2]) * .6]) : y3, p3 = O(Math.cos(a3) * (R.r0 || 0), -(R.prof || .03), Math.sin(a3) * (R.r0 || 0)); P.pose(or, p3, y3, [-Math.sin(a3), .1, Math.cos(a3)], k, R.couleur ? lin(R.couleur) : [1, 1, 1]); var gr = R.g * Math.pow(k / R.k, 3); P.racines.push({ g: gr }); P.vue.racine.push({ p: p3, y: y3, k: k, g: gr }); }
  }
  var OUTILS = { lisse: lisse, lin: lin, melange: melange, degrade: degrade, hach: hach, norm: norm, plus: plus, tourner: tourner, crx: crx, OR: OR, HAUT: HAUT, optique: optique, teinte: teinte, fructifier: fructifier };
  function plan(S) { var E = S.E, P = new Plan(); if (S.mort != null) P.sec = lisse((S.j - S.mort) / 12); if (!S.arrache) { if (E.arch.type === 'liane') liane(E, S, P); else if (E.arch.type === 'touffe') touffe(E, S, P); else if (E.arch.type === 'arbuste') arbuste(E, S, P); else dresse(E, S, P); } else if (E.arch.type === 'liane') support(P, E.arch, S.sq.S); dessous(E, S, P); if (P.haut < .03) P.haut = .03; return P; }

  /* ================================================================== l'image (three.js, WebGLRenderer) */
  var VENT = 'uniform float kwT, kwV, kwP;\nattribute vec4 kwA;\nvec3 kwVent(vec3 p){ float H=max(kwA.z,.05), h=clamp(p.y/H,0.,1.3), a=kwV*kwA.w*h*h*min(H,1.6)*.055, w=6.2832*(.34+.55/sqrt(H+.3)); float s=sin(kwT*w+p.x*.9+p.z*.7), s2=sin(kwT*w*2.63+p.x*2.9-p.z*2.1); return vec3((.55+.45*s)*a+s2*a*.22, -a*a*.35/H, (s*.32+s2*.24)*a); }\n';
  function vertex(sh, genre) {
    var bois = genre === 'bois'; sh.vertexShader = VENT + (genre === 'feuille' ? 'attribute vec3 kwTr; varying vec3 vTr;\n' : '') + 'varying float vPig;\n' + sh.vertexShader.replace('#include <begin_vertex>', bois ? 'vec3 transformed = vec3(position); transformed.xz *= mix(1., kwA.x, clamp(position.y,0.,1.));' :
      'vec3 transformed = vec3(position);' + (genre === 'fruit' ? '' : ' { float b = kwV*(.42+.3*kwA.w)*sin(kwT*(4.5+4.*kwA.y)+kwA.y*43.)*.6 + kwP*(.10+.08*kwA.y), c=cos(b), s=sin(b); transformed.yz = mat2(c,-s,s,c)*transformed.yz; }') + (genre === 'feuille' ? ' transformed.x *= kwA.x; vTr = kwTr;' : ''))
      .replace('#include <color_vertex>', '#ifdef USE_COLOR_ALPHA\nvPig = color.a; vColor = vec4( color.rgb, 1. );\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = mix( color.rgb, color.rgb * instanceColor.rgb, color.a );\n#endif\n#endif')
      .replace('#include <project_vertex>', 'vec4 mvPosition = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix*mvPosition;\n#endif\nmvPosition.xyz += kwVent(mvPosition.xyz);\nmvPosition = modelViewMatrix*mvPosition;\ngl_Position = projectionMatrix*mvPosition;')
      .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\nvec4 worldPosition = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nworldPosition = instanceMatrix*worldPosition;\n#endif\nworldPosition.xyz += kwVent(worldPosition.xyz);\nworldPosition = modelMatrix*worldPosition;\n#endif');
  }
  /* gouttes posées : une grille de perles d'eau dans le repère de la feuille ou du fruit, qui grossissent avec la pluie */
  var GOUTTES = '\nif (kwG > .01) { vec2 q = vMapUv * KWN, ce = floor(q); vec2 al = fract(sin(vec2(dot(ce, vec2(127.1, 311.7)), dot(ce, vec2(269.5, 183.3)))) * 43758.5453); vec2 f = fract(q) - .5 - (al - .5) * .55; float ra = .30 * step(1. - kwG * .75, al.x) * (.45 + .55 * al.y), r = length(f) / max(ra, 1e-3); if (r < 1. && ra > 0.) { float hh = sqrt(1. - r * r); vec3 tx = normalize(dFdx(vViewPosition)), ty = normalize(cross(normal, tx)); normal = normalize(normal * (.55 + hh) + (tx * f.x + ty * f.y) / ra * .85); roughnessFactor = .06; diffuseColor.rgb *= .80 + .35 * hh; } }';
  function creer(o) {
    var T = o.THREE, G = new T.Group(), LOTS = {}, un = { kwT: { value: 0 }, kwV: { value: .15 }, kwP: { value: 0 }, kwG: { value: 0 } }, mats = {}, M = {}, pieds = [], sale = true, derniere = null, prof = {}, fins = o.fins || { feuille: 260, fleur: 18, fruit: 26, bois: 160 }; G.name = 'KwFX Potager'; if (o.scene) o.scene.add(G);
    function lot(nom, scene) { var q = { geo: {}, tex: null, rel: null }; scene.updateMatrixWorld(true); scene.traverse(function (x) { if (!x.isMesh) return; q.geo[x.name.replace(/\./g, '')] = x.geometry; if (!q.tex && x.material.map) { q.tex = x.material.map; q.rel = x.material.normalMap; q.tex.anisotropy = 8; } }); LOTS[nom] = q; }
    Object.keys(o.organes || {}).forEach(function (k) { lot(k, o.organes[k]); });
    var genreDe = function (nom) { return /^commun\.(bois|tronc|gaulette)$|\.tige$/.test(nom) ? 'bois' : /(feuille|cotyledon|couronne|gaine|vrille)$/.test(nom) ? 'feuille' : /(fleur|male|bouton)$/.test(nom) ? 'fleur' : 'fruit'; };
    function matiere(genre, L, E, nom) {
      var seul = genre === 'fruit' && !/^commun/.test(nom) || genre === 'feuille', k = genre + L + (seul ? E.id + (genre === 'fruit' ? nom : '') : ''); if (mats[k]) return mats[k]; var R = E.fruit || {}, f = E.feuille, racine = /racine|ronde|plate|bulbille/.test(nom), rug = genre === 'feuille' ? f.rug || .5 : genre === 'fleur' ? .55 : genre === 'bois' ? .82 : racine ? .92 : R.rug || .5, t = new T.MeshPhysicalMaterial({ map: LOTS[L].tex, normalMap: LOTS[L].rel, vertexColors: true, roughness: rug, metalness: 0, side: T.DoubleSide }); if (genre === 'fruit' && !racine && R.vernis) { t.clearcoat = R.vernis; t.clearcoatRoughness = .12; } t.color.setScalar(2.92); if (genre === 'fleur') t.color.setRGB(3.0, 2.92, 2.80); var ns = genre === 'feuille' ? f.relief || .60 : genre === 'fruit' ? .55 : .7; t.normalScale.set(ns, ns); t.name = 'KwFX Potager ' + k; t.userData.rug = rug;
      var dos = f.dos ? lin(f.dos[0]).concat(f.dos[1]) : [0, 0, 0, 0], u2 = { kwB: { value: new T.Vector4(dos[0], dos[1], dos[2], dos[3]) }, kwD: { value: new T.Vector2(f.dessous ? f.dessous[0] : 1.35, f.dessous ? f.dessous[1] : .03) } };
      t.onBeforeCompile = function (sh) {
        Object.assign(sh.uniforms, un, u2); vertex(sh, genre); var fr = sh.fragmentShader; fr = 'uniform float kwG; uniform vec2 kwD; uniform vec4 kwB; varying float vPig;\n' + (genre === 'feuille' ? 'varying vec3 vTr;\n' : '') + '#define KWN ' + (genre === 'fruit' ? '90.' : '110.') + '\n' + fr;
        fr = fr.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 kd = max( material.diffuseColor, vec3( .002 ) ), ki = reflectedLight.indirectDiffuse / kd; reflectedLight.indirectDiffuse = mix( ki, vec3( dot( ki, vec3( .3333 ) ) ) * vec3( 1.05, 1.02, .93 ), ' + (genre === 'fleur' ? '.85' : '.60') + ' ) * kd; }');
        if (genre === 'feuille') { fr = fr.replace('#include <color_fragment>', '#include <color_fragment>\nfloat kwCl = sampledDiffuseColor.g / .342; if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb*kwD.x + kwD.y, kwB.rgb * kwCl, kwB.a), vPig);');
          fr = fr.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\nvec3 kwTrans; void RE_Direct_Kw( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n reflectedLight.directDiffuse += saturate( dot( - geometryNormal, directLight.direction ) ) * directLight.color * RECIPROCAL_PI * kwTrans;\n}\n#undef RE_Direct\n#define RE_Direct RE_Direct_Kw').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nkwTrans = vTr * vPig * 1.15 / max( .55, kwCl );'); }
        else if (genre === 'fleur') fr = fr.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\nvoid RE_Direct_Kw( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {\n RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n reflectedLight.directDiffuse += saturate( dot( - geometryNormal, directLight.direction ) ) * directLight.color * RECIPROCAL_PI * material.diffuseColor * .45;\n}\n#undef RE_Direct\n#define RE_Direct RE_Direct_Kw');
        if (genre === 'feuille' || genre === 'fruit') fr = fr.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + GOUTTES); sh.fragmentShader = fr;
      };
      t.customProgramCacheKey = function () { return 'kwpotager1' + genre + (t.clearcoat ? 'v' : ''); }; mats[k] = t; return t;
    }
    function profondeur(genre) { var k = genre === 'bois' ? 'bois' : genre === 'fruit' ? 'fruit' : 'fleur'; if (prof[k]) return prof[k]; var d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); d.onBeforeCompile = function (sh) { Object.assign(sh.uniforms, un); vertex(sh, k); }; d.customProgramCacheKey = function () { return 'kwpotagerp1' + k; }; return (prof[k] = d); }
    function maille(cle, L, nom, h, n, genre, E) {
      var m = M[cle]; if (m && m.cap >= n) return m; if (m) jeter(cle); var s = LOTS[L].geo[(nom + h).replace(/\./g, '')]; if (!s) throw new Error('organe absent du modèle : ' + L + ' / ' + nom + h); var cap = Math.max(8, Math.ceil(n * 1.3)), q = new T.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach(function (a) { if (s.attributes[a]) q.setAttribute(a, s.attributes[a]); }); q.setIndex(s.index); var A = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), R = null; q.setAttribute('kwA', A); if (genre === 'feuille') { R = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); q.setAttribute('kwTr', R); } if (!s.boundingSphere) s.computeBoundingSphere(); q.boundingSphere = s.boundingSphere;
      var me = new T.InstancedMesh(q, matiere(genre, L, E, nom), cap); me.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); me.castShadow = me.receiveShadow = true; me.customDepthMaterial = profondeur(genre); me.frustumCulled = false; me.name = cle; G.add(me); return (M[cle] = { mesh: me, cap: cap, a: A, t: R, tri: (s.index ? s.index.count : s.attributes.position.count) / 3 });
    }
    function jeter(k) { G.remove(M[k].mesh); M[k].mesh.geometry.dispose(); M[k].mesh.dispose(); delete M[k]; }
    var S = {};      /* listes réunies de tous les pieds : clé = lot | organe */
    function reunir() {
      S = {}; pieds.forEach(function (w) { var P = w.pied.plan(), E = w.pied.E, L = E.lot, x = w.x || 0, y = w.y || 0, z = w.z || 0, ca = Math.cos(w.tour || 0), sa = Math.sin(w.tour || 0), so = E.arch.souple == null ? 1 : E.arch.souple, H = Math.max(.12, P.haut); w.version = w.pied.version; w.plan = P;
        Object.keys(P.o).forEach(function (nom) { var l = P.o[nom], ge = genreDe(nom), k = L + '|' + nom, s = S[k] || (S[k] = { L: L, nom: nom, ge: ge, E: E, f: [], c: [], t: [], a: [], n: 0, pres: null }); for (var i = 0; i < l.n; i++) { var j = i * 16, m = l.m; for (var c = 0; c < 4; c++) { var X = m[j + c * 4], Y = m[j + c * 4 + 1], Z = m[j + c * 4 + 2]; s.f.push(X * ca + Z * sa + (c === 3 ? x : 0), Y + (c === 3 ? y : 0), -X * sa + Z * ca + (c === 3 ? z : 0), m[j + c * 4 + 3]); } s.c.push(l.c[i * 3], l.c[i * 3 + 1], l.c[i * 3 + 2]); s.t.push(l.t[i * 3], l.t[i * 3 + 1], l.t[i * 3 + 2]); s.a.push(l.a[i * 2], l.a[i * 2 + 1], H, nom === 'commun.gaulette' ? 0 : so); s.n++; } }); });
      Object.keys(M).forEach(function (k) { M[k].mesh.count = 0; M[k].mesh.visible = false; }); Object.keys(S).forEach(function (k) { var s = S[k], q = maille(k + '.b', s.L, s.nom, '.b', s.n, s.ge, s.E); s.f = Float32Array.from(s.f); q.mesh.instanceMatrix.array.set(s.f); q.mesh.instanceColor.array.set(s.c); q.a.array.set(s.a); if (q.t) { q.t.array.set(s.t); q.t.needsUpdate = true; } q.mesh.count = s.n; q.mesh.visible = s.n > 0; q.mesh.instanceMatrix.needsUpdate = q.mesh.instanceColor.needsUpdate = q.a.needsUpdate = true; }); sale = true;
    }
    /* de près, l'organe fin remplace l'organe léger, les plus proches d'abord */
    function finesse(cam) {
      var v = cam.position, ox = G.position.x, oy = G.position.y, oz = G.position.z; if (!sale && derniere && Math.hypot(v.x - derniere[0], v.y - derniere[1], v.z - derniere[2]) < .03 * derniere[3]) return; var pp = 1e9;
      Object.keys(S).forEach(function (k) { var s = S[k], f = s.f, E = s.E, T0 = (s.ge === 'feuille' ? (E.feuille.long || .1) * E.feuille.k * 11 : s.ge === 'fleur' ? Math.max(.35, (E.vueFleur || .06) * 14) : s.ge === 'fruit' ? (E.fruit && E.fruit.long || .12) * 14 : .5) * (o.loin || 1), max = Math.min(fins[s.ge], E.fins && E.fins[s.ge] || 1e9), c = []; if (s.nom === 'commun.gaulette') T0 = 1.6;
        for (var i = 0; i < s.n; i++) { var j = i * 16 + 12, d = Math.hypot(f[j] - v.x + ox, f[j + 1] - v.y + oy, f[j + 2] - v.z + oz); if (d < pp) pp = d; if (d < T0) c.push([d, i]); } c.sort(function (a, b) { return a[0] - b[0]; }); c = c.slice(0, max).map(function (x) { return x[1]; }); var cle = c.slice().sort(function (a, b) { return a - b; }).join(); if (cle === s.pres) return; s.pres = cle; var L = M[k + '.b'], a = L.mesh.instanceMatrix.array; a.set(f); c.forEach(function (i) { a.fill(0, i * 16, i * 16 + 16); }); L.mesh.instanceMatrix.needsUpdate = true; if (!c.length) { if (M[k + '.h']) { M[k + '.h'].mesh.count = 0; M[k + '.h'].mesh.visible = false; } return; }
        var h = maille(k + '.h', s.L, s.nom, '.h', Math.min(max, Math.max(8, s.n)), s.ge, E); c.forEach(function (i, q) { h.mesh.instanceMatrix.array.set(f.subarray(i * 16, i * 16 + 16), q * 16); for (var w = 0; w < 3; w++) { h.mesh.instanceColor.array[q * 3 + w] = s.c[i * 3 + w]; if (h.t) h.t.array[q * 3 + w] = s.t[i * 3 + w]; } for (w = 0; w < 4; w++) h.a.array[q * 4 + w] = s.a[i * 4 + w]; }); h.mesh.count = c.length; h.mesh.visible = true; h.mesh.instanceMatrix.needsUpdate = h.mesh.instanceColor.needsUpdate = h.a.needsUpdate = true; if (h.t) h.t.needsUpdate = true; }); derniere = [v.x, v.y, v.z, Math.max(.05, pp)]; sale = false;
    }
    var R = {
      objet: G, version: VERSION, lot: lot, pieds: pieds,
      /** poser(pied, { x, y, z, tour }) : montre un pied ; plusieurs pieds partagent les mêmes maillages */
      poser: function (pied, q) { var w = Object.assign({ pied: pied, version: -1 }, q || {}); if (!LOTS[pied.E.lot]) throw new Error('modèle du lot « ' + pied.E.lot + ' » non chargé'); pieds.push(w); return w; },
      enlever: function (w) { var i = pieds.indexOf(w); if (i >= 0) pieds.splice(i, 1); reunir(); }, vider: function () { pieds.length = 0; Object.keys(M).forEach(jeter); S = {}; },
      maj: function (dt, cam) { un.kwT.value += dt || 0; if (pieds.some(function (w) { return w.version !== w.pied.version; })) reunir(); if (cam && o.loin !== false) finesse(cam); }, vent: function (v) { un.kwV.value = v; },
      pluie: function (v) { un.kwP.value = v; un.kwG.value = v; Object.keys(mats).forEach(function (k) { if (/^(feuille|fruit)/.test(k)) mats[k].roughness = mats[k].userData.rug * (1 - .45 * v); }); },
      etat: function () { var tri = 0, inst = 0; Object.keys(M).forEach(function (k) { tri += M[k].tri * M[k].mesh.count; inst += M[k].mesh.count; }); return { triangles: Math.round(tri), organes: inst, maillages: Object.keys(M).filter(function (k) { return M[k].mesh.count; }).length }; },
      liberer: function () { R.vider(); if (G.parent) G.parent.remove(G); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); Object.keys(prof).forEach(function (k) { prof[k].dispose(); }); mats = {}; }
    }; return R;
  }

  var SAVOIR = { sujet: 'potager', module: 'KwFX_POTAGER', moduleNom: 'kwelafe-fx-potager.js', version: VERSION, date: '2026-12-22',
    resume: 'Trente-six fruits et légumes du potager et de la kour de La Réunion, vivants de la graine à la fin : chaleur, eau, pousse, fleurs, fruits, racines, récolte.', regles: [
    'Une plante du potager naît d\'une graine, d\'une bouture, d\'un rhizome, d\'un rejet ou du fruit entier (chouchou), et sa vie se calcule jour après jour avant toute image.',
    'La vitesse vient de la chaleur reçue : la même plante pousse plus lentement dans les Hauts ; ne jamais écrire une durée sans dire à quelle altitude.',
    'Pas assez d\'eau : elle ralentit, ses feuilles pendent, les fleurs coulent ; ce qui est né pendant la soif reste petit.',
    'Chaque plante a son port : liane sur treille, claie ou tipi de gaulettes, tige dressée, touffe de tiges sortie d\'un rhizome, rameaux qui se couchent ; choisir le vrai port avant de modeler.',
    'Un arbre de la kour pousse par poussées : des pousses neuves sortent ensemble, puis il se repose ; les fleurs viennent avec certaines poussées, à certains mois. Ne pas le faire pousser nœud après nœud comme un légume.',
    'Dans un arbre, un bourgeon qui n\'a plus de lumière sèche et tombe : c\'est ce qui vide le dedans et garnit le dehors.',
    'Une liane cherche la lumière sur sa treille, elle ne tourne pas au hasard ; le fruit pend sous la treille.',
    'Ne pas refaire ici une plante qui vit déjà dans un autre labo (letchi, vanille, bananier, manguier, canne, café, géranium...) : KwFX_POTAGER.INVENTAIRE dit où elle est.',
    'Une valeur sans source reste un « repère à valider ».'] };
  var API = { version: VERSION, inscrire: function (E) { ESPECES[E.id] = E; if (ORDRE.indexOf(E.id) < 0) ORDRE.push(E.id); return E; }, especes: function () { return ORDRE.map(function (i) { return ESPECES[i]; }); }, fiche: function (id) { return ESPECES[id]; }, semer: function (id, o) { if (!ESPECES[id]) throw new Error('plante inconnue : ' + id); return new Pied(ESPECES[id], o); }, creer: creer, INVENTAIRE: INVENTAIRE, SOURCES: SOURCES, OUTILS: OUTILS, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); }, chaleur: chaleur };
  g.KwFX_POTAGER = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
