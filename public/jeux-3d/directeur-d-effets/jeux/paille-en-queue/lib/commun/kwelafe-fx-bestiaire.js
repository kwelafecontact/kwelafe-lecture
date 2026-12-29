/*!
 * KwFX Bestiaire v1.3 : les animaux de La Réunion, vivants (22 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Des animaux modelés dans Blender (os, plumes, écailles, gestes) que ce module fait vivre dans une scène three.js : il choisit ce que
 * l'animal fait (arbre de comportement de KwFX_UNREAL, avec faim, fatigue, peur et curiosité), le déplace (vol, branche, nage), mélange
 * les gestes, pose les pieds sans glisser (cinématique inverse), stabilise la tête et le fait réagir à la personne, à l'heure, à la
 * météo et aux autres animaux. Une espèce = une fiche (KwFX_BESTIAIRE.inscrire) et un fichier GLB.
 *
 *   const B = KwFX_BESTIAIRE;                       // besoin de KwFX_UNREAL (socle du Cœur) et de three.js
 *   const M = B.monde({ THREE, hauteurSol: (x, z) => 0, perches: [{ p: [x, y, z], axe: [1, 0, 0], rayon: .02 }], zone: { c: [0, 0], r: 60, h: 30 } });
 *   const mod = await B.charger({ THREE, GLTFLoader, base: 'jeux/bestiaire-reunion/modeles/' }, 'papangue', 'male');
 *   const a = B.creer(mod, { monde: M, SkeletonUtils, graine: 3 });  scene.add(a.objet);
 *   M.maj(dt, camera, hauteurEcran)                 // à chaque image : pensée, déplacement, gestes, niveau de détail de tous les animaux
 *   a.demander('chasse') ; a.demander(null)         // imposer un comportement, ou rendre la main à l'animal
 *   a.etat()                                        // { comportement, besoins, mode, niveau }
 *   M.meteo = { pluie: 0..1, vent: 0..1, orage: false } ; M.heure = 0..24 ; M.visiteur = { p: Vector3, v: 0..5 } ou null ; M.bruit([x, y, z], force)
 *   const S = B.sons({ base: 'jeux/bestiaire-reunion/sons/', monde: M }) ; S.lancer() // après un toucher ; S.maj(camera, dt) à chaque image
 *   B.battement({ masse, envergure, surface, rho }) // Pennycuick 1996, en battements par seconde (« repère calculé »)
 *
 * Unités : le mètre et la seconde, à la taille réelle. Avant de l'animal = +Z, gauche = +X, haut = +Y.
 * Honnêteté : mouvements écrits d'après des photos, des vidéos d'espèces proches et des valeurs publiées (voir les fiches) ; ce n'est pas
 * une simulation d'aérodynamique ni d'hydrodynamique. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_BESTIAIRE) return;
  var VERSION = '1.5', FICHES = [], T = null, G = 9.81, PI = Math.PI;
  var STATUTS = { endemique: 'endémique', indigene: 'indigène', migrateur: 'migrateur', introduit: 'introduit' };
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mel(a, b, t) { return a + (b - a) * t; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a || 1e-9), 0, 1); return t * t * (3 - 2 * t); }
  function vers(v, but, demi, dt) { return but + (v - but) * Math.pow(.5, dt / Math.max(demi, 1e-4)); }          // rapprochement exponentiel
  function angle(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function hasard(g) { var a = g | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function U() { return global.KwFX_UNREAL; }

  /* ------------------------------------------------------------ fiches */
  function inscrire(l) { (l || []).forEach(function (f) { var i = FICHES.findIndex(function (x) { return x.id === f.id; }); if (i >= 0) FICHES[i] = f; else FICHES.push(f); }); return FICHES.length; }
  function liste() { return FICHES.slice(); }
  function fiche(id) { return FICHES.find(function (f) { return f.id === id; }) || null; }
  /* Une fiche n'est complète que si le statut est réunionnais, chaque valeur marquée, et six comportements sourcés dont un propre à l'espèce. */
  function valider(f) {
    var m = []; if (!f) return { ok: false, manques: ['fiche absente'] };
    ['id', 'nom', 'sci', 'moteur'].forEach(function (k) { if (!f[k]) m.push(k); });
    if (!STATUTS[f.statut]) m.push('statut (endemique, indigene, migrateur ou introduit)');
    if (!(f.presence && f.presence.source)) m.push('source réunionnaise de présence');
    (f.mesures || []).forEach(function (x) { if (['source', 'repere', 'calcul'].indexOf(x.p) < 0) m.push('niveau de preuve : ' + x.nom); if (x.p === 'source' && !x.src) m.push('source manquante : ' + x.nom); });
    var c = f.comportements || []; if (c.filter(function (x) { return x.p !== 'repere'; }).length < 6) m.push('six comportements sourcés au moins'); if (!c.some(function (x) { return x.propre; })) m.push('un comportement propre à l\'espèce');
    c.forEach(function (x) { if (!x.src) m.push('source du comportement : ' + x.nom); if (x.p && x.p !== 'source' && x.p !== 'repere') m.push('niveau de preuve : ' + x.nom); });
    if (!(f.variantes || []).length) m.push('variantes'); if (!(f.references >= 6)) m.push('six photos de référence au moins');
    return { ok: !m.length, manques: m };
  }
  function battement(o) { return Math.pow(o.masse, 3 / 8) * Math.sqrt(G) * Math.pow(o.envergure, -23 / 24) * Math.pow(o.surface, -1 / 3) * Math.pow(o.rho || 1.225, -3 / 8); }

  /* ------------------------------------------------------------ chargement */
  var LOTS = {}; function lot(u) { if (!u) return Promise.resolve(null); return LOTS[u] = LOTS[u] || fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function lireGLB(o, url) {
    return new Promise(function (ok, ko) {
      var L = new o.GLTFLoader(), rate = function (e) { ko(new Error('chargement impossible : ' + url + ' (' + (e && e.message || e) + ')')); };
      var texte = function (b64) { var b = atob(b64), n = b.length, t = new Uint8Array(n); for (var i = 0; i < n; i++) t[i] = b.charCodeAt(i); if (t[0] !== 31 || t[1] !== 139) { new o.GLTFLoader().parse(t.buffer, '', ok, rate); return; }          // sinon le modèle a été compressé (gzip) par outils/directeur-paquet.cjs
        new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (a) { new o.GLTFLoader().parse(a, '', ok, rate); }).catch(rate); };
      /* là où les .glb ne sont pas servis (artefact), les modèles existent en texte, rangés à plusieurs par lot : modeles/lots.json dit où ; sinon <fichier>.glb.json */
      var m = /^(.*modeles\/)(.+)\.glb$/.exec(url), repli = function (e) { return lot(m && m[1] + 'lots.json').then(function (x) { if (!x || !x[m[2]]) throw e; return lot(m[1] + x[m[2]]).then(function (y) { if (!y || !y[m[2]]) throw e; texte(y[m[2]]); }); }).catch(function () { return fetch(url + '.json').then(function (r) { if (!r.ok) throw e; return r.json(); }).then(function (j) { texte(j.glb); }); }).catch(rate); };
      if (LOTS.directs === false) { repli(new Error(url)); return; }
      L.load(url, ok, undefined, function (e) { if (m) lot(m[1] + 'lots.json').then(function (x) { if (x) LOTS.directs = false; }); repli(e); });
    });
  }
  function charger(o, id, variante) {
    T = T || o.THREE; var f = fiche(id); if (!f) return Promise.reject(new Error('espèce inconnue : ' + id));
    var v = f.variantes.find(function (x) { return x.id === variante; }) || f.variantes[0], base = o.base || 'modeles/';
    return Promise.all([lireGLB(o, base + v.fichier + '.glb'), v.vif ? new Promise(function (ok) { new T.TextureLoader().load(base + v.vif, function (t) { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; ok(t); }, undefined, function () { ok(null); }); }) : null]).then(function (r) {
      return { fiche: f, variante: v, gltf: r[0], vif: r[1], infos: f.gestes || {} };
    });
  }

  /* ------------------------------------------------------------ matières vivantes : plume et membrane à contre-jour, couleurs qui changent, reflets de l'eau */
  function vivifier(mat, a) {
    var tr = mat.name === 'plumes' ? .55 : (mat.userData.translucide || 0), vif = a.modele.vif, u = a.uniformes; mat.side = mat.userData.translucide ? T.DoubleSide : T.FrontSide; if (mat.name === 'plumes') { mat.alphaTest = .5; mat.transparent = false; }
    if (mat.name === 'oeil') { mat.roughness = .08; mat.envMapIntensity = 1.4; return; }
    mat.onBeforeCompile = function (s) {
      s.uniforms.kwVif = u.vif; s.uniforms.kwPale = u.pale; s.uniforms.kwSombre = u.sombre; s.uniforms.kwEau = u.eau; s.uniforms.kwT = u.t; if (vif) s.uniforms.kwCarteVif = { value: vif };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 kwMonde;').replace('#include <project_vertex>', '#include <project_vertex>\nkwMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      var f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 kwMonde; uniform float kwVif, kwPale, kwSombre, kwEau, kwT;' + (vif ? 'uniform sampler2D kwCarteVif;' : '') +
        '\nfloat kwCaus(vec2 p){ vec2 q = p * 2.1; float c = 0.0; for (int i = 0; i < 3; i++) { float f = float(i); q += vec2(sin(q.y * 1.7 + kwT * .9 + f), cos(q.x * 1.5 - kwT * .8 + f * 2.)) * .55; c += 1.0 / (1.0 + 26.0 * abs(sin(q.x + f) * cos(q.y - f))); } return c * .62; }');
      if (vif) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n{ vec4 v2 = texture2D(kwCarteVif, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, v2.rgb, kwVif); }');
      f = f.replace('#include <color_fragment>', '#include <color_fragment>\n{ float g = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(g), diffuseColor.rgb, .55) * 1.25 + .06, kwPale); diffuseColor.rgb *= 1.0 - .55 * kwSombre; }');
      f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ DirectionalLight kl = directionalLights[0];' + (tr ? ' float kb = max(0.0, dot(-normal, kl.direction)); reflectedLight.directDiffuse += kb * ' + tr.toFixed(2) + ' * kl.color * diffuseColor.rgb * RECIPROCAL_PI;' : '') + ' if (kwEau > 0.0) { vec3 nw = inverseTransformDirection(normal, viewMatrix); reflectedLight.directDiffuse += kwEau * max(0.0, nw.y * .8 + .2) * kwCaus(kwMonde.xz) * kl.color * diffuseColor.rgb * RECIPROCAL_PI * 1.6; } }\n#endif');
      s.fragmentShader = f;
    };
    mat.customProgramCacheKey = function () { return 'kwbest' + tr + (vif ? 'v' : ''); };
  }

  /* ------------------------------------------------------------ outils d'os */
  var _q1, _q2, _q3, _v1, _v2, _v3, _v4, _v5, _v6, _m1;
  function outils() { if (_q1) return; _q1 = new T.Quaternion(); _q2 = new T.Quaternion(); _q3 = new T.Quaternion(); _v1 = new T.Vector3(); _v2 = new T.Vector3(); _v3 = new T.Vector3(); _v4 = new T.Vector3(); _v5 = new T.Vector3(); _v6 = new T.Vector3(); _m1 = new T.Matrix4(); }
  function posM(o, v) { return v.setFromMatrixPosition(o.matrixWorld); }
  function rotM(o, q) { _m1.extractRotation(o.matrixWorld); return q.setFromRotationMatrix(_m1); }
  function tournerMonde(b, q) { rotM(b.parent, _q3); b.quaternion.premultiply(_q3).premultiply(q).premultiply(_q3.invert()); b.updateWorldMatrix(false, true); }          // q : rotation dans le monde
  /* IK à deux os : a, b, c = os supérieur, inférieur, bout ; but (monde) ; orient : orientation voulue du bout (monde) */
  function ik(a, b, c, but, orient) {
    posM(a, _v1); posM(b, _v2); posM(c, _v3); var l1 = _v1.distanceTo(_v2), l2 = _v2.distanceTo(_v3), d = borne(_v1.distanceTo(but), Math.abs(l1 - l2) * 1.02 + 1e-6, (l1 + l2) * .9985);
    var ac = _v4.copy(_v3).sub(_v1), n = _v5.copy(_v2).sub(_v1).cross(ac); if (n.lengthSq() < 1e-14) n.set(1, 0, 0).applyQuaternion(rotM(a, _q1)); n.normalize();
    var cb0 = borne((l1 * l1 + l2 * l2 - ac.lengthSq()) / (2 * l1 * l2), -1, 1), cb1 = borne((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1), da = Math.acos(cb1) - Math.acos(cb0);          // angle au genou
    tournerMonde(b, _q2.setFromAxisAngle(n, -da)); posM(c, _v3); _v4.copy(_v3).sub(_v1).normalize(); _v5.copy(but).sub(_v1).normalize(); tournerMonde(a, _q2.setFromUnitVectors(_v4, _v5));
    if (orient) { rotM(c.parent, _q3).invert(); c.quaternion.copy(_q3).multiply(orient); c.updateWorldMatrix(false, true); }
    posM(c, _v3); return _v3.distanceTo(but);
  }

  /* Un coude ou un genou qui descendrait trop près du support tourne vers l'extérieur autour de la ligne épaule-pied, juste assez ; l : { t : tour gardé d'une image à l'autre } */
  function ecarterCoude(a, b, c, orient, n, dehors, sol, min, l, dt) {
    var A = posM(a, new T.Vector3()), E = posM(b, new T.Vector3()), u = posM(c, new T.Vector3()).sub(A).normalize(), e = E.clone().sub(A), h0 = A.dot(n) - sol + e.dot(u) * u.dot(n); e.addScaledVector(u, -e.dot(u)); var f = u.clone().cross(e), sg = f.dot(dehors) < 0 ? -1 : 1, en = e.dot(n), fn = f.dot(n) * sg, but = 0, i;
    for (i = 0; i < 25; i++) { but = i * .05; if (h0 + en * Math.cos(but) + fn * Math.sin(but) >= min) break; }
    l.t = l.t == null ? but : vers(l.t, but, .06, dt); if (l.t > .002) { tournerMonde(a, _q2.setFromAxisAngle(u, l.t * sg)); if (orient) { rotM(c.parent, _q3).invert(); c.quaternion.copy(_q3).multiply(orient); c.updateWorldMatrix(false, true); } } return l.t;
  }

  /* ============================================================ l'animal */
  var VTETE = 12;          // vitesse la plus grande d'un coup de tête, en radians par seconde (repère)
  function Animal(mod, o) {
    outils(); var s = this, f = mod.fiche, r = hasard((o.graine || 1) * 7919 + 13); s.modele = mod; s.fiche = f; s.variante = mod.variante; s.r = r; s.monde = o.monde; s.nom = o.nom || mod.variante.nom || f.nom; s.k = mod.variante.k || 1;
    s.uniformes = { vif: { value: 0 }, pale: { value: 0 }, sombre: { value: 0 }, eau: { value: o.eau || 0 }, t: { value: 0 } };
    s.objet = new T.Group(); s.objet.name = mod.variante.fichier; s.objet.rotation.order = 'YXZ'; var sc = o.SkeletonUtils ? o.SkeletonUtils.clone(mod.gltf.scene) : mod.gltf.scene; s.corps = new T.Group(); s.corps.add(sc); s.objet.add(s.corps);
    s.taille = 1 + (r() - .5) * 2 * (f.ecart || .035); s.objet.scale.setScalar(s.taille); var te = 1 + (r() - .5) * .14, ch = (r() - .5) * .05;          // légère différence d'un individu à l'autre
    s.os = {}; s.niveaux = {}; s.mats = []; var vus = {};
    sc.traverse(function (x) {
      if (x.isBone) s.os[x.name] = x;
      if (x.isMesh) {
        x.castShadow = true; x.receiveShadow = false; x.frustumCulled = false; var n = x; while (n && !/^(haut|moyen|loin)/.test(n.name)) n = n.parent; n = n ? /^(haut|moyen|loin)/.exec(n.name)[1] : 'haut'; (s.niveaux[n] = s.niveaux[n] || []).push(x);
        x.material = [].concat(x.material).map(function (m) { if (!vus[m.name]) { var c = m.clone(); c.name = m.name; if (c.map) c.map.anisotropy = 8; if (m.name !== 'oeil') c.color.setRGB(te + ch, te, te - ch); vivifier(c, s); vus[m.name] = c; s.mats.push(c); } return vus[m.name]; }); if (x.material.length === 1) x.material = x.material[0];
      }
    });
    s.repos = {}; Object.keys(s.os).forEach(function (n) { s.repos[n] = { q: s.os[n].quaternion.clone(), p: s.os[n].position.clone(), s: s.os[n].scale.clone() }; });
    s.mixer = new T.AnimationMixer(sc); s.clips = {}; s.actions = {}; mod.gltf.animations.forEach(function (c) { s.clips[c.name] = c; });
    s.poids = {}; s.p = new T.Vector3(); s.v = new T.Vector3(); s.cap = o.cap || 0; s.tangage = 0; s.roulis = 0; s.t = r() * 50; s.niveau = null; s.saute = 0;
    s.besoins = { faim: .25 + .4 * r(), fatigue: .2 + .3 * r(), peur: 0, curiosite: .3 + .4 * r() }; s.impose = null; s.courant = null; s.et = {}; s.regardBut = null; s.regL = 0; s.regT = 0; s.cligne = 0; s.cligneT = 1 + 4 * r(); s.geste = null; s.gesteT = 2 + 4 * r();
    s.accelere = o.accelere || 1; s.moteur = o.moteur || f.moteur; s.compId = o.comportement || f.comportement || f.id; MOTEURS[s.moteur].creer(s, o); if (s.monde.contacts && !s.contact) s.monde.contacts.mesurer(s); s.arbre = arbreDe(s); s.nb = 0; s.choisirNiveau('haut');
    if (global.KwFX_FINESSE && o.finesse !== false) try { global.KwFX_FINESSE.habiller(s, T, o.finesse); } catch (e) { s.finesse = null; if (global.console) console.error('KwFX_FINESSE', e); }          // pelage, relief fin, souffle, inertie : kwelafe-fx-bestiaire-finesse.js, si la page l'a chargé
  }
  Animal.prototype = {
    action: function (n) { var s = this; if (!s.actions[n]) { if (!s.clips[n]) return null; var a = s.mixer.clipAction(s.clips[n]), vue = s.releverPose(); s.rendrePose(s.brute); a.play(); s.rendrePose(vue); a.setEffectiveWeight(0); s.actions[n] = a; } return s.actions[n]; },          // play() retient la pose du moment comme pose de base : on lui montre celle de l'animation, pas celle que finir() a tournée
    /* La pose « brute » : celle que l'animation seule vient de donner, avant ce que finir() y ajoute (tête qui regarde, pattes au sol, queue).
     * three.js ne réécrit un os que si l'animation a changé sa valeur : sur une pose fixe (affût, arrêt), l'ajout de cette image s'additionnait à celui de la précédente et la tête tournait sans fin.
     * On rend donc la pose brute à chaque os avant de faire avancer l'animation, puis on la relève. */
    releverPose: function (t) { var s = this, L = s.osListe = s.osListe || Object.keys(s.os).map(function (n) { return s.os[n]; }), i, o, j = 0; t = t || new Float64Array(L.length * 10); for (i = 0; i < L.length; i++) { o = L[i]; t[j++] = o.position.x; t[j++] = o.position.y; t[j++] = o.position.z; t[j++] = o.quaternion.x; t[j++] = o.quaternion.y; t[j++] = o.quaternion.z; t[j++] = o.quaternion.w; t[j++] = o.scale.x; t[j++] = o.scale.y; t[j++] = o.scale.z; } return t; },
    rendrePose: function (t) { if (!t) return; for (var L = this.osListe, i = 0, j = 0, o; i < L.length; i++, j += 10) { o = L[i]; o.position.set(t[j], t[j + 1], t[j + 2]); o.quaternion.set(t[j + 3], t[j + 4], t[j + 5], t[j + 6]); o.scale.set(t[j + 7], t[j + 8], t[j + 9]); } },
    /* Poids voulus : { battement: .7, plane: .3 }. Le reste s'efface. */
    melanger: function (w, demi, dt) { var s = this, tot = 0, k; for (k in w) { s.action(k); if (s.poids[k] == null) s.poids[k] = 0; } for (k in s.poids) { s.poids[k] = vers(s.poids[k], w[k] || 0, demi, dt); if (s.poids[k] < .002) s.poids[k] = 0; tot += s.poids[k]; } for (k in s.poids) if (s.actions[k]) s.actions[k].setEffectiveWeight(tot ? s.poids[k] / tot : 0); },
    vitesseGeste: function (n, v) { var a = this.action(n); if (a) a.timeScale = v; },
    /* Un geste joué une fois par-dessus la pose. */
    jouer: function (n, v) { var s = this, a = s.action(n); if (!a) return 0; a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; a.reset(); a.play(); a.timeScale = v || 1; s.geste = { n: n, t: 0, d: a.getClip().duration / (v || 1) }; return s.geste.d; },
    choisirNiveau: function (n) { var s = this; if (s.niveau === n) return; s.niveau = n; for (var k in s.niveaux) s.niveaux[k].forEach(function (m) { m.visible = k === n; }); },
    /* Niveau de détail d'après la taille à l'écran, avec une marge pour ne pas hésiter. */
    detail: function (cam, h) { var s = this, d = Math.max(.02, cam.position.distanceTo(s.p)), px = (s.fiche.encombrement * s.k) * h / (2 * d * Math.tan(cam.fov * PI / 360)), n = s.niveau, a = n === 'haut' ? .82 : 1.12, b = n === 'loin' ? 1.12 : .82; s.pixels = px; s.choisirNiveau(px > 230 * a ? 'haut' : px > 70 * b ? 'moyen' : 'loin'); s.saute = px < 22 ? 3 : px < 60 ? 2 : 1; },
    /* Chasser à pied reste rare (« il peut également ») : une fois sur cinq quand la faim vient. */
    goutPied: function () { var s = this; if (!(s.gpT > s.t)) { s.gpT = s.t + 25; s.gp = s.r() < .2; } return s.gp; },
    demander: function (n) { this.impose = n; this.imposeT = 0; if (n) { this.courant = null; } return this; },
    etat: function () { return { etape: this.etape || null, oeufs: this.pondus || 0, comportement: this.courant || 'repos', besoins: Object.assign({}, this.besoins), mode: this.mode, niveau: this.niveau, impose: this.impose }; },
    /* La tête : lacet et tangage lissés, partagés entre les os du cou ; saccades nettes comme chez les oiseaux si demi est court, sans dépasser VTETE.
     * Ce qui passe juste derrière l'animal ne fait pas sauter sa tête d'une épaule à l'autre : elle reste du côté où elle est. */
    tete: function (os, but, max, demi, dt, niveler) {
      var s = this, i, L = 0, Ta = 0; if (but) { var h = s.os[os[os.length - 1]]; posM(h, _v1); _v2.copy(but).sub(_v1); rotM(s.corps, _q1).invert(); _v2.applyQuaternion(_q1); L = Math.atan2(_v2.x, _v2.z); Ta = Math.atan2(_v2.y, Math.hypot(_v2.x, _v2.z)); if (Math.abs(L) > max[0] * 1.5) { L = 0; Ta = 0; } if (Math.abs(L) > 2.75 && L * s.regL < 0) L = -L; L = borne(L, -max[0], max[0]); Ta = borne(Ta, -max[1], max[1]); }
      var pm = VTETE * dt; s.regL += borne(vers(s.regL, L, demi, dt) - s.regL, -pm, pm); s.regT += borne(vers(s.regT, Ta, demi, dt) - s.regT, -pm, pm); s.regR = s.regR || 0; s.regR += borne((niveler || 0) - s.regR, -pm, pm); niveler = s.regR; if (Math.abs(s.regL) + Math.abs(s.regT) + Math.abs(niveler) < 1e-3) return;
      rotM(s.corps, _q1); var hx = new T.Vector3(1, 0, 0).applyQuaternion(_q1), hy = new T.Vector3(0, 1, 0).applyQuaternion(_q1), hz = new T.Vector3(0, 0, 1).applyQuaternion(_q1), n = os.length;
      for (i = 0; i < n; i++) { _q2.setFromAxisAngle(hy, s.regL / n); tournerMonde(s.os[os[i]], _q2); _q2.setFromAxisAngle(hx, -s.regT / n); tournerMonde(s.os[os[i]], _q2); if (niveler) { _q2.setFromAxisAngle(hz, niveler / n); tournerMonde(s.os[os[i]], _q2); } }
    },
    /* Clignement et sommeil. La paupière est toujours recalculée depuis le repos : un geste qui ne l'anime pas la laisserait fermée. */
    paupieres: function (dt, ferme) {
      var s = this, c = s.clips[s.fiche.paupiere || 'dormir']; if (!c || !s.os.paupiere_G) return; if (!s.pf) { s.pf = {}; ['G', 'D'].forEach(function (g) { var t = c.tracks.find(function (x) { return x.name === 'paupiere_' + g + '.quaternion'; }); s.pf[g] = t ? new T.Quaternion().fromArray(t.values, 0) : null; }); }
      s.fermeL = vers(s.fermeL || 0, s.sommeil ? 1 : Math.max(ferme || 0, s.fiche.paupiereRepos || 0), .18, dt); s.cligneT -= dt; if (s.cligneT < 0) { s.cligne = 1; s.cligneT = 2.5 + 5 * s.r(); } if (s.cligne > 0) s.cligne -= dt / .22; var k = Math.max(s.fermeL, s.cligne > 0 ? Math.sin(PI * borne(s.cligne, 0, 1)) : 0); s.ferme = k; ['G', 'D'].forEach(function (g) { if (s.pf[g]) s.os['paupiere_' + g].quaternion.slerpQuaternions(s.repos['paupiere_' + g].q, s.pf[g], k); });
    },
    maj: function (dt) {
      var s = this, M = s.monde; s.t += dt; s.nb++; s.uniformes.t.value += dt; if (dt <= 0) return; percevoir(s, dt); s.impT = (s.impT || 0) + dt; s.ctx = s.ctx || { a: s }; s.ctx.dt = dt; s.arbre.tick(dt);
      if (s.geste) { s.geste.t += dt; if (s.geste.t > s.geste.d) s.geste = null; }
      MOTEURS[s.moteur].maj(s, dt); s.objet.position.copy(s.p); if (s.quat) s.objet.quaternion.copy(s.quat); else s.objet.rotation.set(-s.tangage, s.cap, -s.roulis);
      if (s.saute > 1 && s.nb % s.saute) { s.reste = (s.reste || 0) + dt; return; }          // au loin, on anime une image sur deux ou trois
      s.rendrePose(s.brute); s.mixer.update(dt + (s.reste || 0)); s.brute = s.releverPose(s.brute); s.reste = 0; s.objet.updateMatrixWorld(true); MOTEURS[s.moteur].finir(s, dt); if (M.contacts) M.contacts.finir(s, dt); if (s.finesse) s.finesse.maj(dt); bruiter(s, dt);
    },
    /* Le vrai squelette, porté par les mêmes articulations que la peau : mode « peau », « rayons » (on voit au travers) ou « os ». gltf : modeles/os/<fichier>.glb, chargé à la demande (KwFX_BESTIAIRE.squelette). */
    montrerOs: function (mode, gltf) {
      var s = this, F = s.finesse; if (gltf && !s.osVrais) { s.osVrais = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (x) {
        if (!x.isSkinnedMesh) return; var manque = x.skeleton.bones.filter(function (b) { return !s.os[b.name]; }); if (manque.length) throw new Error('squelette : articulation absente du modèle, ' + manque[0].name);
        var m = new T.SkinnedMesh(x.geometry, x.material.clone()); m.name = 'os'; m.material.name = 'os'; if (m.material.emissive) m.material.emissive.setRGB(.045, .040, .030); m.bind(new T.Skeleton(x.skeleton.bones.map(function (b) { return s.os[b.name]; }), x.skeleton.boneInverses), x.bindMatrix); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; s.corps.add(m); s.osVrais.push(m); }); }
      if (mode !== 'peau' && !s.osVrais) return false; s.vueOs = mode; if (s.osVrais) s.osVrais.forEach(function (m) { m.visible = mode !== 'peau'; });
      s.mats.concat(F ? F.mats || [] : []).forEach(function (m) { var d = m.userData; if (!d.kwPeau) d.kwPeau = { o: m.opacity, t: m.transparent, z: m.depthWrite }; var c = s.mats.indexOf(m) >= 0 && m.name !== 'plumes', ray = mode === 'rayons' && c; m.visible = mode === 'peau' || ray; m.opacity = ray ? (m.name === 'oeil' ? .45 : .30) : d.kwPeau.o; m.transparent = ray || d.kwPeau.t; m.depthWrite = ray ? false : d.kwPeau.z; m.needsUpdate = true; }); return true;
    },
    liberer: function () { var s = this; if (s.osVrais) s.osVrais.forEach(function (m) { m.material.dispose(); m.skeleton.dispose(); }); s.mixer.stopAllAction(); s.mats.forEach(function (m) { m.dispose(); }); if (s.finesse) s.finesse.liberer(); if (s.objet.parent) s.objet.parent.remove(s.objet); }
  };

  /* ------------------------------------------------------------ ce que l'animal perçoit */
  function percevoir(s, dt) {
    var M = s.monde, b = s.besoins, f = s.fiche.sens || {}, k = s.accelere; b.faim = borne(b.faim + dt * k * (f.faim || .0006), 0, 1); b.fatigue = borne(b.fatigue + dt * k * (s.actif ? (f.fatigue || .0005) : -(f.repos || .0015)), 0, 1); b.curiosite = borne(b.curiosite + dt * k * (f.curiosite || .0006), 0, 1); b.peur = vers(b.peur, 0, f.oubli || 3, dt);
    var v = M.visiteur; s.visD = Infinity; if (v) { s.visD = v.p.distanceTo(s.p); var al = f.alerte || 8, p = lisse(al, al * .25, s.visD) * (1 + (v.v || 0) * .5); if (p > b.peur) b.peur = borne(vers(b.peur, p, .25, dt), 0, 1); }
    M.sons.forEach(function (x) { if (x.t > .1) return; var d = x.p.distanceTo(s.p); b.peur = borne(b.peur + x.f * lisse((f.alerte || 8) * 2.5, 0, d) * .5, 0, 1); });
    s.nuit = M.nuit(); s.pluie = M.meteo.pluie || 0;
  }

  /* ============================================================ moteur 1 : les oiseaux */
  var COU = ['cou1', 'cou2', 'tete'];
  var OISEAU = {
    creer: function (s, o) {
      var f = s.fiche.vol; s.mode = 'vol'; s.actif = true; s.p.set(0, 12, 0); if (o.position) s.p.fromArray(o.position); s.allure = f.vitesse; s.bat = 0; s.batT = 0; s.rafale = 1; s.but = s.p.clone().add(new T.Vector3(10, 0, 10)); s.vBut = f.vitesse; s.vy = 0; s.wF = 0; s.wP = 0; s.wS = 0; s.pend = 0; s.rBut = 0; s.rV = 0; s.lac = 0; s.queueE = 1; s.freq = f.battement * Math.pow(s.taille, -.9);
      // place des pieds sous l'origine, quand l'oiseau est posé (relevée sur le geste « repos »)
      s.melanger({ repos: 1 }, 1e-4, 1); s.mixer.update(0); s.objet.updateMatrixWorld(true); s.pied = posM(s.os.d1_G, new T.Vector3()).add(posM(s.os.d1_D, new T.Vector3())).multiplyScalar(.5); s.ecartP = posM(s.os.d1_G, _v1).x - s.pied.x; if (s.clips.debout) SOL.mesurer(s); var Se = s.action('serres'); if (Se) { s.melanger({ serres: 1 }, 1e-4, 1); Se.time = Se.getClip().duration * .62; Se.paused = true; s.mixer.update(0); s.objet.updateMatrixWorld(true); s.piedVol = s.objet.position.y - posM(s.os.d2_G || s.os.d1_G, _v1).y; Se.paused = false; } else s.piedVol = .2 * s.k; s.melanger({ plane: 1 }, 1e-4, 1);
    },
    /* D'une branche à la voisine : un bond battu, sans prendre son vol. */
    bondLibre: function (s, pe) { if (!s.contact) return true; var q = pe.p, d = Math.hypot(q[0] - s.p.x, q[1] - s.p.y, q[2] - s.p.z), t = Math.atan2(q[0] - s.p.x, q[2] - s.p.z), cap = capPose(s, pe, t), D = Math.max(.30, .16 + d / (s.fiche.vol.vitesse * .55)), v = d / D, fin = OISEAU.placePosee(s, pe, cap); return s.monde.contacts.courbe(s, { a: s.p, va: new T.Vector3(Math.sin(t) * v * .8, .7 + (fin.y - s.p.y) / D * .8, Math.cos(t) * v * .8), b: fin, d: D }, [Math.sin(cap) * .6, s.fiche.vol.remonte || 1.1, Math.cos(cap) * .6]); },
    bondir: function (s, pe) {
      var f = s.fiche.vol, q = pe.p, d = Math.hypot(q[0] - s.p.x, q[1] - s.p.y, q[2] - s.p.z), t = Math.atan2(q[0] - s.p.x, q[2] - s.p.z), cap = capPose(s, pe, t), fin = OISEAU.placePosee(s, pe, cap), D = Math.max(.30, .16 + d / (f.vitesse * .55)), b = s.cap + angle(t - s.cap), v = d / D;
      if (s.perche && s.perche.pris === s) s.perche.pris = null; pe.pris = s; s.perche = pe; s.mode = 'approche'; s.apPe = pe; s.apT = 0; s.geste = null; s.posture = null; s.sommeil = false; s.renverse = 0;
      s.ap = { t: 0, a: s.p.clone(), va: new T.Vector3(Math.sin(t) * v * .8, .7 + (fin.y - s.p.y) / D * .8, Math.cos(t) * v * .8), b: fin, cap0: s.cap, bond: b, cap: b + angle(cap - b), d: D };
    },
    /* Se poser : point de perchoir, puis une courbe qui passe sous la branche et remonte (le freinage). */
    poserSur: function (s, pe) { s.perche = pe; s.mode = 'approche'; s.ap = null; },
    placePosee: function (s, pe, cap) { var q = _q1.setFromAxisAngle(_v1.set(0, 1, 0), cap), d = _v2.copy(pe.sol ? s.piedSol : s.pied).applyQuaternion(q); return new T.Vector3(pe.p[0] - d.x, pe.p[1] - d.y + (s.fiche.semelle || .004), pe.p[2] - d.z); },
    frapper: function (s, pr) { var d = Math.hypot(pr.p.x - s.p.x, pr.p.z - s.p.z), c = Math.atan2(pr.p.x - s.p.x, pr.p.z - s.p.z), a = s.action('serres'), L = a ? a.getClip().duration : .8; s.mode = 'frappe'; s.touche = false; s.frappe = { proie: pr, t: 0, a: s.p.clone(), va: s.v.clone(), cap0: s.cap, cap: s.cap + angle(c - s.cap), d: Math.max(.75, 1.75 * d / Math.max(s.allure, 2.5)) }; if (a) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; a.reset(); a.play(); a.timeScale = L * .62 / s.frappe.d; } },
    envol: function (s) { if (s.mode !== 'pose' && s.mode !== 'sol' && s.mode !== 'eau') return; s.duSol = s.mode !== 'pose'; if (s.duSol) { s.posee = s.p.clone(); s.stab = null; } s.mode = 'envol'; s.enT = 0; s.geste = null; },
    maj: function (s, dt) {
      var f = s.fiche.vol, w = {}, e;
      if (s.mode === 'pose') { s.actif = false; s.v.set(0, 0, 0); s.tangage = vers(s.tangage, 0, .08, dt); s.roulis = vers(s.roulis, 0, .08, dt); var po = s.sommeil && s.posture !== 'couche' ? 'dormir' : s.posture && s.clips[s.posture] ? s.posture : 'pose'; w[po] = 1; if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .12, (g.d - g.t) / .14)); w = {}; w[po] = 1 - z; w[g.n] = z; } s.renv = vers(s.renv || 0, s.renverse || 0, .16, dt); if (s.renv > .002 || s.basc) { s.basc = s.renv > .002; s.corps.rotation.x = s.renv * 2.75; s.corps.position.copy(s.pied).sub(_v3.copy(s.pied).applyAxisAngle(_v4.set(1, 0, 0), s.corps.rotation.x)); } s.melanger(w, .035, dt); s.abaisse = vers(s.abaisse || 0, s.posture === 'couche' ? (f.couche || 0) : 0, .12, dt); _v3.copy(s.posee); _v3.y -= s.abaisse; s.p.lerp(_v3, 1 - Math.pow(.5, dt / .05)); return; }
      if (s.basc || s.renv) { s.renv = 0; s.renverse = 0; s.basc = false; s.corps.rotation.x = 0; s.corps.position.set(0, 0, 0); } if (s.mode !== 'sol') s.posture = null;
      s.actif = true;
      if (s.mode === 'sol') { SOL.maj(s, dt); return; }
      if (s.mode === 'eau') { EAU.maj(s, dt); return; }
      if (s.mode === 'envol') {          // accroupi, puis saut et coups d'aile pleins
        s.enT += dt; if (s.contact) { if (s.enT - dt <= 1e-6) s.tourne = s.monde.contacts.partir(s) - s.cap; if (s.tourne && s.enT > .1) { var pas = borne(s.tourne, -11 * dt, 11 * dt); s.cap += pas; s.tourne -= pas; if (Math.abs(s.tourne) < .01) s.tourne = 0; } } if (s.enT < .20) { s.p.copy(s.posee); s.p.y -= .035 * s.k * lisse(0, .18, s.enT); s.melanger(s.duSol ? { debout: 1 } : { pose: 1 }, .05, dt); return; }
        if (s.enT - dt < .20) { s.v.set(Math.sin(s.cap), 0, Math.cos(s.cap)).multiplyScalar(f.vitesse * .30); s.vy = f.saut || 1.7; s.allure = f.vitesse * .32; }
        s.effort = 1; s.vBut = f.vitesse; if (s.enT > 1.3) s.mode = 'vol';
      }
      if (s.mode === 'approche') {
        var pe = s.perche, P = _v5.fromArray(pe.p), d = Math.hypot(P.x - s.p.x, P.z - s.p.z);
        if (!s.ap) {
          s.but.copy(P); s.but.y = P.y + .2; var cache = s.contact && s.apT < 14 && d > .25 ? s.monde.contacts.abord(s, _v3.copy(P), Math.min(f.finale * 1.25, 3.5), dt, s.apRate > 0) : null; if (s.apRate > 0) { s.apRate -= dt; if (cache && cache.distanceTo(s.p) < Math.max(.5, s.allure * .35)) { s.apRate = 0; cache = null; } } if (cache) s.but.copy(cache); s.vBut = mel(f.vitesse * .62, f.vitesse, borne(d / 25, 0, 1));
          var dcap = angle(Math.atan2(P.x - s.p.x, P.z - s.p.z) - s.cap); if (s.apPe !== pe) { s.apPe = pe; s.apT = 0; } s.apT += dt; if (s.contact && !pe.sol && s.apT > 9 && s.apT % 11 > 7 && !(s.nid && s.attend)) { var lg = s.monde.contacts.large(s, pe, Math.max(f.finale * 1.3, 2.5)); s.but.fromArray(lg); s.apLarge = true; _v3.fromArray(lg).sub(s.p); var ql = _v3.length(); if (s.p.distanceTo(P) < 1.4 * f.finale * .6 && ql > .3) { var va = f.vitesse * .30; s.cap += borne(angle(Math.atan2(_v3.x, _v3.z) - s.cap), -5 * dt, 5 * dt); s.p.addScaledVector(_v3.divideScalar(ql), va * dt); s.allure = va; s.vy = _v3.y * va; s.v.copy(_v3).multiplyScalar(va); s.roulis = vers(s.roulis, 0, .12, dt); s.effort = 1; s.vitesseGeste('battement', s.freq * 1.2); s.melanger({ battement: 1 }, .08, dt); if (s.contact.av) s.contact.av.copy(s.p); return; } } else s.apLarge = false;          /* coincé contre la roche ou le tronc : il repart au large et reprend l'arrivée de face */ var la = lisse(f.sautD0 || 1.6, f.sautD0 ? f.sautD0 * 3 : 5, s.apT);          // un oiseau qui tourne sans trouver son angle accepte peu à peu une arrivée plus courbe
          if (!cache && !(s.apLarge && s.apT < 24) && d < f.finale * (1.4 + la) && d > f.finale * .55 * (1 - .6 * la) && Math.abs(dcap) < .5 + 1.2 * la && Math.abs(P.y - s.p.y) < d * (.45 + la)) {
            var cap = pe.sol ? s.cap : capPose(s, pe, s.cap), fin = OISEAU.placePosee(s, pe, cap); s.ap = finale(s, pe, cap, fin, d); if (s.ap) s.apT = s.apEch = 0; else { s.apRate = 1.6; if (s.apT > 11 && !s.nid) { var au = perche(s, false, pe.genre && pe.genre !== 'branche' ? pe.genre : undefined, pe); if (au && au !== pe && (s.apEch = (s.apEch || 0) + 1) < 4) { if (pe.pris === s) pe.pris = null; au.pris = s; s.perche = s.apPe = au; s.apT = 0; } } }
          } else if (d < f.finale * .55 && !s.apLarge) { s.but.set(s.p.x + Math.sin(s.cap) * 14, P.y + 1.5, s.p.z + Math.cos(s.cap) * 14); }
        }
        if (s.ap) {          // finale : courbe d'Hermite, arrivée par en dessous, vitesse presque nulle
          var A = s.ap; A.t += dt; var u = borne(A.t / A.d, 0, 1), u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = 1 - h1, h4 = u3 - u2; _v3.copy(s.p); s.p.set(0, 0, 0).addScaledVector(A.a, h1).addScaledVector(A.va, h2 * A.d).addScaledVector(A.b, h3).addScaledVector(_v4.set(Math.sin(A.cap) * .6, s.perche && s.perche.sol ? -.25 : f.remonte || 1.1, Math.cos(A.cap) * .6), h4 * A.d); if (s.perche && s.perche.sol && s.p.y < A.b.y) s.p.y = A.b.y;
          if (s.contact) s.monde.contacts.sortir(s, .85 * borne(1.1 - u * 1.5, 0, 1), false); s.cap = A.bond != null ? (u < .4 ? mel(A.cap0, A.bond, lisse(0, .3, u)) : mel(A.bond, A.cap, lisse(.55, 1, u))) : mel(A.cap0, A.cap, lisse(.1, .9, u)); s.allure = s.p.distanceTo(_v3) / dt; s.roulis = vers(s.roulis, 0, .12, dt); s.tangage = vers(s.tangage, mel(0, .20, lisse(.2, .6, u)) * (1 - lisse(.8, 1, u)), .06, dt); s.wF = lisse(.18, .5, u); s.wP = lisse(.84, 1, u);
          s.vitesseGeste('freinage', s.freq * 1.12); var wA = { plane: 1 - s.wF, freinage: s.wF * (1 - s.wP) }; if (A.bond != null) { var wb = lisse(.55, .8, u); s.wP = lisse(.9, 1, u); wA = { battement: 1 - wb, freinage: wb * (1 - s.wP) }; } wA[s.perche && s.perche.sol ? 'debout' : 'pose'] = s.wP * 1.4; s.melanger(wA, .035, dt); s.queueE = 1;
          if (u >= 1) { s.mode = 'pose'; s.posee = A.b.clone(); s.ap = null; s.wF = 0; s.cap = angle(s.cap); s.v.set(0, 0, 0); s.gesteT = 1 + 2 * s.r(); s.atterri = s.t; if (s.perche.sol) SOL.arriver(s); } return;
        }
      }
      if (s.mode === 'frappe') {          // l'attaque : une seule courbe, serres en avant, les pieds arrivent sur la proie, puis il remonte
        var F = s.frappe; F.t += dt; var q = borne(F.t / F.d, 0, 1), q2 = q * q, q3 = q2 * q, k1 = 2 * q3 - 3 * q2 + 1, k2 = q3 - 2 * q2 + q, k4 = q3 - q2, B2 = _v2.copy(F.proie.p); B2.y += s.piedVol; _v3.copy(s.p);
        s.p.set(0, 0, 0).addScaledVector(F.a, k1).addScaledVector(F.va, k2 * F.d).addScaledVector(B2, 1 - k1).addScaledVector(_v4.set(Math.sin(F.cap) * 1.5, .2, Math.cos(F.cap) * 1.5), k4 * F.d); s.cap = mel(F.cap0, F.cap, lisse(0, .7, q)); s.allure = Math.max(1.5, Math.hypot(s.p.x - _v3.x, s.p.z - _v3.z) / dt); s.vy = (s.p.y - _v3.y) / dt; s.v.set(Math.sin(s.cap) * s.allure, s.vy, Math.cos(s.cap) * s.allure);
        s.roulis = vers(s.roulis, 0, .10, dt); s.tangage = vers(s.tangage, mel(-.10, .42, lisse(.35, .9, q)), .07, dt); var z1 = lisse(0, .30, q); s.melanger({ battement: .02 + (1 - z1) * .98, serres: z1 }, .05, dt); s.pend = 0; if (q >= 1) { s.mode = 'vol'; s.geste = null; s.vy = 1.4; s.allure = 2.6; s.bat = 1; s.rafale = 1; s.batT = 1.6; s.touche = true; } return;
      }
      // ---- vol : cap par l'inclinaison, montée amortie, coups d'aile par séries puis plané
      var PA = s.monde.paroi, bx = s.but.x, by = s.but.y, bz = s.but.z;
      if (PA && s.p.y < PA.haut + .4) {          // une falaise (face vers +z) : on monte devant elle avant de passer dessus, on se détourne avant de la toucher
        var fz = PA.z(s.p.x, s.p.y), mg = .4 + .8 * s.fiche.encombrement * s.k; if (by > PA.haut - .6 && bz < PA.z(bx, PA.haut) + .5) { bz = fz + 4.5; by = PA.haut + 3; bx = s.p.x + (bx - s.p.x) * .5 + Math.sin(s.t * .4) * 6; }
        else if (s.mode !== 'approche' && bz < fz + mg) bz = fz + mg + 1; if (s.p.z + Math.cos(s.cap) * s.allure * .7 < fz + mg && !(s.mode === 'approche' && Math.hypot(bx - s.p.x, bz - s.p.z) < 6)) { bz = fz + 9; bx = s.p.x + (Math.sin(s.cap) >= 0 ? 7 : -7); }
      }
      if (s.contact && !s.plongee) { var KV = s.monde.contacts.vol(s, _v6.set(bx, by, bz), dt, s.mode === 'approche' ? f.finale * .5 : s.vole_ ? 0 : null); bx = KV.x; by = KV.y; bz = KV.z; }          // un tronc, un rempart, un autre oiseau sur la route : il passe à côté
      var dx = bx - s.p.x, dz = bz - s.p.z, err = angle(Math.atan2(dx, dz) - s.cap), rm = s.penche || f.penche || .75, ro = borne(err * 1.15, -rm, rm), rs = U().ressort.critique(s.roulis, s.rV, ro, f.vif || .16, dt); s.roulis = rs[0]; s.rV = rs[1];
      s.lac = G * Math.tan(borne(s.roulis, -1.2, 1.2)) / Math.max(s.allure, 2.5) * (f.vire || 1); var part = s.contact && s.mode === 'envol' && s.enT < .6; if (part) s.lac = 0; s.cap = angle(s.cap + s.lac * dt); s.allure = vers(s.allure, s.vBut + borne(-s.vy, 0, 14) * .35, .6, dt); if (part && s.tourne) s.allure = Math.min(s.allure, f.vitesse * .32 * Math.max(.08, 1 - Math.abs(s.tourne) * 1.2));
      var vyB = borne((by - s.p.y) * .7, -(s.plonge || f.descente || 3), f.montee || 1.8); s.vy = vers(s.vy, vyB, s.mode === 'envol' ? .8 : .28, dt); s.p.x += Math.sin(s.cap) * s.allure * dt; s.p.z += Math.cos(s.cap) * s.allure * dt; s.p.y += s.vy * dt; if (PA && s.p.y < PA.haut) { var fd = PA.z(s.p.x, s.p.y) + .35 * s.fiche.encombrement * s.k; if (s.p.z < fd) s.p.z = vers(s.p.z, fd, .10, dt); } var sol = s.monde.hauteurSol(s.p.x, s.p.z); if (PA && sol > s.p.y && s.p.y < PA.haut - .5) sol = -99; sol += (f.garde == null ? .35 : f.garde); if (s.p.y < sol && !s.plongee) { s.p.y = sol; s.vy = Math.max(s.vy, .6); } if (s.contact && !s.plongee) s.monde.contacts.sortir(s, s.mode === 'envol' ? borne((s.enT - .2) / .2, 0, 1) : 1); s.v.set(Math.sin(s.cap) * s.allure, s.vy, Math.cos(s.cap) * s.allure);
      s.tangage = vers(s.tangage, borne(Math.atan2(s.vy, s.allure) * (s.plongee ? 1 : .75), s.plongee ? -1.45 : -.9, .5), .12, dt);
      s.batT -= dt; if (s.batT < 0) { s.rafale = s.rafale ? 0 : 1; s.batT = s.rafale ? (f.serie[0] + s.r() * (f.serie[1] - f.serie[0])) / s.freq : f.plane[0] + s.r() * (f.plane[1] - f.plane[0]); }          // séries de battements puis plané
      e = s.mode === 'envol' ? 1 : s.vy > .5 ? .75 + .25 * borne(s.vy / 2, 0, 1) : s.vy < -1.2 ? 0 : s.rafale * (s.effortMax == null ? .72 : s.effortMax); if (s.planeur) e = s.vy > .9 ? e : e * (s.planeur === 2 ? 0 : .5); s.bat = vers(s.bat, e, .14, dt);
      s.vitesseGeste('battement', s.freq * (s.mode === 'envol' ? 1.3 : .86 + .2 * e)); w.battement = s.bat; w.plane = 1 - s.bat; if (s.pique) { w.pique = s.pique * 2; w.battement *= 1 - s.pique; } s.wS = vers(s.wS, 0, .1, dt); if (s.geste) { var gg = s.geste; w = { plane: .02 }; w[gg.n] = Math.max(.02, Math.min(1, gg.t / .15, (gg.d - gg.t) / .2)); w.battement = 1 - w[gg.n]; }
      s.melanger(w, .05, dt); s.pend = vers(s.pend, s.pattesBut || 0, .25, dt);
    },
    finir: function (s, dt) {
      var f = s.fiche, sol = s.appuis && (s.mode === 'sol' || (s.mode === 'envol' && s.duSol && s.enT < .2)), pose = sol || s.mode === 'pose' || (s.mode === 'envol' && s.enT < .2);
      if (s.mode === 'eau') { s.tete(COU, s.regardBut, [1.6, .6], .06, dt, 0); s.paupieres(dt, 0); return; }
      if (sol) SOL.pieds(s, dt);
      else if (pose && s.perche && s.posture !== 'couche' && !(s.geste && s.geste.n === 'creuser')) {          // pieds tenus sur le perchoir, même quand le corps se secoue
        var ax = new T.Vector3().fromArray(s.perche.axe).normalize(), dr = _v4.set(1, 0, 0).applyQuaternion(_q1.setFromAxisAngle(_v5.set(0, 1, 0), s.cap)), b = new T.Vector3(); if (ax.dot(dr) < 0) ax.negate(); s.erreurPied = 0;          // le long de la branche, même si elle penche
        ['G', 'D'].forEach(function (c, i) { if (s.geste && s.geste.n === 'gratter' && c === 'D' && s.geste.t > .15 && s.geste.t < s.geste.d - .25) return; b.fromArray(s.perche.p).addScaledVector(ax, (i ? -1 : 1) * s.ecartP); b.y += f.semelle || .004; s.erreurPied = Math.max(s.erreurPied, ik(s.os['jambe_' + c], s.os['tarse_' + c], s.os['d1_' + c], b)); });
      }
      if (s.pend > .01 && !pose) { var x = _v4.set(1, 0, 0).applyQuaternion(rotM(s.corps, _q1)); ['G', 'D'].forEach(function (c) { tournerMonde(s.os['cuisse_' + c], _q2.setFromAxisAngle(x, -.35 * s.pend)); tournerMonde(s.os['tarse_' + c], _q2.setFromAxisAngle(x, -1.45 * s.pend)); }); }
      if (!pose && s.os.queue) {          // la queue gouverne : elle se tord dans le virage et s'ouvre quand l'oiseau ralentit
        var z = _v4.set(0, 0, 1).applyQuaternion(rotM(s.corps, _q1)).clone(), y = new T.Vector3(0, 1, 0).applyQuaternion(_q1); tournerMonde(s.os.queue, _q2.setFromAxisAngle(z, borne(s.rV * .16 + s.roulis * .22, -.5, .5))); tournerMonde(s.os.queue, _q2.setFromAxisAngle(y, borne(-s.lac * .18, -.3, .3)));
      }
      var g = s.geste && /lissage|gratter|manger|secouer|picorer|sonder|chant|harpon|affut/.test(s.geste.n); if (!s.sommeil && !g) s.tete(COU, s.regardBut, pose ? [2.3, .8] : [.7, .9], pose ? .035 : .10, dt, pose ? 0 : borne(s.roulis, -1, 1) * .85); else s.tete(COU, null, [1, 1], .08, dt, 0);
      s.paupieres(dt, 0);
    }
  };

  /* ------------------------------------------------------------ l'oiseau à pied */
  /* Chaque pied à l'appui est un point fixe du sol. La foulée suit la vitesse par la similitude dynamique d'Alexander (1976) :
   * foulée / hauteur de patte = 2,3 × (v² / g h)^0,3. */
  var DUS = .62, SOL = {
    foulee: function (v, h) { return Math.max(.05, 2.3 * Math.pow(v * v / (G * h), .3) * h); },
    mesurer: function (s) {          // place des pieds et des doigts sur le geste « debout », corps à l'origine
      s.melanger({ debout: 1 }, 1e-4, 1); s.mixer.update(0); s.objet.updateMatrixWorld(true); s.piedSol = posM(s.os.d1_G, new T.Vector3()).add(posM(s.os.d1_D, new T.Vector3())).multiplyScalar(.5); s.ecartS = posM(s.os.d1_G, _v1).x - s.piedSol.x; s.doigts = {}; s.patte = posM(s.os.cuisse_G, _v1).y - s.piedSol.y;
      ['G', 'D'].forEach(function (c) { for (var j = 1; j < 5; j++) if (s.os['d' + j + '_' + c]) s.doigts[j + c] = rotM(s.os['d' + j + '_' + c], new T.Quaternion()); s.doigts['p' + c] = {}; for (j = 1; j < 5; j++) if (s.os['d' + j + '_' + c]) s.doigts['p' + c][j] = posM(s.os['d' + j + '_' + c], new T.Vector3()).sub(posM(s.os['d1_' + c], _v1)); });
    },
    neutre: function (s, i, o) { o = o || new T.Vector3(); var e = (i ? -1 : 1) * s.ecartS; o.set(s.g.x + Math.cos(s.cap) * e, 0, s.g.z - Math.sin(s.cap) * e); o.y = SOL.haut(s, o.x, o.z); return o; },
    haut: function (s, x, z) { var h = s.monde.hauteurSol(x, z); if (s.contact) h = s.monde.contacts.marche(x, z, .25 * (s.patte || .05), h); return s.monde.eau ? Math.max(h, s.monde.surface - .02) : h; },          // au bord d'une feuille flottante, la patte s'arrête à l'eau
    arriver: function (s) { s.mode = 'sol'; var d = _v2.copy(s.piedSol).applyQuaternion(_q1.setFromAxisAngle(_v1.set(0, 1, 0), s.cap)); s.g = new T.Vector3(s.p.x + d.x, 0, s.p.z + d.z); s.vS = 0; s.vSBut = 0; s.capS = s.cap; s.phS = 0; s.stab = null; s.gy = s.monde.hauteurSol(s.g.x, s.g.z); s.appuis = [0, 1].map(function (i) { return { a: SOL.neutre(s, i), lv: 0, vol: null }; }); s.perche = null; },
    /* Les petits oiseaux ne marchent pas : ils sautent, les deux pattes ensemble. Entre deux sauts, les pieds sont des points fixes. */
    sauts: function (s, dt) {
      var f = s.fiche.vol, L0 = f.sautille, H = s.hop, w = {}, i; s.hopT = (s.hopT == null ? .2 : s.hopT) - dt; var cv = s.capS; if (s.contact && s.vSBut > 0) cv = s.monde.contacts.cap(s, s.capS, s.resteS == null ? 1 : s.resteS, .3, dt); var er = angle(cv - s.cap);
      if (!H && s.vSBut > 0 && s.hopT < 0 && !s.geste) { var L = Math.min(L0, s.resteS == null ? L0 : Math.max(.012, s.resteS)), c = s.cap + borne(er, -1.1, 1.1), x = s.g.x + Math.sin(c) * L, z = s.g.z + Math.cos(c) * L; H = s.hop = { t: 0, d: f.sautD || .24, a: s.g.clone(), b: new T.Vector3(x, 0, z), c0: s.cap, c1: c, h: L * .30 + .006, L: L }; var A0 = s.action('saut'); if (A0) { A0.reset(); A0.play(); A0.timeScale = 0; } if (s.monde.surSon) s.monde.surSon('saut', s, .6); }
      if (H) {
        H.t += dt; var u = borne(H.t / H.d, 0, 1), e = lisse(.20, .82, u), ar = u > .20 && u < .82 ? 4 * ((u - .20) / .62) * (1 - (u - .20) / .62) : 0; s.g.lerpVectors(H.a, H.b, e); if (s.contact) { _v3.copy(s.g); if (s.monde.contacts.corps(s, s.cap, dt)) { _v3.sub(s.g).negate(); H.a.add(_v3); H.b.add(_v3); } } s.cap = angle(H.c0 + (H.c1 - H.c0) * e); s.vS = e > 0 && e < 1 ? H.L / (.62 * H.d) : 0;
        for (i = 0; i < 2; i++) { var p = s.appuis[i]; p.lv = ar * H.h; p.vol = null; if (e > 0) SOL.neutre(s, i, p.a); } s.hy = ar * H.h; var A = s.action('saut'); if (A) { A.time = u * A.getClip().duration * .999; w.saut = 1; } if (u >= 1) { s.hop = null; s.hopT = (f.sautP || .16) * (.6 + 1.6 * s.r()); s.vS = 0; }
      } else { s.hy = 0; for (i = 0; i < 2; i++) s.appuis[i].lv = 0; w.debout = 1; if (s.geste) { var g = s.geste, zg = Math.max(.001, Math.min(1, g.t / .10, (g.d - g.t) / .12)); w = { debout: 1 - zg }; w[g.n] = zg; } }
      s.gy = vers(s.gy, s.monde.hauteurSol(s.g.x, s.g.z), .03, dt); var d = _v2.copy(s.piedSol).applyQuaternion(_q1.setFromAxisAngle(_v1.set(0, 1, 0), s.cap)); s.p.set(s.g.x - d.x, s.gy - d.y + s.hy + (s.fiche.semelleSol || .002) + (s.contact ? s.contact.leve : 0), s.g.z - d.z); s.v.set(Math.sin(s.cap) * s.vS, 0, Math.cos(s.cap) * s.vS); s.tangage = vers(s.tangage, 0, .06, dt); s.roulis = vers(s.roulis, 0, .06, dt); s.melanger(w, H ? .012 : .03, dt);
    },
    maj: function (s, dt) {
      if (s.fiche.vol.sautille) { SOL.sauts(s, dt); return; }
      var h = s.patte, v0 = s.fiche.vol.marche || .42, w = {}; s.vS = vers(s.vS, s.stab ? 0 : (s.vSBut || 0) * v0, .16, dt); var cv = s.capS; if (s.contact && s.vSBut > 0 && !s.stab) { cv = s.monde.contacts.cap(s, s.capS, 1, s.vS, dt); s.vS *= Math.pow(s.contact.frein, dt / .16); } var er = angle(cv - s.cap), tm = s.vS > .05 ? 2.2 : 1.5; if (!s.stab) s.cap = angle(s.cap + borne(er * 3.2, -tm, tm) * dt);
      var rt = 0; s.appuis.forEach(function (p, i) { if (!p.vol) { var N = SOL.neutre(s, i, _v3); rt = Math.max(rt, (N.x - p.a.x) * Math.sin(s.cap) + (N.z - p.a.z) * Math.cos(s.cap)); } }); if (!s.stab) s.vS = Math.min(s.vS * borne((.061 * s.k - rt) / (.007 * s.k), 0, 1), Math.max(0, .058 * s.k - rt) / Math.max(dt, .001));          // le corps attend le pied resté derrière : il ne le tire pas
      s.g.x += Math.sin(s.cap) * s.vS * dt; s.g.z += Math.cos(s.cap) * s.vS * dt; if (s.contact && !s.stab) s.monde.contacts.corps(s, s.cap, dt); var F = SOL.foulee(Math.max(s.vS, .08), h), f = s.vS > .04 ? s.vS / F : 0, av = f > 0; s.phS = (s.phS + f * dt) % 1; s.freqS = f;
      s.appuis.forEach(function (p, i) {
        var u = (s.phS + i * .5) % 1, N = SOL.neutre(s, i, p.n = p.n || new T.Vector3()); if (s.stab && i === 1) { s.stab.t += dt; var z0 = borne(s.stab.t / s.stab.d, 0, 1), q0 = lisse(0, .86, z0); p.a.copy(s.stab.de).lerp(s.stab.but, q0); p.lv = Math.sin(PI * Math.min(1, z0 * 1.02)) * .085 * s.k; if (z0 >= 1) { p.lv = 0; s.stab.fini = true; } p.vol = null; return; }
        if (!p.vol) { p.lv = 0; var l = Math.hypot(N.x - p.a.x, N.z - p.a.z); if ((av && (u >= DUS && u < DUS + .2 || l > .37 * F && !s.appuis[1 - i].vol)) || (!av && l > .022 * s.k && !s.appuis[1 - i].vol && !s.stab)) p.vol = { t: 0, d: av ? (1 - DUS) / f : .20, de: p.a.clone() }; }
        if (p.vol) { p.vol.t += dt; var z = borne(p.vol.t / p.vol.d, 0, 1), r = av ? s.vS * (DUS / f / 2 + p.vol.d * (1 - z)) : 0; _v3.set(N.x + Math.sin(s.cap) * r, 0, N.z + Math.cos(s.cap) * r); _v3.y = SOL.haut(s, _v3.x, _v3.z); p.a.copy(p.vol.de).lerp(_v3, lisse(.04, .96, z)); p.lv = Math.pow(Math.sin(PI * z), .8) * (av ? .040 : .016) * s.k; if (z >= 1) { p.a.copy(_v3); p.lv = 0; p.vol = null; if (s.monde.surSon) s.monde.surSon(s.fiche.id === 'papangue' ? 'papangue-pas' : 'pas-oiseau', s, .4 + .6 * borne(s.vS / v0, 0, 1)); } }
      });
      var gy = SOL.haut(s, s.g.x, s.g.z); s.appuis.forEach(function (p) { if (!p.vol) gy = Math.min(gy, p.a.y - .002 * s.k); }); s.gy = vers(s.gy, gy, .06, dt); var d = _v2.copy(s.piedSol).applyQuaternion(_q1.setFromAxisAngle(_v1.set(0, 1, 0), s.cap)); s.p.set(s.g.x - d.x, s.gy - d.y + (s.fiche.semelleSol || .009) + (s.contact ? s.contact.leve : 0), s.g.z - d.z); if (s.stab) s.p.y -= .022 * s.k * lisse(.5, 1, s.stab.t / s.stab.d);
      s.v.set(Math.sin(s.cap) * s.vS, 0, Math.cos(s.cap) * s.vS); s.tangage = vers(s.tangage, 0, .08, dt); s.roulis = vers(s.roulis, 0, .08, dt); var m = borne(s.vS / (v0 * .55), 0, 1); w.marche = m; w.debout = 1 - m; if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .16, (g.d - g.t) / .22)); w = { debout: 1 - z }; w[g.n] = z; }
      var A = s.action('marche'); A.timeScale = 0; A.time = s.phS * A.getClip().duration; s.melanger(w, .06, dt);
    },
    pieds: function (s) {          // patte par cinématique inverse, doigts à plat dans le sens de la marche, repliés pendant le lever
      if (s.niveau === 'loin') return; var qc = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), s.cap), b = new T.Vector3(), cx = new T.Vector3(1, 0, 0).applyQuaternion(qc); s.erreurPied = 0;
      ['G', 'D'].forEach(function (c, i) {
        var p = s.appuis[i], pl = borne(p.lv / (.04 * s.k), 0, 1); b.copy(p.a); b.y += p.lv + (s.fiche.semelleSol || .009); var e = ik(s.os['jambe_' + c], s.os['tarse_' + c], s.os['d1_' + c], b); if (!p.vol && !(s.stab && i === 1)) s.erreurPied = Math.max(s.erreurPied, e); p.monde = (p.monde || new T.Vector3()).copy(_v3);
        for (var j = 1; j < 5; j++) { var o = s.os['d' + j + '_' + c], q = s.doigts[j + c]; if (!q) continue; _q2.copy(qc).multiply(q); if (pl > .01) _q2.premultiply(_q3.setFromAxisAngle(cx, (j === 1 ? -.5 : .75) * pl)); if (s.stab && i === 1 && s.stab.fini) _q2.premultiply(_q3.setFromAxisAngle(cx, j === 1 ? -.35 : .35)); rotM(o.parent, _q1).invert(); o.quaternion.copy(_q1).multiply(_q2); o.updateWorldMatrix(false, true); }
      });
    }
  };

  /* ------------------------------------------------------------ l'oiseau sur l'eau : une patte puis l'autre, la tête hoche à chaque coup */
  var EAU = {
    poser: function (s) { var d = _v2.copy(s.pied).applyQuaternion(_q1.setFromAxisAngle(_v1.set(0, 1, 0), s.cap)); s.mode = 'eau'; s.g = new T.Vector3(s.p.x + d.x, 0, s.p.z + d.z); s.vS = 0; s.phE = s.r(); s.geste = null; s.capS = s.cap; if (s.perche) { s.perche.pris = null; s.perche = null; } s.stab = null; },
    maj: function (s, dt) {
      var f = s.fiche.vol, v = f.nage || .3, w = {}; s.actif = s.vSBut > .1; if (s.contact && s.contact.tF > 0) s.capS = s.contact.capF; var er = angle(s.capS - s.cap); s.cap = angle(s.cap + borne(er * 2.2, -1.3, 1.3) * dt * (.35 + .65 * borne(s.vS / v, 0, 1))); var fr = 1.1 + 1.3 * (s.vSBut || 0); s.phE = (s.phE + fr * dt * (s.vSBut > .05 ? 1 : .12)) % 1;
      s.vS = vers(s.vS, (s.vSBut || 0) * v * (1 + .18 * Math.sin(4 * PI * s.phE)), .35, dt); s.p.x += Math.sin(s.cap) * s.vS * dt; s.p.z += Math.cos(s.cap) * s.vS * dt; var so = Math.sin(s.t * 1.7 + s.p.x * 3) * .003 + (s.monde.vague ? s.monde.vague(s.p.x, s.p.z) : 0); s.p.y = vers(s.p.y, s.monde.surface + (f.flotte || .05) * s.taille + so, .06, dt); if (s.contact) { s.monde.contacts.ecarter(s, 1.4); s.monde.contacts.flot(s); } s.v.set(Math.sin(s.cap) * s.vS, 0, Math.cos(s.cap) * s.vS); s.g.set(s.p.x, 0, s.p.z);
      s.tangage = vers(s.tangage, .03 * Math.sin(s.t * 1.3), .2, dt); s.roulis = vers(s.roulis, -er * .06 + .02 * Math.sin(s.t * 1.9), .2, dt); w.nage = 1; if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .14, (g.d - g.t) / .16)); w = { nage: 1 - z }; w[g.n] = z; } s.melanger(w, .06, dt); var A = s.action('nage'); if (A) { A.timeScale = 0; A.time = s.phE * A.getClip().duration; }
    }
  };

  /* ============================================================ moteur 2 : l'endormi sur sa branche */
  /* Une branche : courbe échantillonnée par longueur ; repere(s) rend le point, la tangente, le haut et le côté. */
  function courbe(pts, rayons, THREE) {
    T = T || THREE; var P = pts.map(function (p) { return new T.Vector3().fromArray(p); }), c = new T.CatmullRomCurve3(P), n = 240, L = c.getLength(); c.arcLengthDivisions = n; c.updateArcLengths();
    return { longueur: L, rayon: function (s) { var u = borne(s / L, 0, 1) * (rayons.length - 1), i = Math.floor(u); return mel(rayons[i], rayons[Math.min(i + 1, rayons.length - 1)], u - i); },
      repere: function (s, o) { o = o || {}; var u = borne(s / L, 0, 1); o.p = c.getPointAt(u, o.p || new T.Vector3()); o.t = c.getTangentAt(u, o.t || new T.Vector3()); o.n = (o.n || new T.Vector3()).set(0, 1, 0); o.n.addScaledVector(o.t, -o.n.dot(o.t)).normalize(); o.b = (o.b || new T.Vector3()).crossVectors(o.n, o.t); return o; } };
  }
  var PATTES = [['ar', 'G', 0, .057], ['av', 'G', .28, -.029], ['ar', 'D', .5, .057], ['av', 'D', .78, -.029]], DU = .74, PAS = .0667;
  var BRANCHE = {
    creer: function (s, o) {
      s.mode = 'branche'; s.branche = o.branche || s.monde.branche; s.s = o.s != null ? o.s : s.branche.longueur * .5; s.dir = o.sens || 1; s.psi = 0; s.tour = 0; s.ph = 0; s.marche = 0; s.allure = 0; s.vifBut = 0; s.paleBut = 0; s.sombreBut = 0; s.f1 = {}; s.f2 = {}; s.yeux = [{ t: 0, d: new T.Vector3(1, .1, .3) }, { t: .7, d: new T.Vector3(-1, .1, .3) }]; s.haut = (s.fiche.marche.haut || .040) * s.k; s.langueT = null; s.serre = 1;
      s.pas = PATTES.map(function (q) { return { n: q[0], c: q[1], ph: q[2], y: q[3], a: s.s + s.dir * -q[3] * s.k + (q[1] === 'G' ? .006 : -.006) * s.k, lv: 0, vol: null }; });
      s.melanger({ repos: 1 }, 1e-4, 1); s.mixer.update(0); s.objet.updateMatrixWorld(true); s.pas.forEach(function (p) { p.q = rotM(s.os[p.n + '_pied_' + p.c], new T.Quaternion()); var a = posM(s.os[p.n + '_pied_' + p.c], new T.Vector3()); p.dx = a.x; p.dy = a.y + s.haut; }); s.axeO = { G: new T.Vector3(1, .12, .28).normalize(), D: new T.Vector3(-1, .12, .28).normalize() };
      ['G', 'D'].forEach(function (c) { rotM(s.os.tete, _q1).invert(); s.axeO[c].applyQuaternion(_q1); s['qO' + c] = s.repos['oeil_' + c].q.clone(); });
    },
    maj: function (s, dt) {
      var k = s.k, f = s.fiche.marche, B = s.branche, w = {}, v = s.marche * f.cadence * PAS * k; s.actif = s.marche > .05; s.allure = vers(s.allure, v, .25, dt); var ca = s.allure / (PAS * k); s.ph = (s.ph + ca * dt) % 1;
      if (s.tour) { s.psi += dt / f.demiTour * PI; if (s.psi >= PI) { s.psi = 0; s.dir *= -1; s.tour = 0; } }          // demi-tour sur place : les pieds restent sur la branche
      s.s = borne(s.s + s.dir * s.allure * dt * (s.tour ? 0 : 1), .13 * k, B.longueur - .13 * k); var co = Math.cos(s.psi), av = ca > .02 || s.tour;
      s.pas.forEach(function (p) {          // chaque pied : appui fixe, puis lever, hésitation et pose
        var u = (s.ph + p.ph) % 1, a = PAS * DU / 2, but = s.s + s.dir * co * (-p.y + (s.tour ? 0 : a)) * k + s.dir * s.allure * .5 / Math.max(f.cadence, .1) * (1 - DU) * .5;
        if (!p.vol) { p.lv = vers(p.lv, 0, .03, dt); var loin = Math.abs(p.a - (s.s + s.dir * co * -p.y * k)); if ((ca > .02 && u >= DU && u < DU + .12) || ((s.tour || ca <= .02) && loin > .024 * k && !s.pas.some(function (q) { return q.vol; }))) p.vol = { t: 0, d: Math.max(.22, (1 - DU) / Math.max(ca, .55)), de: p.a }; }
        else { p.vol.t += dt; var z = borne(p.vol.t / p.vol.d, 0, 1), h = Math.sin(z * 6 * PI) * .0035 * k * lisse(.2, .5, z) * (1 - lisse(.8, 1, z)); p.a = mel(p.vol.de, but, lisse(0, .82, z)) + h * s.dir; p.lv = .0085 * k * Math.pow(Math.sin(PI * z), .7); if (z >= 1) { p.vol = null; p.lv = 0; p.a = but; } }
        p.a = borne(p.a, .004, B.longueur - .004);
      });
      var m = borne(ca / f.cadence, 0, 1); w.marche = m; w[s.posture || 'repos'] = 1 - m; if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .3, (g.d - g.t) / .3)); w = {}; w[g.n] = z; w[s.posture || 'repos'] = 1 - z; }
      var A = s.action('marche'); A.timeScale = 0; A.time = s.ph * A.getClip().duration; s.melanger(w, .12, dt);
      var R = B.repere(s.s, s.f1), r = B.rayon(s.s), pr = B.repere(s.s + s.dir * .03 * k, s.f2); s.p.copy(R.p).addScaledVector(R.n, r + s.haut * s.taille); var fw = _v1.copy(R.t).multiplyScalar(s.dir); if (s.psi) fw.applyAxisAngle(R.n, s.psi); s.cap = Math.atan2(fw.x, fw.z); s.tangage = Math.asin(borne(fw.y, -1, 1)); s.roulis = vers(s.roulis, s.monde.meteo.vent * .10 * Math.sin(s.t * 1.7) * Math.sin(s.t * .43), .1, dt);
      var tc = 4 / (s.fiche.couleur.vitesse || 1); s.uniformes.vif.value = vers(s.uniformes.vif.value, s.vifBut, tc, dt); s.uniformes.pale.value = vers(s.uniformes.pale.value, s.paleBut, tc, dt); s.uniformes.sombre.value = vers(s.uniformes.sombre.value, s.sombreBut, tc, dt);
    },
    finir: function (s, dt) {
      var k = s.k, B = s.branche, o = s.objet, R = {}, b = new T.Vector3(), q = new T.Quaternion(), qB = new T.Quaternion(), m = new T.Matrix4(); s.erreurPied = 0;
      if (s.niveau !== 'loin') s.pas.forEach(function (p) {          // le repère local de la branche porte le pied : jamais de glissement
        B.repere(p.a, R); var si = Math.cos(s.psi) >= 0 ? s.dir : -s.dir, t = _v1.copy(R.t).multiplyScalar(si), x = _v2.crossVectors(R.n, t); m.makeBasis(x, R.n, t); qB.setFromRotationMatrix(m); b.copy(R.p).addScaledVector(R.n, B.rayon(p.a) + (p.dy + p.lv) * s.taille).addScaledVector(x, p.dx * s.taille + (p.c === 'G' ? 1 : -1) * p.lv * .5); q.copy(qB).multiply(p.q);
        var e = ik(s.os[p.n + '_sup_' + p.c], s.os[p.n + '_inf_' + p.c], s.os[p.n + '_pied_' + p.c], b, q); if (!p.vol) s.erreurPied = Math.max(s.erreurPied, e); p.coude = p.coude || {}; ecarterCoude(s.os[p.n + '_sup_' + p.c], s.os[p.n + '_inf_' + p.c], s.os[p.n + '_pied_' + p.c], q, R.n, _v6.copy(x).multiplyScalar(p.c === 'G' ? 1 : -1).clone(), R.p.dot(R.n) + B.rayon(p.a), .017 * k * s.taille, p.coude, dt); p.monde = (p.monde || new T.Vector3()).copy(b);
        var y = p.lv > .001 * k ? -.35 : .22, z = _v3.set(0, 0, 1).applyQuaternion(qB); tournerMonde(s.os[p.n + '_pe_' + p.c], _q2.setFromAxisAngle(z, (p.c === 'G' ? -1 : 1) * y)); tournerMonde(s.os[p.n + '_pi_' + p.c], _q2.setFromAxisAngle(z, (p.c === 'G' ? 1 : -1) * y));
      });
      s.tete(['cou', 'tete'], s.regardBut, [.55, .45], .35, dt, 0);
      // les deux yeux, chacun son tour : sauts brefs, puis arrêt ; ils visent ensemble quand une proie est choisie
      var h = s.os.tete; rotM(h, _q1); _q1.invert(); ['G', 'D'].forEach(function (c, i) {
        var y = s.yeux[i], sg = i ? -1 : 1, d; if (s.proie && s.vise) { posM(s.os['oeil_' + c], _v1); d = _v2.copy(s.proie.p).sub(_v1).normalize().applyQuaternion(_q1); y.t = .4; y.d.copy(d); }
        else { y.t -= dt; if (y.t < 0) { y.t = .35 + 2.2 * s.r(); var la = sg * (.25 + 1.5 * s.r()), ha = (s.r() - .4) * 1.1; if (s.monde.visiteur && s.r() < .6) { posM(s.os['oeil_' + c], _v1); y.d.copy(s.monde.visiteur.p).sub(_v1).normalize().applyQuaternion(_q1); } else { rotM(s.corps, _q2); y.d.set(Math.sin(la) * Math.cos(ha), Math.sin(ha), Math.cos(la) * Math.cos(ha)).applyQuaternion(_q2).applyQuaternion(_q1); } } }
        var ax = s.axeO[c]; y.q = y.q || new T.Quaternion(); _q3.setFromUnitVectors(ax, _v2.copy(y.d)); var an = 2 * Math.acos(borne(Math.abs(_q3.w), 0, 1)); if (an > 1.15) _q3.slerp(_q2.identity(), 1 - 1.15 / an); if (s.sommeil) _q3.identity(); y.q.slerp(_q3, 1 - Math.pow(.5, dt / .028)); s.os['oeil_' + c].quaternion.copy(s['qO' + c]).premultiply(y.q);
      });
      // la langue : visée, tir en quelques centièmes de seconde, retour avec la proie
      if (s.langueT != null) {
        var g = s.langueT += dt / 2.6, tir = lisse(.345, .362, g) * (1 - lisse(.385, .50, g)), pr = s.proie; h.updateWorldMatrix(true, true); var lb = s.os.langue_b, base = posM(s.os.langue, new T.Vector3()), bou = posM(lb, new T.Vector3());
        if (tir > 0 && pr) { if (!s.langueBut) s.langueBut = pr.p.clone(); var pt = bou.clone().lerp(s.langueBut, tir); lb.position.copy(lb.parent.worldToLocal(pt.clone())); lb.updateWorldMatrix(false, true); if (g > .362 && !pr.prise) { pr.prise = true; } if (pr.prise) pr.p.copy(pt); s.allonge = pt.distanceTo(base); }
        if (g > .5 && pr && pr.prise && !pr.mangee) { pr.mangee = true; s.besoins.faim = Math.max(0, s.besoins.faim - .45); } if (g > 1) { s.langueT = null; s.langueBut = null; s.proie = null; s.vise = false; }
      }
    }
  };

  /* ============================================================ moteur 3 : la nage (tortue) */
  var NAGE = {
    creer: function (s, o) { s.mode = 'nage'; s.p.fromArray(o.position || [0, -2, 0]); s.but = s.p.clone().add(new T.Vector3(3, 0, 3)); s.allure = .3; s.ph = s.r(); s.f = s.fiche.nage.croisiere; s.air = .6 + .4 * s.r(); s.vy = 0; s.pousse = 1; s.actif = true; s.posture = null; s.vl = 0; s.monde.surface = s.monde.surface || 0; s.uniformes.eau.value = o.eau == null ? 1 : o.eau; },
    maj: function (s, dt) {
      var f = s.fiche.nage, M = s.monde, w = {}, k = s.k; s.air = borne(s.air - dt * s.accelere / (s.sommeil ? f.apneeRepos : f.apnee), 0, 1);
      if (s.posture) { s.actif = s.posture !== 'repos'; s.allure = vers(s.allure, s.vPosture || 0, .6, dt); s.vy = vers(s.vy, borne((s.but.y - s.p.y) * .6, -.25, .25), .5, dt); s.tangage = vers(s.tangage, 0, .5, dt); s.roulis = vers(s.roulis, 0, .5, dt); w[s.posture] = 1; }
      else {          // un coup de nageoires pousse, puis l'eau freine : la vitesse monte et descend à chaque cycle
        s.actif = true; var fr = s.f; s.fr = vers(s.fr || fr, fr, .5, dt); s.pousse = vers(s.pousse, s.plane ? 0 : 1, .5, dt); s.ph = (s.ph + s.fr * dt) % 1; var d = .42, p = s.ph < d ? Math.sin(PI * s.ph / d) : 0, cx = 1.05 / k, vm = f.vitesse * k * (s.fr / f.croisiere) * (s.elan || 1); s.allure += (p * vm * vm * cx * 3.74 * s.pousse - cx * s.allure * s.allure * (s.freine ? 3 : 1)) * dt;
        var bn = s.contact ? s.monde.contacts.vol(s, s.but, dt, .6 * k) : s.but, dx = bn.x - s.p.x, dz = bn.z - s.p.z, er = angle(Math.atan2(dx, dz) - s.cap), dh = Math.hypot(dx, dz), lv = borne(er * .6, -f.vire, f.vire); s.lac = vers(s.lac || 0, lv, .45, dt); s.cap = angle(s.cap + s.lac * dt); var tb = borne(Math.atan2(s.but.y - s.p.y, Math.max(dh, .8 * k)), -.7, .75); s.tangage = vers(s.tangage, tb, .55, dt); s.roulis = vers(s.roulis, s.lac * .9, .4, dt); s.vy = vers(s.vy, Math.sin(s.tangage) * s.allure, .12, dt); w.nage = s.pousse; w.plane = 1 - s.pousse;
      }
      var ch = Math.cos(s.tangage) * s.allure; s.p.x += Math.sin(s.cap) * ch * dt; s.p.z += Math.cos(s.cap) * ch * dt; s.p.y += s.vy * dt; var bas = M.fond(s.p.x, s.p.z) + .105 * k; if (s.p.y < bas) { s.p.y = vers(s.p.y, bas, .1, dt); s.vy = Math.max(0, s.vy); } var ha = M.surface - .055 * k; if (s.p.y > ha) { s.p.y = ha; s.vy = Math.min(0, s.vy); } if (s.contact) M.contacts.sortir(s, .85);
      s.v.set(Math.sin(s.cap) * ch, s.vy, Math.cos(s.cap) * ch); if (s.geste) { var g = s.geste, z = Math.max(.001, Math.min(1, g.t / .3, (g.d - g.t) / .35)), q = {}; for (var n in w) q[n] = w[n] * (1 - z); q[g.n] = z; w = q; } var A = s.action('nage'); A.timeScale = 0; A.time = s.ph * A.getClip().duration; s.melanger(w, .22, dt);
    },
    finir: function (s, dt) { s.tete(['cou1', 'cou2', 'tete'], s.posture === 'repos' || s.posture === 'broute' || s.geste ? null : s.regardBut, [.75, .5], .4, dt, 0); if (s.lac && !s.posture) { var y = _v4.set(0, 1, 0).applyQuaternion(rotM(s.corps, _q1)); ['G', 'D'].forEach(function (c) { tournerMonde(s.os['ar_sup_' + c], _q2.setFromAxisAngle(y, borne(-s.lac * .8, -.5, .5))); }); } s.paupieres(dt, 0); }
  };
  /* ============================================================ moteur 4 : la tortue sur le sable */
  /* Le monde fournit M.plage : hauteur(x, z) du sable tel qu'il est, etat (cavite, puits, rebouche, camoufle, de 0 à 1), nid { x, z },
   * trace(animal, coup), jet(point, direction, nombre), oeuf(point), remettre(). La tortue pousse, creuse, pond ; le sable garde la marque. */
  var NAG = ['G', 'D'], CYCLE = 2.4, POUSSE = .52;
  var SABLE = {
    creer: function (s, o) { s.mode = 'sable'; s.p.fromArray(o.position || [0, 0, 0]); s.ph = 0; s.allure = 0; s.vs = 1; s.geste2 = 'rampe'; s.pasN = NAG.map(function () { return { a: null }; }); s.air = 1; s.capB = s.cap; s.coup = 0; SABLE.poser(s, 1); s.melanger({ souffle: 1 }, 1e-4, 1); },
    poser: function (s, dt) {          // hauteur et pente du corps d'après le sable sous le plastron
      var H = s.monde.plage.corps || s.monde.plage.hauteur, k = s.k, sx = Math.sin(s.cap), cz = Math.cos(s.cap), L = .30 * k, a = H(s.p.x + sx * L, s.p.z + cz * L), b = H(s.p.x - sx * L, s.p.z - cz * L), c = H(s.p.x, s.p.z), g = H(s.p.x + cz * .22 * k, s.p.z - sx * .22 * k), d = H(s.p.x - cz * .22 * k, s.p.z + sx * .22 * k), y = Math.max(c, (a + b) / 2) + .064 * k; s.p.y = vers(s.p.y, y, .10, dt); s.tangage = vers(s.tangage, Math.atan2(a - b, 2 * L), .16, dt); s.roulis = vers(s.roulis, borne(Math.atan2(d - g, .44 * k), -.2, .2), .16, dt);
    },
    maj: function (s, dt) {
      var w = {}, n = s.geste2, A, k = s.k, av = 0; s.actif = n !== 'souffle' && n !== 'oeufs'; s.phAv = s.ph;
      var du = { rampe: CYCLE, cavite: 2, puits: 5, oeufs: 3, rebouche: 3, camoufle: 2, souffle: 3.2 }[n]; s.ph += dt * s.vs / du; s.tourne = false; if (s.ph >= 1) { s.ph -= 1; s.tourne = true; s.coup++; }
      if (n === 'rampe') { var u = s.ph / POUSSE; av = u < 1 ? s.fiche.sable.foulee * k / (CYCLE * POUSSE) * PI / 2 * Math.sin(PI * u) * s.vs * (1 - .5 * borne(Math.abs(angle(s.capB - s.cap)) / .23, 0, 1)) : 0; s.cap = angle(s.cap + borne(angle(s.capB - s.cap), -.23, .23) * (u < 1 ? 1.1 * Math.sin(PI * u) : 0) * dt * s.vs); }
      if (n === 'camoufle') av = s.avance || 0;
      s.allure = av; s.p.x += Math.sin(s.cap) * av * dt; s.p.z += Math.cos(s.cap) * av * dt; s.v.set(Math.sin(s.cap) * av, 0, Math.cos(s.cap) * av); SABLE.poser(s, dt);
      var c = n === 'camoufle' ? 'cavite' : n; w[c] = 1; A = s.action(c); if (A) { A.timeScale = 0; A.time = s.ph * A.getClip().duration; } s.melanger(w, .16, dt);
    },
    finir: function (s, dt) {          // nageoires plantées dans le sable pendant la poussée : le corps passe au-dessus, elles ne glissent pas
      s.erreurPied = 0; if (s.geste2 === 'rampe' && s.niveau !== 'loin') { var P = s.monde.plage; NAG.forEach(function (n, i) {
        var m = s.os['av_bout_' + n], q = s.pasN[i], z = lisse(.02, .10, s.ph) * (1 - lisse(POUSSE - .09, POUSSE - .01, s.ph)); posM(m, _v3); if (s.ph < .10 || !q.a) { q.a = (q.a || new T.Vector3()).copy(_v3); q.a.y = P.hauteur(_v3.x, _v3.z) + .012 * s.k; q.p = null; }
        if (z > .001) { _v2.copy(_v3).lerp(q.a, z); var b = _v2.clone(), e = ik(s.os['av_sup_' + n], s.os['av_main_' + n], m, b); if (z > .999) s.erreurPied = Math.max(s.erreurPied, e); }
      }); } else if (s.niveau !== 'loin') { var S0 = s.monde.plage; NAG.forEach(function (n) { var m = s.os['av_bout_' + n]; posM(m, _v3); var y = S0.hauteur(_v3.x, _v3.z) + (s.actif ? -.01 : .014) * s.k; if (_v3.y < y) { _v2.copy(_v3); _v2.y = y; ik(s.os['av_sup_' + n], s.os['av_main_' + n], m, _v2.clone()); } }); }          // la cavité a un bord : la nageoire repose dessus au lieu d'y disparaître
      s.tete(['cou1', 'cou2', 'tete'], s.geste2 === 'souffle' ? s.regardBut : null, [.6, .4], .5, dt, 0); s.paupieres(dt, 0);
    }
  };
  var MOTEURS = { vol: OISEAU, branche: BRANCHE, nage: NAGE, sable: SABLE };

  /* ============================================================ comportements */
  function dansZone(s, r, y) { var z = s.monde.zone, a = s.r() * 2 * PI, d = Math.sqrt(s.r()) * z.r * (r || 1); return new T.Vector3(z.c[0] + Math.cos(a) * d, y, z.c[1] + Math.sin(a) * d); }
  /* Une place libre : personne dessus, et de quoi loger le corps de cet oiseau sans qu'il entre dans le tronc (KwFX_CONTACTS). */
  function ouvert(p, s) { return (!p.pris || p.pris === s) && (!s.contact || s.monde.contacts.place(s, p).ok); }
  function capPose(s, pe, ref) { var E = s.contact && s.monde.contacts.place(s, pe).caps, ax = Math.atan2(pe.axe[0], pe.axe[2]), L = E && E.length ? E : pe.cap != null ? [pe.cap] : [ax + PI / 2, ax - PI / 2]; return L.slice().sort(function (a, b) { return Math.abs(angle(a - ref)) - Math.abs(angle(b - ref)); })[0]; }
  /* La courbe d'arrivée : plusieurs allures essayées, on garde la première qui passe à côté du tronc et des branches. Après un long moment sans issue, on se pose quand même. */
  function finale(s, pe, cap, fin, d) {
    var f = s.fiche.vol, D = Math.max(f.finaleT || .9, 2 * d / Math.max(s.allure, 2)), E = [1, 1.3, .8, 1.7], i, bout = [Math.sin(cap) * .6, pe.sol ? -.25 : f.remonte || 1.1, Math.cos(cap) * .6], A = { t: 0, a: s.p.clone(), va: s.v.clone().setY(s.vy), b: fin, cap0: s.cap, cap: s.cap + angle(cap - s.cap), d: D }; if (!s.contact) return A;
    for (i = 0; i < E.length; i++) { A.d = Math.max(D * E[i], .5); if (s.monde.contacts.courbe(s, A, bout)) return A; } A.d = D; return s.apT > 24 ? A : null;
  }
  /* La place de départ d'un oiseau posé : libre, avec de quoi loger son corps, et le côté où il se tourne. */
  function depart(s, l) { var o = l.filter(function (p) { return ouvert(p, s); }); if (!o.length) o = l; var pe = o.filter(function (p) { return p.haut; })[0] || o[0]; if (!pe) return null; return { pe: pe, cap: s.contact ? capPose(s, pe, pe.cap != null ? pe.cap : Math.atan2(pe.axe[0], pe.axe[2]) + PI / 2) : pe.cap != null ? pe.cap : Math.atan2(pe.axe[0], pe.axe[2]) + PI / 2 }; }
  function perche(s, basse, genre, sauf) { var L0 = s.monde.perches.filter(function (p) { return p !== sauf && (!p.pris || p.pris === s) && (genre ? p.genre === genre : !p.genre || p.genre === 'branche'); }), l = L0.filter(function (p) { return ouvert(p, s); }), b = null, m = 1e9; if (!l.length) l = L0; l.forEach(function (p) { var d = Math.hypot(p.p[0] - s.p.x, p.p[2] - s.p.z) * (.6 + s.r() * .8); if (d < m) { m = d; b = p; } }); if (s.perche && s.perche.pris === s) s.perche.pris = null; if (b) b.pris = s; return b; }
  function decoller(s) { if (s.mode === 'pose' || s.mode === 'sol' || s.mode === 'eau') { if (s.perche) s.perche.pris = null; s.sommeil = false; OISEAU.envol(s); } if (s.mode === 'approche' && !s.ap) s.mode = 'vol'; return s.mode === 'vol' || (s.mode === 'envol' && s.enT > .5); }
  function sePoser(s, dt) { if (s.mode === 'pose') return true; if (s.mode === 'sol' || s.mode === 'eau') { decoller(s); return false; } if (s.mode === 'vol') { var p = perche(s, 0, s.fiche.perchoir); if (!p) return false; OISEAU.poserSur(s, p); } return false; }
  function lisserVol(s) { s.plonge = 0; s.pique = 0; s.planeur = 0; s.effortMax = null; s.pattesBut = 0; s.vBut = s.fiche.vol.vitesse; s.penche = 0; s.regardBut = null; }
  /* Un point à regarder par curiosité : devant l'animal le plus souvent (72° de chaque côté), par-dessus l'épaule une fois sur sept, jamais dans son dos. */
  function devant(s, d, bas, haut) { var u = s.r() * 2 - 1, v = Math.abs(u), a = s.cap + (u < 0 ? -1 : 1) * (v < .85 ? v / .85 * 1.25 : 1.25 + (v - .85) / .15 * .7), y = mel(bas, haut, s.r()), l = d * (.35 + .65 * s.r()); return new T.Vector3(s.p.x + Math.sin(a) * l, s.p.y + y, s.p.z + Math.cos(a) * l); }
  function oisif(s, dt) {          // petits gestes de vie : regarder, lisser ses plumes, se secouer, se gratter
    s.gesteT -= dt; if (s.gesteT < 0 && !s.geste) { var g = s.fiche.gestesPose, n = g[Math.floor(s.r() * g.length)]; if (n === 'regard') { s.regardBut = devant(s, 4, -1.2, 1.8); s.gesteT = .6 + 1.6 * s.r(); } else { s.regardBut = null; s.jouer(n); s.gesteT = s.geste.d + 1 + 3 * s.r(); } }
    if (s.monde.visiteur && s.visD < (s.fiche.sens.alerte || 8) * 2) s.regardBut = s.monde.visiteur.p;
  }
  var COMPORTEMENTS = {
    /* ---------- papangue ---------- */
    papangue: {
      fuite: { debut: function (s) { lisserVol(s); var v = s.monde.visiteur ? s.monde.visiteur.p : s.p.clone().add(new T.Vector3(1, 0, 0)), d = s.p.clone().sub(v).setY(0); if (d.lengthSq() < .01) d.set(1, 0, 0); s.et.but = s.p.clone().add(d.normalize().multiplyScalar(s.monde.zone.r * .8)); s.et.but.y = s.monde.hauteurSol(s.et.but.x, s.et.but.z) + 14; s.et.t = 0; }, tick: function (s, dt) { s.et.t += dt; if (!decoller(s)) return 0; s.but.copy(s.et.but); s.vBut = s.fiche.vol.vitesse * 1.35; s.effortMax = 1; s.rafale = 1; return s.et.t > 6 ? 1 : 0; } },
      dormir: { tick: function (s, dt) { if (!sePoser(s, dt)) return 0; if (s.t - (s.atterri || 0) > 2) s.sommeil = true; s.regardBut = null; return 0; }, fin: function (s) { s.sommeil = false; } },
      abri: { tick: function (s, dt) { if (!sePoser(s, dt)) return 0; s.gesteT -= dt; if (s.gesteT < 0 && !s.geste) { s.jouer('secouer'); s.gesteT = 5 + 5 * s.r(); } return 0; } },
      perche: { debut: function (s) { lisserVol(s); s.et.t = 0; }, tick: function (s, dt) { if (!sePoser(s, dt)) return 0; s.et.t += dt; oisif(s, dt); return s.et.t > 26 / Math.sqrt(s.accelere) + 6 && s.besoins.fatigue < .25 ? 1 : 0; } },
      chasse: {          // vol lent, ailes en V, à un à trois mètres au-dessus de la végétation, puis l'attaque
        debut: function (s) { lisserVol(s); s.et = { ph: 0, t: 0, y: 1.6 + 1.2 * s.r() }; }, tick: function (s, dt) {
          var e = s.et, M = s.monde; if (e.ph < 2 && s.mode !== 'frappe' && !decoller(s)) return 0; e.t += dt; if (e.ph === 0) {
            s.vBut = s.fiche.vol.chasse; s.effortMax = .55; if (!e.b || Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 5) e.b = dansZone(s, .9, 0); s.but.copy(e.b); if (e.vu !== e.b) { e.vu = e.b; e.nb = (e.nb || 0) + 1; var pv = M.proies.find(function (p) { return !p.prise; }); if (pv && e.nb % 3 === 0) { e.b.x = pv.p.x + (s.r() - .5) * 12; e.b.z = pv.p.z + (s.r() - .5) * 12; } } var av = s.p.clone().addScaledVector(s.v, .5); s.but.y = Math.max(M.hauteurSol(av.x, av.z), M.hauteurSol(s.p.x, s.p.z)) + e.y; s.regardBut = _v1.set(s.p.x + s.v.x * .8 + Math.sin(s.t * 1.3) * 3, s.but.y - e.y, s.p.z + s.v.z * .8 + Math.cos(s.t * .9) * 3).clone();
            var pr = M.proies.find(function (p) { return !p.prise && Math.hypot(p.p.x - s.p.x, p.p.z - s.p.z) < 9; }); if (pr && e.t > 4) { e.pr = pr; e.ph = 1; e.a = 0; } return e.t > 60 ? 2 : 0;
          }
          if (e.ph === 1) {          // volte-face, il ralentit au-dessus de la proie, puis se laisse tomber serres en avant
            var p = e.pr.p, d = Math.hypot(p.x - s.p.x, p.z - s.p.z), sr = M.hauteurSol(p.x, p.z), er = Math.abs(angle(Math.atan2(p.x - s.p.x, p.z - s.p.z) - s.cap)); s.regardBut = p; e.a += dt; if (s.mode === 'frappe') return 0;
            if (s.touche) { s.touche = false; e.pr.prise = true; e.pr.par = s; s.charge = e.pr; e.ph = 2; e.a = 0; lisserVol(s); return 0; }
            if (d < 2.2 && !e.loin) e.loin = true; else if (d > 5.6) e.loin = false; if (e.loin) s.but.set(s.p.x + Math.sin(s.cap) * 12, sr + 2.0, s.p.z + Math.cos(s.cap) * 12); else s.but.set(p.x, sr + 2.0, p.z);          // trop près : il passe, s'éloigne et revient
            s.vBut = mel(3.6, s.fiche.vol.chasse, borne(d / 9, 0, 1)); s.penche = 1.05; s.plonge = 4.5; if (d > 2.4 && d < 6.5 && er < .45 && s.p.y - p.y < 3.4 && s.p.y - p.y > .8) { OISEAU.frapper(s, e.pr); return 0; }
            if (e.a > 20) { e.ph = 0; e.t = 5; e.b = null; lisserVol(s); } return 0;
          }
          if (e.ph === 2) { if (s.monde.femelle && s.monde.femelle(s)) return 1; e.a += dt; if (e.a < 2.2 && s.mode === 'vol') { s.but.set(s.p.x + Math.sin(s.cap) * 20, s.p.y + 4, s.p.z + Math.cos(s.cap) * 20); s.effortMax = 1; s.rafale = 1; return 0; } if (!sePoser(s, dt)) return 0; e.c = (e.c || 0) + dt; if (!s.geste) { if (e.m) { s.charge.mangee = true; s.charge = null; s.besoins.faim = .05; return 1; } if (e.c > .8) { s.jouer('manger'); e.m = 1; } } } return 0;
        }, fin: function (s) { if (s.charge && !(s.monde.femelle && s.monde.femelle(s))) { s.charge.mangee = true; s.charge = null; } lisserVol(s); }
      },
      thermique: { debut: function (s) { lisserVol(s); var z = dansZone(s, .5, 0); s.et = { c: z, t: 0, a: s.r() * 6, r: 9 + 5 * s.r(), sens: s.r() < .5 ? 1 : -1 }; }, tick: function (s, dt) { if (!decoller(s)) return 0; var e = s.et; e.t += dt; e.a += e.sens * dt * s.fiche.vol.vitesse * .75 / e.r; s.planeur = 2; s.vBut = s.fiche.vol.vitesse * .75; s.but.set(e.c.x + Math.cos(e.a + e.sens * .7) * e.r, Math.min(s.p.y + 1.1, s.monde.hauteurSol(e.c.x, e.c.z) + s.monde.zone.h), e.c.z + Math.sin(e.a + e.sens * .7) * e.r); s.regardBut = _v1.set(e.c.x, 0, e.c.z).clone(); if (s.vy > .5) s.vy = .5; return e.t > 34 ? 1 : 0; }, fin: lisserVol },
      parade: {          // le mâle monte, plonge ailes repliées, tourne sur lui-même et remonte
        debut: function (s) { lisserVol(s); s.et = { n: 0, ph: 0, t: 0, y0: s.monde.hauteurSol(s.p.x, s.p.z) + 9 }; }, tick: function (s, dt) {
          if (!decoller(s)) return 0; var e = s.et; e.t += dt; s.but.set(s.p.x + Math.sin(s.cap) * 20, s.p.y, s.p.z + Math.cos(s.cap) * 20); var z = s.monde.zone; if (Math.hypot(s.p.x - z.c[0], s.p.z - z.c[1]) > z.r * .7) s.but.set(z.c[0], s.p.y, z.c[1]);
          if (e.ph === 0) { s.but.y = e.y0 + 12; s.effortMax = 1; s.rafale = 1; s.pique = vers(s.pique, 0, .1, dt); if (s.p.y > e.y0 + 9) { e.ph = 1; e.v = 0; } } else { s.plonge = 9; s.but.y = e.y0 - 6; s.pique = vers(s.pique, 1, .12, dt); e.v += dt; s.vrille = lisse(.25, 1.15, e.v) * 2 * PI; if (s.p.y < e.y0 + 1.5) { e.ph = 0; e.n++; s.plonge = 0; s.vrille = 0; if (e.n >= 3) return 1; } } return 0;
        }, fin: function (s) { s.vrille = 0; lisserVol(s); }
      },
      territoire: {          // vol d'intimidation : poitrine en avant, ailes en V, pattes pendantes, cris
        debut: function (s) { lisserVol(s); s.et = { t: 0, c: s.p.clone(), a: 0 }; }, tick: function (s, dt) { if (!decoller(s)) return 0; var e = s.et, i = s.intrus && s.intrus.p || e.c; e.t += dt; e.a += dt * .7; s.pattesBut = 1; s.planeur = 1; s.vBut = s.fiche.vol.vitesse * .7; s.but.set(i.x + Math.cos(e.a) * 7, i.y + 2.5, i.z + Math.sin(e.a) * 7); s.regardBut = i; s.crie = Math.sin(e.t * 7) > .2 ? 1 : 0; return e.t > 14 ? 1 : 0; }, fin: function (s) { s.crie = 0; s.intrus = null; lisserVol(s); }
      },
      passage: {          // le mâle lâche la proie, la femelle l'attrape en vol sous lui
        debut: function (s) { lisserVol(s); s.et = { t: 0, ph: 0 }; s.partenaire = s.monde.partenaire(s); if (s.variante.id === 'male' && !s.charge) { s.charge = s.monde.nouvelleProie(s.p); s.charge.prise = true; s.charge.par = s; } }, tick: function (s, dt) {
          var a = s.partenaire, e = s.et; if (!a) return 2; if (e.ph < 2 && !decoller(s)) return 0; e.t += dt; var male = s.variante.id === 'male', ma = male ? s : a, fe = male ? a : s, z = s.monde.zone, y = s.monde.hauteurSol(ma.p.x, ma.p.z) + 9;
          if (male) { if (!e.b || Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 6) e.b = dansZone(s, .7, 0); s.but.set(e.b.x, y, e.b.z); s.vBut = s.fiche.vol.vitesse * .62; s.pattesBut = .8; if (e.ph === 0 && fe.p.distanceTo(s.p) < 2.6 && fe.p.y < s.p.y - .8 && s.charge) { s.charge.par = null; s.charge.chute = { v: s.v.clone().multiplyScalar(.92) }; fe.attrape = s.charge; s.charge = null; e.ph = 1; e.t = 0; } if (e.ph === 1 && e.t > 4) return 1; return e.t > 45 ? 2 : 0; }
          var c = s.attrape; if (c && c.chute) { s.but.copy(c.p).addScaledVector(s.v, .25); s.vBut = 9; s.plonge = 6; s.penche = 1.1; s.regardBut = c.p; if (!e.gs) { s.jouer('serres', 1.3); e.gs = 1; } if (s.p.distanceTo(c.p) < 1.1 || c.p.y < s.monde.hauteurSol(c.p.x, c.p.z) + 1.4) { c.chute = null; c.par = s; s.charge = c; s.attrape = null; e.ph = 2; e.t = 0; lisserVol(s); } return 0; }
          if (e.ph === 2) { if (!sePoser(s, dt)) return 0; if (!s.geste) { if (e.m) { s.charge.mangee = true; s.charge = null; s.besoins.faim = .05; return 1; } s.jouer('manger'); e.m = 1; } return 0; }
          s.but.copy(ma.p).addScaledVector(ma.v, .9); s.but.y = ma.p.y - 1.3; s.vBut = borne(ma.p.distanceTo(s.p) * 1.1, 4, 12); s.regardBut = ma.p; return e.t > 45 ? 2 : 0;
        }, fin: lisserVol
      },
      pied: {          // il se pose dans une clairière, avance à petits pas, s'arrête, regarde, et plaque une petite proie de la patte
        debut: function (s) { if (s.mode === 'sol') { s.et = { t: 0, ph: 2, n: 0, a: 0 }; return; } lisserVol(s); var l = s.monde.clairieres, b = null, m = 1e9; (l || []).forEach(function (c) { var d = Math.hypot(c[0] - s.p.x, c[1] - s.p.z); if (d < m) { m = d; b = c; } }); s.et = { t: 0, ph: 0, c: b, n: 0, a: 0 }; },
        tick: function (s, dt) {
          var e = s.et, M = s.monde; if (!e.c) e.c = (M.clairieres || [])[0]; if (!e.c || !s.clips.debout) return 2; e.t += dt; if (e.t > 120) return 1;
          if (e.ph === 0) { if (!decoller(s)) return 0; var a = s.r() * 6.283, d = .5 * e.c[2] * Math.sqrt(s.r()), x = e.c[0] + Math.sin(a) * d, z = e.c[1] + Math.cos(a) * d; s.vBut = s.fiche.vol.chasse; OISEAU.poserSur(s, { p: [x, M.hauteurSol(x, z), z], axe: [1, 0, 0], rayon: 0, sol: true }); e.ph = 1; if (M.nouvellePetite) for (var i = M.proies.filter(function (p) { return p.petite && !p.prise; }).length; i < 2; i++) M.nouvellePetite(e.c); return 0; }
          if (e.ph === 1) { if (s.mode === 'sol') { e.ph = 2; e.a = 1.4 + s.r(); } else if (s.mode === 'vol') { e.ph = 0; } return 0; }
          if (s.mode !== 'sol') { e.ph = 0; return 0; } e.a -= dt;
          if (e.ph === 2) {          // arrêt : il regarde autour de lui, choisit
            s.vSBut = 0; if (e.a > 0) { if (!s.regardBut || s.r() < dt * .9) s.regardBut = devant(s, 3, -.45, -.1); return 0; }
            var pr = M.proies.filter(function (p) { return p.petite && !p.prise && !p.mangee; }).sort(function (a, b) { return a.p.distanceToSquared(s.p) - b.p.distanceToSquared(s.p); })[0]; if (!pr) { if (e.n >= 1 || !M.nouvellePetite) return 1; M.nouvellePetite(e.c); return 0; } e.pr = pr; e.ph = 3; e.a = 2.2 + 1.6 * s.r(); return 0;
          }
          var p = e.pr; if (e.ph === 3) {          // la marche : quelques pas, un arrêt, quelques pas
            if (p.prise || p.mangee) { e.ph = 2; e.a = .8; return 0; } s.regardBut = p.p; var dx = p.p.x - s.g.x, dz = p.p.z - s.g.z, l = Math.hypot(dx, dz), er = Math.abs(angle(Math.atan2(dx, dz) - s.cap)); s.capS = Math.atan2(dx, dz); if (l < .20 * s.k && er < .35) { s.vSBut = 0; if (s.vS < .06) { p.fige = true; s.stab = { t: 0, d: .24, de: s.appuis[1].a.clone(), but: p.p.clone() }; s.stab.but.y = M.hauteurSol(p.p.x, p.p.z) + .012; s.jouer('saisir', 1); e.ph = 4; e.a = 1; } return 0; }
            if (e.a < 0 && l > .5) { e.arr = (e.arr || 0) + dt; s.vSBut = 0; if (e.arr > .9 + s.r()) { e.arr = 0; e.a = 1.8 + 2 * s.r(); } return 0; } s.vSBut = er > .8 ? .15 : l < .45 ? .55 : 1; return 0;
          }
          if (e.ph === 4) { if (s.stab && s.stab.fini && !p.prise) { p.prise = true; p.par = s; } if (e.a < 0) { s.jouer('manger'); e.ph = 5; e.a = 3.7; } return 0; }
          if (e.ph === 5) { s.regardBut = null; if (e.a < 0) { p.mangee = true; s.stab = null; s.besoins.faim = Math.max(0, s.besoins.faim - .3); e.n++; e.ph = 2; e.a = 1.6; if (e.n >= 2 && s.impose !== 'pied') return 1; if (e.n >= 3) return 1; } return 0; } return 0;
        }, fin: function (s) { s.vSBut = 0; s.stab = null; s.regardBut = null; if (s.et && s.et.pr) s.et.pr.fige = false; if (s.mode === 'approche' && s.perche && s.perche.sol && !s.ap) s.mode = 'vol'; }
      }
    },
    /* ---------- endormi ---------- */
    endormi: {
      dormir: { debut: function (s) { s.marche = 0; }, tick: function (s, dt) { s.posture = 'dormir'; s.sommeil = true; s.paleBut = 1; s.vifBut = 0; s.sombreBut = 0; s.regardBut = null; return 0; }, fin: function (s) { s.posture = null; s.sommeil = false; s.paleBut = 0; } },
      parade: { debut: function (s) { s.et = { t: 0 }; s.marche = 0; }, tick: function (s, dt) { s.et.t += dt; s.posture = 'parade'; s.vifBut = s.variante.id === 'male' ? 1 : .8; if (s.rival) s.regardBut = s.rival.p; return s.et.t > 16 ? 1 : 0; }, fin: function (s) { s.posture = null; s.vifBut = 0; s.rival = null; s.regardBut = null; } },
      feuille: { debut: function (s) { s.et = { t: 0 }; s.marche = 0; }, tick: function (s, dt) { s.et.t += dt; s.posture = 'feuille'; s.sombreBut = .35; return s.et.t > 9 ? 1 : 0; }, fin: function (s) { s.posture = null; s.sombreBut = 0; } },
      fuite: { debut: function (s) { s.et = { t: 0 }; var v = s.monde.visiteur; if (v) { B_REP = s.branche.repere(s.s, B_REP); var d = _v1.copy(s.p).sub(v.p).dot(B_REP.t) >= 0 ? 1 : -1; if (d !== s.dir) s.tour = 1; } }, tick: function (s, dt) { s.et.t += dt; s.marche = s.tour ? 0 : 1.8; s.sombreBut = .5; s.vifBut = .35; return s.et.t > 9 ? 1 : 0; }, fin: function (s) { s.marche = 0; s.sombreBut = 0; s.vifBut = 0; } },
      chasse: {          // il repère d'un œil, vise des deux, avance s'il le faut, tire
        debut: function (s) { s.et = { t: 0, ph: 0 }; }, tick: function (s, dt) {
          var e = s.et, M = s.monde; e.t += dt; if (e.ph === 0) { var l = M.proies.filter(function (p) { return !p.prise && !p.mangee; }); if (!l.length) return 2; s.proie = l.sort(function (a, b) { return a.p.distanceTo(s.p) - b.p.distanceTo(s.p); })[0]; e.ph = 1; }
          var p = s.proie; if (!p || (p.mangee && e.ph < 3)) { s.marche = 0; return e.ph === 3 ? 1 : 2; } s.regardBut = p.p; var R = s.branche.repere(s.s, B_REP), rel = _v1.copy(p.p).sub(s.p), av = rel.dot(R.t) * s.dir, d = rel.length(), por = s.fiche.langue.portee * s.k;
          if (e.ph === 1) { s.vise = d < por * 1.6; if (d < por * .4) return 2; if (av < 0 && !s.tour) s.tour = 1; else if (!s.tour) s.marche = d > por * .92 ? .8 : 0; if (d < por * .95 && av > por * .22 && !s.tour && s.allure < .004) { e.ph = 2; e.a = 0; } var bout = (s.s > s.branche.longueur - .20 * s.k && s.dir > 0) || (s.s < .20 * s.k && s.dir < 0); return e.t > 40 || (bout && !s.tour && d > por && av > 0) ? 2 : 0; }          // proie hors de portée au bout de la branche
          if (e.ph === 2) { s.vise = true; e.a += dt; if (e.a > .9) { s.jouer('langue'); s.langueT = 0; e.ph = 3; } return 0; } return s.langueT == null ? 1 : 0;
        }, fin: function (s) { s.marche = 0; s.vise = false; if (s.langueT == null) s.proie = null; s.regardBut = null; }
      },
      marche: { debut: function (s) { s.et = { t: 0, d: 7 + 9 * s.r() }; }, tick: function (s, dt) { var e = s.et, m = .20 * s.k; e.t += dt; if ((s.s > s.branche.longueur - m && s.dir > 0) || (s.s < m && s.dir < 0)) s.tour = s.tour || 1; s.marche = s.tour ? 0 : 1; s.regardBut = null; return e.t > e.d && !s.tour ? 1 : 0; }, fin: function (s) { s.marche = 0; } },
      guet: { debut: function (s) { s.et = { t: 0, d: 6 + 8 * s.r() }; s.marche = 0; }, tick: function (s, dt) { s.et.t += dt; s.sombreBut = s.pluie > .4 || s.monde.heure < 8 ? .4 : 0; return s.et.t > s.et.d ? 1 : 0; } }
    },
    /* ---------- tortue verte ---------- */
    'tortue-verte': {
      respire: { debut: function (s) { s.et = { ph: 0, t: 0 }; s.posture = null; s.sommeil = false; }, tick: function (s, dt) { var e = s.et, M = s.monde, f = s.fiche.nage; e.t += dt; s.plane = false; if (e.ph === 0) { s.f = f.croisiere * 1.35; s.but.set(s.p.x + Math.sin(s.cap) * 2.2 * s.k, M.surface, s.p.z + Math.cos(s.cap) * 2.2 * s.k); if (s.p.y > M.surface - .10 * s.k) { e.ph = 1; s.posture = 'plane'; s.vPosture = .18 * s.k; s.but.y = M.surface; s.jouer('respire'); e.t = 0; } return 0; } if (e.ph === 1) { if (e.t > 1.4) s.air = 1; if (!s.geste) { e.ph = 2; e.t = 0; s.posture = null; var a = s.cap + (s.r() - .5); e.b = s.p.clone().add(new T.Vector3(Math.sin(a) * 4 * s.k, 0, Math.cos(a) * 4 * s.k)); e.b.y = M.fond(e.b.x, e.b.z) + .7 * s.k; } return 0; } s.but.copy(e.b); s.f = mel(f.plongee, f.descente, lisse(0, 9, e.t)); return e.t > 9 || s.p.y < e.b.y + .3 * s.k ? 1 : 0; }, fin: function (s) { s.posture = null; } },          // battements rapides en quittant la surface, puis lents
      fuite: { debut: function (s) { s.posture = null; s.sommeil = false; s.et = { t: 0 }; var v = s.monde.visiteur ? s.monde.visiteur.p : s.p, d = s.p.clone().sub(v).setY(0); if (d.lengthSq() < .001) d.set(1, 0, 0); s.et.b = s.p.clone().add(d.normalize().multiplyScalar(9 * s.k)); s.et.b.y = mel(s.monde.fond(s.et.b.x, s.et.b.z), s.monde.surface, .35); }, tick: function (s, dt) { s.et.t += dt; s.plane = false; s.f = s.fiche.nage.fuite; s.elan = 1.25; s.but.copy(s.et.b); return s.et.t > 7 ? 1 : 0; }, fin: function (s) { s.elan = 1; } },
      broute: { debut: function (s) { s.et = { t: 0, ph: 0 }; s.posture = null; var h = s.monde.herbiers, m = 1e9; h.forEach(function (x) { var d = Math.hypot(x[0] - s.p.x, x[2] - s.p.z) * (.7 + .6 * s.r()); if (d < m) { m = d; s.et.h = x; } }); }, tick: function (s, dt) { var e = s.et, f = s.fiche.nage; if (!e.h) return 2; e.t += dt; if (e.ph === 0) { var y = s.monde.fond(e.h[0], e.h[2]) + .20 * s.k, d = Math.hypot(e.h[0] - s.p.x, e.h[2] - s.p.z); s.f = f.croisiere; s.plane = d < 1.6 * s.k; s.freine = d < 1.3 * s.k; s.but.set(e.h[0], y + (d > 2 * s.k ? .4 * s.k : 0), e.h[2]); if (d < .75 * s.k || e.t > 40) { e.ph = 1; e.t = 0; s.posture = 'broute'; s.vPosture = .035 * s.k; s.but.y = y; } return 0; } s.besoins.faim = Math.max(0, s.besoins.faim - dt * .025); return e.t > 22 ? 1 : 0; }, fin: function (s) { s.posture = null; s.freine = false; s.plane = false; } },
      repos: { debut: function (s) { s.et = { ph: 0, t: 0, b: s.monde.abris[Math.floor(s.r() * s.monde.abris.length)] }; s.posture = null; }, tick: function (s, dt) { var e = s.et, b = e.b, d = Math.hypot(b[0] - s.p.x, b[2] - s.p.z); e.t += dt; if (e.ph === 0) { s.f = s.fiche.nage.descente; s.plane = d < 2 * s.k; s.freine = d < 1.2 * s.k; s.but.set(b[0], s.monde.fond(b[0], b[2]) + .11 * s.k, b[2]); if (d < .7 * s.k || e.t > 40) { e.ph = 1; s.posture = 'repos'; s.vPosture = 0; s.but.y = s.monde.fond(s.p.x, s.p.z) + .10 * s.k; } return 0; } s.sommeil = true; return 0; }, fin: function (s) { s.sommeil = false; s.posture = null; s.freine = false; s.plane = false; } },
      toilette: { debut: function (s) { s.et = { t: 0 }; s.vPosture = .03 * s.k; }, tick: function (s, dt) { s.et.t += dt; s.posture = 'toilette'; s.but.y = s.p.y; return s.et.t > 14 ? 1 : 0; }, fin: function (s) { s.posture = null; } },
      nage: { debut: function (s) { s.et = { t: 0 }; s.posture = null; }, tick: function (s, dt) { var e = s.et, M = s.monde; e.t += dt; s.f = s.fiche.nage.croisiere; if (!e.b || Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.2 * s.k) { e.b = dansZone(s, .85, 0); e.b.y = mel(M.fond(e.b.x, e.b.z) + .5 * s.k, M.surface - .5 * s.k, .15 + .55 * s.r()); } s.but.copy(e.b); s.plane = Math.sin(e.t * .33) > .55; s.regardBut = s.visD < 6 && s.monde.visiteur ? s.monde.visiteur.p : null; return e.t > 24 ? 1 : 0; }, fin: function (s) { s.plane = false; } },
      ponte: { debut: function (s) { s.et = { t: 0 }; }, tick: function () { return 2; } }          // se joue sur la plage : créer l'animal avec moteur 'sable' et comportement 'tortue-verte-plage'
    },
    /* ---------- tortue verte, la nuit de la ponte ---------- */
    'tortue-verte-plage': {
      ponte: {
        debut: function (s) { if (!s.etape) PONTE.aller(s, 'montee'); },
        tick: function (s, dt) { return PONTE.tick(s, dt); }
      },
      mer: { tick: function (s) { s.geste2 = 'souffle'; s.objet.visible = false; return 0; } }
    }
  };
  /* La ponte, étape par étape. En vrai elle dure près d'une heure et demie (DORIS) : ici les gestes gardent leur vitesse, on en montre moins. */
  var PONTE = {
    etapes: ['montee', 'cavite', 'puits', 'oeufs', 'rebouche', 'camoufle', 'retour'], duree: { cavite: 26, puits: 35, rebouche: 21, camoufle: 26 }, OEUFS: 100,
    aller: function (s, id) {
      var P = s.monde.plage, i = PONTE.etapes.indexOf(id), E = P.etat; if (i < 0) return; s.etape = id; s.etT = 0; s.vs = 1; s.coup = 0; s.avance = 0; s.derange = false; s.fini = false; s.objet.visible = true;
      if (s.etSaut !== false) { E.cavite = i > 1 ? 1 : 0; E.puits = i > 2 ? 1 : 0; E.rebouche = i > 4 ? 1 : 0; E.camoufle = i > 5 ? 1 : 0; P.remettre(i > 0, i > 3 ? PONTE.OEUFS : 0); s.pondus = i > 3 ? PONTE.OEUFS : 0; var n = P.nid; if (i === 0) { s.p.set(P.depart[0], 0, P.depart[1]); } else s.p.set(n.x, 0, n.z + (i > 5 ? P.camoufle : 0)); s.cap = s.capB = 0; s.ph = 0; for (var j = 0; j < 40; j++) SABLE.poser(s, .1); }
      s.etSaut = true; s.geste2 = i === 0 || i === 6 ? 'rampe' : id; if (id === 'oeufs') { s.vs = 1.7; s.ph = 0; }
    },
    suivante: function (s) { var i = PONTE.etapes.indexOf(s.etape); s.etSaut = false; PONTE.aller(s, PONTE.etapes[i + 1]); },
    tick: function (s, dt) {
      var P = s.monde.plage, E = P.etat, n = P.nid, e = s.etape, D = PONTE.duree[e]; s.etT += dt; s.regardBut = s.monde.visiteur ? s.monde.visiteur.p : null;
      if (s.besoins.peur > .55 && /montee|cavite|puits/.test(e)) { s.derange = true; s.etSaut = false; PONTE.aller(s, 'retour'); s.derange = true; return 0; }          // dérangée avant la ponte, elle repart sans pondre
      if (e === 'montee' || e === 'retour') {          // cinq poussées, puis un arrêt pour respirer : elle ne respire pas en rampant (Jackson et Prange 1979)
        if (s.geste2 === 'souffle') { if (s.tourne) { s.geste2 = 'rampe'; s.ph = 0; s.coup = 0; } }
        else { P.trace(s); if (s.tourne && s.coup >= 5) { s.geste2 = 'souffle'; s.ph = 0; s.coup = 0; } }
        if (e === 'montee') { s.capB = Math.atan2(n.x - s.p.x, Math.max(.6, n.z - s.p.z)); if (s.p.z >= n.z - .04) { s.p.z = Math.min(s.p.z, n.z); PONTE.suivante(s); } return 0; }
        var b = P.sortie; s.capB = Math.atan2(b[0] - s.p.x, b[1] - s.p.z); if (Math.abs(angle(s.capB - s.cap)) > 1.6) s.capB = s.cap + 1.5; if (s.p.z < b[1] + .5) { s.fini = true; return 1; } return 0;
      }
      if (e === 'cavite') { E.cavite = lisse(0, D, s.etT); if (s.phAv < .10 && s.ph >= .10 || (s.phAv > .9 && s.ph >= .10 && s.ph < .3)) lancer(s, 26, 1); if (s.etT > D && s.tourne) { E.cavite = 1; PONTE.suivante(s); } return 0; }
      if (e === 'puits') { E.puits = borne(s.etT / D, 0, 1); [.40, .90].forEach(function (q, i) { if (s.phAv < q && s.ph >= q) { var m = s.os['ar_main_' + (i ? 'D' : 'G')]; P.jet(posM(m, _v1).clone(), _v2.set((i ? -1 : 1) * .5, .5, -.1).applyAxisAngle(_v3.set(0, 1, 0), s.cap).clone(), 9); } }); if (s.etT > D && s.tourne) { E.puits = 1; PONTE.suivante(s); } return 0; }
      if (e === 'oeufs') { if (s.phAv < .28 && s.ph >= .28 && s.pondus < PONTE.OEUFS) { s.lot = 2 + (s.r() < .5 ? 1 : 0); s.lotT = 0; } if (s.lot > 0) { s.lotT -= dt; if (s.lotT <= 0) { s.lotT = .16; s.lot--; s.pondus++; P.oeuf(posM(s.os.queue, _v1).clone()); if (s.pondus >= PONTE.OEUFS) s.lot = 0; } } if (s.pondus >= PONTE.OEUFS && s.tourne) { s.fait = (s.fait || 0) + 1; if (s.fait > 1) { s.fait = 0; PONTE.suivante(s); } } return 0; }
      if (e === 'rebouche') { E.rebouche = lisse(0, D * .8, s.etT); if (s.etT > D && s.tourne) { E.rebouche = 1; PONTE.suivante(s); } return 0; }
      if (e === 'camoufle') { E.camoufle = lisse(0, D, s.etT); s.avance = P.camoufle / D; if (s.phAv < .10 && s.ph >= .10) lancer(s, 34, 1.15); if (s.etT > D && s.tourne) { E.camoufle = 1; PONTE.suivante(s); } return 0; }
      return 1;
    }
  };
  function lancer(s, n, f) { ['G', 'D'].forEach(function (c) { var p = posM(s.os['av_main_' + c], _v1).clone(); s.monde.plage.jet(p, _v2.set((c === 'G' ? 1 : -1) * .35, .95 * f, -1.9 * f).applyAxisAngle(_v3.set(0, 1, 0), s.cap).clone(), n); }); if (s.monde.surSon) s.monde.surSon('tortue-sable', s, f); }
  var B_REP = {};
  /* Qui passe avant quoi. Chaque ligne : [comportement, condition]. La première condition vraie gagne ; un comportement demandé par la personne passe d'abord. */
  var PRIORITES = {
    papangue: [['fuite', function (s) { return s.besoins.peur > .55; }], ['dormir', function (s) { return s.nuit; }], ['abri', function (s) { return s.pluie > .55 || s.monde.meteo.orage; }], ['territoire', function (s) { return !!s.intrus; }], ['passage', function (s) { return s.appelPassage; }], ['pied', function (s) { return s.courant === 'pied' || (s.besoins.faim > .55 && !(s.repu > s.t) && s.courant !== 'chasse' && !!s.clips.debout && !!(s.monde.clairieres && s.monde.clairieres.length) && s.goutPied()); }], ['chasse', function (s) { return s.courant === 'chasse' || (s.besoins.faim > .55 && !(s.repu > s.t)); }], ['parade', function (s) { return s.variante.id !== 'jeune' && (s.courant === 'parade' || (s.besoins.curiosite > .72 && s.besoins.fatigue < .5)); }], ['perche', function (s) { return s.besoins.fatigue > .6 || (s.courant === 'perche'); }], ['thermique', function (s) { return true; }]],
    endormi: [['dormir', function (s) { return s.nuit; }], ['fuite', function (s) { return s.besoins.peur > .75; }], ['feuille', function (s) { return s.besoins.peur > .35; }], ['parade', function (s) { return !!s.rival; }], ['chasse', function (s) { return s.courant === 'chasse' || (s.besoins.faim > .45 && !(s.repu > s.t) && s.monde.proies.some(function (p) { return !p.prise && !p.mangee; })); }], ['marche', function (s) { return s.courant === 'marche' || s.besoins.curiosite > .45 && s.pluie < .5; }], ['guet', function () { return true; }]],
    'tortue-verte-plage': [['ponte', function (s) { return !s.fini; }], ['mer', function () { return true; }]],
    'tortue-verte': [['respire', function (s) { return s.air < .12 || s.courant === 'respire'; }], ['fuite', function (s) { return s.besoins.peur > .6; }], ['repos', function (s) { return s.nuit || s.besoins.fatigue > .75 || (s.courant === 'repos' && s.besoins.fatigue > .15); }], ['broute', function (s) { return s.courant === 'broute' || (s.besoins.faim > .5 && s.monde.herbiers.length); }], ['toilette', function (s) { return s.courant === 'toilette' || s.besoins.curiosite > .8; }], ['nage', function () { return true; }]]
  };
  function arbreDe(s) {
    var bt = U().bt, id = s.compId, C = COMPORTEMENTS[id], pr = PRIORITES[id];
    function noeud(nom, test) {
      return bt.condition(nom, test, bt.tache(nom, function (ctx) {
        var c = C[nom]; if (s.courant !== nom) { if (s.courant && C[s.courant] && C[s.courant].fin) C[s.courant].fin(s); s.courant = nom; s.et = {}; if (c.debut) c.debut(s); }
        var r = c.tick(s, ctx.dt) || 0; if (r) { if (c.fin) c.fin(s); s.courant = null; if (s.impose === nom) s.impose = null; if (nom === 'marche' || nom === 'thermique' || nom === 'toilette' || nom === 'parade') s.besoins.curiosite *= .3; if (nom === 'chasse') s.repu = s.t + (r === 2 ? 20 : 5); if (nom === 'passage') s.appelPassage = false; return r === 1; } return bt.EN_COURS;
      }));
    }
    var l = Object.keys(C).map(function (n) { return noeud(n, function () { return s.impose === n; }); }); pr.forEach(function (x) { l.push(noeud(x[0], function () { return !s.impose && x[1](s); })); });
    var A = bt.arbre(bt.selecteurPrioritaire.apply(null, l), { blackboard: {} }); return A;
  }

  /* ============================================================ le monde */
  function monde(o) {
    T = T || o.THREE; outils(); var M = { hauteurSol: o.hauteurSol || function () { return 0; }, fond: o.fond || o.hauteurSol || function () { return -4; }, surface: o.surface || 0, paroi: o.paroi || null, zone: o.zone || { c: [0, 0], r: 40, h: 25 }, perches: o.perches || [], branche: o.branche || null, herbiers: o.herbiers || [], abris: o.abris || [[0, 0, 0]], clairieres: o.clairieres || null, plage: o.plage || null, nouvellePetite: o.nouvellePetite || null, surSon: null, proies: [], animaux: [], sons: [], visiteur: null, meteo: { pluie: 0, vent: .2, orage: false }, heure: o.heure == null ? 10 : o.heure };
    M.nuit = function () { return M.heure < 5.6 || M.heure > 18.6; };
    M.bruit = function (p, f) { M.sons.push({ p: new T.Vector3().fromArray(p), f: f == null ? 1 : f, t: 0 }); };
    M.ajouter = function (a) { M.animaux.push(a); return a; }; M.retirer = function (a) { var i = M.animaux.indexOf(a); if (i >= 0) M.animaux.splice(i, 1); a.liberer(); };
    M.partenaire = function (s) { return M.animaux.find(function (a) { return a !== s && a.fiche.id === s.fiche.id && a.variante.id !== s.variante.id && a.variante.id !== 'jeune'; }) || null; };
    M.femelle = function (s) { return s.variante.id === 'male' && !!M.partenaire(s); };
    M.nouvelleProie = o.nouvelleProie || function (p) { var x = { p: p.clone(), prise: false }; M.proies.push(x); return x; };
    M.maj = function (dt, cam, h) {
      dt = Math.min(dt, .1); if (cam) M.oeil = cam.position; M.sons.forEach(function (x) { x.t += dt; }); M.sons = M.sons.filter(function (x) { return x.t < 1; });
      M.animaux.forEach(function (a) {
        // rencontres : deux mâles endormis qui se voient, un papangue qui rapporte une proie à sa femelle
        if (a.fiche.id === 'endormi' && a.variante.id === 'male' && !a.rival && !(a.calme > a.t)) { var r = M.animaux.find(function (b) { return b !== a && b.fiche.id === 'endormi' && b.variante.id === 'male' && b.p.distanceTo(a.p) < .5; }); if (r) { a.rival = r; a.calme = a.t + 45; } }
        if (a.charge && M.femelle(a) && a.courant !== 'passage') { var f = M.partenaire(a); a.appelPassage = f.appelPassage = true; }
        if (cam) a.detail(cam, h || 800); a.maj(dt);
        if (a.vrille) a.corps.rotation.z = a.vrille; else a.corps.rotation.z = 0;
        if (a.crie && a.os.mandibule) { tournerMonde(a.os.mandibule, _q2.setFromAxisAngle(_v4.set(1, 0, 0).applyQuaternion(rotM(a.os.tete, _q1)), .3)); }
        if (a.charge) { if (a.fiche.bec) { posM(a.os.mandibule, a.charge.p); _v1.set(0, a.fiche.bec, 0).applyQuaternion(rotM(a.os.tete, _q1)); a.charge.p.add(_v1); } else posM(a.os.d2_G || a.os.d1_G, a.charge.p).y -= .02; }
      });
      M.proies.forEach(function (p) { if (p.chute) { p.chute.v.y -= G * dt * .6; p.p.addScaledVector(p.chute.v, dt); } if (p.maj) p.maj(dt); }); M.proies = M.proies.filter(function (p) { if (p.mangee && p.oter) p.oter(); return !p.mangee; });
    };
    return M;
  }
  /* ============================================================ les sons */
  /* Chaque animal signale ce qu'il fait par M.surSon(nom, animal, force) ; B.sons() le joue. Aucun son avant un toucher, aucune voix. */
  /* Voix d'une espèce : fiche.voix = { aile, chant, cri, alarme, en: { comportement: [son, pause min, pause max], 'comportement:variante': … }, gestes: { geste: son } }. */
  function voix(s, e, S, c, neuf) {
    var V = s.fiche.voix, A = s.actions.battement, d = A && A.getClip().duration, x = A ? A.time / d : 0, g = s.geste && s.geste.n; if (V.aile && s.poids.battement > .3 && S.x != null && x < S.x - .5 && (!V.aileUn || (S.k = ((S.k || 0) + 1) % V.aileUn) === 0)) e(V.aile, s, .35 + .65 * Math.min(1, s.poids.battement)); S.x = x;
    if (g !== S.g) { if (g && V.gestes && V.gestes[g]) e(V.gestes[g], s, 1); else if (g === 'chant' && V.chant) e(V.chant, s, 1); else if ((g === 'cri' || g === 'huppe') && V.cri) e(V.cri, s, 1); else if (g === 'harpon' && V.harpon) e(V.harpon, s, 1); } S.g = g; if (neuf && c === 'fuite' && V.alarme) { e(V.alarme, s, 1); S.t = 3; }
    var r = V.en && (V.en[c + ':' + s.variante.id] || V.en[c]); if (r && S.t < 0) { e(r[0], s, 1); S.t = r[1] + (r[2] - r[1]) * s.r(); }
  }
  function bruiter(s, dt) {
    var e = s.monde.surSon; if (!e) return; var c = s.courant, S = s.bru = s.bru || { t: 0 }; S.t -= dt; var neuf = S.c !== c; S.c = c;
    if (s.fiche.voix) { voix(s, e, S, c, neuf); return; }
    if (s.moteur === 'vol') {
      var A = s.actions.battement, d = A && A.getClip().duration, x = A ? A.time / d : 0; if (s.poids.battement > .3 && S.x != null && x < S.x - .5) e('papangue-aile', s, .35 + .65 * Math.min(1, s.poids.battement)); S.x = x;
      if (s.geste && s.geste.n === 'cri' && !S.g) e('papangue-cri', s, .9); S.g = !!(s.geste && s.geste.n === 'cri');
      if (S.t < 0) { if (c === 'parade') { e('papangue-cri', s, 1); S.t = .9 + 1.0 * s.r(); } else if (c === 'territoire') { e('papangue-alarme', s, 1); S.t = 2.3 + s.r(); } else if (c === 'passage' && s.variante.id === 'femelle' && !s.charge) { e('papangue-cri', s, .8); S.t = 1.2 + 1.2 * s.r(); } else if (c === 'fuite' && neuf) { e('papangue-alarme', s, .9); S.t = 4; } }
    } else if (s.moteur === 'branche') {
      if (s.langueT != null && !S.l && s.langueT > .345) { e('endormi-langue', s, 1); S.l = 1; } if (s.langueT == null) S.l = 0; if (c === 'parade' && S.t < 0) { e('endormi-souffle', s, .8); S.t = 3.4 + 2 * s.r(); }
    } else if (s.moteur === 'nage') {
      var q = s.actions.respire; if (s.geste && s.geste.n === 'respire' && s.geste.t > .85 && !S.r) { e('tortue-souffle', s, 1); S.r = 1; } if (!(s.geste && s.geste.n === 'respire')) S.r = 0;
      if (s.posture === 'broute' && s.actions.broute) { var z = (s.actions.broute.time / s.actions.broute.getClip().duration * 3 + .25) % 1; if (S.z != null && S.z < .30 && z >= .30) e('tortue-broute', s, .9); S.z = z; }
    } else if (s.moteur === 'sable' && s.objet.visible) {
      if (s.geste2 === 'rampe' && s.phAv > s.ph) e('tortue-rampe', s, .9); if (s.geste2 === 'souffle' && s.phAv < .27 && s.ph >= .27) e('tortue-souffle', s, 1);
    }
  }
  var FICHIERS = { 'papangue-cri': ['papangue-cri-1', 'papangue-cri-2', 'papangue-cri-3'], 'papangue-alarme': ['papangue-alarme'], 'papangue-aile': ['papangue-aile'], 'papangue-pas': ['papangue-pas-1', 'papangue-pas-2', 'papangue-pas-3'], 'endormi-langue': ['endormi-langue'], 'endormi-souffle': ['endormi-souffle'], 'tortue-souffle': ['tortue-souffle'], 'tortue-broute': ['tortue-broute'], 'tortue-rampe': ['tortue-rampe'], 'tortue-sable': ['tortue-sable'], 'tortue-oeuf': ['tortue-oeuf'] };
  /* niveau, distance (m) où le son garde sa force, variation de hauteur */
  var REGLE = { 'papangue-cri': [.8, 9, .05], 'papangue-alarme': [.75, 9, .04], 'papangue-aile': [.38, 2.2, .10], 'papangue-pas': [.30, 1.6, .14], 'endormi-langue': [.45, .5, .08], 'endormi-souffle': [.5, .5, .06], 'tortue-souffle': [.8, 2.6, .05], 'tortue-broute': [.5, 1.8, .16], 'tortue-rampe': [.55, 2.6, .10], 'tortue-sable': [.55, 2.6, .12], 'tortue-oeuf': [.45, 1.2, .18] };
  function ajouterSons(f, r2) { Object.keys(f || {}).forEach(function (k) { FICHIERS[k] = f[k]; }); Object.keys(r2 || {}).forEach(function (k) { REGLE[k] = r2[k]; }); }
  function sons(o) {
    var AC = global.AudioContext || global.webkitAudioContext, M = o.monde, base = o.base || 'sons/', S = { actif: false, joues: [], pret: false }, ctx = null, maitre, tampon = {}, fond = null, nomFond = o.ambiance || null, cam = null, droite = null, vol = o.volume == null ? .8 : o.volume, en = 0;
    var paquet = null; function tout() { return paquet = paquet || fetch(base + 'index.json').then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); }).then(function (x) { return fetch(base + x.fichier).then(function (r) { if (!r.ok) throw new Error(x.fichier); return r.arrayBuffer(); }).then(function (b) { return { sons: x.sons, b: b }; }); }); }          // tous les sons sont bout à bout dans un seul fichier
    function lire(n) { return tampon[n] = tampon[n] || tout().then(function (P) { var q = P.sons[n]; if (!q) throw new Error(n); return P.b.slice(q[0], q[0] + q[1]); }).then(function (b) { return new Promise(function (ok, ko) { ctx.decodeAudioData(b, ok, ko); }); }).catch(function (e) { S.manque = (S.manque || []).concat(n); return null; }); }
    function jouer(n, a, f) {
      var l = FICHIERS[n]; if (!l || !S.actif || en > 9) return; var i = Math.floor(Math.random() * l.length), R = REGLE[n] || [.5, 2, .06], d = cam && a ? cam.distanceTo(a.p || a) : 1, g = R[0] * (f == null ? 1 : f) * Math.min(1, Math.pow(R[1] / Math.max(d, .01), 1.25)); if (g < .004) return; S.joues.push(n); if (S.joues.length > 200) S.joues.shift();
      lire(l[i]).then(function (b) { if (!b || !S.actif) return; var s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; s.playbackRate.value = (1 + (Math.random() * 2 - 1) * R[2]) * (a && a.k ? Math.pow(1 / a.k, .12) : 1); v.gain.value = g; s.connect(v); if (ctx.createStereoPanner && droite && a) { var p = ctx.createStereoPanner(), q = a.p || a; p.pan.value = borne(((q.x - cam.x) * droite.x + (q.z - cam.z) * droite.z) / Math.max(d, .1) * .8, -.9, .9); v.connect(p); p.connect(maitre); } else v.connect(maitre); en++; s.onended = function () { en--; }; s.start(); });
    }
    function ambiance(n) { nomFond = n; if (!S.actif) return; var v0 = fond; if (v0 && v0.n === n) return; if (v0) { v0.g.gain.setTargetAtTime(0, ctx.currentTime, .4); v0.s.stop(ctx.currentTime + 2.2); fond = null; } if (!n) return; var j = fond = { n: n, s: { stop: function () {} }, g: ctx.createGain() }; lire(n).then(function (b) { if (!b || fond !== j) return; j.s = ctx.createBufferSource(); j.s.buffer = b; j.s.loop = true; j.g.gain.value = 0; j.s.connect(j.g); j.g.connect(maitre); j.s.start(0, Math.random() * b.duration); j.g.gain.setTargetAtTime(.32, ctx.currentTime, .6); }); }
    S.lancer = function () { if (!AC) return false; if (!ctx) { ctx = new AC(); maitre = ctx.createGain(); maitre.gain.value = vol; if (ctx.createDynamicsCompressor) { var c = ctx.createDynamicsCompressor(); maitre.connect(c); c.connect(ctx.destination); S.sortie = c; } else maitre.connect(ctx.destination); S.ctx = ctx; } if (ctx.resume) ctx.resume(); S.actif = true; var n = nomFond; nomFond = null; ambiance(n); return true; };
    S.couper = function () { S.actif = false; if (fond) { try { fond.s.stop(); } catch (e) { /* pas lancé */ } fond = null; } if (ctx && ctx.suspend) ctx.suspend(); }; S.ambiance = ambiance; S.jouer = jouer; S.volume = function (v) { vol = v; if (maitre) maitre.gain.setTargetAtTime(v, ctx.currentTime, .05); };
    S.brancher = function (m) { if (M && M.surSon === jouer) M.surSon = null; M = m; if (M) M.surSon = jouer; }; S.maj = function (c) { cam = cam || new T.Vector3(); droite = droite || new T.Vector3(); cam.setFromMatrixPosition(c.matrixWorld); droite.setFromMatrixColumn(c.matrixWorld, 0); }; S.brancher(M); return S;
  }
  function creer(mod, o) { if (!U()) throw new Error('KwFX_BESTIAIRE a besoin de KwFX_UNREAL (kwelafe-fx-unreal.js)'); var a = new Animal(mod, o); if (o.monde) o.monde.ajouter(a); return a; }

  var SAVOIR = {
    sujet: 'animaux de La Réunion vivants', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-bestiaire.js',
    resume: 'Un animal se reconnaît à sa silhouette, puis à sa façon de bouger. Chaque espèce est modelée dans Blender (os aux vraies articulations, plumes et écailles peintes une par une), puis ce module lui donne des besoins, un arbre de comportement, un moteur de déplacement (vol, branche, nage) et des réactions à la personne, à l\'heure, à la météo et aux autres animaux.',
    types: [
      { id: 'vol', nom: 'Vol', regle: 'Séries de battements puis plané, virage par l\'inclinaison, tête tenue à l\'horizontale, finale par en dessous du perchoir, pieds tenus par cinématique inverse.' },
      { id: 'branche', nom: 'Marche sur branche', regle: 'Chaque pied à l\'appui est un point fixe de la branche ; le corps avance, recule un peu, repart ; les deux yeux cherchent chacun de leur côté.' },
      { id: 'pied', nom: 'Marche au sol', regle: 'La foulée suit la vitesse (Alexander 1976) ; chaque pied à l\'appui est un point fixe du sol, le corps se balance vers lui, la tête reste droite et regarde la proie.' },
      { id: 'sable', nom: 'Ramper et pondre sur le sable', regle: 'Les nageoires se plantent, le corps passe au-dessus ; le sable garde la trace, la cavité et le puits ; un arrêt toutes les cinq poussées pour respirer.' },
      { id: 'nage', nom: 'Nage aux nageoires', regle: 'La poussée vient de l\'abaissée des nageoires, puis l\'eau freine : la vitesse monte et descend à chaque cycle.' }
    ],
    regles: [
      'Un animal se construit de dedans en dehors : le vrai squelette (os un par un, longueurs publiées, articulations à leur place), puis les muscles et la peau autour, puis le poil, la plume ou l\'écaille. On mesure qu\'aucun os ne sort de la peau, et on relit chaque geste sur les os seuls : une articulation à l\'envers s\'y voit, la fourrure la cache.',
      'Seulement des animaux qui vivent à La Réunion ou y viennent chaque année, avec une source réunionnaise et un statut : endémique, indigène, migrateur ou introduit.',
      'Le pied à l\'appui est un point fixe du monde : c\'est le corps qui avance au-dessus. Jamais l\'inverse.',
      'Chez l\'oiseau, le cou compense le roulis et la tête saute d\'un point de regard à l\'autre ; un cou qui suit le corps fait jouet.',
      'La fréquence de battement est publiée ou relevée sur vidéo ; sinon Pennycuick 1996 (KwFX_BESTIAIRE.battement), marquée « calcul ».',
      'Une aile fermée n\'est pas une aile rétrécie : les rémiges s\'empilent le long du corps et les couvertures passent par-dessus.',
      'Chaque valeur de la fiche est « source », « repère » ou « calcul ». Une fiche incomplète est refusée par KwFX_BESTIAIRE.valider().',
      'Un cri se fabrique d\'après des enregistrements mesurés (hauteur, durée, écart entre les notes) ; l\'enregistrement d\'un autre sert à mesurer, jamais à être recopié.',
      'Montrer une longue scène (la ponte dure près d\'une heure et demie) : garder la vitesse vraie des gestes et en montrer moins, jamais les accélérer sans le dire.',
      'Trois niveaux de détail dans le même fichier (haut, moyen, loin), choisis d\'après la taille à l\'écran.'
    ],
    pieges: [
      'Prendre des photos de l\'espèce voisine : le busard de Madagascar et l\'endormi de Madagascar n\'ont pas les couleurs de ceux de La Réunion.',
      'Laisser un geste écraser la cinématique inverse : l\'IK passe toujours après le mélange des gestes.',
      'Juger un modèle dans Blender seulement : Cycles montre les deux côtés d\'une face, un jeu non. Un tube aux faces retournées paraît juste dans Blender et creux dans le navigateur.',
      'Croire que l\'animation remet chaque os en place à chaque image : three.js ne réécrit un os que si sa valeur a changé. Sur une pose fixe, un mouvement ajouté après le mélange s\'additionne sans fin et la tête tourne sur elle-même. Rendre la pose brute avant mixer.update (rendrePose, releverPose).',
      'Laisser une paupière au mélange des gestes : le geste qui ne l\'anime pas la garde fermée. Elle se recalcule à chaque image depuis le repos.',
      'Poser en instances un modèle allégé sans sa matrice : la quantification range l\'échelle dans le nœud.',
      'Un seuil de besoin sans marge (faim plus grande que 0,5) : l\'animal commence et s\'arrête à chaque image. Un comportement commencé va au bout.',
      'Croire la fluidité acquise : rien n\'est mesuré sur iPhone ni iPad.'
    ],
    sources: [
      'C. J. Pennycuick, Wingbeat frequency of birds in steady cruising flight, Journal of Experimental Biology 199 (1996)',
      'Plan national d\'actions en faveur du Busard de Maillard 2022-2031 (SEOR, DEAL de La Réunion)',
      'Nature Océan Indien, fiche Caméléon panthère (2012) ; Kélonia et CEDTM pour la tortue verte'
    ]
  };
  var API = { version: VERSION, sons: sons, SONS: FICHIERS, ponte: { etapes: PONTE.etapes, aller: PONTE.aller, oeufs: PONTE.OEUFS }, foulee: SOL.foulee, STATUTS: STATUTS, inscrire: inscrire, liste: liste, fiche: fiche, valider: valider, battement: battement, charger: charger, squelette: function (o, id, variante) { var f = fiche(id), v = f && f.squelette && (f.variantes.find(function (x) { return x.id === variante; }) || f.variantes[0]); return v && !v.sansOs ? lireGLB(o, (o.base || 'modeles/') + 'os/' + v.fichier + '.glb') : Promise.resolve(null); }, creer: creer, monde: monde, courbe: courbe, comportements: function (id) { var f = fiche(id), c = COMPORTEMENTS[(f && f.comportement) || id]; return c ? Object.keys(c) : []; }, ajouterSons: ajouterSons, lireGLB: lireGLB, outils: function (THREE) { T = T || THREE || null; return { T: T, devant: devant, OISEAU: OISEAU, SOL: SOL, EAU: EAU, NAGE: NAGE, BRANCHE: BRANCHE, MOTEURS: MOTEURS, COMPORTEMENTS: COMPORTEMENTS, PRIORITES: PRIORITES, dansZone: dansZone, perche: perche, depart: depart, ouvert: ouvert, capPose: capPose, decoller: decoller, sePoser: sePoser, lisserVol: lisserVol, oisif: oisif, borne: borne, mel: mel, lisse: lisse, vers: vers, angle: angle, posM: posM, rotM: rotM, tournerMonde: tournerMonde, ik: ik, ressort: function () { return U().ressort; } }; }, ajouterMoteur: function (n, m) { MOTEURS[n] = m; }, ajouterComportements: function (id, c, p) { COMPORTEMENTS[id] = c; PRIORITES[id] = p; }, ik: function (THREE, a, b, c, but, orient) { T = T || THREE; outils(); return ik(a, b, c, but, orient); }, savoir: SAVOIR };
  global.KwFX_BESTIAIRE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
