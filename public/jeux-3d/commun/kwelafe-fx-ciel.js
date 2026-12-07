/*!
 * KwFX Ciel v1.0 « Ciel » : le ciel procédural des jeux three.js, qui suit l'heure.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Un dôme de ciel dessiné par calcul (aucune image) : dégradé zénith/horizon, soleil et son halo, nuages qui dérivent et se dorent
 * face au soleil, étoiles et Croix du Sud la nuit. Le soleil (puis la lune) pilote aussi la lumière directe, la lumière du ciel
 * et la couleur du brouillard de la scène : le ciel, les ombres et la brume racontent la même heure.
 *
 *   const S = KwFX_CIEL.installer({ THREE, scene, camera, renderer, soleil: dirLight, hemi: hemiLight, heure: 'reelle', nuages: 0.45 });
 *   // à chaque image : S.maj(tempsEnSecondes)
 *   S.heure(18.4) | S.heure('reelle')       S.regler({ nuages, etoiles, intensite })       S.etat()       S.liberer()
 *   ?ciel=0 coupe tout ; ?heure=18.4 force l'heure (même paramètre que KwFX Beauté et KwFX Cinéma)
 *
 * Repères : x vers l'est, z vers le sud (comme les cartes de La Réunion des jeux), y vers le haut. Le soleil se lève à l'est-sud-est,
 * passe au nord à midi (nous sommes dans l'hémisphère sud) et se couche à l'ouest-sud-ouest. Son élévation est plafonnée pour garder
 * des ombres lisibles. Le ciel est dessiné sans test de profondeur : avec KwFX Cinéma, il reste « du ciel » et garde sa couleur.
 * « Réduire les animations » : nuages immobiles. Sans WebGL2 ou en cas d'erreur : le jeu garde son décor d'origine.
 *
 * Non Stable. Mesuré en rendu logiciel seulement : aucune preuve de fluidité sur iPhone ou iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  var LEVER = 5.7, COUCHER = 18.8, ELEV_MAX = 1.05;   // heures locales de La Réunion en décembre ; élévation maximale en radians (60°)

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  // l'heure de La Réunion (fuseau Indian/Reunion) ; à défaut, celle de l'appareil
  function heureReelle() {
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Indian/Reunion', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()), h = 0, m = 0;
      p.forEach(function (x) { if (x.type === 'hour') h = Number(x.value); if (x.type === 'minute') m = Number(x.value); });
      if (isFinite(h) && isFinite(m)) return h + m / 60;
    } catch (e) {}
    var d = new Date(); return d.getHours() + d.getMinutes() / 60;
  }

  /* ---------- le soleil : élévation (radians), azimut (depuis le nord, vers l'est), direction du monde ---------- */
  function soleil(h) {
    h = ((num(h, 12) % 24) + 24) % 24;
    var el, az;
    if (h >= LEVER && h <= COUCHER) {
      var t = (h - LEVER) / (COUCHER - LEVER);
      el = ELEV_MAX * Math.sin(Math.PI * t);
      az = (110 - t * 220) * Math.PI / 180;           // ESE → nord → WSW
    } else {
      var n = h > COUCHER ? h - COUCHER : h + 24 - COUCHER, tn = n / (24 - (COUCHER - LEVER));
      el = -0.6 * Math.sin(Math.PI * tn);
      az = ((250 + tn * 220) % 360) * Math.PI / 180;   // la course continue sous l'horizon
    }
    var c = Math.cos(el);
    return { elevation: el, azimut: az, dir: [Math.sin(az) * c, Math.sin(el), -Math.cos(az) * c] };
  }
  // la lune : à l'opposé du soleil, toujours assez haute pour éclairer doucement
  function lune(h) { var s = soleil(h); var az = s.azimut + Math.PI, el = 0.7, c = Math.cos(el); return { elevation: el, azimut: az, dir: [Math.sin(az) * c, Math.sin(el), -Math.cos(az) * c] }; }
  // jour : 0 (nuit profonde) à 1 (plein jour), en suivant l'élévation du soleil
  function jour(h) { return lisse(-0.12, 0.35, soleil(h).elevation); }

  /* ---------- la palette selon l'heure (couleurs en lumière linéaire) ----------
     [heure, zénith r,g,b, horizon r,g,b, couleur du soleil r,g,b, nuage clair r,g,b, nuage sombre r,g,b, étoiles] */
  var CLES = [
    [0,    0.004, 0.008, 0.034, 0.020, 0.040, 0.100, 0.35, 0.45, 0.70, 0.10, 0.13, 0.22, 0.02, 0.03, 0.07, 1.0],
    [4.8,  0.005, 0.010, 0.040, 0.030, 0.050, 0.120, 0.35, 0.45, 0.70, 0.12, 0.15, 0.26, 0.03, 0.04, 0.08, 0.9],
    [5.6,  0.040, 0.050, 0.200, 0.600, 0.260, 0.200, 1.00, 0.55, 0.28, 0.80, 0.45, 0.40, 0.14, 0.12, 0.24, 0.35],
    [6.3,  0.100, 0.200, 0.560, 0.950, 0.620, 0.420, 1.00, 0.72, 0.45, 1.00, 0.72, 0.58, 0.30, 0.28, 0.42, 0.0],
    [7.6,  0.130, 0.360, 0.820, 0.620, 0.760, 0.880, 1.00, 0.90, 0.75, 1.00, 0.94, 0.88, 0.45, 0.52, 0.66, 0.0],
    [10.5, 0.150, 0.420, 0.860, 0.420, 0.680, 0.860, 1.00, 0.95, 0.85, 1.00, 1.00, 0.98, 0.52, 0.60, 0.74, 0.0],
    [15.5, 0.150, 0.420, 0.860, 0.440, 0.690, 0.860, 1.00, 0.94, 0.82, 1.00, 0.99, 0.96, 0.50, 0.58, 0.72, 0.0],
    [17.4, 0.110, 0.280, 0.680, 0.780, 0.640, 0.540, 1.00, 0.78, 0.50, 1.00, 0.84, 0.66, 0.38, 0.38, 0.52, 0.0],
    [18.3, 0.050, 0.090, 0.340, 1.000, 0.500, 0.240, 1.00, 0.52, 0.22, 1.00, 0.55, 0.36, 0.24, 0.18, 0.34, 0.1],
    [19.0, 0.020, 0.030, 0.130, 0.700, 0.220, 0.220, 1.00, 0.40, 0.20, 0.70, 0.30, 0.34, 0.12, 0.09, 0.22, 0.5],
    [20.2, 0.006, 0.010, 0.050, 0.060, 0.070, 0.160, 0.35, 0.45, 0.70, 0.18, 0.20, 0.32, 0.03, 0.04, 0.10, 1.0],
    [24,   0.004, 0.008, 0.034, 0.020, 0.040, 0.100, 0.35, 0.45, 0.70, 0.10, 0.13, 0.22, 0.02, 0.03, 0.07, 1.0]
  ];
  function palette(h) {
    h = ((num(h, 12) % 24) + 24) % 24;
    var i = 0; while (i < CLES.length - 2 && h >= CLES[i + 1][0]) i++;
    var a = CLES[i], b = CLES[i + 1], t = borne((h - a[0]) / (b[0] - a[0]), 0, 1); t = t * t * (3 - 2 * t);
    var m = function (j) { return mix(a[j], b[j], t); };
    return { zenith: [m(1), m(2), m(3)], horizon: [m(4), m(5), m(6)], soleil: [m(7), m(8), m(9)], nuageClair: [m(10), m(11), m(12)], nuageSombre: [m(13), m(14), m(15)], etoiles: m(16) };
  }

  /* ---------- la Croix du Sud : quatre étoiles et les deux « pointeuses », en direction (azimut, élévation) vers le sud ---------- */
  var CROIX = [[177, 30, 1.0], [183, 36, 0.8], [180, 24, 0.9], [174.5, 33, 0.6], [189, 28, 0.7], [186, 19, 0.7]];
  function croix() {
    return CROIX.map(function (c) {
      var az = c[0] * Math.PI / 180, el = c[1] * Math.PI / 180, ce = Math.cos(el);
      return [Math.sin(az) * ce, Math.sin(el), -Math.cos(az) * ce, c[2]];
    });
  }

  /* ---------- les lumières : réglage de la lumière directe et de la lumière du ciel selon l'heure ---------- */
  function lumieres(h) {
    var s = soleil(h), l = lune(h), j = jour(h);
    var wS = lisse(-0.06, 0.16, s.elevation), wM = 1 - wS;
    var d = [s.dir[0] * wS + l.dir[0] * wM, s.dir[1] * wS + l.dir[1] * wM, s.dir[2] * wS + l.dir[2] * wM];
    var n = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / n, d[1] / n, d[2] / n];
    var p = palette(h);
    // la lumière directe : couleur du soleil le jour, bleu pâle la nuit ; jamais en dessous de 24 % pour rester jouable
    var cs = [mix(0.55, p.soleil[0], wS), mix(0.65, p.soleil[1], wS), mix(0.95, p.soleil[2], wS)];
    return { dir: d, couleur: cs, intensite: mix(0.24, 1, j), ciel: mix(0.45, 1, j), jour: j, soleil: s, lune: l };
  }

  /* ---------- le dôme ---------- */
  var VERT = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); p.z = p.w * 0.9999; gl_Position = p; }';
  var FRAG = [
    'precision highp float;',
    'varying vec3 vDir;',
    'uniform vec3 uSoleil; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSoleilCoul; uniform vec3 uNuageClair; uniform vec3 uNuageSombre;',
    'uniform float uNuages; uniform float uEtoiles; uniform float uTemps; uniform float uJour; uniform vec4 uCroix[6];',
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float hash3(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }',
    'float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < NUA_OCT; i++) { s += a * bruit(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }',
    'void main(){',
    '  vec3 d = normalize(vDir);',
    '  float el = d.y;',
    '  float h = clamp(el, 0.0, 1.0);',
    '  vec3 col = mix(uHorizon, uZenith, pow(h, 0.5));',
    '  if (el < 0.0) col = mix(uHorizon, uHorizon * 0.55, clamp(-el * 5.0, 0.0, 1.0));',
    '  float sd = max(dot(d, uSoleil), 0.0);',
    '  col += uSoleilCoul * (pow(sd, 6.0) * 0.16 + pow(sd, 48.0) * 0.45 + pow(sd, 700.0) * 1.2) * uJour;',
    '  col += uSoleilCoul * exp(-abs(el) * 7.0) * pow(sd, 2.0) * 0.35 * (1.0 - abs(uSoleil.y));',
    '  col += uSoleilCoul * smoothstep(0.99975, 0.99992, sd) * 14.0 * smoothstep(-0.04, 0.05, uSoleil.y);',
    '  if (uEtoiles > 0.01 && el > 0.0) {',
    '    vec3 q = floor(d * 190.0); float e = hash3(q); float tw = 0.75 + 0.25 * sin(uTemps * 2.0 + e * 40.0);',
    '    float s = step(0.9965, e) * tw * smoothstep(0.0, 0.25, el);',
    '    col += vec3(0.9, 0.95, 1.0) * s * uEtoiles * (0.5 + 1.5 * hash3(q + 3.1));',
    '    for (int i = 0; i < 6; i++) { float c = dot(d, normalize(uCroix[i].xyz)); col += vec3(1.0, 0.95, 0.85) * smoothstep(0.99985, 0.99999, c) * 3.0 * uCroix[i].w * uEtoiles; }',
    '  }',
    '  if (el > 0.015 && uNuages > 0.01) {',
    '    vec2 uv = d.xz / (el + 0.14) * 0.9 + uTemps * vec2(0.0035, 0.0012);',
    '    float n = fbm(uv * 1.7);',
    '    float cov = smoothstep(1.0 - uNuages, 1.0 - uNuages + 0.22, n);',
    '    vec2 vers = normalize(uSoleil.xz + vec2(1e-4)) * 0.07;',
    '    float n2 = fbm((uv + vers) * 1.7);',
    '    float lit = clamp(0.55 + (n - n2) * 5.0, 0.0, 1.0);',
    '    vec3 nc = mix(uNuageSombre, uNuageClair, lit);',
    '    nc += uSoleilCoul * pow(sd, 4.0) * 0.25 * lit * uJour;',
    '    col = mix(col, nc, cov * smoothstep(0.015, 0.2, el) * 0.93);',
    '  }',
    '  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');

  function installer(o) {
    o = o || {};
    var T = o.THREE, scene = o.scene, camera = o.camera, renderer = o.renderer;
    var inerte = { actif: false, maj: function () {}, heure: function () {}, regler: function () {}, etat: function () { return { actif: false }; }, liberer: function () {}, jour: function () { return 1; } };
    if (!T || !scene || !camera) return inerte;
    var Q = null; try { Q = new URLSearchParams(global.location ? global.location.search : ''); } catch (e) { Q = null; }
    if (Q && Q.get('ciel') === '0') return inerte;
    if (renderer && renderer.capabilities && renderer.capabilities.isWebGL2 === false) return inerte;

    var reduit = false; try { reduit = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    var S = { nuages: num(o.nuages, 0.45), etoiles: o.etoiles === false ? 0 : 1, intensite: borne(num(o.intensite, 1), 0, 1.5), brouillard: o.brouillard !== false, lumiere: o.lumiere !== false };
    var heureMode = o.heure == null ? 'reelle' : o.heure;
    if (Q && Q.get('heure') != null && isFinite(Number(Q.get('heure')))) heureMode = Number(Q.get('heure'));
    var vivant = true, erreur = null, tHeure = -1e9, derniere = null, mesh = null, mat = null;
    var base = { soleilI: o.soleil ? o.soleil.intensity : 1, soleilC: o.soleil && o.soleil.color ? o.soleil.color.clone() : null, hemiI: o.hemi ? o.hemi.intensity : 1, hemiC: o.hemi && o.hemi.color ? o.hemi.color.clone() : null, hemiG: o.hemi && o.hemi.groundColor ? o.hemi.groundColor.clone() : null, soleilDist: o.soleil && o.soleil.position ? Math.max(1, o.soleil.position.length()) : 100, fond: scene.background };
    var petit = !!o.small;
    try {
      var R = Math.max(1e-3, (camera.far || 100) * 0.5);
      var V = function (x, y, z) { return new T.Vector3(x, y, z); };
      var cr = croix().map(function (c) { return new T.Vector4(c[0], c[1], c[2], c[3]); });
      mat = new T.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, side: T.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
        defines: { NUA_OCT: petit ? 3 : 4 },
        uniforms: { uSoleil: { value: V(0, 1, 0) }, uZenith: { value: V(0.15, 0.42, 0.86) }, uHorizon: { value: V(0.44, 0.69, 0.86) }, uSoleilCoul: { value: V(1, 0.95, 0.85) }, uNuageClair: { value: V(1, 1, 1) }, uNuageSombre: { value: V(0.5, 0.6, 0.72) }, uNuages: { value: S.nuages }, uEtoiles: { value: 0 }, uTemps: { value: 0 }, uJour: { value: 1 }, uCroix: { value: cr } }
      });
      mesh = new T.Mesh(new T.SphereGeometry(R, 32, 16), mat);
      mesh.frustumCulled = false; mesh.renderOrder = -1000000; mesh.name = 'KwFX-ciel';
      scene.add(mesh);
      if (scene.background) scene.background = null;
      scene.userData.kwCiel = true; if (S.brouillard) scene.userData.kwBrouillardCiel = true;
    } catch (e) { erreur = e; }

    function calc() {
      var h = heureMode === 'reelle' ? heureReelle() : num(heureMode, 12);
      var p = palette(h), L = lumieres(h), k = S.intensite;
      derniere = { heure: h, palette: p, lumieres: L };
      if (typeof o.surHeure === 'function') { try { o.surHeure(h, L); } catch (e) {} }
      if (!mat) return;
      var u = mat.uniforms;
      u.uSoleil.value.set(L.soleil.dir[0], L.soleil.dir[1], L.soleil.dir[2]);
      u.uZenith.value.set(p.zenith[0], p.zenith[1], p.zenith[2]); u.uHorizon.value.set(p.horizon[0], p.horizon[1], p.horizon[2]);
      u.uSoleilCoul.value.set(p.soleil[0], p.soleil[1], p.soleil[2]);
      u.uNuageClair.value.set(p.nuageClair[0], p.nuageClair[1], p.nuageClair[2]); u.uNuageSombre.value.set(p.nuageSombre[0], p.nuageSombre[1], p.nuageSombre[2]);
      u.uNuages.value = S.nuages; u.uEtoiles.value = p.etoiles * S.etoiles; u.uJour.value = mix(0.15, 1, L.jour);
      if (S.brouillard && scene.fog && scene.fog.color) scene.fog.color.setRGB(p.horizon[0], p.horizon[1], p.horizon[2]);
      if (renderer && renderer.setClearColor) { try { renderer.setClearColor(new T.Color().setRGB(p.horizon[0], p.horizon[1], p.horizon[2]), 1); } catch (e) {} }
      if (S.lumiere && o.soleil && o.soleil.position) {
        var d = L.dir, dist = base.soleilDist, f = mix(1, 1, k);
        o.soleil.position.set(d[0] * dist, d[1] * dist, d[2] * dist);
        if (o.soleil.color) {
          var tint = L.couleur, bc = base.soleilC || { r: 1, g: 1, b: 1 };
          o.soleil.color.setRGB(mix(bc.r, tint[0] * bc.r, k), mix(bc.g, tint[1] * bc.g, k), mix(bc.b, tint[2] * bc.b, k));
        }
        o.soleil.intensity = base.soleilI * mix(1, L.intensite, k);
      }
      if (S.lumiere && o.hemi) {
        o.hemi.intensity = base.hemiI * mix(1, L.ciel, k);
        if (base.hemiC && o.hemi.color) {
          var warm = 1 - L.jour; // la nuit, le ciel d'appoint bleuit
          o.hemi.color.setRGB(base.hemiC.r * mix(1, 0.62, warm * k), base.hemiC.g * mix(1, 0.72, warm * k), base.hemiC.b * mix(1, 1.0, warm * k));
        }
      }
      if (o.oceanUniforms) {
        if (o.oceanUniforms.uSunDir) o.oceanUniforms.uSunDir.value.set(L.dir[0], L.dir[1], L.dir[2]);
        if (o.oceanUniforms.uDay) o.oceanUniforms.uDay.value = mix(1, mix(0.18, 1, L.jour), k);
      }
    }
    try { calc(); } catch (e) { erreur = e; }

    var C = {
      actif: !erreur, version: VERSION,
      maj: function (t) {
        if (!vivant || erreur || !mesh) return;
        try {
          mesh.position.copy(camera.position);
          mat.uniforms.uTemps.value = reduit ? 0 : num(t, 0) % 3000;
          var now = (global.performance && performance.now) ? performance.now() : Date.now();
          if (now - tHeure > 20000) { tHeure = now; calc(); }
        } catch (e) { erreur = e; if (global.console) console.warn('KwFX Ciel : repli sur le décor d\'origine.', e); retirer(); }
      },
      heure: function (h) { heureMode = h == null ? 'reelle' : h; tHeure = -1e9; try { calc(); } catch (e) {} return C; },
      regler: function (r) { r = r || {}; ['nuages', 'etoiles', 'intensite'].forEach(function (c) { if (r[c] != null) S[c] = num(r[c], S[c]); }); S.intensite = borne(S.intensite, 0, 1.5); try { calc(); } catch (e) {} return C; },
      jour: function () { return derniere ? derniere.lumieres.jour : 1; },
      etat: function () { return { actif: !erreur && vivant, erreur: erreur ? String(erreur.message || erreur) : null, heure: derniere ? derniere.heure : null, jour: derniere ? derniere.lumieres.jour : null, elevationSoleil: derniere ? derniere.lumieres.soleil.elevation : null, reglages: JSON.parse(JSON.stringify(S)) }; },
      liberer: function () { vivant = false; retirer(); }
    };
    function retirer() {
      try { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); } if (mat) mat.dispose(); } catch (e) {}
      mesh = null; delete scene.userData.kwCiel; delete scene.userData.kwBrouillardCiel;
      if (base.fond !== undefined && !scene.background) scene.background = base.fond;
    }
    return C;
  }

  /* ================================================================ le savoir */
  var SAVOIR = {
    sujet: 'ciel procédural', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-ciel.js',
    resume: 'Le ciel d\'un jeu 3d se calcule : dégradé zénith/horizon, soleil et halo, nuages qui dérivent, étoiles et Croix du Sud. Le soleil pilote aussi la lumière, les ombres et la couleur du brouillard, pour que tout raconte la même heure.',
    types: [
      { id: 'soleil', nom: 'Course du soleil', regle: 'Se lève à l\'est-sud-est vers 5 h 40, passe au nord à midi (hémisphère sud), se couche à l\'ouest-sud-ouest vers 18 h 50 en décembre à La Réunion. Élévation plafonnée à 60° pour garder des ombres lisibles.' },
      { id: 'palette', nom: 'Palette de l\'heure', regle: 'Onze clés (nuit, aube rose, matin, plein jour, heure dorée, crépuscule violet) interpolées en douceur ; l\'horizon prend la couleur du brouillard de la scène.' },
      { id: 'nuages', nom: 'Nuages', regle: 'Bruit fractal sur le dôme, dérive lente, flanc éclairé tourné vers le soleil, dorés au couchant ; immobiles si « Réduire les animations ».' },
      { id: 'nuit', nom: 'Nuit', regle: 'Étoiles qui scintillent à peine et Croix du Sud vers le sud ; la lune éclaire à 24 % au minimum pour rester jouable.' },
      { id: 'lumiere', nom: 'Lumières liées', regle: 'Lumière directe, lumière du ciel, brouillard et eau suivent l\'heure : un seul cadran pour tout le décor.' }
    ],
    regles: [
      'Dessiner le dôme sans test de profondeur et en premier : avec KwFX Cinéma il reste « du ciel » et garde sa couleur.',
      'Toujours garder le décor d\'origine comme repli : sans WebGL2 ou en cas d\'erreur, le jeu s\'affiche comme avant.',
      'Aucun clignotement : étoiles et nuages bougent très lentement.'
    ],
    pieges: [
      'Mesuré en rendu logiciel seulement : aucune preuve de fluidité sur iPhone ou iPad.',
      'L\'heure suivie est celle de La Réunion (fuseau Indian/Reunion) ; forcer avec ?heure=.',
      'Si le jeu a déjà son propre cycle jour/nuit, ne pas brancher les lumières (lumiere: false).'
    ]
  };

  var API = { version: VERSION, installer: installer, soleil: soleil, lune: lune, jour: jour, palette: palette, croix: croix, lumieres: lumieres, CLES: CLES, savoir: SAVOIR, SHADERS: { dome: FRAG, vertex: VERT }, heureReelle: heureReelle };
  global.KwFX_CIEL = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) {} }
  if (global.KwFX && global.KwFX.extension) {
    try { global.KwFX.extension('ciel', function (fx) { fx.ciel = function (opt) { return installer(opt); }; }); } catch (e) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
