/*!
 * KwFX Embouchure v1.0 : un étang du littoral et son cordon de galets (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * À La Réunion, les étangs de la côte (Saint-Paul, le Gol) sont séparés de la mer par un cordon de galets que la houle construit. La pluie remplit
 * l'étang, l'eau passe par-dessus ou on ouvre le cordon à la pelle, l'étang se vide dans la mer, puis la houle referme.
 * Deux parties : le calcul, pur, testé sous Node (à charger après kwelafe-fx-eau-vive.js, dont il reprend les équations du courant) ; le rendu three.js.
 *
 *   const L = KwFX_EMBOUCHURE.lagune({ graine, niveau: 1.1 });  L.regler({ apport, houle, maree }); L.ouvrir(); L.avancer(secondes, acceleration); L.etat()
 *   const E = KwFX_EMBOUCHURE.creer({ THREE, scene, camera, renderer, lagune: L, qualite, decor });  E.lumiere({...}); E.maj(dt); E.liberer()
 *
 * Réglé sur ce qui est écrit de l'étang de Saint-Paul (Sogreah pour la DEAL, 2010) : brèche d'une cinquantaine de mètres qui s'élargit vers cent, niveau
 * qui retombe vers 0,5 m en une dizaine d'heures. Ce n'est ni un relevé ni un outil de prévision. ?embouchure=0 coupe le rendu.
 */
(function (global) {
  'use strict';
  var EV = global.KwFX_EAU_VIVE || (typeof require !== 'undefined' ? require('./kwelafe-fx-eau-vive.js') : null); if (!EV || global.KwFX_EMBOUCHURE) return;
  var G = 9.81, BOITE = { x0: -65, z0: -80, l: 130, p: 160 };
  function voulu() { try { return !/[?&]embouchure=0/.test(global.location ? global.location.search : ''); } catch (e) { return true; } }
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mel(a, b, t) { return a + (b - a) * t; }
  function hach(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function bruit(x, y) { var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hach(i, j) * (1 - u) + hach(i + 1, j) * u) * (1 - v) + (hach(i, j + 1) * (1 - u) + hach(i + 1, j + 1) * u) * v; }

  /* le terrain, en mètres au-dessus du niveau zéro de l'île (NGR) : l'étang à gauche, le cordon au milieu, la mer à droite */
  function profil(x, z) {
    var c = 3.9 + 0.45 * Math.sin(z * 0.021 + 0.8) + 0.30 * (bruit(z * 0.06, 4) - 0.5), y;
    if (x < -14) { y = mel(-0.55, 1.0, lisse(-34, -14, x)) - 0.45 * lisse(-34, -60, x); y += 0.16 * (bruit(x * 0.12, z * 0.12) - 0.5); }
    else if (x < 2) y = mel(1.0, c, lisse(-14, 2, x));
    else if (x < 8) y = c - 0.25 * lisse(2, 8, x);
    else { y = c - 0.25 - 0.165 * (x - 8); if (x > 33) y = c - 0.25 - 0.165 * 25 - 0.085 * (x - 33); }          /* la plage de galets est raide, le fond l'est moins */
    return y + 0.05 * (bruit(x * 0.7, z * 0.7) - 0.5) + 0.10 * lisse(6, 12, x) * lisse(30, 20, x) * Math.sin(z * 0.24 + 0.6 * Math.sin(z * 0.05));          /* croissants de plage */
  }
  /* ce qu'il y a d'écrit sur l'étang de Saint-Paul */
  var SEUILS = { commune: 1.55, etat: 1.70, bas: 0.5, record: 3.02 };

  function lagune(o) {
    o = o || {}; var dx = o.maille || 1.25, C = EV.courant({ boite: BOITE, maille: dx, strickler: 28, pente: 0.001 }), nx = C.nx, nz = C.nz, n = nx * nz, zi = new Float32Array(n), sel = new Float32Array(n), s2 = new Float32Array(n), dep = 0, k, i, j,
      E = { niveau: o.niveau == null ? 1.1 : o.niveau, mer: 0, heures: 0, apport: 2, houle: 1.2, maree: 0.3, acceleration: 1, sel: 0.02, sortie: 0, ouvert: false, aire: o.aire || 1, erode: 0, ouvertures: 0, max: 0 }, pas = 0;
    C.fond(profil); zi.set(C.zf);
    /* la surface noyée grandit avec le niveau : l'eau gagne la plaine (repère : 0,7 km² au plus bas, 3 km² à 1,70 m ; la réserve entière en compte 4,5) */
    function aire(z) { return E.aire * (0.7e6 + 2.3e6 * lisse(0.45, 1.75, z)); }
    function X(i) { return BOITE.x0 + (i + 0.5) * dx; } function Z(j) { return BOITE.z0 + (j + 0.5) * dx; }
    function remplir() { for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { k = j * nx + i; var x = X(i), nv = x < 0 ? E.niveau : E.mer; C.h[k] = Math.max(0, nv - C.zf[k]); C.qx[k] = C.qz[k] = 0; sel[k] = x < 0 ? E.sel : 1; } }
    remplir();
    /* les deux bords : l'étang derrière (beaucoup plus grand que la fenêtre) et la mer devant */
    function bords() { for (j = 0; j < nz; j++) { for (i = 0; i < 5; i++) { k = j * nx + i; C.h[k] = Math.max(0, E.niveau - C.zf[k]); if (E.niveau <= C.zf[k]) C.qx[k] = C.qz[k] = 0; sel[k] = E.sel; } for (i = nx - 14; i < nx; i++) { k = j * nx + i; C.h[k] = Math.max(0, E.mer - C.zf[k]); C.qx[k] *= 0.985; C.qz[k] *= 0.985; } } }
    /* la pelle creuse une tranchée étroite, en pente vers la mer ; l'eau fait le reste */
    function ouvrir(l) { l = l || 5; for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var x = X(i), z = Math.abs(Z(j) - 1.5 * Math.sin(x * 0.08)); if (x < -22 || x > 34) continue; var b = E.niveau - 0.45 - 0.012 * (x + 22), y = b + Math.max(0, z - l / 2) * 0.65; k = j * nx + i; if (y < C.zf[k]) C.zf[k] = y; } if (!E.ouvert) { E.ouvert = true; E.ouvertures++; } return L; }
    /* les galets partent quand le frottement de l'eau dépasse ce qui les retient (nombre de Shields, 0,045) ; le bord trop raide s'écroule */
    var KE = o.erosion || 0.06, TC = 0.045 * 1.65 * G * (o.galet || 0.015), RAIDE = o.raide || 0.30, PLANCHER = o.plancher == null ? -0.2 : o.plancher;
    function eroder(T) {          /* T : secondes réelles écoulées */
      var u2, h, v, d, tot = 0, a = dx * dx; for (j = 1; j < nz - 1; j++) for (i = 0; i < nx; i++) { var x = X(i); if (x < -34 || x > 30) continue; k = j * nx + i; h = C.h[k]; if (h < 0.06) continue; v = (C.qx[k] * C.qx[k] + C.qz[k] * C.qz[k]) / (h * h); u2 = G * v / (28 * 28 * Math.pow(h, 1 / 3)); if (u2 <= TC) continue; d = Math.min(0.10, KE * (u2 - TC) * T); d = Math.min(d, Math.max(0, C.zf[k] - PLANCHER)); C.zf[k] -= d; tot += d * a; }
      for (var p = 0; p < 2; p++) for (j = 0; j < nz - 1; j++) for (i = 1; i < nx - 1; i++) { var xx = X(i); if (xx < -34 || xx > 32) continue; k = j * nx + i; for (var q = 0; q < 2; q++) { var m = q ? k + 1 : k + nx, e = C.zf[k] - C.zf[m], g = Math.abs(e) - RAIDE * dx; if (g <= 0) continue; if (C.h[k] < 0.05 && C.h[m] < 0.05) continue; g *= 0.3 * Math.sign(e); C.zf[k] -= g; C.zf[m] += g; } }
      /* ce qui est parti fait un petit delta devant la brèche */
      if (tot > 0) { E.erode += tot; var w = 0, l = []; for (j = 1; j < nz - 1; j++) for (i = 0; i < nx; i++) { var x2 = X(i); if (x2 < 34 || x2 > 56) continue; k = j * nx + i; var c = (1 - sel[k]) * lisse(-0.7, -1.2, C.zf[k]) * lisse(56, 44, x2); if (c > 0.02) { w += c; l.push(k, c); } } for (i = 0; i < l.length; i += 2) C.zf[l[i]] += Math.min(0.03, tot * 0.35 * l[i + 1] / w / a); }
    }
    /* la houle repousse les galets et referme : vite quand elle est forte et que presque rien ne sort. Vitesse : repère */
    function refermer(T) {
      if (!E.ouvert) return; var q = Math.max(0, E.sortie), r = 2.5e-6 * E.houle * E.houle * Math.exp(-Math.pow(q / 7, 2)) * T, fini = true, haut = 9; if (r < 1e-7) return;
      for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var x = X(i); if (x < -22 || x > 34) continue; k = j * nx + i; var vise = x > -6 ? zi[k] : Math.min(zi[k], 1.0 + 0.1 * x + 1.2), mq = vise - C.zf[k]; if (mq > 0.01) { var f = Math.exp(-Math.pow((x - 6) / 13, 2)); var g = Math.min(mq, r * (0.25 + f)); C.zf[k] += g; C.h[k] = Math.max(0, C.h[k] - g); } }
      for (j = 0; j < nz; j++) { var c = -9; for (i = 0; i < nx; i++) { var y = X(i); if (y > -6 && y < 16) c = Math.max(c, C.zf[j * nx + i]); } haut = Math.min(haut, c); } if (haut > Math.max(E.niveau, E.mer) + 0.5) { E.ouvert = false; }
    }
    /* l'eau douce et l'eau salée : la teneur en sel suit le courant (1 = eau de mer) */
    function saler(dt) {
      for (j = 1; j < nz - 1; j++) for (i = 1; i < nx - 1; i++) { k = j * nx + i; if (C.h[k] < 0.02) { s2[k] = sel[k]; continue; } var x = borne(i - C.qx[k] / C.h[k] * dt / dx, 0, nx - 1.001), z = borne(j - C.qz[k] / C.h[k] * dt / dx, 0, nz - 1.001), a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, q = b * nx + a, r = (sel[q] * (1 - u) + sel[q + 1] * u) * (1 - v) + (sel[q + nx] * (1 - u) + sel[q + nx + 1] * u) * v; if (X(i) > 24) r += (1 - r) * Math.min(1, dt * 0.012 * lisse(24, 60, X(i))); s2[k] = r; }
      for (j = 0; j < nz; j++) { s2[j * nx] = E.sel; s2[j * nx + nx - 1] = 1; } for (i = 0; i < nx; i++) { s2[i] = s2[i + nx]; s2[(nz - 1) * nx + i] = s2[(nz - 2) * nx + i]; } var t = sel; sel = s2; s2 = t;
    }
    /* avancer : « dt » secondes de courant ; le niveau de l'étang, l'érosion et la houle vont « acceleration » fois plus vite (l'eau s'équilibre en quelques secondes, le cordon en heures) */
    function avancer(dt, acc, budget) {
      acc = acc || 1; E.acceleration = acc; var fait = 0, e = 0; while (fait < dt - 1e-6 && e < (budget || 1e9)) { var p = Math.min(0.5, dt - fait), T = p * acc; E.heures += T / 3600; E.mer = E.maree * Math.sin(2 * Math.PI * E.heures / 12.42); bords(); var r = C.avancer(p, 60); e += r.etapes;
        var qs = C.debitA(-26); E.sortie += (qs - E.sortie) * Math.min(1, p / 2.5); var d = (E.apport - E.sortie) * T; if (E.sortie < 0) E.sel += (1 - E.sel) * Math.min(1, -E.sortie * T / (aire(E.niveau) * 0.9)); else E.sel += (0.02 - E.sel) * Math.min(1, E.apport * T / (aire(E.niveau) * 0.9)); E.niveau += d / aire(E.niveau); E.max = Math.max(E.max, E.sortie); if (E.ouvert) { eroder(T); refermer(T); } saler(p); fait += p; pas++; }
      return L;
    }
    /* pendant que le cordon est fermé, rien ne coule : on peut sauter le temps */
    function attendre(h) { if (E.ouvert) return L; E.heures += h; E.niveau += E.apport * h * 3600 / aire(E.niveau); E.mer = E.maree * Math.sin(2 * Math.PI * E.heures / 12.42); remplir(); return L; }
    function largeur() { var l = 0; for (j = 0; j < nz; j++) { var c = -9, m = 9; for (i = 0; i < nx; i++) { var x = X(i); if (x > -4 && x < 14) { c = Math.max(c, C.zf[j * nx + i]); m = Math.min(m, C.h[j * nx + i]); } } if (m > 0.05) l += dx; } return l; }
    function vitesse() { var m = 0; for (k = 0; k < n; k++) if (C.h[k] > 0.1) { var v = Math.hypot(C.qx[k], C.qz[k]) / C.h[k]; if (v > m) m = v; } return m; }
    var L = { courant: C, selAt: function (m) { return sel[m]; }, zf: C.zf, initial: zi, seuils: SEUILS, boite: BOITE, ouvrir: ouvrir, avancer: avancer, attendre: attendre, largeur: largeur, vitesse: vitesse, remplir: function (nv) { if (nv != null) E.niveau = nv; remplir(); return L; }, refaire: function () { C.zf.set(zi); E.ouvert = false; E.sortie = 0; E.erode = 0; remplir(); return L; },
      regler: function (r) { ['apport', 'houle', 'maree', 'niveau'].forEach(function (c) { if (r[c] != null) E[c] = +r[c]; }); return L; }, turbidite: function () { return 4 + 260 * lisse(1, 60, E.apport) + 300 * lisse(5, 90, E.sortie); },
      etat: function () { return { niveau: E.niveau, mer: E.mer, heures: E.heures, sortie: E.sortie, apport: E.apport, houle: E.houle, ouvert: E.ouvert, largeur: largeur(), sel: E.sel, erode: E.erode, max: E.max, vitesse: vitesse() }; }, E: E };
    return L;
  }
  /* ================= le rendu three.js (WebGLRenderer) ================= */
  var COMMUN = 'float eH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float eN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(eH(i), eH(i + vec2(1, 0)), f.x), mix(eH(i + vec2(0, 1)), eH(i + vec2(1, 1)), f.x), f.y); } float eF(vec2 p){ return eN(p) * .5 + eN(p * 2.1 + 7.) * .3 + eN(p * 4.3 + 3.) * .2; }\n';
  /* le sol : galets de basalte sur le cordon et la plage, vase et herbe du côté de l'étang. Les galets sont dessinés au pixel (cellules), les plus proches sont de vrais modèles. */
  function matSol(T, U) {
    var m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vS;').replace('#include <project_vertex>', '#include <project_vertex>\nvS = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vS; uniform float uMer, uEtang, uHoule;\n' + COMMUN + `
vec3 eG(vec2 p){ vec2 n = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = vec2(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = vec2(eH(n + g), eH(n + g + 17.)) * .8 + .1; vec2 r = g + o - f; r.x *= .8 + .5 * eH(n + g + 5.); float d = dot(r, r); if (d < a) { b = a; a = d; id = n + g; } else if (d < b) b = d; } float t = .42 + .20 * eH(id + 11.); return vec3(sqrt(max(0., 1. - a / (t * t))), smoothstep(0., .30, 1. - a / (t * t)), eH(id + 3.)); }
float gRel = 0., gRug = 1.;`).replace('#include <color_fragment>', `#include <color_fragment>
{ float y = vS.y, d = length(vViewPosition); float plage = smoothstep(-9., -3., vS.x + 3. * eN(vS.zz * .13)); float n = eF(vS.xz * .09), f = eF(vS.xz * 1.3);
  vec2 q = vS.xz + vec2(y * .9, y * .5); vec3 g1 = eG(q * 4.2), g2 = eG(q * 11. + 3.); float l1 = smoothstep(26., 9., d), l2 = smoothstep(11., 3.5, d);
  vec3 pierre = mix(vec3(.23, .222, .215), vec3(.47, .455, .43), g1.z) * (g1.z > .86 ? vec3(1.25, 1.12, .98) : vec3(1.)); pierre = mix(pierre, mix(vec3(.13, .125, .118), vec3(.42, .405, .38), g2.z) * (.45 + .55 * g2.y), (1. - g1.y) * l1); pierre = mix(mix(vec3(.31, .30, .285), vec3(.37, .355, .335), f), pierre, .25 + .75 * l1); pierre *= mix(1., .92 + .16 * g2.z, l2);
  float sable = smoothstep(.55, .72, n + .25 * f) * smoothstep(1.6, .6, y) * plage; pierre = mix(pierre, vec3(.24, .225, .21) * (.85 + .3 * f), sable * .8);
  vec3 vase = mix(vec3(.19, .16, .11), vec3(.27, .23, .16), f), herbe = mix(vec3(.20, .27, .09), vec3(.36, .38, .15), f) * (.8 + .5 * n); float hb = smoothstep(uEtang + .05, uEtang + .55, y + .3 * (n - .5)); vec3 terre = mix(vase, herbe, hb); float haut = smoothstep(-9., 6., vS.x) * smoothstep(12., 5., vS.x); 
  pierre *= vec3(1.10, 1.02, .90); vec3 c = mix(terre, pierre, plage); c = mix(c, mix(c, herbe, .75), smoothstep(.56, .70, eF(vS.xz * .33 + 9.)) * haut * smoothstep(2.6, 3.2, y));
  float niv = vS.x > 4. ? uMer + .10 + uHoule * .38 : uEtang + .10; float mouille = smoothstep(niv + .28, niv - .05, y + .15 * (f - .5)); c *= mix(1., .62, mouille); gRug = mix(.95, .42, mouille);
  float lave = smoothstep(.05, .5, vS.y - y); gRel = plage * (l1 * g1.x * .055 + l2 * (1. - g1.y) * g2.x * .022); diffuseColor.rgb = pow(c, vec3(1.35)) * 1.18; }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRug;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec3 g = sign(de) * (dFdx(gRel) * r1 + dFdy(gRel) * r2); normal = normalize(abs(de) * normal - g); }`);
    }; return m;
  }
  var EAU_V = `attribute vec4 eau; varying vec3 vP; varying vec4 vE; varying vec2 vV; attribute vec2 cour; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vE = eau; vV = cour; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  var EAU_F = `precision highp float; varying vec3 vP; varying vec4 vE; varying vec2 vV; uniform float uT, uTurb, uVent, uSelV, uHoule, uExpo; uniform vec3 uDir, uSol, uCiel, uHoriz, uBrume; uniform vec2 uB;
` + COMMUN + `
vec2 pente(vec2 p, float t){ float e = .06; vec2 a = vec2(.35, .12) * t, b = vec2(-.18, .27) * t; float c = eF(p * .9 + a) + .5 * eF(p * 2.6 + b), x = eF((p + vec2(e, 0.)) * .9 + a) + .5 * eF((p + vec2(e, 0.)) * 2.6 + b), y = eF((p + vec2(0., e)) * .9 + a) + .5 * eF((p + vec2(0., e)) * 2.6 + b); return vec2(x - c, y - c) / e; }
void main(){ float h = vE.x; if (h < .012) discard; vec3 V = normalize(cameraPosition - vP); float d = length(cameraPosition - vP), sel = clamp(vE.y, 0., 1.), v = length(vV);
  vec3 N = normalize(cross(dFdx(vP), dFdy(vP))); if (N.y < 0.) N = -N; N = normalize(mix(vec3(0., 1., 0.), N, smoothstep(.2, 3., h) * .85 + .15));
  float f0 = fract(uT * .5), f1 = fract(uT * .5 + .5), w = abs(f0 * 2. - 1.); vec2 s = mix(pente(vP.xz - vV * f0 * 2., uT), pente(vP.xz - vV * f1 * 2. + 31., uT), w); float am = (.004 + .0028 * uVent + .055 * clamp(v - .15, 0., 3.) + .030 * sel) * (.18 + .82 * smoothstep(120., 8., d)); N = normalize(N + vec3(-s.x, 0., -s.y) * am);
  float turb = uTurb * (1. - sel); vec3 K = mix(vec3(.62, .30, .42), vec3(.38, .10, .075), sel) + turb * vec3(.012, .017, .026); float nv = max(.12, abs(V.y)); vec3 tr = exp(-K * h * (1. + .6 / nv));
  vec3 fonds = mix(mix(vec3(.052, .070, .040), vec3(.19, .125, .065), clamp(turb / 160., 0., 1.)), vec3(.012, .165, .225), sel); float jour = clamp(uCiel.g, .02, 1.6); fonds *= jour * 1.35;
  float c = max(0., dot(N, V)), F = .02 + .98 * pow(1. - c, 5.); vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 ciel = mix(uHoriz, uCiel, pow(clamp(R.y, 0., 1.), .45)); vec3 H = normalize(uDir + V); float sp = pow(max(0., dot(N, H)), 300.) * 5. + pow(max(0., dot(N, H)), 60.) * .25;
  float opa = 1. - dot(tr, vec3(.33)); vec3 col = fonds * (.6 + .4 * max(0., uDir.y)); 
  /* une vague qui se dresse laisse passer le soleil */
  col += vec3(.02, .16, .15) * sel * smoothstep(.0, .9, vE.w) * max(0., dot(V, -vec3(uDir.x, 0., uDir.z)) * .5 + .5) * jour * .5;
  col = mix(col, ciel, F * .92); float o = max(opa, F * .92);
  float ec = clamp(vE.z, 0., 1.), den = eF(vP.xz * 1.7 - vV * f0 * 1.2 + uT * .12), den2 = eF(vP.xz * 5.3 + 5. - vV * f1 * .6); float m = smoothstep(1. - ec * 1.05, 1.12 - ec * .75, den * .62 + den2 * .42); vec3 bl = mix(mix(vec3(.94), vec3(.80, .72, .60), clamp(turb / 140., 0., 1.)), vec3(.96), sel) * (uHoriz * .45 + uSol * max(0., uDir.y) * .25 + .12 * jour);
  col = mix(col, bl, m * .93); o = max(o, m * .95); col += uSol * sp * .35 * (1. - m); o = clamp(o + sp * .1, 0., 1.);
  if (uSelV > .5) { vec3 k = mix(vec3(.38, .78, .36), mix(vec3(.96, .80, .30), vec3(.12, .36, .86), smoothstep(.35, .85, sel)), smoothstep(.02, .4, sel)); col = mix(col, k * jour * .85, .72); o = max(o, .8); }
  o *= smoothstep(.012, .05, h); float br = smoothstep(uB.x, uB.y, d); col = mix(col, uBrume, br * .9); gl_FragColor = vec4(col * uExpo, o);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
  function creer(o) {
    if (!voulu()) return null; var T = o.THREE, L = o.lagune, C = L.courant, q = o.qualite == null ? 1 : o.qualite, g = new T.Group(), dx = C.maille, B = BOITE, jetes = [], i, j, k, t = 0; o.scene.add(g); function garde(x) { jetes.push(x); return x; }
    /* une seule grille pour tout : fine dans la fenêtre du calcul, de plus en plus large autour */
    function axe(a, n, deb, fin) { var r = [], p = dx, x = a; while (x > deb) { p *= 1.17; x -= p; r.unshift(x); } for (var m = 0; m < n; m++) r.push(a + (m + 0.5) * dx); p = dx; x = a + n * dx; while (x < fin) { r.push(x); p *= 1.17; x += p; } return r; }
    var ax = axe(B.x0, C.nx, -520, 900), az = axe(B.z0, C.nz, -700, 700), Nx = ax.length, Nz = az.length, N = Nx * Nz, i0 = ax.indexOf(B.x0 + 0.5 * dx), j0 = az.indexOf(B.z0 + 0.5 * dx), dans = new Int32Array(N).fill(-1);
    for (j = 0; j < C.nz; j++) for (i = 0; i < C.nx; i++) dans[(j + j0) * Nx + i + i0] = j * C.nx + i;
    function loin(x, z) { var y = profil(x, z); if (x < -65) { y = Math.min(y, -1); y = mel(y, 1.6, lisse(-125, -165, x + 9 * Math.sin(z * 0.03))) + 0.02 * Math.max(0, -165 - x) + 0.5 * lisse(-150, -200, x) * (bruit(x * 0.05, z * 0.05) - 0.3); } return y; }
    var idx = []; for (j = 0; j < Nz - 1; j++) for (i = 0; i < Nx - 1; i++) { k = j * Nx + i; idx.push(k, k + Nx, k + 1, k + 1, k + Nx, k + Nx + 1); } var ind = N > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
    var ps = new Float32Array(N * 3), pe = new Float32Array(N * 3), at = new Float32Array(N * 4), co = new Float32Array(N * 2), zl = new Float32Array(N); for (j = 0; j < Nz; j++) for (i = 0; i < Nx; i++) { k = j * Nx + i; ps[k * 3] = pe[k * 3] = ax[i]; ps[k * 3 + 2] = pe[k * 3 + 2] = az[j]; zl[k] = ps[k * 3 + 1] = loin(ax[i], az[j]); }
    var U = { uMer: { value: 0 }, uEtang: { value: 1 }, uHoule: { value: 1 } }, gs = garde(new T.BufferGeometry()); gs.setAttribute('position', new T.BufferAttribute(ps, 3)); gs.setIndex(new T.BufferAttribute(ind, 1)); gs.computeVertexNormals(); var sol = new T.Mesh(gs, garde(matSol(T, U))); sol.receiveShadow = true; sol.frustumCulled = false; g.add(sol);
    var UE = { uT: { value: 0 }, uTurb: { value: 5 }, uVent: { value: 3 }, uSelV: { value: 0 }, uHoule: U.uHoule, uExpo: { value: 1 }, uDir: { value: new T.Vector3(0.4, 0.7, 0.4).normalize() }, uSol: { value: new T.Color(1, 0.95, 0.85) }, uCiel: { value: new T.Color(0.35, 0.55, 0.9) }, uHoriz: { value: new T.Color(0.75, 0.85, 0.95) }, uBrume: { value: new T.Color(0.75, 0.85, 0.95) }, uB: { value: new T.Vector2(250, 900) } };
    var ge = garde(new T.BufferGeometry()); ge.setAttribute('position', new T.BufferAttribute(pe, 3)); ge.setAttribute('eau', new T.BufferAttribute(at, 4)); ge.setAttribute('cour', new T.BufferAttribute(co, 2)); ge.setIndex(new T.BufferAttribute(ind, 1)); var eau = new T.Mesh(ge, garde(new T.ShaderMaterial({ uniforms: UE, vertexShader: EAU_V, fragmentShader: EAU_F, transparent: true, depthWrite: false }))); eau.frustumCulled = false; eau.renderOrder = 2; g.add(eau);
    /* la houle : le temps que met une crête pour venir du large dépend de la profondeur ; la hauteur grandit, puis la vague casse quand l'eau n'a plus assez de fond (0,78) */
    var tau = new Float32Array(Nx), pf = new Float32Array(Nx); (function () { var s = 0; for (i = Nx - 2; i >= 0; i--) { pf[i] = Math.max(0.05, 0.1 - loin(ax[i], 0)); s += (ax[i + 1] - ax[i]) / Math.sqrt(G * Math.max(0.35, pf[i])); tau[i] = s; } pf[Nx - 1] = 40; })();
    function vague(i, z, H) { var h = pf[i]; if (ax[i] < 9) return null; var per = 9.5, H0 = Math.min(H * Math.pow(6 / Math.max(h, 1.2), 0.25), 0.78 * h), casse = lisse(0.55, 0.8, H * Math.pow(6 / Math.max(h, 1.2), 0.25) / h), ph = (t / per - tau[i] / per + 0.16 * Math.sin(z * 0.017 + 1) + 0.09 * Math.sin(z * 0.047 + t * 0.05) + 0.05 * Math.sin(z * 0.11 + 2)), n = Math.floor(ph), f = ph - n, force = (0.55 + 0.6 * hach(n, 3)) * (0.62 + 0.75 * bruit(z * 0.028 + n * 7.3, n * 1.7)), c; f = Math.pow(f, mel(1, 1.9, lisse(6, 1.5, h))); c = Math.pow(0.5 + 0.5 * Math.cos((f - 0.5) * 6.2832), mel(1.2, 3.2, lisse(6, 1.5, h))); return [H0 * force * (c - 0.30), casse * force, f, c]; }
    var runup = 0; function maille() {
      var E = L.E, P = C, H = E.houle, m, x, z, r, zf, h, y; for (j = 0; j < Nz; j++) { z = az[j]; r = Math.sin(t / 9.5 * 6.2832 - tau[i0 + 62] / 9.5 * 6.2832 + 0.10 * 6.28 * Math.sin(z * 0.021 + 1)); var ru = H * (0.30 + 0.42 * r + 0.10 * Math.sin(z * 0.24 + 0.6 * Math.sin(z * 0.05) + 2)); for (i = 0; i < Nx; i++) {
        k = j * Nx + i; m = dans[k]; x = ax[i]; var e = 0, w = 0, sel, u = 0, v = 0; if (m >= 0) { zf = C.zf[m]; if (Math.abs(ps[k * 3 + 1] - zf) > 1e-4) { ps[k * 3 + 1] = zf; solBouge = true; } h = P.h[m]; y = zf + h; sel = L.selAt(m); if (h > 0.02) { u = P.qx[m] / h; v = P.qz[m] / h; } e = P.ecume[m] * 0.9; } else { zf = zl[k]; var n0 = x < 0 ? E.niveau : E.mer; h = Math.max(0, n0 - zf); y = zf + h; sel = x < 0 ? E.sel : 1; }
        if (x > 9) { var q0 = vague(i, z, H), am = lisse(9, 16, x) * (m >= 0 ? 1 : 1) * lisse(700, 300, Math.abs(z)); var courantFort = m >= 0 ? lisse(2.6, 0.8, Math.hypot(u, v)) : 1; if (q0 && zf < E.mer - 0.15) { y += q0[0] * am * courantFort; h = Math.max(0, y - zf); e = Math.max(e, q0[1] * (q0[2] > 0.42 ? lisse(1.05, 0.5, q0[2]) : lisse(0.36, 0.44, q0[2])) * 0.95 * am, 0.30 * q0[1] * am); w = q0[3] * q0[1]; } 
          var bord = E.mer + ru * lisse(45, 22, x); if (zf > E.mer - 0.7 && bord > zf && y < bord) { y = mel(y, bord, lisse(E.mer - 0.7, E.mer - 0.1, zf)); h = y - zf; if (m < 0 || C.h[m] < 0.03) sel = 0.95; e = Math.max(e, 0.75 * lisse(0.45, 0.02, h) + 0.25); } }
        if (h < 0.015) { y = zf - 0.04; h = 0; } pe[k * 3 + 1] = y; at[k * 4] = h; at[k * 4 + 1] = sel; at[k * 4 + 2] = e; at[k * 4 + 3] = w; co[k * 2] = u; co[k * 2 + 1] = v; } }
      ge.attributes.position.needsUpdate = ge.attributes.eau.needsUpdate = ge.attributes.cour.needsUpdate = true;
    }
    var solBouge = false, tSol = 0;
    /* les plantes, les galets et la kaz : des modèles faits dans Blender pour d'autres labos */
    function parts(gl, nom) { var r = [], ob = gl && gl.scene.getObjectByName(nom); if (!ob) return r; gl.scene.updateMatrixWorld(true); var inv = new T.Matrix4().copy(ob.matrixWorld).setPosition(0, 0, 0), p0 = new T.Vector3().setFromMatrixPosition(ob.matrixWorld); ob.traverse(function (m) { if (!m.isMesh) return; var x = m.geometry.clone(); x.applyMatrix4(new T.Matrix4().makeTranslation(-p0.x, -p0.y, -p0.z).multiply(m.matrixWorld)); r.push([garde(x), m.material]); }); return r; }
    var semis = []; function semer(gl, nom, poses, opt) { opt = opt || {}; var l = parts(gl, nom), M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), Y = new T.Vector3(0, 1, 0), box = 0; l.forEach(function (p) { p[0].computeBoundingBox(); box = Math.max(box, p[0].boundingBox.max.y); }); var ms = l.map(function (p) { var m = p[1]; if (opt.clair) { m = garde(m.clone()); m.color.setRGB(1.12 * opt.clair, opt.clair, 0.80 * opt.clair); } if (opt.vent) { m = garde(m.clone()); m.onBeforeCompile = function (s) { s.uniforms.uT = UE.uT; s.uniforms.uVent = UE.uVent; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uVent;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 b = vec3(instanceMatrix[3]); float a = transformed.y * transformed.y * ' + (opt.vent / Math.max(0.2, box * box)).toFixed(5) + ' * (.4 + .12 * uVent); transformed.x += a * (sin(uT * 1.7 + b.x * .7 + b.z * .5) + .5); transformed.z += a * .6 * cos(uT * 1.3 + b.z * .8); }'); }; m.customProgramCacheKey = function () { return 'kwemb' + nom; }; } var I = new T.InstancedMesh(p[0], m, poses.length); I.castShadow = !opt.sansOmbre; I.receiveShadow = true; I.frustumCulled = false; g.add(I); return I; });
      var s = { poses: poses, ms: ms, sol: opt.sol, poser: function () { poses.forEach(function (p, n) { var k = p[4] == null ? -1 : p[4], y = k >= 0 ? C.zf[k] : p[1], s0 = p[3]; if (k >= 0 && y < p[1] - 0.35) s0 = 0; Q.setFromAxisAngle(Y, p[2]); M.compose(V.set(p[0], y + (p[6] || 0), p[5]), Q, S.setScalar(Math.max(1e-4, s0 / (opt.unite ? box : 1)))); ms.forEach(function (I) { I.setMatrixAt(n, M); }); }); ms.forEach(function (I) { I.instanceMatrix.needsUpdate = true; }); } }; s.poser(); semis.push(s); return s; }
    function caseDe(x, z) { var a = Math.floor((x - B.x0) / dx), b = Math.floor((z - B.z0) / dx); return a < 0 || b < 0 || a >= C.nx || b >= C.nz ? -1 : b * C.nx + a; }
    var D = o.decor || {}, rd = (function () { var s = 71; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(), dens = [0.45, 0.75, 1][q];
    function champ(n, fx, fz, test, taille, bas) { var r = []; for (var a = 0, essais = 0; a < n && essais < n * 20; essais++) { var x = fx(), z = fz(), y = loin(x, z); if (!test(x, y, z)) continue; r.push([x, y, rd() * 6.28, taille(), caseDe(x, z), z, bas || 0]); a++; } return r; }
    if (D.etang) { var rive = function () { return -14 - 24 * Math.pow(rd(), 1.2); }, gz = function () { return (rd() - 0.5) * 300; }, touffe = function (x, y, z) { return y > 0.25 && y < 1.5 && bruit(x * 0.07 + 3, z * 0.07) > 0.42; };
      semer(D.etang, 'typha', champ(Math.round(800 * dens), rive, gz, touffe, function () { return 1.4 + 0.9 * rd(); }, -0.05), { vent: 0.16, unite: true, sansOmbre: q < 2 }); semer(D.etang, 'papyrus', champ(Math.round(170 * dens), rive, gz, function (x, y, z) { return y > 0.3 && y < 1.4 && bruit(x * 0.07 + 30, z * 0.07) > 0.60; }, function () { return 1.8 + 0.8 * rd(); }, -0.05), { vent: 0.2, unite: true });
      semer(D.etang, 'typha', champ(Math.round(900 * dens), function () { return -128 - 45 * rd(); }, function () { return (rd() - 0.5) * 640; }, function (x, y) { return y > -0.6 && y < 1.7; }, function () { return 1.8 + 1.2 * rd(); }, -0.05), { vent: 0.12, unite: true, sansOmbre: true }); }
    if (D.plage) { var hautP = function () { return -10 + 19 * rd(); }, gz2 = function () { return (rd() - 0.5) * 420; }; semer(D.plage, 'patate', champ(Math.round(260 * dens), hautP, gz2, function (x, y, z) { return y > 2.5 && bruit(x * 0.1, z * 0.1 + 8) > 0.5; }, function () { return 0.9 + 0.8 * rd(); }), { sansOmbre: true }); semer(D.plage, 'veloutier', champ(Math.round(46 * dens), function () { return -9 + 10 * rd(); }, gz2, function (x, y, z) { return y > 2 && Math.abs(z) > 14; }, function () { return 1.6 + 1.6 * rd(); }), { vent: 0.05, unite: true }); ['debris1', 'debris2', 'debris3'].forEach(function (n) { semer(D.plage, n, champ(Math.round(40 * dens), function () { return 9 + 6 * rd(); }, gz2, function () { return true; }, function () { return 1 + 1.5 * rd(); }), {}); }); }
    if (D.eau) semer(D.eau, 'buisson', champ(Math.round(420 * dens), function () { return -180 - 260 * Math.sqrt(rd()); }, function () { return (rd() - 0.5) * 900; }, function (x, y, z) { return y > 1.7 && bruit(x * 0.02, z * 0.02 + 5) > 0.42; }, function () { return 3 + 6 * Math.pow(rd(), 1.6); }, -0.3), { unite: true, sansOmbre: true });
    if (D.eau) for (var ga = 0; ga < 6; ga++) semer(D.eau, 'galet' + ga + (q < 2 ? '_loin' : ''), champ(Math.round(1500 * dens), function () { return -7 + 34 * rd(); }, function () { return (rd() + rd() + rd() - 1.5) * 34; }, function (x, y) { return y > -0.4; }, function () { return 0.06 + 0.17 * Math.pow(rd(), 2.6); }, 0.01), { unite: true, clair: 0.36 });
    if (D.kaz) { [[-176, -36, 0.5], [-184, 18, 1.1], [-196, 62, 0.2], [-190, -96, 0.9]].forEach(function (p) { var ob = D.kaz.scene.getObjectByName('KAZ'); if (!ob) return; var c = ob.clone(true); c.position.set(p[0], loin(p[0], p[1]) + 0.02, p[1]); c.rotation.set(0, Math.PI / 2 + p[2] * 0.3, 0); c.traverse(function (m) { if (m.isMesh) m.castShadow = false; }); g.add(c); }); }
    /* les pentes de l'île derrière, très simples, pour l'échelle */
    (function () { var n = 90, m = 26, p = [], c = [], id = [], a, b; for (b = 0; b <= m; b++) for (a = 0; a <= n; a++) { var u = a / n - 0.5, v = b / m, z = u * 5200, x = -480 - 2600 * v, y = -6 + 1150 * Math.pow(v, 1.45) * (0.82 + 0.35 * bruit(z * 0.0016 + 4, v * 3)) - 210 * Math.pow(Math.abs(Math.sin(z * 0.0042 + 1.2 * bruit(z * 0.002, v * 2))), 6) * lisse(0.12, 0.5, v); p.push(x, y, z); var f = 0.8 + 0.4 * bruit(z * 0.02, v * 30); c.push(0.075 * f, 0.125 * f, 0.055 * f); } for (b = 0; b < m; b++) for (a = 0; a < n; a++) { var s = b * (n + 1) + a; id.push(s, s + 1, s + n + 1, s + 1, s + n + 2, s + n + 1); } var G2 = garde(new T.BufferGeometry()); G2.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G2.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G2.setIndex(id); G2.computeVertexNormals(); var me = new T.Mesh(G2, garde(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }))); me.frustumCulled = false; g.add(me); })();
    var E3 = { groupe: g, eau: eau, sol: sol, qualite: q,
      lumiere: function (l) { if (l.direction) UE.uDir.value.set(l.direction[0], l.direction[1], l.direction[2]).normalize(); if (l.couleur) UE.uSol.value.setRGB(l.couleur[0], l.couleur[1], l.couleur[2]); if (l.ciel) UE.uCiel.value.setRGB(l.ciel[0], l.ciel[1], l.ciel[2]); if (l.horizon) { UE.uHoriz.value.setRGB(l.horizon[0], l.horizon[1], l.horizon[2]); UE.uBrume.value.copy(UE.uHoriz.value); } if (l.brume) UE.uB.value.set(l.brume[0], l.brume[1]); if (l.exposition) UE.uExpo.value = l.exposition; },
      couleurSel: function (v) { UE.uSelV.value = v ? 1 : 0; }, vent: function (v) { UE.uVent.value = v; }, hauteur: function (x, z) { var m = caseDe(x, z); return m < 0 ? loin(x, z) : C.zf[m]; }, niveau: function (x, z) { var m = caseDe(x, z); return m < 0 ? (x < 0 ? L.E.niveau : L.E.mer) : C.h[m] > 0.02 ? C.zf[m] + C.h[m] : null; },
      maj: function (dt) { t += dt; tSol += dt; UE.uT.value = t; UE.uTurb.value += (L.turbidite() - UE.uTurb.value) * Math.min(1, dt * 0.8 + (dt === 0 ? 1 : 0)); U.uMer.value = L.E.mer; U.uEtang.value = L.E.niveau; U.uHoule.value = L.E.houle; maille(); if (solBouge && (tSol > 0.25 || dt === 0)) { tSol = 0; solBouge = false; gs.attributes.position.needsUpdate = true; gs.computeVertexNormals(); semis.forEach(function (s) { s.poser(); }); } },
      refaire: function () { solBouge = true; tSol = 9; semis.forEach(function (s) { s.poser(); }); }, liberer: function () { o.scene.remove(g); jetes.forEach(function (x) { x.dispose(); }); } };
    E3.maj(0); return E3;
  }
  var SAVOIR = {
    sujet: 'étang du littoral, cordon de galets et embouchure', version: '1.0', date: '2026-12-23', moduleNom: 'kwelafe-fx-embouchure.js',
    resume: 'Un étang de la côte derrière son cordon de galets : la pluie le remplit, la tranchée devient une brèche, il se vide dans la mer, la marée rapporte du sel, la houle referme. Courant, érosion, niveau et sel sont calculés ; rendu three.js.',
    quand: ['étang du littoral', 'embouchure de rivière', 'cordon de galets, plage de basalte', 'inondation d\'un quartier au bord d\'un étang', 'eau douce et eau salée'],
    regles: ['L\'eau s\'équilibre en quelques secondes, le cordon en heures : le courant avance au vrai rythme, l\'érosion et le niveau cent fois plus vite. Au-delà de 400 fois, la marée va plus vite que le courant et le calcul déraille.',
      'La brèche s\'élargit parce que son bord s\'écroule : ne pas dessiner sa largeur, la calculer.', 'Les niveaux sont en mètres NGR, le zéro de l\'île, et se comparent aux seuils écrits.', 'Le calcul est réglé sur ce qui est écrit de l\'étang de Saint-Paul ; ce n\'est ni un relevé ni une prévision, le dire à l\'écran.',
      'On ne se tient jamais sur un cordon qui s\'ouvre, on ne se baigne pas dans une embouchure ; seules les équipes de la commune ou de l\'État l\'ouvrent.', 'Une seule eau par scène.'],
    sources: ['Étang de Saint-Paul : étude Sogreah pour la DEAL de La Réunion, 2010 (seuils d\'ouverture de 1,55 m et 1,70 m, record de 3,02 m pendant Dina le 23 janvier 2002, brèche de 50 puis 100 m, retour vers 0,5 m en une dizaine d\'heures, 35 à 55 ouvertures par an de 1993 à 2009, crête du cordon de 3,5 à 4,5 m).', 'Académie de La Réunion : le cordon de galets est bâti par la houle.', 'Physique : Saint-Venant, Shields, Manning-Strickler.'],
    limites: ['Lieu inventé, réglé sur Saint-Paul et comparé à ses seules valeurs écrites : pas de contrôle à l\'aveugle.', 'Surface noyée selon le niveau, taille des galets, marée et vitesse de fermeture : repères.', 'Eau douce et eau salée se mélangent sur toute la hauteur : le coin salé au fond n\'est pas montré.', 'Mesuré dans Chromium seulement, coût non mesuré sur iPhone et iPad.'] };
  var API = { version: '1.0', lagune: lagune, profil: profil, seuils: SEUILS, boite: BOITE, voulu: voulu, creer: creer, regles: function () { return SAVOIR.regles.slice(); } };
  /*FIN*/
  API.savoir = SAVOIR;
  global.KwFX_EMBOUCHURE = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
