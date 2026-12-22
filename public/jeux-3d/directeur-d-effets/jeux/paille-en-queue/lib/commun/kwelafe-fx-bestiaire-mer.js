/*!
 * KwFX Bestiaire, en mer et dans la rivière v1.0 (22 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Sept animaux de La Réunion, à charger après kwelafe-fx-bestiaire.js : baleine à bosse et son petit, dauphin long bec, grand dauphin de
 * l'Indo-Pacifique, tortue imbriquée, cabot bouche ronde (l'alevin est le « gros bichique »), anguille marbrée, chevrette.
 * Deux façons de se déplacer s'ajoutent à celles du Bestiaire :
 *   « cetace »  : nage par la queue qui monte et descend, remontée pour souffler, plongée, sauts hors de l'eau en chute libre, vrille ;
 *   « riviere » : posé sur le fond (ventouse, pattes, ventre) ou en pleine eau ; le corps suit la pente, le cycle du pas avance avec la distance parcourue.
 * Battements de queue : calculés (nombre de Strouhal de 0,25, amplitude d'un cinquième de la longueur), pas relevés sur vidéo.
 *
 * Ce que le monde donne, en plus de B.monde() (tout est facultatif, un comportement impossible s'arrête tout seul) :
 *   M.surface, M.fond(x, z), M.vague(x, z) hauteur de la vague ; M.eclabousser(p, force) ; M.souffler(p, force, cap) ; M.sable(p)
 *   M.banc { c, prendre(p), effrayer(p) } un banc de petits poissons ; M.coraux [[x, 0, z]...]
 *   M.pentes [[[x, z]...]...] chemins de bas en haut sur la roche mouillée ; M.dalle { abri: [x, z, cap], nid: [x, y, z] } ; M.charogne { p, manger() }
 *   M.larve(x, z) ; M.pierres [[x, z]...] où brouter ; M.aval, M.amont [x, z] ; M.niveau hauteur de l'eau de la rivière
 */
(function (global) {
  'use strict';
  var B = global.KwFX_BESTIAIRE || (typeof require !== 'undefined' ? require('./kwelafe-fx-bestiaire.js') : null); if (!B || global.KwFX_BESTIAIRE_MER) return;
  var X = B.outils(), PI = Math.PI, borne = X.borne, mel = X.mel, vers = X.vers, lisse = X.lisse, angle = X.angle, posM = X.posM, rotM = X.rotM;
  function T() { return B.outils().T; }
  function V(x, y, z) { return new (T().Vector3)(x || 0, y || 0, z || 0); }
  function au(s, a, b) { return a + (b - a) * s.r(); }
  var z1, z2, z3, z4, z5, qa, qb, mm, eu; function outils() { if (z1) return; z1 = V(); z2 = V(); z3 = V(); z4 = V(); z5 = V(); qa = new (T().Quaternion)(); qb = new (T().Quaternion)(); mm = new (T().Matrix4)(); eu = new (T().Euler)(); }
  function base(d, n, q) { z4.crossVectors(n, d).normalize(); z5.crossVectors(d, z4); mm.makeBasis(z4, z5, d); return q.setFromRotationMatrix(mm); }
  function voir(s, n, p, f) { if (s.monde.surSon) s.monde.surSon(n, p || s, f == null ? 1 : f); }
  function gerbe(s, p, f) { if (s.monde.eclabousser) s.monde.eclabousser(p, f); }

  /* ============================================================ moteur « cetace » */
  var ST = .25;          // nombre de Strouhal des nageurs à queue battante (0,2 à 0,4)
  function battement(L, v) { return ST * v / (.2 * L); }
  var CETACE = {
    creer: function (s, o) {
      outils(); var f = s.fiche.cetace; s.mode = 'nage'; s.L = f.longueur * s.k * s.taille; s.quat = new (T().Quaternion)(); s.p.fromArray(o.position || [0, -6, 0]); s.but = s.p.clone().add(V(20, 0, 10)); s.vm = f.vitesse * Math.pow(s.k, .35); s.allure = s.vm; s.vBut = s.vm; s.ph = s.r(); s.lac = 0; s.air = .7 + .3 * s.r(); s.vrille = 0; s.vrilleB = 0; s.effort = 1; s.actif = true; s.posture = null; s.saute_ = null; s.dos = f.dos * s.L; CETACE.orienter(s, 1);
    },
    /* l'évent, la queue et le bout de la nageoire, dans le monde */
    point: function (s, y, h, o, x) { return (o || V()).set((x || 0) * s.L, (h || 0) * s.L, (.5 - y) * s.L).applyQuaternion(s.quat).add(s.p); },
    orienter: function (s, dt) { eu.set(-s.tangage, s.cap, -s.roulis - s.vrille, 'YXZ'); qa.setFromEuler(eu); if (dt >= 1) s.quat.copy(qa); else s.quat.copy(qa); },
    lancer: function (s, v, tours, dos) { s.mode = 'saut'; s.vol = { t: 0, w: (tours || 0) * 2 * PI, dos: dos || 0, a: 0, haut: s.p.y }; s.v.copy(v); s.posture = null; gerbe(s, CETACE.point(s, .2, 0), s.fiche.cetace.gerbe * .55); voir(s, s.fiche.cetace.sonSort || 'dauphin-sort', s, 1); },
    maj: function (s, dt) {
      var f = s.fiche.cetace, M = s.monde, w = {}, su = M.surface; s.air = borne(s.air - dt * s.accelere / f.apnee, 0, 1); s.gv = vers(s.gv || 0, s.geste ? 1 : 0, .1, dt);
      if (s.mode === 'saut') {          // hors de l'eau : plus rien ne pousse, le centre du corps suit une parabole
        var J = s.vol; J.t += dt; s.v.y -= 9.81 * dt; s.p.addScaledVector(s.v, dt); J.haut = Math.max(J.haut, s.p.y); var vt = Math.atan2(s.v.y, Math.max(.4, Math.hypot(s.v.x, s.v.z))); s.tangage = vers(s.tangage, J.dos ? Math.max(vt, -.15) : vt, J.dos ? .55 : .10, dt); s.roulis = vers(s.roulis, 0, .1, dt);
        if (J.w) { s.vrille += J.w * dt; J.a += J.w * dt; } else if (J.dos) s.vrille = vers(s.vrille, J.dos, .42, dt);
        w.saut = 1; var hs = CETACE.point(s, .12, 0, z1).y; if (s.v.y < 0 && !J.plouf && (J.dos ? s.p.y - s.dos * .6 < su : hs < su)) { J.plouf = true; gerbe(s, z2.set(z1.x, su, z1.z).lerp(z3.set(s.p.x, su, s.p.z), J.dos ? .8 : .3).clone(), f.gerbe * (J.dos ? 1.5 : .8)); voir(s, f.sonPlouf || 'dauphin-plouf', s, 1); }
        if (s.v.y < 0 && s.p.y < su - (J.dos ? .06 : .16) * s.L) { s.tours = J.a / (2 * PI); s.hautSaut = J.haut - su; s.mode = 'nage'; s.vrille = angle(s.vrille); s.vrilleB = 0; s.allure = Math.min(s.v.length(), 2.2 * s.vm) * .7; s.freinV = s.v.y - s.allure * Math.sin(s.tangage); s.vol = null; }
        CETACE.orienter(s, dt); s.melanger(w, .06, dt); s.allureV = s.v.length(); return;
      }
      var dx = s.but.x - s.p.x, dz = s.but.z - s.p.z, dh = Math.hypot(dx, dz), er = angle(Math.atan2(dx, dz) - s.cap); if (s.capFixe) er = 0; if (s.capBut != null) er = angle(s.capBut - s.cap);
      var vi = f.vire * (s.vif || 1) * Math.pow(s.k, -.6), lv = borne(er * 1.1, -vi, vi) * (s.posture && !s.libre ? .5 : 1); s.lac = vers(s.lac, lv, f.inertie, dt); s.cap = angle(s.cap + s.lac * dt);
      var tb = s.tangBut != null ? s.tangBut : borne(Math.atan2(s.but.y - s.p.y, Math.max(dh, 1.1 * s.L)), -(s.raide || f.plonge), s.raide || f.plonge); s.tangage = vers(s.tangage, tb, f.inertie * (s.tangBut != null ? .8 : 1.2) / (s.vif || 1), dt); s.roulis = vers(s.roulis, borne(Math.atan(s.allure * s.lac / 9.81) * 1.6 + s.lac * .25, -.8, .8), f.inertie, dt); s.vrille = vers(s.vrille, s.vrilleB, f.inertie * 1.1, dt);
      s.allure = vers(s.allure, s.vBut, f.inertie * 1.4, dt); z1.set(Math.sin(s.cap) * Math.cos(s.tangage), Math.sin(s.tangage), Math.cos(s.cap) * Math.cos(s.tangage)); s.v.copy(z1).multiplyScalar(s.allure); if (s.freinV) { s.v.y += s.freinV; s.freinV = vers(s.freinV, 0, .22, dt); if (Math.abs(s.freinV) < .02) s.freinV = 0; }
      if (s.yBut != null) s.v.y += borne((s.yBut - s.p.y) * 1.1, -.9 * s.vm, .9 * s.vm); s.p.addScaledVector(s.v, dt);
      var bas = M.fond(s.p.x, s.p.z) + f.ventre * s.L + Math.abs(Math.sin(s.tangage)) * (s.auFond ? .43 : .30) * s.L; if (s.p.y < bas) s.p.y = vers(s.p.y, bas, .12, dt); var ha = su - s.dos * (s.sort == null ? 1.25 : s.sort); if (s.p.y > ha && !s.perce) s.p.y = vers(s.p.y, ha, .10, dt);
      // battements de queue
      s.effort = vers(s.effort, s.posture || s.planer ? 0 : s.vBut > s.allure + .1 * s.vm ? 1 : Math.sin(s.t * f.serie + 5 * s.taille) > -.25 ? 1 : .12, .5, dt); s.freq = battement(s.L, Math.max(s.allure, .45 * s.vm)); s.ph = (s.ph + s.freq * (.35 + .65 * s.effort) * dt) % 1; var A = s.action('nage'); A.timeScale = 0; A.time = s.ph * A.getClip().duration;
      if (s.posture && s.clips[s.posture]) { var po = s.mele == null ? 1 : s.mele; w[s.posture] = po; w.nage = 1 - po; } else { w.nage = s.effort; w.plane = 1 - s.effort; }
      if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / (g.d * .12), (g.d - g.t) / (g.d * .14))); for (var n in w) w[n] *= 1 - z; w[g.n] = (w[g.n] || 0) + z; }
      CETACE.orienter(s, dt); s.melanger(w, .16, dt);
    },
    finir: function (s, dt) { var but = s.geste || s.posture || s.mode === 'saut' ? null : s.regardBut; s.tete(['thorax', 'cou', 'tete'], but, s.fiche.cetace.cou || [.35, .22], .45, dt, 0); if (s.niveau !== 'loin') { rotM(s.corps, qa); z1.set(0, 1, 0).applyQuaternion(qa); ['dos1', 'dos2', 'q1', 'q2', 'q3', 'q4'].forEach(function (o) { X.tournerMonde(s.os[o], qb.setFromAxisAngle(z1, borne(s.lac * .10, -.10, .10))); }); } }
  };

  /* ============================================================ moteur « riviere » */
  var RIVIERE = {
    creer: function (s, o) {
      outils(); var f = s.fiche.riviere, M = s.monde, d = o.position || [0, 0, 0]; s.mode = 'pose'; s.quat = new (T().Quaternion)(); s.L = f.longueur * s.k * s.taille; s.g = V(d[0], M.hauteurSol(d[0], d[2]), d[2]); s.n = V(0, 1, 0); s.cap = s.r() * 6.28; s.allure = 0; s.vBut = 0; s.but = null; s.ph = s.r(); s.lac = 0; s.q0 = null; s.leve = 0; s.actif = false; if (s.variante.opacite && s.objet) s.objet.traverse(function (m) { if (m.isMesh) [].concat(m.material).forEach(function (x) { x.transparent = true; x.opacity = s.variante.opacite; }); }); RIVIERE.plan(s, 1); s.quat.copy(s.qs); s.p.copy(s.g).addScaledVector(s.n, f.haut * s.L);
    },
    /* le corps se pose sur quatre appuis : devant, derrière, à gauche, à droite. Une longue anguille épouse ainsi la pierre au lieu de la traverser. */
    plan: function (s, dt) {
      var f = s.fiche.riviere, h = s.monde.hauteurSol, a = f.appui * s.L, b = f.large * s.L, sc = Math.sin(s.cap), cc = Math.cos(s.cap), x = s.g.x, z = s.g.z, y0 = h(x, z), ya = h(x + sc * a, z + cc * a), yb = h(x - sc * a, z - cc * a), yg = h(x + cc * b, z - sc * b), yd = h(x - cc * b, z + sc * b); z1.set(2 * sc * a, ya - yb, 2 * cc * a).normalize(); z2.set(2 * cc * b, yg - yd, -2 * sc * b).normalize(); z3.crossVectors(z1, z2).normalize(); if (z3.y < 0) z3.negate(); s.n.lerp(z3, dt >= 1 ? 1 : 1 - Math.pow(.5, dt / .07)).normalize(); s.dv = (s.dv || V()).copy(z1); s.dv.addScaledVector(s.n, -s.dv.dot(s.n)).normalize(); s.qs = s.qs || new (T().Quaternion)(); base(s.dv, s.n, s.qs); s.sy = f.pont ? Math.max(y0, (ya + yb) / 2) : y0; s.pente = Math.acos(borne(s.n.y, -1, 1)); return s.sy;
    },
    decoller: function (s) { if (s.mode === 'nage') return true; s.mode = 'nage'; s.tangage = Math.asin(borne(s.dv.y, -1, 1)); s.roulis = 0; s.nT = 0; s.allure = Math.max(s.allure, .3 * s.fiche.riviere.nage); return true; },
    /* sorti de l'eau, il lâche la roche et retombe dans le bassin */
    tomber: function (s, dt) { var M = s.monde, f = s.fiche.riviere; if (!s.chute) { s.chute = { v: V(Math.sin(s.t) * .10, .25, .62), t: 0 }; } var c = s.chute; c.t += dt; c.v.y -= 9.81 * dt; s.p.addScaledVector(c.v, dt); var so = M.hauteurSol(s.p.x, s.p.z) + f.haut * s.L * 1.2; if (s.p.y < so && so > M.niveau) { s.p.y = so; c.v.y = Math.max(0, c.v.y); c.v.z = Math.max(.5, c.v.z); } s.tangage = vers(s.tangage, borne(Math.atan2(c.v.y, .8), -.9, .5), .1, dt); s.cap = angle(s.cap + borne(angle(-s.cap), -1, 1) * 3 * dt); eu.set(-s.tangage, s.cap, 0, 'YXZ'); qa.setFromEuler(eu); s.quat.slerp(qa, 1 - Math.pow(.5, dt / .06)); s.v.copy(c.v); s.g.set(s.p.x, M.hauteurSol(s.p.x, s.p.z), s.p.z); s.dv.set(Math.sin(s.cap), 0, Math.cos(s.cap));
      if (s.p.y < M.niveau - .02 || c.t > 4) { gerbe(s, V(s.p.x, M.niveau, s.p.z), .05 + .35 * s.L); voir(s, 'riviere-plouf', s, .5 + s.L); s.chute = null; s.allure = .5 * f.nage; s.tangage = -.4; } s.melanger({ nage: 1 }, .06, dt); var A = s.action('nage'); s.ph = (s.ph + 5 * dt) % 1; A.timeScale = 0; A.time = s.ph * A.getClip().duration; },
    poser: function (s) { if (s.mode === 'pose') return true; if (s.chute || (s.monde.niveau != null && s.p.y > s.monde.niveau + .02 + s.fiche.riviere.haut * s.L)) return false; s.mode = 'pose'; s.g.set(s.p.x, 0, s.p.z); s.leve = Math.max(0, s.p.y - s.monde.hauteurSol(s.p.x, s.p.z) - s.fiche.riviere.haut * s.L); s.vBut = 0; s.but = null; s.allure *= .4; return true; },
    maj: function (s, dt) {
      var f = s.fiche.riviere, M = s.monde, w = {}, po = s.posture && s.clips[s.posture] ? s.posture : 'repos', A;
      if (s.mode === 'pose') {
        var er = 0, v = s.vBut * f.marche * s.k; if (s.but) { var dx = s.but.x - s.g.x, dz = s.but.z - s.g.z, d = Math.hypot(dx, dz); er = angle(Math.atan2(dx, dz) + (s.recule ? PI : 0) - s.cap); v = Math.min(v, d * 4 + .02 * s.L); if (d < .02 * s.L) v = 0; } else if (s.capBut != null) { er = angle(s.capBut - s.cap); if (Math.abs(er) < .05) s.capBut = null; v = 0; } else v = 0;
        s.lac = vers(s.lac, borne(er * 5, -f.vire, f.vire), .07, dt); s.cap = angle(s.cap + s.lac * dt); v *= lisse(1.4, .3, Math.abs(er)); s.allure = vers(s.allure, v, .07, dt); if (s.allure < 1e-5) s.allure = 0;
        var lo = s.grimpe && s.clips.grimpe ? 'grimpe' : f.pas, C = s.clips[lo], fo = (lo === 'grimpe' ? .075 : f.foulee) * s.L, ca = Math.max(s.allure, Math.abs(s.lac) * .16 * s.L) / fo, avance = s.allure; s.ph = (s.ph + ca * dt) % 1;
        if (lo === 'grimpe') { var u = s.ph, dv = function (x) { return lisse(0, .42, x) * (1 - lisse(.5, 1, x)); }; avance = u > .5 ? s.allure * 2 * (dv(u - .02) - dv(u + .02)) / .04 * .5 / 1 : 0; avance = Math.max(0, avance); }          // la tête part, s'accroche, puis le corps suit : l'avancée vient par à-coups
        s.g.x += s.dv.x * avance * dt * (s.recule ? -1 : 1); s.g.z += s.dv.z * avance * dt * (s.recule ? -1 : 1); RIVIERE.plan(s, dt); s.g.y = s.sy; s.leve = vers(s.leve, 0, .10, dt); s.quat.slerp(s.qs, 1 - Math.pow(.5, dt / .05)); s.p.copy(s.g).addScaledVector(s.n, f.haut * s.L).y += s.leve; s.v.copy(s.dv).multiplyScalar(s.allure);
        A = s.action(lo); A.timeScale = 0; A.time = s.ph * C.duration; var m = borne(ca / (lo === 'grimpe' ? .25 : .5), 0, 1); w[lo] = m; w[po] = (w[po] || 0) + 1 - m; s.actif = m > .1;
        s.monde.animaux.forEach(function (a) { if (a === s || a.mode !== 'pose' || !a.g || s.colle) return; z1.copy(s.g).sub(a.g).setY(0); var R = f.ecart * (s.L + a.L), D = z1.length(); if (D < R && D > 1e-5) s.g.addScaledVector(z1, (R - D) / D * Math.min(1, dt * 5)); });
      } else {
        s.nT += dt; if (s.chute || (M.niveau != null && s.p.y > M.niveau + .02 + f.haut * s.L)) { RIVIERE.tomber(s, dt); return; } var bx = s.but || s.p, ex = bx.x - s.p.x, ez = bx.z - s.p.z, e2 = angle(Math.atan2(ex, ez) + (s.recule ? PI : 0) - s.cap), dH = Math.hypot(ex, ez); s.lac = vers(s.lac, borne(e2 * 5, -f.vireN, f.vireN), .06, dt); s.cap = angle(s.cap + s.lac * dt); s.tangage = vers(s.tangage, borne(Math.atan2(bx.y - s.p.y, Math.max(dH, .4 * s.L)), -.9, .9) * (s.recule ? -.3 : 1), .08, dt); s.roulis = vers(s.roulis, s.lac * .06, .1, dt); s.allure = vers(s.allure, s.vBut * f.nage * Math.pow(s.k, .6) * lisse(2.2, .6, Math.abs(e2)), .08, dt);
        var se = s.recule ? -1 : 1; s.v.set(Math.sin(s.cap) * Math.cos(s.tangage), Math.sin(s.tangage), Math.cos(s.cap) * Math.cos(s.tangage)).multiplyScalar(s.allure * se); s.p.addScaledVector(s.v, dt); var so = M.hauteurSol(s.p.x, s.p.z) + f.haut * s.L * 1.1; if (s.p.y < so) s.p.y = vers(s.p.y, so, .04, dt); var ni = (M.niveau == null ? 1e9 : M.niveau) - f.haut * s.L * 1.6; if (s.p.y > ni && ni > so) s.p.y = vers(s.p.y, ni, .05, dt); s.g.set(s.p.x, M.hauteurSol(s.p.x, s.p.z), s.p.z);
        eu.set(-s.tangage, s.cap, -s.roulis, 'YXZ'); qa.setFromEuler(eu); s.quat.slerp(qa, 1 - Math.pow(.5, dt / .05)); s.actif = true; s.dv.set(Math.sin(s.cap), 0, Math.cos(s.cap)); s.n.set(0, 1, 0);
        A = s.action('nage'); s.ph = (s.ph + borne(s.allure / (f.onde * s.L), f.bas || .5, f.max || 14) * dt) % 1; A.timeScale = 0; A.time = s.ph * A.getClip().duration; w.nage = 1;
      }
      if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .08, (g.d - g.t) / .12)); for (var n in w) w[n] *= 1 - z; w[g.n] = (w[g.n] || 0) + z; } s.melanger(w, .06, dt);
    },
    finir: function (s, dt) { if (s.fiche.riviere.cou) s.tete(['tete'], s.geste || s.posture === 'broute' ? null : s.regardBut, s.fiche.riviere.cou, .10, dt, 0); if (s.tient && !s.tient.mangee) { posM(s.os.mandibule || s.os.pin_doigt_G || s.os.corps, s.tient.p); s.tient.p.addScaledVector(s.dv, s.fiche.riviere.bouche * s.L); } }
  };
  B.ajouterMoteur('cetace', CETACE); B.ajouterMoteur('riviere', RIVIERE);

  /* ============================================================ comportements en mer */
  var C = {}, Q = {};
  function calmeC(s) { s.posture = null; s.vBut = s.vm; s.tangBut = null; s.capBut = null; s.capFixe = false; s.vrilleB = 0; s.yBut = null; s.sort = null; s.perce = false; s.vif = 1; s.raide = null; s.planer = false; s.regardBut = null; s.libre = false; s.mele = null; s.auFond = false; if (s.mode === 'saut') return; }
  function mar(o) { var d = o.debut; o.debut = function (s) { calmeC(s); if (d) d(s); }; o.fin = calmeC; return o; }
  function large(s, a, b, r) { var M = s.monde, z = M.zone, an = s.r() * 6.283, d = z.r * Math.sqrt(s.r()) * (r || 1), x = z.c[0] + Math.sin(an) * d, y = z.c[1] + Math.cos(an) * d; return V(x, Math.max(M.surface - au(s, a, b), M.fond(x, y) + .25 * s.L), y); }
  function mere(s) { return s.monde.animaux.find(function (a) { return a !== s && a.fiche.id === s.fiche.id && a.variante.id !== 'petit' && a.variante.id !== 'jeune'; }); }
  function petitDe(s) { return s.monde.animaux.find(function (a) { return a !== s && a.fiche.id === s.fiche.id && (a.variante.id === 'petit' || a.variante.id === 'jeune'); }); }
  /* tenir sa place près d'un autre : on vise un point devant sa place, et la vitesse rattrape l'écart */
  function accompagner(s, m, x, y, z, dt) { z1.set(x, y, z).applyAxisAngle(z2.set(0, 1, 0), m.cap).add(m.p); z3.copy(m.v).setY(0); var av = z4.copy(z1).sub(s.p), long = av.x * Math.sin(s.cap) + av.z * Math.cos(s.cap); s.but.copy(z1).addScaledVector(z5.set(Math.sin(m.cap), 0, Math.cos(m.cap)), 1.6 * s.L); s.but.y = z1.y; s.vBut = borne(m.allure + .45 * long, .15 * s.vm, 3 * s.vm); s.vif = 1.6; return av.length(); }
  function finCap(s, d, y) { s.but.set(s.p.x + Math.sin(s.cap) * d, y, s.p.z + Math.cos(s.cap) * d); }
  function dansZone(s) { var z = s.monde.zone, d = Math.hypot(s.p.x - z.c[0], s.p.z - z.c[1]); if (d > z.r) { s.capBut = Math.atan2(z.c[0] - s.p.x, z.c[1] - s.p.z); } else if (d < z.r * .8) s.capBut = null; }
  function evente(s, f) { var F = s.fiche.cetace, p = CETACE.point(s, F.event, F.eventH); p.y = Math.max(p.y, s.monde.surface + .02); if (s.monde.souffler) s.monde.souffler(p, F.souffle * Math.pow(s.k, .7) * (f || 1), s.cap); voir(s, F.sonSouffle, s, .8 + .4 * (f || 1)); }
  function souffler(n0, pause) {
    return mar({ debut: function (s) { s.et = { ph: 0, n: 0, t: 0, a: 0 }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde, su = M.surface; e.t += dt; dansZone(s);
      if (e.ph === 0) { s.vBut = 1.5 * s.vm; finCap(s, 1.1 * s.L, su); s.raide = .6; s.sort = .75; if (s.p.y > su - s.dos * 2) s.yBut = su - s.dos; if (s.p.y > su - s.dos * 1.25 || e.t > 30) { e.ph = 1; e.a = .1; e.t = 0; } return 0; }
      s.vBut = .8 * s.vm; s.sort = .75; finCap(s, 3 * s.L, su - .1 * s.L); e.a -= dt;
      if (s.geste && s.geste.n === 'souffle') { var u = s.geste.t / s.geste.d; s.tangBut = u < .30 ? .16 : u < .70 ? -.10 : -.05; if (u > .20 && !e.s) { e.s = 1; evente(s, 1); } s.sort = .3; s.yBut = su - s.dos * mel(.62, 1.40, lisse(.40, .95, u)); } else { s.tangBut = null; s.yBut = su - s.dos * 1.05; if (e.a < 0) { if (e.n >= n0) { s.air = 1; return 1; } e.n++; e.s = 0; e.a = pause; s.jouer('souffle'); e.a += s.geste.d; } } return 0;
    } });
  }
  function fuiteC(prof) { return mar({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(1, 0, 0)), d = s.p.clone().sub(v).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); s.et = { t: 0 }; s.but.copy(s.p).add(d.normalize().multiplyScalar(6 * s.L)); s.but.y = Math.max(s.monde.fond(s.but.x, s.but.z) + .4 * s.L, s.monde.surface - prof); s.vif = 2; }, tick: function (s, dt) { s.et.t += dt; s.vBut = 2.4 * s.vm; return s.et.t > 6 ? 1 : 0; } }); }
  function saute(o) {
    return mar({ debut: function (s) { s.et = { ph: 0, t: 0, n: 0 }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde, su = M.surface, f = s.fiche.cetace; e.t += dt; if (s.mode === 'saut') return 0; if (e.ph === 3) return ++e.n >= (o.fois || 1) ? 1 : (e.ph = 0, e.t = 0, 0);
      if (e.ph === 0) { dansZone(s); var pr = Math.max(M.fond(s.p.x, s.p.z) + .5 * s.L, su - o.prof * s.L); finCap(s, 2.2 * s.L, pr); s.raide = .8; s.vBut = 1.7 * s.vm; s.vif = 1.7; if (s.p.y < pr + .35 * s.L || e.t > 14) { e.ph = 1; e.t = 0; } return 0; }
      s.vBut = f.saut * (o.v || 1) * (s.k < .7 ? Math.pow(s.k, .4) : 1); s.allure = vers(s.allure, s.vBut, .35, dt); s.tangBut = o.angle; s.vif = 3; s.perce = true; s.capBut = null; if (o.vrille) s.vrilleB = 0;
      if (s.p.y > su + (o.sortie == null ? -.10 : o.sortie) * s.L || e.t > 12) { e.ph = 3; if (e.t > 12) return 2; z1.set(Math.sin(s.cap) * Math.cos(s.tangage), Math.sin(s.tangage), Math.cos(s.cap) * Math.cos(s.tangage)).multiplyScalar(Math.max(s.allure, s.vBut * .85)); CETACE.lancer(s, z1.clone(), o.vrille, o.dos ? o.dos * (s.r() < .5 ? -1 : 1) : 0); } return 0;
    } });
  }
  /* frapper l'eau : la queue ou la nageoire se lève et s'abat, plusieurs fois */
  function frapper(geste, o) {
    return mar({ debut: function (s) { s.et = { ph: 0, t: 0, n: 0, a: .3 }; }, tick: function (s, dt) {
      var e = s.et, su = s.monde.surface; e.t += dt; if (e.ph === 0) { dansZone(s); finCap(s, 1.1 * s.L, su); s.raide = .6; s.vBut = 1.5 * s.vm; if (s.p.y > su - s.dos * 2 || e.t > 25) { e.ph = 1; e.t = 0; s.capBut = null; } return 0; }
      s.vBut = .22 * s.vm; s.tangBut = o.tangage; s.yBut = su + o.y * s.L; s.vrilleB = o.vrille || 0; s.sort = 0; s.perce = true; s.capFixe = true; if (e.t < 2.2) return 0; e.a -= dt;
      if (s.geste && s.geste.n === geste) { if (s.geste.t / s.geste.d > o.impact && !e.c) { e.c = 1; var p = CETACE.point(s, o.point[0], o.point[1], null, o.point[2]); p.y = su; gerbe(s, p, s.fiche.cetace.gerbe * o.force); voir(s, s.fiche.cetace.sonClaque, s, 1); } return 0; }
      if (e.a < 0) { if (e.n >= o.fois) return 1; e.n++; e.c = 0; s.jouer(geste); e.a = s.geste.d + .15; } return 0;
    } });
  }
  function dort(prof, duree) { return mar({ debut: function (s) { var b = large(s, prof[0], prof[1], .4); s.et = { t: 0, y: b.y }; }, tick: function (s, dt) { var e = s.et, m = s.variante.id === 'petit' || s.variante.id === 'jeune' ? mere(s) : null; e.t += dt; if (m) { accompagner(s, m, .42 * s.L + .05 * m.L, .10 * m.L, .02 * m.L, dt); return s.t - e.t < 0 ? 0 : e.t > duree ? 1 : 0; } dansZone(s); s.vBut = .28 * s.vm; finCap(s, 3 * s.L, e.y); if (Math.abs(s.p.y - e.y) < .3 * s.L || e.t > 12) { s.posture = 'repos'; s.yBut = e.y; s.tangBut = 0; } s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .02); return e.t > duree ? 1 : 0; } }); }
  var peur = function (x) { return ['fuite', function (s) { return s.besoins.peur > (x || .6) || (s.courant === 'fuite' && s.besoins.peur > .2); }]; }, respirer = ['souffle', function (s) { return s.air < .10 || s.courant === 'souffle'; }];
  function tour(l) { return function (s) { var x = s.prochain; if (!x || !(s.prochT > s.t)) { x = s.prochain = l[Math.floor(s.r() * l.length)]; s.prochT = s.t + 45; } return x; }; }

  C['baleine-a-bosse'] = {
    croise: mar({ debut: function (s) { s.et = { t: 0, b: large(s, 5, 9) }; }, tick: function (s, dt) { var e = s.et, m = s.variante.id === 'petit' ? mere(s) : null; e.t += dt; if (m) { accompagner(s, m, .30 * m.L * (Math.sin(s.t * .05) > 0 ? 1 : -1) * .6, .16 * m.L, .04 * m.L, dt); if (s.monde.visiteur && s.visD < 25) s.regardBut = s.monde.visiteur.p; return e.t > 40 ? 1 : 0; } if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < s.L) e.b = large(s, 5, 9); s.but.copy(e.b); s.vBut = s.vm; return e.t > 45 ? 1 : 0; } }),
    souffle: souffler(3, 2.4),
    sonde: mar({ debut: function (s) { s.et = { ph: 0, t: 0 }; }, tick: function (s, dt) {          // le dos s'arque, la queue sort et se dresse, puis tout disparaît à la verticale
      var e = s.et, su = s.monde.surface; e.t += dt; if (e.ph === 0) { finCap(s, 1.1 * s.L, su); s.raide = .6; s.vBut = 1.5 * s.vm; s.sort = .7; if (s.p.y > su - s.dos * 1.8 || e.t > 25) { e.ph = 1; e.t = 0; s.jouer('sonde'); voir(s, 'baleine-sonde', s, .7); } return 0; }
      var u = Math.min(1, e.t / 6); if (e.ph === 1) { s.vBut = 1.35 * s.vm; s.sort = .55; s.perce = true; s.tangBut = u < .12 ? .10 : mel(.10, -1.15, lisse(.10, .50, u)); s.vif = 2.2; s.yBut = su - (mel(.045, .115, lisse(.12, .50, u)) + .30 * lisse(.72, 1, u)) * s.L; if (u >= .85) { e.ph = 2; s.yBut = null; e.t = 0; } return 0; }
      s.perce = false; s.tangBut = mel(-1.0, 0, lisse(1, 5, e.t)); s.vBut = 1.2 * s.vm; return e.t > 5.5 ? 1 : 0; } }),
    saut: saute({ prof: 1.05, angle: 1.12, dos: 1.9, sortie: .09 }), frappe: frapper('frappe', { tangage: -.42, y: -.17, impact: .74, point: [.99, 0, 0], force: 1.2, fois: 3 }), frappe_pec: frapper('frappe_pec', { tangage: 0, y: -.055, vrille: 1.25, impact: .72, point: [.36, 0, .28], force: .9, fois: 3 }),
    chant: mar({ debut: function (s) { s.et = { t: 0, ph: 0 }; }, tick: function (s, dt) { var e = s.et, M = s.monde, y = Math.max(M.surface - 17, M.fond(s.p.x, s.p.z) + .62 * s.L); e.t += dt; if (e.ph === 0) { finCap(s, 2 * s.L, y); s.raide = .7; s.vBut = 1.2 * s.vm; dansZone(s); if (s.p.y < y + 1.5 || e.t > 18) { e.ph = 1; e.t = 0; } return 0; } s.posture = 'chant'; s.vBut = 0; s.capFixe = true; s.tangBut = -.85; s.yBut = y; s.chante = e.t > 2.5; return e.t > 50 ? 1 : 0; } }),
    tetee: mar({ debut: function (s) { s.et = { t: 0, ph: 0 }; }, tick: function (s, dt) {          // la mère s'arrête presque ; le petit vient sous elle, de biais, roulé sur le côté
      var e = s.et; e.t += dt; if (s.variante.id !== 'petit') { if (!petitDe(s)) return 2; s.posture = 'porte'; s.vBut = .30 * s.vm; dansZone(s); finCap(s, 3 * s.L, s.monde.surface - 9); s.regardBut = null; return e.t > 40 ? 1 : 0; }
      var m = mere(s); if (!m) return 2; var c = e.t > 12 && e.t < 31, d = accompagner(s, m, .07 * m.L, -.150 * m.L, -.235 * m.L, dt); s.et.c = c; if (e.ph === 0 && d < .45 * s.L) e.ph = 1; if (e.ph && e.t < 34) { s.vrilleB = -.75; s.capBut = m.cap - .62; s.tangBut = .30; z1.set(.075 * m.L, -.150 * m.L, -.215 * m.L).applyAxisAngle(z2.set(0, 1, 0), m.cap).add(m.p); s.p.lerp(z1, 1 - Math.pow(.5, dt / .8)); s.vBut = m.allure; s.posture = 'tetee'; } return e.t > 40 ? 1 : 0; } }),
    repos: dort([7, 9], 40), fuite: fuiteC(14)
  };
  var TB = tour(['saut', 'frappe', 'frappe_pec', 'croise']);
  Q['baleine-a-bosse'] = [peur(.65), respirer, ['sonde', function (s) { return s.courant === 'sonde' || (s.aSonder > 0 && s.variante.id !== 'petit'); }], ['tetee', function (s) { return s.variante.id === 'petit' && mere(s) && (s.courant === 'tetee' || s.besoins.faim > .7); }], ['repos', function (s) { return s.courant === 'repos' || s.besoins.fatigue > .75; }], ['chant', function (s) { return s.variante.id === 'male' && (s.courant === 'chant' || s.besoins.curiosite > .6); }]].concat(['saut', 'frappe', 'frappe_pec'].map(function (n) { return [n, function (s) { return s.courant === n || (s.besoins.curiosite > .8 && TB(s) === n); }]; }), [['croise', function () { return true; }]]);

  function dauphins(nom, o) {
    C[nom] = Object.assign({
      croise: mar({ debut: function (s) { s.et = { t: 0, b: large(s, 1.2, 4.5) }; }, tick: function (s, dt) { var e = s.et, m = s.variante.id === 'jeune' ? mere(s) : s.monde.animaux.filter(function (a) { return a.fiche.id === s.fiche.id && a.variante.id !== 'jeune'; })[0]; e.t += dt; if (s.monde.visiteur && s.visD < 9) s.regardBut = s.monde.visiteur.p; if (m && m !== s && m.mode !== 'saut') { var i = s.monde.animaux.indexOf(s), j = s.variante.id === 'jeune'; accompagner(s, m, j ? .30 * m.L : (i % 2 ? -1 : 1) * (.55 + .35 * i) * m.L, j ? .10 * m.L : .12 * Math.sin(i * 2) * m.L, (j ? .05 : -.35 * i) * m.L, dt); return e.t > 26 ? 1 : 0; } if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.5 * s.L) e.b = large(s, 1.2, 4.5); s.but.copy(e.b); return e.t > 26 ? 1 : 0; } }),
      souffle: souffler(2, .9), saut: saute({ prof: 1.8, angle: .95, v: .92 }), repos: dort(o.repos, 26), fuite: fuiteC(6),
      frotte: mar({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var a = s.monde.animaux.filter(function (x) { return x !== s && x.fiche.id === s.fiche.id; })[0], e = s.et; e.t += dt; if (!a) return 2; if (s.monde.animaux.indexOf(s) < s.monde.animaux.indexOf(a)) { dansZone(s); finCap(s, 3 * s.L, s.monde.surface - 3); s.vBut = .55 * s.vm; } else accompagner(s, a, .25 * a.L, .02 * a.L, -.02 * a.L, dt); if (e.t > 3) { s.posture = 'frotte'; s.libre = true; s.vrilleB = .35 * Math.sin(s.t * .8) * (s.monde.animaux.indexOf(s) ? -1 : 1); } return e.t > 16 ? 1 : 0; } }),
      chasse: mar({ debut: function (s) { s.et = { t: 0, n: 0 }; }, tick: function (s, dt) {          // il traverse le banc, coup de mâchoire de côté, puis revient
        var e = s.et, b = s.monde.banc; if (!b) return 2; e.t += dt; if (!e.p) { e.p = b.c.clone().add(V((s.r() - .5) * 1.2, (s.r() - .5) * .6, (s.r() - .5) * 1.2)); } var d = s.p.distanceTo(e.p); s.but.copy(e.p); s.vif = 2.6; var ec = Math.abs(angle(Math.atan2(e.p.x - s.p.x, e.p.z - s.p.z) - s.cap)); s.vBut = (d < 5 ? 2.3 : 1.6) * s.vm * (ec > .5 ? .45 : 1); e.pt = (e.pt || 0) + dt; if (e.pt > 4) { e.pt = 0; e.p = null; return 0; } s.regardBut = b.c; if (d < 1.1 * s.L && !s.geste) { s.jouer('mord'); b.effrayer(s.p); voir(s, 'dauphin-clics', s, .7); } if (d < .55 * s.L) { if (b.prendre) b.prendre(CETACE.point(s, .02, -.01)); e.n++; e.p = null; s.besoins.faim = Math.max(0, s.besoins.faim - .2); if (e.n >= 4) return 1; } return e.t > 40 ? 2 : 0; } })
    }, o.plus);
    var TD = tour(o.jeux); Q[nom] = [peur(.6), respirer].concat(o.avant || [], [['repos', function (s) { return s.courant === 'repos' || (o.jour ? !s.nuit : true) && s.besoins.fatigue > .7; }], ['chasse', function (s) { return !!s.monde.banc && (!o.jour || s.nuit) && (s.courant === 'chasse' || s.besoins.faim > .55); }]], o.jeux.filter(function (n) { return n !== 'croise'; }).map(function (n) { return [n, function (s) { return s.courant === n || (s.besoins.curiosite > .7 && TD(s) === n); }]; }), [['croise', function () { return true; }]]);
  }
  dauphins('dauphin-long-bec', { repos: [3, 5], jour: true, jeux: ['vrille', 'saut', 'frotte', 'croise'], plus: { vrille: saute({ prof: 2.0, angle: 1.18, vrille: 4.6 }) } });
  dauphins('grand-dauphin', { repos: [2, 4], jeux: ['saut', 'frotte', 'alliance', 'croise'], plus: {
    fond: mar({ debut: function (s) { s.et = { t: 0, ph: 0, b: large(s, 30, 40, .6) }; }, tick: function (s, dt) {          // tête en bas, le rostre dans le sable, il fouille
      var e = s.et, M = s.monde, y = M.fond(e.b.x, e.b.z); e.t += dt; if (e.ph === 0) { s.but.set(e.b.x, y + .75 * s.L, e.b.z); s.vBut = 1.2 * s.vm; s.raide = .9; if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < .8 * s.L || e.t > 20) { e.ph = 1; e.t = 0; } return 0; }
      s.auFond = true; s.vBut = .10 * s.vm; s.tangBut = -1.05; s.vif = 1.5; s.yBut = y + .455 * s.L; s.capFixe = false; s.capBut = s.cap + .5 * Math.sin(s.t * .9); e.a = (e.a || 1.6) - dt; if (e.a < 0) { e.a = 1.5 + s.r(); s.jouer('mord'); var q = CETACE.point(s, .0, -.02); if (M.sable) M.sable(q); voir(s, 'dauphin-clics', s, .9); } return e.t > 15 ? 1 : 0; } }),
    alliance: mar({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var l = s.monde.animaux.filter(function (a) { return a.fiche.id === s.fiche.id && a.variante.id !== 'jeune'; }), e = s.et; if (l.length < 2) return 2; e.t += dt; var su = s.monde.surface, on = Math.sin(e.t * .8); if (l[0] === s) { dansZone(s); s.vBut = 1.25 * s.vm; finCap(s, 2.4 * s.L, su - .4 * s.L - .35 * s.L * on); s.sort = .7; } else { accompagner(s, l[0], .42 * s.L, 0, -.04 * s.L, dt); s.sort = .7; s.ph = l[0].ph; } if (on > .9 && !s.geste && !(e.s > e.t)) { e.s = e.t + 4; s.jouer('souffle'); evente(s, .7); } return e.t > 22 ? 1 : 0; } })
  }, avant: [['fond', function (s) { return s.courant === 'fond' || (s.besoins.faim > .75); }]] });

  /* la tortue imbriquée : mêmes gestes que la verte, mais c'est le corail qu'elle fouille */
  var TV = X.COMPORTEMENTS['tortue-verte'], TP = X.PRIORITES['tortue-verte'];
  C['tortue-imbriquee'] = { nage: TV.nage, respire: TV.respire, repos: TV.repos, toilette: TV.toilette, fuite: TV.fuite, broute: { debut: function (s) { var h = s.monde.herbiers; s.monde.herbiers = s.monde.coraux || h; TV.broute.debut(s); s.monde.herbiers = h; }, tick: function (s, dt) { var r = TV.broute.tick(s, dt); if (s.et.ph === 1) s.regardBut = null; return r; }, fin: TV.broute.fin } };
  Q['tortue-imbriquee'] = TP.map(function (x) { return x[0] === 'broute' ? ['broute', function (s) { return s.courant === 'broute' || (s.besoins.faim > .5 && (s.monde.coraux || s.monde.herbiers).length > 0); }] : x; });

  /* ============================================================ comportements en rivière */
  function calmeR(s) { s.posture = null; s.vBut = 0; s.but = null; s.capBut = null; s.grimpe = false; s.recule = false; s.regardBut = null; s.colle = false; if (s.tient) { s.tient.mangee = true; s.tient = null; } if (s.mode === 'nage') s.aPoser = true; }
  function riv(o) { var d = o.debut; o.debut = function (s) { calmeR(s); s.aPoser = false; if (s.mode === 'pose' && s.monde.niveau != null && s.g.y > s.monde.niveau + .05) RIVIERE.decoller(s); if (d) d(s); }; o.fin = calmeR; return o; }
  function lieu(s, r, sec) { var M = s.monde, z = M.zone, i, x, y; for (i = 0; i < 12; i++) { var a = s.r() * 6.283, d = z.r * Math.sqrt(s.r()) * (r || 1); x = z.c[0] + Math.sin(a) * d; y = z.c[1] + Math.cos(a) * d; if (sec || M.niveau == null || M.hauteurSol(x, y) < M.niveau - .35 * s.fiche.riviere.libre * s.L) break; } return V(x, M.hauteurSol(x, y), y); }
  /* petit trajet : à pied si c'est tout près, sinon en nageant au ras du fond ; vrai une fois posé */
  function aller(s, p, dt, v) { if (s.chute) return false; var d = Math.hypot(p.x - s.p.x, p.z - s.p.z), f = s.fiche.riviere; if (s.mode === 'pose') { if (d < .30 * s.L || (s.posT > s.t && f.pres < 1 && d < 1.2 * s.L)) { s.but = null; s.vBut = 0; return true; } if (d > f.pres * s.L) { RIVIERE.decoller(s); return false; } s.but = (s.bt || (s.bt = V())).copy(p); s.vBut = v || 1; return false; }
    var y = s.monde.hauteurSol(p.x, p.z) + f.haut * s.L; s.but = (s.bt || (s.bt = V())).set(p.x, d > 1.2 * s.L ? Math.max(y, s.monde.hauteurSol(s.p.x, s.p.z)) + f.ras * s.L : y, p.z); s.vBut = borne(d / (1.6 * s.L), .22, 1) * (v || 1); if (d < .35 * s.L || s.nT > 14) { RIVIERE.poser(s); s.posT = s.t + 3; } return false; }
  function pause(s, dt) { if (s.mode === 'nage') { if (!RIVIERE.poser(s)) return; } s.vBut = 0; s.but = null; }
  function bonds(o) { return riv({ debut: function (s) { s.et = { n: 0, a: .2, max: Math.round(au(s, o.n[0], o.n[1])) }; }, tick: function (s, dt) { var e = s.et; if (e.b) { e.t = (e.t || 0) + dt; if (aller(s, e.b, dt, o.v) || e.t > 9) { e.b = null; e.t = 0; e.a = au(s, o.pause[0], o.pause[1]); if (++e.n > e.max) return 1; } return 0; } e.a -= dt; if (e.a < 0) e.b = o.ou ? o.ou(s) : lieu(s); return e.b || e.a >= 0 ? 0 : 2; } }); }
  function fuiteR(o) { return riv({ debut: function (s) { var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(V(.1, 0, 0)), b = null, m = -1e9; for (var i = 0; i < 9; i++) { var q = lieu(s), d = q.distanceTo(v) - .6 * q.distanceTo(s.p); if (d > m) { m = d; b = q; } } s.et = { t: 0, b: b }; if (o && o.recul) { s.jouer('fuite'); } }, tick: function (s, dt) {
    var e = s.et; e.t += dt; if (o && o.recul && e.t < 1.5) { RIVIERE.decoller(s); s.recule = true; s.but = (s.bt || (s.bt = V())).copy(e.b); s.but.y += .5 * s.L; s.vBut = s.geste ? 2.6 : 1.2; if (!s.geste) s.jouer('fuite'); return 0; } s.recule = false; if (!e.la) { e.la = aller(s, e.b, dt, 1.9); if (e.t > 8) e.la = true; } return e.la && s.besoins.peur < .25 ? 1 : 0; } }); }
  function rival(s) { return s.monde.animaux.find(function (a) { return a !== s && a.fiche.id === s.fiche.id && a.variante.id === s.variante.id; }) || s.monde.animaux.find(function (a) { return a !== s && a.fiche.id === s.fiche.id; }); }
  /* monter sur la roche mouillée : un chemin de points, du pied de la cascade jusqu'en haut, puis on se laisse glisser */
  function montee(o) {
    return riv({ debut: function (s) { var l = s.monde.pentes, i = s.monde.animaux.indexOf(s); s.et = { t: 0, i: 0, l: l && l.length ? l[(Math.max(0, i)) % l.length].map(function (q, j) { return s.k < .5 && s.L < .06 ? [mel(l[0][j][0], q[0], .22), q[1]] : q; }) : null, a: Math.max(0, i) * .5 }; }, tick: function (s, dt) {
      var e = s.et; if (!e.l) return 2; e.t += dt; if (e.t < e.a) return 0; var q = e.l[e.i], P = V(q[0], s.monde.hauteurSol(q[0], q[1]), q[1]); if (e.i === 0) { if (aller(s, P, dt)) e.i = 1; return 0; }
      if (s.mode !== 'pose') { RIVIERE.poser(s); return 0; } s.grimpe = true; s.colle = true; s.but = P; s.vBut = o.v; if (e.p > 0) { e.p -= dt; s.vBut = 0; s.but = null; } else if (s.r() < dt * .16 && s.pente > .5) e.p = au(s, .8, 2.2);          // il se repose, collé par sa ventouse
      if (Math.hypot(P.x - s.g.x, P.z - s.g.z) < .28 * s.L) { e.i++; if (e.i >= e.l.length) { s.haut_ = s.g.y; s.montees = (s.montees || 0) + 1; return 1; } } return e.t > 160 ? 2 : 0; } });
  }
  function proieR(s, o) {
    return riv({ debut: function (s) { s.et = { ph: 0, t: 0 }; }, tick: function (s, dt) {
      var e = s.et, M = s.monde; e.t += dt; if (e.t > 40) return 2; if (e.ph === 0) { e.pr = M.proies.find(function (q) { return q.larve && !q.prise && !q.mangee; }); if (!e.pr) { if (!M.larve) return 2; var L0 = lieu(s, .7); e.pr = M.larve(L0.x, L0.z); } e.ph = 1; }
      var q = e.pr; if (q.mangee && !s.tient) return e.ph > 1 ? 1 : 2; var d = Math.hypot(q.p.x - s.p.x, q.p.z - s.p.z); s.regardBut = q.p;
      if (e.ph === 1) { if (o.flaire && s.mode === 'pose') s.posture = 'flaire'; if (d > o.d * s.L && !e.ok) { z3.copy(q.p).sub(s.p).setY(0); aller(s, z3.multiplyScalar(-(o.d - .06) * s.L / Math.max(d, 1e-4)).add(q.p).clone(), dt, .7) && (e.ok = d < 1.6 * s.L); return 0; } pause(s, dt); q.fige = true; s.posture = null; s.capBut = Math.atan2(q.p.x - s.p.x, q.p.z - s.p.z); e.ph = 2; e.a = .5; return 0; }
      if (e.ph === 2) { e.a -= dt; if (e.a > 0) return 0; s.regardBut = null; s.jouer(o.geste, o.vit || 1); voir(s, o.son, s, 1); e.ph = 3; e.a = 0; return 0; } e.a += dt; if (e.a > o.prend && !s.tient) { q.prise = true; s.tient = q; } if (!s.geste || e.a > 2.6) { q.mangee = true; s.tient = null; s.besoins.faim = Math.max(0, s.besoins.faim - .4); return 1; } return 0; } });
  }

  C.bichique = {
    broute: riv({ debut: function (s) { var l = s.monde.pierres; s.et = { n: 0, t: 0, b: l && l.length ? l[Math.floor(s.r() * l.length)] : null }; if (s.et.b) s.et.b = V(s.et.b[0], 0, s.et.b[1]); }, tick: function (s, dt) { var e = s.et; if (!e.b) return 2; e.t += dt; if (!e.la) { if (aller(s, e.b, dt)) { e.la = 1; e.t = 0; } return 0; } s.posture = 'broute'; if (e.t > 2.4) { e.t = 0; e.n++; s.capBut = s.cap + (s.r() - .5) * 1.8; e.b = V(s.g.x + Math.sin(s.capBut) * .5 * s.L, 0, s.g.z + Math.cos(s.capBut) * .5 * s.L); e.la = 0; s.besoins.faim = Math.max(0, s.besoins.faim - .12); } return e.n > 5 ? 1 : 0; } }),
    grimpe: montee({ v: 1 }), banc: montee({ v: 1 }), repos: riv({ debut: function (s) { s.et = { t: 0, d: au(s, 6, 12) }; }, tick: function (s, dt) { s.et.t += dt; pause(s, dt); if (s.monde.visiteur) s.regardBut = s.monde.visiteur.p; return s.et.t > s.et.d ? 1 : 0; } }), nage: bonds({ n: [2, 4], pause: [.6, 2.4], v: 1 }),
    parade: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, a = s.monde.animaux.find(function (x) { return x !== s && x.fiche.id === 'bichique' && x.variante.id === 'femelle'; }) || rival(s); e.t += dt; if (s.variante.id !== 'male') { pause(s, dt); if (a) s.regardBut = a.p; return e.t > 12 ? 1 : 0; } if (a && e.t < 6 && !e.la) { z3.copy(s.p).sub(a.p).setY(0).normalize().multiplyScalar(.75 * (s.L + a.L)).add(a.p); e.la = aller(s, z3.clone(), dt); return 0; } if (s.mode === 'nage') { RIVIERE.poser(s); return 0; } if (a) s.capBut = Math.atan2(a.p.x - s.p.x, a.p.z - s.p.z) + .9; s.posture = 'parade'; return e.t > 14 ? 1 : 0; } }),
    territoire: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, a = rival(s); if (!a) return 2; e.t += dt; if (s.monde.animaux.indexOf(s) > s.monde.animaux.indexOf(a)) { if (e.t < 3.2) { pause(s, dt); return 0; } if (!e.b) { z3.copy(s.p).sub(a.p).setY(0).normalize().multiplyScalar(.55); e.b = V(borne(s.p.x + z3.x, s.monde.zone.c[0] - s.monde.zone.r, s.monde.zone.c[0] + s.monde.zone.r), 0, borne(s.p.z + z3.z, s.monde.zone.c[1] - s.monde.zone.r, s.monde.zone.c[1] + s.monde.zone.r)); } e.la = e.la || aller(s, e.b, dt, 1.6); return e.la ? 1 : 0; } if (e.t < 1.6) { pause(s, dt); s.regardBut = a.p; s.posture = 'parade'; return 0; } s.posture = null; if (e.t < 5) { aller(s, a.p.clone(), dt, 1.5); return 0; } pause(s, dt); return e.t > 7 ? 1 : 0; } }),
    nid: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, d = s.monde.dalle; if (!d) return 2; e.t += dt; if (!e.la) { e.la = aller(s, V(d.abri[0], 0, d.abri[1]), dt); return e.t > 25 ? 2 : 0; } if (!e.o) { e.o = 1; s.capBut = d.abri[2]; s.monde.ponte = true; } s.posture = 'parade'; if (Math.sin(e.t * .7) > .2) s.posture = null; return e.t > 40 ? 1 : 0; } }),
    fuite: fuiteR()
  };
  Q.bichique = [peur(.5), ['grimpe', function (s) { return s.variante.id === 'alevin' ? !!(s.monde.pentes && s.monde.pentes.length) && (s.courant === 'grimpe' || s.besoins.curiosite > .4) : s.courant === 'grimpe' || s.besoins.curiosite > .85; }], ['territoire', function (s) { return s.variante.id === 'male' && !!rival(s) && rival(s).variante.id === 'male' && (s.courant === 'territoire' || (rival(s).p.distanceTo(s.p) < .25 && !(s.calme > s.t) && (s.calme = s.t + 20))); }], ['broute', function (s) { return s.variante.id !== 'alevin' && (s.courant === 'broute' || s.besoins.faim > .45); }], ['nage', function (s) { return s.courant === 'nage' || s.besoins.curiosite > .5; }], ['repos', function () { return true; }]];

  C['anguille-marbree'] = {
    cache: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, d = s.monde.dalle; if (!d) return 2; e.t += dt; if (!e.la) { e.la = aller(s, V(d.abri[0], 0, d.abri[1]), dt, .6); if (e.t > 25) e.la = true; return 0; } if (!e.o) { e.o = 1; s.capBut = d.abri[2]; } if (s.mode === 'nage') RIVIERE.poser(s); s.colle = true; if (s.monde.visiteur) s.regardBut = s.monde.visiteur.p; s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .01); return 0; } }),
    nage: bonds({ n: [3, 5], pause: [.3, 1.2], v: .55 }), chasse: proieR(null, { d: .56, geste: 'mord', prend: .52, son: 'anguille-mord', flaire: true }),
    charogne: riv({ debut: function (s) { s.et = { t: 0, n: 0, a: 0 }; }, tick: function (s, dt) { var e = s.et, c = s.monde.charogne; if (!c || c.finie) return 2; e.t += dt; if (e.t > 45) return 2; var d = Math.hypot(c.p.x - s.p.x, c.p.z - s.p.z); if (!e.la) { if (d > .60 * s.L && !e.ok) { z3.copy(s.p).sub(c.p).setY(0).normalize().multiplyScalar(.55 * s.L).add(c.p); if (aller(s, z3.clone(), dt, .6)) e.ok = 1; return 0; } e.la = 1; pause(s, dt); e.a = .8; } s.capBut = Math.atan2(c.p.x - s.g.x, c.p.z - s.g.z); e.a -= dt; if (e.a > 0 || s.geste) return 0; if (e.n >= 4) return 1; e.n++; s.jouer('mord', .9); voir(s, 'anguille-mord', s, .8); e.a = s.geste.d + .7; s.besoins.faim = Math.max(0, s.besoins.faim - .2); if (c.manger) c.manger(e.n); return 0; } }),
    rampe: montee({ v: 1.4 }),
    avalaison: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, a = s.monde.aval; if (!a) return 2; e.t += dt; if (!e.la) { RIVIERE.decoller(s); s.but = (s.bt || (s.bt = V())).set(a[0], s.monde.hauteurSol(a[0], a[1]) + .22, a[1]); s.vBut = .8; e.la = Math.hypot(a[0] - s.p.x, a[1] - s.p.z) < .5 * s.L || e.t > 20; return 0; } return 1; } }),
    seule: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, a = rival(s); if (!a) return 2; e.t += dt; var i = s.monde.animaux.indexOf(s) < s.monde.animaux.indexOf(a); if (i) { if (e.t < 4) { s.regardBut = a.p; s.capBut = Math.atan2(a.p.x - s.g.x, a.p.z - s.g.z); pause(s, dt); return 0; } if (!e.m) { e.m = 1; s.jouer('mord'); voir(s, 'anguille-mord', s, .6); } return e.t > 9 ? 1 : 0; } if (e.t < 4.6) { pause(s, dt); return 0; } if (!e.b) { var m = -1; for (var k = 0; k < 9; k++) { var q = lieu(s), d = q.distanceTo(a.p); if (d > m) { m = d; e.b = q; } } } e.la = e.la || aller(s, e.b, dt, .9); return e.la || e.t > 16 ? 1 : 0; } }),
    fuite: fuiteR()
  };
  Q['anguille-marbree'] = [peur(.6), ['cache', function (s) { return !s.nuit && s.variante.id === 'adulte'; }], ['charogne', function (s) { return !!s.monde.charogne && !s.monde.charogne.finie && (s.courant === 'charogne' || s.besoins.faim > .7); }], ['chasse', function (s) { return s.courant === 'chasse' || s.besoins.faim > .4; }], ['rampe', function (s) { return s.courant === 'rampe' || (s.variante.id === 'jeune' && s.besoins.curiosite > .6); }], ['nage', function () { return true; }]];

  C.chevrette = {
    marche: bonds({ n: [2, 5], pause: [.8, 2.6], v: 1, ou: function (s) { var a = s.cap + (s.r() - .5) * 2.4, d = au(s, .8, 1.9) * s.L, x = s.g.x + Math.sin(a) * d, z = s.g.z + Math.cos(a) * d, Z = s.monde.zone; if (Math.hypot(x - Z.c[0], z - Z.c[1]) > Z.r || s.monde.hauteurSol(x, z) > s.monde.niveau - .05) return lieu(s, .5); return V(x, 0, z); } }),
    picore: riv({ debut: function (s) { s.et = { t: 0, n: 0 }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (e.b) { if (aller(s, e.b, dt, .6)) { e.b = null; e.t = 0; } return 0; } pause(s, dt); s.posture = 'picorer'; if (e.t > 3.2) { s.posture = null; e.n++; e.t = 0; var a = s.cap + (s.r() - .5) * 1.6; e.b = V(s.g.x + Math.sin(a) * .5 * s.L, 0, s.g.z + Math.cos(a) * .5 * s.L); s.besoins.faim = Math.max(0, s.besoins.faim - .12); } return e.n > 5 ? 1 : 0; } }),
    chasse: proieR(null, { d: .62, geste: 'menace', vit: 1.6, prend: .8, son: 'chevrette-pince' }),
    menace: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { var e = s.et, a = rival(s); if (!a) return 2; e.t += dt; if (!e.la) { if (s.monde.animaux.indexOf(s) < s.monde.animaux.indexOf(a) || s.p.distanceTo(a.p) < 1.5 * s.L || e.t > 9) { e.la = 1; e.t = 0; pause(s, dt); } else { z3.copy(s.p).sub(a.p).setY(0).normalize().multiplyScalar(1.35 * s.L).add(a.p); aller(s, z3.clone(), dt); } return 0; } s.capBut = Math.atan2(a.p.x - s.g.x, a.p.z - s.g.z); s.posture = Math.sin(e.t * 1.3 + (s.k > a.k ? 0 : 1.5)) > -.4 ? 'menace' : null; if (s.posture && !(e.s > e.t)) { e.s = e.t + 1.6; voir(s, 'chevrette-pince', s, .8); } if (e.t > 9 && s.monde.animaux.indexOf(s) > 0) { s.besoins.peur = 1; return 1; } return e.t > 11 ? 1 : 0; } }),
    ventile: riv({ debut: function (s) { s.et = { t: 0 }; }, tick: function (s, dt) { if (s.variante.id !== 'femelle') return 2; s.et.t += dt; pause(s, dt); s.posture = 'ventile'; return s.et.t > 14 ? 1 : 0; } }),
    nage: riv({ debut: function (s) { s.et = { t: 0, b: lieu(s) }; }, tick: function (s, dt) { var e = s.et, m = s.monde; e.t += dt; if (e.t < 5) { RIVIERE.decoller(s); s.but = (s.bt || (s.bt = V())).copy(e.b); s.but.y = Math.min((m.niveau || 1) - .06, m.hauteurSol(e.b.x, e.b.z) + .16); s.vBut = 1; if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < s.L) e.b = lieu(s); return 0; } e.la = e.la || aller(s, e.b, dt); return e.la || e.t > 14 ? 1 : 0; } }),
    monte: montee({ v: 1 }), fuite: fuiteR({ recul: true })
  };
  Q.chevrette = [peur(.5), ['ventile', function (s) { return s.variante.id === 'femelle' && (s.courant === 'ventile' || s.besoins.fatigue > .6); }], ['chasse', function (s) { return s.courant === 'chasse' || s.besoins.faim > .75; }], ['picore', function (s) { return s.courant === 'picore' || s.besoins.faim > .35; }], ['nage', function (s) { return s.courant === 'nage' || s.besoins.curiosite > .85; }], ['marche', function () { return true; }]];

  Object.keys(C).forEach(function (k) { B.ajouterComportements(k, C[k], Q[k]); });
  /* après avoir soufflé, la baleine plonge une fois sur deux */
  var _f = C['baleine-a-bosse'].souffle.fin; C['baleine-a-bosse'].souffle.fin = function (s) { _f(s); s.aSonder = s.r() < .5 ? 1 : 0; }; var _g = C['baleine-a-bosse'].sonde.fin; C['baleine-a-bosse'].sonde.fin = function (s) { _g(s); s.aSonder = 0; };
  var _h = C['baleine-a-bosse'].chant.fin; C['baleine-a-bosse'].chant.fin = function (s) { _h(s); s.chante = false; s.besoins.curiosite = .2; };

  /* sons : niveau, distance (m) où le son garde sa force, variation de hauteur */
  var G = { 'baleine-souffle': [.85, 24, .05], 'baleine-chant': [.62, 40, .02], 'baleine-plouf': [1, 34, .05], 'baleine-claque': [.95, 30, .06], 'baleine-sonde': [.55, 22, .05], 'dauphin-souffle': [.55, 6, .07], 'dauphin-sort': [.40, 7, .08], 'dauphin-plouf': [.62, 8, .08], 'dauphin-clics': [.42, 7, .05], 'dauphin-siffle': [.44, 9, .05], 'anguille-mord': [.42, 1.2, .08], 'chevrette-pince': [.30, .5, .12], 'riviere-plouf': [.5, 1.6, .12], 'imbriquee-broute': [.50, 1.8, .14] }, F = {}; Object.keys(G).forEach(function (k) { F[k] = [k]; }); F['baleine-chant'] = ['baleine-chant', 'baleine-chant-2']; F['baleine-souffle'] = ['baleine-souffle', 'baleine-souffle-2']; F['imbriquee-broute'] = ['tortue-broute']; F['dauphin-siffle'] = ['dauphin-siffle', 'dauphin-siffle-2']; B.ajouterSons(F, G);
  var API = { version: '1.0', especes: Object.keys(C), CETACE: CETACE, RIVIERE: RIVIERE, battement: battement, STROUHAL: ST };
  var SAVOIR = {
    sujet: 'baleine, dauphins, tortue imbriquée et animaux de la rivière vivants', version: '1.0', date: '2026-12-22', moduleNom: 'kwelafe-fx-bestiaire-mer.js',
    resume: 'Nager par la queue, souffler, sauter hors de l\'eau en chute libre, tourner en vrille ; et, dans la rivière, marcher, ramper ou grimper sur la roche mouillée : deux moteurs de déplacement pour KwFX_BESTIAIRE et les façons de vivre de sept animaux de La Réunion.',
    types: [
      { id: 'cetace', nom: 'Nage de cétacé', regle: 'La queue monte et descend, l\'onde grandit vers l\'arrière, la tête contrebalance. La fréquence se calcule : 0,25 fois la vitesse divisée par un cinquième de la longueur. Une baleine de 13,6 m bat une fois toutes les huit secondes, un dauphin de 2 m plus d\'une fois par seconde.' },
      { id: 'saut', nom: 'Saut hors de l\'eau', regle: 'La vitesse est prise sous l\'eau ; dès que le corps sort, plus rien ne pousse : le centre suit une parabole. La vrille du long bec commence sous l\'eau et accélère en l\'air.' },
      { id: 'souffle', nom: 'Remonter souffler', regle: 'La tête sort, l\'évent s\'ouvre, le souffle part, puis le dos roule. Le souffle se voit de loin chez la baleine, à peine chez le dauphin.' },
      { id: 'accompagner', nom: 'Tenir sa place', regle: 'Le petit vise un point devant sa place, près de sa mère, et règle sa vitesse sur l\'écart : il ne la suit pas comme une ficelle.' },
      { id: 'riviere', nom: 'Posé sur le fond', regle: 'Quatre appuis donnent la pente du corps ; le cycle du pas avance avec la distance parcourue, jamais avec le temps.' },
      { id: 'grimpe', nom: 'Monter une cascade', regle: 'La bouche s\'accroche, le corps suit, la ventouse tient : l\'avancée vient par à-coups, avec des arrêts.' }
    ],
    regles: ['Une grande bête a de grands temps : virage, roulis et battement d\'une baleine se comptent en secondes.', 'Les cétacés battent de haut en bas, les poissons de gauche à droite : ne jamais échanger les deux.', 'Quand un animal enseigne, dire ce qui est calculé et ce qui est accéléré.', 'La baleine vient mettre bas et s\'accoupler : elle ne mange pas à La Réunion, ne pas lui donner de proie.', 'Espèces protégées : le labo rappelle de garder ses distances, et ne donne pas de lieu précis.', 'Le bichique est un alevin de cabot : le dire, et montrer l\'adulte qu\'il devient.'],
    pieges: ['Une vrille ajoutée au roulis se met dans l\'axe du corps, pas dans l\'axe vertical.', 'Au bord de la surface, une limite de hauteur trop raide écrase le corps : la lever pendant le saut et la sonde.', 'Un long corps posé sur un seul point traverse les pierres.', 'Une chevrette fuit en arrière, par un coup de queue.'],
    sources: ['Plan directeur de conservation de la baleine à bosse à La Réunion 2018-2023 (Globice, Biotope, DEAL)', 'Plan directeur de conservation du grand dauphin de l\'Indo-Pacifique et du dauphin long bec à La Réunion (DEAL)', 'M. Ratsimbazafindranahaka et al., PeerJ 2022 (allaitement, Sainte-Marie, Madagascar)', 'F. Fish et al. 2006 (vrille du dauphin long bec)', 'Bilan CEDTM et HOME-RUN 2023 (tortue imbriquée)', 'DEAL de La Réunion, fiches des espèces amphihalines (Ocea Consult\' et ECO-MED, 2018)', 'N. Teichert, thèse 2012 et articles (cabots de La Réunion)']
  };
  B.mer = API; global.KwFX_BESTIAIRE_MER = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
