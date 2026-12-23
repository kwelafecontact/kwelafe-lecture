/* KwFX Basse-cour 1.2 (Kwélafé Production) : les bêtes de la kour réunionnaise, dont le mouvement est calculé, pas enregistré.
 *
 * Le pas vient de la masse et de la hauteur de hanche (lois d'échelle de Bishop et al. 2018, 21 espèces d'oiseaux qui marchent) : longueur de foulée, durée,
 * part d'appui, montée du corps. Le pied posé ne glisse jamais, la patte est repliée par le calcul (trois os), la tête reste fixe dans le monde puis avance
 * d'un coup, le bec tombe sur le grain au millimètre, le corps se penche de l'angle exact qui met le sol à portée du cou. Crête et barbillons sont de petits
 * pendules. Rien n'est tiré au sort : les choix suivent la suite du nombre d'or (« suite »), deux parties identiques donnent le même résultat.
 *
 *   KwFX_BASSE_COUR.allure({ m, h }, v)                     calcul pur, sans image (testé sous Node)
 *   await KwFX_BASSE_COUR.charger({ THREE, GLTFLoader, base }, 'coq-pei')
 *   var M = KwFX_BASSE_COUR.monde({ THREE, zone: { x: 0, z: 0, r: 4 } });
 *   var a = KwFX_BASSE_COUR.creer(modele, { monde: M, SkeletonUtils, x: 1, z: 0 }); scene.add(a.objet);
 *   M.maj(dt, camera, hauteurEcran);
 *
 * WebGLRenderer. Aucun son dans le module (il prévient par M.surBruit). Aucun moteur modifié. ?bassecour=0 coupe. */
(function (global) {
  'use strict';
  var G = 9.81, PI = Math.PI, OR = (Math.sqrt(5) - 1) / 2, T = null, FICHES = [], ANA = {};
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mel(a, b, t) { return a + (b - a) * t; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a || 1e-9), 0, 1); return t * t * (3 - 2 * t); }
  function vers(v, but, demi, dt) { return but + (v - but) * Math.pow(.5, dt / Math.max(demi, 1e-4)); }
  function ang(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  /* Suite du nombre d'or : régulière, jamais deux fois pareille, et toujours la même d'une partie à l'autre. */
  function suite(g) { var x = (g * OR * OR + .5) % 1; return function () { x = (x + OR) % 1; return x; }; }
  /* i-ème place dans un disque, rangée par l'angle d'or (graines du tournesol). */
  function place(i, n, r) { var a = i * 2 * PI * (1 - OR), d = r * Math.sqrt((i + .5) / n); return [Math.cos(a) * d, Math.sin(a) * d]; }

  /* ================================================================ calcul pur */
  /* Hauteur de hanche (m) et longueur de patte (m) d'un oiseau marcheur de masse m (kg). Bishop et al. 2018. */
  function hanche(m) { return .2168 * Math.pow(m, .3883); }
  function patte(m) { return .2657 * Math.pow(m, .357); }
  /* Le pas d'un oiseau de masse m et de hanche h à la vitesse v. */
  function allure(a, v) {
    var h = a.h || hanche(a.m), vn = Math.max(v, 1e-4) / Math.sqrt(G * h), lm = Math.log(a.m) / Math.LN10, S = h * ((-.2226 * lm + 1.4957) * vn + (-.1058 * lm + 1.2004)), D = S / Math.max(v, 1e-4), b = borne(.5278 * Math.pow(vn, -.3651), .42, .74), Tp = D / 2, w = Math.sqrt(G / h), e = a.ecart || .16 * h;
    return { vitesse: v, relative: vn, foulee: S, duree: D, pasParSeconde: 2 / D, appui: b, montee: .056 * h * Math.pow(vn, .4764), force: .853 * vn + .8848,
      /* Balancement de côté : pendule inversé qui passe d'un pied à l'autre, sans aucun réglage. */
      balancier: e * (1 - 1 / Math.cosh(w * Math.min(Tp, 1.2) / 2)), marche: vn < .72 };
  }
  /* Vitesse (m/s) pour une vitesse relative donnée : c'est elle qui se compare d'une bête à l'autre. */
  function vitesse(a, vn) { return vn * Math.sqrt(G * (a.h || hanche(a.m))); }
  /* Part du pas où la tête reste immobile : elle baisse quand l'oiseau presse le pas. */
  function tenue(vn) { return borne(.62 - .62 * vn, .12, .62); }
  /* Cadence des ailes en vol (battements par seconde), Pennycuick 1996. */
  function battement(a) { var S = a.env * a.corde * 1.55; return Math.pow(a.m, 3 / 8) * Math.sqrt(G) * Math.pow(a.env, -23 / 24) * Math.pow(S, -1 / 3) * Math.pow(1.2, -3 / 8); }
  /* Temps d'un pendule simple de longueur L : barbillon, crête, morillon. */
  function pendule(L) { return 2 * PI * Math.sqrt(L / G); }
  /* Cou : FABRIK. pts : [[x,y,z]...], la base ne bouge pas, le dernier point va sur « but ». Rend l'écart restant. */
  function plier(pts, L, but, n) {
    var i, k, m = pts.length - 1, b = pts[0].slice(), tot = 0; for (i = 0; i < m; i++) tot += L[i];
    function va(a, c, l) { var x = a[0] - c[0], y = a[1] - c[1], z = a[2] - c[2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9; return [c[0] + x / d * l, c[1] + y / d * l, c[2] + z / d * l]; }
    function ec(a, c) { return Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); }
    if (ec(b, but) > tot * .999) { for (i = 1; i <= m; i++) pts[i] = va(but, pts[i - 1], L[i - 1]); return ec(pts[m], but); }
    for (k = 0; k < (n || 10); k++) { pts[m] = but.slice(); for (i = m - 1; i >= 0; i--) pts[i] = va(pts[i], pts[i + 1], L[i]); pts[0] = b; for (i = 1; i <= m; i++) pts[i] = va(pts[i], pts[i - 1], L[i - 1]); if (ec(pts[m], but) < 2e-4) break; }
    return ec(pts[m], but);
  }
  /* De combien pencher le corps (radians) autour de la hanche pour que la tête atteigne un point du plan de l'oiseau : (y, z) dans son repère, sol à y = 0. */
  function pencher(a, y, z, baisse) {
    var H = a.hanche, C = a.cou, L = 0, i, t, d; for (i = 0; i < 4; i++) L += Math.hypot(C[i + 1][1] - C[i][1], C[i + 1][2] - C[i][2]); var dy = C[0][1] - H[1], dz = C[0][2] - H[2], hy = H[1] - (baisse || 0);
    for (t = 0; t <= 1.25; t += .01) { d = Math.hypot(y - (hy + dy * Math.cos(t) - dz * Math.sin(t)), z - (H[2] + dz * Math.cos(t) + dy * Math.sin(t))); if (d <= L * .965) return t; } return 1.25;
  }

  /* Où poser le grain pour que l'oiseau se penche le moins : distance devant lui (m, dans son repère) et angle du corps, bec incliné de « tilt ». */
  function visee(a, y, tilt, baisse) {
    var by = a.bec[1] - a.cou[4][1], bz = a.bec[2] - a.cou[4][2], L = Math.hypot(by, bz), n = tilt - Math.atan2(by, bz), m = null, z, t, c; for (z = a.cou[0][2] * .6; z < a.cou[0][2] + 1.1 * a.h + .05; z += a.h * .02) { t = pencher(a, y + Math.sin(n) * L, z - Math.cos(n) * L, baisse); c = t + .25 * Math.abs(z - a.long[0]) / a.h; if (t < 1.25 && (!m || c < m.c)) m = { z: z, t: t, c: c }; } return m || { z: a.long[0], t: 1.2 };
  }

  /* ================================================================ fiches */
  function inscrire(l) { [].concat(l || []).forEach(function (f) { var i = FICHES.findIndex(function (x) { return x.id === f.id; }); if (i >= 0) FICHES[i] = f; else FICHES.push(f); }); return FICHES.length; }
  function fiche(id) { return FICHES.find(function (f) { return f.id === id || f.variantes.some(function (v) { return v.fichier === id; }); }) || null; }
  function valider(f) {
    var m = []; ['id', 'nom', 'sci', 'famille', 'intro'].forEach(function (k) { if (!f[k]) m.push(k + ' manque'); }); if (!(f.variantes || []).length) m.push('aucune variante');
    (f.mesures || []).forEach(function (x) { if (['source', 'repere', 'calcul'].indexOf(x.p) < 0) m.push('niveau de preuve : ' + x.nom); if (x.p === 'source' && !x.src) m.push('source manquante : ' + x.nom); }); if ((f.mesures || []).length < 4) m.push('quatre mesures au moins');
    (f.comportements || []).forEach(function (x) { if (!COMP[x.id] && !SAB[x.id]) m.push('comportement inconnu : ' + x.id); if (['source', 'repere', 'calcul'].indexOf(x.p) < 0) m.push('niveau de preuve : ' + x.nom); if (x.p === 'source' && !x.src) m.push('source manquante : ' + x.nom); }); if ((f.comportements || []).length < 4) m.push('quatre comportements au moins');
    return { ok: !m.length, manque: m };
  }
  function charger(o, id) {
    T = T || o.THREE; var f = fiche(id), v = f && (f.variantes.find(function (x) { return x.fichier === id; }) || f.variantes[0]); if (!f) return Promise.reject(new Error('animal inconnu : ' + id));
    return new Promise(function (ok, ko) { new o.GLTFLoader().load((o.base || 'modeles/') + v.fichier + '.glb', function (g) { ok({ gltf: g, fiche: f, variante: v, id: v.fichier, ana: ANA[v.fichier] }); }, undefined, function (e) { ko(new Error('chargement impossible : ' + v.fichier + ' (' + (e && e.message || e) + ')')); }); });
  }

  /* ================================================================ outils three.js */
  var q1, q2, q3, q4c, v1, v2, v3, v4, v5, m1, HAUT, UX, UZ;
  function outils() { if (q1) return; q1 = new T.Quaternion(); q2 = new T.Quaternion(); q3 = new T.Quaternion(); q4c = new T.Quaternion(); v1 = new T.Vector3(); v2 = new T.Vector3(); v3 = new T.Vector3(); v4 = new T.Vector3(); v5 = new T.Vector3(); m1 = new T.Matrix4(); HAUT = new T.Vector3(0, 1, 0); UX = new T.Vector3(1, 0, 0); UZ = new T.Vector3(0, 0, 1); }
  function pos(o, v) { return v.setFromMatrixPosition(o.matrixWorld); }
  function rot(o, q) { m1.extractRotation(o.matrixWorld); return q.setFromRotationMatrix(m1); }
  function tourner(b, q) { rot(b.parent, q3); b.quaternion.premultiply(q3).premultiply(q).premultiply(q3.invert()); b.updateWorldMatrix(false, true); }
  function orienter(b, q) { rot(b.parent, q3).invert(); b.quaternion.copy(q3).multiply(q); b.updateWorldMatrix(false, true); }
  /* Tourne l'os b pour que son enfant c pointe vers p (monde). */
  function viser(b, c, p) { pos(b, v4); pos(c, v5).sub(v4).normalize(); v4.subVectors(p, v4).normalize(); tourner(b, q2.setFromUnitVectors(v5, v4)); }
  /* Lumière qui traverse la chair fine (crête, barbillons, oreille) et reflet changeant des plumes sombres : couleur d'interférence selon l'angle de vue. */
  function vivifier(m, s) {
    var tr = m.userData.translucide || (m.name === 'chair' ? .55 : 0), ir = (m.name === 'plumes' || m.name === 'corps') ? (s.fiche.irise || 0) : 0; if (!tr && !ir) return;
    m.onBeforeCompile = function (h) {
      h.uniforms.uRouge = s.u.rouge; if (ir) h.uniforms.uIr = { value: ir };
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + (tr ? 'uniform float uRouge;\n' : '') + (ir ? 'uniform float uIr;\n' : ''));
      if (tr) h.fragmentShader = h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, .62, .62), uRouge);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n #if NUM_DIR_LIGHTS > 0\n { float kd = max(0., dot(-normal, directionalLights[0].direction)); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1., .42, .34) * kd * ' + (tr * .3183).toFixed(4) + '; }\n #endif');
      if (ir) h.fragmentShader = h.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n { vec3 cD = diffuseColor.rgb; float lu = max(cD.r, max(cD.g, cD.b)), so = 1. - min(cD.r, min(cD.g, cD.b)) / max(lu, 1e-3); float kS = ' + (s.fiche.iriseClair ? 'smoothstep(.06, .30, so) * step(cD.r, max(cD.g, cD.b) * 1.05) * smoothstep(.75, .3, lu)' : 'smoothstep(.10, .02, lu)') + '; ' + (m.name === 'plumes' ? 'kS *= mix(.10, 1., step(20. / 32., vMapUv.x));' : '') + ' float cv = clamp(dot(normal, geometryViewDir), 0., 1.); float ph = 6.2832 * (1.55 * sqrt(1. - (1. - cv * cv) / 2.4)); vec3 ci = .5 + .5 * cos(vec3(ph + .3, ph + 2.2, ph + 4.3)); ci = mix(ci, vec3(.10, .75, .55), .45); reflectedLight.indirectSpecular += ci * uIr * kS * (.25 + .75 * pow(1. - cv, 2.)) * .022; \n #if NUM_DIR_LIGHTS > 0\n vec3 hv = normalize(directionalLights[0].direction + geometryViewDir); reflectedLight.directSpecular += directionalLights[0].color * ci * uIr * kS * pow(max(0., dot(normal, hv)), 18.) * .08;\n #endif\n }');
    }; m.customProgramCacheKey = function () { return 'kwbc' + tr + '-' + ir + (s.fiche.iriseClair ? 'c' : '') + m.name; };
  }

  /* ================================================================ l'animal */
  function Animal(mod, o) {
    outils(); var s = this, a = mod.ana; s.modele = mod; s.fiche = mod.fiche; s.ana = a; s.id = mod.id; s.nom = o.nom || mod.variante.nom; s.monde = o.monde; s.n = o.numero || 1; s.r = suite(s.n * 7 + mod.id.length); s.lapin = a.type === 'lapin'; s.sabot = a.type === 'sabot';
    s.taille = o.taille || 1 + (s.r() - .5) * .05; s.h = (a.h || a.haut * .6) * s.taille; s.u = { rouge: { value: 0 } };
    s.objet = new T.Group(); s.objet.name = mod.id; s.tronc = new T.Group(); s.objet.add(s.tronc); var sc = o.SkeletonUtils ? o.SkeletonUtils.clone(mod.gltf.scene) : mod.gltf.scene; s.scene = sc; s.tronc.add(sc); s.objet.scale.setScalar(s.taille); if (s.lapin) sc.position.y = -a.sol;
    s.os = {}; s.niveaux = {}; s.mats = []; var vus = {};
    sc.traverse(function (x) {
      if (x.isBone) s.os[x.name] = x;
      if (x.isMesh) {
        x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; var n = x; while (n && !/^(haut|moyen|loin)/.test(n.name)) n = n.parent; n = n ? /^(haut|moyen|loin)/.exec(n.name)[1] : 'haut'; (s.niveaux[n] = s.niveaux[n] || []).push(x);
        x.material = [].concat(x.material).map(function (m) { if (!vus[m.name]) { var c = m.clone(); c.name = m.name; if (c.map) c.map.anisotropy = 8; if (c.name === 'plumes') { c.alphaToCoverage = true; c.alphaTest = .42; c.transparent = false; c.depthWrite = true; c.side = T.DoubleSide; } vivifier(c, s); vus[m.name] = c; s.mats.push(c); } return vus[m.name]; }); if (x.material.length === 1) x.material = x.material[0];
      }
    });
    s.objet.updateMatrixWorld(true); s.rep = {}; Object.keys(s.os).forEach(function (n) { var b = s.os[n]; s.rep[n] = { q: b.quaternion.clone(), p: b.position.clone(), e: b.scale.clone(), w: rot(b, new T.Quaternion()), pw: rot(b.parent, new T.Quaternion()) }; });
    s.mixer = new T.AnimationMixer(sc); s.clips = {}; mod.gltf.animations.forEach(function (c) { s.clips[c.name] = c; }); s.actions = {}; s.poids = {};
    s.p = new T.Vector3(o.x || 0, 0, o.z || 0); s.cap = o.cap || 0; s.v = 0; s.vBut = 0; s.capBut = s.cap; s.t = s.r() * 20; s.ph = s.r(); s.acc = 0; s.accBut = 0; s.tang = 0; s.tangBut = 0; s.roul = 0; s.lac = 0; s.vol = null; s.etage = null;
    s.regL = 0; s.regT = 0; s.regLb = 0; s.regTb = 0; s.regR = 0; s.regRb = 0; s.saccade = .4; s.ferme = 0; s.fermeBut = 0; s.cligne = 0; s.cligneT = 1 + 3 * s.r(); s.bec = 0; s.becBut = 0; s.queueL = 0; s.queueT = 0; s.port = { y: 0, z: 0 }; s.portBut = { y: 0, z: 0 }; s.trainA = 0;
    s.besoins = { faim: .35 + .4 * s.r(), soif: .2 + .4 * s.r(), toilette: .2 + .4 * s.r(), sommeil: .1 + .2 * s.r(), peur: 0 }; s.ailes = { but: 0, w: 0, f: 0 }; s.roue = 0; s.roueBut = 0; s.mes = { glisse: 0, tete: 0, bec: null, patte: 0 }; s.trace = { cote: 0, montee: 0 };
    if (s.sabot) preparerSabot(s); else if (!s.lapin) preparer(s); else s.cycle = 0; s.comp = null; s.et = {}; s.impose = null; s.niveau = null; s.choisirNiveau('haut'); s.leader = o.leader || null; s.rang = o.rang || 0; s.nouvelle('repos');
  }
  function preparer(s) {
    var a = s.ana, k = s.taille, i; s.L = []; for (i = 0; i < 4; i++) s.L.push(Math.hypot(a.cou[i + 1][0] - a.cou[i][0], a.cou[i + 1][1] - a.cou[i][1], a.cou[i + 1][2] - a.cou[i][2]) * k); s.Lcou = s.L.reduce(function (x, y) { return x + y; }, 0);
    s.b0 = new T.Vector3().fromArray(a.bec).sub(v1.fromArray(a.cou[4])).multiplyScalar(k); s.pied = v1.fromArray(a.pied).clone().multiplyScalar(k); s.l1 = a.os[0] * k; s.l2 = a.os[1] * k; s.l3 = a.os[2] * k; s.orteil = a.doigts[2][1] * .5 * k; s.piv = new T.Vector3().fromArray(a.hanche); s.piv.x = 0; s.femur = Math.atan2(a.hanche[1] - a.genou[1], a.genou[2] - a.hanche[2]); s.evase = (a.genou[0] - a.hanche[0]) / Math.max(.01, a.genou[2] - a.hanche[2]);
    s.pas = ['G', 'D'].map(function (c, i) { var p = { c: c, sg: i ? -1 : 1, F: new T.Vector3(), a: new T.Vector3(), yaw: s.cap, yaw0: s.cap, vol: false, q: 0, dur: .3, al: a.tarse_inc * PI / 180, haut: 0 }; neutre(s, p, p.F); return p; });
    s.tete = new T.Vector3(); s.teteA = new T.Vector3(); s.teteQ = 1; s.hq = new T.Quaternion(); s.pts = a.cou.map(function () { return [0, 0, 0]; }); s.pend = [];
    [['crete', .92, 14], ['barbillon_G', .06, 3.2], ['barbillon_D', .06, 3.2], ['trompe', .30, 6], ['trompe2', .05, 3]].forEach(function (d) { var b = s.os[d[0]], L = a.chair[d[0]] || a.chair[d[0].replace('_D', '_G')]; if (!b || !L) return; s.pend.push({ b: b, n: d[0], raide: d[1], am: d[2], L: L * k, dir: null, p: new T.Vector3(), pp: null }); });
  }
  /* Avance du pied sur la hanche : à l'arrêt le pied est sous le centre de masse ; en marche, la patte tendue doit couvrir tout l'appui, devant comme derrière. */
  function recul_(s) { var c0 = s.pied.z - s.piv.z * s.taille, k = s.mk || 0; if (k < .01 || !s.al) return c0; var L = (s.l2 + s.l3) * .97, H = s.h * .955 - s.pied.y - s.l1 * .81, ar = Math.sqrt(Math.max(0, L * L - H * H)) - s.l1 * .58 + s.orteil * .5, r = s.al.appui * s.al.foulee / 2 - ar; return mel(c0, borne(r, -.05 * s.h, c0 + .08 * s.h), k); }
  /* Place neutre d'un pied sous la hanche, l'écart entre les pieds se resserre quand l'oiseau avance. */
  function neutre(s, p, o) { var vn = s.v / Math.sqrt(G * s.h), e = p.sg * s.pied.x * (1 - .52 * lisse(.03, .35, vn)), z = s.piv.z * s.taille + recul_(s), c = Math.cos(s.cap), n = Math.sin(s.cap); o.set(s.p.x + c * e + n * z, 0, s.p.z - n * e + c * z); o.y = s.etage != null ? s.etage : s.monde.sol(o.x, o.z); return o; }

  Animal.prototype = {
    choisirNiveau: function (n) { var s = this; if (s.niveau === n) return; s.niveau = n; for (var k in s.niveaux) s.niveaux[k].forEach(function (m) { m.visible = k === n; }); },
    detail: function (cam, h) { var s = this, d = Math.max(.05, cam.position.distanceTo(s.p)), px = s.h * 1.9 * h / (2 * d * Math.tan(cam.fov * PI / 360)), n = s.niveau, a = n === 'haut' ? .82 : 1.12, b = n === 'loin' ? 1.12 : .82; s.px = px; s.choisirNiveau(px > 210 * a ? 'haut' : px > 60 * b ? 'moyen' : 'loin'); },
    action: function (n) { var s = this; if (!s.actions[n]) { if (!s.clips[n]) return null; var a = s.mixer.clipAction(s.clips[n]); a.play(); a.setEffectiveWeight(0); s.actions[n] = a; } return s.actions[n]; },
    melanger: function (w) { var s = this, k, t = 0; for (k in w) { s.action(k); s.poids[k] = w[k]; } for (k in s.poids) { if (w[k] == null) s.poids[k] = 0; t += s.poids[k]; } for (k in s.actions) s.actions[k].setEffectiveWeight(t ? (s.poids[k] || 0) / t : 0); },
    demander: function (n) { this.impose = n; if (n) this.nouvelle(n); return this; },
    nouvelle: function (n) { var s = this; if (s.comp && regle(s, s.comp).fin) regle(s, s.comp).fin(s); s.vBut = 0; s.accBut = 0; s.tangBut = 0; s.portBut.y = 0; s.portBut.z = 0; s.becBut = 0; s.fermeBut = 0; s.cible = null; s.roueBut = 0; s.ailes.but = 0; s.regRb = 0; s.trainB = 0; s.queueB = 0; s.vite = 0; s.comp = regle(s, n) ? n : 'repos'; s.et = { t: 0, n: 0 }; n = regle(s, s.comp); if (n.debut) n.debut(s); },
    etat: function () { var s = this; return { id: s.id, comportement: s.comp, impose: s.impose, vitesse: s.v, besoins: Object.assign({}, s.besoins), niveau: s.niveau, mesures: Object.assign({}, s.mes) }; },
    sait: function (n) { return s_sait(this, n); },
    /* Va vers un point ; rend vrai quand il y est (à d mètres). */
    aller: function (x, z, vn, d) {
      var s = this, dx = x - s.p.x, dz = z - s.p.z, D = Math.hypot(dx, dz); if (D < (d || .05)) { s.vBut = 0; return true; } var f = eviter(s, dx / D, dz / D, D); s.capBut = Math.atan2(f[0], f[1]); if (s.sabot && D < .5 * s.h) s.capBut = Math.atan2(dx, dz); var t = Math.abs(ang(s.capBut - s.cap)), vm = vitesse({ h: s.h, m: s.ana.m }, vn); s.vBut = vm * lisse(1.5, .35, t) * lisse(-.02, .8 * vm * .5, D - (d || .05) + .03); if (s.vBut < .03 * vm) s.vBut = .12 * vm; return false; },
    /* Où est le bec (monde). */
    boutBec: function (o) { return o.copy(this.b0).applyQuaternion(this.hq).add(this.tete); },
    maj: function (dt) {
      var s = this, M = s.monde; if (dt <= 0) return; dt = Math.min(dt, .05); s.t += dt; var b = s.besoins; b.faim = borne(b.faim + dt * .010, 0, 1); b.soif = borne(b.soif + dt * .006, 0, 1); b.toilette = borne(b.toilette + dt * .007, 0, 1); b.sommeil = borne(b.sommeil + dt * (M.nuit > .5 ? .05 : -.02), 0, 1); b.peur = borne(b.peur - dt * .22, 0, 1);
      penser(s, dt); s.et.t += dt; var c = regle(s, s.comp), fini = c.tick(s, dt); if (fini) { if (s.impose === s.comp) { s.et = { t: 0, n: 0 }; if (c.debut) c.debut(s); } else choisir(s); }
      if (s.sabot) majSabot(s, dt); else if (s.lapin) majLapin(s, dt); else { marcher(s, dt); s.pose(dt); }
    }
  };
  function s_sait(s, n) { return s.fiche.comportements.some(function (c) { return c.id === n && (!c.pour || c.pour.indexOf(s.id) >= 0); }); }

  /* Contourner les obstacles et les voisins : la direction voulue est repoussée par chacun, selon la distance. */
  function eviter(s, x, z, D) {
    var M = s.monde, i, o, dx, dz, d, r, c; M.obstacles.forEach(function (o) { if (o.bas && s.sabot) return; dx = s.p.x - o.x; dz = s.p.z - o.z; d = Math.hypot(dx, dz); r = o.r + s.ana.rayon * s.taille + .10; if (d < r + .35 && s.cibleObs !== o) { var k = 1.6 * lisse(r + .35, r - .05, d), t = (dx * z - dz * x) > 0 ? 1 : -1; x += dx / d * k + (dz / d) * k * .9 * -t * -1; z += dz / d * k - (dx / d) * k * .9 * -t * -1; } });
    for (i = 0; i < M.animaux.length; i++) { o = M.animaux[i]; if (o === s || o.vol || (o.etage != null) !== (s.etage != null)) continue; dx = s.p.x - o.p.x; dz = s.p.z - o.p.z; d = Math.hypot(dx, dz) || 1e-3; r = place_(s) + place_(o); if (o === s.leader) r *= .8; if (d < r * 1.7) { c = 1.3 * lisse(r * 1.7, r * .8, d); x += dx / d * c; z += dz / d * c; } }
    var n = Math.hypot(x, z) || 1; return [x / n, z / n];
  }
  function place_(s) { return (s.ana.long[0] - s.ana.long[1]) * .36 * s.taille; }

  /* ================================================================ la marche */
  function marcher(s, dt) {
    var a = s.ana, M = s.monde, f, x, z, sol; if (s.vol) { voler(s, dt); return; }
    var am = 1.1 * Math.sqrt(G * s.h) * (s.vite ? 3 : 1.2), dv = borne(s.vBut - s.v, -am * dt * 1.6, am * dt); s.v = Math.max(0, s.v + dv); s.elan = vers(s.elan || 0, dv / dt / G, .12, dt); var wm = (s.vite ? 6 : 2.6) * Math.sqrt(.257 / s.h), e = ang(s.capBut - s.cap); s.cap = ang(s.cap + borne(e, -wm * dt, wm * dt) * lisse(0, .12, Math.abs(e)));
    if (s.recule) { s.p.x -= Math.sin(s.cap) * s.recule * dt; s.p.z -= Math.cos(s.cap) * s.recule * dt; } s.p.x += Math.sin(s.cap) * s.v * dt; s.p.z += Math.cos(s.cap) * s.v * dt;
    if (s.etage == null) { var Z = (s.comp === 'percher' || s.comp === 'couver') ? { x: 0, z: 0, r: 9 } : M.zone; x = s.p.x - Z.x; z = s.p.z - Z.z; f = Math.hypot(x, z); if (f > Z.r) { s.p.x = Z.x + x / f * Z.r; s.p.z = Z.z + z / f * Z.r; } M.obstacles.forEach(function (o) { if (s.cibleObs === o) return; x = s.p.x - o.x; z = s.p.z - o.z; f = Math.hypot(x, z); var r = o.r + a.rayon * s.taille; if (f < r) { s.p.x = o.x + x / f * r; s.p.z = o.z + z / f * r; } }); }
    sol = s.etage != null ? s.etage : M.sol(s.p.x, s.p.z); s.p.y = vers(s.p.y, sol, .06, dt);
    var g = allure({ m: a.m, h: s.h, ecart: s.pied.x * .7 }, Math.max(s.v, .02)), en = s.v > .045 * Math.sqrt(G * s.h), dx = Math.sin(s.cap), dz = Math.cos(s.cap); s.al = g; s.enMarche = en;
    if (en) { if (!s.avant) { var A = s.pas[0], B = s.pas[1], pa = A.F.x * dx + A.F.z * dz, pb = B.F.x * dx + B.F.z * dz; s.ph = pa < pb ? g.appui - .02 : g.appui + .48; } s.ph = (s.ph + dt / g.duree) % 1; } s.avant = en;
    s.pas.forEach(function (p, i) {
      var u = (s.ph + i * .5) % 1, N = neutre(s, p, v1), o = s.pas[1 - i]; if (p.tenu) { p.vol = false; return; }
      if (!p.vol) {
        var lo = Math.hypot(p.F.x - N.x, p.F.z - N.z), tord = Math.abs(ang(p.yaw - s.cap)), leve = en ? (u >= g.appui && u < g.appui + .30 && !(o.vol && g.marche)) || (!o.vol && (p.tendu > .012 * s.h || -((p.F.x - N.x) * dx + (p.F.z - N.z) * dz) > g.appui * g.foulee * .5 * 1.45 + .06 * s.h || Math.abs((p.F.x - N.x) * dz - (p.F.z - N.z) * dx) > .55 * s.h)) : !o.vol && (lo > s.h * .16 || tord > .42 || p.tendu > .03 * s.h);
        if (leve) { p.vol = true; p.q = 0; p.a.copy(p.F); p.yaw0 = p.yaw; p.dur = en ? Math.max(.08, (1 - g.appui) * g.duree) : .30 * Math.sqrt(s.h / .257); p.pas = en; }
      }
      if (p.vol) {
        p.q = p.pas && en ? (u >= g.appui ? Math.max(p.q, (u - g.appui) / (1 - g.appui)) : p.q < .35 ? p.q + dt / p.dur : 1) : p.q + dt / p.dur; var q = Math.min(1, p.q), k = q * q * (3 - 2 * q), vp = s.vBut < s.v ? mel(s.vBut, s.v, .35) : s.v, av = en ? vp * ((1 - q) * p.dur + g.appui * g.duree / 2) : 0, hz = s.piv.z * s.taille, pr = (N.x - s.p.x) * dx + (N.z - s.p.z) * dz - hz, rm = Math.sqrt(Math.max(1e-6, Math.pow((s.l1 + s.l2 + s.l3) * .95, 2) - Math.pow(s.h * .97, 2))); av = Math.min(av, rm + (1 - q) * p.dur * s.v - pr); N.x += dx * av; N.z += dz * av; N.y = s.etage != null ? s.etage : M.sol(N.x, N.z);
        p.F.lerpVectors(p.a, N, k); p.haut = s.h * (en ? mel(.16, .24, lisse(.1, .5, g.relative)) * (s.fiche.levee || 1) : .12) * Math.pow(Math.sin(PI * q), .85); p.yaw = p.yaw0 + ang(s.cap - p.yaw0) * k; if (p.q >= 1) { p.vol = false; p.haut = 0; p.F.copy(N); p.yaw = s.cap; if (en && s.surPas) s.surPas(p); }
      }
    });
  }
  /* Un trajet dans les airs : pigeon, ou volaille qui monte se percher. */
  function decoller(s, x, y, z, cap, etage, rap) { var d = Math.hypot(x - s.p.x, y - s.p.y, z - s.p.z); s.vol = { a: s.p.clone(), b: new T.Vector3(x, y, z), t: 0, d: Math.max(.55, d / ((rap || 1) * (2.2 + 1.2 * Math.sqrt(s.ana.env)))), haut: .18 + .16 * d, cap0: Math.atan2(x - s.p.x, z - s.p.z), capF: cap, etage: etage }; s.v = 0; s.vBut = 0; s.elanT = 0; }
  function voler(s, dt) {
    var w = s.vol; if (s.elanT < 1) { s.elanT += dt / .22; s.accBut = .55; s.cap = ang(s.cap + ang(w.cap0 - s.cap) * Math.min(1, dt * 10)); if (s.elanT < 1) { marcherSurPlace(s); return; } s.accBut = 0; }
    w.t = Math.min(1, w.t + dt / w.d); var k = w.t * w.t * (3 - 2 * w.t); s.p.lerpVectors(w.a, w.b, k); s.p.y += w.haut * 4 * w.t * (1 - w.t) * (1 - .3 * w.t); s.ailes.but = 1; s.ailes.f = battement({ m: s.ana.m, env: s.ana.env, corde: s.ana.corde || .15 * s.ana.env }); var cp = w.t > .75 && w.capF != null ? w.capF : w.cap0; s.cap = ang(s.cap + borne(ang(cp - s.cap), -5 * dt, 5 * dt)); s.tangBut = mel(.10, -.55, lisse(.55, .9, w.t));
    s.pas.forEach(function (p) { neutre(s, p, p.F); p.F.y = s.p.y; p.yaw = s.cap; p.vol = true; p.q = .5; p.haut = s.h * .32 * lisse(0, .15, w.t) * lisse(1, .8, w.t); p.tuck = lisse(0, .2, w.t) * lisse(1, .72, w.t); });
    if (w.t >= 1) { s.vol = null; s.etage = w.etage; s.ailes.but = 0; s.tangBut = 0; s.capBut = w.capF == null ? s.cap : w.capF; s.pas.forEach(function (p) { p.vol = false; p.haut = 0; p.tuck = 0; neutre(s, p, p.F); p.yaw = s.cap; }); s.choc = 1; }
  }
  function marcherSurPlace(s) { s.v = 0; }

  /* ================================================================ la pose : corps, pattes, cou, tête, chair */
  /* L'aile s'ouvre par le geste « ouvrir », calculé image par image pour ne jamais traverser le corps : une aile entrouverte est un moment de ce geste,
     pas un mélange entre l'aile rangée et le battement (ce mélange passait par le milieu du corps). Le battement ne commence qu'une fois l'aile tendue. */
  Animal.prototype.voilure = function (dt) {
    var s = this, W = s.ailes, ou = s.action('ouvrir'), ab, plein = W.but >= .9, o, b; s.roue = vers(s.roue, s.roueBut, .28, dt); W.o = W.o || 0; W.b = W.b || 0; if (!ou) { s.melanger({ repos: 1 }); return; }
    o = plein || W.b > .15 ? 1 : W.but > 0 ? Math.pow(W.but, .6) * (1 + (W.f > 1 ? .28 * Math.sin(2 * PI * W.f * s.t) : 0)) : 0; W.o = vers(W.o, borne(o, 0, 1), plein ? .05 : W.but > 0 ? .04 : .09, dt); if (plein && W.o > .985) W.o = 1; if (o === 0 && W.o < .004) W.o = 0;
    b = plein ? lisse(.80, .99, W.o) : 0; W.b = vers(W.b, b, .05, dt); if (W.b < .003 && !b) W.b = 0; W.w = W.b;
    ab = s.action('battement'); if (ab) ab.timeScale = W.f || 4; ou.timeScale = 0; ou.time = borne(W.o, 0, .9995) * ou.getClip().duration; b = W.b * (1 - s.roue); s.melanger({ ouvrir: Math.max(.0001, (1 - b) * (1 - s.roue)), battement: b, roue: (1 - b) * s.roue });
  };
  Animal.prototype.pose = function (dt) {
    var s = this, a = s.ana, M = s.monde, k = s.taille, g = s.al || allure({ m: a.m, h: s.h }, .02), i; if (s.px && s.px < 26) { s.sau = (s.sau || 0) + 1; if (s.sau % 2) { s.resteP = dt; return; } dt += s.resteP || 0; s.resteP = 0; }
    // ailes et queue : gestes faits dans Blender, à la cadence calculée
    s.voilure(dt); s.mixer.update(dt); s.u.rouge.value = s.roue;
    // corps
    s.acc = vers(s.acc, s.accBut, .16, dt); s.tang = vers(s.tang, s.tangBut, s.demiT || .07, dt); s.choc = vers(s.choc || 0, 0, .06, dt);
    var m = s.enMarche && !s.vol ? 1 : 0; s.mk = vers(s.mk || 0, m, .08, dt); var c = 2 * PI * (s.ph - g.appui / 2), cote = g.balancier * Math.cos(c) * s.mk, mon = g.montee / 2 * Math.cos(2 * c) * (g.marche ? 1 : -1) * s.mk, bas = a.ventre * k * .96 * s.acc + s.h * (.035 * s.mk + .10 * s.choc), pal = s.fiche.palmipede ? 1 : 0, roul = -Math.atan2(cote, s.h) * (pal ? 1.5 : .75) + (s.roulB || 0), lac = (pal ? .17 : .06) * Math.sin(c) * s.mk * lisse(0, .25, g.relative);
    s.affaisse = vers(s.affaisse || 0, Math.min(s.h * .30, (s.affaisse || 0) + (s.manque || 0) * 1.15), (s.manque || 0) > 0 ? .012 : 9, dt); if (!s.manque) s.affaisse = vers(s.affaisse, 0, .28, dt); bas += s.affaisse; s.trace.cote = cote; s.trace.montee = mon; s.bas = bas;
    s.objet.position.set(s.p.x, s.p.y, s.p.z); s.objet.rotation.set(0, s.cap, 0); q1.setFromEuler(new T.Euler(s.tang - borne(s.elan || 0, -.12, .12) * 1.2, lac, roul, 'YXZ')); s.tronc.quaternion.copy(q1); v1.copy(s.piv).applyQuaternion(q1); s.tronc.position.set(s.piv.x - v1.x + cote / k, s.piv.y - v1.y + (mon - bas) / k, s.piv.z - v1.z); if (s.dz) s.tronc.position.z += s.dz / k;
    ['cou1', 'cou2', 'cou3', 'cou4', 'tete', 'mandibule', 'queue', 'cuisse_G', 'cuisse_D', 'jambe_G', 'jambe_D', 'tarse_G', 'tarse_D'].forEach(function (n) { var b = s.os[n]; if (b) { b.quaternion.copy(s.rep[n].q); } });
    if (s.queueB || Math.abs(s.queueL) > .001) { s.queueL = s.queueB ? Math.sin(s.t * 2 * PI * 6.5) * s.queueB : vers(s.queueL, 0, .05, dt); s.enRepere('queue', 0, s.queueL, 0); }
    s.objet.updateMatrixWorld(true); s.pattes(dt); s.cou(dt); s.chair(dt); s.yeux(dt);
  };
  /* Tourne un os autour des axes du modèle au repos (x, y, z), sans dépendre de l'orientation de l'os. */
  Animal.prototype.enRepere = function (n, x, y, z) { var s = this, r = s.rep[n], b = s.os[n]; if (!b) return; q1.setFromEuler(new T.Euler(x, y, z, 'YXZ')); b.quaternion.copy(r.pw).invert().multiply(q1).multiply(r.pw).multiply(r.q); };
  Animal.prototype.pattes = function (dt) {
    var s = this, g = s.al || { appui: .7, foulee: s.h }, l1 = s.l1, l2 = s.l2, l3 = s.l3, H = new T.Vector3(), F = new T.Vector3(), A = new T.Vector3(), K = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(), po = new T.Vector3(), rp = s.pied.y, mx = (l1 + l2) * .985, mn = Math.abs(l1 - l2) * 1.06; s.mes.patte = 0; s.manque = 0;
    s.pas.forEach(function (p) {
      var cu = s.os['cuisse_' + p.c], ja = s.os['jambe_' + p.c], ta = s.os['tarse_' + p.c], d1 = s.os['d1_' + p.c]; pos(cu, H); F.copy(p.F); F.y += rp + p.haut; d.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); var av = (F.x - H.x) * d.x + (F.z - H.z) * d.z, a0 = s.pied.z - s.piv.z * s.taille, fe;
      /* La cuisse d'un oiseau reste presque couchée et ne tourne que d'une trentaine de degrés : caille, fémur à 31° sous l'horizontale quand le pied se pose, 53° quand il part, 59° au plus (Stoessel et Fischer 2012). Le pas vient surtout du genou. */
      fe = mel(s.femur + .20 * borne((a0 - av) / (.45 * s.h), -1, 1), .73 + .20 * borne((recul_(s) - av) / Math.max(.12 * s.h, g.appui * g.foulee / 2), -1, 1.4), s.mk || 0); if (p.tuck) fe = mel(fe, .12, p.tuck);
      p.fe = p.fe == null ? fe : vers(p.fe, fe, .02, dt); var n, D, w, best = null, sc, Mx = (l2 + l3) * .985, Mn = Math.max(Math.abs(l2 - l3) * 1.06, Math.sqrt(l2 * l2 + l3 * l3 - 2 * l2 * l3 * Math.cos(.42))), F0, ro, or = s.orteil;
      function essayer(lim) { best = null; for (n = 0; n < 61; n++) { w = p.fe + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .045; if (Math.abs(w - p.fe) > lim || w < -.62 || w > 1.53) continue; po.copy(d).multiplyScalar(Math.cos(w)); po.y -= Math.sin(w); po.x += Math.cos(s.cap) * p.sg * s.evase; po.z -= Math.sin(s.cap) * p.sg * s.evase; po.normalize(); e.copy(H).addScaledVector(po, l1); D = e.distanceTo(F); sc = Math.max(0, D - Mx, Mn - D); if (!best || sc < best.s - 1e-6) { best = { s: sc, w: w, d: D }; K.copy(e); } if (sc <= 0) break; } }
      /* Fin d'appui : quand la patte est tendue vers l'arrière, le pied se déroule sur les doigts ; leur bout, lui, ne bouge pas. */
      function rouler(r) { F.copy(F0).addScaledVector(d, or * (1 - Math.cos(r))); F.y += or * Math.sin(r); }
      F0 = F.clone(); if (p.vol) { p.ro = vers(p.ro || 0, 0, .05, dt); rouler(p.ro); essayer(.32); } else { essayer(.16); ro = 0; if (best.s > 0 && best.d > Mx && av < a0) { for (ro = .06; ro < 1.3; ro += .06) { rouler(ro); essayer(.16); if (best.s <= 0) break; } } p.ro = ro; }
      if (best.s > 0) essayer(9);
      p.tendu = best.d > Mx ? best.s : 0; if (!p.vol && p.tendu > 0) s.manque = Math.max(s.manque, best.s * best.d / Math.max(.02, K.y - F.y));
      D = borne(best.d, Math.abs(l2 - l3) * 1.001, l2 + l3 - 1e-5); e.subVectors(F, K).normalize(); po.copy(d).negate(); po.addScaledVector(e, -po.dot(e)).normalize(); var ca = borne((l2 * l2 + D * D - l3 * l3) / (2 * l2 * D), -1, 1); A.copy(K).addScaledVector(e, l2 * ca).addScaledVector(po, l2 * Math.sqrt(1 - ca * ca)); p.fw = best.w;
      viser(cu, ja, K); viser(ja, ta, A); viser(ta, d1, F); var er = pos(d1, v1).distanceTo(F); s.mes.patte = Math.max(s.mes.patte, er); if (!p.vol) { if (p.x0 && p.x0.distanceTo(p.F) < 1e-6) s.mes.glisse = Math.max(s.mes.glisse * .98, er); p.x0 = (p.x0 || new T.Vector3()).copy(p.F); }
      if (s.niveau === 'loin') return; var cr = p.vol ? (p.tuck ? .9 * p.tuck : .85 * Math.sin(PI * Math.min(1, p.q))) : s.etage != null ? .35 : 0, mi = (p.vol ? .35 * Math.sin(PI * Math.min(1, p.q)) : 0) + (p.ro || 0);
      for (n = 1; n < 5; n++) { var b = s.os['d' + n + '_' + p.c], b2 = s.os['d' + n + 'b_' + p.c]; if (!b) continue; q1.setFromAxisAngle(HAUT, p.yaw); q2.setFromAxisAngle(UX, (n === 1 ? -1 : 1) * cr * .55 + mi); orienter(b, q1.multiply(q2).multiply(s.rep['d' + n + '_' + p.c].w)); if (b2) { b2.quaternion.copy(s.rep['d' + n + 'b_' + p.c].q); if (cr > .02) { q1.setFromAxisAngle(HAUT, p.yaw); q2.setFromAxisAngle(UX, (n === 1 ? -1 : 1) * cr * 1.15 + mi); orienter(b2, q1.multiply(q2).multiply(s.rep['d' + n + 'b_' + p.c].w)); } } }
    });
  };
  Animal.prototype.cou = function (dt) {
    var s = this, a = s.ana, k = s.taille, i, P = s.port, B = s.portBut, g = s.al; P.y = vers(P.y, B.y, .10, dt); P.z = vers(P.z, B.z, .10, dt);
    // où la tête veut être, dans le repère du corps
    var N = v1.set(0, a.cou[4][1] + P.y * s.Lcou / k, a.cou[4][2] + P.z * s.Lcou / k).clone(); s.tronc.updateWorldMatrix(true, false); N.applyMatrix4(s.tronc.matrixWorld); N.addScaledVector(v2.set(Math.cos(s.cap), 0, -Math.sin(s.cap)), -s.trace.cote * .85); if (!s.vol) N.y -= s.trace.montee * .9;
    // regard : petites saccades, puis tête immobile
    s.saccade -= dt; if (s.saccade < 0 && !s.cible) { s.saccade = (s.enMarche ? .55 : .7) + 1.3 * s.r(); s.regLb = (s.r() - .5) * (s.enMarche ? .7 : 1.9) * (s.curieux == null ? 1 : s.curieux); s.regTb = (s.r() - .55) * .35; } var ds = .028; s.regL = vers(s.regL, s.regLb, ds, dt); s.regT = vers(s.regT, s.regTb, ds, dt); s.regR = vers(s.regR, s.regRb, .05, dt);
    var J = s.tete, C = s.cible, vn = g ? g.relative : 0, tilt = 0;
    if (!s.pret) { J.copy(N); s.pret = true; }
    if (C) {          // la tête va chercher un point : bec posé dessus
      tilt = C.t; q1.setFromAxisAngle(HAUT, s.cap + s.regL); q2.setFromAxisAngle(UX, s.regT); s.hq.copy(q1).multiply(q2).multiply(q3.setFromAxisAngle(UZ, s.regR)); v2.copy(s.b0).applyQuaternion(s.hq); v3.copy(C.p).sub(v2); if (!C.d) { C.a = J.clone(); C.d = 1; C.q = 0; } C.q = Math.min(1, C.q + dt / C.dur); var kq = C.q * C.q * (3 - 2 * C.q); J.lerpVectors(C.a, v3, kq); s.bob = 0;
    } else {
      var bob = (s.fiche.tete == null ? 1 : s.fiche.tete) * (s.enMarche && !s.vol && vn < .75 ? 1 : 0);
      if (bob > .3) {          // tenue puis poussée : la tête garde sa place dans le monde pendant que le corps passe dessous
        var u = (s.ph * 2 + .30) % 1, te = Math.min(tenue(vn) * Math.min(1, bob * 1.1), .62 * s.Lcou / (g.foulee / 2)), fx = Math.sin(s.cap), fz = Math.cos(s.cap), av = g.foulee / 2 * te * .5;
        if (!s.bob) { s.bob = 1; s.tenir = false; s.teteA.copy(J); s.uA = u; }
        if (u < te) { if (!s.tenir) { s.tenir = true; s.fixe = (s.fixe || new T.Vector3()).copy(J); } J.x = s.fixe.x; J.z = s.fixe.z; J.y = vers(J.y, N.y, .05, dt); var ex = Math.hypot(J.x - N.x, J.z - N.z); s.mes.tete = 0; if (ex > s.Lcou * .8) s.bob = 0; }
        else { if (s.tenir) { s.tenir = false; s.teteA.copy(J); } var q = (u - te) / (1 - te), kk = q * q * (3 - 2 * q); v3.copy(N); v3.x += fx * av; v3.z += fz * av; J.lerpVectors(s.teteA, v3, kk); }
      } else { s.bob = 0; var dm = s.vol ? .01 : s.teteD || .055; J.x = vers(J.x, N.x, dm, dt); J.y = vers(J.y, N.y, dm, dt); J.z = vers(J.z, N.z, dm, dt); }
      q1.setFromAxisAngle(HAUT, s.cap + s.regL); q2.setFromAxisAngle(UX, s.regT); s.hq.copy(q1).multiply(q2).multiply(q3.setFromAxisAngle(UZ, s.regR));
    }
    // le cou : la courbe de repos est amenée sur la tête puis pliée à longueur constante
    var os = [s.os.cou1, s.os.cou2, s.os.cou3, s.os.cou4, s.os.tete], P0 = pos(os[0], v2).clone(), R4 = pos(os[4], v3).clone(), x0 = R4.clone().sub(P0), x1 = J.clone().sub(P0), l0 = x0.length(), le = x1.length() || 1e-6; if (le > s.Lcou * .995) { x1.multiplyScalar(s.Lcou * .995 / le); J.copy(P0).add(x1); le = x1.length(); if (C) C.loin = true; } q2.setFromUnitVectors(x0.clone().normalize(), x1.clone().normalize());
    for (i = 0; i < 5; i++) { pos(os[i], v4).sub(P0).applyQuaternion(q2).multiplyScalar(le / l0); s.pts[i][0] = P0.x + v4.x; s.pts[i][1] = P0.y + v4.y; s.pts[i][2] = P0.z + v4.z; } plier(s.pts, s.L, [J.x, J.y, J.z], 12);
    for (i = 0; i < 4; i++) viser(os[i], os[i + 1], v3.fromArray(s.pts[i + 1])); orienter(os[4], q1.copy(s.hq).multiply(s.rep.tete.w)); pos(os[4], J);
    s.bec = vers(s.bec, s.becBut, .025, dt); s.enRepere('mandibule', s.bec, 0, 0); s.os.mandibule.updateWorldMatrix(false, true);
    if (C) s.mes.bec = s.boutBec(v2).distanceTo(C.p);
  };
  /* Crête, barbillons, morillon : un point pesant au bout d'un fil, rappelé vers sa place par la raideur de la chair. */
  Animal.prototype.chair = function (dt) {
    var s = this; if (s.niveau === 'loin') return; s.pend.forEach(function (c) {
      var r = s.rep[c.n], b = s.os[c.n], pes = c.pes == null ? (c.n === 'crete' ? .35 : 1) : c.pes; b.quaternion.copy(r.q); b.updateWorldMatrix(false, true); pos(b, v1); if (!c.dir) c.dir = c.n === 'crete' ? new T.Vector3(0, 1, -.12).normalize() : c.n === 'trompe' ? new T.Vector3(.75, -.1, .55).normalize() : new T.Vector3(0, -1, .02).normalize();
      v2.copy(c.dir).applyQuaternion(s.hq); if (c.n === 'trompe2' || c.tombe) v2.set(0, -1, 0); if (c.or && s.oreB > 0) { if (c.or > 0 || s.n % 2) { v3.set(0, 1, .4).applyQuaternion(s.hq); v2.addScaledVector(v3, .55 * Math.sin(PI * s.oreB) * Math.abs(Math.sin(s.oreB * 9))).normalize(); } if (c.or < 0) s.oreB = Math.max(0, s.oreB - dt / .5); } if (!c.pp) { c.p.copy(v1).addScaledVector(v2, c.L); c.pp = c.p.clone(); } var n = 3, h = dt / n, i, L = c.L; v5.copy(c.b0 || v1); c.b0 = (c.b0 || new T.Vector3()).copy(v1);
      for (i = 1; i <= n; i++) { v4.lerpVectors(v5, v1, i / n); v3.copy(c.p); var am = Math.exp(-c.am * h); c.p.x += (c.p.x - c.pp.x) * am; c.p.y += (c.p.y - c.pp.y) * am - G * h * h * pes; c.p.z += (c.p.z - c.pp.z) * am; c.pp.copy(v3); v3.copy(v4).addScaledVector(v2, L); c.p.lerp(v3, 1 - Math.pow(1 - c.raide, h * 60)); c.p.sub(v4); var d = c.p.length() || 1e-6, lim = c.lim || (c.n === 'crete' ? .42 : 1.35), an = Math.acos(borne(c.p.dot(v2) / d, -1, 1)); if (an > lim) { q1.setFromUnitVectors(v3.copy(v2), c.p.clone().normalize()); q2.identity().slerp(q1, lim / an); c.p.copy(v2).applyQuaternion(q2).multiplyScalar(L); } else c.p.multiplyScalar(L / d); c.p.add(v4); }
      v3.copy(c.p).sub(v1).normalize(); if (c.tombe) v2.copy(c.dir).applyQuaternion(s.hq); q1.setFromUnitVectors(v2, v3); if (c.n === 'trompe' && s.roue > .01) b.scale.setScalar(1 + .55 * s.roue); else b.scale.setScalar(1); tourner(b, q2.copy(q1));
    });
  };
  Animal.prototype.yeux = function (dt) {
    var s = this, a = s.ana.axe_paup; s.ferme = vers(s.ferme, s.fermeBut, .16, dt); s.cligneT -= dt; if (s.cligneT < 0) { s.cligne = 1; s.cligneT = 1.8 + 4 * s.r(); } if (s.cligne > 0) s.cligne -= dt / .16; if (s.niveau === 'loin') return; var f = Math.max(s.ferme, s.cligne > 0 ? Math.sin(PI * borne(s.cligne, 0, 1)) : 0);
    ['G', 'D'].forEach(function (c, i) { var n = 'paupiere_' + c, r = s.rep[n], b = s.os[n]; if (!b) return; q1.setFromAxisAngle(v1.set(a[0], a[1], i ? -a[2] : a[2]).normalize(), -168 * PI / 180 * f); b.quaternion.copy(r.pw).invert().multiply(q1).multiply(r.pw).multiply(r.q); });
  };

  /* ================================================================ le lapin : bonds calculés, gestes faits dans Blender */
  function majLapin(s, dt) {
    var a = s.ana, M = s.monde, e = ang(s.capBut - s.cap), en = s.vBut > .05, x, z, f; s.cap = ang(s.cap + borne(e, -3.4 * dt, 3.4 * dt) * (s.cycle > .02 && s.cycle < .6 || !en ? .35 : 1));
    if (en || s.cycle > 0) {          // un bond commencé se termine toujours ; la vitesse règle la cadence, le pied posé recule exactement à la vitesse du corps
      var v = Math.max(s.vBut, .45), pas = a.pas * s.taille; s.v = v; s.cycle += v / pas * dt; if (s.cycle >= 1) { s.cycle = en ? s.cycle - 1 : 0; if (s.surPas) s.surPas(null); } s.p.x += Math.sin(s.cap) * v * dt; s.p.z += Math.cos(s.cap) * v * dt; s.saut = vers(s.saut || 0, 1, .03, dt);
    } else { s.v = 0; s.saut = vers(s.saut || 0, 0, .05, dt); }
    x = s.p.x - M.zone.x; z = s.p.z - M.zone.z; f = Math.hypot(x, z); if (f > M.zone.r) { s.p.x = M.zone.x + x / f * M.zone.r; s.p.z = M.zone.z + z / f * M.zone.r; } M.obstacles.forEach(function (o) { x = s.p.x - o.x; z = s.p.z - o.z; f = Math.hypot(x, z); var r = o.r + a.rayon * s.taille; if (f < r && s.cibleObs !== o) { s.p.x = o.x + x / f * r; s.p.z = o.z + z / f * r; } });
    s.p.y = M.sol(s.p.x, s.p.z); s.objet.position.copy(s.p); s.objet.rotation.set(0, s.cap, 0); var g = s.gesteL || 'repos', w = {}; if (s.gesteA !== g) { s.gesteP = s.gesteA || 'repos'; s.gesteA = g; s.gesteQ = 0; var na = s.action(g); if (na) na.time = 0; } s.gesteQ = Math.min(1, (s.gesteQ || 0) + dt / .28); var kq = lisse(0, 1, s.gesteQ); w[s.gesteP] = (1 - kq) * (1 - s.saut); w[g] = (w[g] || 0) + kq * (1 - s.saut) + 1e-4; w.bond = s.saut; s.melanger(w); var b = s.action('bond'); if (b) { b.timeScale = 0; b.time = s.cycle % 1 * b.getClip().duration; } s.mixer.update(dt); s.objet.updateMatrixWorld(true);
  }

  /* ================================================================ le cabri et le cochon : quatre pattes */
  /* Le pas d'une bête à sabots, de hanche h (m), à la vitesse v. Au pas, la foulée et la part d'appui suivent les mesures faites sur des porcs qui marchent (Boakye et al. 2020,
     six vitesses de 0,28 à 0,97 m/s) mises à l'échelle par le nombre de Froude, comme le propose Alexander et Jayes (1983). Au trot, elles prolongent la même courbe (repère).
     Ordre des poses : postérieur gauche, antérieur gauche, postérieur droit, antérieur droit, à un quart de foulée ; au trot, les pattes vont par deux, en diagonale. */
  function allureQ(a, v) {
    var h = a.h, u = Math.max(v, 1e-3), Fr = u * u / (G * h), vn = Math.sqrt(Fr), tr = lisse(.50, .64, vn), S = h * mel(1.80 * Math.pow(Math.max(Fr, .004), .146), 2.02 * Math.pow(Fr, .26), tr), D = S / u, b = borne(.61 - .056 * Math.log(Math.max(Fr, 1e-4) / .26), .42, .78) - .10 * tr;
    return { vitesse: v, relative: vn, froude: Fr, foulee: S, duree: D, pasParSeconde: 4 / D, appui: b, montee: h * mel(.022, .045, tr) * lisse(.03, .3, vn), marche: tr < .5, trot: tr, balancier: 0, phases: { arG: 0, avG: mel(.25, .5, tr), arD: .5, avD: mel(.75, 1, tr) } };
  }
  /* Une patte dans son plan : x le long de la ligne qui va de l'articulation du haut (épaule ou hanche) au boulet, y vers l'avant. */
  /* Devant : le coude part en arrière ; le genou (carpe) reste droit à l'appui et se plie de fl au lever. */
  function patteAv(l1, l2, l3, D, fl) {
    var n = 0, l = 0; for (; n < 40; n++) { l = Math.sqrt(l2 * l2 + l3 * l3 + 2 * l2 * l3 * Math.cos(fl)); if (D < l1 + l - 1e-6 || fl <= 0) break; fl = Math.max(0, fl - .05); } if (l < Math.abs(D - l1) + 1e-5 || l > D + l1) l = borne(l, Math.abs(D - l1) + 1e-5, D + l1 - 1e-5);
    var c = borne((l1 * l1 + D * D - l * l) / (2 * l1 * D), -1, 1), K = [l1 * c, -l1 * Math.sqrt(1 - c * c)], t = Math.atan2(-K[1], D - K[0]), B = Math.acos(borne((l2 * l2 + l * l - l3 * l3) / (2 * l2 * l), -1, 1)); return { K: K, F: [K[0] + l2 * Math.cos(t + B), K[1] + l2 * Math.sin(t + B)], carpe: fl, manque: Math.max(0, D - l1 - l2 - l3) };
  }
  /* Derrière : le grasset part en avant, le jarret en arrière ; les tendons lient les deux angles, l'un ne s'ouvre pas sans l'autre. */
  function patteAr(l1, l2, l3, D, a0, b0, lien) {
    function bout(a) { var b = borne(b0 + lien * (a - a0), .30, 3.10), t = -(PI - a), m = t + (PI - b), x = l1 + l2 * Math.cos(t) + l3 * Math.cos(m), y = l2 * Math.sin(t) + l3 * Math.sin(m); return { x: x, y: y, d: Math.hypot(x, y), b: b, t: t }; }
    var lo = .35, hi = 3.05, i, a, e; for (i = 0; i < 34; i++) { a = (lo + hi) / 2; e = bout(a); if (e.d > D) hi = a; else lo = a; } var r = -Math.atan2(e.y, e.x); return { K: [l1 * Math.cos(r), l1 * Math.sin(r)], F: [l1 * Math.cos(r) + l2 * Math.cos(e.t + r), l1 * Math.sin(r) + l2 * Math.sin(e.t + r)], grasset: a, jarret: e.b, manque: Math.max(0, D - e.d) };
  }
  /* De combien l'avant doit baisser (m) pour que la bouche touche un point du sol, tête inclinée de t : le plus petit abaissement qui suffit. */
  function abaisserQ(a, z, y, t) {
    var C = a.cou, L = 0, i, by = a.bec[1] - C[3][1], bz = a.bec[2] - C[3][2], c = Math.cos(t), n = Math.sin(t), jy = y - (by * c - bz * n), jz = z - (bz * c + by * n), H = a.ar[0], d = a.av[0][2] - H[2], b, p, oy, oz; for (i = 0; i < 3; i++) L += Math.hypot(C[i + 1][1] - C[i][1], C[i + 1][2] - C[i][2]);
    for (b = 0; b < a.av[0][1] * .62; b += .004) { p = Math.asin(b / d); oy = H[1] + (C[0][1] - H[1]) * Math.cos(p) - (C[0][2] - H[2]) * Math.sin(p); oz = H[2] + (C[0][2] - H[2]) * Math.cos(p) + (C[0][1] - H[1]) * Math.sin(p); if (Math.hypot(jy - oy, jz - oz) <= L * .94) return b; } return a.av[0][1] * .62;
  }
  function vk(a, k) { return new T.Vector3(a[0] * k, a[1] * k, a[2] * k); }
  function preparerSabot(s) {
    var a = s.ana, k = s.taille, i; s.cabri = a.genre === 'cabri'; s.L = []; for (i = 0; i < 3; i++) s.L.push(Math.hypot(a.cou[i + 1][0] - a.cou[i][0], a.cou[i + 1][1] - a.cou[i][1], a.cou[i + 1][2] - a.cou[i][2]) * k); s.Lcou = s.L[0] + s.L[1] + s.L[2];
    s.b0 = vk(a.bec, k).sub(vk(a.cou[3], k)); s.piv = new T.Vector3(0, a.ar[0][1], a.ar[0][2]); s.empat = (a.av[0][2] - a.ar[0][2]) * k; s.pied = new T.Vector3(a.av[4][0] * k, 0, 0); s.basV = 0; s.basR = 0; s.basVb = 0; s.basRb = 0; s.couche = 0; s.coucheB = 0; s.cR = 0; s.cV = 0; s.flanc = 0; s.flancB = 0; s.cabre = 0; s.cabreB = 0; s.nk = 0; s.nkB = 0; s.machoire = 0; s.oreB = 0; s.sautY = 0; s.vrille = 0; s.queueT = 1 + s.r() * 3;
    function angle(p, q, r) { var x = vk(p, 1).sub(vk(q, 1)), y = vk(r, 1).sub(vk(q, 1)); return x.angleTo(y); }
    s.pas = [['ar', 'G'], ['av', 'G'], ['ar', 'D'], ['av', 'D']].map(function (d) {
      var J = a[d[0]], g = d[1] === 'G' ? 1 : -1, p = { n: d[0], c: d[1], sg: g, id: d[0] + d[1], J: J.map(function (q) { return new T.Vector3(q[0] * g * k, q[1] * k, q[2] * k); }), F: new T.Vector3(), a: new T.Vector3(), yaw: s.cap, yaw0: s.cap, vol: false, q: 0, dur: .3, haut: 0, ro: 0, fl: 0 };
      p.l1 = p.J[0].distanceTo(p.J[1]); p.l2 = p.J[1].distanceTo(p.J[2]); p.l3 = p.J[2].distanceTo(p.J[3]); p.off = p.J[3].clone().sub(p.J[4]); p.off.x = 0; p.al = angle(J[0], J[1], J[2]); p.be = angle(J[1], J[2], J[3]); p.fl0 = PI - p.be; neutreQ(s, p, p.F); p.pointe = a.sole * k * .55; return p; });
    s.tete = new T.Vector3(); s.hq = new T.Quaternion(); s.pts = a.cou.map(function () { return [0, 0, 0]; }); s.pend = []; var o = a.oreille_v, LO = Math.hypot(o[0], o[1], o[2]), tombe = o[1] < .12 * LO;
    ['G', 'D'].forEach(function (c, i) { var b = s.os['oreille_' + c]; if (b) s.pend.push({ b: b, n: 'oreille_' + c, raide: tombe ? .10 : .30, am: 5, L: LO * k * .6, dir: new T.Vector3(o[0] * (i ? -1 : 1), o[1], o[2]).normalize(), lim: tombe ? .85 : .30, pes: tombe ? .55 : .10, or: i ? -1 : 1, p: new T.Vector3(), pp: null }); });
    if (s.os.barbe) s.pend.push({ b: s.os.barbe, n: 'barbe', raide: .05, am: 3.4, L: .08 * a.h * k, dir: new T.Vector3(0, -1, 0), lim: 1.2, pes: 1, p: new T.Vector3(), pp: null, tombe: 1 });
  }
  function neutreQ(s, p, o) { var vn = s.v / Math.sqrt(G * s.h), e = p.J[4].x * (1 - .30 * lisse(.05, .4, vn)), z = p.J[4].z, c = Math.cos(s.cap), n = Math.sin(s.cap); if (s.cabre > .02) z += (p.n === 'ar' ? .12 * s.h * s.cabre : 0); o.set(s.p.x + c * e + n * z, 0, s.p.z - n * e + c * z); o.y = s.monde.sol(o.x, o.z); return o; }
  function marcherQ(s, dt) {
    var a = s.ana, M = s.monde, x, z, f, vm = Math.sqrt(G * s.h), am = vm * (s.vite ? 1.6 : .55), fr = am * (s.vite ? 1.5 : 1.1), dv = borne(s.vBut - s.v, -fr * dt, am * dt), e = ang(s.capBut - s.cap), fixe = s.cR > .15 || s.cV > .15 || s.cabre > .1 || s.sautY > 0;
    if (fixe) { s.vBut = 0; dv = -s.v; } s.v = Math.max(0, s.v + dv); if (s.manque > .002 * s.h) { var frn = Math.pow(.5, dt / .06); s.v *= frn; s.vir *= frn; } s.elan = vers(s.elan || 0, dv / dt / G, .15, dt); var wm = fixe ? 0 : (s.vite ? 2.6 : .95) * Math.sqrt(.55 / s.h); s.vir = vers(s.vir || 0, borne(e * 2.4, -wm, wm), .10, dt); if (fixe) s.vir = 0; s.cap = ang(s.cap + s.vir * dt);
    s.p.x += Math.sin(s.cap) * s.v * dt; s.p.z += Math.cos(s.cap) * s.v * dt; if (s.recule) { s.p.x -= Math.sin(s.cap) * s.recule * dt; s.p.z -= Math.cos(s.cap) * s.recule * dt; }
    var Z = /feuilles|vautrer/.test(s.comp) ? { x: 0, z: .6, r: 9 } : M.zone; x = s.p.x - Z.x; z = s.p.z - Z.z; f = Math.hypot(x, z); if (f > Z.r) { s.p.x = Z.x + x / f * Z.r; s.p.z = Z.z + z / f * Z.r; }
    M.obstacles.forEach(function (o) { if (s.cibleObs === o || s.cR > .3 || o.bas) return; [a.av[0][2] * .8, 0, a.ar[0][2] * .8].forEach(function (d) { d *= s.taille; x = s.p.x + Math.sin(s.cap) * d - o.x; z = s.p.z + Math.cos(s.cap) * d - o.z; f = Math.hypot(x, z) || 1e-3; var r = o.r + a.rayon * s.taille; if (f < r) { s.p.x += x / f * (r - f) * .5; s.p.z += z / f * (r - f) * .5; } }); }); s.p.y = vers(s.p.y, M.sol(s.p.x, s.p.z), .08, dt);
    var ve = Math.hypot(s.v, s.vir * a.av[4][2] * s.taille * 1.25), g = allureQ({ h: s.h }, Math.max(ve, .02)), en = ve > .035 * vm,      // dans un virage, les pieds font plus de chemin que le corps
       dx = Math.sin(s.cap), dz = Math.cos(s.cap); s.al = g; s.enMarche = en; if (en) { if (!s.avant) s.ph = (g.appui - .03 + (s.n % 2) * .5) % 1;  /* une patte arrive au bout de sa course : toute la foulée se presse, l'ordre des pieds reste le même */ var hate = 0; s.pas.forEach(function (p) { if (!p.vol) hate = Math.max(hate, lisse(.35, .9, p.ro || 0), lisse(0, .006 * s.h, p.tendu || 0)); }); s.ph = (s.ph + Math.max(dt / g.duree * (1 + 1.8 * hate), hate * dt / (.95 * Math.sqrt(s.h / .55)))) % 1; } s.avant = en; var enLair = s.pas.filter(function (p) { return p.vol; }).length;
    if (s.cR > .55 || s.cV > .55 || s.sautY > 0) { s.pas.forEach(function (p) { if (s.sautY > 0 || (p.n === 'ar' ? s.cR : s.cV) > .55) { neutreQ(s, p, p.F); p.yaw = s.cap; p.vol = false; p.haut = 0; p.pli = 0; } }); }
    s.pas.forEach(function (p, i) {
      if (p.tenu || s.sautY > 0 || (p.n === 'ar' ? s.cR : s.cV) > .55 || (p.n === 'av' && s.cabre > .06)) { if (p.n === 'av' && s.cabre > .06) { neutreQ(s, p, p.F); p.yaw = s.cap; p.vol = false; p.haut = 0; } return; }
      var u = (s.ph - g.phases[p.id] + 2) % 1, N = neutreQ(s, p, v1), jum = s.pas[i ^ 2], ec = (p.F.x - N.x) * dx + (p.F.z - N.z) * dz, la = (p.F.x - N.x) * dz - (p.F.z - N.z) * dx, tord = Math.abs(ang(p.yaw - s.cap)), voi = s.pas[i ^ 1];
      if (u < g.appui * .9) p.deja = false; if (!p.vol) { var leve = en ? (!p.deja && (enLair < 2 || !g.marche) && u >= g.appui && u < g.appui + .30 * (1 - g.appui) + .05) || (!jum.vol && enLair < 2 && (-ec > g.appui * g.foulee * .5 * 1.35 + .05 * s.h || p.tendu > .015 * s.h || (!s.manque && Math.abs(la) > .17 * s.h))) : !enLair && !s.cible && (Math.hypot(ec, la) > .10 * s.h || tord > .22 || p.tendu > .02 * s.h); if (leve) { enLair++; p.deja = true; p.vol = true; p.q = 0; p.a.copy(p.F); p.yaw0 = p.yaw; p.dur = en ? borne((1 - g.appui) * g.duree, .10, .50 * Math.sqrt(s.h / .55)) : .34 * Math.sqrt(s.h / .55); p.pas = en; p.ro0 = p.ro; } }
      if (p.vol) { p.q = p.pas && en ? (u >= g.appui ? Math.max(p.q + dt / (.50 * Math.sqrt(s.h / .55)), Math.min((u - g.appui) / (1 - g.appui), p.q + dt / p.dur * 2.8)) : p.q + dt / p.dur * (p.q < .35 ? 1 : 2.8)) : p.q + dt / p.dur; var q = Math.min(1, p.q), k = q * q * (3 - 2 * q), tv = (1 - q) * p.dur + g.appui * g.duree / 2, av = en ? s.v * tv : 0; if (en && s.vBut < s.v) { var tf = Math.min(tv, (s.v - s.vBut) / fr); av = s.v * tf - fr * .5 * tf * tf + s.vBut * (tv - tf); } N.x += dx * av + s.vir * 0; N.z += dz * av; if (en && Math.abs(s.vir) > .01) { var r = borne(p.J[4].z * s.vir * ((1 - q) * p.dur + g.appui * g.duree / 2) * .8, -.10 * s.h, .10 * s.h); N.x += dz * r; N.z -= dx * r; } N.y = M.sol(N.x, N.z); p.F.lerpVectors(p.a, N, k); p.haut = s.h * (en ? mel(.055, .16, lisse(.12, .7, g.relative)) * (s.ana.m < 8 ? 1.35 : 1) : .06) * Math.pow(Math.sin(PI * q), .8); p.pli = Math.sin(PI * Math.min(1, q * 1.08)); p.yaw = p.yaw0 + ang(s.cap - p.yaw0) * k; if (p.q >= 1) { p.vol = false; p.haut = 0; p.pli = 0; p.F.copy(N); p.yaw = s.cap; if (en && s.surPas) s.surPas(p); } }
    });
  }
  function majSabot(s, dt) { marcherQ(s, dt); if (s.px && s.px < 30) { s.sau = (s.sau || 0) + 1; if (s.sau % 2) { s.resteP = dt; return; } dt += s.resteP || 0; s.resteP = 0; } poseQ(s, dt); }
  /* Le bassin et les épaules ont chacun leur hauteur ; le dos s'incline entre les deux. Couché sur le flanc, c'est la panse qui porte. */
  function poseQ(s, dt) {
    var a = s.ana, k = s.taille, g = s.al, i, V = a.ventre * k; s.mk = vers(s.mk || 0, s.enMarche ? 1 : 0, .10, dt); s.cabre = vers(s.cabre, s.cabreB, .22, dt); s.flanc = vers(s.flanc, s.flancB, .30, dt);
    // se coucher : les genoux de devant d'abord, puis l'arrière ; se lever : le cabri pousse d'abord de l'arrière, le cochon s'assied d'abord
    var c = s.couche, B = s.coucheB, pr = s.cabri ? 'cR' : 'cV'; s.couche = c = c + borne(B - c, -dt / 1.7, dt / 2.1); if (B > .5) { s.cV = Math.max(s.cV, lisse(0, .5, c)); s.cR = Math.max(s.cR, lisse(.42, 1, c)); } else { s[pr] = Math.min(s[pr], lisse(.45, 1, c)); var au = pr === 'cR' ? 'cV' : 'cR'; s[au] = Math.min(s[au], lisse(0, .6, c)); }
    s.basV = vers(s.basV, s.basVb, s.demiT || .10, dt); s.basR = vers(s.basR, s.basRb, .10, dt); s.affaisse = vers(s.affaisse || 0, borne((s.affaisse || 0) + (s.manque || 0) * .7, 0, s.h * .14), s.manque > 0 ? .012 : 9, dt); if (!s.manque) s.affaisse = vers(s.affaisse, 0, .5, dt);
    var ph = function (d) { return Math.cos(4 * PI * (s.ph - d - g.appui / 2)); }, sg = g.marche ? 1 : -1, mR = g.montee * .5 * ph(0) * sg * s.mk, mV = g.montee * .5 * ph(g.phases.avG) * sg * s.mk, bR = s.basR + s.affaisse + s.h * .012 * s.mk - mR + V * .985 * s.cR, bV = s.basV + s.affaisse + s.h * .012 * s.mk - mV + V * .985 * s.cV, res = .0035 * Math.sin(s.t * 2 * PI * (s.fiche.souffle || .35)) * (s.cR > .5 ? 1 : .3); bR -= res; bV -= res;
    var w1 = 2 * PI * (s.ph - g.appui / 2), tg = Math.asin(borne((bV - bR) / s.empat, -.9, .9)) - 1.02 * s.cabre - (s.sautT || 0), roul = .035 * Math.cos(w1) * s.mk + (s.roulB || 0), ond = (s.cabri ? .055 : .045) * Math.sin(2 * PI * s.ph) * s.mk;
    s.objet.position.copy(s.p); s.objet.position.y += s.sautY; s.objet.rotation.set(0, s.cap, 0); q1.setFromEuler(new T.Euler(tg, (s.vrille || 0), roul - 1.36 * s.flanc, 'YXZ')); s.tronc.quaternion.copy(q1); v1.copy(s.piv).applyQuaternion(q1); s.tronc.position.set(s.piv.x - v1.x, s.piv.y - v1.y - bR / k, s.piv.z - v1.z);
    if (s.cabre > .001) { s.tronc.position.z += s.cabre * (.22 * a.h); s.tronc.position.y += s.cabre * .02 * a.h; }
    if (s.flanc > .002) { v1.set(0, a.centre[1], a.centre[2]).applyQuaternion(q1); var sf = Math.sin(1.36 * s.flanc), hc = mel(a.centre[1] - a.ventre, a.rayon * .97, sf * sf); s.tronc.position.y = mel(s.tronc.position.y, hc - v1.y, Math.min(1, s.flanc * 4)); s.tronc.position.x = mel(s.tronc.position.x, -v1.x * .6, s.flanc); }
    ['corps', 'dos1', 'dos2', 'cou1', 'cou2', 'cou3', 'tete', 'mandibule', 'museau', 'queue1', 'queue2', 'queue3', 'queue4', 'queue5'].forEach(function (n) { var b = s.os[n]; if (b) b.quaternion.copy(s.rep[n].q); }); s.pas.forEach(function (p) { ['_sup_', '_inf_', '_pied_', '_doigts_'].forEach(function (m) { var n = p.n + m + p.c; s.os[n].quaternion.copy(s.rep[n].q); }); s.os[p.n + '_sup_' + p.c].position.copy(s.rep[p.n + '_sup_' + p.c].p); });
    // l'échine ondule : le bassin suit la patte arrière qui avance, les épaules vont à l'inverse ; dans un virage le corps se courbe
    var vi = borne((s.vir || 0) * .16, -.22, .22), dosse = s.dosB = vers(s.dosB || 0, s.dosBut || 0, .10, dt); s.enRepere('corps', 0, ond, 0); s.enRepere('dos1', dosse, -ond * 1.1 + vi * .5, 0); s.enRepere('dos2', -dosse * .4 + .28 * borne(s.basV / s.h, 0, .45), -ond * .9 + vi * .6, -roul * .6);
    // la queue : le cabri la fait battre par à-coups, le cochon la balance
    s.queueT -= dt; if (s.queueT < -.8) s.queueT = 2.5 + 4 * s.r(); var qb = s.queueB ? 1 : s.queueT < 0 ? Math.sin(PI * -s.queueT / .8) : 0, qa = (s.cabri ? .55 : .30) * qb * Math.sin(s.t * 2 * PI * (s.cabri ? 5.2 : 2.6)); s.enRepere('queue1', s.cabri ? .25 * (1 - lisse(0, .5, g.relative)) : 0, qa, 0); s.enRepere('queue2', 0, qa * .7, 0); s.enRepere('queue3', 0, qa * .5, 0);
    s.objet.updateMatrixWorld(true); pattesQ(s, dt); couQ(s, dt); s.chair(dt); yeuxQ(s, dt);
  }
  var qa1, qa2;
  function pattesQ(s, dt) {
    qa1 = qa1 || new T.Quaternion(); qa2 = qa2 || new T.Quaternion(); var k = s.taille, d = new T.Vector3(), e = new T.Vector3(), po = new T.Vector3(), S = new T.Vector3(), M = new T.Vector3(), K = new T.Vector3(), F = new T.Vector3(), P = new T.Vector3(), Tq = new T.Vector3(); s.mes.patte = 0; s.manque = 0; s.tronc.getWorldQuaternion(qa1);
    s.pas.forEach(function (p) {
      var up = s.os[p.n + '_sup_' + p.c], inf = s.os[p.n + '_inf_' + p.c], pi = s.os[p.n + '_pied_' + p.c], dg = s.os[p.n + '_doigts_' + p.c], av = p.n === 'av', co = av ? s.cV : s.cR, cab = av ? s.cabre : 0, corps = Math.max(lisse(.10, .95, co), lisse(0, .5, cab), s.sautY > 0 ? 1 : 0), Q = new T.Quaternion(), ro = 0, fl, Dm, D, R, tz = p.pointe, fle;
      d.set(0, 0, 1).applyQuaternion(qa1); if (corps < .5) { d.y *= .3; d.normalize(); }
      // l'omoplate glisse sur les côtes : elle accompagne le pied vers l'avant, puis vers l'arrière (elle n'a pas d'os qui la retienne)
      if (av && corps < .5) { pos(up, S); var gl = borne(((p.F.x - S.x) * Math.sin(s.cap) + (p.F.z - S.z) * Math.cos(s.cap) - (p.J[4].z - p.J[0].z)) * .16, -.05 * s.h, .05 * s.h); v2.copy(d).multiplyScalar(gl); m1.copy(up.parent.matrixWorld).invert(); v3.copy(S).add(v2).applyMatrix4(m1); up.position.copy(v3); up.updateWorldMatrix(false, true); }
      pos(up, S); fle = av ? mel(p.fl0, 1.05 + .45 * lisse(.2, .8, s.al.relative), (p.pli || 0)) : p.fl0; var pit = p.vol ? mel(.62, -.10, lisse(.25, .95, p.q)) * Math.pow(Math.sin(PI * Math.min(1, p.q * .98 + .02)), .5) : 0; if (p.vol) p.ro = vers(p.ro, 0, .05, dt);
      function cible_(r) { ro = r; Q.setFromAxisAngle(HAUT, p.yaw); qa2.setFromAxisAngle(UX, pit + r); Q.multiply(qa2); v2.set(0, 0, tz); P.copy(p.F); P.y += p.haut; P.add(v2.clone().applyAxisAngle(HAUT, p.yaw)).sub(v2.applyQuaternion(Q)); M.copy(p.off).applyQuaternion(Q).add(P); }
      cible_(p.vol ? p.ro : 0); Dm = av ? p.l1 + p.l2 + p.l3 - .0025 * s.h : (p.l1 + p.l2 + p.l3) * .975;
      if (!p.vol && corps < .05) { D = M.distanceTo(S); var r = 0; while (D > Dm * (av ? .992 : 1) && r < 1.0) { r += .04; cible_(r); D = M.distanceTo(S); } p.ro = vers(p.ro, r, .02, dt); cible_(p.ro); }
      if (corps > .001) {      // couché, cabré ou en l'air : le pied suit le corps au lieu du sol
        var t = av ? co > .1 ? [.86, .13, -.62, 2.35] : cab > .02 ? [1, .52, .30, .95] : [1, .42, .10, 1.0] : co > .1 ? [1.55, .10, .62, .15] : [1, .22, -.18, .75], J4 = p.J[4], zc = av ? p.J[0].z : p.J[0].z, H = s.h;
        if (co > .1) { Tq.set(J4.x * (av ? 1.0 : 2.15), s.ana.ventre * k + (av ? .050 : .035) * H, av ? p.J[0].z - (s.cabri ? .10 : .02) * H : p.J[0].z + (s.cabri ? .30 : .34) * H); if (s.flanc > .01) { Tq.lerp(v2.set(J4.x, s.ana.ventre * k * .42, J4.z + (av ? .16 : .04) * H), lisse(.1, .8, s.flanc)); } }
        else if (cab > .02) Tq.set(J4.x * .8, p.J[0].y - .42 * H, p.J[0].z + .30 * H); else Tq.set(J4.x * .9, p.J[4].y + (av ? .30 : .18) * H, J4.z + (av ? .05 : -.16) * H);
        v2.copy(Tq).multiplyScalar(1 / k); s.tronc.localToWorld(v2); var pt = co > .1 ? mel(av ? 2.5 : .10, .25, lisse(.1, .8, s.flanc)) : cab > .02 ? 1.25 : av ? 1.0 : .8; qa2.setFromAxisAngle(UX, pt); var Q2 = qa1.clone().multiply(qa2); v3.copy(p.off).applyQuaternion(Q2).add(v2); if (co > .1 && s.flanc < .3) v3.y = Math.max(v3.y, s.p.y + .035 * H); M.lerp(v3, corps); Q.slerp(Q2, corps); fle = mel(fle, co > .1 ? mel(2.75, .5, lisse(.1, .8, s.flanc)) : 1.25, corps); }
      e.subVectors(M, S); D = e.length(); e.divideScalar(D); if (corps < .05 && D > Dm) s.manque = Math.max(s.manque, (D - Dm) * D / Math.max(.05, S.y - M.y)); p.tendu = Math.max(0, D - Dm);
      D = Math.min(D, p.l1 + p.l2 + p.l3 - 1e-4); R = av ? patteAv(p.l1, p.l2, p.l3, D, fle) : patteAr(p.l1, p.l2, p.l3, D, p.al, p.be, .85); p.R = R; R.D0 = D / Dm;
      po.copy(d).addScaledVector(e, -d.dot(e)); if (po.length() < .05) po.set(0, 1, 0).applyQuaternion(qa1).addScaledVector(e, -e.dot(po)); po.normalize(); if (!av && co > .1) { v2.set(p.J[4].x > 0 ? 1 : -1, 0, 0).applyQuaternion(qa1); po.addScaledVector(v2, .75 * corps * (1 - s.flanc)); po.addScaledVector(e, -e.dot(po)).normalize(); } if (corps > .3 && av && co > .1) { v2.set(0, -1, 0).applyQuaternion(qa1); v2.addScaledVector(e, -v2.dot(e)).normalize(); }
      K.copy(S).addScaledVector(e, R.K[0]).addScaledVector(po, R.K[1]); F.copy(S).addScaledVector(e, R.F[0]).addScaledVector(po, R.F[1]); viser(up, inf, K); viser(inf, pi, F); viser(pi, dg, M); orienter(dg, Q.clone().multiply(s.rep[p.n + '_doigts_' + p.c].w));
      var er = pos(dg, v1).distanceTo(M); s.mes.patte = Math.max(s.mes.patte, er); if (!p.vol && corps < .01) { v2.copy(p.off).negate().add(v3.set(0, 0, tz)).applyQuaternion(Q).add(v1); v3.set(0, 0, tz).applyAxisAngle(HAUT, p.yaw).add(p.F); er = v2.distanceTo(v3); if (p.x0 && p.x0.distanceTo(p.F) < 1e-6) s.mes.glisse = Math.max(s.mes.glisse * .98, er); p.x0 = (p.x0 || new T.Vector3()).copy(p.F); }
    });
  }
  /* Le cou porte la tête : elle garde son inclinaison dans le monde pendant que le corps bouge, et descend au sol quand la bouche va chercher quelque chose. */
  function couQ(s, dt) {
    var a = s.ana, k = s.taille, g = s.al, i, C = s.cible, J = s.tete, os = [s.os.cou1, s.os.cou2, s.os.cou3, s.os.tete], P0 = pos(os[0], new T.Vector3()); s.saccade -= dt; if (s.saccade < 0 && !C) { s.saccade = 1.2 + 2.2 * s.r(); s.regLb = (s.r() - .5) * (s.enMarche ? .35 : 1.1) * (s.curieux == null ? 1 : s.curieux); s.regTb = (s.r() - .6) * .16; }
    var ds = s.regD || .13; s.regL = vers(s.regL, s.regLb, ds, dt); s.regT = vers(s.regT, s.regTb, ds, dt); s.regR = vers(s.regR, s.regRb, .10, dt); s.nk = vers(s.nk, s.nkB, .16, dt); var capT = s.cap + borne((s.vir || 0) * .22, -.35, .35), couche = s.flanc, hoche = (s.cabri ? .045 : .035) * Math.cos(4 * PI * (s.ph - g.phases.avG)) * s.mk;
    q1.setFromAxisAngle(HAUT, capT + s.regL); q2.setFromAxisAngle(UX, s.regT + hoche * .6 - .45 * s.cabre); s.hq.copy(q1).multiply(q2).multiply(q3.setFromAxisAngle(UZ, s.regR)); if (couche > .01) { s.tronc.getWorldQuaternion(q1); s.hq.slerp(q1, couche); }
    if (C) { v3.copy(C.p).sub(v2.copy(s.b0).applyQuaternion(s.hq)); if (!C.d) { C.a = J.clone(); C.d = 1; C.q = 0; } C.q = Math.min(1, C.q + dt / C.dur); var kq = C.q * C.q * (3 - 2 * C.q); J.lerpVectors(C.a, v3, kq); s.teteR = 0; }
    else { v2.set(a.cou[3][0] - a.cou[0][0], a.cou[3][1] - a.cou[0][1], a.cou[3][2] - a.cou[0][2]).multiplyScalar(k); q2.setFromAxisAngle(UX, s.nk + hoche - .55 * s.cabre); q1.setFromAxisAngle(HAUT, capT + s.regL * .5).multiply(q2); if (couche > .01) { s.tronc.getWorldQuaternion(q3); q1.slerp(q3, couche); } v2.applyQuaternion(q1).add(P0); s.teteR = Math.min(1, (s.teteR == null ? 1 : s.teteR) + dt / .7); if (s.teteR < 1) J.lerp(v2, 1 - Math.pow(.5, dt / mel(.14, .015, s.teteR))); else { var mo = s.dP0 ? v4.subVectors(P0, s.dP0) : v4.set(0, 0, 0); J.add(mo); J.lerp(v2, 1 - Math.pow(.5, dt / .06)); } if (!s.pret) { J.copy(v2); s.pret = true; } }
    s.dP0 = (s.dP0 || new T.Vector3()).copy(P0);
    var x0 = pos(os[3], v3).clone().sub(P0), x1 = J.clone().sub(P0), l0 = x0.length(), le = x1.length() || 1e-6; if (le > s.Lcou * .998) { x1.multiplyScalar(s.Lcou * .998 / le); J.copy(P0).add(x1); le = x1.length(); if (C) C.loin = true; } q2.setFromUnitVectors(x0.clone().normalize(), x1.clone().normalize()); var qp = [.45, 1, 1.35], sm = s.pts[0]; sm[0] = P0.x; sm[1] = P0.y; sm[2] = P0.z; q3.identity(); for (i = 1; i < 4; i++) { q1.slerpQuaternions(q3, q2, Math.min(1, qp[i - 1])); if (qp[i - 1] > 1) q1.multiply(q4c.slerpQuaternions(q3, q2, qp[i - 1] - 1)); pos(os[i], v4).sub(pos(os[i - 1], v3)).applyQuaternion(q1); s.pts[i][0] = s.pts[i - 1][0] + v4.x; s.pts[i][1] = s.pts[i - 1][1] + v4.y; s.pts[i][2] = s.pts[i - 1][2] + v4.z; } plier(s.pts, s.L, [J.x, J.y, J.z], 14);
    for (i = 0; i < 3; i++) viser(os[i], os[i + 1], v3.fromArray(s.pts[i + 1])); orienter(os[3], q1.copy(s.hq).multiply(s.rep.tete.w)); pos(os[3], J); if (C) s.mes.bec = s.boutBec(v2).distanceTo(C.p);
    s.bec = vers(s.bec, s.becBut, .03, dt); s.machoire = vers(s.machoire, s.machoireB || 0, .03, dt); s.enRepere('mandibule', s.bec, s.machoire, 0); if (s.museauB) s.enRepere('museau', s.museauB * Math.sin(s.t * 2 * PI * 3.1), s.museauB * .8 * Math.sin(s.t * 2 * PI * 2.3), 0); s.os.mandibule.updateWorldMatrix(false, true); s.os.museau.updateWorldMatrix(false, true);
  }
  function yeuxQ(s, dt) {
    var a = s.ana.axe_paup; s.ferme = vers(s.ferme, s.fermeBut, .20, dt); s.cligneT -= dt; if (s.cligneT < 0) { s.cligne = 1; s.cligneT = 2.5 + 5 * s.r(); } if (s.cligne > 0) s.cligne -= dt / .22; if (s.niveau === 'loin') return; var f = Math.max(s.ferme, s.cligne > 0 ? Math.sin(PI * borne(s.cligne, 0, 1)) : 0);
    ['G', 'D'].forEach(function (c, i) { var n = 'paupiere_' + c, r = s.rep[n], b = s.os[n], g = i ? -1 : 1; if (!b) return; q1.setFromAxisAngle(v1.set(a[0], a[1] * g, a[2] * g).normalize(), 1.05 * f); b.quaternion.copy(r.pw).invert().multiply(q1).multiply(r.pw).multiply(r.q); });
  }

  /* ================================================================ ce qu'ils font */
  function sens(s) { return [Math.sin(s.cap), Math.cos(s.cap)]; }
  function devant(s, d, o) { var f = sens(s); return (o || new T.Vector3()).set(s.p.x + f[0] * d, 0, s.p.z + f[1] * d); }
  function portee(s) { if (!s.pte) s.pte = visee(s.ana, .004, s.fiche.becBas || 1.05, 0); return s.pte.z * s.taille; }
  function promener(s, vn) { var e = s.et, M = s.monde; if (!e.b) { M.tour = (M.tour || 0) + 1; var p = place((s.n * 13 + M.tour * 5) % 34, 34, M.zone.r * .86); e.b = [M.zone.x + p[0], M.zone.z + p[1]]; } if (s.aller(e.b[0], e.b[1], vn, .12)) { e.b = null; return true; } return false; }
  function grainProche(s, d) { var g = null, m = d || 9; s.monde.grains.forEach(function (x) { if (x.pris && x.pris !== s) return; if (x.herbe && !s.fiche.herbe) return; var q = Math.hypot(x.p.x - s.p.x, x.p.z - s.p.z); if (q < m) { m = q; g = x; } }); return g; }
  /* Descendre le bec sur un point, toucher, remonter. Le corps se penche de l'angle calculé. */
  function toucher(s, p, tilt, dur) { var f = sens(s), dx = p.x - s.p.x, dz = p.z - s.p.z, z = (dx * f[0] + dz * f[1]) / s.taille, y = (p.y - s.p.y) / s.taille, bx = s.b0.length() / s.taille, th = tilt; s.regTb = tilt; s.regLb = borne(ang(Math.atan2(dx - f[0] * .02, dz - f[1] * .02) - s.cap), -.5, .5); s.tangBut = pencher(s.ana, y + Math.sin(th - angleBec(s)) * bx, z - Math.cos(th - angleBec(s)) * bx, (s.bas || 0) / s.taille); s.demiT = Math.max(.02, dur * .22); s.cible = { p: p.clone(), t: tilt, dur: dur }; }
  function angleBec(s) { return Math.atan2(s.b0.y, s.b0.z); }
  function relever(s) { s.cible = null; s.demiT = null; s.regTb = 0; s.regLb = 0; }
  function voisin(s, f, d) { var g = null, m = d || 6; s.monde.animaux.forEach(function (x) { if (x === s || !f(x)) return; var q = Math.hypot(x.p.x - s.p.x, x.p.z - s.p.z); if (q < m) { m = q; g = x; } }); return g; }
  function bruit(s, n, f) { if (s.monde.surBruit) s.monde.surBruit(n, s, f == null ? 1 : f); }

  var COMP = {
    repos: { tick: function (s) { s.curieux = .8; return s.et.t > 2 + 2.5 * (s.n * OR % 1); } },
    flaner: { debut: function (s) { if (/^poule/.test(s.id)) bruit(s, 'glousse', .8); }, tick: function (s) { s.curieux = 1; s.gesteL = 'repos'; return promener(s, s.fiche.flane || .22) || s.et.t > 14; } },
    courir: { debut: function (s) { s.vite = 1; }, tick: function (s) { s.curieux = .2; s.portBut.z = .12; return promener(s, .75) && ++s.et.n > 1; }, fin: function (s) { s.vite = 0; } },
    /* Picorer : approcher, viser, toucher du bec, relever pour avaler. */
    picorer: {
      debut: function (s) { s.et.ph = 0; }, tick: function (s, dt) {
        var e = s.et, g; if (e.ph === 0) { g = e.g = grainProche(s); if (!g) return true; g.pris = s; e.ph = 1; e.ta = 0; }
        g = e.g; if (e.ph === 1) { e.ta += dt; relever(s); s.regTb = .35; s.curieux = .25; var d = Math.hypot(g.p.x - s.p.x, g.p.z - s.p.z), but = Math.atan2(g.p.x - s.p.x, g.p.z - s.p.z), r = portee(s); if (d < r * .72) { s.vBut = 0; s.recule = .25 * Math.sqrt(G * s.h) * .5; s.capBut = but; } else { s.recule = 0; if (s.aller(g.p.x, g.p.z, .24, r)) s.capBut = but; else if (e.ta < 9) return false; } if (d <= r * 1.02 && d >= r * .7 && Math.abs(ang(but - s.cap)) < .16 && s.v < .12) { s.recule = 0; e.ph = 2; e.t2 = 0; } else if (e.ta > 9) { g.pris = null; s.recule = 0; return true; } return false; }
        e.t2 += dt; if (e.ph === 2) { s.capBut = s.cap; if (e.t2 > .10) { toucher(s, g.p, s.fiche.becBas || 1.05, .15); s.becBut = .32; e.ph = 3; e.t2 = 0; } return false; }
        if (e.ph === 3) { if (e.t2 > .15 && (s.mes.bec < .0012 || e.t2 > .36)) { s.mes.dernier = s.mes.bec; s.becBut = 0; e.ph = 4; e.t2 = 0; var i = s.monde.grains.indexOf(g); if (i >= 0) { s.monde.grains.splice(i, 1); s.monde.mange = (s.monde.mange || 0) + 1; } s.besoins.faim = Math.max(0, s.besoins.faim - .06); bruit(s, 'bec', .6); } return false; }
        if (e.t2 > .05 && s.cible) { s.cible = null; s.teteD = .035; s.regTb = .30; s.portBut.y = -.55; s.portBut.z = .45; s.tangBut *= .62; } if (e.t2 > .24) { s.portBut.y = 0; s.portBut.z = 0; s.teteD = null; e.n++; e.ph = 0; if (e.n > 4 + (s.n % 5)) { s.tangBut = 0; return true; } } return false;
      }, fin: function (s) { s.recule = 0; s.teteD = null; relever(s); if (s.et.g) s.et.g.pris = null; }
    },
    /* Boire : la poule prend l'eau, lève le bec, l'eau descend toute seule ; le pigeon garde le bec dans l'eau et aspire. */
    boire: {
      debut: function (s) { s.et.ph = 0; s.et.e = s.monde.eaux.slice().sort(function (a, b) { return Math.hypot(a.x - s.p.x, a.z - s.p.z) - Math.hypot(b.x - s.p.x, b.z - s.p.z); })[0]; s.cibleObs = s.et.e && s.et.e.obstacle; }, tick: function (s, dt) {
        var e = s.et, w = e.e; if (!w) return true; var dx = w.x - s.p.x, dz = w.z - s.p.z, d = Math.hypot(dx, dz), r = w.r + portee(s) * .80; if (e.ph === 0) { s.curieux = .3; if (s.aller(w.x, w.z, .26, r)) { s.capBut = Math.atan2(dx, dz); if (Math.abs(ang(s.capBut - s.cap)) < .12 && s.v < .08) { e.ph = 1; e.t2 = 0; } } return e.t > 16; }
        e.t2 += dt; if (e.ph === 1) { if (!s.cible) { var k = (w.r * .78) / d; toucher(s, new T.Vector3(w.x - dx * k, w.y - .004, w.z - dz * k), s.fiche.aspire ? 1.0 : .85, .32); s.becBut = .16; } if (e.t2 > (s.fiche.aspire ? 2.6 : .75)) { e.ph = 2; e.t2 = 0; relever(s); s.becBut = s.fiche.aspire ? 0 : .10; bruit(s, 'eau', .5); } return false; }
        if (s.fiche.aspire) { s.tangBut = 0; s.besoins.soif = 0; return e.t2 > .5; } s.tangBut = -.06; s.portBut.y = .16; s.portBut.z = -.05; s.regTb = -.62; s.regLb = 0; s.saccade = 1; if (e.t2 > 1.05) { e.n++; s.besoins.soif = Math.max(0, s.besoins.soif - .3); s.portBut.y = 0; s.portBut.z = 0; s.regTb = 0; e.ph = 1; e.t2 = 0; return e.n >= 3; } return false;
      }, fin: function (s) { relever(s); s.cibleObs = null; }
    },
    /* Lisser ses plumes : le cou se retourne, le bec passe dans la poitrine, l'épaule, le flanc. */
    lisser: {
      tick: function (s) {
        var e = s.et, i = Math.floor(e.t / 1.7), k = e.t / 1.7 % 1, z = [[.35, -.55, .75], [.95, -.35, .05], [-.95, -.30, .0], [.75, .05, -.75], [-.75, .10, -.7]][i % 5], a = s.ana; if (i >= 5) return true; s.accBut = .10; s.curieux = 0; var L = v1.set(z[0] * a.rayon * 1.02, a.cou[0][1] + z[1] * (a.cou[0][1] - a.ventre) * .8, a.cou[0][2] * .55 + z[2] * a.rayon * 1.1).clone(); s.tronc.updateWorldMatrix(true, false); L.applyMatrix4(s.tronc.matrixWorld);
        if (e.i !== i) { e.i = i; s.cible = { p: L, t: 1, dur: .38 }; } s.cible.p.lerp(L, .3); s.cible.p.y += Math.sin(e.t * 2 * PI * 4.5) * .006 * s.h / .25; s.regLb = z[0] * (z[2] < 0 ? 2.5 : 1.7); s.regTb = .75 + .25 * Math.sin(e.t * 2 * PI * 4.5); s.regRb = z[0] * .35; s.becBut = .10 + .10 * Math.sin(e.t * 2 * PI * 9); s.besoins.toilette = 0; return false;
      }, fin: function (s) { relever(s); s.regRb = 0; s.becBut = 0; }
    },
    guetter: { tick: function (s) { s.vBut = 0; s.portBut.y = .16; s.portBut.z = -.04; s.curieux = 1.15; s.tangBut = -.05; s.gesteL = 'dresser'; if (s.et.t > .3 && !s.et.c) { s.et.c = 1; bruit(s, 'alerte', .8); } return s.et.t > 3.2; } },
    fuir: { debut: function (s) { s.vite = 1; var V = s.monde.visiteur || { x: s.p.x, z: s.p.z + 1 }, d = Math.atan2(s.p.x - V.x, s.p.z - V.z); s.et.b = [s.monde.zone.x + Math.sin(d) * s.monde.zone.r * .85, s.monde.zone.z + Math.cos(d) * s.monde.zone.r * .85]; s.et.cri = 1; }, tick: function (s) { if (s.et.cri) { s.et.cri = 0; bruit(s, 'fuite', 1); } s.curieux = 0; s.portBut.z = .14; if (!s.lapin) { s.ailes.but = s.et.t < .9 && s.fiche.ailesFuite !== 0 ? .55 : 0; s.ailes.f = 7; } return s.aller(s.et.b[0], s.et.b[1], s.lapin ? 1.6 : .85, .25) || s.et.t > 4; }, fin: function (s) { s.vite = 0; s.ailes.but = 0; } },
    /* Battre des ailes, dressé sur ses pattes. */
    battre: { tick: function (s) { var t = s.et.t; s.vBut = 0; s.curieux = 0; s.tangBut = -.42 * lisse(0, .3, t) * lisse(2.3, 1.9, t); s.portBut.y = .10; s.ailes.but = t > .28 && t < 1.9 ? 1 : 0; s.ailes.f = s.fiche.battre || battement({ m: s.ana.m, env: s.ana.env, corde: s.ana.corde }) * .62; if (t > .3 && !s.et.c) { s.et.c = 1; bruit(s, 'ailes', .9); } return t > 2.5; }, fin: function (s) { s.ailes.but = 0; } },
    /* Gratter le sol : deux ou trois coups de patte vers l'arrière, un pas de recul, puis on regarde ce qui est sorti. */
    gratter: {
      debut: function (s) { s.et.ph = 0; s.et.i = 0; }, tick: function (s, dt) {
        var e = s.et, f = sens(s), p = s.pas[e.i % 2], o = s.pas[1 - e.i % 2]; s.vBut = 0; s.capBut = s.cap; s.tangBut = .30; s.regTb = .7; s.curieux = 0; s.portBut.y = -.25; s.portBut.z = .30; if (e.t < .35) return false; e.q = (e.q || 0) + dt / .34; var q = Math.min(1, e.q), N = neutre(s, p, v1), z; p.tenu = true;
        if (q < .42) { z = mel(-.05, .42, lisse(0, .42, q)); p.haut = s.h * .26 * Math.sin(PI * q / .42 * .75); } else { z = mel(.42, -.42, lisse(.42, .95, q)); p.haut = s.h * .02 * (1 - lisse(.8, 1, q)) + (q > .85 ? s.h * .10 * lisse(.85, 1, q) : 0); if (!e.jet && q > .55) { e.jet = 1; s.monde.poussiere(p.F.x, p.F.z, .8, s); bruit(s, 'gratte', .7); } } p.F.set(N.x + f[0] * z * s.h, N.y, N.z + f[1] * z * s.h); p.yaw = s.cap; s.roulB = -p.sg * -.10 * Math.sin(PI * q);
        if (e.q >= 1) { p.tenu = false; p.haut = 0; p.vol = true; p.pas = false; p.q = 0; p.a.copy(p.F); p.yaw0 = p.yaw; p.dur = .16; e.q = 0; e.jet = 0; e.n++; if (e.n % 2 === 0) { e.i++; } if (e.n >= 5) { var d = devant(s, portee(s) * .95), j; for (j = 0; j < 3; j++) { var pl = place(j + (s.n % 4), 7, .07); s.monde.semer(d.x + pl[0], d.z + pl[1]); } return true; } } return false;
      }, fin: function (s) { s.pas.forEach(function (p) { if (p.tenu) { p.tenu = false; p.vol = true; p.q = 0; p.a.copy(p.F); p.dur = .2; p.yaw0 = p.yaw; } }); s.roulB = 0; }
    },
    /* Bain de poussière : couchée, elle roule d'un flanc sur l'autre et jette la terre dans ses plumes. */
    poussiere: { tick: function (s) { var t = s.et.t; s.vBut = 0; s.accBut = lisse(0, .8, t) * lisse(9.5, 8.7, t); s.curieux = 0; s.portBut.y = -.35; s.portBut.z = .1; if (t > 1 && t < 8.6) { s.roulB = .30 * Math.sin(t * 2 * PI * .42); var c = Math.sin(t * 2 * PI * 1.1) > .2; s.ailes.but = c ? .16 : .03; s.ailes.f = 8; s.regTb = .5; if (c && !s.et.c) { s.monde.poussiere(s.p.x, s.p.z, 1.2, s); bruit(s, 'poussiere', .5); } s.et.c = c; } else { s.roulB = 0; s.ailes.but = 0; } if (t > 9.5 && !s.et.s) { s.et.s = 1; } s.besoins.toilette = 0; return t > 10; }, fin: function (s) { s.roulB = 0; s.ailes.but = 0; } },
    /* Le chant du coq : il se dresse, gonfle le cou, ouvre grand le bec, tout le corps tremble sur la dernière note. */
    chanter: { tick: function (s) { var t = s.et.t; s.vBut = 0; s.curieux = 0; s.saccade = 1; if (t < .5) { s.portBut.y = -.20; s.portBut.z = -.05; s.regTb = .1; s.tangBut = 0; } else if (t < 2.7) { if (!s.et.c) { s.et.c = 1; bruit(s, 'chant', 1); } s.tangBut = -.28; s.portBut.y = .10 + .10 * lisse(.5, 1.1, t); s.portBut.z = .10 + .32 * lisse(1.1, 2., t); s.regTb = -.42 + .22 * lisse(1.4, 2.4, t); s.regLb = 0; s.becBut = t < .62 ? 0 : [.42, .30, .52, .62][Math.min(3, Math.floor((t - .62) / .5))] * (.92 + .08 * Math.sin(t * 90)); s.regRb = .02 * Math.sin(t * 2 * PI * 11) * lisse(1.2, 1.8, t); } else { s.becBut = 0; s.tangBut = 0; s.portBut.y = 0; s.portBut.z = 0; s.regTb = 0; } return t > 3.4; }, fin: function (s) { s.becBut = 0; s.regRb = 0; } },
    /* La danse du coq : une aile basse, il tourne autour de la poule à petits pas serrés. */
    danser: { debut: function (s) { s.et.o = voisin(s, function (x) { return /^poule/.test(x.id) && !x.vol && x.etage == null; }, 8); s.et.a = null; }, tick: function (s) { var o = s.et.o; if (!o) return true; var dx = s.p.x - o.p.x, dz = s.p.z - o.p.z, d = Math.hypot(dx, dz), r = .42; if (s.et.a == null) { if (!s.aller(o.p.x, o.p.z, .34, r + .06)) return s.et.t > 9; s.et.a = Math.atan2(dx, dz); s.et.t = 0; bruit(s, 'danse', .7); } s.et.a += .016 * 1.5; s.vite = 1; s.aller(o.p.x + Math.sin(s.et.a + .5) * r, o.p.z + Math.cos(s.et.a + .5) * r, .22, .02); s.roulB = -.22; s.ailes.but = .10; s.ailes.f = 2; s.portBut.y = -.12; s.regTb = .25; s.regLb = -.6; s.saccade = 1; return s.et.t > 3.6; }, fin: function (s) { s.roulB = 0; s.vite = 0; s.ailes.but = 0; } },
    /* Le coq a trouvé à manger : il pique, relâche et appelle les poules. */
    appeler: { debut: function (s) { s.et.ph = 0; }, tick: function (s, dt) { var e = s.et, c = e.t % .46; s.vBut = 0; if (!e.p) { e.p = devant(s, portee(s)); e.p.y = s.monde.sol(e.p.x, e.p.z) + .004; s.monde.semer(e.p.x, e.p.z); } if (c < .23) { if (!s.cible) { toucher(s, e.p, 1.0, .14); s.becBut = .2; } } else if (s.cible) { s.cible = null; s.portBut.y = -.3; s.portBut.z = .3; s.regTb = .3; bruit(s, 'appel', .7); s.monde.animaux.forEach(function (o) { if (/^pou/.test(o.id) && !o.impose && o.comp !== 'picorer' && o.etage == null && !o.vol && Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z) < 3) { o.besoins.faim = Math.max(o.besoins.faim, .9); } }); } return e.t > 4.2; }, fin: function (s) { relever(s); s.becBut = 0; } },
    /* La roue du dindon : queue en éventail, ailes qui traînent, cou rentré, tête rouge, pas lents. */
    roue: { debut: function (s) { s.et.b = null; }, tick: function (s, dt) { var t = s.et.t; s.roueBut = t < 11 ? 1 : 0; s.curieux = 0; s.regTb = .12; s.portBut.y = -.42; s.portBut.z = -.30; s.tangBut = -.12; if (t > 1.2 && t < 10.5) { if (!s.et.c) { s.et.c = 1; bruit(s, 'roue', .7); } s.capBut = s.cap + .5; s.vBut = (t % 3.4 < 2 ? .10 : 0) * Math.sqrt(G * s.h); } else s.vBut = 0; return t > 12.2; }, fin: function (s) { s.roueBut = 0; } },
    glouglou: { tick: function (s) { var t = s.et.t; s.vBut = 0; s.curieux = 0; if (t > .25 && t < 1.5) { if (!s.et.c) { s.et.c = 1; bruit(s, 'glouglou', 1); } s.portBut.y = .05; s.portBut.z = .30; s.teteD = .02; s.regTb = -.05; s.becBut = .32 + .20 * Math.sin(t * 2 * PI * 13); s.regRb = .10 * Math.sin(t * 2 * PI * 13); } else { s.becBut = 0; s.regRb = 0; s.portBut.z = 0; } return t > 2.2; }, fin: function (s) { s.becBut = 0; s.regRb = 0; s.teteD = null; } },
    /* La pintade : cri à deux temps, cou qui pompe. */
    crier: { tick: function (s) { var t = s.et.t, c = t % .78; s.vBut = 0; s.curieux = 0; if (!s.et.c) { s.et.c = 1; bruit(s, 'cri', 1); } s.portBut.y = .14 + (c > .30 && c < .62 ? .12 : 0); s.teteD = .03; s.becBut = c < .22 ? .25 : c > .30 && c < .62 ? .45 : 0; s.regTb = -.12; return t > 4.6; }, fin: function (s) { s.becBut = 0; s.teteD = null; } },
    /* Barboter : le bec plat filtre à petits coups, dans l'eau ou la terre mouillée. */
    barboter: { debut: function (s) { COMP.boire.debut(s); }, tick: function (s, dt) { var e = s.et, w = e.e; if (!w) return true; var dx = w.x - s.p.x, dz = w.z - s.p.z, d = Math.hypot(dx, dz), r = w.r + portee(s) * .80; if (e.ph === 0) { s.curieux = .3; if (s.aller(w.x, w.z, .24, r)) { s.capBut = Math.atan2(dx, dz); if (Math.abs(ang(s.capBut - s.cap)) < .14 && s.v < .08) { e.ph = 1; e.t2 = 0; } } return e.t > 16; } e.t2 += dt; var k = w.r * (.70 + .16 * Math.sin(e.t2 * 1.9)) / d, p = new T.Vector3(w.x - dx * k + .4 * w.r * Math.sin(e.t2 * 2.6) * dz / d, w.y - .010, w.z - dz * k - .4 * w.r * Math.sin(e.t2 * 2.6) * dx / d); if (!s.cible) toucher(s, p, .75, .3); s.cible.p.lerp(p, .2); s.becBut = .10 + .10 * Math.sin(e.t2 * 2 * PI * 11); if (!e.c && e.t2 > .4) { e.c = 1; bruit(s, 'barbote', .7); } s.besoins.soif = 0; return e.t2 > 4.5; }, fin: function (s) { relever(s); s.becBut = 0; s.cibleObs = null; } },
    remuer: { tick: function (s) { var t = s.et.t; s.vBut = 0; s.queueB = t > .15 && t < 1.3 ? .34 : 0; s.roulB = t > .1 && t < 1.35 ? .07 * Math.sin(t * 2 * PI * 6.5) : 0; return t > 1.7; }, fin: function (s) { s.queueB = 0; s.roulB = 0; } },
    /* Le salut du kanar de Barbarie : la tête avance et recule, il souffle, la queue bat. */
    saluer: { tick: function (s) { var t = s.et.t, c = Math.sin(t * 2 * PI * 1.25); s.vBut = 0; s.curieux = 0; s.teteD = .05; s.portBut.z = .05 + .38 * Math.max(0, c); s.portBut.y = -.05 - .12 * Math.max(0, c); s.becBut = c > .2 ? .14 : 0; s.queueB = .22; if (!s.et.c) { s.et.c = 1; bruit(s, 'souffle', .8); } return t > 4; }, fin: function (s) { s.teteD = null; s.queueB = 0; s.becBut = 0; } },
    /* L'oie menace : cou tendu au ras du sol, bec ouvert, elle siffle et avance. */
    siffler: { tick: function (s) { var t = s.et.t, V = s.monde.visiteur; if (V && Math.hypot(V.x - s.p.x, V.z - s.p.z) > .9) s.aller(V.x, V.z, .20, .8); else s.vBut = 0; s.curieux = 0; s.regLb = 0; s.saccade = 1; s.tangBut = .30; s.portBut.y = -.62; s.portBut.z = .62; s.teteD = .09; s.regTb = .05; s.becBut = .30 + .04 * Math.sin(t * 30); if (!s.et.c && t > .4) { s.et.c = 1; bruit(s, 'siffle', .9); } return t > 4.5; }, fin: function (s) { s.becBut = 0; s.teteD = null; } },
    /* Brouter : l'oie pince le brin et tire ; le lapin mâche, le menton va et vient. */
    brouter: { debut: function (s) { s.et.ph = 0; }, tick: function (s, dt) { var e = s.et; if (s.lapin) { if (!e.y) { if (promener(s, .55) || e.t > 5) { e.y = 1; e.t = 0; s.vBut = 0; } s.gesteL = 'repos'; return false; } s.vBut = 0; s.gesteL = 'brouter'; s.besoins.faim = Math.max(0, s.besoins.faim - dt * .08); return e.t > 9; } if (e.ph === 0) { s.regTb = .4; if (promener(s, .18) || e.t > 3) { e.ph = 1; e.t = 0; s.vBut = 0; s.capBut = s.cap; } return false; } if (s.v > .05) return false; var i = Math.floor(e.t / .62), c = e.t / .62 % 1; if (e.i !== i) { e.i = i; var p = place(i + s.n, 9, .07 * s.h / .28), d = devant(s, portee(s) * .98); d.x += p[0]; d.z += p[1]; d.y = s.monde.sol(d.x, d.z) + .02; toucher(s, d, .95, .22); s.becBut = .28; } if (c > .42) { s.becBut = 0; if (s.cible) s.cible.p.y += dt * .16 * s.h / .28; if (!e.k) { e.k = 1; bruit(s, 'broute', .5); } } else e.k = 0; s.besoins.faim = Math.max(0, s.besoins.faim - dt * .06); return e.t > 6; }, fin: function (s) { relever(s); s.becBut = 0; s.gesteL = 'repos'; } },
    /* Le pigeon roucoule : gorge gonflée, tête basse, il tourne sur lui-même. */
    roucouler: { tick: function (s) { var t = s.et.t, c = t % 1.7; s.curieux = 0; s.saccade = 1; s.regTb = c < 1.0 ? .55 : .05; s.regLb = 0; s.portBut.y = c < 1.0 ? -.42 : .02; s.portBut.z = c < 1.0 ? .12 : 0; s.tangBut = c < 1.0 ? .26 : -.08; s.capBut = s.cap + 1.2; if (c < .1 && !s.et.c) { s.et.c = 1; bruit(s, 'roucoule', .8); } if (c > .2) s.et.c = 0; return t > 7.6; } },
    /* Monter se percher pour la nuit ; le pigeon, lui, y va quand il veut. */
    percher: { debut: function (s) { var l = s.monde.perchoirs.filter(function (p) { return !p.pris && (!p.genre || p.genre === (s.fiche.perche || 'poulailler')); }); s.et.p = s.perche || l[(s.n * 3) % Math.max(1, l.length)] || null; if (s.et.p) s.et.p.pris = s; }, tick: function (s) { var p = s.et.p; if (!p) return true; if (s.vol) { s.regTb = 0; return false; } if (s.etage == null) { if (s.et.ok) { return true; } var q = p.pied || [p.x, p.z]; if (s.aller(q[0], q[1], .34, .16) || s.et.t > 14) { if (s.v < .12) { s.et.ok = 1; s.perche = p; bruit(s, 'ailes', .8); decoller(s, p.x, p.y, p.z, p.cap, p.y); } } return false; } s.curieux = .7; return s.et.t > 6; }, fin: function (s) { if (!s.perche && s.et.p) s.et.p.pris = null; } },
    descendre: { tick: function (s) { if (s.vol) return false; if (s.etage == null) return true; if (!s.et.ok && s.et.t > .5) { s.et.ok = 1; var p = s.perche, M = s.monde, q = p && p.bas || [M.zone.x + (s.p.x - M.zone.x) * .4, M.zone.z + (s.p.z - M.zone.z) * .4]; if (p) p.pris = null; s.perche = null; bruit(s, 'ailes', .8); decoller(s, q[0], M.sol(q[0], q[1]), q[1], null, null); } return false; } },
    dormir: { tick: function (s, dt) { s.vBut = 0; s.curieux = 0; s.regLb = 0; s.regTb = .10; if (s.lapin) s.gesteL = 'dormir'; s.accBut = lisse(0, 1.2, s.et.t) * (s.etage != null ? .72 : .97); s.portBut.y = -.55; s.portBut.z = -.42; s.fermeBut = s.et.t > 1.6 ? 1 : 0; s.besoins.sommeil = Math.max(0, s.besoins.sommeil - dt * .10); return s.monde.nuit < .4 && s.et.t > 8; }, fin: function (s) { s.gesteL = 'repos'; } },
    /* La couveuse : posée sur ses oeufs, elle les tourne du bec de temps en temps. */
    couver: { debut: function (s) { s.et.nid = s.monde.nids[0]; s.et.ph = 0; s.cibleObs = s.et.nid && s.et.nid.obstacle; }, tick: function (s, dt) { var e = s.et, n = e.nid; if (!n) return true; if (e.ph === 0) { if (!e.v) { var av = Math.atan2(n.x - s.p.x, n.z - s.p.z); e.v = [n.x + Math.sin(av) * .30 * s.h, n.z + Math.cos(av) * .30 * s.h]; } /* le ventre, et non les pattes, vient sur les oeufs */ if (s.aller(e.v[0], e.v[1], .22, .02)) { e.ph = 1; e.t = 0; } return e.t > 18; } s.vBut = 0; s.accBut = .86 * lisse(.2, 1.6, e.t); s.portBut.y = -.38; s.portBut.z = -.12; s.curieux = .5; var c = e.t % 9; if (e.t > 5 && c < 1.4) { s.regTb = .9; s.portBut.y = -.62; s.portBut.z = .30; } return e.t > 26; }, fin: function (s) { s.cibleObs = null; } },
    /* Les petits suivent leur mère à la queue leu leu, chacun à sa place. */
    suivre: { tick: function (s) { var l = s.leader; if (!l) return true; var L = l.traceP || (l.traceP = []), d = (.16 + .085 * s.rang) * (s.h / .055), i, q = 0, p = null; for (i = L.length - 1; i > 0; i--) { q += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (q > d + l.ana.long[0]) { p = L[i]; break; } } if (!p) { var f = sens(l), an = (s.rang * 2 * PI * (1 - OR)), r = l.ana.rayon * 2.1 + .03 * s.rang; p = [l.p.x - f[0] * .10 + Math.cos(an) * r, l.p.z - f[1] * .10 + Math.sin(an) * r]; } var D = Math.hypot(p[0] - s.p.x, p[1] - s.p.z); s.curieux = .6; s.vite = D > .3 ? 1 : 0; s.aller(p[0], p[1], borne(.30 + D * 1.6, .3, 1.5), .05); if (D > .55 && !s.et.c) { s.et.c = 1; bruit(s, 'piaille', .8); } return s.et.t > 5 && D < .25; }, fin: function (s) { s.vite = 0; } },
    /* Sous la mère : elle s'accroupit, ils se glissent dans ses plumes. */
    abriter: { tick: function (s) { var l = s.leader; if (!l) return true; if (l.comp !== 'couvrir' && !l.impose) l.nouvelle('couvrir'); var an = s.rang * 2 * PI * (1 - OR), r = l.ana.rayon * .75; if (s.aller(l.p.x + Math.cos(an) * r, l.p.z + Math.sin(an) * r, .7, .03)) { s.accBut = .8; s.fermeBut = s.et.t > 4 ? .8 : 0; } return s.et.t > 12; }, fin: function (s) { s.fermeBut = 0; } },
    couvrir: { tick: function (s) { s.vBut = 0; s.accBut = .74; s.curieux = .4; s.portBut.y = -.2; s.ailes.but = .035; s.ailes.f = .01; return s.et.t > 12; }, fin: function (s) { s.ailes.but = 0; } },
    /* Lapin */
    bondir: { tick: function (s) { s.gesteL = 'repos'; return promener(s, 1.05) && ++s.et.n > 1; } },
    toilette: { tick: function (s) { s.vBut = 0; s.gesteL = 'toilette'; s.besoins.toilette = 0; return s.et.t > 8; }, fin: function (s) { s.gesteL = 'repos'; } },
    dresser: { tick: function (s) { s.vBut = 0; s.gesteL = 'dresser'; return s.et.t > 4; }, fin: function (s) { s.gesteL = 'repos'; } }
  };
  /* ---------------------------------------------------------------- ce que font le cabri et le cochon */
  function chezEux(s, c, vn) { return s.aller(c.x, c.z, vn || .24, c.d || .2); }
  /* La bouche descend sur un point du sol : l'avant s'abaisse juste assez pour que le cou y arrive. */
  function brouteQ(s, p, tilt, dur) { var f = sens(s), dx = p.x - s.p.x, dz = p.z - s.p.z, z = (dx * f[0] + dz * f[1]) / s.taille; s.regTb = tilt; s.regLb = borne(ang(Math.atan2(dx - f[0] * s.ana.cou[0][2] * s.taille, dz - f[1] * s.ana.cou[0][2] * s.taille) - s.cap), -.6, .6); s.basVb = abaisserQ(s.ana, z, (p.y - s.p.y) / s.taille, tilt) * s.taille; s.demiT = .16; s.regD = .07; if (s.cible) { s.cible.p.copy(p); } else s.cible = { p: p.clone(), t: tilt, dur: dur }; }
  function porteeQ(s) { return (s.ana.av[4][2] + s.ana.sole * .5 + (s.cabri ? .10 : .26) * s.ana.h) * s.taille; }
  function releverQ(s) { s.cible = null; s.basVb = 0; s.demiT = null; s.regD = null; s.regTb = 0; s.regLb = 0; s.becBut = 0; s.machoireB = 0; }
  /* Mâcher : la mâchoire du cabri descend puis glisse d'un côté, celle du cochon monte et descend. */
  function macher(s, hz, f) { var c = s.t * hz % 1; f = f == null ? 1 : f; s.becBut = f * (s.cabri ? .10 : .13) * Math.max(0, Math.sin(2 * PI * c)); s.machoireB = s.cabri ? f * .09 * Math.sin(2 * PI * c + 1.2) : 0; }
  function coucherQ(s, oui) { s.coucheB = oui ? 1 : 0; if (oui) { s.vBut = 0; s.capBut = s.cap; } return oui ? s.couche > .98 : s.couche < .02; }
  var SAB = {
    repos: { tick: function (s) { s.curieux = .8; if (!coucherQ(s, false)) return false; s.besoins.toilette = 0; if (s.et.t > 1 && !s.et.o) { s.et.o = 1; s.oreB = 1; } return s.et.t > 2.5 + 3 * (s.n * OR % 1); } },
    flaner: { tick: function (s) { if (!coucherQ(s, false)) { s.vBut = 0; return false; } s.curieux = 1; return promener(s, s.fiche.flane || .26) || s.et.t > 16; } },
    courir: { debut: function (s) { s.vite = 1; }, tick: function (s) { if (!coucherQ(s, false)) return false; s.curieux = .2; return (promener(s, .74) && ++s.et.n > 1) || s.et.t > 12; }, fin: function (s) { s.vite = 0; } },
    guetter: { tick: function (s) { s.vBut = 0; if (!coucherQ(s, false)) return false; s.nkB = -.22; s.regTb = -.08; s.saccade = 1; s.curieux = 0; var V = s.monde.visiteur; if (V) s.regLb = borne(ang(Math.atan2(V.x - s.p.x, V.z - s.p.z) - s.cap), -1.1, 1.1); if (s.et.t > .3 && !s.et.c) { s.et.c = 1; s.oreB = 1; bruit(s, 'alerte', .8); } return s.et.t > 3.4; }, fin: function (s) { s.nkB = 0; s.regTb = 0; } },
    fuir: { debut: function (s) { COMP.fuir.debut(s); }, tick: function (s) { if (s.couche > .3) { coucherQ(s, false); return false; } coucherQ(s, false); if (s.et.cri) { s.et.cri = 0; bruit(s, 'fuite', 1); } s.curieux = 0; s.nkB = -.12; return s.aller(s.et.b[0], s.et.b[1], .95, .35) || s.et.t > 5; }, fin: function (s) { s.vite = 0; s.nkB = 0; } },
    /* Brouter : les lèvres prennent, un coup de tête arrache, la mâchoire mâche en marchant d'un pas. */
    brouter: { debut: function (s) { s.et.ph = 0; }, tick: function (s, dt) {
      var e = s.et; if (!coucherQ(s, false)) return false; if (e.ph === 0) { s.regTb = .25; if (promener(s, .22) || e.t > 4) { e.ph = 1; e.t = 0; s.vBut = 0; s.capBut = s.cap; } return false; } if (s.v > .03 && !e.va) return false;
      var i = Math.floor(e.t / 1.05), c = e.t / 1.05 % 1; if (e.i !== i) { e.i = i; e.k = 0; var pl = place(i * 3 + s.n, 21, .16 * s.h); e.d = devant(s, porteeQ(s)); e.d.x += pl[0]; e.d.z += pl[1]; e.d.y = s.monde.sol(e.d.x, e.d.z) + .012; }
      v5.copy(e.d); if (c > .45) { v5.y += .055 * s.h * Math.sin(PI * lisse(.45, .95, c)); v5.x -= Math.sin(s.cap) * .05 * s.h * lisse(.45, .62, c); v5.z -= Math.cos(s.cap) * .05 * s.h * lisse(.45, .62, c); } if (!s.cible) brouteQ(s, v5, .72, .75); else { s.cible.p.lerp(v5, 1 - Math.pow(.02, dt * 3)); s.regTb = .72 - .20 * (c > .45 ? Math.sin(PI * lisse(.45, .7, c)) : 0); } if (c < .4) { s.becBut = .16 * Math.abs(Math.sin(c * 14)); s.machoireB = 0; } else macher(s, 2.2, .8); if (c > .45 && !e.k) { e.k = 1; bruit(s, 'broute', .6); }
      s.besoins.faim = Math.max(0, s.besoins.faim - dt * .05); return e.t > 9.4; }, fin: function (s) { releverQ(s); } },
    /* Se dresser pour atteindre les feuilles : le cabri est un cueilleur de branches. */
    feuilles: { debut: function (s) { var l = s.monde.branches || []; s.et.b = l[s.n % Math.max(1, l.length)]; s.et.ph = 0; s.cibleObs = s.et.b && s.et.b.obstacle; }, tick: function (s, dt) {
      var e = s.et, b = e.b; if (!b) return true; if (!coucherQ(s, false)) return false; var but = Math.atan2(b.x - s.p.x, b.z - s.p.z), d = Math.hypot(b.x - s.p.x, b.z - s.p.z), r = s.ana.av[0][2] * s.taille * .92 + .12 * s.h;
      if (e.ph === 0) { s.regTb = -.15; if (s.aller(b.x, b.z, .26, r)) { s.capBut = but; if (Math.abs(ang(but - s.cap)) < .10 && s.v < .05) { e.ph = 1; e.t = 0; } } return e.t > 22; }
      s.capBut = s.cap; s.cabreB = e.t < 8 ? 1 : 0; s.curieux = 0; s.regLb = 0; if (e.t > .9 && e.t < 7.7) { var c = e.t % 1.5; v5.set(b.x, b.y + .03 * Math.sin(e.t * 2.1), b.z); v5.x -= Math.sin(but) * (b.r + (c > .9 ? .05 : 0)); v5.z -= Math.cos(but) * (b.r + (c > .9 ? .05 : 0)); s.regTb = -.10; if (!s.cible) s.cible = { p: v5.clone(), t: 0, dur: .7 }; s.cible.p.lerp(v5, .12); if (c < .7) s.becBut = .20 * Math.abs(Math.sin(c * 9)); else macher(s, 2.2); if (c > .9 && !e.k) { e.k = 1; b.secoue = 1; bruit(s, 'broute', .6); } if (c < .5) e.k = 0; } else { s.cible = null; macher(s, 2.2, e.t > 7.7 ? 1 : 0); } s.besoins.faim = 0; return e.t > 9.6; }, fin: function (s) { s.cabreB = 0; releverQ(s); s.cibleObs = null; } },
    /* Ruminer : couché, la tête haute, les yeux mi-clos. */
    ruminer: { tick: function (s, dt) { if (s.et.t < .1) s.et.ok = 0; if (s.et.t < 26) { if (!coucherQ(s, true)) return false; s.curieux = .35; s.nkB = -.06; s.fermeBut = .38; var c = s.et.t % 11; if (c < 9.2) macher(s, 1.35); else { s.becBut = 0; s.machoireB = 0; s.nkB = -.20; } if (Math.floor(s.et.t / 5) !== s.et.o) { s.et.o = Math.floor(s.et.t / 5); s.oreB = 1; } return false; } s.fermeBut = 0; s.becBut = 0; return coucherQ(s, false); }, fin: function (s) { s.fermeBut = 0; s.nkB = 0; s.becBut = 0; s.machoireB = 0; } },
    beler: { tick: function (s) { var t = s.et.t; s.vBut = 0; if (!coucherQ(s, false)) { s.et.t = 0; return false; } s.curieux = 0; s.saccade = 1; if (t > .3 && t < 1.35) { if (!s.et.c) { s.et.c = 1; bruit(s, 'bele', 1); } s.nkB = .10; s.regTb = -.16; s.becBut = .24 + .05 * Math.sin(t * 2 * PI * 8); } else { s.nkB = 0; s.regTb = 0; s.becBut = 0; } return t > 2.4; }, fin: function (s) { s.becBut = 0; s.nkB = 0; } },
    /* Le ti cabri saute sur place, des quatre pattes, en se tordant. La hauteur donne le temps en l'air. */
    cabrioler: { debut: function (s) { s.et.ph = 0; s.et.n = 0; }, tick: function (s, dt) {
      var e = s.et, H = .62 * s.h, v0 = Math.sqrt(2 * G * H), Tv = 2 * v0 / G; s.vBut = 0; if (!coucherQ(s, false)) return false; s.curieux = 0; s.saccade = 1; e.t2 = (e.t2 || 0) + dt; if (e.ph === 0) { s.basVb = s.basRb = .16 * s.h; s.regTb = .1; if (e.t2 > .24) { e.ph = 1; e.t2 = 0; e.sg = e.n % 2 ? -1 : 1; s.basVb = s.basRb = 0; bruit(s, 'saut', .5); } return false; }
      if (e.ph === 1) { s.sautY = Math.max(1e-4, v0 * e.t2 - G * e.t2 * e.t2 / 2); var q = Math.min(1, e.t2 / Tv); s.vrille = e.sg * .42 * Math.sin(2 * PI * q); s.sautT = -.20 * Math.sin(2 * PI * q); s.roulB = e.sg * .25 * Math.sin(PI * q); s.dosBut = .12 * Math.sin(PI * q); s.p.x += Math.sin(s.cap) * .30 * dt; s.p.z += Math.cos(s.cap) * .30 * dt; if (e.t2 >= Tv) { s.sautY = 0; s.vrille = 0; s.sautT = 0; s.roulB = 0; s.dosBut = 0; e.ph = 2; e.t2 = 0; s.basV = s.basR = .13 * s.h; s.monde.poussiere(s.p.x, s.p.z, .8, s); } return false; }
      if (e.t2 > .5) { e.ph = 0; e.t2 = 0; if (++e.n >= 3) return true; s.capBut = s.cap + 1.1 * e.sg; } return false; }, fin: function (s) { s.sautY = 0; s.vrille = 0; s.sautT = 0; s.roulB = 0; s.dosBut = 0; s.basVb = s.basRb = 0; } },
    /* Téter : le petit se glisse sous sa mère, la bouche au pis, la queue qui frétille. */
    teter: { debut: function (s) { s.et.ph = 0; }, tick: function (s, dt) {
      var e = s.et, l = s.leader; if (!l) return true; if (!coucherQ(s, false)) return false; if (l.comp !== 'allaiter' && !l.impose) l.nouvelle('allaiter'); var f = sens(l), cote = s.rang % 2 ? -1 : 1, La = l.ana, zp = (s.cabri ? -.275 / .845 : -.05) * La.h * l.taille, xp = (La.rayon + s.ana.rayon * .4) * l.taille, tx = l.p.x + f[0] * zp + f[1] * cote * .06 * La.h, tz = l.p.z + f[1] * zp - f[0] * cote * .06 * La.h, py = l.p.y + (s.cabri ? .505 / .845 : .50) * La.h * l.taille, po = porteeQ(s) * .92, ax = tx + f[1] * cote * po + f[0] * .10 * s.h, az = tz - f[0] * cote * po + f[1] * .10 * s.h; s.traverse = l;
      if (e.ph === 0) { var pr = lisse(.75, .35, Math.hypot(ax - s.p.x, az - s.p.z)); s.nkB = 1.0 * pr; s.basVb = .24 * s.h * pr; s.curieux = 0; if (s.aller(ax, az, .5, .05)) { s.capBut = Math.atan2(tx - s.p.x, tz - s.p.z); if (Math.abs(ang(s.capBut - s.cap)) < .18) { e.ph = 1; e.t = 0; } } return e.t > 14; } s.nkB = 0; s.capBut = s.cap; v5.set(tx, py - (s.cabri ? .150 : .02) * La.h + .015 * Math.max(0, Math.sin(e.t * 2 * PI * .7)), tz); s.queueB = 1; s.regD = .08; s.regTb = s.cabri ? -.12 : -.30; if (!s.cible) s.cible = { p: v5.clone(), t: 0, dur: .5 }; s.cible.p.lerp(v5, .2); s.basVb = s.cabri ? .36 * s.h : Math.max(0, (s.ana.cou[3][1] * s.taille - (py - s.p.y)) * .35); s.becBut = .10 + .05 * Math.sin(e.t * 2 * PI * 2.4); s.besoins.faim = 0; return e.t > 8; }, fin: function (s) { releverQ(s); s.nkB = 0; s.queueB = 0; s.traverse = null; } },
    allaiter: { tick: function (s) { s.vBut = 0; coucherQ(s, false); s.curieux = .5; return s.et.t > 12; } },
    boire: { debut: function (s) { s.et.ph = 0; var l = s.monde.eaux.filter(function (e) { return !e.petit; }); s.et.e = l[0]; s.cibleObs = s.et.e && s.et.e.obstacle; }, tick: function (s, dt) {
      var e = s.et, w = e.e; if (!w) return true; if (!coucherQ(s, false)) return false; var dx = w.x - s.p.x, dz = w.z - s.p.z, d = Math.hypot(dx, dz), r = Math.max(porteeQ(s) + .10 * s.h, (s.ana.av[4][2] + s.ana.sole) * s.taille + w.r + .05); if (e.ph === 0) { s.curieux = .3; if (s.aller(w.x, w.z, .24, r)) { s.capBut = Math.atan2(dx, dz); if (Math.abs(ang(s.capBut - s.cap)) < .10 && s.v < .04) { e.ph = 1; e.t = 0; } } return e.t > 20; }
      s.capBut = s.cap; var q = (w.r * .45) / d; v5.set(w.x - dx * q, w.y - .004, w.z - dz * q); if (!s.cible) brouteQ(s, v5, s.cabri ? .55 : .35, .7); s.becBut = .05 + .05 * Math.max(0, Math.sin(e.t * 2 * PI * 1.9)); if (e.t > .8 && !e.c) { e.c = 1; bruit(s, 'eau', .6); } s.besoins.soif = 0; return e.t > 5; }, fin: function (s) { releverQ(s); s.cibleObs = null; } },
    /* Fouir : le groin pousse la terre devant lui en petits sillons, puis le cochon mâche ce qu'il a trouvé. */
    fouir: { debut: function (s) { s.et.ph = 0; }, tick: function (s, dt) {
      var e = s.et; if (!coucherQ(s, false)) return false; if (e.ph === 0) { s.regTb = .20; if (promener(s, .22) || e.t > 5) { e.ph = 1; e.t = 0; s.vBut = 0; } return false; } var P = 1.7, i = Math.floor(e.t / P), c = e.t / P % 1; if (e.i !== i) { e.i = i; e.k = 0; e.x = (i % 2 ? -1 : 1) * .05 * s.h; } var u = lisse(.05, .62, c), po = porteeQ(s) + (-.05 + .20 * u) * s.h, f = sens(s); v5.set(s.p.x + f[0] * po + f[1] * e.x, 0, s.p.z + f[1] * po - f[0] * e.x); v5.y = s.monde.sol(v5.x, v5.z) + .008 + .05 * s.h * Math.sin(PI * lisse(.60, 1, c)) + .010 * s.h * Math.sin(e.t * 2 * PI * 2.6) * (c < .6 ? 1 : 0);
      if (!s.cible) brouteQ(s, v5, .62, .9); else { s.cible.p.lerp(v5, 1 - Math.pow(.01, dt * 4)); s.regTb = .62 - .26 * lisse(.4, .75, c); s.regLb = borne(e.x / s.h * 2, -.3, .3); } s.museauB = c < .62 ? .10 : 0; if (c > .5 && !e.k) { e.k = 1; s.monde.poussiere(v5.x, v5.z, .7, s); bruit(s, 'fouit', .7); } if (c > .62) macher(s, 2.6, .9); else s.becBut = 0; s.vBut = i % 3 === 2 && c > .7 ? .10 * Math.sqrt(G * s.h) : 0; s.besoins.faim = Math.max(0, s.besoins.faim - dt * .06); return e.t > 12; }, fin: function (s) { releverQ(s); s.museauB = 0; } },
    /* Se vautrer : la boue rafraîchit une bête qui ne transpire presque pas. Il se couche, bascule sur le flanc et se frotte. */
    vautrer: { debut: function (s) { var l = s.monde.boues || []; s.et.b = l[0]; s.et.ph = 0; }, tick: function (s, dt) { var e = s.et, b = e.b; if (e.ph === 0) { if (!coucherQ(s, false)) return false; if (!b || s.aller(b.x, b.z, .26, .12)) { e.ph = 1; e.t = 0; } return e.t > 24; } if (e.t < 13) { var c = coucherQ(s, true); s.curieux = 0; s.regLb = 0; if (!c && s.flanc < .05) return false; if (e.f == null) e.f = e.t; var t = e.t - e.f; s.flancB = lisse(0, 1, t) * (.62 + .22 * Math.sin(t * 2 * PI * .38)); s.fermeBut = .55; if (Math.floor(t / 1.3) !== e.k) { e.k = Math.floor(t / 1.3); s.monde.poussiere(s.p.x, s.p.z, .5, s); bruit(s, e.k % 2 ? 'grogne' : 'boue', .6); } s.besoins.toilette = 0; return false; } s.flancB = 0; s.fermeBut = 0; if (s.flanc > .06) return false; return coucherQ(s, false); }, fin: function (s) { s.flancB = 0; s.fermeBut = 0; } },
    grogner: { tick: function (s) { var t = s.et.t; s.vBut = 0; if (!coucherQ(s, false)) { s.et.t = 0; return false; } s.curieux = .6; s.museauB = .07; var i = Math.floor(t / .62); if (i !== s.et.i && i < 5) { s.et.i = i; bruit(s, 'grogne', .8); } s.becBut = t % .62 < .22 ? .06 : 0; s.nkB = -.05; return t > 3.4; }, fin: function (s) { s.museauB = 0; s.becBut = 0; s.nkB = 0; } },
    dormir: { tick: function (s, dt) { s.vBut = 0; s.curieux = 0; s.regLb = 0; var c = coucherQ(s, true); if (c) { if (s.cabri) { s.nkB = .55; s.regTb = .30; } else s.flancB = s.leader ? .55 : 1; s.fermeBut = 1; } s.besoins.sommeil = Math.max(0, s.besoins.sommeil - dt * .1); if (s.monde.nuit < .4 && s.et.t > 14) { s.flancB = 0; s.fermeBut = 0; s.nkB = 0; s.regTb = 0; return s.flanc < .06; } return false; }, fin: function (s) { s.fermeBut = 0; s.nkB = 0; s.flancB = 0; } },
    suivre: { tick: function (s) { if (!coucherQ(s, false)) { s.vBut = 0; return false; } var l = s.leader; if (!l) return true; var f = sens(l), c = s.rang % 2 ? -1 : 1, z = -(l.ana.long[0] * .25 + s.rang * s.h * .35), x = c * (l.ana.rayon + s.ana.rayon) * 1.25, tx = l.p.x + f[0] * z + f[1] * x, tz = l.p.z + f[1] * z - f[0] * x, D = Math.hypot(tx - s.p.x, tz - s.p.z); s.curieux = .5; s.vite = D > .8 ? 1 : 0; s.aller(tx, tz, borne(.24 + D * .6, .24, .95), .16); if (D > 1.1 && !s.et.c) { s.et.c = 1; bruit(s, 'appelle', .8); } return s.et.t > 5 && D < .6; }, fin: function (s) { s.vite = 0; } },
    abriter: { tick: function (s) { return SAB.dormir.tick(s, 1 / 60) || false; }, fin: function (s) { SAB.dormir.fin(s); } }, couvrir: { tick: function (s) { return SAB.dormir.tick(s, 1 / 60); }, fin: function (s) { SAB.dormir.fin(s); } }
  };
  function regle(s, n) { return s.sabot && SAB[n] || COMP[n]; }
  /* Le visiteur qui approche, la nuit qui tombe : ce qui coupe court à tout le reste. */
  function penser(s, dt) {
    var M = s.monde, V = M.visiteur, b = s.besoins; if (s.enMarche && s.petits) { s.traceP = s.traceP || []; var L = s.traceP, q = L[L.length - 1]; if (!q || Math.hypot(q[0] - s.p.x, q[1] - s.p.z) > .03) { L.push([s.p.x, s.p.z]); if (L.length > 90) L.shift(); } }
    if (s.impose || s.vol) return; if (V && V.actif) { var d = Math.hypot(V.x - s.p.x, V.z - s.p.z), R = (s.fiche.alerte || 1.3); if (d < R && s.etage == null) { b.peur = 1; if (s_sait(s, 'siffler')) { if (s.comp !== 'siffler') s.nouvelle('siffler'); } else if (d < R * .62 && s.comp !== 'fuir') s.nouvelle('fuir'); else if (s.comp !== 'fuir' && s.comp !== 'guetter') s.nouvelle('guetter'); return; } }
    if (M.nuit > .55 && !/percher|dormir|abriter|couvrir/.test(s.comp)) { if (s.leader) s.nouvelle('abriter'); else if (s_sait(s, 'percher') && s.etage == null && M.perchoirs.length && !s.petits) s.nouvelle('percher'); else s.nouvelle(s.petits ? 'couvrir' : 'dormir'); }
    if (M.nuit < .35 && s.etage != null && !/descendre|dormir/.test(s.comp) && s.fiche.id !== 'pigeon') s.nouvelle('descendre');
    if (s.leader && !/suivre|abriter|fuir|teter/.test(s.comp) && Math.hypot(s.leader.p.x - s.p.x, s.leader.p.z - s.p.z) > (s.sabot ? 1.5 : .75)) s.nouvelle('suivre');
  }
  /* Choix suivant : le besoin le plus fort, puis les habitudes de l'espèce, prises à tour de rôle dans l'ordre du nombre d'or. */
  function choisir(s) {
    var b = s.besoins, M = s.monde, l = []; s.nb = (s.nb || 0) + 1; if (M.nuit > .55) { s.nouvelle(s.etage != null || !s_sait(s, 'percher') || s.petits || s.leader ? (s.petits ? 'couvrir' : s.leader ? 'abriter' : 'dormir') : 'percher'); return; } if (s.etage != null) { s.nouvelle(s.fiche.id === 'pigeon' && s.nb % 2 ? 'roucouler' : 'descendre'); return; }
    if (b.faim > .55 && s_sait(s, 'picorer') && grainProche(s, 5)) { s.nouvelle('picorer'); return; } if (s.sabot && b.faim > .5) { if (s.leader && s_sait(s, 'teter')) { s.nouvelle('teter'); return; } if (s_sait(s, 'feuilles') && (M.branches || []).length && s.nb % 3 === 0) { s.nouvelle('feuilles'); return; } if (s_sait(s, 'fouir')) { s.nouvelle('fouir'); return; } } if (s.sabot && b.toilette > .7) { s.nouvelle(s_sait(s, 'vautrer') && (M.boues || []).length ? 'vautrer' : 'repos'); return; } if (b.faim > .6 && s_sait(s, 'brouter')) { s.nouvelle('brouter'); return; } if (b.soif > .75 && M.eaux.length) { s.nouvelle(s_sait(s, 'barboter') && s.nb % 2 ? 'barboter' : s_sait(s, 'boire') ? 'boire' : 'flaner'); return; } if (b.toilette > .7) { s.nouvelle(s_sait(s, 'poussiere') && s.nb % 3 === 0 ? 'poussiere' : s_sait(s, 'toilette') ? 'toilette' : s_sait(s, 'lisser') ? 'lisser' : 'repos'); return; }
    s.fiche.comportements.forEach(function (c) { if (!c.pour || c.pour.indexOf(s.id) >= 0) if (!/dormir|fuir|guetter|percher|descendre|boire|couver|abriter|siffler|teter|feuilles|vautrer/.test(c.id)) l.push(c.id); }); if (s.nb % 2) { s.nouvelle('flaner'); return; } s.nouvelle(l.length ? l[Math.floor(s.r() * l.length)] : 'repos');
  }

  /* ================================================================ la kour */
  /* Deux corps ne se traversent pas : ils s'écartent d'un pas de côté, la plus légère cède le plus (partage selon les masses). Les petits restent collés à leur mère. */
  /* Une bête longue n'est pas un disque : on compare les segments qui vont de la croupe à la tête. */
  function segment(a) { var L = a.ana.long, k = a.taille, r = a.ana.rayon * k, s = Math.sin(a.cap), c = Math.cos(a.cap), h = L[0] * k * .92 - r * .4, b = L[1] * k + r * .8; if (h < b) h = b = (h + b) / 2; return [a.p.x + s * b, a.p.z + c * b, a.p.x + s * h, a.p.z + c * h, r]; }
  function ecarterQ(a, b, dt) {
    var A = segment(a), B = segment(b), i, j, x, z, y, d, m = null; for (i = 0; i <= 5; i++) for (j = 0; j <= 5; j++) { x = mel(B[0], B[2], j / 5) - mel(A[0], A[2], i / 5); z = mel(B[1], B[3], j / 5) - mel(A[1], A[3], i / 5); d = Math.hypot(x, z); if (!m || d < m.d) m = { d: d, x: x, z: z }; }
    var r = (A[4] + B[4]) * 1.04; if (m.d >= r) return; y = b.ana.m / (a.ana.m + b.ana.m); if (a.couche > .3) y = 0; if (b.couche > .3) y = 1; d = Math.max(m.d, 1e-4); x = Math.min(r - m.d, (.6 + 2.5 * (r - m.d) / r) * dt); a.p.x -= m.x / d * x * y; a.p.z -= m.z / d * x * y; b.p.x += m.x / d * x * (1 - y); b.p.z += m.z / d * x * (1 - y);
  }
  function ecarter(M, dt) {
    var A = M.animaux, i, j, a, b, dx, dz, d, r, w, k; for (i = 0; i < A.length; i++) { a = A[i]; if (a.vol || a.etage != null) continue; for (j = i + 1; j < A.length; j++) { b = A[j]; if (b.vol || b.etage != null || (a.leader === b || b.leader === a) && !(a.sabot && !a.traverse && !b.traverse) || a.traverse === b || b.traverse === a) continue; if (a.sabot || b.sabot) { ecarterQ(a, b, dt); continue; }
      dx = b.p.x - a.p.x; dz = b.p.z - a.p.z; d = Math.hypot(dx, dz) || 1e-4; r = (a.ana.rayon * a.taille + b.ana.rayon * b.taille) * 1.06; if (d >= r) continue; w = b.ana.m / (a.ana.m + b.ana.m); k = Math.min(r - d, (.5 + 2 * (r - d) / r) * dt); a.p.x -= dx / d * k * w; a.p.z -= dz / d * k * w; b.p.x += dx / d * k * (1 - w); b.p.z += dz / d * k * (1 - w); } }
  }
  function monde(o) {
    T = T || o.THREE; outils(); var M = { animaux: [], grains: [], eaux: o.eaux || [], perchoirs: o.perchoirs || [], nids: o.nids || [], branches: o.branches || [], boues: o.boues || [], obstacles: o.obstacles || [], zone: o.zone || { x: 0, z: 0, r: 3 }, sol: o.sol || function () { return 0; }, nuit: 0, visiteur: null, surBruit: o.surBruit || null, surPoussiere: o.surPoussiere || null, t: 0,
      semer: function (x, z, herbe) { if (M.grains.length > 260) M.grains.shift(); var g = { p: new T.Vector3(x, M.sol(x, z) + .0035, z), a: (M.grains.length * 2 * PI * (1 - OR)) % (2 * PI) }; if (herbe) g.herbe = 1; M.grains.push(g); return g; },
      poignee: function (x, z, n, r) { for (var i = 0; i < (n || 34); i++) { var p = place(i, n || 34, r || .42); M.semer(x + p[0], z + p[1]); } },
      poussiere: function (x, z, f, s) { if (M.surPoussiere) M.surPoussiere(x, z, f, s); },
      ajouter: function (a) { M.animaux.push(a); return a; }, retirer: function (a) { var i = M.animaux.indexOf(a); if (i >= 0) M.animaux.splice(i, 1); if (a.perche) a.perche.pris = null; if (a.objet.parent) a.objet.parent.remove(a.objet); a.mixer.stopAllAction(); a.mats.forEach(function (m) { m.dispose(); }); },
      maj: function (dt, cam, h) { M.t += dt; ecarter(M, dt); for (var i = 0; i < M.animaux.length; i++) { if (cam) M.animaux[i].detail(cam, h || 800); M.animaux[i].maj(dt); } } }; return M;
  }
  function creer(mod, o) { if (!mod || !mod.ana) throw new Error('cotes du squelette absentes : charger anatomie.js'); T = T || o.THREE; o.numero = o.numero || o.monde.animaux.length + 1; var a = new Animal(mod, o); o.monde.ajouter(a); if (o.leader) { o.leader.petits = (o.leader.petits || 0) + 1; } a.maj(1 / 60); return a; }

  var API = { version: '1.2', allure: allure, vitesse: vitesse, hanche: hanche, patte: patte, tenue: tenue, battement: battement, pendule: pendule, allureQ: allureQ, patteAv: patteAv, patteAr: patteAr, abaisser: abaisserQ, segment: segment, plier: plier, pencher: pencher, visee: visee, suite: suite, place: place, inscrire: inscrire, fiche: fiche, liste: function () { return FICHES.slice(); }, valider: valider, anatomie: function (d) { if (d) Object.assign(ANA, d); return ANA; }, charger: charger, creer: creer, monde: monde, comportements: function () { return Object.keys(COMP).concat(Object.keys(SAB).filter(function (k) { return !COMP[k]; })); }, actif: !(global.location && /[?&]bassecour=0/.test(global.location.search)) };
  global.KwFX_BASSE_COUR = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
  /* Ce qu'il faut retenir, inscrit dans la mémoire d'iakwfx. */
  var SAVOIR = { sujet: 'basse-cour', module: 'KwFX_BASSE_COUR', moduleNom: 'kwelafe-fx-basse-cour.js', version: '1.2', date: '2026-12-23',
    resume: 'Les bêtes de la kour réunionnaise (poule, coq, poussin, kanar de Barbarie, zwa, dindon, pintade, pigeon, lapin, cabri péi, cochon) faites dans Blender à leur taille, dont le pas, la tête, le bec et la chair sont calculés.', regles: [
    'La foulée, la durée du pas, la part d\'appui et la montée du corps viennent de la masse et de la hauteur de hanche (Bishop et al. 2018) ; tester le pas sous Node avant de regarder l\'image.',
    'Une vitesse se choisit en vitesse relative (v divisé par la racine de g fois h), jamais au goût : c\'est elle qui se compare d\'une bête à l\'autre.',
    'Le pied posé ne bouge plus jusqu\'au lever ; le balancement de côté est celui d\'un pendule inversé qui passe d\'un pied à l\'autre.',
    'Une volaille tient sa tête immobile dans le monde, puis la pousse d\'un coup, à chaque pas ; la tête reste de niveau quand le corps penche.',
    'Pour picorer, on calcule d\'abord où est le grain, puis l\'angle du corps qui met le sol à portée du cou ; le bec tombe dessus.',
    'Crête, barbillons et morillon sont de petits pendules : leur cadence vient de leur longueur.',
    'La hanche d\'un oiseau est haute, près du dos : le ventre et les plumes cachent la cuisse.',
    'Rien au hasard : places à l\'angle d\'or, choix par la suite du nombre d\'or ; une valeur sans source reste un « repère à valider ».',
    'Une bête à sabots a quatre poses par foulée au pas (postérieur, antérieur du même côté, puis l\'autre côté) et deux au trot, en diagonale ; le sabot posé reste à plat et ne glisse pas.',
    'Le genou de devant reste droit à l\'appui et se plie au lever ; derrière, le grasset et le jarret s\'ouvrent et se ferment ensemble ; l\'omoplate glisse sur les côtes.',
    'Une bête longue n\'est pas un disque : pour qu\'elle ne traverse pas ses voisines, comparer des segments de la croupe à la tête.',
    'Pas de combat de coqs, ni dans un labo, ni dans un jeu.'] };
  API.savoir = SAVOIR; API.regles = function () { return SAVOIR.regles.slice(); }; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
