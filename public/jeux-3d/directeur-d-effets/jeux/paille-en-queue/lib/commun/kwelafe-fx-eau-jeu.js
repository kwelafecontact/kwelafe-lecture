/* KwFX Eau de jeu 1.0 : l'eau d'une petite scène de jeu 3D (Z en haut), pour téléphone.
 * Née de Bisik rush. Trois briques :
 *   courant(o)   calcul pur : l'écoulement autour des pierres et l'écume derrière elles, dans une grille
 *   horizon(o)   calcul pur : de vraies montagnes relevées par direction et par distance, posées en couronne autour d'une scène de quelques mètres
 *   ronds(o)     les ronds dans l'eau, calculés par la carte graphique (three.js, WebGLRenderer)
 * Le courant est celui d'un cylindre dans un écoulement parfait, puis un sillage dessiné : c'est une image, pas une mesure. */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  function pas(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  /* o : { x0, y0, lx, ly, n, m, profondeur(x, y) en mètres, milieu(y) l'axe du lit, pierres [{ x, y, r }], aval: -1 ou 1 }
   * rend Float32Array(n * m * 4) : vitesse en travers, vitesse le long du lit (1 = plein courant), écume de 0 à 1, 1 */
  function courant(o) {
    var N = o.n || 48, M = o.m || 72, F = new Float32Array(N * M * 4), A = o.aval === 1 ? 1 : -1, mil = o.milieu || function () { return 0; }, P = o.pierres || [];
    for (var j = 0; j < M; j++) for (var i = 0; i < N; i++) {
      var x = o.x0 + o.lx * (i + .5) / N, y = o.y0 + o.ly * (j + .5) / M, s = pas(0, .5, o.profondeur ? o.profondeur(x, y) : 1);
      var vx = (mil(y + A * .4) - mil(y)) / .4 * s, vy = A * s, e = 0;
      for (var k = 0; k < P.length; k++) {
        var q = P[k], dx = x - q.x, dy = (y - q.y) * -A, d2 = dx * dx + dy * dy + 1e-3, r2 = q.r * q.r; /* dy > 0 : en amont */
        if (d2 < r2 * 9) { var c = r2 / Math.max(d2, r2); vx += s * 1.8 * c * dx * dy / d2; vy -= A * s * .9 * c * (dy * dy - dx * dx) / d2; }
        if (dy < q.r * .4 && dy > -2.3) { var l = q.r * (1.05 - dy * .22), t = 1 - pas(l * .35, l, Math.abs(dx)); e = Math.max(e, t * (1 - pas(0, 2.3, -dy)) * .85); }
        if (dy >= 0 && d2 < r2 * 2.4) e = Math.max(e, .55);
      }
      var z = (j * N + i) * 4; F[z] = vx; F[z + 1] = vy; F[z + 2] = s > 0 ? e : 0; F[z + 3] = 1;
    }
    return F;
  }

  /* o : { hauteurs (mètres, distances d'abord : [d * directions + a]), directions, ouverture en degrés, km [distance vraie de chaque rang],
   *       rayons [distance dans la scène de chaque rang], accent (1 = sans exagération), dessous: hauteur du premier rang, qui passe sous le bord du terrain }
   * rend { positions, vrai (altitude, km), index } ; x à droite, y devant, z en haut */
  function horizon(o) {
    var NA = o.directions, ND = o.km.length, P = new Float32Array(NA * ND * 3), V = new Float32Array(NA * ND * 2), I = [], ac = o.accent || 1;
    for (var d = 0; d < ND; d++) for (var a = 0; a < NA; a++) {
      var k = d * NA + a, t = (-.5 + a / (NA - 1)) * o.ouverture * Math.PI / 180, h = o.hauteurs[k], D = o.rayons[d];
      P[k * 3] = Math.sin(t) * D; P[k * 3 + 1] = Math.cos(t) * D; P[k * 3 + 2] = d === 0 && o.dessous !== undefined ? o.dessous : h / (o.km[d] * 1000) * D * ac;
      V[k * 2] = h; V[k * 2 + 1] = o.km[d];
      if (d < ND - 1 && a < NA - 1) I.push(k, k + 1, k + NA, k + 1, k + NA + 1, k + NA);
    }
    return { positions: P, vrai: V, index: I };
  }

  /* o : { THREE, renderer, x0, y0, lx, ly, n (points en travers), amorti } ; R.goutte(x, y, rayon, force) puis R.maj() à chaque image ; R.texture() : rouge = hauteur */
  function ronds(o) {
    var T = o.THREE, G = o.renderer, N = o.n || 128, M = Math.round(N * o.ly / o.lx), MAX = 16, file = [], u = [];
    for (var i = 0; i < MAX; i++) u.push(new T.Vector4(0, 0, 1, 0));
    var opt = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false };
    var a = new T.WebGLRenderTarget(N, M, opt), b = new T.WebGLRenderTarget(N, M, opt), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene();
    var mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { t: { value: null }, px: { value: new T.Vector2(1 / N, 1 / M) }, g: { value: u }, n: { value: 0 }, o: { value: new T.Vector4(o.x0, o.y0, o.lx, o.ly) }, am: { value: o.amorti || .978 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: 'uniform sampler2D t; uniform vec2 px; uniform vec4 g[16]; uniform vec4 o; uniform int n; uniform float am; varying vec2 u; void main(){ vec4 c=texture2D(t,u); float s=texture2D(t,u+vec2(px.x,0.0)).r+texture2D(t,u-vec2(px.x,0.0)).r+texture2D(t,u+vec2(0.0,px.y)).r+texture2D(t,u-vec2(0.0,px.y)).r; float h=((c.r+(s*.25-c.r)*.92)*2.0-c.g)*am; vec2 p=o.xy+u*o.zw; for(int i=0;i<16;i++){ if(i>=n) break; float d=distance(p,g[i].xy)/g[i].z; h-=g[i].w*exp(-d*d*2.5); } gl_FragColor=vec4(clamp(h,-1.0,1.0),c.r,0.0,1.0); }' });
    var geo = new T.PlaneGeometry(2, 2), me = new T.Mesh(geo, mat); me.frustumCulled = false; sc.add(me);
    return {
      goutte: function (x, y, r, f) { if (file.length < 160) file.push([x, y, Math.max(r, o.lx / N * 1.3), f]); },
      maj: function () {
        var k = Math.min(MAX, file.length), v = G.getRenderTarget(), i; for (i = 0; i < k; i++) u[i].fromArray(file[i]); file.splice(0, k);
        mat.uniforms.n.value = k; mat.uniforms.t.value = a.texture; G.setRenderTarget(b); G.render(sc, cam); G.setRenderTarget(v); var x = a; a = b; b = x;
      },
      texture: function () { return a.texture; }, attente: function () { return file.length; },
      liberer: function () { a.dispose(); b.dispose(); mat.dispose(); geo.dispose(); }
    };
  }

  var SAVOIR = {
    sujet: 'eau de jeu', version: VERSION, date: '2026-12-28', moduleNom: 'kwelafe-fx-eau-jeu.js',
    resume: 'Pour une petite scène de jeu : courant autour des pierres, ronds dans l\'eau et vraies montagnes en couronne, à bas prix sur téléphone.',
    regles: ['Dessiner la scène sans l\'eau, copier l\'image (copyFramebufferToTexture), puis dessiner l\'eau en dernier : elle la voit à travers, sans second rendu.', 'Le premier rang de l\'horizon passe sous le bord du terrain, sinon un trou se voit au bout de la vallée.', 'Aucune nappe plate au-dessus du niveau de l\'eau au loin : elle fait un aplat gris dans le lit.', 'Ce qui bouge sous l\'eau se déforme peu : une réfraction forte hache les petits poissons.', 'Le relief accentué se dit dans les crédits.'],
    pieges: ['Un paquet de contrôle en rendu logiciel ne mesure pas la cadence.', 'Certains hébergements ne servent pas les .glb ni les .bin : prévoir une version .json.'],
    sources: ['Écoulement parfait autour d\'un cylindre (formule classique) ; documentation three.js, WebGLRenderer.copyFramebufferToTexture']
  };
  var API = { version: VERSION, courant: courant, horizon: horizon, ronds: ronds, savoir: SAVOIR };
  global.KwFX_EAU_JEU = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
