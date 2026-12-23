/*!
 * KwFX Bestiaire, araignées v1.0 (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Cinq araignées de La Réunion, à charger après kwelafe-fx-bestiaire.js : babouk, bibe rouge, araignée cerf-volant, bibe verte, gobemouche gris.
 * Un moteur de déplacement s'ajoute au Bestiaire, « araignee » : huit pattes de trois segments, calculées à chaque image, qui se posent sur un plan
 * (un mur, une toile) et n'y glissent pas ; deux pattes voisines ne se lèvent jamais ensemble. Et KwFX_BESTIAIRE_ARAIGNEES.toile() : une toile en roue,
 * fil par fil, dans l'ordre où l'araignée les pose.
 *
 * Ce que le monde donne, en plus de B.monde() : M.plan { m (matrice du plan : x à droite, y en haut, z vers nous), zone [demi-largeur, demi-hauteur] } ;
 *   M.fente [x, y] où se cacher ; M.toile { T, fil, montrer(n), secouer(f), retraite [x, y] } ; M.nouvelleProie() une proie { l: [x, y], p, prise, emballe }
 */
(function (global) {
  'use strict';
  var B = global.KwFX_BESTIAIRE || (typeof require !== 'undefined' ? require('./kwelafe-fx-bestiaire.js') : null); if (!B || global.KwFX_BESTIAIRE_ARAIGNEES) return;
  var X = B.outils(), PI = Math.PI, borne = X.borne, mel = X.mel, vers = X.vers, lisse = X.lisse, angle = X.angle;
  function T() { return B.outils().T; }
  function hasard(g) { var a = g | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ============================================================ la toile en roue, dans l'ordre où elle est tissée */
  /* o : { R rayon, rayons, tours, moyeu [x, y] (rarement au milieu), graine }. Rend { fils: [{ a, b, type, l }], R, moyeu, longueur }. */
  function toile(o) {
    o = o || {}; var r = hasard(o.graine || 1), R = o.R || .16, n = o.rayons || 26, tours = o.tours || 22, C = o.moyeu || [0, R * .12], F = [], bord = [], i, j, L = 0;
    function fil(a, b, t) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-6) { F.push({ a: a, b: b, type: t, l: l }); L += l; } }
    var nb = 6, ancres = []; for (i = 0; i < nb; i++) { var a0 = i / nb * 2 * PI + .3 + (r() - .5) * .35, d = R * (1.18 + .30 * r()); ancres.push([Math.sin(a0) * d, Math.cos(a0) * d]); }
    for (i = 0; i < nb; i++) fil(ancres[i], ancres[(i + 1) % nb], 'cadre');
    function croise(an) { var dx = Math.sin(an), dy = Math.cos(an), m = 1e9; for (var k = 0; k < nb; k++) { var p = ancres[k], q = ancres[(k + 1) % nb], ex = q[0] - p[0], ey = q[1] - p[1], de = dx * ey - dy * ex; if (Math.abs(de) < 1e-9) continue; var t = ((p[0] - C[0]) * ey - (p[1] - C[1]) * ex) / de, u = ((p[0] - C[0]) * dy - (p[1] - C[1]) * dx) / de; if (t > 0 && u >= 0 && u <= 1 && t < m) m = t; } return m; }
    var angs = []; for (i = 0; i < n; i++) angs.push((i + (r() - .5) * .35) / n * 2 * PI); angs.forEach(function (an) { bord.push(croise(an)); });
    var ordre = angs.map(function (_, k) { return (k * 7) % n; }), vu = {}; ordre = ordre.concat(angs.map(function (_, k) { return k; })).filter(function (k) { return vu[k] ? false : (vu[k] = 1); });          // un rayon ici, un rayon en face : la toile reste tendue
    ordre.forEach(function (k) { fil(C, [C[0] + Math.sin(angs[k]) * bord[k], C[1] + Math.cos(angs[k]) * bord[k]], 'rayon'); });
    function tour(q0, q1, nt, type) { var pr = null, tot = nt * n; for (j = 0; j <= tot; j++) { var k = j % n, u = mel(q0, q1, j / tot), d = Math.min(bord[k] * .93, u * R * (1 + .10 * Math.sin(k / n * 2 * PI + 1)) * (1 + .012 * (r() - .5))), p = [C[0] + Math.sin(angs[k]) * d, C[1] + Math.cos(angs[k]) * d]; if (pr) fil(pr, p, type); pr = p; } }
    tour(.03, .13, 4, 'moyeu'); tour(1.05, .24, tours, 'gluant');          // le moyeu d'abord, puis la spirale gluante, du bord vers le milieu
    return { fils: F, R: R, moyeu: C, ancres: ancres, longueur: L };
  }

  /* ============================================================ moteur « araignee » */
  var v1, v2, v3, v4, v5, v6, q1, q2, q3, m1, m2, N_ = null; function outils() { if (v1) return; var t = T(); v1 = new t.Vector3(); v2 = new t.Vector3(); v3 = new t.Vector3(); v4 = new t.Vector3(); v5 = new t.Vector3(); v6 = new t.Vector3(); q1 = new t.Quaternion(); q2 = new t.Quaternion(); q3 = new t.Quaternion(); m1 = new t.Matrix4(); m2 = new t.Matrix4(); }
  function base(d, u, q) { v6.crossVectors(u, d).normalize(); var y = new (T().Vector3)().crossVectors(d, v6).normalize(); m1.makeBasis(v6, y, d); return q.setFromRotationMatrix(m1); }
  function posM(o, v) { return v.setFromMatrixPosition(o.matrixWorld); }
  var ARA = {
    creer: function (s, o) {
      outils(); var f = s.fiche.pattes, d = o.position || [0, 0, 0], V = T().Vector3; s.mode = 'surface'; s.quat = new (T().Quaternion)(); s.g = new V(d[0], d[1], 0); s.th = d[3] == null ? s.r() * 6.28 : d[3]; s.but = null; s.vBut = 1; s.allure = 0; s.v.set(0, 0, 0); s.n = new V(0, 0, 1); s.actif = false; s.leveAv = 0; s.leveBut = 0; s.abdoL = 0; s.abdoBut = 0; s.bas = 0; s.basBut = 0; s.mache = 0; s.saut = null; s.z = 0; s.L = s.fiche.pattes.corps * s.k * s.taille;
      s.melanger({ repos: 1 }, 1e-4, 1); s.mixer.update(0); s.objet.quaternion.identity(); s.objet.position.set(0, 0, 0); s.objet.scale.setScalar(1); s.objet.updateMatrixWorld(true); s.pattes = [];
      for (var i = 1; i <= 4; i++) ['G', 'D'].forEach(function (c) {
        var a = s.os['p' + i + 'a_' + c], b = s.os['p' + i + 'b_' + c], e = s.os['p' + i + 'c_' + c], pa = posM(a, new V()), pb = posM(b, new V()), pc = posM(e, new V()), di = pb.clone().sub(pa).normalize(), up = new V(0, 1, 0), inv = base(di, up, new (T().Quaternion)()).invert(), lb = pc.distanceTo(pb), la = pb.distanceTo(pa);
        s.pattes.push({ i: i, c: c, os: [a, b, e], off: [a, b, e].map(function (x) { m2.extractRotation(x.matrixWorld); return inv.clone().multiply(new (T().Quaternion)().setFromRotationMatrix(m2)); }), la: la, lb: lb, lc: lb * .26 / .34, an: Math.atan2(di.x, di.z), h: pa, pied: new V(), de: new V(), a: new V(), t: 1, d: .1, lv: 0 });
      });
      s.objet.scale.setScalar(s.taille); s.haut = f.haut * s.L; ARA.orienter(s); s.pattes.forEach(function (p) { p.pied.copy(ARA.place(s, p, 0, new V())); });
    },
    /* la place d'un pied sous le corps, dans le plan ; avance : poussée vers l'avant */
    place: function (s, p, avance, o) { var f = s.fiche.pattes, l = (p.la + p.lb + p.lc) * s.taille, e = (f.etale || [.78, .78, .74, .78])[p.i - 1] * (1 - .45 * (s.serre || 0)), a = p.an * (f.ouvre ? f.ouvre[p.i - 1] : 1), sx = Math.sin(a) * l * e + p.h.x * s.taille, sy = Math.cos(a) * l * e + p.h.z * s.taille + avance, c = Math.cos(s.th), d = Math.sin(s.th); return o.set(s.g.x + d * sy - c * sx, s.g.y + c * sy + d * sx, 0); },
    orienter: function (s) { var P = s.monde.plan; v1.set(Math.sin(s.th), Math.cos(s.th), s.pique || 0).normalize(); v2.set(0, 0, 1); base(v1, v2, q1); s.planQ = s.planQ || new (T().Quaternion)(); s.planQ.setFromRotationMatrix(P.m); s.quat.copy(s.planQ).multiply(q1); s.p.set(s.g.x, s.g.y, s.haut * (1 - .55 * s.bas) + s.z).applyMatrix4(P.m); s.n.set(0, 0, 1).applyQuaternion(s.planQ); s.cap = 0; },
    maj: function (s, dt) {
      var f = s.fiche.pattes, M = s.monde, Z = M.plan.zone, vm = f.vitesse * s.L, v = 0, er = 0, x0 = s.p.x, y0 = s.p.y, z0 = s.p.z; s.leveAv = vers(s.leveAv, s.leveBut, .12, dt); s.abdoL = vers(s.abdoL, s.abdoBut, .12, dt); s.bas = vers(s.bas, s.basBut, .10, dt); s.serre = vers(s.serre || 0, s.serreBut || 0, .25, dt);
      if (s.saut) {          // le bond : une parabole au-dessus du mur, un fil derrière elle
        var J = s.saut; J.t += dt; var u = borne(J.t / J.d, 0, 1); s.g.set(mel(J.a[0], J.b[0], u), mel(J.a[1], J.b[1], u), 0); s.z = J.h * 4 * u * (1 - u); s.pique = (J.h / J.l) * 3 * (1 - 2 * u); if (u >= 1) { s.saut = null; s.z = 0; s.pique = 0; s.pattes.forEach(function (p) { p.pied.copy(ARA.place(s, p, 0, v5)); p.t = 1; }); }
      } else {
        if (s.but) { var dx = s.but[0] - s.g.x, dy = s.but[1] - s.g.y, d = Math.hypot(dx, dy); er = d > .02 * s.L ? angle(Math.atan2(dx, dy) - s.th) : 0; v = Math.min(vm * s.vBut, d * 9) * lisse(1.5, .5, Math.abs(er)); if (d < .03 * s.L) v = 0; } else if (s.face != null) er = angle(s.face - s.th);
        var tour = borne(er * 9, -f.vire, f.vire); s.lac = vers(s.lac || 0, Math.abs(er) > .03 ? tour : 0, .04, dt); s.th = angle(s.th + s.lac * dt); s.allure = vers(s.allure, v, f.elan || .04, dt); if (s.allure < 1e-3 * s.L) s.allure = 0; s.g.x = borne(s.g.x + Math.sin(s.th) * s.allure * dt, -Z[0], Z[0]); s.g.y = borne(s.g.y + Math.cos(s.th) * s.allure * dt, -Z[1], Z[1]);
        M.animaux.forEach(function (a) { if (a === s || !a.pattes) return; var ex = s.g.x - a.g.x, ey = s.g.y - a.g.y, R = 1.1 * (s.L + a.L), D = Math.hypot(ex, ey); if (D < R && D > 1e-6) { s.g.x += ex / D * (R - D) * Math.min(1, dt * 5); s.g.y += ey / D * (R - D) * Math.min(1, dt * 5); } });
      }
      ARA.orienter(s); s.v.set((s.p.x - x0) / dt, (s.p.y - y0) / dt, (s.p.z - z0) / dt); if (s.v.length() > 3) s.v.set(0, 0, 0); s.actif = s.allure > .05 * vm;
      // les pas
      var fo = f.foulee * s.L, P = s.pattes, k; if (!s.saut) P.forEach(function (p, i) {
        ARA.place(s, p, 0, v3); var e = p.pied.distanceTo(v3), pr = P[i - 2], su = P[i + 2], ho = P[i ^ 1], libre = !(pr && pr.t < 1) && !(su && su.t < 1) && !(ho.t < 1); if (p.t >= 1 && ((e > (s.allure > 0 ? .42 : .16) * fo && libre) || e > 1.15 * fo || p.err > .02 * s.L)) { p.t = 0; p.de.copy(p.pied); p.d = borne(.36 * fo / Math.max(s.allure, .25 * vm), .022, .16); }
        if (p.t < 1) { p.t = Math.min(1, p.t + dt / p.d); ARA.place(s, p, .46 * fo * borne(s.allure / vm, 0, 1.2), p.a); k = lisse(0, 1, p.t); p.pied.lerpVectors(p.de, p.a, k); p.lv = .10 * (p.la + p.lb) * Math.sin(PI * p.t); } else p.lv = 0;
      });
      var A = s.action('repos'); if (A) A.timeScale = 1; s.melanger({ repos: 1 }, .1, dt);
    },
    finir: function (s, dt) {
      if (s.os.tete) s.os.tete.scale.setScalar(s.cocon ? 1 : 1e-4); v1.set(1, 0, 0).applyQuaternion(s.quat); if (Math.abs(s.abdoL) > .002) X.tournerMonde(s.os.abdomen, q2.setFromAxisAngle(v1, s.abdoL)); if (s.mache > .01) ['G', 'D'].forEach(function (c, i) { X.tournerMonde(s.os['chel_' + c], q2.setFromAxisAngle(v1, .35 * s.mache * Math.sin(s.t * 13 + i * 2))); });
      if (s.niveau === 'loin' && s.nb % 2) return; var P = s.monde.plan, k = s.taille, n = s.n, be = (s.fiche.pattes.pli || .42), i;
      s.pattes.forEach(function (p, j) {
        var H = posM(p.os[0], v1), F = v2.copy(p.pied); F.z = p.lv; if (s.saut) { ARA.place(s, p, (p.i < 3 ? .35 : -.45) * s.L, F); F.z = s.z + (p.i < 3 ? .10 : -.12) * s.L; }
        var lv = p.i === 1 || (p.i === 2 && s.leve2) ? s.leveAv : 0, to = s.toilette && p.i === s.toilette[0] && p.c === s.toilette[1] ? s.toilette[2] : 0; if (lv > .01) { F.z += lv * (.62 + .10 * Math.sin(s.t * (s.agite || 0) + (p.c === 'G' ? 0 : PI * (s.agiteD || 0)))) * (p.la + p.lb) * k; F.x += Math.sin(s.th) * lv * .10 * p.la; F.y += Math.cos(s.th) * lv * .10 * p.la; }
        F.applyMatrix4(P.m); if (to > .01) { posM(s.os['chel_' + p.c], v3).addScaledVector(n, -.10 * s.L); F.lerp(v3, to * (.86 + .14 * Math.sin(s.t * 9))); }
        var la = p.la * k, lb = p.lb * k, lc = p.lc * k, l2 = Math.sqrt(lb * lb + lc * lc + 2 * lb * lc * Math.cos(be)), U = v3.subVectors(F, H), D = borne(U.length(), Math.abs(la - l2) * 1.06, (la + l2) * .995); U.normalize(); var c = borne((la * la + D * D - l2 * l2) / (2 * la * D), -1, 1), sn = Math.sqrt(1 - c * c), K = v4.copy(n).addScaledVector(U, -n.dot(U)).normalize(); if (s.saut && p.i > 2) K.multiplyScalar(1);
        var ge = p.ge = (p.ge || new (T().Vector3)()).copy(H).addScaledVector(U, la * c).addScaledVector(K, la * sn), W = p.W = (p.W || new (T().Vector3)()).copy(H).addScaledVector(U, D).sub(ge), w = W.length() || 1e-6; W.divideScalar(w); var ga = Math.acos(borne((lb * lb + w * w - lc * lc) / (2 * lb * w), -1, 1)), K2 = v5.copy(n).addScaledVector(W, -n.dot(W)).normalize(), ch = p.ch = (p.ch || new (T().Vector3)()).copy(ge).addScaledVector(W, lb * Math.cos(ga)).addScaledVector(K2, lb * Math.sin(ga)), bout = p.bout = (p.bout || new (T().Vector3)()).copy(ge).addScaledVector(W, w);
        p.err = bout.distanceTo(F); if (!j) s.erreurPied = 0; s.erreurPied = Math.max(s.erreurPied, p.lv || to ? 0 : p.err); [[H, ge], [ge, ch], [ch, bout]].forEach(function (S, q) { v3.subVectors(S[1], S[0]).normalize(); if (Math.abs(v3.dot(n)) > .985) v4.set(0, 1, 0).applyQuaternion(s.planQ); else v4.copy(n); base(v3, v4, q1).multiply(p.off[q]); var o = p.os[q]; X.rotM(o.parent, q3).invert(); o.quaternion.copy(q3.multiply(q1)); o.updateWorldMatrix(false, true); });
      });
      if (s.tient && !s.tient.mangee) { posM(s.os.chel_G, v1); posM(s.os.chel_D, v2); v1.add(v2).multiplyScalar(.5); v3.set(0, 0, 1).applyQuaternion(s.quat); s.tient.p.copy(v1).addScaledVector(v3, .16 * s.L).addScaledVector(n, -.16 * s.L); }
    }
  };
  B.ajouterMoteur('araignee', ARA);

  /* ============================================================ façons de vivre */
  var C = {}, Q = {};
  function calme(s) { s.but = null; s.face = null; s.vBut = 1; s.leveBut = 0; s.leve2 = false; s.agite = 0; s.agiteD = 0; s.abdoBut = 0; s.basBut = 0; s.mache = 0; s.toilette = null; s.cocon = false; s.serreBut = 0; if (s.tient) { s.tient.mangee = true; s.tient = null; } }
  function acte(o) { var d = o.debut; o.debut = function (s) { calme(s); s.et = { t: 0, ph: 0 }; if (d) d(s); }; o.fin = function (s) { calme(s); s.besoins.curiosite *= .55; }; return o; }
  function loin(s, x, y) { return Math.hypot(s.g.x - x, s.g.y - y); }
  function aller(s, p, v) { s.but = p; s.vBut = v || 1; return loin(s, p[0], p[1]) < .06 * s.L; }
  function ici(s, r) { var Z = s.monde.plan.zone, a = s.r() * 6.283, d = (.35 + .65 * s.r()) * r * s.L; return [borne(s.g.x + Math.sin(a) * d, -Z[0] * .94, Z[0] * .94), borne(s.g.y + Math.cos(a) * d, -Z[1] * .94, Z[1] * .94)]; }
  function proie(s, neuve) { var l = s.monde.proies.filter(function (p) { return !p.prise && !p.mangee && p.l; }), b = null, m = 1e9; l.forEach(function (p) { var d = loin(s, p.l[0], p.l[1]); if (d < m) { m = d; b = p; } }); return b || (neuve ? s.monde.nouvelleProie() : null); }
  function toilette(duree) { return acte({ tick: function (s, dt) { var e = s.et; e.t += dt; var n = Math.floor(e.t / 1.6), u = (e.t % 1.6) / 1.6, l = [[1, 'G'], [1, 'D'], [2, 'G'], [2, 'D']][n % 4]; s.toilette = [l[0], l[1], lisse(0, .25, u) * (1 - lisse(.78, 1, u))]; s.mache = .5; return e.t > duree ? 1 : 0; } }); }
  function fuir(s, dt, but) { var e = s.et; e.t += dt; s.but = but; s.vBut = 3.2; return loin(s, but[0], but[1]) < .2 * s.L && e.t > 2 || e.t > 6 ? 1 : 0; }
  function marche(r, coups) { return acte({ debut: function (s) { s.et.b = ici(s, r); s.et.n = 0; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (e.att > 0) { e.att -= dt; s.but = null; return 0; } if (aller(s, e.b, 1)) { e.n++; e.b = ici(s, r); e.att = coups ? .25 + 1.1 * s.r() : 1 + 2 * s.r(); if (e.n > (coups ? 7 : 3)) return 1; } return e.t > 24 ? 1 : 0; } }); }

  C.babouk = {
    guette: acte({ debut: function (s) { s.et.d = 16 + 10 * s.r(); s.basBut = .8; }, tick: function (s, dt) { s.et.t += dt; s.basBut = .8; s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .02); return s.et.t > s.et.d ? 1 : 0; } }),
    marche: marche(7),
    chasse: acte({ tick: function (s, dt) {          // elle ne tisse pas : elle attend, s'approche, puis fond sur sa proie en une fraction de seconde
      var e = s.et; e.t += dt; if (!e.p) { e.p = proie(s, true); if (!e.p) return 2; } var p = e.p; if (p.mangee && !s.tient) return 2;
      if (e.ph === 0) { s.basBut = .7; if (loin(s, p.l[0], p.l[1]) > 3.2 * s.L) aller(s, p.l, .8); else { s.but = null; s.face = Math.atan2(p.l[0] - s.g.x, p.l[1] - s.g.y); e.a = (e.a || 0) + dt; p.fige = true; if (e.a > 1.1) { e.ph = 1; e.t = 0; } } return e.t > 25 ? 2 : 0; }
      if (e.ph === 1) { s.vBut = 5; s.but = p.l; if (loin(s, p.l[0], p.l[1]) < .55 * s.L || e.t > 1.5) { p.prise = true; s.tient = p; e.ph = 2; e.t = 0; s.besoins.faim = 0; } return 0; }
      s.but = null; s.mache = 1; s.basBut = .3; return e.t > 7 ? 1 : 0; } }),
    cocon: acte({ debut: function (s) { s.et.b = ici(s, 4); }, tick: function (s, dt) { s.et.t += dt; s.cocon = true; s.basBut = -.35; aller(s, s.et.b, .45); return s.et.t > 22 ? 1 : 0; } }),
    cache: acte({ tick: function (s, dt) { var e = s.et, f = s.monde.fente; if (!f) return 2; e.t += dt; if (aller(s, f, 1.4)) { s.but = null; s.face = f[2] || 0; s.basBut = 1; e.a = (e.a || 0) + dt; s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .05); } return e.a > 24 || e.t > 60 ? 1 : 0; } }),
    toilette: toilette(9), fuite: acte({ tick: function (s, dt) { return fuir(s, dt, s.monde.fente || [0, 0]); } })
  };
  C.gobemouche = {
    marche: marche(5, true),
    regarde: acte({ tick: function (s, dt) {          // elle tourne tout le corps, par petits coups nets, et garde ses deux gros yeux sur ce qui bouge
      var e = s.et, v = s.monde.visiteur ? s.monde.visiteur.p : s.monde.oeil; e.t += dt; e.a = (e.a || 0) - dt; if (e.a < 0) { e.a = .5 + 1.0 * s.r(); if (v) { v1.copy(v).applyMatrix4(m2.copy(s.monde.plan.m).invert()); s.face = Math.atan2(v1.x - s.g.x, v1.y - s.g.y) + (s.r() - .5) * .5; } else s.face = s.r() * 6.28; } s.basBut = -.2; return e.t > 10 ? 1 : 0; } }),
    saute: acte({ tick: function (s, dt) { var e = s.et; e.t += dt; if (s.saut) return 0; if (e.n >= 3) return 1; if (!e.b) { e.b = ici(s, 6); while (loin(s, e.b[0], e.b[1]) < 2.4 * s.L && !(e.x > 20)) { e.b = ici(s, 6); e.x = (e.x || 0) + 1; } } s.face = Math.atan2(e.b[0] - s.g.x, e.b[1] - s.g.y); s.basBut = .6; e.a = (e.a || 0) + dt; if (e.a > .9) { bondir(s, e.b); e.a = -.6; e.b = null; e.n = (e.n || 0) + 1; } return e.t > 20 ? 1 : 0; } }),
    chasse: acte({ tick: function (s, dt) {          // l'approche d'un chat : lente, ventre bas, puis le bond
      var e = s.et; e.t += dt; if (!e.p) { e.p = proie(s, true); if (!e.p) return 2; } var p = e.p, d = loin(s, p.l[0], p.l[1]); if (p.mangee && !s.tient) return 2; if (e.ph === 0) { s.basBut = .7; if (d > 3.4 * s.L) aller(s, p.l, d > 9 * s.L ? 1 : .32); else { s.but = null; p.fige = true; s.face = Math.atan2(p.l[0] - s.g.x, p.l[1] - s.g.y); e.a = (e.a || 0) + dt; if (e.a > .9) { bondir(s, [p.l[0], p.l[1]]); e.ph = 1; } } return e.t > 45 ? 2 : 0; }
      if (e.ph === 1) { if (!s.saut) { p.prise = true; s.tient = p; e.ph = 2; e.t = 0; s.besoins.faim = 0; } return 0; } s.mache = 1; return e.t > 6 ? 1 : 0; } }),
    danse: acte({ tick: function (s, dt) { var e = s.et; e.t += dt; s.leveBut = 1; s.agite = 15; s.agiteD = 0; s.basBut = -.2; e.a = (e.a || 0) - dt; if (e.a < 0) { e.a = .9; e.c = -(e.c || 1); e.d0 = e.d0 == null ? s.th : e.d0; s.face = e.d0 + .5 * e.c; } return e.t > 9 ? 1 : 0; } }),
    toilette: toilette(7), fuite: acte({ tick: function (s, dt) { if (!s.et.b) { s.et.b = ici(s, 9); } return fuir(s, dt, s.et.b); } })
  };
  function bondir(s, b) { var a = [s.g.x, s.g.y], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; s.th = Math.atan2(b[0] - a[0], b[1] - a[1]); s.lac = 0; s.saut = { a: a, b: b, l: l, h: .28 * l, d: borne(l / (22 * s.L), .10, .34), t: 0 }; s.but = null; s.face = null; if (s.monde.fil) s.monde.fil(s, a); }

  /* celles qui tissent */
  function tisseuse(o) {
    var moy = function (s) { return s.monde.toile.T.moyeu; }, coin = function (s) { return s.monde.toile.retraite || moy(s); };
    var bas = function (s) { s.but = null; s.face = o.face == null ? PI : o.face; };
    var c = {
      guet: acte({ tick: function (s, dt) { var e = s.et; e.t += dt; if (e.ok || aller(s, moy(s), 1)) { e.ok = 1; bas(s); } s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .02); return e.t > 24 ? 1 : 0; } }),
      tisse: acte({ debut: function (s) { var W = s.monde.toile; W.fil = 0; W.q = 0; W.montrer(0); }, tick: function (s, dt) {          // fil par fil, dans le vrai ordre : cadre, rayons, moyeu, puis la spirale gluante du bord vers le milieu
        var W = s.monde.toile, F = W.T.fils, re = dt * 30 * s.L * (o.vite || 1), g = 0; s.abdoBut = .35; while (re > 0 && W.fil < F.length && g++ < 60) { var f = F[W.fil], l = f.l * (1 - W.q); if (re >= l) { re -= l; W.fil++; W.q = 0; } else { W.q += re / f.l; re = 0; } } W.montrer(W.fil); var h = F[Math.min(W.fil, F.length - 1)], x = mel(h.a[0], h.b[0], W.q), y = mel(h.a[1], h.b[1], W.q); s.but = [x, y]; s.vBut = 6; if (loin(s, x, y) > 1.2 * s.L) { s.g.x = mel(s.g.x, x, 1 - Math.pow(.5, dt / .12)); s.g.y = mel(s.g.y, y, 1 - Math.pow(.5, dt / .12)); } return W.fil >= F.length ? 1 : 0; } }),
      chasse: acte({ tick: function (s, dt) {
        var e = s.et, W = s.monde.toile; e.t += dt; if (W.fil < W.T.fils.length) { W.fil = W.T.fils.length; W.montrer(W.fil); } if (!e.p) { e.p = proie(s, true); if (!e.p) return 2; W.secouer(1); e.a = .6; } var p = e.p; if (p.mangee && !s.tient) return 2; if (e.a > 0) { e.a -= dt; s.face = Math.atan2(p.l[0] - s.g.x, p.l[1] - s.g.y); return 0; }
        if (e.ph === 0) { W.secouer(.6); if (loin(s, p.l[0], p.l[1]) < .75 * s.L || e.t > 14) { e.ph = 1; e.t = 0; p.fige = true; s.but = null; } else aller(s, p.l, 3); return 0; }
        if (e.ph === 1) { s.mache = 1; s.face = Math.atan2(p.l[0] - s.g.x, p.l[1] - s.g.y); s.abdoBut = .9 * lisse(1, 1.6, e.t); p.emballe = lisse(1, 4.5, e.t); if (e.t > 5) { p.prise = true; s.tient = p; e.ph = 2; e.t = 0; s.abdoBut = 0; } return 0; }
        if (e.ph === 2) { if (aller(s, coin(s), 1.2) || e.t > 14) { e.ph = 3; e.t = 0; bas(s); } return 0; } s.mache = 1; s.besoins.faim = 0; return e.t > 8 ? 1 : 0; } }),
      secoue: acte({ tick: function (s, dt) { var e = s.et; e.t += dt; if (!e.ok) { if (aller(s, moy(s), 1.5) || e.t > 6) { e.ok = 1; e.t = 0; } return 0; } bas(s); s.monde.toile.secouer(1); s.basBut = .9 * Math.sin(e.t * 24); return e.t > 3.2 ? 1 : 0; } }),
      toilette: toilette(8), fuite: acte({ tick: function (s, dt) { var W = s.monde.toile; return fuir(s, dt, W.retraite || W.T.ancres[0].map(function (x) { return x * .8; })); } })
    };
    if (o.retraite) c.retraite = acte({ tick: function (s, dt) { var e = s.et, r = coin(s); e.t += dt; if (e.ok || aller(s, r, 1)) { e.ok = 1; bas(s); s.basBut = .5; s.serreBut = 1; } s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .04); return e.t > 26 ? 1 : 0; } });
    if (o.goutte) c.tombe = acte({ tick: function (s, dt) { var e = s.et; e.t += dt; if (e.h == null) { e.h = 0; e.g = [s.g.x, s.g.y]; } var h = e.t < 1.2 ? lisse(0, 1.2, e.t) : 1 - lisse(4, 9, e.t); s.g.y = Math.max(-s.monde.plan.zone[1], e.g[1] - h * 6 * s.L); s.face = e.t < 4 ? PI : 0; s.but = null; if (s.monde.fil) s.monde.fil(s, e.g, h > .02); return e.t > 9.2 ? 1 : 0; } });
    return c;
  }
  C['bibe-rouge'] = tisseuse({ retraite: true, vite: 1 }); C['cerf-volant'] = tisseuse({ vite: 1.4, goutte: true }); C['bibe-verte'] = tisseuse({ vite: 1.5, goutte: true });
  function nuit(s) { var h = s.monde.heure; return h > 18.2 || h < 6; }
  var oui = function () { return true; }, peur = ['fuite', function (s) { return s.besoins.peur > .6 || (s.courant === 'fuite' && s.besoins.peur > .25); }], si = function (n, f) { return [n, function (s) { return s.courant === n || f(s); }]; };
  Q.babouk = [peur, si('chasse', function (s) { return s.besoins.faim > (nuit(s) ? .45 : .9); }), si('cache', function (s) { return !nuit(s) && s.besoins.fatigue > .5; }), si('marche', function (s) { return s.besoins.curiosite > .6; }), si('toilette', function (s) { return s.besoins.curiosite > .45 && s.besoins.fatigue > .3; }), ['guette', oui]];
  Q.gobemouche = [peur, si('chasse', function (s) { return s.besoins.faim > .6; }), si('saute', function (s) { return s.besoins.curiosite > .8; }), si('regarde', function (s) { return s.besoins.curiosite > .5; }), ['marche', oui]];
  Q['bibe-rouge'] = [peur, si('chasse', function (s) { return s.besoins.faim > .65; }), si('tisse', function (s) { return s.monde.toile && s.monde.toile.fil < s.monde.toile.T.fils.length; }), si('guet', function (s) { return nuit(s); }), si('toilette', function (s) { return s.besoins.curiosite > .8; }), ['retraite', oui]];
  ['cerf-volant', 'bibe-verte'].forEach(function (k) { Q[k] = [peur, si('chasse', function (s) { return s.besoins.faim > .65; }), si('tisse', function (s) { return s.monde.toile && s.monde.toile.fil < s.monde.toile.T.fils.length; }), si('toilette', function (s) { return s.besoins.curiosite > .8; }), ['guet', oui]]; });
  Object.keys(C).forEach(function (k) { B.ajouterComportements(k, C[k], Q[k]); });

  var API = { version: '1.0', especes: Object.keys(C), toile: toile, ARAIGNEE: ARA };
  var SAVOIR = {
    sujet: 'araignées de La Réunion vivantes : marcher à huit pattes, tisser, chasser, bondir', version: '1.0', date: '2026-12-23', moduleNom: 'kwelafe-fx-bestiaire-araignees.js',
    resume: 'Un moteur à huit pattes de trois segments posées sur un plan (mur ou toile), une toile en roue tissée fil par fil, et les façons de vivre de cinq araignées de l\'île.',
    types: [
      { id: 'pas', nom: 'Marcher à huit pattes', regle: 'Chaque pied reste où il est posé ; il ne se lève que s\'il est trop loin de sa place et si ses voisins sont à terre.' },
      { id: 'toile', nom: 'Tisser une roue', regle: 'Le cadre, puis les rayons en alternant les côtés, puis le moyeu, et enfin la spirale gluante, du bord vers le milieu.' },
      { id: 'bond', nom: 'Bondir', regle: 'Elle vise, se tapit, puis suit une parabole, un fil de sécurité derrière elle.' }
    ],
    regles: ['Dire d\'abord qu\'elles sont utiles : la babouk mange les cafards, la bibe mange des mouches. Aucune des cinq n\'est présentée comme dangereuse, et on ne les attrape pas à la main.', 'Une araignée de toile vit la tête en bas, au milieu de sa roue ou dans sa retraite.', 'Une sauteuse tourne tout son corps pour regarder ; une babouk reste plate et immobile, puis file.', 'La bibe rouge ne vit qu\'à La Réunion et elle est menacée : pas de lieu précis.', 'Huit yeux, huit pattes, deux palpes : ne pas compter les palpes comme des pattes.'],
    pieges: ['Des pattes à deux segments font jouet : il en faut trois, avec le genou plus haut que le corps.', 'Lever deux pattes voisines ensemble fait trébucher.', 'Des anneaux trop nets sur les pattes font une peluche rayée : les photos montrent des taches.'],
    sources: ['G. Cazanove 2022, liste des araignées de La Réunion (Bulletin de l\'AsFrA n° 8)', 'INPN, fiche de Nephilingis borbonica', 'M. Kuntner et I. Agnarsson 2011 (tailles de la bibe rouge)', 'Photos prises à La Réunion (iNaturalist)']
  };
  B.araignees = API; global.KwFX_BESTIAIRE_ARAIGNEES = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
