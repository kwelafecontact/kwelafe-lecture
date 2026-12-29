/*!
 * KwFX Bestiaire, sur l'écorce, sous les branches et au sol v1.2 (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Onze animaux de La Réunion, à charger après kwelafe-fx-bestiaire.js : lézard vert de Bourbon, lézard vert de Manapany, petit molosse,
 * taphien, roussette noire, tangue ; v1.1 : rat, souris et chat retourné à l'état sauvage (galop, bond, mains libres, chasse à l'affût) ;
 * v1.2 : agame et grenouille avec son têtard. Trois façons de se déplacer s'ajoutent au vol, à la branche et à la nage :
 *   « surface » : quatre pattes sur n'importe quel support (tronc, branche, mur, sol) ; le corps suit la peau du support, chaque pied à
 *                 l'appui est un point fixe, même tête en bas ;
 *   « chiro »   : chauve-souris, suspendue ou plaquée tête en bas, qui se laisse tomber pour s'envoler et se retourne pour se poser.
 *   « saut »    : la grenouille ; elle pousse pieds au sol, part en vraie chute libre, retombe sur les mains, plonge, nage en brasse et flotte.
 * Chaque comportement est écrit d'après une source citée dans la fiche de l'espèce (jeux/bestiaire-reunion/fiches-terre.js).
 *
 * Ce que le monde donne, en plus de B.monde() (tout est facultatif, un comportement impossible s'arrête tout seul) :
 *   M.support = B.terre.troncs([{ pts: [[x, y, z]...], r: [rayon...], parent: 0 }]) ou B.terre.sol(hauteurSol)
 *   M.lieux { fleur, seve, fruit, soleil, ponte, mousse : [{ p: [x, y, z], n: [x, y, z], c: chaîne }] }
 *   M.gites [{ p, n, genre: 'ecorce' | 'branche' | 'fissure', c }] ; M.fruits [{ p, prendre(), rendre() }] ; M.lampe [x, y, z]
 *   M.miette(r) petit morceau tenu dans les mains ; M.cachees = [animaux rentrés au trou] ; une proie du chat est un animal : a.cible, a.surChasse(quoi)
 *   M.berge [x, z, rayon] : le coin où la grenouille revient ; M.insecte(p) ; M.petite(x, z) ; M.butineuse(lieu) ; M.goyaves [[x, z]] ; M.terrier [x, z, cap] ; M.surface hauteur de l'eau
 */
(function (global) {
  'use strict';
  var B = global.KwFX_BESTIAIRE || (typeof require !== 'undefined' ? require('./kwelafe-fx-bestiaire.js') : null); if (!B || global.KwFX_BESTIAIRE_TERRE) return;
  var X = B.outils(), PI = Math.PI, borne = X.borne, mel = X.mel, vers = X.vers, lisse = X.lisse, angle = X.angle, posM = X.posM, rotM = X.rotM, tournerMonde = X.tournerMonde;
  function T() { return B.outils().T; }
  function V(x, y, z) { return new (T().Vector3)(x || 0, y || 0, z || 0); }
  function Va(a) { return V(a[0], a[1], a[2]); }
  function au(s, a, b) { return a + (b - a) * s.r(); }
  var z1, z2, z3, z4, z5, qa, qb, mm; function outils() { if (z1) return; z1 = V(); z2 = V(); z3 = V(); z4 = V(); z5 = V(); qa = new (T().Quaternion)(); qb = new (T().Quaternion)(); mm = new (T().Matrix4)(); }
  /* repère : avant d, dos n -> quaternion */
  function base(d, n, q) { outils(); z4.crossVectors(n, d).normalize(); z5.crossVectors(d, z4); mm.makeBasis(z4, z5, d); return q.setFromRotationMatrix(mm); }

  /* ============================================================ les supports */
  /* Des troncs et des branches : chaînes de points avec un rayon. proj(p, c) rend le point de l'écorce le plus proche et sa normale. */
  function troncs(L) {
    var ch = L.map(function (l) { var p = l.pts.map(Va), s = [0]; for (var i = 1; i < p.length; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1])); return { p: p, r: l.r, s: s, L: s[s.length - 1], parent: l.parent == null ? null : l.parent, ouvert: !!l.ouvert }; });
    function axe(c, u, o) { var C = ch[c], i = 1; u = borne(u, 0, C.L); while (i < C.s.length - 1 && C.s[i] < u) i++; var t = (u - C.s[i - 1]) / (C.s[i] - C.s[i - 1]); o.p.copy(C.p[i - 1]).lerp(C.p[i], t); o.r = mel(C.r[i - 1], C.r[i], t); o.t.copy(C.p[i]).sub(C.p[i - 1]).normalize(); return o; }
    var A = null;
    function proj(p, c, o) {
      outils(); o = o || { p: V(), n: V() }; A = A || { p: V(), t: V(), r: 0 }; var C = ch[c || 0], b = 1e9, bu = 0;
      for (var i = 1; i < C.p.length; i++) { z1.copy(C.p[i]).sub(C.p[i - 1]); var l2 = z1.lengthSq(), t = borne(z2.copy(p).sub(C.p[i - 1]).dot(z1) / l2, 0, 1), d = z2.copy(C.p[i - 1]).addScaledVector(z1, t).distanceToSquared(p); if (d < b) { b = d; bu = C.s[i - 1] + t * (C.s[i] - C.s[i - 1]); } }
      axe(c || 0, bu, A); o.u = bu; o.r = A.r; o.t = (o.t || V()).copy(A.t); o.n.copy(p).sub(A.p); o.n.addScaledVector(A.t, -o.n.dot(A.t)); if (o.n.lengthSq() < 1e-12) o.n.set(1, 0, 0); o.n.normalize(); o.p.copy(A.p).addScaledVector(o.n, A.r); return o;
    }
    /* passage d'un tronc à sa branche : le point de l'écorce commun, du côté où se trouve l'animal */
    function passage(c, p) { var C = ch[c], P = C.parent, j = proj(C.p[0], P, { p: V(), n: V() }), a = axe(c, Math.min(C.L * .5, j.r + C.r[0] * .5 + .01), { p: V(), t: V(), r: 0 }), co = V().crossVectors(a.t, j.t).normalize(); if (p && z3.copy(p).sub(a.p).dot(co) < 0) co.negate(); return a.p.clone().addScaledVector(co, a.r); }
    return { troncs: ch, proj: proj, axe: axe, passage: passage, chemin: function (a, b) { if (a === b) return a; return ch[a].parent === b || ch[a].parent != null && ch[b].parent !== a ? { par: a, vers: ch[a].parent } : { par: b, vers: b }; } };
  }
  function sol(h) { return { sol: true, proj: function (p, c, o, pas, K) { outils(); o = o || { p: V(), n: V() }; var e = .03; o.p.set(p.x, h(p.x, p.z), p.z); if (pas) o.p.y = K.marche(p.x, p.z, pas, o.p.y); o.n.set(h(p.x - e, p.z) - h(p.x + e, p.z), 2 * e, h(p.x, p.z - e) - h(p.x, p.z + e)).normalize(); return o; }, chemin: function (a) { return a; } }; }

  /* ============================================================ moteur « surface » */
  var DU = .60, PATTES = [['av', 'G', 0], ['ar', 'D', .04], ['av', 'D', .5], ['ar', 'G', .54]];
  var SURFACE = {
    creer: function (s, o) {
      outils(); var f = s.fiche.marche, S = s.monde.support, d = o.position || [0, 0, 0], K = s.monde.contacts, sem = null; if (K) sem = K.mesurer(s).P.pieds; s.mode = 'surface'; s.quat = new (T().Quaternion)(); s.c = d[3] || 0; s.S = { p: V(), n: V() }; S.proj(Va(d), s.c, s.S); s.n = s.S.n.clone(); s.dv = V(0, S.sol ? 0 : 1, S.sol ? 1 : 0); s.dv.addScaledVector(s.n, -s.dv.dot(s.n)).normalize(); s.g = s.S.p.clone(); s.allure = 0; s.vBut = 0; s.ph = s.r(); s.but = null; s.actif = false; s.gueuleT = 0; s.saut = null; s.haut = f.haut * s.k; if (sem && sem.avG != null) s.haut = -(sem.avG + sem.avD + sem.arG + sem.arD) / 4 / s.modele.tailleC;          // la vraie semelle du modèle, relevée sur sa peau
      // place des pieds relevée sur le geste « repos »
      s.melanger({ repos: 1 }, 1e-4, 1); s.mixer.update(0); s.objet.quaternion.identity(); s.objet.position.set(0, 0, 0); s.objet.scale.setScalar(1); s.objet.updateMatrixWorld(true);
      s.pieds = PATTES.map(function (q) { var b = s.os[q[0] + '_pied_' + q[1]], a = posM(b, V()), w = rotM(b, new (T().Quaternion)()); return { n: q[0], c: q[1], ph: q[2], r0: a, q: w, dy: sem && sem[q[0] + q[1]] != null ? a.y - sem[q[0] + q[1]] / s.modele.tailleC : a.y + s.haut, or: s.os[q[0] + '_doigts_' + q[1]] ? posM(s.os[q[0] + '_doigts_' + q[1]], V()).sub(a) : null, a: null, na: V(0, 1, 0), lv: 0, vol: null }; }); s.objet.scale.setScalar(s.taille); SURFACE.placer(s, 1); s.pieds.forEach(function (p) { SURFACE.cible(s, p, 0, p.a = V(), p.na); });
    },
    placer: function (s, dt) { var k = dt >= 1 ? 1 : 1 - Math.pow(.5, dt / .06); base(s.dv, s.n, qa); s.quat.slerp(qa, k); s.p.copy(s.g).addScaledVector(s.n, s.haut * s.taille + (s.leve || 0) + (s.contact ? s.contact.leve : 0)); s.cap = Math.atan2(s.dv.x, s.dv.z); s.tangage = Math.asin(borne(s.dv.y, -1, 1)); },
    /* où doit tomber ce pied : sa place sous le corps, poussée vers l'avant d'une demi-foulée, puis plaquée sur le support */
    cible: function (s, p, avance, out, n) { z3.set(p.r0.x * s.taille, 0, p.r0.z * s.taille + avance); base(s.dv, s.n, qb); z3.applyQuaternion(qb).add(s.g); s.monde.support.proj(z3, s.c, s.Q = s.Q || { p: V(), n: V() }, s.contact ? s.haut * .38 : 0, s.monde.contacts); if (s.contact) { if (s.monde.support.sol) s.monde.contacts.pied(s.Q, s.haut * .13); else s.monde.contacts.ecorce(s.Q, s.haut * 2.2); } out.copy(s.Q.p); n.copy(s.Q.n); return out; },
    maj: function (s, dt) {
      var f = s.fiche.marche, M = s.monde, S = M.support, k = s.k * s.taille, w = {}, vm = f.vitesse * k / s.taille * (f.vk ? 1 : 1);
      // cap : vers le but, à plat sur le support
      var er = 0, but = s.but, v = s.vBut * vm;
      if (but) {
        var W = but, ch = S.chemin(s.c, s.butC == null ? s.c : s.butC); if (typeof ch === 'object') { if (s.passeC !== ch.par) { s.passeC = ch.par; s.passeP = S.passage(ch.par, s.g); } W = s.passeP; if (s.g.distanceTo(W) < .020 * s.k / .7 + .010) { s.saut = (s.saut || V()).copy(s.p); s.neufC = true; s.c = ch.vers; s.passeC = null; } } else s.passeC = null;
        z1.copy(W).sub(s.g); var tout = z1.length(); z1.addScaledVector(s.n, -z1.dot(s.n)); if (z1.length() < tout * .25 && tout > .02) { z1.copy(s.dv); if (S.troncs) z1.crossVectors(s.n, s.S.t).multiplyScalar(s.cote || 1); }          // le but est derrière le tronc : on fait le tour
        if (s.contact && S.sol && tout > .02 && !s.direct) { var vo = Math.atan2(z1.x, z1.z), c0 = M.contacts.cap(s, vo, tout, v, dt); if (c0 !== vo) z1.set(Math.sin(c0), 0, Math.cos(c0)).addScaledVector(s.n, -(Math.sin(c0) * s.n.x + Math.cos(c0) * s.n.z)); v *= s.contact.frein; }          // un tronc, une pierre, un autre animal : il les voit de loin et passe à côté
        if (z1.lengthSq() > 1e-10) { z1.normalize(); er = Math.atan2(z2.crossVectors(s.dv, z1).dot(s.n), s.dv.dot(z1)); }
      } else if (s.face) { z1.copy(s.face).addScaledVector(s.n, -s.face.dot(s.n)); if (z1.lengthSq() > 1e-6) { z1.normalize(); er = Math.atan2(z2.crossVectors(s.dv, z1).dot(s.n), s.dv.dot(z1)); if (Math.abs(er) < .06) { er = 0; s.face = null; } } }
      var vi = borne(er * 6, -f.vire, f.vire); s.lac = vers(s.lac || 0, Math.abs(er) > .02 ? vi : 0, .06, dt); s.dv.applyAxisAngle(s.n, s.lac * dt); s.erC = er;
      v *= lisse(1.5, .35, Math.abs(er)); if (but && !s.fonce) { var rd = s.g.distanceTo(but); v = Math.min(v, Math.max(.12 * vm, rd * 7)); } s.allure = vers(s.allure, v, f.elan || .05, dt); if (s.allure < 1e-4) s.allure = 0; s.g.addScaledVector(s.dv, s.allure * dt);
      M.animaux.forEach(function (a) { if (a === s || !a.g || a.c !== s.c || s.tient) return; z2.copy(s.g).sub(a.g); var R = f.large * (s.k + a.k), d = z2.length(); if (d < R && d > 1e-5) s.g.addScaledVector(z2, (R - d) / d * Math.min(1, dt * 7)); });          // deux animaux ne se traversent pas
      if (s.contact && S.sol && !s.auTrou) M.contacts.corps(s, Math.atan2(s.dv.x, s.dv.z), dt);
      S.proj(s.g, s.c, s.S); s.g.copy(s.S.p); if (s.contact && !S.sol) { s.QE = s.QE || { p: V(), n: V() }; s.QE.p.copy(s.S.p); s.QE.n.copy(s.S.n); M.contacts.ecorce(s.QE, s.haut * 5); var oe = z2.copy(s.QE.p).sub(s.S.p).dot(s.S.n); s.ecO = s.ecO == null ? oe : vers(s.ecO, oe, .05, dt); s.g.addScaledVector(s.S.n, s.ecO); } var kn = 1 - Math.pow(.5, dt / .05); s.n.lerp(s.S.n, kn).normalize(); s.dv.addScaledVector(s.n, -s.dv.dot(s.n)).normalize(); s.v.copy(s.dv).multiplyScalar(s.allure); s.actif = s.allure > .01 * vm;
      SURFACE.placer(s, dt); if (s.saut) { if (s.neufC) { s.saut.sub(s.p); s.neufC = false; } s.saut.multiplyScalar(Math.pow(.5, dt / .11)); if (s.saut.lengthSq() < 1e-8) s.saut = null; else s.p.add(s.saut); }          // d'une branche à l'autre, le corps passe sans saut
      // pas
      s.gal = f.galop && s.clips.galop ? vers(s.gal || 0, s.allure > vm * f.galop[0] ? 1 : 0, .05, dt) : 0; s.spr = f.sprint ? vers(s.spr || 0, s.allure > vm * f.sprint[0] ? 1 : 0, .04, dt) : 0; var DV = mel(mel(DU, .36, s.gal), f.sprint ? f.sprint[1] : DU, s.spr), fo = f.foulee * k * (.62 + .38 * borne(s.allure / vm, 0, 1.6)) * (s.gal > .5 ? f.galop[1] : 1) * mel(1, f.sprint ? f.sprint[2] : 1, s.spr), ca = s.allure / fo, tourne = Math.abs(s.lac) > .4 && ca < .3; s.ph = (s.ph + ca * dt) % 1; var enVol = s.pieds.filter(function (p) { return p.vol; }).length;
      s.pieds.forEach(function (p) {
        var u = (s.ph + (s.gal > .5 ? (p.n === 'av' ? (p.c === 'G' ? 0 : .08) : (p.c === 'G' ? .50 : .58)) : p.ph)) % 1; if (!p.vol) {
          p.lv = 0; SURFACE.cible(s, p, 0, z4b, n4b); var loin = p.a.distanceTo(z4b); if ((ca > .15 && u >= DV && u < .97) || ((ca <= .15 || tourne) && loin > .16 * fo + .0006 && enVol < 2) || loin > fo * .75 || (p.err > .0015 * k && enVol < 2) || (f.deroule && p.err > .006 * k)) { p.vol = { t: 0, d: ca > .15 ? borne((1 - DV) / ca * (1 - (u >= DV ? (u - DV) / (1 - DV) * .8 : 0)), .035, .30) : f.pas || .10, de: p.a.clone(), nd: p.na.clone() }; enVol++; }
        }
        if (p.vol) { p.vol.t += dt; var z = borne(p.vol.t / p.vol.d, 0, 1); SURFACE.cible(s, p, Math.min(ca > .15 ? fo * DV * .5 : 0, fo * .4), z4b, n4b); var e = lisse(0, 1, z); p.a.copy(p.vol.de).lerp(z4b, e); p.na.copy(p.vol.nd).lerp(n4b, e).normalize(); p.lv = f.levee * k * Math.sin(PI * z); if (z >= 1) { p.vol = null; p.lv = 0; p.a.copy(z4b); p.na.copy(n4b); } }
      });
      var m = borne(ca / .8, 0, 1), po = s.sommeil ? 'dormir' : s.posture && s.clips[s.posture] ? s.posture : 'repos'; var pasN = s.pasDe && s.clips[s.pasDe] ? s.pasDe : 'marche'; if (s.gal) { w.galop = m * s.gal; } w[pasN] = m * (1 - s.gal); w[po] = (w[po] || 0) + 1 - m; if (s.geste) { var g = s.geste, zz = Math.max(.001, Math.min(1, g.t / .10, (g.d - g.t) / .14)); for (var n in w) w[n] *= 1 - zz; w[g.n] = (w[g.n] || 0) + zz; }
      ['marche', pasN, s.gal ? 'galop' : pasN].forEach(function (n) { var A = s.action(n); A.timeScale = 0; A.time = s.ph * A.getClip().duration; }); s.melanger(w, .05, dt);
    },
    finir: function (s, dt) {
      /* les pattes qu'un geste occupe (manger dans ses mains, se laver, bondir, dormir en boule) suivent le geste, pas le sol : fiche.marche.libre = { geste: ['av', 'ar_G'...] } */
      var LB = s.fiche.marche.libre, tw = 0, lb = null; if (LB) { lb = {}; for (var kn in s.poids) { tw += s.poids[kn]; if (LB[kn] && s.poids[kn]) LB[kn].forEach(function (x) { lb[x] = (lb[x] || 0) + s.poids[kn]; }); } }
      s.pattesLibres = 0; if (lb && tw) for (var k9 in lb) s.pattesLibres = Math.max(s.pattesLibres, lb[k9] / tw);
      s.erreurPied = 0; if (s.niveau !== 'loin') s.pieds.forEach(function (p) {          // le pied à l'appui ne bouge pas : c'est le corps qui passe
        z3.copy(p.a).addScaledVector(p.na, (p.dy + p.lv / s.taille) * s.taille); if (s.saut) z3.add(s.saut); z1.copy(s.dv).addScaledVector(p.na, -s.dv.dot(p.na)); if (z1.lengthSq() < 1e-6) return; z1.normalize(); base(z1, p.na, qb); qb.multiply(p.q); var b = z3.clone(), q = qb.clone(), li = lb && tw ? ((lb[p.n] || 0) + (lb[p.n + '_' + p.c] || 0)) / tw : 0; if (li > .002) { if (li > .998) { p.err = 0; p.monde = posM(s.os[p.n + '_pied_' + p.c], p.monde || V()); return; } b.lerp(posM(s.os[p.n + '_pied_' + p.c], z1), li); q.slerp(rotM(s.os[p.n + '_pied_' + p.c], qa), li); } var S_ = s.os[p.n + '_sup_' + p.c], F_ = s.os[p.n + '_pied_' + p.c], de = s.fiche.marche.deroule, an = 0, om = p.n === 'av' && s.os['omo_' + p.c]; if (om && li < .98) {          // l'omoplate n'a pas d'articulation avec le reste du squelette : elle glisse sur les côtes et avance avec la main
          posM(S_, z2); var ao = -borne(z3.copy(b).sub(z2).dot(s.dv) / k0(s) * (s.fiche.marche.omo || 2.6), -.30, .30) * (1 - li); tournerMonde(om, qa.setFromAxisAngle(n4b.crossVectors(p.na, z1).normalize(), ao)); s.omoAngle = s.omoAngle || {}; s.omoAngle[p.c] = ao; }
        if (de && li < .5) {          // le talon se lève quand le pied reste derrière, et l'épaule glisse : une patte presque droite atteint ainsi toute sa foulée
          S_.position.copy(s.repos[S_.name].p); S_.updateMatrixWorld(true); posM(S_, z2); base(z1, p.na, qa); if (!p.vol) an = de[0] * borne(-(z3.copy(b).sub(z2).dot(s.dv) - (p.n === 'av' ? .010 : 0) * k0(s)) / (.10 * k0(s)), 0, 1); if (p.or && an > .01) { z4b.copy(p.or).multiplyScalar(s.taille).applyQuaternion(qa); n4b.crossVectors(p.na, z1).normalize(); qa.setFromAxisAngle(n4b, an); b.add(z4b).sub(z4b.applyQuaternion(qa)); q.premultiply(qa); }
          var Lm = (s.os[p.n + '_inf_' + p.c].position.length() + F_.position.length()) * s.taille * .985, ex = z3.copy(b).sub(z2).length() - Lm; if (ex > 0) { z3.normalize().multiplyScalar(Math.min(ex * 1.05, de[1] * k0(s))); z2.add(z3); S_.parent.worldToLocal(z2); S_.position.copy(z2); S_.updateMatrixWorld(true); }
        }
        var e = X.ik(S_, s.os[p.n + '_inf_' + p.c], F_, b, q); if (an > .01) tournerMonde(s.os[p.n + '_doigts_' + p.c], qa.setFromAxisAngle(n4b.crossVectors(p.na, z1).normalize(), -an)); p.err = p.vol || li > .002 ? 0 : e; if (!p.vol && li < .002) s.erreurPied = Math.max(s.erreurPied, e); p.monde = (p.monde || V()).copy(b);
      });
      var but = s.geste || s.sommeil ? null : s.regardBut; s.tete(s.os.cou ? ['cou', 'tete'] : ['tete'], but, s.fiche.marche.cou || [.8, .5], s.fiche.marche.regard || .05, dt, 0);
      if (s.tient && !s.tient.mangee) { posM(s.os.tete, z1); rotM(s.os.tete, qa); s.tient.p.copy(z1).add(z2.set(0, -.10, 1).applyQuaternion(qa).multiplyScalar(s.fiche.marche.bouche * s.k)); }
    }
  };
  function k0(s) { return s.k * s.taille; }
  var z4b = null, n4b = null; var _creer = SURFACE.creer; SURFACE.creer = function (s, o) { z4b = z4b || V(); n4b = n4b || V(); _creer(s, o); };

  /* ============================================================ moteur « chiro » */
  var CHIRO = {
    creer: function (s, o) {
      outils(); var f = s.fiche.vol; s.mode = 'vol'; s.quat = new (T().Quaternion)(); s.p.fromArray(o.position || [0, 3, 0]); s.allure = f.vitesse; s.vBut = f.vitesse; s.vy = 0; s.lac = 0; s.but = s.p.clone().add(V(6, 0, 6)); s.actif = true; s.freq = f.battement * Math.pow(s.taille, -.9) * (s.variante.vif || 1); s.effort = 1; s.wPl = 0; s.freqV = s.freq;
      s.melanger({ repos: 1 }, 1e-4, 1); s.mixer.update(0); s.objet.quaternion.identity(); s.objet.position.set(0, 0, 0); s.objet.updateMatrixWorld(true); s.pied = posM(s.os.orteils_G, V()).add(posM(s.os.orteils_D, V())).multiplyScalar(.5); s.melanger({ battement: 1 }, 1e-4, 1); s.batT = s.r();
    },
    /* la pose au gîte : tête en bas. Contre l'écorce ou dans la fissure, ventre au support ; sous une branche, pieds accrochés. */
    placeGite: function (s, g) {
      var n = Va(g.n), d = V(0, -1, 0), q = new (T().Quaternion)(), P = Va(g.p); if (g.genre === 'branche') { var dos = V(Math.sin(g.cap || 0), 0, Math.cos(g.cap || 0)); base(d, dos, q); return { q: q, p: P.sub(s.pied.clone().applyQuaternion(q)) }; }
      d.addScaledVector(n, -d.dot(n)).normalize(); if (g.incl) d.applyAxisAngle(n, g.incl); base(d, n, q); return { q: q, p: P.addScaledVector(n, s.fiche.vol.ventre * s.k * s.taille) };
    },
    installer: function (s, g) { if (s.gite && s.gite.pris === s) s.gite.pris = null; s.gite = g; g.pris = s; var P = CHIRO.placeGite(s, g); s.p.copy(P.p); s.quat.copy(P.q); s.mode = 'pose'; s.v.set(0, 0, 0); s.allure = 0; s.place = P; s.gn = Va(g.n); s.melanger({ pose: 1 }, 1e-4, 1); },
    envol: function (s) { if (s.mode !== 'pose') return s.mode === 'vol' || (s.mode === 'envol' && s.enT > .5); s.mode = 'envol'; s.enT = 0; s.enQ = s.quat.clone(); s.sommeil = false; s.geste = null; s.posture = null; if (s.gite) { s.gite.pris = null; } s.leve = 0; var n = s.gite && s.gite.genre !== 'branche' ? s.gn : V(Math.sin(s.r() * 6.28), 0, Math.cos(s.r() * 6.28)); if (s.but) { z1.copy(s.but).sub(s.p).setY(0); if (z1.lengthSq() > .1) { z1.normalize(); if (!s.gite || s.gite.genre === 'branche' || z1.dot(n) > .2) n = z1.clone(); } } s.cap = Math.atan2(n.x, n.z); s.v.copy(n).multiplyScalar(s.fiche.vol.vitesse * .22); s.enV = s.v.clone(); return false; },
    versGite: function (s, g) { if (!g) return false; if (s.mode === 'pose') { if (s.gite === g) return true; CHIRO.envol(s); return false; } if (s.mode === 'approche') return false; if (s.mode !== 'vol') return false; if (g.pris && g.pris !== s) return false; g.pris = s; s.gite = g; s.gn = Va(g.n); s.mode = 'approche'; s.ap = null; s.apT = 0; return false; },
    maj: function (s, dt) {
      var f = s.fiche.vol, w = {}, M = s.monde, A = s.action('battement');
      if (s.mode === 'pose') {
        s.actif = false; s.v.set(0, 0, 0); s.allure = 0; var po = s.sommeil ? 'dormir' : s.posture && s.clips[s.posture] ? s.posture : 'pose', ra = 0;
        if (s.rampe) { ra = CHIRO.ramper(s, dt); } w[po] = 1 - ra; if (ra) w.rampe = ra; if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .16, (g.d - g.t) / .18)); for (var n in w) w[n] *= 1 - z; w[g.n] = (w[g.n] || 0) + z; } s.melanger(w, .06, dt);
        if (s.place) { var ba = (M.meteo.vent || 0) * (s.gite && s.gite.genre === 'branche' ? .07 : 0) * Math.sin(s.t * 1.9) * (1 + .4 * Math.sin(s.t * .7)); s.p.copy(s.place.p); if (s.contact && s.contact.leve && s.gn) s.p.addScaledVector(s.gn, s.contact.leve); s.quat.copy(s.place.q); if (ba) { z1.set(0, 0, 1); qa.setFromAxisAngle(z1, ba); z2.copy(s.pied).applyQuaternion(s.quat).add(s.p); s.quat.premultiply(qa); s.p.copy(z2).sub(z3.copy(s.pied).applyQuaternion(s.quat)); } } z1.set(0, 1, 0).applyQuaternion(s.quat); s.cap = Math.atan2(z1.x, z1.z); return;
      }
      s.actif = true; if (A) { s.effort = vers(s.effort, s.wPl > .5 ? .1 : borne(.85 + .5 * (s.vy / 1.5) + .3 * (s.vBut - s.allure) / f.vitesse, .7, 1.4), .25, dt); s.freqV = s.freq * s.effort; s.batT = (s.batT + s.freqV * dt) % 1; A.timeScale = 0; A.time = s.batT * A.getClip().duration; }
      if (s.mode === 'envol') {          // elle lâche prise, tombe, s'ouvre et transforme la chute en vol
        s.enT += dt; var u = borne(s.enT / f.chute, 0, 1), e = lisse(.10, 1, u); s.vy = u < .55 ? -Math.min(3.2, 9.81 * s.enT * .8) : vers(s.vy, .3, .12, dt); s.allure = mel(f.vitesse * .22, f.vitesse * .8, e); z1.set(Math.sin(s.cap), 0, Math.cos(s.cap)); s.p.addScaledVector(z1, s.allure * dt); s.p.y += s.vy * dt; qa.setFromEuler(new (T().Euler)(-Math.atan2(s.vy * (1 - e), 2), s.cap, 0, 'YXZ')); s.quat.copy(s.enQ).slerp(qa, lisse(.05, .85, u)); w.pose = 1 - lisse(0, .25, u); w.battement = lisse(.05, .35, u); s.melanger(w, .04, dt); s.v.set(z1.x * s.allure, s.vy, z1.z * s.allure); if (u >= 1) { s.mode = 'vol'; s.tangage = 0; s.roulis = 0; } return;
      }
      if (s.mode === 'approche') {
        var G = s.gite, P = CHIRO.placeGite(s, G), gn = G.genre === 'branche' ? null : s.gn; s.apT += dt;
        if (!s.ap) { z1.copy(P.p); if (gn) z1.addScaledVector(gn, f.finale * 1.1); else z1.y -= f.finale * .35; s.but.copy(z1); s.vBut = f.vitesse * .7; var d = s.p.distanceTo(P.p), face = gn ? z2.copy(s.p).sub(P.p).dot(gn) > .25 * d : true; if ((d < f.finale * 1.5 && face) || (s.apT > 7 && face && d < f.finale * 5) || s.apT > 16) s.ap = { t: 0, a: s.p.clone(), va: s.v.clone(), q0: null, d: Math.max(f.finaleT, 1.5 * d / Math.max(s.allure, 1.2)) }; }
        if (s.ap) {
          var a = s.ap; a.t += dt; var x = borne(a.t / a.d, 0, 1), x2 = x * x, x3 = x2 * x, h1 = 2 * x3 - 3 * x2 + 1, h2 = x3 - 2 * x2 + x, h4 = x3 - x2; z3.copy(s.p); z4b.set(0, G.genre === 'branche' ? 1.4 : .5, 0); if (gn) z4b.addScaledVector(gn, -1.2); s.p.set(0, 0, 0).addScaledVector(a.a, h1).addScaledVector(a.va, h2 * a.d).addScaledVector(P.p, 1 - h1).addScaledVector(z4b, h4 * a.d); s.v.copy(s.p).sub(z3).divideScalar(dt); s.allure = s.v.length();
          if (!a.q0 && x > .45) a.q0 = s.quat.clone(); if (a.q0) s.quat.copy(a.q0).slerp(P.q, lisse(.50, .96, x)); else CHIRO.orienter(s, dt); w.battement = 1 - lisse(.25, .5, x); w.freinage = lisse(.25, .5, x) * (1 - lisse(.82, .98, x)); w.pose = lisse(.84, 1, x) * 1.5; var F = s.action('freinage'); if (F) F.timeScale = s.freq * 1.05; s.melanger(w, .04, dt); if (x >= 1) { s.place = P; s.mode = 'pose'; s.ap = null; s.atterri = s.t; s.lac = 0; } return;
        }
      }
      // vol libre : vol souple et nerveux, virages serrés, l'aile intérieure plonge
      var bv = s.contact ? M.contacts.vol(s, s.but, dt) : s.but, dx = bv.x - s.p.x, dz = bv.z - s.p.z, er = angle(Math.atan2(dx, dz) - s.cap), dh = Math.hypot(dx, dz); s.lac = vers(s.lac, borne(er * 3.2, -f.vire, f.vire) * (s.vif || 1), .10, dt); s.cap = angle(s.cap + s.lac * dt); s.allure = vers(s.allure, s.vBut, .45, dt); var vy = borne((bv.y - s.p.y) / Math.max(dh / Math.max(s.allure, 1), .35), -(s.plonge || f.monte), f.monte); s.vy = vers(s.vy, vy + f.nerf * Math.sin(s.t * 5.3) * Math.sin(s.t * 1.9), .16, dt);
      var sl = M.hauteurSol(s.p.x + Math.sin(s.cap) * s.allure * .4, s.p.z + Math.cos(s.cap) * s.allure * .4) + (s.basV == null ? .5 : s.basV); if (s.p.y + s.vy * .3 < sl) s.vy = vers(s.vy, f.monte * .8, .08, dt); s.v.set(Math.sin(s.cap) * s.allure, s.vy, Math.cos(s.cap) * s.allure); s.p.addScaledVector(s.v, dt); if (M.contourner) M.contourner(s, dt); if (s.contact) M.contacts.sortir(s, 1); CHIRO.orienter(s, dt);
      s.wPl = vers(s.wPl, s.planeur && s.vy < .5 && Math.sin(s.t * f.serie) > .2 ? 1 : 0, .15, dt); w.battement = 1 - s.wPl; w.plane = s.wPl; if (s.geste) { var g2 = s.geste, y2 = Math.max(.001, Math.min(1, g2.t / .08, (g2.d - g2.t) / .1)) * .6; w[g2.n] = y2; } s.melanger(w, .06, dt);
    },
    orienter: function (s, dt) { s.roulis = vers(s.roulis, borne(Math.atan(s.allure * s.lac / 9.81), -1.15, 1.15), .10, dt); s.tangage = vers(s.tangage, Math.atan2(s.vy, Math.max(s.allure, .5)) * .8, .10, dt); qa.setFromEuler(new (T().Euler)(-s.tangage, s.cap, -s.roulis, 'YXZ')); s.quat.slerp(qa, 1 - Math.pow(.5, dt / .05)); },
    /* glisser de côté sur l'écorce, sans se retourner : s.rampe = { a: angle voulu autour du tronc, dy: hauteur } */
    ramper: function (s, dt) {
      var S = s.monde.support, r = s.rampe, c = s.gite.c || 0; if (!S || !S.troncs || !s.place) { s.rampe = null; return 0; } var o = S.proj(z3.copy(s.place.p), c, s.S = s.S || { p: V(), n: V() }), n = o.n.clone(), but = r.n; var er = Math.atan2(z1.crossVectors(n, but).dot(o.t), n.dot(but)); r.t = (r.t || 0) + dt; var pas = Math.max(0, Math.sin(2 * PI * r.t / .4)) * 1.6, v = borne(er * 5, -1, 1) * f_(s).rampe / o.r * pas; n.applyAxisAngle(o.t, v * dt); var y = r.dy ? borne(r.dy, -1, 1) * f_(s).rampe * pas * dt : 0; if (r.dy) { r.dy -= y; if (Math.abs(r.dy) < .004) r.dy = 0; }
      var A = { p: V(), t: V(), r: 0 }; S.axe(c, o.u + y, A); s.gn = n; var g = { p: A.p.clone().addScaledVector(n, A.r).toArray(), n: n.toArray(), genre: 'ecorce', c: c, incl: borne(er * .5, -.35, .35) }; s.place = CHIRO.placeGite(s, g); var W = s.action('rampe'); if (W) W.timeScale = 1.6; if (Math.abs(er) < .05 && !r.dy) { s.rampe = null; return 0; } return 1;
    },
    finir: function (s, dt) {
      if (s.mode === 'pose') { var but = s.geste || s.sommeil ? null : s.regardBut; s.tete(['cou1', 'tete'], but, [.95, .6], .09, dt, 0); } else { s.regL = vers(s.regL, 0, .1, dt); s.regT = vers(s.regT, 0, .1, dt); }
      s.droit = vers(s.droit || 0, s.mode === 'vol' ? s.roulis : 0, .05, dt); if (Math.abs(s.droit) > 1e-3) { rotM(s.corps, qa); z1.set(0, 0, 1).applyQuaternion(qa); tournerMonde(s.os.cou1, qb.setFromAxisAngle(z1, s.droit * .45)); tournerMonde(s.os.tete, qb.setFromAxisAngle(z1, s.droit * .35)); }          // la tête reste presque droite dans le virage, et y revient sans saut
      if (s.tient && !s.tient.mangee) { posM(s.os.tete, z1); rotM(s.os.tete, qa); s.tient.p.copy(z1).add(z2.set(0, -.28, 1).applyQuaternion(qa).multiplyScalar(s.fiche.vol.bouche * s.k)); }
    }
  };
  function f_(s) { return s.fiche.vol; }
  var _cc = CHIRO.creer; CHIRO.creer = function (s, o) { z4b = z4b || V(); n4b = n4b || V(); _cc(s, o); };
  /* ============================================================ moteur « saut » */
  /* La grenouille. Au sol elle marche comme les autres (SURFACE). Un saut : poussée (pieds fixes, le corps se déplie), vol, réception sur les mains.
   * Le vol est une chute libre : pour une portée D et un angle de 42 degrés, la vitesse est racine de g D / sin 84° et la durée 2 v sin 42° / g. Rien n'est réglé à l'œil.
   * Dans l'eau : brasse (la vitesse monte pendant la poussée, puis l'eau freine), ou flotte, les yeux dehors. Le têtard ne connaît que l'eau. */
  var G0 = 9.81, ANG = 42 * PI / 180;
  function profond(M, x, z) { return M.surface - M.hauteurSol(x, z); }
  function mouille(M, x, z) { return profond(M, x, z) > .03; }
  var SAUT = {
    creer: function (s, o) {
      outils(); z4b = z4b || V(); n4b = n4b || V(); var M = s.monde; if (!M.support) M.support = sol(M.hauteurSol); s.tetard = !s.clips.saut; s.vs = 0; s.vyE = 0; s.phN = s.r(); s.yBut = null;
      if (s.tetard) { var p = o.position || [0, 0, 0]; s.quat = new (T().Quaternion)(); s.n = V(0, 1, 0); s.dv = V(0, 0, 1); s.g = Va(p); s.p.copy(s.g); s.p.y = M.surface - .5 * Math.max(.02, profond(M, p[0], p[2])); s.pieds = []; s.mode = 'eau'; s.allure = 0; s.vBut = 0; s.but = null; s.melanger({ repos: 1 }, 1e-4, 1); s.mixer.update(0); return; }
      SURFACE.creer(s, o); if (mouille(M, s.g.x, s.g.z)) SAUT.eau(s);
    },
    portee: function (D) { var v = Math.sqrt(G0 * D / Math.sin(2 * ANG)); return { v: v, vx: v * Math.cos(ANG), vy: v * Math.sin(ANG), T: 2 * v * Math.sin(ANG) / G0 }; },
    /* sauter vers un point ; o.D portée au plus */
    vers: function (s, P, D) { if (s.bond || s.mode !== 'surface') return false; z1.copy(P).sub(s.g).setY(0); var d = z1.length(); if (d < 1e-4) return false; z1.divideScalar(d); d = Math.min(d, D); var b = s.bond = { t: 0, de: s.g.clone(), dir: z1.clone(), q: SAUT.portee(d), D: d }; b.a = s.g.clone().addScaledVector(b.dir, d); b.a.y = s.monde.hauteurSol(b.a.x, b.a.z); b.eau = mouille(s.monde, b.a.x, b.a.z); if (b.eau) b.a.y = s.monde.surface - .004; b.T = (b.q.vy + Math.sqrt(Math.max(0, b.q.vy * b.q.vy - 2 * G0 * (b.a.y - b.de.y)))) / G0; b.vx = d / b.T; b.pousse = borne(2 * .038 * s.k / b.q.v, .045, .11); halte(s); s.regardBut = null; s.posture = null; return true; },
    eau: function (s) { s.mode = 'eau'; s.vs = s.vs || 0; s.actif = false; s.pieds.forEach(function (p) { p.vol = null; }); s.p.y = Math.min(s.p.y, s.monde.surface); s.but = null; s.vBut = 0; },
    /* remonter sur la terre ou sur une feuille : le corps passe sans saut de l'eau au sol */
    sortir: function (s, P) { s.mode = 'surface'; s.g.copy(P); s.g.y = s.monde.hauteurSol(P.x, P.z); s.saut = s.p.clone(); s.n.set(0, 1, 0); s.dv.set(Math.sin(s.cap), 0, Math.cos(s.cap)); s.allure = 0; s.S.p.copy(s.g); s.pieds.forEach(function (p) { p.vol = null; SURFACE.cible(s, p, 0, p.a, p.na); }); SURFACE.placer(s, 1); s.saut.sub(s.p); s.leve = 0; },
    maj: function (s, dt) {
      if (s.bond) { SAUT.voler(s, dt); return; } if (s.mode === 'eau') { SAUT.nager(s, dt); return; } SURFACE.maj(s, dt);
      if (mouille(s.monde, s.g.x, s.g.z)) SAUT.eau(s);
    },
    voler: function (s, dt) {
      var b = s.bond, k = s.k * s.taille, i = (s.modele.infos || {}).saut || {}, UP = i.poussee || .16, UL = i.reception || .80, A = s.action('saut'), L = A.getClip().duration, u; b.t += dt; s.actif = true; s.dv.copy(b.dir); s.n.set(0, 1, 0); s.lac = 0;
      if (b.tourne == null) { var e0 = s.cap, e1 = Math.atan2(b.dir.x, b.dir.z); b.tourne = Math.abs(angle(e1 - e0)); }
      if (b.t < b.pousse) { u = b.t / b.pousse * UP; s.g.copy(b.de); }
      else { var x = b.t - b.pousse; if (x < b.T) { if (!b.parti) { b.parti = 1; if (s.monde.surSon && s.fiche.bruitSaut) s.monde.surSon(s.fiche.bruitSaut, s, .8); } u = UP + (UL - UP) * x / b.T; s.g.copy(b.de).addScaledVector(b.dir, b.vx * x); s.g.y = b.de.y + b.q.vy * x - G0 * x * x / 2; }
        else { if (b.eau) { s.bond = null; s.g.copy(b.a); s.p.copy(s.g); s.p.y = s.monde.surface - .006; s.cap = Math.atan2(b.dir.x, b.dir.z); s.vs = b.vx * .55; s.vyE = -.5 * b.q.vy; SAUT.eau(s); s.plouf = s.t; if (s.monde.surSon) s.monde.surSon('grenouille-plouf', s, .5); if (s.monde.eclabousser) s.monde.eclabousser(s.p.clone().setY(s.monde.surface), .16 * Math.sqrt(k)); s.melanger({ nage: 1 }, .02, dt); return; }
          var y = (x - b.T) / .20; u = UL + (1 - UL) * Math.min(1, y); s.g.copy(b.a); if (y >= 1) { s.bond = null; s.S.p.copy(s.g); s.pieds.forEach(function (p) { p.vol = null; SURFACE.cible(s, p, 0, p.a, p.na); }); s.recu = s.t; } } }
      A.timeScale = 0; A.time = borne(u, 0, 1) * L * .9999; base(s.dv, s.n, qa); s.quat.slerp(qa, 1 - Math.pow(.5, dt / .02)); s.p.copy(s.g).addScaledVector(s.n, s.haut * s.taille); s.cap = Math.atan2(s.dv.x, s.dv.z); s.v.copy(b.dir).multiplyScalar(b.vx); s.allure = 0; s.melanger({ saut: 1 }, .008, dt);
    },
    nager: function (s, dt) {
      var M = s.monde, f = s.fiche.saut, te = s.tetard, k = s.k * s.taille, er = 0, d = 0, w = {}, nageE = 0; if (s.but) { z1.copy(s.but).sub(s.p); d = Math.hypot(z1.x, z1.z); er = angle(Math.atan2(z1.x, z1.z) - s.cap); nageE = d < .02 ? 0 : s.vBut; }
      var vi = borne(er * 4, -(te ? 9 : 4.5), te ? 9 : 4.5) * (nageE > 0 ? 1 : 0); s.lac = vers(s.lac || 0, vi, .06, dt); s.cap = angle(s.cap + s.lac * dt); var c = s.clips.nage.duration, N = s.action('nage');
      if (te) { s.vs = vers(s.vs, nageE * f.tetard * lisse(1.4, .3, Math.abs(er)) * (d < .06 ? .5 : 1), .12, dt); s.phN = (s.phN + dt * (.8 + 3.2 * s.vs / f.tetard) / (c * 1.3)) % 1; }
      else { var cad = nageE > 0 ? .55 + .45 * nageE : 0; s.phN = nageE > 0 || s.phN > .02 && s.phN < .55 ? (s.phN + dt * Math.max(cad, .5) / c) % 1 : s.phN; var pu = nageE > 0 ? Math.pow(Math.max(0, Math.sin(PI * borne((s.phN - .18) / .30, 0, 1))), 1.2) : 0; s.vs += (pu * f.brasse * k / s.taille * nageE * 9 - s.vs * 2.6) * dt; s.vs = Math.max(0, s.vs); }
      s.p.x += Math.sin(s.cap) * s.vs * dt; s.p.z += Math.cos(s.cap) * s.vs * dt; var fo = M.fond ? M.fond(s.p.x, s.p.z) : M.hauteurSol(s.p.x, s.p.z), bas = fo + (te ? .006 : .016) * k, haut = M.surface - (te ? .010 : f.flotte) * k, y = s.yBut == null ? (te ? mel(bas, haut, .55) : haut) : s.yBut; y = borne(y, Math.min(bas, haut), haut); s.vyE = vers(s.vyE, borne((y - s.p.y) * 3.2, -.5, .32), .16, dt); s.p.y += s.vyE * dt; if (s.p.y > haut) { s.p.y = haut; s.vyE = Math.min(0, s.vyE); } if (s.p.y < bas) { s.p.y = bas; s.vyE = Math.max(0, s.vyE); }
      M.animaux.forEach(function (a) { if (a === s || a.mode !== 'eau' || !a.fiche.saut) return; z2.copy(s.p).sub(a.p).setY(0); var R = .022 * (k + a.k), q = z2.length(); if (q < R && q > 1e-5) s.p.addScaledVector(z2, (R - q) / q * Math.min(1, dt * 5)); });
      var sous = !te && s.p.y < haut - .012, pi = borne(Math.atan2(s.vyE, Math.max(.06, s.vs)) * .8, -1.0, .7); s.tangage = vers(s.tangage || 0, pi, .12, dt); s.dv.set(Math.sin(s.cap) * Math.cos(s.tangage), Math.sin(s.tangage), Math.cos(s.cap) * Math.cos(s.tangage)); z3.set(0, 1, 0); z3.addScaledVector(s.dv, -s.dv.y).normalize(); base(s.dv, z3, qa); s.quat.slerp(qa, 1 - Math.pow(.5, dt / .06)); s.n.copy(z3); s.g.copy(s.p); s.v.set(Math.sin(s.cap) * s.vs, s.vyE, Math.cos(s.cap) * s.vs); s.allure = s.vs; s.actif = nageE > 0; s.sousEau = sous;
      N.timeScale = 0; N.time = s.phN * c * .9999; var m = te ? 1 : borne(nageE * 3, 0, 1); if (!te && s.t - (s.plouf || -9) < .5) m = 1; if (te) { w.nage = borne(.25 + s.vs / f.tetard * 1.4, 0, 1); w.repos = 1 - w.nage; } else { w.nage = m; w.flotte = 1 - m; if (s.geste) { var g = s.geste, zz = Math.max(.001, Math.min(1, g.t / .10, (g.d - g.t) / .14)); for (var n in w) w[n] *= 1 - zz; w[g.n] = zz; } } s.melanger(w, te ? .08 : .07, dt);
    },
    finir: function (s, dt) {
      if (s.mode === 'surface' && !s.bond) { SURFACE.finir(s, dt); return; } s.erreurPied = 0; if (s.bond && !s.bond.parti && s.niveau !== 'loin') { /* pendant la poussée, les orteils restent où ils étaient : c'est écrit dans le geste */ } s.regL = vers(s.regL, 0, .1, dt); s.regT = vers(s.regT, 0, .1, dt);
    }
  };
  B.ajouterMoteur('surface', SURFACE); B.ajouterMoteur('chiro', CHIRO); B.ajouterMoteur('saut', SAUT);

  /* ============================================================ comportements : outils communs */
  var C = {}, Q = {};
  function lieux(s, n) { var l = s.monde.lieux && s.monde.lieux[n]; return l && l.length ? l : null; }
  function pres(s, l) { return l.slice().sort(function (a, b) { return Va(a.p).distanceTo(s.g || s.p) - Va(b.p).distanceTo(s.g || s.p); })[0]; }
  /* aller à un point du support ; vrai quand la tête y est */
  function va(s, p, c, v, tol) { s.but = p; s.butC = c; s.vBut = v == null ? 1 : v; return s.g.distanceTo(p) < (tol || s.fiche.marche.bouche * s.k * 1.6); }
  function halte(s) { s.but = null; s.vBut = 0; s.fonce = false; s.face = null; }
  function lache(s) { if (s.tient) { s.tient.mangee = true; s.tient = null; } }
  function calme(s) { halte(s); s.posture = null; s.sommeil = false; s.regardBut = null; lache(s); s.leve = 0; }
  function coup(s, dt, r) { if (!s.regardBut || s.r() < dt * .8) { base(s.dv || V(0, 0, 1), s.n || V(0, 1, 0), qa); s.regardBut = s.p.clone().add(V((s.r() - .5) * r, s.r() * r * .3, r * .5 + s.r() * r).applyQuaternion(qa)); } }
  function surTronc(s, tirage) { var S = s.monde.support; if (S.sol) { var z = s.monde.zone, a = s.r() * 6.283, d = z.r * (s.fiche.champ || 1) * Math.sqrt(s.r()) * (tirage || 1), x = z.c[0] + Math.sin(a) * d, y = z.c[1] + Math.cos(a) * d; return { p: V(x, s.monde.hauteurSol(x, y), y), c: 0 }; } var c = s.r() < .7 ? 0 : Math.floor(s.r() * S.troncs.length), C0 = S.troncs[c], lim = s.monde.bande || [.25, .9], u = C0.L * (c ? au(s, .25, .85) : au(s, lim[0], lim[1])), A = S.axe(c, u, { p: V(), t: V(), r: 0 }), n = V(s.r() - .5, s.r() - .5, s.r() - .1); n.addScaledVector(A.t, -n.dot(A.t)).normalize(); return { p: A.p.clone().addScaledVector(n, A.r), c: c }; }
  function puis(o) { var d = o.debut; o.debut = function (s) { calme(s); if (d) d(s); }; o.fin = calme; return o; }
  /* petits trajets par à-coups : il file, s'arrête net, regarde, repart */
  function trajets(o) {
    return puis({ debut: function (s) { s.et = { n: 0, a: 0, max: Math.round(au(s, o.n[0], o.n[1])) }; }, tick: function (s, dt) {
      var e = s.et; e.a -= dt; if (e.w) { e.b = (e.b || 0) + dt; if (va(s, e.w.p, e.w.c, e.v, .012 * s.k + .006) || e.b > 7) { halte(s); e.w = null; e.b = 0; e.a = au(s, o.pause[0], o.pause[1]); e.k = 0; if (++e.n >= e.max) return 1; } return 0; }
      coup(s, dt, .3); if (o.geste && !s.geste && !e.k && s.r() < o.chance) { s.regardBut = null; s.jouer(o.geste, au(s, .9, 1.2)); e.k = 1; e.a = Math.max(e.a, s.geste.d); } if (e.a > 0 || s.geste) return 0; e.w = o.ou ? o.ou(s) : surTronc(s); if (!e.w) return 2; e.v = au(s, o.v[0], o.v[1]); return 0;
    } });
  }
  /* aller goûter quelque chose qui ne bouge pas : fleur, sève, fruit, œufs */
  function gouter(nom, geste, fois, faim) {
    return puis({ debut: function (s) { var l = lieux(s, nom); s.et = { l: l ? pres(s, l) : null, n: 0, t: 0 }; }, tick: function (s, dt) {
      var e = s.et; if (!e.l) return 2; e.t += dt; if (e.t > 45) return 2; if (!e.la) { var P = Va(e.l.p), d = s.g.distanceTo(P), but = s.fiche.marche.bouche * s.k * (e.l.recul || 1.05); if (d < but * 1.25 && Math.abs(s.erC) < .5) { halte(s); s.face = P.clone().sub(s.g); e.la = 1; e.a = .35; } else { va(s, P, e.l.c, d > .15 ? 1 : .5); s.regardBut = P; } return 0; }
      e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n >= fois) { s.besoins.faim = Math.max(0, s.besoins.faim - (faim || .3)); return 1; } s.regardBut = null; s.jouer(geste, au(s, .9, 1.15)); e.n++; e.a = s.geste.d + au(s, .3, 1.2); return 0;
    } });
  }
  /* l'affût : il attend sans bouger, vise l'insecte, bondit dessus */
  function affut(o) {
    return puis({ debut: function (s) { s.et = { ph: 0, t: 0, a: au(s, 1.2, 2.6) }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde; e.t += dt; if (e.t > 45) return 2; if (!M.proieSur) return 2;
      if (e.ph === 0) { e.a -= dt; coup(s, dt, .3); if (e.a > 0) return 0; e.pr = M.proies.find(function (q) { return q.sur && !q.prise && !q.mangee && q.p.distanceTo(s.g) < .6; }) || M.proieSur(s); if (!e.pr) return 2; e.ph = 1; e.a = au(s, .8, 1.6); return 0; }
      var q = e.pr; if (q.mangee && !s.tient) return 2; if (e.ph === 1) { s.regardBut = q.p; e.a -= dt; if (e.a > 0) return 0; var d = s.g.distanceTo(q.p), b = s.fiche.marche.bouche * s.k; va(s, q.p, q.c, d > b * 2.6 ? .8 : .22); if (d < b * 1.9 && Math.abs(s.erC) < .35) { halte(s); s.fonce = true; s.but = q.p; s.butC = q.c; s.regardBut = null; q.fige = true; s.jouer('mordre'); e.ph = 2; e.a = 0; } return 0; }
      if (e.ph === 2) { e.a += dt; var z = e.a / 1.6; s.vBut = z > .27 && z < .40 && s.g.distanceTo(q.p) > s.fiche.marche.bouche * s.k * .95 ? 2.2 : 0; if (z > .36 && !s.tient) { q.prise = true; s.tient = q; } if (z >= .98) { halte(s); lache(s); s.besoins.faim = Math.max(0, s.besoins.faim - .35); return 1; } } return 0;
    } });
  }
  var peur = function (x) { return ['fuite', function (s) { return s.besoins.peur > (x || .5) || (s.courant === 'fuite' && s.besoins.peur > .15); }]; }, envie = function (n, x, nom) { return [n, function (s) { return s.courant === n || (s.besoins[nom || 'curiosite'] > x && !(s.repos_ && s.repos_[n] > s.t)); }]; };
  /* fuir de l'autre côté du tronc : la personne ne le voit plus */
  function derriere(s, v) { var S = s.monde.support, o = S.proj(s.g, s.c, { p: V(), n: V() }), n = s.g.clone().sub(v).setY(0); n.addScaledVector(o.t, -n.dot(o.t)); if (n.lengthSq() < 1e-6) n.copy(o.n); n.normalize(); var A = S.axe(s.c, Math.min(S.troncs[s.c].L * .9, o.u + .10), { p: V(), t: V(), r: 0 }); s.cote = z1.crossVectors(o.n, o.t).dot(n) > 0 ? -1 : 1; return A.p.clone().addScaledVector(n, A.r); }

  /* ============================================================ les lézards verts */
  function gecko(nom, o) {
    C[nom] = Object.assign({
      fuite: puis({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(s.n); s.et = { t: 0, b: derriere(s, v) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; s.fonce = true; if (!e.la) { if (va(s, e.b, s.c, 2, .02) || e.t > 5) { e.la = 1; halte(s); } return 0; } if (s.monde.visiteur) s.regardBut = s.monde.visiteur.p; return e.t > 4 && s.besoins.peur < .2 ? 1 : 0; } }),
      dormir: puis({ debut: function (s) { var l = lieux(s, 'abri') || lieux(s, 'ponte'); s.et = { l: l ? pres(s, l) : null }; }, tick: function (s) { var e = s.et; if (e.l && !e.la) { var P = Va(e.l.p); if (va(s, P, e.l.c, .8, .035) || s.et.t++ > 1e4) { e.la = 1; halte(s); } return 0; } s.sommeil = true; return 0; } }),
      soleil: puis({ debut: function (s) { var l = lieux(s, 'soleil'); s.et = { t: 0, l: l ? pres(s, l) : null, d: au(s, 10, 18) }; }, tick: function (s, dt) { var e = s.et; if (e.l && !e.la) { if (va(s, Va(e.l.p), e.l.c, .8, .03)) { e.la = 1; halte(s); s.face = V(0, s.r() < .7 ? 1 : -1, .2); } return 0; } e.t += dt; s.posture = 'soleil'; return e.t > e.d ? 1 : 0; } }),
      marche: trajets({ n: [3, 6], pause: [.5, 2.2], v: [.7, 1.3], geste: 'lecher', chance: .15 }), affut: affut({}), nectar: gouter('fleur', 'lecher', 3),
      parade: puis({ debut: function (s) { s.et = { t: 0, n: 0, a: .2 }; }, tick: function (s, dt) {          // mouvements saccadés de la tête, puis déplacements en montrant son dos
        var e = s.et, a = s.monde.partenaire(s) || s.monde.animaux.find(function (x) { return x !== s && x.fiche.id === s.fiche.id; }); e.t += dt; e.a -= dt; if (e.t > 34) return 1; if (!a) { if (s.geste || e.a > 0) return 0; if (e.n > 2) return 1; s.jouer(e.n % 2 ? 'parade' : 'hocher'); e.n++; e.a = s.geste.d + .5; return 0; }
        var d = s.g.distanceTo(a.g); s.regardBut = s.geste ? null : a.p; if (s.geste || e.a > 0) return 0; if (d > .09 * s.k + .05) { va(s, a.g, a.c, .55, .09 * s.k + .045); if (s.r() < dt * .5) { halte(s); s.jouer('hocher'); e.a = s.geste.d; } return 0; } halte(s); s.face = a.g.clone().sub(s.g); if (e.n > 3) return 1; s.jouer(e.n % 2 ? 'parade' : 'hocher'); e.n++; e.a = s.geste.d + au(s, .3, .9); return 0;
      } })
    }, o.C);
    Q[nom] = [peur(o.peur), ['dormir', function (s) { return s.nuit || s.pluie > .3; }], ['affut', function (s) { return s.courant === 'affut' || (s.besoins.faim > .62 && !(s.repu > s.t)); }]].concat(o.Q, [['soleil', function (s) { return s.courant === 'soleil' || s.besoins.fatigue > .5 || s.monde.heure < 8.5; }], ['marche', function () { return true; }]]);
  }
  gecko('lezard-bourbon', { peur: .5, C: { seve: gouter('seve', 'lecher', 3), mousse: trajets({ n: [4, 7], pause: [.3, .9], v: [.25, .45], geste: 'lecher', chance: .7, ou: function (s) { var l = lieux(s, 'mousse'); if (!l) return surTronc(s); var q = l[Math.floor(s.r() * l.length)]; return { p: Va(q.p), c: q.c }; } }), oeufs: gouter('ponte', 'lecher', 4, 0) }, Q: [['nectar', function (s) { return s.courant === 'nectar' || (s.besoins.faim > .42 && !(s.repu > s.t) && s.r() < .02); }], envie('mousse', .75)] });
  gecko('lezard-manapany', { peur: .72, C: {
    pollen: puis({ debut: function (s) { var l = lieux(s, 'fleur'); s.et = { l: l ? pres(s, l) : null, t: 0, ph: 0 }; }, tick: function (s, dt) {          // l'abeille butine ; il vient lui prendre sa pelote de pollen
      var e = s.et, M = s.monde; if (!e.l || !M.butineuse) return 2; e.t += dt; if (e.t > 45) return 2; if (!e.ab) e.ab = M.butineuse(e.l); var q = e.ab, P = Va(e.l.p), b = s.fiche.marche.bouche * s.k; s.regardBut = s.geste ? null : q.p;
      if (e.ph === 0) { if (s.g.distanceTo(P) < b * 2.4) { halte(s); s.face = P.clone().sub(s.g); if (q.posee) { e.ph = 1; e.a = .8; } } else va(s, P, e.l.c, .8, b * 2.3); return 0; } e.a -= dt; if (e.a > 0) return 0; if (e.ph === 1) { if (s.g.distanceTo(P) > b * 1.15) { va(s, P, e.l.c, .5, b * 1.1); return 0; } halte(s); s.jouer('mordre'); e.ph = 2; e.a = .62; return 0; } if (e.ph === 2) { q.volee(); e.ph = 3; e.a = 1.1; return 0; } if (e.ph === 3) { s.jouer('lecher'); e.ph = 4; e.a = 2.6; return 0; } s.besoins.faim = Math.max(0, s.besoins.faim - .3); return 1;
    } }), fruit: gouter('fruit', 'lecher', 3) }, Q: [['pollen', function (s) { return s.courant === 'pollen' || (s.besoins.faim > .45 && !(s.repu > s.t) && s.r() < .02); }], ['nectar', function (s) { return s.courant === 'nectar' || (s.besoins.faim > .4 && !(s.repu > s.t) && s.r() < .01); }]] });

  /* ============================================================ le tangue */
  function pasVers(s) { return function () { var l = s.monde.goyaves; return l && l.length ? l[Math.floor(s.r() * l.length)] : null; }; }
  C.tangue = {
    fuite: puis({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(0, 0, 1)), l = (s.monde.couverts || [[s.p.x * 2 - v.x, s.p.z * 2 - v.z]]).slice().sort(function (a, b) { return (Math.hypot(a[0] - s.p.x, a[1] - s.p.z) - .8 * Math.hypot(a[0] - v.x, a[1] - v.z)) - (Math.hypot(b[0] - s.p.x, b[1] - s.p.z) - .8 * Math.hypot(b[0] - v.x, b[1] - v.z)); })[0]; s.et = { t: 0, b: V(l[0], 0, l[1]) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; s.fonce = true; if (!e.la) { if (va(s, e.b, 0, 2.4, .25) || Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < .25 || e.t > 9) { e.la = 1; halte(s); } return 0; } s.posture = 'inquiet'; return e.t > 5 && s.besoins.peur < .2 ? 1 : 0; } }),
    gueule: puis({ debut: function (s) { s.et = { n: 0, a: .1 }; if (s.monde.visiteur) s.face = s.monde.visiteur.p.clone().sub(s.p); }, tick: function (s, dt) { var e = s.et; e.a -= dt; if (s.geste || e.a > 0) return 0; if (e.n > 2 || (e.n && !s.monde.visiteur)) return 1; if (s.monde.visiteur) s.face = s.monde.visiteur.p.clone().sub(s.p); s.jouer('gueule'); e.n++; e.a = s.geste.d + .35; return 0; } }),
    fouiller: trajets({ n: [4, 7], pause: [.4, 1.2], v: [.5, .9], geste: 'fouiller', chance: .92 }),
    ver: puis({ debut: function (s) { s.et = { ph: 0, t: 0 }; }, tick: function (s, dt) { var e = s.et, M = s.monde; e.t += dt; if (!M.petite || e.t > 40) return 2; if (!e.pr) { var a = s.cap + au(s, -.9, .9), d = au(s, .5, 1.1); e.pr = M.petite(s.p.x + Math.sin(a) * d, s.p.z + Math.cos(a) * d); } var q = e.pr, b = s.fiche.marche.bouche * s.k, d2 = Math.hypot(q.p.x - s.g.x, q.p.z - s.g.z); if (e.ph === 0) { s.regardBut = q.p; if (d2 < b * 1.12 && Math.abs(s.erC) < .4) { halte(s); q.fige = true; s.regardBut = null; s.jouer('fouiller', 1.2); e.ph = 1; e.a = s.geste.d * .75; } else va(s, q.p, 0, d2 > .4 ? 1 : .5); return 0; } e.a -= dt; if (e.a > 0) return 0; if (e.ph === 1) { q.prise = true; s.tient = q; s.jouer('manger'); e.ph = 2; e.a = 2.2; return 0; } lache(s); s.besoins.faim = Math.max(0, s.besoins.faim - .35); return 1; } }),
    goyave: puis({ debut: function (s) { var l = (s.monde.goyaves || []).filter(function (g) { return !g.mange; }); s.et = { t: 0, n: 0, g: l.sort(function (a, b) { return Math.hypot(a[0] - s.p.x, a[1] - s.p.z) - Math.hypot(b[0] - s.p.x, b[1] - s.p.z); })[0] }; }, tick: function (s, dt) { var e = s.et; if (!e.g) return 2; e.t += dt; if (e.t > 40) return 2; var P = V(e.g[0], 0, e.g[1]), b = s.fiche.marche.bouche * s.k, d = Math.hypot(P.x - s.g.x, P.z - s.g.z); P.y = s.g.y; if (!e.la) { s.regardBut = P; if (d < b * 1.1 && Math.abs(s.erC) < .4) { halte(s); s.regardBut = null; e.la = 1; e.a = .2; } else va(s, P, 0, d > .4 ? 1 : .5); return 0; } e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n > 1) { if (e.g.manger) e.g.manger(); s.besoins.faim = Math.max(0, s.besoins.faim - .35); return 1; } s.jouer('manger'); e.n++; e.a = s.geste.d + .2; return 0; } }),
    gratter: puis({ debut: function (s) { s.et = { n: 0 }; }, tick: function (s) { if (s.geste) return 0; if (s.et.n > 1) return 1; s.jouer('gratter'); s.et.n++; return 0; } }),
    /* les petits rayés suivent la mère, l'un derrière l'autre */
    file: puis({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) {
      var e = s.et, L = s.monde.animaux.filter(function (a) { return a.fiche.id === s.fiche.id; }), mere = L.find(function (a) { return a.variante.id !== 'jeune'; }) || L[0]; e.t += dt; if (e.t > 40) return 1;
      if (s === mere) { if (!e.w || Math.hypot(e.w.p.x - s.p.x, e.w.p.z - s.p.z) < .2) { e.w = surTronc(s, .75); } va(s, e.w.p, 0, .55, .05); s.fonce = true; s.trace = s.trace || []; var q = s.trace[0]; if (!q || q.distanceTo(s.g) > .02) { s.trace.unshift(s.g.clone()); if (s.trace.length > 400) s.trace.pop(); } if (!s.geste) s.regardBut = null; return 0; }
      var petits = L.filter(function (a) { return a !== mere; }), i = petits.indexOf(s), D = mere.fiche.encombrement * mere.k * .62 + (s.fiche.file || [.09, .135])[0] + i * (s.fiche.file || [.09, .135])[1], tr = mere.trace || [], n = Math.min(tr.length - 1, Math.round(D / .02)); if (n < 4) { va(s, mere.g, 0, .9, .3); s.fonce = true; return 0; } var p = tr[n], d = s.g.distanceTo(p), devant = tr[Math.max(0, n - 4)]; s.but = d > .05 ? p : devant; s.butC = 0; s.fonce = true; s.vBut = borne(mere.allure / (s.fiche.marche.vitesse * s.k) + (d > .05 ? d * 7 : -.05), 0, 3); return 0;
    }, fin: calme }),
    dormir: puis({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, g = s.monde.terrier; if (g && !e.la) { e.t += dt; if (va(s, V(g[0], s.monde.hauteurSol(g[0], g[1]), g[1]), 0, .9, .12) || Math.hypot(g[0] - s.p.x, g[1] - s.p.z) < .12 || e.t > 25) { e.la = 1; halte(s); s.face = V(Math.sin(g[2] || 0), 0, Math.cos(g[2] || 0)); } return 0; } s.sommeil = true; return 0; } }),
    inquiet: puis({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { s.et.t += dt; s.posture = 'inquiet'; return s.et.t > 4 ? 1 : 0; } }),
    marche: trajets({ n: [2, 4], pause: [.4, 1.4], v: [.8, 1.1], geste: 'fouiller', chance: .3 })
  };
  Q.tangue = [['gueule', function (s) { return s.courant === 'gueule' || (s.visD < .75 && s.besoins.peur > .5 && !(s.montreT > s.t) && (s.montreT = s.t + 14)); }], peur(.55), ['dormir', function (s) { return !s.nuit && !s.reveil; }], ['ver', function (s) { return s.courant === 'ver' || (s.besoins.faim > .6 && !(s.repu > s.t)); }], ['goyave', function (s) { return s.courant === 'goyave' || (s.besoins.faim > .45 && s.monde.goyaves && s.r() < .01); }], envie('gratter', .92), ['fouiller', function (s) { return s.courant === 'fouiller' || s.r() < .02; }], ['marche', function () { return true; }]];

  /* ============================================================ le rat, la souris et le chat retourné à l'état sauvage */
  function loinDe(s, v) { return (s.monde.couverts || [[s.p.x * 2 - v.x, s.p.z * 2 - v.z]]).slice().sort(function (a, b) { return (Math.hypot(a[0] - s.p.x, a[1] - s.p.z) - .9 * Math.hypot(a[0] - v.x, a[1] - v.z)) - (Math.hypot(b[0] - s.p.x, b[1] - s.p.z) - .9 * Math.hypot(b[0] - v.x, b[1] - v.z)); })[0]; }
  function mains(s, o) { return posM(s.os.av_pied_G, o || V()).add(posM(s.os.av_pied_D, z1)).multiplyScalar(.5); }
  function gestes(n, fois, src) { return puis({ debut: function (s) { s.et = { n: 0 }; if (src) src(s); }, tick: function (s) { if (s.geste) return 0; if (s.et.n >= fois) return 1; s.jouer(n, au(s, .92, 1.08)); s.et.n++; return 0; } }); }
  var RONGE = {
    fuite: puis({ debut: function (s) { var v = s.menaceur ? s.menaceur.p : s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(0, 0, 1)), l = s.monde.trou && s.rentre ? s.monde.trou : loinDe(s, v); s.et = { t: 0, b: V(l[0], 0, l[1]) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; s.fonce = true; e.b.y = s.g.y; if (!e.la) { if (va(s, e.b, 0, s.fiche.marche.fuite || 5, .05) || e.t > 6) { e.la = 1; halte(s); s.abrite = true; if (s.surFuite) s.surFuite(); } return 0; } return e.t > 4 && s.besoins.peur < .2 ? 1 : 0; }, }),
    dormir: C.tangue.dormir, toilette: gestes('toilette', 3), sentir: gestes('dresser', 2), ronger: gestes('ronger', 3), menace: gestes('menace', 2, function (s) { var q = s.menaceur || s.monde.visiteur; if (q) s.face = q.p.clone().sub(s.p); }),
    /* il s'assied et tourne sa nourriture entre ses mains */
    grignoter: puis({ debut: function (s) { C.tangue.goyave.debut(s); }, tick: function (s, dt) {
      var e = s.et; if (e.m) { mains(s, e.m.p); e.m.p.y += .002 * s.k; if (e.m.maj) e.m.maj(); if (s.geste) return 0; if (++e.n > 2) { e.m.oter(); e.m = null; s.besoins.faim = Math.max(0, s.besoins.faim - .4); return 1; } s.jouer('manger'); return 0; }
      if (!e.g) return 2; e.t += dt; if (e.t > 40) return 2; var P = V(e.g[0], s.g.y, e.g[1]), b = s.fiche.marche.bouche * s.k + (s.fiche.recul || 0), d = Math.hypot(P.x - s.g.x, P.z - s.g.z); if (!e.la) { s.regardBut = P; if (d < b * 1.15 && Math.abs(s.erC) < .4) { halte(s); s.regardBut = null; e.la = 1; s.jouer('ronger'); } else va(s, P, 0, d > .3 ? 1.1 : .5); return 0; } if (s.geste) return 0; s.jouer('manger'); e.n = 0; e.m = s.monde.miette ? s.monde.miette(.0048 * s.fiche.marche.haut / .0405 * s.k) : { p: V(), oter: function () {} }; return 0;
    }, fin: function (s) { if (s.et && s.et.m) { s.et.m.oter(); s.et.m = null; } } }),
    /* trop gros pour être mangé ici : il l'emporte dans sa cachette */
    cachette: puis({ debut: function (s) { C.tangue.goyave.debut(s); }, tick: function (s, dt) {
      var e = s.et, T0 = s.monde.terrier; if (!e.g || !T0 || !e.g.prendre) return 2; e.t += dt; if (e.t > 45) return 2; if (!e.la) { var P = V(e.g[0], s.g.y, e.g[1]), b = s.fiche.marche.bouche * s.k + (s.fiche.recul || 0), d = Math.hypot(P.x - s.g.x, P.z - s.g.z); s.regardBut = P; if (d < b * 1.1 && Math.abs(s.erC) < .4) { halte(s); s.regardBut = null; e.la = 1; s.tient = e.g.prendre(); } else va(s, P, 0, d > .3 ? 1.1 : .5); return 0; }
      var h = V(T0[0], s.g.y, T0[1]); if (va(s, h, 0, .75, .10) || Math.hypot(h.x - s.g.x, h.z - s.g.z) < .10) { s.tient = null; e.g.manger(); s.besoins.faim = Math.max(0, s.besoins.faim - .3); return 1; } return 0;
    }, fin: function (s) { if (s.tient && s.et && s.et.g) { s.tient = null; s.et.g.manger(); } calme(s); } }),
    marche: trajets({ n: [3, 6], pause: [.3, 1.6], v: [.8, 1.5], geste: 'dresser', chance: .22 })
  };
  var TETE = [['fuite', function (s) { return s.besoins.peur > .5 || s.vuChat || (s.courant === 'fuite' && s.besoins.peur > .15); }], ['dormir', function (s) { return !s.nuit && !s.reveil; }], ['grignoter', function (s) { return s.courant === 'grignoter' || (s.besoins.faim > .55 && !(s.repu > s.t)); }], envie('toilette', .88), ['sentir', function (s) { return s.courant === 'sentir' || s.r() < .0015; }], ['marche', function () { return true; }]];
  C.rat = Object.assign({}, RONGE); Q.rat = [['menace', function (s) { return s.courant === 'menace' || (s.visD < .45 && s.besoins.peur > .5 && !(s.montreT > s.t) && (s.montreT = s.t + 16)); }]].concat(TETE);
  C.souris = Object.assign({}, RONGE, {
    /* elle ne s'éloigne guère de son trou : un aller et retour, jamais loin */
    trou: puis({ debut: function (s) { s.et = { n: 0, a: 0 }; }, tick: function (s, dt) { var e = s.et, h = s.monde.terrier; if (!h) return 2; e.a -= dt; if (e.a > 0 || s.geste) return 0; if (!e.w) { if (e.n > 3) return 1; var a = s.r() * 6.283, d = au(s, .25, .6); e.w = e.n % 2 ? V(h[0] + Math.sin(h[2]) * .06, 0, h[1] + Math.cos(h[2]) * .06) : V(h[0] + Math.sin(h[2] + (a - 3.14) * .3) * d, 0, h[1] + Math.cos(h[2] + (a - 3.14) * .3) * d); e.n++; e.tt = 0; } e.w.y = s.g.y; e.tt += dt; if (va(s, e.w, 0, 1.6, .02) || e.tt > 6) { halte(s); e.w = null; e.a = au(s, .3, 1); if (e.n % 2) s.jouer('dresser'); } return 0; } })
  }); Q.souris = TETE;
  /* le chat : ronde lente ; il voit la proie, s'approche ventre à terre, se tapit, bondit. Réussir ou non n'est pas décidé ici : a.issue() le dit, sinon la proie s'échappe. */
  function proieDe(s) { return s.cible || s.monde.animaux.filter(function (a) { return /^(rat|souris)$/.test(a.fiche.id) && !a.abrite; }).sort(function (a, b) { return a.p.distanceTo(s.p) - b.p.distanceTo(s.p); })[0]; }
  C.chat = {
    fuite: puis({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(0, 0, 1)), d = s.p.clone().sub(v).setY(0).normalize(); s.et = { t: 0, b: s.p.clone().addScaledVector(d, 3.2) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; s.fonce = true; if (!e.la) { e.b.y = s.g.y; if (va(s, e.b, 0, 4, .3) || e.t > 6) { e.la = 1; halte(s); s.posture = 'affut'; } return 0; } if (s.monde.visiteur) s.regardBut = s.monde.visiteur.p; return e.t > 5 && s.besoins.peur < .2 ? 1 : 0; } }),
    feuler: gestes('feuler', 2, function (s) { if (s.monde.visiteur) s.face = s.monde.visiteur.p.clone().sub(s.p); }), etirer: gestes('etirer', 1), toilette: gestes('toilette', 2, function (s) { s.posture = 'assis'; }),
    dormir: puis({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, g = s.monde.repaire; e.t += dt; if (g && !e.la) { if (va(s, V(g[0], s.g.y, g[1]), 0, .9, .10) || e.t > 14) { e.la = 1; halte(s); } return 0; } s.sommeil = true; return 0; } }),
    assis: puis({ debut: function (s) { s.et = { t: 0, a: 0 }; }, tick: function (s, dt) { var e = s.et; e.t += dt; s.posture = 'assis'; coup(s, dt * .5, 2); return e.t > 14 ? 1 : 0; } }),
    file: C.tangue.file, ronde: trajets({ n: [3, 5], pause: [.6, 2.4], v: [.8, 1.05] }),
    chasse: puis({ debut: function (s) { var q = proieDe(s); s.et = { ph: 0, t: 0, q: q, a: 0 }; s.appris = 0; if (q) { q.menaceur = s; q.vuChat = false; } dit(s, 'approche'); }, tick: function (s, dt) {
      var e = s.et, q = e.q; e.t += dt; if (!q || e.t > 60) return 2; z2.copy(q.p).sub(s.g).setY(0); var d = z2.length(), L = s.fiche.marche.bouche * s.k; if (e.ph < 4) s.regardBut = q.p;
      if (e.ph < 2 && (q.vuChat || q.abrite)) { e.ph = 5; e.a = 1.6; halte(s); s.posture = 'affut'; dit(s, 'manquee'); return 0; }
      if (e.ph === 0) { s.pasDe = 'approche'; s.posture = 'affut'; if (d < L * 4.2) { halte(s); s.face = z2.clone(); e.ph = 1; e.a = au(s, 2.2, 3.2); dit(s, 'affut'); } else va(s, q.p, 0, d > L * 8 ? .85 : .45); if (q.fiche.sens && d < (q.vue || 0)) { q.vuChat = true; } return 0; }
      if (e.ph === 1) { s.face = z2.clone(); e.a -= dt; if (e.a > 0) return 0; if (s.contact && !s.monde.contacts.voie(s, s.g, q.p) && (e.tour = (e.tour || 0) + 1) < 4) { s.face = null; e.ph = 0; e.a = 0; s.et.cote = V(q.p.x + (s.r() - .5) * .9, s.g.y, q.p.z + (s.r() - .5) * .9); return 0; } e.ph = 2; e.de = s.g.clone(); e.ok = s.issue ? s.issue(s, q) : false; if (!e.ok) { if (q.demander) q.demander(null); q.vuChat = true; } if (e.ok) { q.fige = true; q.but = null; q.vBut = 0; } e.vers = s.g.clone().addScaledVector(z2.normalize(), Math.max(.05, d - L * .92)); e.v = 0; s.face = null; s.jouer('bond'); e.d = s.geste.d * .92; dit(s, 'bond'); return 0; }
      if (e.ph === 2) { e.v += dt; var u = borne(e.v / e.d, 0, 1), h = lisse(.16, .86, u), sv = borne((u - .16) / .70, 0, 1); s.but = null; s.vBut = 0; s.g.x = mel(e.de.x, e.vers.x, h); s.g.z = mel(e.de.z, e.vers.z, h); s.leve = .20 * s.k * 4 * sv * (1 - sv); s.pieds.forEach(function (p) { p.vol = null; SURFACE.cible(s, p, 0, p.a, p.na); }); if (u >= 1) { s.leve = 0; e.ph = e.ok ? 3 : 5; e.a = e.ok ? 1.2 : 2.2; s.posture = 'affut'; if (e.ok) { q.prise = true; dit(s, 'prise'); } else dit(s, 'manquee'); } return 0; }
      if (e.ph === 3) { e.a -= dt; if (e.a > 0) return 0; s.regardBut = null; s.posture = null; s.pasDe = null; e.ph = 4; var c = s.monde.repaire || [s.g.x + 2, s.g.z + 2]; e.w = V(c[0], s.g.y, c[1]); e.a = 6; return 0; }
      if (e.ph === 4) { e.a -= dt; if (va(s, e.w, 0, 1, .15) || e.a < 0) { s.besoins.faim = .05; return 1; } return 0; }
      s.regardBut = q.p; e.a -= dt; if (e.a > 0) return 0; if (!e.r) { e.r = 1; s.regardBut = null; s.posture = 'assis'; e.a = 3; return 0; } return 1;
    }, fin: function (s) { s.pasDe = null; if (s.et && s.et.q) s.et.q.menaceur = null; calme(s); } })
  };
  function dit(s, x) { if (s.surChasse) s.surChasse(x); }
  Q.chat = [['feuler', function (s) { return s.courant === 'feuler' || (s.visD < 1.3 && s.besoins.peur > .5 && !(s.montreT > s.t) && (s.montreT = s.t + 14)); }], peur(.55), ['dormir', function (s) { return !s.nuit && s.besoins.fatigue > .5 && !s.reveil; }], ['chasse', function (s) { return s.courant === 'chasse' || (s.besoins.faim > .6 && !(s.repu > s.t) && !!proieDe(s)); }], envie('toilette', .88), envie('assis', .8, 'fatigue'), ['ronde', function () { return true; }]];

  /* ============================================================ les chauves-souris */
  function giteLibre(s, genre) { var l = (s.monde.gites || []).filter(function (g) { return (!g.pris || g.pris === s) && (!genre || g.genre === genre); }); if (!l.length) return null; if (s.contact) { var lb = l.filter(function (g) { return s.monde.contacts.gite(s, g, CHIRO.placeGite); }); if (lb.length) l = lb; } return l.sort(function (a, b) { return Va(a.p).distanceTo(s.p) - Va(b.p).distanceTo(s.p) + (a.rang || 0) - (b.rang || 0); })[0]; }
  function auGite(s, genre) { if (s.mode === 'pose') return true; if (s.mode === 'vol') CHIRO.versGite(s, giteLibre(s, genre || s.fiche.gite)); return false; }
  function libreV(s) { s.planeur = 0; s.vBut = s.fiche.vol.vitesse; s.vif = 1; s.plonge = 0; s.basV = null; s.regardBut = null; s.posture = null; s.sommeil = false; s.rampe = null; if (s.tient) { if (s.tient.lacher) s.tient.lacher(); else s.tient.mangee = true; s.tient = null; } }
  function vol(o) { var d = o.debut; o.debut = function (s) { libreV(s); if (d) d(s); }; o.fin = libreV; return o; }
  function errer(s, y, r) { var z = s.monde.zone, a = s.r() * 6.283, d = z.r * (r || .8) * Math.sqrt(s.r()); return V(z.c[0] + Math.sin(a) * d, s.monde.hauteurSol(z.c[0], z.c[1]) + y, z.c[1] + Math.cos(a) * d); }
  function voler(s, dt, y, r) { if (!CHIRO.envol(s)) return false; var e = s.et; if (!e.w || Math.hypot(e.w.x - s.p.x, e.w.z - s.p.z) < Math.max(.8, s.allure * .35) || (e.wt = (e.wt || 0) + dt) > 5) { e.w = errer(s, y * au(s, .8, 1.25), r); e.wt = 0; } s.but.copy(e.w); return true; }
  function auRepos(s, dt, gestes) { s.gesteT -= dt; if (s.gesteT < 0 && !s.geste) { var n = gestes[Math.floor(s.r() * gestes.length)]; if (n === 'regard') { s.regardBut = s.p.clone().add(V((s.r() - .5) * 3, -s.r() * 1.5, (s.r() - .5) * 3)); s.gesteT = 1 + 2 * s.r(); } else { s.regardBut = null; s.jouer(n); s.gesteT = s.geste.d + 1.5 + 4 * s.r(); } } if (s.monde.visiteur && s.visD < s.fiche.sens.alerte * 2) s.regardBut = s.monde.visiteur.p; }
  var COMMUN = {
    fuite: vol({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p, d = s.p.clone().sub(v).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); s.et = { t: 0, b: s.p.clone().add(d.normalize().multiplyScalar(s.monde.zone.r * .7)).setY(s.p.y + 1.5) }; s.but.copy(s.et.b); }, tick: function (s, dt) { var e = s.et; e.t += dt; if (!CHIRO.envol(s)) return 0; s.vBut = s.fiche.vol.vitesse * 1.3; if (e.t < 2.5) s.but.copy(e.b); else voler(s, dt, 3); return e.t > 7 ? 1 : 0; } }),
    dormir: vol({ debut: function (s) { s.et = {}; }, tick: function (s, dt) { if (!auGite(s)) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } s.sommeil = s.t - (s.atterri || -9) > 3; return 0; } }),
    toilette: vol({ debut: function (s) { s.et = { n: 0 }; }, tick: function (s, dt) { if (!auGite(s)) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } if (s.geste) return 0; if (s.et.n > 2) return 1; s.jouer(s.et.n === 1 ? 'etirer' : 'toilette'); s.et.n++; return 0; } }),
    repos: vol({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { if (!auGite(s)) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } s.et.t += dt; auRepos(s, dt, s.fiche.gestesPose); return s.et.t > 25 ? 1 : 0; } })
  };
  /* chasse en vol : poursuite, crochets, prise ; elle mange en volant */
  function chasse(o) {
    return vol({ debut: function (s) { s.et = { n: 0, t: 0, max: 3 }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde; e.t += dt; if (e.t > 45) return 1; if (!M.insecte) return 2; if (!CHIRO.envol(s)) return 0; var q = e.q;
      if (s.tient) { e.a -= dt; voler(s, dt, o.y); if (!s.geste && !e.m) { s.jouer('manger', 2.4); e.m = 1; } if (e.a < 0) { s.tient.mangee = true; s.tient = null; s.besoins.faim = Math.max(0, s.besoins.faim - .25); if (++e.n >= e.max) return 1; } return 0; }
      if (!q || q.mangee || q.prise) { if (o.cercle && M.lampe) { e.g = (e.g || s.r() * 6) + dt * s.allure / o.cercle[0]; s.but.set(M.lampe[0] + Math.cos(e.g) * o.cercle[0], M.lampe[1] + o.cercle[1], M.lampe[2] + Math.sin(e.g) * o.cercle[0]); } else voler(s, dt, o.y); e.w8 = (e.w8 || 0) + dt; if (e.w8 > (o.attend || 1.5)) { e.w8 = 0; var L = M.lampe, c = L && o.lampe ? V(L[0] + (s.r() - .5) * 2.4, L[1] - 1 - s.r() * (o.bas || 1.5), L[2] + (s.r() - .5) * 2.4) : errer(s, o.y, .6); e.q = M.insecte(c); e.pt = 0; } return 0; }
      e.pt += dt; z1.copy(q.p).sub(s.p); var d = z1.length(); s.but.copy(q.p).addScaledVector(z1, .15); s.plonge = o.pique || 4; s.vBut = s.fiche.vol.vitesse * (o.pique && s.p.y - q.p.y > 1.5 ? 1.5 : .85); s.vif = 1.7; s.regardBut = q.p; if (M.surSon && (e.so = (e.so || 0) - dt) < 0) { e.so = borne(d * .10, .07, .5); M.surSon('sonar', s, .5); }          /* le sonar, ralenti pour l'oreille : la cadence monte en approchant */ if (d < s.fiche.encombrement * s.k * .55 + .08 || (e.pt > 6 && d < 1)) { q.prise = true; s.tient = q; e.q = null; e.m = 0; e.a = 1.6; s.vif = 1; s.plonge = 0; } else if (e.pt > 9) { q.mangee = true; e.q = null; s.vif = 1; } return 0;
    } });
  }
  var NUITV = function (n) { return [n, function (s) { return s.nuit && (s.courant === n || s.besoins.faim > .2); }]; }, JOUR = ['dormir', function (s) { return !s.nuit && !(s.reveil > s.t) && !(s.fiche.veille && s.r() < 2); }], FIN = ['repos', function () { return true; }];
  C['petit-molosse'] = Object.assign({}, COMMUN, {
    colonie: vol({ debut: function (s) { s.et = { t: 0, a: au(s, .5, 3) }; }, tick: function (s, dt) { var e = s.et; if (!auGite(s, 'fissure')) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } e.t += dt; e.a -= dt; if (e.a < 0 && !s.geste) { s.jouer(s.r() < .45 ? 'cri' : s.r() < .6 ? 'rampe' : 'toilette', 1.2); e.a = s.geste.d + au(s, .6, 3); } return e.t > 24 ? 1 : 0; } }),
    flux: vol({ debut: function (s) { s.et = { t: 0, a: s.monde.animaux.indexOf(s) * .55 + s.r() * .3 }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (e.t < e.a) return 0; if (!CHIRO.envol(s)) { return 0; } var F = s.monde.versMer || [0, 14]; if (e.t < e.a + 6) { s.but.set(F[0] + Math.sin(s.t * 2.1 + e.a * 5) * 1.4, s.monde.hauteurSol(F[0], F[1]) + 2.6 + .5 * Math.sin(s.t * 3 + e.a * 9), F[1]); s.vBut = s.fiche.vol.vitesse * 1.05; return 0; } voler(s, dt, 3); return e.t > e.a + 10 ? 1 : 0; } }),
    chasse: chasse({ y: 2.6, attend: .9 }), lampadaire: chasse({ y: 3, lampe: true, bas: 1.2, cercle: [2.0, -.8], attend: .8 }),
    groupe: vol({ debut: function (s) { s.et = { t: 0, a: s.r() * 6 }; }, tick: function (s, dt) { var e = s.et, a = s.monde.animaux[0]; e.t += dt; if (!CHIRO.envol(s)) return 0; if (a === s) { voler(s, dt, 2.4); } else { s.but.copy(a.p).add(z1.set(Math.sin(s.t * 1.7 + e.a), .5 * Math.sin(s.t * 2.3 + e.a), Math.cos(s.t * 1.3 + e.a)).multiplyScalar(1.1)).addScaledVector(a.v, .5); s.vBut = borne(a.allure + (s.p.distanceTo(a.p) - 1) * 1.2, 2.5, s.fiche.vol.vitesse * 1.4); } return e.t > 16 ? 1 : 0; } }),
    boire: vol({ debut: function (s) { s.et = { t: 0, n: 0 }; }, tick: function (s, dt) { var e = s.et, E = s.monde.mare; if (!E) return 2; e.t += dt; if (e.t > 30) return 1; if (!CHIRO.envol(s)) return 0; var d = Math.hypot(E[0] - s.p.x, E[2] - s.p.z); s.basV = -.2; if (!e.ap) { if (d < 3.2) e.ap = 1; s.but.set(E[0], E[1] + 1.2, E[2]); } else { s.but.set(E[0] + Math.sin(s.cap) * 1.5, E[1] + .02, E[2] + Math.cos(s.cap) * 1.5); s.plonge = 3; if (s.p.y < E[1] + .03) { s.p.y = E[1] + .03; s.vy = Math.max(s.vy, 0); if (!e.to) { e.to = 1; if (s.monde.eclabousser) s.monde.eclabousser(s.p.clone().setY(E[1]), .12); } } if (d > 2.6 && e.to || (e.at = (e.at || 0) + dt) > 3) { e.ap = 0; e.to = 0; e.at = 0; s.plonge = 0; if (++e.n > 2) return 1; } if (e.to && d > .7) s.but.y = E[1] + 2; } return 0; } })
  });
  Q['petit-molosse'] = [peur(.55), NUITV('lampadaire'), ['groupe', function (s) { return s.nuit; }], ['colonie', function () { return true; }]];
  C.taphien = Object.assign({}, COMMUN, {
    veille: COMMUN.repos,
    /* propre au taphien : il glisse de côté autour du tronc et disparaît derrière */
    cache: { debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et; if (!auGite(s, 'ecorce')) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } e.t += dt; if (!e.n) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.monde.oeil || V(0, 0, 9), S = s.monde.support, o = S.proj(z3.copy(s.place.p), s.gite.c || 0, { p: V(), n: V() }), n = s.place.p.clone().sub(v).setY(0).normalize(); if (n.dot(o.n) > -.05) n.applyAxisAngle(V(0, 1, 0), .9); e.n = 1; s.rampe = { n: n.normalize(), dy: 0 }; } if (e.t > .8) e.vu = 1; if (!s.rampe) { auRepos(s, dt, ['regard']); if (e.t > 9 && s.besoins.peur < .3) return 1; } return e.t > 30 ? 1 : 0; }, fin: libreV },
    proiejour: vol({ debut: function (s) { s.et = { ph: 0, t: 0 }; }, tick: function (s, dt) { var e = s.et, M = s.monde; e.t += dt; if (e.t > 40) return 2; if (e.ph === 0) { if (!auGite(s)) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } e.a = (e.a == null ? 1 : e.a) - dt; if (e.a > 0) return 0; if (!M.insecte) return 2; e.q = M.insecte(s.p.clone().addScaledVector(s.gn, 1.5).add(V(0, -.5, 0))); s.regardBut = e.q.p; e.ph = 1; e.a = 1.4; return 0; } if (e.ph === 1) { e.a -= dt; if (e.a > 0) return 0; if (!CHIRO.envol(s)) return 0; var q = e.q; s.but.copy(q.p); s.vif = 1.8; s.vBut = s.fiche.vol.vitesse * .7; if (s.p.distanceTo(q.p) < .24) { q.prise = true; s.tient = q; e.ph = 2; s.vif = 1; } return 0; } if (!auGite(s)) return 0; if (!e.m) { s.jouer('manger'); e.m = 1; return 0; } if (s.geste) return 0; return 1; } }),
    haut: chasse({ y: 7, lampe: true, bas: 5.5, cercle: [5.5, 2.4], pique: 8, attend: 2.6 }),
    appel: vol({ debut: function (s) { s.et = { n: 0, a: .2 }; }, tick: function (s, dt) { if (!auGite(s)) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } var e = s.et, a = s.monde.animaux.find(function (x) { return x !== s; }); if (a) s.regardBut = a.p; e.a -= dt; if (e.a < 0 && !s.geste) { if (e.n > 4) return 1; s.jouer('cri'); e.n++; e.a = au(s, 2, 3); } return 0; } })
  });
  Q.taphien = [['fuite', function (s) { return s.besoins.peur > .85 || (s.courant === 'fuite' && s.besoins.peur > .3); }], ['cache', function (s) { return s.courant === 'cache' || s.besoins.peur > .3; }], NUITV('haut'), envie('toilette', .85), FIN];
  C['roussette-noire'] = Object.assign({}, COMMUN, {
    dortoir: COMMUN.repos,
    depart: vol({ debut: function (s) { s.et = { t: 0, a: s.monde.animaux.indexOf(s) * 1.1 }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (e.t < e.a) return 0; if (e.t < e.a + 2.4 && s.mode === 'pose') { if (!e.g) { s.jouer('etirer', 1.8); e.g = 1; } return 0; } if (!voler(s, dt, 6, 1)) return 0; s.planeur = 1; return e.t > e.a + 22 ? 1 : 0; } }),
    /* propre à la roussette : elle presse la pulpe, avale le jus et recrache la boulette */
    fruit: vol({ debut: function (s) { s.et = { ph: 0, t: 0, n: 0 }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde; e.t += dt; if (e.t > 70) return 2; if (e.ph === 0) { var l = (M.fruits || []).filter(function (f) { return !f.pris; }); if (!l.length) return 2; e.f = l.sort(function (a, b) { return Va(a.p).distanceTo(s.p) - Va(b.p).distanceTo(s.p); })[0]; e.ph = 1; }
      if (e.ph === 1) { if (s.mode === 'pose' && !e.la) { CHIRO.envol(s); return 0; } if (!CHIRO.envol(s)) return 0; var P = Va(e.f.p); s.but.copy(P); s.vBut = Math.min(s.fiche.vol.vitesse * .6, 1.6 + s.p.distanceTo(P)); s.vif = 1.4; s.basV = .3; if (s.p.distanceTo(P) < .34 || e.t > 14) { s.tient = e.f.prendre(); e.ph = 2; s.vif = 1; } return 0; }
      if (e.ph === 2) { if (!auGite(s)) return 0; e.ph = 3; e.a = .5; return 0; } e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n > 2) { s.besoins.faim = Math.max(0, s.besoins.faim - .5); return 1; } s.regardBut = null; s.jouer('manger'); e.n++; e.a = s.geste.d; e.cr = 0; return 0;
    } }),
    dispute: vol({ debut: function (s) { s.et = { n: 0, a: s.r() * .5 }; }, tick: function (s, dt) { if (!auGite(s)) { if (s.mode === 'vol') voler(s, dt, 3); return 0; } var e = s.et, a = s.monde.animaux.find(function (x) { return x !== s; }); if (a) s.regardBut = s.geste ? null : a.p; e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n > 3) return 1; s.jouer(e.n % 2 ? 'cri' : 'griffe'); e.n++; e.a = s.geste.d + au(s, .1, .7); return 0; } }),
    boire: C['petit-molosse'].boire
  });
  Q['roussette-noire'] = [peur(.55), ['fruit', function (s) { return s.nuit && (s.courant === 'fruit' || (s.besoins.faim > .4 && !(s.repu > s.t))); }], ['dormir', function (s) { return !s.nuit && s.besoins.fatigue > .8; }], envie('toilette', .8), ['dortoir', function () { return true; }]];

  /* ============================================================ l'agame (« caméléon ») : il guette, montre sa gorge, court, creuse */
  function tasDe(s) { var l = lieux(s, 'guet'); return l ? l.slice().sort(function (a, b) { return Math.abs(Va(a.p).distanceTo(s.g) - .7) - Math.abs(Va(b.p).distanceTo(s.g) - .7); }) : []; }
  function rivalDe(s) { return s.monde.animaux.filter(function (a) { return a !== s && a.fiche.id === 'agame' && a.variante.id !== 'jeune'; })[0]; }
  /* insecte au sol : attendre, viser, courir, mordre */
  function happer(o) {
    return puis({ debut: function (s) { s.et = { ph: 0, t: 0, a: au(s, .8, 2) }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde, q = e.q; e.t += dt; if (e.t > 40) return 2; if (!M.petite) return 2; var L = s.fiche.marche.bouche * s.k * s.taille;
      if (e.ph === 0) { e.a -= dt; coup(s, dt, .5); if (e.a > 0) return 0; q = e.q = M.proies.filter(function (x) { return x.petite && !x.prise && !x.mangee && x.p.distanceTo(s.g) < o.vue; })[0]; if (!q) { for (var i = 0, a, d, x, z; i < 9; i++) { a = s.cap + au(s, -1.1, 1.1); d = o.loin * au(s, .6, 1); x = s.g.x + Math.sin(a) * d; z = s.g.z + Math.cos(a) * d; if (M.surface < -90 || !mouille(M, x, z) || i === 8) break; } q = e.q = M.petite(x, z); q.petite = true; } e.ph = 1; e.a = au(s, .7, 1.5); return 0; }
      if (q.mangee && !s.tient) return 2; z2.copy(q.p).sub(s.g); var dd = z2.length();
      if (e.ph === 1) { s.regardBut = q.p; s.face = z2.clone(); e.a -= dt; if (e.a < 0) e.ph = 2; return 0; }
      if (e.ph === 2) { s.regardBut = q.p; if (dd < L * (o.portee || 1.5) && Math.abs(s.erC) < .22) { halte(s); q.fige = true; s.regardBut = null; s.jouer(o.geste); e.ph = 3; e.a = 0; return 0; } if (dd < L * (o.portee || 1.5)) { s.but = null; s.vBut = 0; s.face = z2.clone(); return 0; } if (o.bond && dd > L * 4 && !s.bond) { s.face = z2.clone(); if (Math.abs(s.erC) < .3) SAUT.vers(s, s.g.clone().addScaledVector(z2.normalize(), dd - L * 1.3), .22 * s.k); return 0; } s.fonce = !!o.fonce; va(s, q.p, 0, dd > L * 4 ? o.v : .7); return 0; }
      e.a += dt; var u = e.a / (s.geste ? s.geste.d : 1); if (e.a > o.prise && !s.tient && !q.mangee && !e.m) { q.prise = true; s.tient = q; e.m = 1; } if (!s.geste) { halte(s); lache(s); s.besoins.faim = Math.max(0, s.besoins.faim - .35); return 1; } return 0;
    } });
  }
  C.agame = {
    fuite: puis({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(0, 0, 1)), l = loinDe(s, v); s.et = { t: 0, b: V(l[0], 0, l[1]) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; s.fonce = true; e.b.y = s.monde.hauteurSol(e.b.x, e.b.z); if (!e.la) { if (va(s, e.b, 0, s.fiche.marche.fuite, .06) || e.t > 6) { e.la = 1; halte(s); s.posture = 'dormir'; } return 0; } s.posture = null; return e.t > 5 && s.besoins.peur < .2 ? 1 : 0; } }),
    /* en vue sur une pierre : il ne bouge que la tête, puis hoche */
    guet: puis({ debut: function (s) { var l = tasDe(s); s.et = { t: 0, a: au(s, 2, 4), l: l.length ? l[Math.floor(s.r() * Math.min(2, l.length))] : null }; }, tick: function (s, dt) { var e = s.et; if (e.l && !e.la) { e.t += dt; if (va(s, Va(e.l.p), 0, .85, .025) || e.t > 14) { e.la = 1; e.t = 0; halte(s); } return 0; } e.t += dt; e.a -= dt; if (!s.geste) coup(s, dt * .7, .8); if (e.a < 0 && !s.geste) { s.regardBut = null; if (s.variante.id === 'male' && s.r() < .7) s.jouer('hocher'); e.a = au(s, 3, 6); } return e.t > 18 ? 1 : 0; } }),
    soleil: puis({ debut: function (s) { var l = tasDe(s); s.et = { t: 0, l: l[0] || null, d: au(s, 12, 20) }; }, tick: function (s, dt) { var e = s.et; if (e.l && !e.la) { e.t += dt; if (va(s, Va(e.l.p), 0, .8, .025) || e.t > 14) { e.la = 1; e.t = 0; halte(s); s.face = V(.6, 0, .5); } return 0; } e.t += dt; s.posture = 'soleil'; return e.t > e.d ? 1 : 0; } }),
    affut: happer({ vue: .9, loin: .38, geste: 'mordre', v: 2.2, prise: .55, fonce: true }), marche: trajets({ n: [3, 5], pause: [.8, 2.8], v: [.7, 1.4] }),
    /* deux mâles : gorge rouge, corps qui monte et descend, de profil l'un pour l'autre */
    parade: puis({ debut: function (s) { s.et = { t: 0, n: 0, a: s.r() * 1.2 }; }, tick: function (s, dt) { var e = s.et, a = rivalDe(s); e.t += dt; e.a -= dt; if (e.t > 30) return 1; if (a && !s.geste) { var d = s.g.distanceTo(a.g); s.regardBut = a.p; if (d > .42 && e.a < 0 && e.t < 14) { va(s, a.g, a.c, .8, .4); return 0; } halte(s); z2.copy(a.g).sub(s.g).setY(0); s.face = V(z2.z, 0, -z2.x).multiplyScalar(s.monde.animaux.indexOf(s) % 2 ? -1 : 1).add(z2.multiplyScalar(.9)); } if (s.geste || e.a > 0) return 0; if (e.n > 4) return 1; s.jouer(e.n % 3 === 2 ? 'hocher' : 'pompes'); e.n++; e.a = s.geste.d + au(s, .3, 1.4); return 0; } }),
    /* la femelle creuse la terre meuble, pond, puis rebouche et s'en va : elle ne reviendra pas */
    ponte: puis({ debut: function (s) { var l = lieux(s, 'sable'); s.et = { l: l ? pres(s, l) : null, t: 0, n: 0 }; }, tick: function (s, dt) { var e = s.et; if (!e.l) return 2; e.t += dt; if (!e.la) { if (va(s, Va(e.l.p), 0, .8, .02) || e.t > 20) { e.la = 1; halte(s); s.face = V(-.8, 0, .6); e.a = .8; } return 0; } e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n > 13) return 1; var g = e.n < 6 ? 'creuser' : e.n < 9 ? 'pondre' : 'creuser'; s.jouer(g, au(s, .92, 1.1)); if (g === 'creuser' && s.monde.terre) s.monde.terre({ p: s.g.toArray(), cap: s.cap + PI }, s.geste.d); if (g === 'pondre') s.pondus = (s.pondus || 0) + 1; e.n++; return 0; } }),
    dormir: puis({ debut: function (s) { s.et = { t: 0, l: (s.monde.couverts || [])[0] }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (e.l && !e.la) { if (va(s, V(e.l[0], s.monde.hauteurSol(e.l[0], e.l[1]), e.l[1]), 0, .8, .05) || e.t > 16) { e.la = 1; halte(s); } return 0; } s.sommeil = true; return 0; } })
  };
  Q.agame = [peur(.5), ['dormir', function (s) { return s.nuit || s.pluie > .6; }], ['parade', function (s) { return s.variante.id === 'male' && !!rivalDe(s) && rivalDe(s).variante.id === 'male' && (s.courant === 'parade' || s.besoins.curiosite > .7); }], ['affut', function (s) { return s.courant === 'affut' || (s.besoins.faim > .5 && !(s.repu > s.t)); }], envie('marche', .8), envie('soleil', .7, 'fatigue'), ['guet', function () { return true; }]];

  /* ============================================================ la grenouille et son têtard */
  /* le bord de l'eau, ou une feuille de nénuphar : un point sec à portée */
  function cherche(s, eau, d0, d1, P) { var M = s.monde, b = null, m = 1e9; P = P || s.g; for (var i = 0; i < 60; i++) { var a = i * 2.399963 + s.r(), d = mel(d0, d1, Math.sqrt((i + .5) / 60)), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d, w = mouille(M, x, z), hh = M.hauteurSol(x, z); if (w !== !!eau || (!eau && hh > M.surface + .16) || (eau && profond(M, x, z) < eau)) continue; if (d < m) { m = d; b = V(x, w ? M.surface : hh, z); } } return b; }
  function enEau(s, dt) { if (s.mode === 'eau') return true; var e = s.et; if (s.bond) return false; if (!e.w1) e.w1 = cherche(s, .08, .12, 3.2); if (!e.w1) return false; z2.copy(e.w1).sub(s.g).setY(0); var d = z2.length(); s.face = z2.clone(); s.but = null; s.vBut = 0; e.at = (e.at == null ? .25 : e.at) - dt; if (Math.abs(s.erC) < .3 && e.at < 0) { SAUT.vers(s, e.w1, (s.besoins.peur > .4 ? .9 : .34) * s.k); e.at = s.besoins.peur > .4 ? .12 : .5; if (d < .5) e.w1 = null; } return false; }
  function auSec(s, dt) { if (s.mode === 'surface') return !s.bond; var e = s.et, M = s.monde; if (!e.w2) { e.w2 = cherche(s, 0, .05, 5); e.wt = 0; } if (!e.w2) return false; e.wt += dt; s.yBut = null; s.but = e.w2; s.vBut = .9; var q = V(s.p.x + Math.sin(s.cap) * .05 * s.k, 0, s.p.z + Math.cos(s.cap) * .05 * s.k); if (!mouille(M, q.x, q.z)) { SAUT.sortir(s, q); e.w2 = null; halte(s); return false; } if (e.wt > 16) e.w2 = null; return false; }
  function calmeG(s) { calme(s); s.yBut = null; }
  function puisG(o) { o = puis(o); var d = o.debut; o.debut = function (s) { s.yBut = null; d(s); }; o.fin = calmeG; return o; }
  C.grenouille = {
    /* au moindre mouvement, elle plonge et reste au fond */
    fuite: puisG({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (!enEau(s, dt)) return e.t > 12 ? 2 : 0; if (!e.b) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(0, 0, 1)); z2.copy(s.p).sub(v).setY(0).normalize(); e.b = null; for (var i = 0; i < 24 && !e.b; i++) { var a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .26, c = Math.cos(a), n = Math.sin(a), x = s.p.x + (z2.x * c + z2.z * n) * 1.1, z = s.p.z + (z2.z * c - z2.x * n) * 1.1; if (mouille(s.monde, x, z) && profond(s.monde, x, z) > .15) e.b = V(x, 0, z); } e.b = e.b || s.p.clone(); e.t2 = 0; } e.t2 += dt; s.yBut = -9; if (e.t2 < 2.6 && Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) > .06) { s.but = e.b; s.vBut = 1.35; } else { s.but = null; s.vBut = 0; } return e.t2 > 7 && s.besoins.peur < .2 ? 1 : 0; } }),
    assise: puisG({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et; if (!auSec(s, dt)) return 0; e.t += dt; coup(s, dt * .4, .5); return e.t > 16 ? 1 : 0; } }),
    /* quelques pas, puis un bond */
    bond: puisG({ debut: function (s) { s.et = { n: 0, a: .5, max: Math.round(au(s, 3, 6)), t: 0 }; }, tick: function (s, dt) { var e = s.et, M = s.monde; e.t += dt; if (e.t > 40) return 1; if (!auSec(s, dt)) return 0; e.a -= dt; if (e.a > 0) return 0; if (e.n >= e.max) return 1; if (!e.w) { for (var i = 0; i < 20; i++) { var B0 = M.berge, lo = B0 && Math.hypot(B0[0] - s.g.x, B0[1] - s.g.z) > B0[2], a = (lo ? Math.atan2(B0[0] - s.g.x, B0[1] - s.g.z) : s.cap) + au(s, -1.2, 1.2) * (1 + i * .15), d = s.fiche.saut.portee * s.k * au(s, .7, 1.1), x = s.g.x + Math.sin(a) * d, z = s.g.z + Math.cos(a) * d, y = M.hauteurSol(x, z); if (!mouille(M, x, z) && y < M.surface + .22) { e.w = V(x, y, z); break; } } if (!e.w) { e.w = cherche(s, 0, .1, .8); if (!e.w) return 1; } } s.face = e.w.clone().sub(s.g).setY(0); if (Math.abs(s.erC) < .25) { SAUT.vers(s, e.w, s.fiche.saut.portee * s.k * 1.15); e.w = null; e.n++; e.a = SAUT.portee(.3).T + .3 + au(s, .5, 1.8); } return 0; } }),
    chasse: (function () { var h = happer({ vue: .7, loin: .17, geste: 'langue', v: .8, prise: .34, portee: 1.25, bond: true }), t = h.tick; h.tick = function (s, dt) { if (s.et.ph < 3 && s.mode !== 'surface') { auSec(s, dt); return 0; } if (s.bond) return 0; return t(s, dt); }; return h; })(),
    flotte: puisG({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et; if (!enEau(s, dt)) return 0; e.t += dt; if (e.t < 1.6 && !e.b) { e.b = s.p.clone().add(V(Math.sin(s.cap) * .3, 0, Math.cos(s.cap) * .3)); if (!mouille(s.monde, e.b.x, e.b.z)) e.b = cherche(s, .10, .1, 2, s.p); } if (e.b && e.t < 2.2) { s.but = e.b; s.vBut = .6; } else { s.but = null; s.vBut = 0; } return e.t > 18 ? 1 : 0; } }),
    nage: puisG({ debut: function (s) { s.et = { t: 0, n: 0 }; }, tick: function (s, dt) { var e = s.et; if (!enEau(s, dt)) return 0; e.t += dt; if (!e.b || Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < .08 || (e.bt += dt) > 6) { e.b = cherche(s, .12, au(s, .5, .9), 2.4, (s.monde.berge && Math.hypot(s.monde.berge[0] - s.p.x, s.monde.berge[1] - s.p.z) > s.monde.berge[2] ? s.p.clone().lerp(V(s.monde.berge[0], 0, s.monde.berge[1]), .5) : s.p.clone()).add(V((s.r() - .5) * .8, 0, (s.r() - .5) * .8))); e.bt = 0; if (!e.b || ++e.n > 4) return 1; } s.but = e.b; s.vBut = 1; s.yBut = s.monde.surface - .045 - .04 * Math.sin(e.t * .7); return e.t > 26 ? 1 : 0; } }),
    /* le mâle appelle, assis au bord : une série de notes brèves, sacs vocaux gonflés, puis un silence */
    chant: puisG({ debut: function (s) { s.et = { t: 0, n: 0, a: .6 }; }, tick: function (s, dt) { var e = s.et; if (!s.clips.chant) return 2; if (!auSec(s, dt)) return 0; e.t += dt; e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n > 9) return 1; s.regardBut = null; s.jouer('chant'); e.n++; e.a = s.geste.d * .98; if (e.n === 5) e.a += 2.4; return 0; } }),
    dormir: puisG({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { if (!auSec(s, dt)) return 0; s.sommeil = true; return (s.et.t += dt) > 24 ? 1 : 0; } }),
    /* le têtard : petites courses, arrêts, il broute au fond */
    tetard: puisG({ debut: function (s) { s.et = { t: 0, a: 0 }; }, tick: function (s, dt) { var e = s.et, M = s.monde; e.t += dt; e.a -= dt; if (e.a > 0) { s.but = null; s.vBut = 0; return 0; } if (!e.b) { for (var i = 0; i < 24; i++) { var a = s.r() * 6.283, d = au(s, .08, .34), x = s.p.x + Math.sin(a) * d, z = s.p.z + Math.cos(a) * d, q = profond(M, x, z); if (q > .05 && q < .24) { e.b = V(x, 0, z); break; } } if (!e.b) e.b = cherche(s, .06, .05, 1.2, s.p) || s.p.clone(); e.bas = s.r() < .55; e.tb = 0; } s.yBut = e.bas ? -9 : null; s.but = e.b; s.vBut = s.besoins.peur > .3 ? 1.6 : .7; e.tb += dt; if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < .025 || e.tb > 4) { e.b = null; e.a = s.besoins.peur > .3 ? 0 : au(s, .6, 3); } return e.t > 40 ? 1 : 0; } })
  };
  function te(s) { return s.variante.id === 'tetard'; }
  Q.grenouille = [['tetard', te], ['fuite', function (s) { return s.besoins.peur > .45 || (s.courant === 'fuite' && s.besoins.peur > .15); }], ['chasse', function (s) { return s.courant === 'chasse' || (s.besoins.faim > .5 && !(s.repu > s.t)); }], ['chant', function (s) { return s.variante.id === 'male' && (s.courant === 'chant' || (s.besoins.curiosite > (s.nuit || s.pluie > .1 ? .4 : .75))); }], envie('bond', .7), envie('flotte', .75, 'fatigue'), ['assise', function () { return true; }]];

  Object.keys(C).forEach(function (k) { B.ajouterComportements(k, C[k], Q[k]); });

  /* sons : niveau, distance (m) où le son garde sa force, variation de hauteur */
  var G = { 'gecko-pas': [.16, .35, .18], 'gecko-leche': [.26, .3, .10], 'gecko-croque': [.34, .35, .10], 'gecko-cri': [.34, .4, .08], 'molosse-cri': [.40, 1.2, .08], 'molosse-aile': [.22, .7, .14], 'taphien-cri': [.42, 1.4, .06], 'taphien-aile': [.26, 1, .12], 'roussette-aile': [.44, 2.6, .08], 'roussette-cri': [.55, 3, .06], 'roussette-mange': [.42, 1.2, .10], 'tangue-fouille': [.42, 1.1, .12], 'tangue-souffle': [.50, 1.3, .06], 'tangue-mange': [.42, 1, .10], 'tangue-petits': [.36, 1.1, .08], sonar: [.34, 3, .02], 'rat-cri': [.50, .8, .08], 'souris-cri': [.34, .5, .08], 'chat-miaule': [.55, 2.5, .05], 'chat-feule': [.50, 1.6, .05], 'chat-ronron': [.60, .9, .03], 'chaton-cri': [.42, 1.2, .08], 'agame-course': [.34, .9, .14], 'agame-creuse': [.40, .8, .10], 'grenouille-chant': [.52, 1.6, .04], 'grenouille-plouf': [.50, 1.4, .08], 'grenouille-langue': [.30, .4, .08] }, F = {}; Object.keys(G).forEach(function (k) { F[k] = [k]; }); F['grenouille-chant'] = ['grenouille-chant-1', 'grenouille-chant-2']; F['chaton-cri'] = ['chaton-cri-1', 'chaton-cri-2']; B.ajouterSons(F, G);
  var API = { version: '1.2', especes: Object.keys(C), troncs: troncs, sol: sol, SURFACE: SURFACE, CHIRO: CHIRO, SAUT: SAUT };
  var SAVOIR = {
    sujet: 'lézards verts, chauves-souris, tangue, rat, souris, chat, agame et grenouille de La Réunion vivants', version: '1.2', date: '2026-12-23', moduleNom: 'kwelafe-fx-bestiaire-terre.js',
    resume: 'Marcher sur n\'importe quel support (tronc, branche, plafond, sol) avec des pieds qui ne glissent pas, et vivre la tête en bas : sauter et nager comme une grenouille : trois moteurs de déplacement pour KwFX_BESTIAIRE, et les façons de vivre de onze animaux de La Réunion.',
    types: [
      { id: 'surface', nom: 'Quatre pattes sur un support quelconque', regle: 'Le corps suit la peau du support ; chaque pied à l\'appui est un point fixe du support avec sa propre normale ; les pattes en diagonale se lèvent ensemble ; la colonne ondule avec le pas.' },
      { id: 'chaine', nom: 'Tronc et branches en chaînes', regle: 'Un tronc est une suite de points avec un rayon, relevée dans Blender ; pour passer du tronc à la branche, l\'animal vise le point d\'écorce qu\'ils ont en commun.' },
      { id: 'chiro', nom: 'Chauve-souris', regle: 'Elle se laisse tomber pour s\'envoler, se retourne dans le dernier tiers de l\'approche pour s\'accrocher, vole par crochets, et la tête reste presque droite dans le virage.' },
      { id: 'membrane', nom: 'Aile de peau', regle: 'Chaque point de la membrane suit les os voisins selon sa distance au bras, au flanc et au cinquième doigt ; repliée, les derniers segments se raccourcissent au lieu de se retourner.' },
      { id: 'file', nom: 'Petits en file', regle: 'La mère laisse la suite de ses positions ; chaque petit suit cette trace à sa distance, pas la mère en ligne droite.' },
      { id: 'libre', nom: 'Mains libres', regle: 'Un geste dit quelles pattes il occupe (manger dans ses mains, se laver, bondir) : elles suivent le geste, les autres restent plantées au sol.' },
      { id: 'saut', nom: 'Saut de grenouille', regle: 'Pieds fixes pendant la poussée, puis chute libre (la durée et la hauteur viennent de la portée), réception sur les mains ; au-dessus de l\'eau, la même chute finit en plongeon.' },
      { id: 'affut', nom: 'Chasse à l\'affût', regle: 'Approche ventre à terre, arrêt tapi, arrière-train qui se dandine, bond en arc ; l\'issue vient d\'un calcul à part (KwFX_ECOSYSTEME.rencontre), et la proie prise disparaît sans image de blessure.' }
    ],
    regles: [
      'Un lézard avance par à-coups : il file, s\'arrête net, regarde, repart. Une vitesse constante fait jouet.',
      'Tête en bas, « avant » pointe vers le sol : l\'orientation se donne par un quaternion (avant, dos), jamais par trois angles.',
      'Une chauve-souris de petite taille bat environ huit fois par seconde : la fréquence est calculée (Pennycuick 1996) et le dit.',
      'Le sonar est inaudible : si on le fait entendre, l\'écrire (« ralenti dix fois »).',
      'Espèce protégée ou recherchée : jamais de lieu précis, ni dans la fiche ni dans les crédits de photos.',
      'Le tangue, le rat, la souris, le chat, l\'agame et la grenouille ont été amenés par l\'homme : le dire, comme ce qu\'ils mangent, sans en faire des méchants.'
    ],
    pieges: [
      'Un but caché derrière le tronc donne une direction nulle : il faut décider de faire le tour.',
      'Deux supports qui se touchent : projeter sur le plus proche fait sauter l\'animal. On reste sur sa chaîne, et on change au passage.',
      'Un commentaire « // » au milieu d\'une longue ligne éteint tout ce qui le suit : les chauves-souris ne prenaient plus leur insecte.',
      'Une aile membraneuse dont les bouts se retournent de 180° s\'écrase au milieu : raccourcir ces os.',
      'Prendre une envergure sans la comparer à l\'avant-bras : les sources du taphien vont de 18 à 30 cm.'
    ],
    sources: ['Plan national d\'actions en faveur des geckos verts de La Réunion 2020-2029 (Nature Océan Indien, DEAL)', 'M. Barataud et S. Giosa, Identification et écologie acoustique des chiroptères de La Réunion, Le Rhinolophe 19 (2013)', 'DEAL de La Réunion, guide sur les chauves-souris ; plan de conservation de la Roussette noire (2010)', 'S. Aguillon et al., Ecology and Evolution (2023), DOI 10.1002/ece3.9814', 'DEAL de La Réunion, note sur la chasse au tangue (2026)']
  };
  B.terre = API; global.KwFX_BESTIAIRE_TERRE = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
