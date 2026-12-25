/*!
 * KwFX Trafic v1.0 : les conducteurs non joueurs (25 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Demande de KWélafé : des trajets naturels et au hasard, le code de la route, chacun dans sa voie, et des conducteurs qui réagissent à notre présence.
 * Calcul pur (testé sous Node), en mètres. Le labo de la voirie roule avec KwFX_TRAFIC.monde(), Papang prend les mêmes règles.
 *
 *   KwFX_TRAFIC.choisir(options, rnd)        options : [{ virage (radians, + = à gauche), rang (1 = grand axe) }] ; rend l'indice choisi
 *   KwFX_TRAFIC.aDroite(moi, autre)          vrai si l'autre arrive de ma droite ({x, z, cap} ; cap 0 = +z)
 *   KwFX_TRAFIC.stop(memoire, id, v, dt)     arrêt complet d'une seconde à un stop : rend vrai tant qu'il faut rester arrêté
 *   KwFX_TRAFIC.reaction(moi, gene, t)       moi {cap, v, la} ; gene {long (m devant), cote (m, + = à gauche), pieton, bouge} ; t : temps déjà bloqué
 *                                            rend { vmax, distance (où s'arrêter, ou null), ecart (m, décalage dans la voie), klaxon, detresse }
 *   M = KwFX_TRAFIC.monde(voies, { graine })  voies orientées [{ id, p: [[x, z]], v (km/h), rond, rang }] ; M.ajouter(), M.pas(dt, gens), M.autos
 */
(function (global) {
  'use strict';
  var PHI = (1 + Math.sqrt(5)) / 2, PI = Math.PI;
  var REGLES = { acc: 1.9, frein: 3, temps: 1.4, ecart: 2.5, ville: 50, pieton: 20, arretStop: 1, klaxon: 2.5, detresse: 7 };
  function norme(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function suite(graine) { var n = graine || 1; return function () { n++; return (n * PHI * 7.13 + n * n * .1031) % 1; }; }

  /* tout droit et grands axes préférés, mais tout reste possible : on ne tourne pas en rond */
  function choisir(options, rnd) {
    if (!options.length) return -1;
    var p = options.map(function (o) { var a = Math.abs(o.virage || 0); return (a < .5 ? 3 : a < 2.2 ? 1.3 : .06) * (1 + 1.2 / (o.rang || 3)); }), s = p.reduce(function (a, b) { return a + b; }, 0), r = rnd() * s;
    for (var i = 0; i < p.length; i++) { r -= p[i]; if (r <= 0) return i; }
    return p.length - 1;
  }
  /* l'autre vient de ma droite : il est à ma droite et il roule vers ma gauche */
  function aDroite(moi, autre) {
    var s = Math.sin(moi.cap), c = Math.cos(moi.cap), dx = autre.x - moi.x, dz = autre.z - moi.z, cote = dx * c - dz * s, sens = Math.sin(autre.cap) * c - Math.cos(autre.cap) * s;
    return cote < -1 && sens > .4;
  }
  function stop(memoire, id, v, dt) {
    if (memoire.fait === id) return false;
    if (memoire.stop !== id) { memoire.stop = id; memoire.t = 0; }
    if (v < .15) memoire.t += dt;
    if (memoire.t >= REGLES.arretStop) { memoire.fait = id; return false; }
    return true;
  }
  /* quelqu'un près de ma route : je ralentis, je m'écarte, je m'arrête, je préviens. Jamais je ne continue comme s'il n'était pas là. */
  function reaction(moi, g, attente) {
    var R = { vmax: Infinity, distance: null, ecart: 0, klaxon: false, detresse: false };
    if (!g || g.long < -1 || g.long > Math.max(18, moi.v * moi.v / (2 * REGLES.frein) + 14)) return R;
    var libre = Math.abs(g.cote) - (moi.la || 1.8) / 2;          // ce qui reste entre la carrosserie et lui
    if (libre < .55) {                                            // dans la voie
      R.distance = Math.max(0, g.long - (g.pieton ? 3 : 2)); R.vmax = REGLES.pieton / 3.6;
      if (attente > REGLES.klaxon && g.long < 12) R.klaxon = true;
      if (attente > REGLES.detresse) R.detresse = true;
    } else if (libre < 2.6) {                                     // au bord : au pas, et un petit écart dans la voie
      R.vmax = (libre < 1.2 ? 14 : REGLES.pieton) / 3.6; R.ecart = (g.cote > 0 ? -1 : 1) * borne(1.3 - libre, 0, .5);
      if (g.pieton && g.bouge && libre < 1.6) R.distance = Math.max(0, g.long - 4);   // il avance vers la chaussée : on lui laisse la place
    }
    return R;
  }
  function idm(v, v0, trou, dv, s0) {
    var a = REGLES.acc * (1 - Math.pow(v / Math.max(.1, v0), 4));
    if (trou < Infinity) { var st = s0 + Math.max(0, v * REGLES.temps + v * dv / (2 * Math.sqrt(REGLES.acc * REGLES.frein))); a = Math.min(a, REGLES.acc * (1 - Math.pow(v / Math.max(.1, v0), 4) - Math.pow(st / Math.max(trou, .2), 2))); if (trou < .4) a = Math.min(a, -REGLES.frein); }
    return a;
  }

  /* ---------------------------------------------------------------- un petit monde de voies orientées (le labo) */
  function preparer(v, k) {
    var p = [v.p[0]], i; for (i = 1; i < v.p.length; i++) { var a = v.p[i - 1], b = v.p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 2)); for (var j = 1; j <= n; j++) p.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    var S = [0]; for (i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { id: v.id || 'v' + k, p: p, S: S, L: S[S.length - 1], v: (v.v || REGLES.ville) / 3.6, rond: !!v.rond, rang: v.rang || 3, sorties: [], entre: false };
  }
  function capEn(V, i) { var a = V.p[Math.max(0, Math.min(V.p.length - 2, i))], b = V.p[Math.max(1, Math.min(V.p.length - 1, i + 1))]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  /* d'où peut-on passer d'une voie à l'autre : au bout d'une voie, ou au départ d'une voie qui quitte une autre */
  function relier(L, portee) {
    function ajoute(A, i, B, j) {
      var d = norme(capEn(B, j) - capEn(A, i)), a = A.p[i], b = B.p[j], av = (b[0] - a[0]) * Math.sin(capEn(A, i)) + (b[1] - a[1]) * Math.cos(capEn(A, i));
      if (Math.abs(d) > 2.3 || av < -2 || B.L - B.S[j] < 6 && !B.sorties.length && j > 0) return;
      if (A.sorties.some(function (s) { return s.B === B && Math.abs(s.i - i) < 8; })) return;
      A.sorties.push({ i: i, B: B, j: j, virage: d }); B.entre = true;
    }
    L.forEach(function (A) {
      var fin = A.p.length - 1, a = A.p[fin];
      L.forEach(function (B) {
        if (B === A) { if (A.rond) ajoute(A, fin, A, 0); return; }
        var m = -1, md = portee; for (var j = 0; j < B.p.length - 1; j++) { var d = Math.hypot(B.p[j][0] - a[0], B.p[j][1] - a[1]); if (d < md) { md = d; m = j; } }
        if (m >= 0) ajoute(A, fin, B, B.rond ? (m + 4) % (B.p.length - 1) : Math.min(B.p.length - 2, m + 2));
        var b = B.p[0], n = -1, nd = portee; for (var i = 2; i < A.p.length - 1; i++) { var e = Math.hypot(A.p[i][0] - b[0], A.p[i][1] - b[1]); if (e < nd) { nd = e; n = i; } }
        if (n >= 0) ajoute(A, Math.max(1, n - 3), B, Math.min(B.p.length - 2, 2));
      });
    });
    L.forEach(function (A) { A.sorties.sort(function (x, y) { return x.i - y.i; }); });
  }
  function monde(voies, o) {
    o = o || {}; var L = voies.map(preparer), rnd = suite(o.graine || 3), autos = [], T = 0, num = 0; relier(L, o.portee || 14);
    var departs = L.filter(function (v) { return !v.entre; }); if (!departs.length) departs = L;

    /* le chemin d'une auto : une suite de points qu'on prolonge au fur et à mesure */
    function pousser(a, q, V) { var b = a.ch[a.ch.length - 1]; var d = b ? Math.hypot(q[0] - b.x, q[1] - b.z) : 0; if (b && d < .05) return; a.ch.push({ x: q[0], z: q[1], u: b ? b.u + d : 0, V: V }); }
    function prolonger(a) {
      var garde = 0;
      while (a.ch[a.ch.length - 1].u - a.u < 60 && garde++ < 40 && !a.bout) {
        var V = a.V, i = a.i, ouvertes = V.sorties.filter(function (s) { return s.i >= i; });
        var jalon = ouvertes.length ? ouvertes[0].i : V.p.length - 1, ici = ouvertes.filter(function (s) { return s.i <= jalon + 3; }), k;
        for (k = i + 1; k <= jalon; k++) pousser(a, V.p[k], V);
        a.i = jalon;
        var opts = ici.map(function (s) { return { virage: s.virage, rang: s.B.rang, s: s }; });
        if (jalon < V.p.length - 1) opts.push({ virage: 0, rang: V.rang, s: null });
        var c = opts[choisir(opts, rnd)];
        if (!c) { a.bout = true; break; }
        if (!c.s) { var apres = V.sorties.filter(function (s) { return s.i > jalon + 3; }); var t = apres.length ? apres[0].i : V.p.length - 1; for (k = jalon + 1; k <= t; k++) pousser(a, V.p[k], V); a.i = t; if (!apres.length && !V.sorties.some(function (s) { return s.i === V.p.length - 1; })) a.bout = true; continue; }
        var B = c.s.B, j = c.s.j, P0 = [a.ch[a.ch.length - 1].x, a.ch[a.ch.length - 1].z], P3 = B.p[j], h0 = capEn(V, jalon), h1 = capEn(B, j), r = Math.hypot(P3[0] - P0[0], P3[1] - P0[1]) * .42;
        var P1 = [P0[0] + Math.sin(h0) * r, P0[1] + Math.cos(h0) * r], P2 = [P3[0] - Math.sin(h1) * r, P3[1] - Math.cos(h1) * r], n = Math.max(2, Math.ceil(r / .8));
        var lien = a.ch.length;
        for (k = 1; k <= n; k++) { var f = k / n, g = 1 - f; pousser(a, [g * g * g * P0[0] + 3 * g * g * f * P1[0] + 3 * g * f * f * P2[0] + f * f * f * P3[0], g * g * g * P0[1] + 3 * g * g * f * P1[1] + 3 * g * f * f * P2[1] + f * f * f * P3[1]], B); }
        if (B !== V && a.ch[lien]) a.merges.push({ u: a.ch[lien - 1].u, B: B, virage: c.s.virage });
        a.V = B; a.i = j;
      }
    }
    function point(a, u) { var c = a.ch, i = 1; while (i < c.length - 1 && c[i].u < u) i++; var p = c[i - 1] || c[0], q = c[i] || p, f = borne((u - p.u) / Math.max(1e-6, q.u - p.u), 0, 1); return { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, cap: Math.atan2(q.x - p.x, q.z - p.z), V: q.V }; }
    function placer(a) { var p = point(a, a.u), s = Math.sin(p.cap), c = Math.cos(p.cap); a.x = p.x + c * a.ec; a.z = p.z - s * a.ec; a.cap = p.cap; }
    function libre(x, z, sauf, m) { return !autos.some(function (b) { return b !== sauf && b.actif && Math.hypot(b.x - x, b.z - z) < m; }); }
    function partir(a, partout) {
      for (var t = 0; t < 30; t++) {
        var V = partout ? L[rnd() * L.length | 0] : departs[rnd() * departs.length | 0], i = partout ? rnd() * Math.max(1, V.p.length - 3) | 0 : 0, q = V.p[i];
        if (!libre(q[0], q[1], a, 12) || (o.gene && o.gene(q[0], q[1]))) continue;
        a.V = V; a.i = i; a.u = 0; a.ch = []; a.merges = []; a.bout = false; a.v = partout ? 2 : V.v * .7; a.ec = 0; a.t = 0; a.mem = {}; a.actif = true;
        pousser(a, q, V); prolonger(a); if (a.ch.length < 2) continue; placer(a); return true;
      }
      a.actif = false; return false;
    }
    function ajouter(q) { q = q || {}; var a = { id: ++num, lg: q.lg || 4.2, la: q.la || 1.8, style: .88 + .2 * ((num * PHI) % 1), actif: false, klaxon: false, detresse: false, cligno: 0, frein: false, x: 0, z: 0, cap: 0, v: 0 }; autos.push(a); partir(a, true); return a; }

    /* où, sur mon chemin, se trouve ce point : distance devant et écart de côté (+ = à gauche) */
    function surChemin(a, x, z, loin) {
      var m = null, md = 1e9; for (var d = -1; d <= loin; d += 1.2) { var p = point(a, a.u + a.lg / 2 + d), e = Math.hypot(x - p.x, z - p.z); if (e < md) { md = e; m = { long: d, cote: (x - p.x) * Math.cos(p.cap) - (z - p.z) * Math.sin(p.cap), d: e }; } }
      return m && m.d < 5 ? m : null;
    }
    function pas1(dt, gens) {
      T += dt;
      autos.forEach(function (a) {
        if (!a.actif) { partir(a, false); return; }
        prolonger(a);
        var vue = a.lg + 8 + a.v * 1.6 + a.v * a.v / (2 * REGLES.frein), V = point(a, a.u).V || a.V, v0 = Math.min(V.v, REGLES.ville / 3.6) * a.style, trou = Infinity, dv = 0, s0 = REGLES.ecart, pourquoi = '';
        function voir(g, vv, marge, cause) { if (g < trou) { trou = g; dv = a.v - vv; s0 = marge; pourquoi = cause; } }
        /* les virages */
        var h = point(a, a.u + 4 + a.v).cap, courbe = Math.abs(norme(h - a.cap)); v0 *= borne(1.15 - courbe * .6, .3, 1);
        if (a.bout) voir(Math.max(0, a.ch[a.ch.length - 1].u - a.u) + 8, a.v, .5, '');
        /* celui de devant */
        autos.forEach(function (b) {
          if (b === a || !b.actif || Math.hypot(b.x - a.x, b.z - a.z) > vue + b.lg) return;
          var s = surChemin(a, b.x, b.z, vue); if (!s || s.long < 0) return;
          var meme = Math.cos(b.cap - a.cap);
          if (Math.abs(s.cote) < (a.la + b.la) / 2 + .1 && meme > -.3) voir(Math.max(0, s.long - (meme > .7 ? b.lg / 2 : b.lg / 2 + .6)), b.v * Math.max(0, meme), REGLES.ecart, 'file');
        });
        /* les priorités : l'anneau passe avant, une voie plus grande aussi, sinon à droite */
        a.cede = false;
        a.merges = a.merges.filter(function (m) { return m.u > a.u - 2; });
        a.merges.some(function (m) {
          var d = m.u - a.u - a.lg / 2; if (d < -1 || d > vue) return d > vue;
          var q = point(a, m.u + 6);
          var gene = autos.some(function (b) {
            if (b === a || !b.actif || point(b, b.u).V !== m.B) return false;
            var e = Math.hypot(q.x - b.x, q.z - b.z), vers = (q.x - b.x) * Math.sin(b.cap) + (q.z - b.z) * Math.cos(b.cap);
            if (!(vers > -3 && e < (b.v > .6 ? 8 + b.v * 2.5 : 5))) return false;
            return m.B.rond || m.B.rang < V.rang || Math.abs(m.virage) > .5 && (aDroite(a, b) || b.v > 1);
          });
          if (gene && a.t < 12) { voir(Math.max(0, d - 1), 0, .8, 'priorite'); a.cede = true; }
          return false;
        });
        autos.forEach(function (b) {   /* deux chemins qui se croisent sans se rejoindre : priorité à droite */
          if (b === a || !b.actif || Math.abs(Math.sin(b.cap - a.cap)) < .5 || Math.hypot(b.x - a.x, b.z - a.z) > vue + 12) return;
          var s = surChemin(a, b.x + Math.sin(b.cap) * (b.lg / 2 + 3), b.z + Math.cos(b.cap) * (b.lg / 2 + 3), vue);
          if (s && s.long > 0 && Math.abs(s.cote) < 2 && b.v > .3 && (aDroite(a, b) || V.rang > (point(b, b.u).V || V).rang) && a.t < 8) voir(Math.max(0, s.long - 3), 0, 1, 'priorite');
        });
        /* les gens : nous */
        var ecart = 0; a.klaxon = false; a.detresse = false;
        (gens || []).forEach(function (g) {
          var s = surChemin(a, g.x, g.z, vue); if (!s) return;
          var bouge = ((g.vx || 0) * (a.x - g.x) + (g.vz || 0) * (a.z - g.z)) > .2;
          var R = reaction(a, { long: s.long, cote: s.cote, pieton: true, bouge: bouge }, a.t);
          v0 = Math.min(v0, R.vmax); ecart = R.ecart || ecart; if (R.distance != null) voir(R.distance, 0, .3, 'vous'); if (R.klaxon) a.klaxon = true; if (R.detresse) a.detresse = true; if (R.vmax < Infinity) a.voit = T;
        });
        a.pourquoi = pourquoi;
        var acc = idm(a.v, v0, trou, dv, s0); acc = Math.max(acc, -REGLES.frein * 2.4);
        a.frein = acc < -.8 || a.v < .2; a.v = borne(a.v + acc * dt, 0, V.v * 1.1);
        a.ec += borne(ecart - a.ec, -.7 * dt, .7 * dt);
        /* le pas, puis la garantie : ni dans une autre voiture ni dans quelqu'un */
        var u0 = a.u, x0 = a.x, z0 = a.z, c0 = a.cap; a.u += a.v * dt; placer(a);
        var touche = autos.some(function (b) { if (b === a || !b.actif) return false; var d = Math.hypot(a.x - b.x, a.z - b.z); return d < Math.max(a.la, b.la) + .4 && d < Math.hypot(x0 - b.x, z0 - b.z); }) ||
          (gens || []).some(function (g) { var dx = g.x - a.x, dz = g.z - a.z, lo = dx * Math.sin(a.cap) + dz * Math.cos(a.cap), la = dx * Math.cos(a.cap) - dz * Math.sin(a.cap); return Math.abs(lo) < a.lg / 2 + .45 && Math.abs(la) < a.la / 2 + .35 && Math.hypot(g.x - a.x, g.z - a.z) < Math.hypot(g.x - x0, g.z - z0); });
        if (touche) { a.u = u0; a.x = x0; a.z = z0; a.cap = c0; a.v = 0; }
        var vus = (gens || []).length && pourquoi === 'vous';
        a.t = a.v < .3 ? a.t + dt : 0;
        var f = point(a, a.u + 14), vir = norme(f.cap - a.cap); a.cligno = a.detresse ? 2 : vir > .45 ? 1 : vir < -.45 ? -1 : 0;
        while (a.ch.length > 3 && a.ch[1].u < a.u - a.lg - 4) a.ch.shift();
        if (a.bout && a.ch[a.ch.length - 1].u - a.u < 1.5) partir(a, false);
        else if (a.t > 30 && !vus) partir(a, false);
      });
    }
    function pas(dt, gens) { dt = Math.min(dt, .2); var n = Math.ceil(dt / .05) || 1; for (var i = 0; i < n; i++) pas1(dt / n, gens); }
    return { voies: L, autos: autos, ajouter: ajouter, pas: pas, temps: function () { return T; } };
  }

  var API = { version: '1.0', REGLES: REGLES, choisir: choisir, aDroite: aDroite, stop: stop, reaction: reaction, monde: monde };
  var SAVOIR = {
    sujet: 'conducteurs non joueurs : trajets naturels, code de la route, voie, réactions au joueur', version: API.version, date: '2026-12-25', moduleNom: 'kwelafe-fx-trafic.js',
    resume: 'Les véhicules suivent leur voie, respectent feux, stops et priorités, choisissent leur chemin au hasard et réagissent au joueur.',
    quand: ['mettre des véhicules conduits par le jeu dans une rue', 'faire réagir des conducteurs au joueur'],
    regles: ['Chacun dans sa voie, à droite ; au plus 50 km/h en ville.', 'Feu, stop, anneau prioritaire, priorité à droite.', 'Devant quelqu’un : ralentir, s’écarter, s’arrêter, klaxonner si ça dure. Jamais le traverser.', 'Trajets au hasard, tout droit et grands axes préférés, sans demi-tour inutile.']
  };
  global.KwFX_TRAFIC = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
