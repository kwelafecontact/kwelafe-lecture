/*!
 * KwFX v5.2 « Rendu » — l'étalonnage, la vignette, le grain et l'aberration chromatique, pour les jeux DOM et three.js.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ce que les studios appellent « post-traitement » : l'image finale est travaillée comme un film.
 *
 * Jeux DOM / canvas 2D (tous les jeux du site) :
 *   const r = fx.rendu2d({ cible: document.querySelector('#jeu'), etalonnage: 'pei', vignette: .25, grain: .05 });
 *   r.etalonnage('soir', 1200)            // fondu vers un autre étalonnage (neutre, pei, soir, nuit, volcan, lagon, aquarelle, cyclone)
 *   r.heure(17.5)                         // l'étalonnage suit l'heure du jour (aube, jour, soir, crépuscule, nuit)
 *   r.impact(.8)                          // aberration chromatique + vignette qui pulse (choc, erreur grave, pépite)
 *   r.regler({ vignette: .4, grain: .03, aberration: 1 }) ; r.etat() ; r.liberer()
 *   automatique : erreur grave, pépite, victoire et record déclenchent leur propre pulsation (option auto: false pour couper)
 *
 * Jeux three.js :
 *   const r3 = fx.rendu3d({ THREE, renderer, scene, camera, composer, etalonnage: 'pei', exposition: 1 })
 *   r3.maj(dt)                            // à chaque image si on n'utilise pas de composer (sinon la passe est ajoutée au composer)
 *   r3.eclairer({ soleil: '#FFE2B0', ciel: '#9CC8FF', sol: '#6B4A2B', ombres: 2048 })   // éclairage en 3 points + ombres douces
 *   r3.impact(.8) ; r3.etalonnage('volcan', 800) ; r3.regler({ vignette, grain, aberration, exposition }) ; r3.liberer()
 *   Le rendu est tonalisé (ACES) et l'aberration, le grain et la vignette sont calculés en une seule passe.
 *
 * Tout est facultatif et coupé si l'appareil est lent (le gouverneur v5.6 réduit d'abord le grain, puis l'aberration) ou si
 * « Réduire les animations » est demandé via KwFX.init({ reduireAnimations: true }).
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.extension) { if (global.console) console.error('KwFX Rendu : chargez kwelafe-fx.js (v5.2 ou plus) avant ce fichier.'); return; }
  if (KwFX.rendu && KwFX.rendu.version >= 5.2) return;

  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function melange(a, b, t) { return a + (b - a) * t; }
  function hexRgb(h) { h = String(h || '#000000'); var m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return [0, 0, 0]; var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* Étalonnages : contraste, saturation et luminosité (CSS), teinte = voile de couleur doux, alpha = force du voile */
  var ETALONNAGES = {
    neutre:     { contraste: 1,    saturation: 1,    luminosite: 1,    teinte: '#FFFFFF', alpha: 0,    exposition: 1.0 },
    pei:        { contraste: 1.06, saturation: 1.16, luminosite: 1.02, teinte: '#FFD9A0', alpha: 0.07, exposition: 1.05 },
    soir:       { contraste: 1.08, saturation: 1.18, luminosite: 0.96, teinte: '#FF9A55', alpha: 0.16, exposition: 0.98 },
    crepuscule: { contraste: 1.1,  saturation: 1.1,  luminosite: 0.86, teinte: '#7A4FA0', alpha: 0.22, exposition: 0.9 },
    nuit:       { contraste: 1.1,  saturation: 0.82, luminosite: 0.72, teinte: '#1D3A7A', alpha: 0.34, exposition: 0.82 },
    aube:       { contraste: 1.02, saturation: 1.05, luminosite: 1.0,  teinte: '#FFB6C8', alpha: 0.12, exposition: 1.0 },
    volcan:     { contraste: 1.16, saturation: 1.2,  luminosite: 0.9,  teinte: '#FF4A1C', alpha: 0.14, exposition: 0.95 },
    lagon:      { contraste: 1.03, saturation: 1.22, luminosite: 1.05, teinte: '#7FE8E0', alpha: 0.1,  exposition: 1.06 },
    aquarelle:  { contraste: 0.92, saturation: 1.05, luminosite: 1.06, teinte: '#FFF1DC', alpha: 0.12, exposition: 1.05 },
    cyclone:    { contraste: 1.12, saturation: 0.7,  luminosite: 0.78, teinte: '#384B5E', alpha: 0.3,  exposition: 0.85 }
  };
  var HEURES = [[0, 'nuit'], [4.6, 'nuit'], [5.8, 'aube'], [7.6, 'neutre'], [11, 'pei'], [15.5, 'pei'], [17.4, 'soir'], [18.5, 'crepuscule'], [20.2, 'nuit'], [24, 'nuit']];

  function etalonnageDe(x) {
    if (typeof x === 'string') return ETALONNAGES[x] || ETALONNAGES.neutre;
    var b = ETALONNAGES.neutre, o = {}; for (var k in b) o[k] = x && x[k] != null ? x[k] : b[k]; return o;
  }
  function parHeure(h) {
    h = ((num(h, 12) % 24) + 24) % 24;
    for (var i = 1; i < HEURES.length; i++) if (h <= HEURES[i][0]) {
      var a = HEURES[i - 1], b = HEURES[i], t = (h - a[0]) / Math.max(0.0001, b[0] - a[0]);
      return mixEt(ETALONNAGES[a[1]], ETALONNAGES[b[1]], ease(t));
    }
    return ETALONNAGES.nuit;
  }
  function mixEt(A, B, t) {
    var ca = hexRgb(A.teinte), cb = hexRgb(B.teinte), c = [0, 1, 2].map(function (i) { return Math.round(melange(ca[i], cb[i], t)); });
    return { contraste: melange(A.contraste, B.contraste, t), saturation: melange(A.saturation, B.saturation, t), luminosite: melange(A.luminosite, B.luminosite, t),
      teinte: '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''), alpha: melange(A.alpha, B.alpha, t), exposition: melange(A.exposition, B.exposition, t) };
  }

  /* ================================================================ DOM */
  var compteurFiltre = 0;
  function rendu2d(fx, o) {
    o = o || {};
    if (fx._detruit) return null;
    if (fx._rendu2d) fx._rendu2d.liberer();
    var vie = fx._vie, cible = o.cible || (fx.cibleEcran && fx.cibleEcran()) || fx.conteneur;
    var reduit = !!fx.opt.reduireAnimations, epub = fx.opt.support === 'epub';
    var S = { vignette: borne(num(o.vignette, epub ? 0.12 : 0.22), 0, 0.8), grain: borne(num(o.grain, epub ? 0 : 0.045), 0, 0.2), aberration: borne(num(o.aberration, 1), 0, 2), auto: o.auto !== false };
    var cour = etalonnageDe(o.etalonnage || 'pei'), filtreAvant = cible.style.filter;
    var id = 'kwfx-ab-' + (++compteurFiltre), svg = null, dxR = null, dxB = null, pulse = 0, grainOk = !reduit && S.grain > 0, fpsBas = false, vivant = true;

    /* voile de couleur (étalonnage) + vignette + grain, au-dessus du jeu, sous l'interface de KwFX */
    var voile = fx.calqueDiv('inset:0;mix-blend-mode:soft-light;opacity:0;transition:none');
    var vig = fx.calqueDiv('inset:0;opacity:1;transition:none');
    var gr = fx.calqueDiv('inset:-64px;mix-blend-mode:overlay;opacity:0;background-size:128px 128px;image-rendering:pixelated');
    gr.setAttribute('aria-hidden', 'true');

    function fabriquerGrain() {
      var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), im = x.createImageData(128, 128), d = im.data;
      for (var i = 0; i < d.length; i += 4) { var v = 96 + Math.random() * 64; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(im, 0, 0); return c.toDataURL('image/png');
    }
    if (grainOk) {
      try {
        gr.style.backgroundImage = 'url(' + fabriquerGrain() + ')';
        var pas = []; for (var p = 0; p < 6; p++) pas.push({ transform: 'translate(' + Math.round(Math.random() * -64) + 'px,' + Math.round(Math.random() * -64) + 'px)' });
        pas.push(pas[0]); vie.anime(gr, pas, { duration: 600, iterations: Infinity, easing: 'steps(1)' });
      } catch (e) { grainOk = false; }
    }

    function creerFiltreSVG() {
      if (svg || reduit) return;
      var ns = 'http://www.w3.org/2000/svg';
      svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0';
      svg.innerHTML = '<filter id="' + id + '" color-interpolation-filters="sRGB" x="-2%" y="-2%" width="104%" height="104%">' +
        '<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
        '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="v"/>' +
        '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>' +
        '<feOffset in="r" dx="0" dy="0" result="ro"/><feOffset in="b" dx="0" dy="0" result="bo"/>' +
        '<feBlend in="ro" in2="v" mode="screen" result="rv"/><feBlend in="rv" in2="bo" mode="screen"/></filter>';
      document.body.appendChild(svg); vie.root(svg);
      dxR = svg.querySelector('feOffset[result="ro"]'); dxB = svg.querySelector('feOffset[result="bo"]');
    }

    function appliquer() {
      var f = 'contrast(' + cour.contraste.toFixed(3) + ') saturate(' + cour.saturation.toFixed(3) + ') brightness(' + cour.luminosite.toFixed(3) + ')';
      if (pulse > 0.02 && svg) f += ' url(#' + id + ')';
      cible.style.filter = f;
      voile.style.background = cour.teinte; voile.style.opacity = String(cour.alpha.toFixed(3));
      var a = S.vignette + pulse * 0.25;
      vig.style.background = 'radial-gradient(ellipse at center, rgba(0,0,0,0) ' + Math.round(58 - pulse * 14) + '%, rgba(' + (pulse > 0.05 ? Math.round(30 + pulse * 70) + ',8,8' : '0,0,0') + ',' + a.toFixed(3) + ') 100%)';
      gr.style.opacity = grainOk && !fpsBas ? String(S.grain) : '0';
    }

    var anim = null;
    function fondu(vers, ms) {
      var de = { contraste: cour.contraste, saturation: cour.saturation, luminosite: cour.luminosite, teinte: cour.teinte, alpha: cour.alpha, exposition: cour.exposition };
      if (anim) { vie.cancelAnimationFrame(anim); anim = null; }
      if (!ms || reduit) { cour = etalonnageDe(vers); appliquer(); return; }
      var t0 = vie.maintenant();
      (function pas(t) {
        if (!vivant) return;
        var k = ease(borne((vie.maintenant() - t0) / ms, 0, 1)); cour = mixEt(de, etalonnageDe(vers), k); appliquer();
        if (k < 1) anim = vie.requestAnimationFrame(pas); else anim = null;
      })();
    }

    var impulsion = null;
    function impact(force, couleurErreur) {
      if (!vivant || reduit || fx._detruit) return;
      var k = borne(num(force, 0.6), 0, 1) * (fx.opt.public === 'petit' ? 0.5 : 1); if (k <= 0) return;
      if (S.aberration > 0 && !fpsBas) creerFiltreSVG();
      var t0 = vie.maintenant(), dur = 180 + 260 * k; if (impulsion) vie.cancelAnimationFrame(impulsion);
      (function pas() {
        if (!vivant) return;
        var u = borne((vie.maintenant() - t0) / dur, 0, 1), e = Math.pow(1 - u, 2); pulse = e * k;
        if (dxR && dxB) { var px = e * k * 7 * S.aberration; dxR.setAttribute('dx', (-px).toFixed(2)); dxB.setAttribute('dx', px.toFixed(2)); }
        appliquer();
        if (u < 1) impulsion = vie.requestAnimationFrame(pas); else { impulsion = null; pulse = 0; appliquer(); }
      })();
    }

    /* adaptation à la vitesse de l'appareil : on enlève d'abord le grain, puis l'aberration */
    var veille = vie.setInterval(function () {
      var f = fx.particules && fx.particules.fps || 60, bas = f < 38 && fx.particules.n > 0;
      if (bas !== fpsBas) { fpsBas = bas; appliquer(); }
    }, 1500);

    /* gestes automatiques sur les moments forts */
    var evOrig = fx.evenement, auto = null;
    if (S.auto) {
      auto = function (type, d) {
        var dec = evOrig.apply(fx, arguments);
        try {
          if (type === 'erreur' && d && d.grave) impact(0.7);
          else if (type === 'pepite' || (dec && dec.pepite)) impact(0.45);
          else if (type === 'victoire' || type === 'record') impact(0.55);
        } catch (e) { /* jamais bloquant */ }
        return dec;
      };
      fx.evenement = auto;
    }

    var R = {
      etalonnage: function (nom, ms) { if (nom === undefined) return cour; fondu(nom, ms == null ? 0 : ms); return R; },
      heure: function (h, ms) { var e = parHeure(h); fondu(e, ms == null ? 600 : ms); return R; },
      impact: function (k) { impact(k); return R; },
      regler: function (p) {
        p = p || {};
        if (p.vignette != null) S.vignette = borne(num(p.vignette, S.vignette), 0, 0.8);
        if (p.grain != null) { S.grain = borne(num(p.grain, S.grain), 0, 0.2); grainOk = !reduit && S.grain > 0 && !!gr.style.backgroundImage; }
        if (p.aberration != null) S.aberration = borne(num(p.aberration, S.aberration), 0, 2);
        appliquer(); return R;
      },
      etat: function () { return { vignette: S.vignette, grain: grainOk && !fpsBas ? S.grain : 0, aberration: S.aberration, etalonnage: cour, allege: fpsBas, reduit: reduit }; },
      liberer: function () {
        if (!vivant) return; vivant = false;
        if (anim) vie.cancelAnimationFrame(anim); if (impulsion) vie.cancelAnimationFrame(impulsion); vie.clearInterval(veille);
        if (auto && fx.evenement === auto) fx.evenement = evOrig;
        cible.style.filter = filtreAvant || ''; [voile, vig, gr].forEach(function (e) { if (e.parentNode) e.remove(); });
        if (svg && svg.parentNode) svg.remove(); if (fx._rendu2d === R) fx._rendu2d = null;
      }
    };
    appliquer(); fx._rendu2d = R; return R;
  }

  /* ================================================================ three.js */
  var VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var FS = [
    'precision highp float; varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT; uniform float uVig; uniform float uGrain; uniform float uAber; uniform float uImpact; uniform float uExpo;',
    'uniform vec3 uTeinte; uniform float uAlpha; uniform float uContr; uniform float uSat;',
    'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT) * 43758.5453); }',
    'vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }',
    'void main(){',
    '  vec2 c = vUv - 0.5; float d = dot(c, c); vec2 dir = normalize(c + 1e-5);',
    '  float ab = (uAber * 0.0016 + uImpact * 0.012) * (0.4 + d * 3.0);',
    '  vec3 col = vec3(texture2D(tDiffuse, vUv + dir * ab).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - dir * ab).b);',
    '  col *= uExpo; col = aces(col);',
    '  float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, uSat); col = (col - 0.5) * uContr + 0.5;',
    '  col = mix(col, col * uTeinte * 1.15, uAlpha);',
    '  col *= 1.0 - smoothstep(0.18, 0.62, d) * (uVig + uImpact * 0.35);',
    '  col += (h(vUv * 1000.0) - 0.5) * uGrain;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function rendu3d(fx, o) {
    o = o || {};
    var THREE = o.THREE; if (!THREE || !o.renderer) throw new Error('rendu3d : il faut { THREE, renderer }');
    var renderer = o.renderer, vie = fx._vie, reduit = !!fx.opt.reduireAnimations;
    var S = { vignette: borne(num(o.vignette, 0.35), 0, 1), grain: borne(num(o.grain, 0.03), 0, 0.12), aberration: borne(num(o.aberration, 1), 0, 2), exposition: borne(num(o.exposition, 1), 0.2, 3) };
    var cour = etalonnageDe(o.etalonnage || 'pei'), impulsion = 0, vivant = true, t = 0;
    var avant = { tm: renderer.toneMapping, ex: renderer.toneMappingExposure, ombres: renderer.shadowMap && renderer.shadowMap.enabled, type: renderer.shadowMap && renderer.shadowMap.type };
    /* la passe calcule elle-même le rendu final (ACES) : on coupe le mappage du moteur pour ne pas le faire deux fois */
    var passe = !!o.composer;
    if (passe) renderer.toneMapping = THREE.NoToneMapping;
    if (renderer.shadowMap) { renderer.shadowMap.enabled = true; if (THREE.PCFSoftShadowMap != null) renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

    var mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uVig: { value: S.vignette }, uGrain: { value: S.grain }, uAber: { value: S.aberration }, uImpact: { value: 0 },
        uExpo: { value: S.exposition * cour.exposition }, uTeinte: { value: new THREE.Color(cour.teinte) }, uAlpha: { value: cour.alpha }, uContr: { value: cour.contraste }, uSat: { value: cour.saturation } } });
    var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    var sc = new THREE.Scene(); sc.add(quad); var cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    function pousser() {
      var u = mat.uniforms; u.uVig.value = S.vignette; u.uGrain.value = reduit ? 0 : S.grain; u.uAber.value = reduit ? 0 : S.aberration; u.uImpact.value = reduit ? 0 : impulsion;
      u.uExpo.value = S.exposition * cour.exposition; u.uTeinte.value.set(cour.teinte); u.uAlpha.value = cour.alpha; u.uContr.value = cour.contraste; u.uSat.value = cour.saturation;
    }
    var pass = { enabled: true, needsSwap: true, clear: false, renderToScreen: false, isPass: true,
      setSize: function () {}, dispose: function () {},
      render: function (rd, ecriture, lecture) { t = (t + 0.013) % 100; mat.uniforms.uT.value = t; pousser(); mat.uniforms.tDiffuse.value = lecture.texture; rd.setRenderTarget(this.renderToScreen ? null : ecriture); rd.render(sc, cam); } };

    if (passe) {
      var c = o.composer, l = c.passes, dernier = l[l.length - 1];
      if (dernier && (dernier.isOutputPass || (dernier.constructor && dernier.constructor.name === 'OutputPass'))) { c.insertPass ? c.insertPass(pass, l.length - 1) : l.splice(l.length - 1, 0, pass); }
      else { if (dernier) dernier.renderToScreen = false; c.addPass(pass); pass.renderToScreen = true; }
    } else {
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = S.exposition * cour.exposition;
    }

    var anim = 0;
    var R = {
      passe: pass,
      maj: function (dt) {
        if (!vivant) return R; dt = dt || 0.016;
        if (impulsion > 0) { impulsion = Math.max(0, impulsion - dt * 2.8); }
        if (!passe) renderer.toneMappingExposure = S.exposition * cour.exposition;
        return R;
      },
      impact: function (k) { if (!reduit) impulsion = Math.max(impulsion, borne(num(k, 0.6), 0, 1)); return R; },
      etalonnage: function (nom, ms) {
        if (nom === undefined) return cour;
        var de = cour, vers = etalonnageDe(nom); if (anim) vie.cancelAnimationFrame(anim);
        if (!ms || reduit) { cour = vers; return R; }
        var t0 = vie.maintenant();
        (function pas() { var k = ease(borne((vie.maintenant() - t0) / ms, 0, 1)); cour = mixEt(de, vers, k); if (k < 1 && vivant) anim = vie.requestAnimationFrame(pas); })();
        return R;
      },
      regler: function (p) {
        p = p || {};
        if (p.vignette != null) S.vignette = borne(num(p.vignette, S.vignette), 0, 1);
        if (p.grain != null) S.grain = borne(num(p.grain, S.grain), 0, 0.12);
        if (p.aberration != null) S.aberration = borne(num(p.aberration, S.aberration), 0, 2);
        if (p.exposition != null) S.exposition = borne(num(p.exposition, S.exposition), 0.2, 3);
        return R;
      },
      /* éclairage en trois points + ombres douces, prêt à l'emploi */
      eclairer: function (e) {
        e = e || {}; var scene = o.scene; if (!scene) return null;
        var hemi = new THREE.HemisphereLight(new THREE.Color(e.ciel || '#A8D0FF'), new THREE.Color(e.sol || '#6B4A2B'), num(e.ambiance, 0.7));
        var soleil = new THREE.DirectionalLight(new THREE.Color(e.soleil || '#FFE2B0'), num(e.force, 2.2)); soleil.position.set(-8, 14, 6);
        var taille = Math.round(borne(num(e.ombres, 2048), 256, 4096)); soleil.castShadow = taille > 0;
        if (soleil.castShadow) { soleil.shadow.mapSize.set(taille, taille); var r = num(e.rayon, 14); var sh = soleil.shadow.camera; sh.left = -r; sh.right = r; sh.top = r; sh.bottom = -r; sh.near = 0.5; sh.far = 60; soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.03; soleil.shadow.radius = 4; }
        var contre = new THREE.DirectionalLight(new THREE.Color(e.contre || '#9CC8FF'), num(e.contreForce, 0.7)); contre.position.set(9, 6, -8);
        scene.add(hemi, soleil, contre); R._lumieres = [hemi, soleil, contre];
        return { hemi: hemi, soleil: soleil, contre: contre };
      },
      etat: function () { return { passe: passe, vignette: S.vignette, grain: S.grain, aberration: S.aberration, exposition: S.exposition, impact: impulsion, etalonnage: cour }; },
      liberer: function () {
        if (!vivant) return; vivant = false; if (anim) vie.cancelAnimationFrame(anim);
        if (passe && o.composer) { var l = o.composer.passes, i = l.indexOf(pass); if (i >= 0) l.splice(i, 1); }
        renderer.toneMapping = avant.tm; renderer.toneMappingExposure = avant.ex;
        if (renderer.shadowMap) { renderer.shadowMap.enabled = !!avant.ombres; if (avant.type != null) renderer.shadowMap.type = avant.type; }
        if (R._lumieres && o.scene) R._lumieres.forEach(function (x) { o.scene.remove(x); }); quad.geometry.dispose(); mat.dispose();
        if (fx._rendu3d === R) fx._rendu3d = null;
      }
    };
    fx._rendu3d = R; return R;
  }

  KwFX.rendu = { version: 5.2, etalonnages: Object.keys(ETALONNAGES), parHeure: function (h) { return parHeure(h); } };
  KwFX.extension('rendu', function (fx) {
    fx.rendu2d = function (o) { return rendu2d(fx, o); };
    fx.rendu3d = function (o) { return rendu3d(fx, o); };
  });
})(typeof window !== 'undefined' ? window : this);
