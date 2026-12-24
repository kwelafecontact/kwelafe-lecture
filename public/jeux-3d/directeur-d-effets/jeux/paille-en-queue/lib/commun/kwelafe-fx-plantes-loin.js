/* KwFX Plantes, au loin 1.0 (KwFX_PLANTES_LOIN) : la version très légère d'un arbre vu de loin.
 * On photographie une plante (ou tout objet three.js) sous 64 angles : couleur, relief, profondeur, lumière reçue.
 * Au loin, deux triangles par arbre choisissent les trois photos les plus proches de l'œil et les éclairent avec le vrai soleil.
 *   const C = KwFX_PLANTES_LOIN.cuire({ THREE, renderer, vue: V });            // V : une vue de KwFX_PLANTES_RENDU
 *   const C = await KwFX_PLANTES_LOIN.charger({ THREE, renderer, url: '../commun/arbres-loin/letchi' });   // photos déjà faites
 *   const F = KwFX_PLANTES_LOIN.foret({ THREE, scene, cliche: C, places: [[x, y, z, taille, tour], ...], pres: 40 });
 *   ombreSol: true ajoute l'ombre couchée sur un sol plat (deux triangles de plus) ; sinon castShadow, dans la portée de la carte d'ombres.
 *   F.maj(dt, camera, { soleil: [x, y, z], vent: 4 }) à chaque image ; F.liberer() ; C.liberer().
 * WebGLRenderer de three.js (r187). ?loin=0 coupe. Ne remplace pas la plante de près : en dessous de C.distance(...) la photo se voit. */
(function (racine) {
  'use strict';
  const VERSION = '1.0', borne = (x, a, b) => x < a ? a : x > b ? b : x;

  /* ------------------------------------------------------------ calcul pur : la demi-sphère dépliée en carré (octaèdre) */
  /* direction (vers l'œil, y en haut) -> carré [0, 1]², et retour. Tout ce qui est sous l'horizon est ramené à l'horizon. */
  /* PENCHE < 1 : plus de photos près de l'horizon, là où un joueur regarde les arbres, moins vues du ciel */
  const PENCHE = .6;
  function versCarre(d) { const y0 = Math.max(0, d[1]), h = Math.hypot(d[0], d[2]), y = Math.pow(y0 / (Math.hypot(y0, h) || 1), PENCHE), k = Math.sqrt(1 - y * y) / (h || 1); d = [d[0] * k, y, d[2] * k]; const s = Math.abs(d[0]) + y + Math.abs(d[2]) || 1, x = d[0] / s, z = d[2] / s; return [(x + z) * .5 + .5, (z - x) * .5 + .5]; }
  function versDirection(u, v) { const a = u * 2 - 1, b = v * 2 - 1, x = (a - b) * .5, z = (a + b) * .5, y = 1 - Math.abs(x) - Math.abs(z), l = Math.hypot(x, y, z) || 1, w = Math.pow(Math.max(0, y / l), 1 / PENCHE), h = Math.hypot(x, z), k = h < 1e-9 ? 0 : Math.sqrt(1 - w * w) / h; return [x * k, w, z * k]; }
  const vueDe = (i, j, n) => versDirection(i / (n - 1), j / (n - 1));
  /* les trois photos voisines d'une direction et leur part (somme 1) */
  function voisines(d, n) { const c = versCarre(d), x = c[0] * (n - 1), y = c[1] * (n - 1), i = Math.min(n - 2, Math.floor(x)), j = Math.min(n - 2, Math.floor(y)), f = x - i, g = y - j, haut = f > g; return [{ i, j, part: 1 - Math.max(f, g) }, { i: i + (haut ? 1 : 0), j: j + (haut ? 0 : 1), part: Math.abs(f - g) }, { i: i + 1, j: j + 1, part: Math.min(f, g) }]; }
  /* le repère d'une photo : droite et haut de l'image */
  function repereVue(d) { const l = Math.hypot(d[0], d[2]); const r = l < 1e-4 ? [1, 0, 0] : [d[2] / l, 0, -d[0] / l]; return { r, u: [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]] }; }
  /* distance (m) à partir de laquelle une photo a au moins autant de points que l'écran */
  function distanceDe(rayon, tuile, pixels, fov) { return 2 * rayon * (pixels / 2 / Math.tan((fov || 50) * Math.PI / 360)) / tuile; }
  /* des places sans hasard caché : angle d'or, puis écart minimal */
  function semer(o) { const L = [], OR = 137.50776 * Math.PI / 180, n = o.n || 200, a = o.de || 20, b = o.a || 200, e = o.ecart || 5; for (let i = 0; L.length < n && i < n * 6; i++) { const t = (i + .5) / (n * 1.4); if (t > 1) break; const d = Math.sqrt(a * a + t * (b * b - a * a)), g = i * OR, h = Math.sin(i * 12.9898 + 4.1) * 43758.5453, w = h - Math.floor(h), k = Math.sin(i * 78.233 + 1.7) * 24634.6345, q = k - Math.floor(k), x = Math.cos(g) * d + (w - .5) * e * .7, z = Math.sin(g) * d + (q - .5) * e * .7; if (L.some(p => Math.hypot(p[0] - x, p[2] - z) < e)) continue; L.push([x, o.sol ? o.sol(x, z) : 0, z, (o.min || .8) + w * ((o.max || 1.1) - (o.min || .8)), q * Math.PI * 2]); } return L; }

  /* réglé espèce par espèce contre la vraie plante (outils/plantes-blender/loin-mesure.cjs --regler=1) : seuil du feuillage et ton moyen */
  const REGLAGES = /*reglages*/{letchi:{seuil:0.488,ton:[1.06,1.03,1.4]},vacoa:{seuil:0.326,ton:[1.09,0.75,1.09]},'frangipanier-blanc':{seuil:0.297,ton:[1,0.96,1.16]},'frangipanier-rose':{seuil:0.298,ton:[1.01,0.96,1.2]},'frangipanier-rouge':{seuil:0.297,ton:[1.01,0.94,1.22]},hortensia:{seuil:0.427,ton:[1.02,0.98,0.97]},'oiseau-de-paradis':{seuil:0.59,ton:[0.82,0.8,1.25]},'rose-edouard':{seuil:0.407,ton:[1.06,1.02,1.4]},bougainvillier:{seuil:0.345,ton:[0.95,0.93,0.96]},'rose-de-porcelaine':{seuil:0.484,ton:[1.2,1.11,1.4]},anthurium:{seuil:0.5,ton:[1.16,1.1,1.4]},'geranium-rosat':{seuil:0.409,ton:[1.24,1.15,1.4]},manguier:{seuil:0.286,ton:[1.19,1,1.4]},flamboyant:{seuil:0.512,ton:[0.75,0.82,1.27]},badamier:{seuil:0.27,ton:[1,0.97,1.18]},filao:{seuil:0.242,ton:[1.08,1.12,1.37]},'tamarin-des-hauts':{seuil:0.185,ton:[1,0.98,1.11]},'tan-rouge':{seuil:0.388,ton:[1.04,0.93,1.4]},'palmiste-rouge':{seuil:0.617,ton:[1.22,1.09,1.4]},'latanier-rouge':{seuil:0.35,ton:[1.08,1.06,1.2]},cocotier:{seuil:0.648,ton:[1.18,1.07,1.4]},fanjan:{seuil:0.5,ton:[1.4,1.23,1.4]},'fanjan-male':{seuil:0.574,ton:[1.4,1.27,1.4]},bananier:{seuil:0.421,ton:[1.3,1.16,1.4]},'canne-a-sucre':{seuil:0.447,ton:[1.23,1.13,1.4]},'choca-vert':{seuil:0.557,ton:[1.25,1.09,1.4]}}/*fin*/;

  /* ------------------------------------------------------------ la prise de vue */
  const SORTIE = `
{ vec3 kwW = ( uKwCam * vec4( - vViewPosition, 1. ) ).xyz; if ( kwW.y < uKwSol ) discard;
float kwC = diffuseColor.a >= .5 ? 1. : 0.; if ( kwC < .5 ) discard;
float kwL = KWLUM;
gl_FragColor = uKwPasse < .5 ? vec4( sqrt( clamp( diffuseColor.rgb, 0., 1. ) ), 1. ) : vec4( normal.xy * .5 + .5, clamp( dot( kwW - uKwC.xyz, uKwD ) / uKwC.w * .5 + .5, 0., 1. ), .02 + .98 * clamp( kwL, 0., 1. ) ); }`;
  let tirages = 0;
  function preparer(mat, U) {
    const av = { b: mat.onBeforeCompile, c: mat.customProgramCacheKey, s: mat.side }, cle = av.c.call(mat);
    mat.onBeforeCompile = function (s, r) { av.b.call(mat, s, r); Object.assign(s.uniforms, U); const f = s.fragmentShader, l = /varying vec4 vR;/.test(f) ? 'vR.a' : /varying float vLumB;/.test(f) ? 'vLumB' : '1.'; s.fragmentShader = 'uniform mat4 uKwCam; uniform float uKwSol; uniform float uKwPasse; uniform vec4 uKwC; uniform vec3 uKwD;\n' + f.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + SORTIE.replace('KWLUM', l)); };
    const no = ++tirages; mat.customProgramCacheKey = () => cle + 'loin' + no;   /* une matière déjà photographiée garderait sinon les réglages de la première prise */ mat.needsUpdate = true;
    return () => { mat.onBeforeCompile = av.b; mat.customProgramCacheKey = av.c; mat.needsUpdate = true; };
  }
  const PLEIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
  function passe(THREE, fragment, uniforms) { const m = new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: fragment, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); return { s, m, c: new THREE.Camera(), fin() { q.geometry.dispose(); m.dispose(); } }; }
  const planche = (THREE, t, mip) => new THREE.WebGLRenderTarget(t, t, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mip ? THREE.LinearFilter : THREE.NearestFilter, generateMipmaps: !!mip, anisotropy: mip ? 4 : 1 });

  /* étape par étape (générateur) : une page garde la main entre deux photos. cuire() fait tout d'un coup, cuireDoucement() rend une promesse. */
  function* prises(o) {
    const THREE = o.THREE, R = o.renderer, V = o.vue, G = o.objet || V.groupe, n = o.vues || 8, T = o.tuile || 128, F = o.finesse || 4, S = T * F, sol = o.sol != null ? o.sol : G.position.y - (V && V.plante && V.plante.fiche.epiphyte ? 1e3 : 0);
    const parent = G.parent, studio = new THREE.Scene(), U = { uKwCam: { value: new THREE.Matrix4() }, uKwSol: { value: sol }, uKwPasse: { value: 0 }, uKwC: { value: new THREE.Vector4() }, uKwD: { value: new THREE.Vector3() } };
    /* taille de l'objet : mesurée sur la plante calculée, ou sur la boîte de l'objet */
    const e = o.etendue || (V ? etendue(V) : boite(THREE, G)), C = new THREE.Vector3(e.c[0], e.c[1], e.c[2]), ray = e.r; U.uKwC.value.set(C.x, C.y, C.z, ray);
    const etat = { rt: R.getRenderTarget(), auto: R.shadowMap.autoUpdate, clair: R.getClearColor(new THREE.Color()), alpha: R.getClearAlpha(), ac: R.autoClear }, brutA = planche(THREE, T * n), brutB = planche(THREE, T * n), vA = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    /* réduit F x F points en un : la part couverte devient l'opacité, les bords ne prennent pas la couleur du vide */
    const red = passe(THREE, `uniform sampler2D t; uniform int uF; uniform float uP; uniform ivec2 uO; void main() { ivec2 b = ( ivec2( gl_FragCoord.xy ) - uO ) * uF; vec4 s = vec4( 0. ); float n = 0.; for ( int j = 0; j < uF; j ++ ) for ( int i = 0; i < uF; i ++ ) { vec4 c = texelFetch( t, b + ivec2( i, j ), 0 ); float k = c.a > .01 ? 1. : 0.; s += ( uP < .5 ? vec4( c.rgb * c.rgb, 1. ) : c ) * k; n += k; } float q = float( uF * uF ); if ( n < .5 ) gl_FragColor = vec4( 0. ); else gl_FragColor = uP < .5 ? vec4( sqrt( s.rgb / n ), n / q ) : s / n; }`, { t: { value: vA.texture }, uF: { value: F }, uP: { value: 0 }, uO: { value: new THREE.Vector2() } });
    const cam = new THREE.OrthographicCamera(-ray, ray, ray, -ray, ray * 8.5, ray * 11.5), mats = new Set(); G.traverse(m => { if (m.isMesh && m.visible !== false) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => mats.add(x)); });
    const caches = []; G.traverse(m => { if (m.isMesh && m.name === 'gouttes' && m.visible) { m.visible = false; caches.push(m); } }); let couvert = 0;
    const debut = () => { studio.add(G); R.shadowMap.autoUpdate = false; R.autoClear = false; R.setClearColor(0x000000, 0); }, fin = () => { if (parent) parent.add(G); else studio.remove(G); R.setRenderTarget(etat.rt); R.shadowMap.autoUpdate = etat.auto; R.autoClear = etat.ac; R.setClearColor(etat.clair, etat.alpha); };
    const rendre = [...mats].map(m => preparer(m, U));
    try {
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        debut(); try {
          const d = vueDe(i, j, n), b = repereVue(d); cam.position.set(C.x + d[0] * ray * 10, C.y + d[1] * ray * 10, C.z + d[2] * ray * 10); cam.matrixAutoUpdate = false; cam.matrix.set(b.r[0], b.u[0], d[0], cam.position.x, b.r[1], b.u[1], d[1], cam.position.y, b.r[2], b.u[2], d[2], cam.position.z, 0, 0, 0, 1); cam.matrixWorldNeedsUpdate = true; cam.updateMatrixWorld(true); U.uKwCam.value.copy(cam.matrixWorld); U.uKwD.value.fromArray(d);
          for (let p = 0; p < 2; p++) { U.uKwPasse.value = p; for (const m of mats) m.uniformsNeedUpdate = true; R.setRenderTarget(vA); R.clear(true, true, false); R.render(studio, cam); const B = p ? brutB : brutA; B.viewport.set(i * T, j * T, T, T); B.scissor.set(i * T, j * T, T, T); B.scissorTest = true; red.m.uniforms.uP.value = p; red.m.uniforms.uO.value.set(i * T, j * T); R.setRenderTarget(B); R.render(red.s, red.c); }
        } finally { fin(); }
        yield (j * n + i + 1) / (n * n);
      }
    } finally { rendre.forEach(f => f()); caches.forEach(m => { m.visible = true; }); red.fin(); vA.dispose(); }
    const c = finir(THREE, R, brutA.texture, brutB.texture, { n, T }); brutA.dispose(); brutB.dispose(); couvert = 0;
    return Object.assign(c, { vues: n, tuile: T, rayon: ray, centre: [C.x - G.position.x, C.y - G.position.y, C.z - G.position.z], demi: e.demi, id: V && V.plante ? V.plante.fiche.id : o.id || 'objet', jour: V && V.plante ? V.plante.jour : null });
  }
  /* la couleur déborde autour du feuillage, sans quoi les réductions prendraient du noir ; puis les tailles réduites */
  function finir(THREE, R, tA, tB, q) {
    const N = q.n * q.T, rt = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; const dil = passe(THREE, `uniform sampler2D t; uniform sampler2D c; uniform int uT; uniform float uA; void main() { ivec2 p = ivec2( gl_FragCoord.xy ), a = ( p / uT ) * uT, z = a + uT - 1; vec4 v = texelFetch( t, p, 0 ); if ( v.a > 0. ) { gl_FragColor = v; return; } vec4 s = vec4( 0. ); float n = 0.; for ( int j = -1; j < 2; j ++ ) for ( int i = -1; i < 2; i ++ ) { vec4 w = texelFetch( t, clamp( p + ivec2( i, j ), a, z ), 0 ); if ( w.a > 0. ) { s += w; n += 1.; } } gl_FragColor = n > 0. ? vec4( s.rgb / n, uA > .5 ? s.a / n : .004 ) : vec4( 0. ); }`, { t: { value: null }, c: { value: null }, uT: { value: q.T }, uA: { value: 0 } });
    const fini = passe(THREE, 'uniform sampler2D t; uniform float uA; void main() { vec4 v = texelFetch( t, ivec2( gl_FragCoord.xy ), 0 ); if ( uA < .5 ) gl_FragColor = vec4( v.rgb, v.a < .006 ? 0. : v.a ); else gl_FragColor = v.a > 0. ? v : vec4( .5, .5, .5, 1. ); }', { t: { value: null }, uA: { value: 0 } });
    const sortie = [tA, tB].map((src, k) => { let a = planche(THREE, N), b = planche(THREE, N), s = src; for (let i = 0; i < 12; i++) { dil.m.uniforms.t.value = s; dil.m.uniforms.uA.value = k; R.setRenderTarget(a); R.render(dil.s, dil.c); s = a.texture; const x = a; a = b; b = x; } const f = planche(THREE, N, true); fini.m.uniforms.t.value = s; fini.m.uniforms.uA.value = k; R.setRenderTarget(f); R.render(fini.s, fini.c); a.dispose(); b.dispose(); return f; });
    dil.fin(); fini.fin(); R.setRenderTarget(rt); R.autoClear = ac; const [A, B] = sortie;
    return { A, B, liberer() { A.dispose(); B.dispose(); }, distance(pixels, fov) { return distanceDe(this.rayon, this.tuile, pixels, fov); }, octets: N * N * 4 * 2 * 4 / 3 };
  }
  function boite(THREE, G) { const b = new THREE.Box3().setFromObject(G), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), x = Math.max(s.x, s.z) / 2; return { c: [c.x, c.y, c.z], demi: [x * 1.02, s.y / 2 * 1.02], r: Math.hypot(x, s.y / 2) * 1.02 }; }
  /* l'étendue vraie de la plante : bois et bouts de feuilles au-dessus du sol */
  function etendue(V) {
    const O = V.groupe.position, L = []; for (const w of V.feuilles()) { if (w.sol) continue; const u = w.u; if (!u || u.X == null) continue; const x = u.X + u.DX * u.L * w.t, y = u.Y + u.DY * u.L * w.t, z = u.Z + u.DZ * u.L * w.t, r = w.long != null ? w.long : (V.longueur ? V.longueur(w) : .2); L.push([x, y, z, r]); }
    for (const u of V.plante.U) if (u.X != null && u.Y + u.DY * u.L > 0) L.push([u.X + u.DX * u.L, u.Y + u.DY * u.L, u.Z + u.DZ * u.L, .03]); if (!L.length) L.push([0, .5, 0, .5]);
    let haut = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of L) { haut = Math.max(haut, p[1] + p[3]); x0 = Math.min(x0, p[0] - p[3]); x1 = Math.max(x1, p[0] + p[3]); z0 = Math.min(z0, p[2] - p[3]); z1 = Math.max(z1, p[2] + p[3]); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; let ra = .05; for (const p of L) ra = Math.max(ra, Math.hypot(p[0] - cx, p[2] - cz) + p[3]); const h = haut / 2; let r = Math.hypot(h, .1); for (const p of L) r = Math.max(r, Math.hypot(p[0] - cx, p[1] - h, p[2] - cz) + p[3]); return { c: [cx + O.x, h + O.y, cz + O.z], demi: [ra, h], r: r * 1.01 }; }
  /* pose la plante pour la photo : finesse choisie comme si l'œil était à dix rayons, sans feuille tombée */
  function poser(o) { const V = o.vue, T = o.tuile || 128, S = T * (o.finesse || 4), e = etendue(V), px = 5 * S, h = o.pixels || 900, cam = new o.THREE.PerspectiveCamera(2 * Math.atan(h / 2 / px) * 180 / Math.PI, 1, e.r, e.r * 30); cam.position.set(e.c[0] + e.r * 10, e.c[1], e.c[2]); cam.lookAt(e.c[0], e.c[1], e.c[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); V.regler({ budget: o.budget || 160000, macro: null }); V.maj(.001, cam); return e; }
  function tout(g) { let r = g.next(); while (!r.done) r = g.next(); return r.value; }
  function cuire(o) { return tout(prises(o)); }
  function cuireDoucement(o) { return new Promise((ok, non) => { const g = prises(o), pas = () => { try { const t = performance.now(); let r; do { r = g.next(); } while (!r.done && performance.now() - t < (o.tranche || 24)); if (r.done) ok(r.value); else { if (o.avance) o.avance(r.value); (racine.requestAnimationFrame || setTimeout)(pas); } } catch (e) { non(e); } }; pas(); }); }

  /* ------------------------------------------------------------ les arbres au loin */
  const TETE = `uniform vec3 uKwC; uniform vec3 uKwE; uniform vec3 uKwVent; uniform vec3 uKwSoleil; uniform vec2 uKwPres; attribute vec4 iP; attribute vec4 iQ; varying vec3 vKq; varying vec3 vKv; varying vec4 vKt; varying vec3 vKo;
vec3 kwTour( vec3 p, float c, float s ) { return vec3( c * p.x + s * p.z, p.y, c * p.z - s * p.x ); }
void kwPoser( vec3 oeil, bool droite, vec3 axe, out vec3 M, out vec3 D ) { float cs = cos( iQ.x ), sn = sin( iQ.x ); vec3 c = iP.xyz + kwTour( uKwC, cs, sn ) * iP.w; D = droite ? axe : normalize( oeil - c ); vec3 r = normalize( vec3( D.z, 0., - D.x ) + vec3( 1e-5, 0., 0. ) ), u = cross( D, r );
  float hy = abs( u.y ) * uKwE.y + length( u.xz ) * uKwE.x; vec3 q = ( r * position.x * uKwE.x + u * position.y * hy ) * iP.w; float d = distance( oeil, c );
  if ( ! droite && ( d < uKwPres.x || d > uKwPres.y ) ) q = vec3( 0. ), c = vec3( 0., -1e5, 0. );
  M = c + q; vec3 l = kwTour( q, cs, - sn ) / ( iP.w * uKwE.z ), v = droite ? - axe : normalize( M - oeil ); vKq = l; vKv = kwTour( v, cs, - sn ); vKo = kwTour( D, cs, - sn ); vKt = vec4( cs, sn, iQ.y, iP.w );
  float h = max( 0., position.y * .5 + .5 ); M.xz += uKwVent.xy * h * h * iP.w * ( .6 + .4 * sin( uKwVent.z * ( .9 + iQ.z * .3 ) + iP.x * .21 + iP.z * .17 ) ); }`;
  /* lit trois photos, corrigées de la profondeur : l'image glisse comme un vrai volume quand l'œil bouge */
  const LIRE = `uniform sampler2D uKwA; uniform sampler2D uKwB; uniform float uKwN; uniform float uKwT; varying vec3 vKq; varying vec3 vKv; varying vec4 vKt; varying vec3 vKo;
vec3 kwDir( vec2 g ) { vec2 a = g / ( uKwN - 1. ) * 2. - 1.; vec3 d = vec3( ( a.x - a.y ) * .5, 0., ( a.x + a.y ) * .5 ); d.y = max( 0., 1. - abs( d.x ) - abs( d.z ) ); d = normalize( d ); float y = pow( d.y, KWPEN1 ), h = length( d.xz ); return vec3( d.x * sqrt( 1. - y * y ) / max( h, 1e-5 ), y, d.z * sqrt( 1. - y * y ) / max( h, 1e-5 ) ); }
void kwVue( vec2 g, float part, vec2 gx, vec2 gy, inout vec4 A, inout vec4 B, inout vec3 Nn, inout float P, inout float K ) { if ( part < .004 ) return; vec3 d = kwDir( g ), r = length( d.xz ) < 1e-4 ? vec3( 1., 0., 0. ) : normalize( vec3( d.z, 0., - d.x ) ), u = cross( d, r ); float vd = min( dot( vKv, d ), -.15 ), qd = dot( vKq, d ), h = 0.; vec2 c; vec4 b;
  for ( int i = 0; i < KWPAS; i ++ ) { vec3 p = vKq + vKv * ( ( h - qd ) / vd ); c = vec2( dot( p, r ), dot( p, u ) ) * .5 + .5; b = textureGrad( uKwB, ( g + clamp( c, .5 / uKwT, 1. - .5 / uKwT ) ) / uKwN, gx, gy ); h = ( b.z * 2. - 1. ) * .85; }
  if ( c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. ) return; vec4 a = textureGrad( uKwA, ( g + clamp( c, .5 / uKwT, 1. - .5 / uKwT ) ) / uKwN, gx, gy ); a.rgb *= a.rgb; float k = part * a.a; A += vec4( a.rgb * k, k ); vec2 n = b.xy * 2. - 1.; Nn += ( r * n.x + u * n.y + d * sqrt( max( 0., 1. - dot( n, n ) ) ) ) * k; B.zw += vec2( h, b.w ) * k; P += k;
#if KWPAS > 1
  /* un creux du feuillage (plus loin que ce qui l'entoure) reçoit moins de soleil, une feuille en avant en reçoit plus */
  K += ( h - ( textureGrad( uKwB, ( g + clamp( c, .06, .94 ) ) / uKwN, vec2( 7. / uKwT / uKwN, 0. ), vec2( 0., 7. / uKwT / uKwN ) ).z * 2. - 1. ) * .85 ) * k;
#endif
}
vec4 kwLire( out vec3 N, out float prof, out float lum, out float creux ) { vec3 o = normalize( vec3( vKo.x, max( vKo.y, 0. ), vKo.z ) ); { float y = pow( o.y, KWPEN ), h = max( length( o.xz ), 1e-5 ); o = vec3( o.x * sqrt( 1. - y * y ) / h, y, o.z * sqrt( 1. - y * y ) / h ); } float s = abs( o.x ) + abs( o.y ) + abs( o.z ); vec2 e = o.xz / s, g = vec2( ( e.x + e.y ) * .5 + .5, ( e.y - e.x ) * .5 + .5 ) * ( uKwN - 1. ), i = min( floor( g ), vec2( uKwN - 2. ) ), f = g - i; float cote = step( f.y, f.x ); vec3 w = vec3( 1. - max( f.x, f.y ), abs( f.x - f.y ), min( f.x, f.y ) ); w = pow( w, vec3( 7. ) ); w /= w.x + w.y + w.z; vec4 A = vec4( 0. ), B = vec4( 0. ); vec3 Nn = vec3( 0. ); float P = 0., K = 0.;
  vec2 gx = vec2( length( dFdx( vKq ) ), 0. ) * .36 / uKwN, gy = vec2( 0., length( dFdy( vKq ) ) ) * .36 / uKwN; float mx = 8. / uKwT / uKwN; gx = min( gx, vec2( mx ) ); gy = min( gy, vec2( mx ) );
  kwVue( i, w.x, gx, gy, A, B, Nn, P, K ); kwVue( i + vec2( cote, 1. - cote ), w.y, gx, gy, A, B, Nn, P, K ); kwVue( i + 1., w.z, gx, gy, A, B, Nn, P, K );
  if ( P < .02 ) discard; N = normalize( Nn / P + 1e-5 ); prof = B.z / P; lum = B.w / P; creux = K / P; return vec4( A.rgb / P, P ); }`;
  const PEN = '#define KWPEN ' + PENCHE.toFixed(4) + '\n#define KWPEN1 ' + (1 / PENCHE).toFixed(6) + '\n';
  function matiere(THREE, C, o, U) {
    const m = new THREE.MeshStandardMaterial({ roughness: .55, metalness: 0, side: THREE.DoubleSide }); m.alphaToCoverage = true; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendEquationAlpha = THREE.MaxEquation; m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor;   /* la toile reste opaque sous les bords des feuilles */
    const pas = o.pas || 3;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TETE).replace('#include <beginnormal_vertex>', 'vec3 kwM, kwD; kwPoser( cameraPosition, isOrthographic, vec3( viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2] ), kwM, kwD ); vec3 objectNormal = kwD;').replace('#include <begin_vertex>', 'vec3 transformed = kwM;')
        .replace('#include <shadowmap_vertex>', '#if defined( USE_SHADOWMAP )\nworldPosition.xyz += uKwSoleil * uKwE.z * iP.w * 1.05;\n#endif\n#include <shadowmap_vertex>');
      s.fragmentShader = PEN + '#define KWPAS ' + pas + '\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIRE + '\nuniform vec3 uKwSoleil; uniform vec3 uKwE; uniform vec4 uKwR; uniform vec3 uKwF; uniform vec3 uKwTon; uniform vec3 uKwTr; uniform float uMsaa; vec3 kwN; float kwProf, kwLum, kwSoi, kwCreux; vec3 kwP;')
        .replace('#include <map_fragment>', 'vec4 kwA = kwLire( kwN, kwProf, kwLum, kwCreux ); diffuseColor.rgb = kwA.rgb * vKt.z * uKwTon; diffuseColor.a = clamp( ( kwA.a - uKwF.y ) * uKwF.z + .5, 0., 1. ); if ( uMsaa < .5 ) { if ( diffuseColor.a < .5 ) discard; diffuseColor.a = 1.; }')
        /* ombre propre : le chemin du soleil dans la couronne, prise pour un ovale de la taille de l'arbre */
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 S = vec3( vKt.x * uKwSoleil.x - vKt.y * uKwSoleil.z, uKwSoleil.y, vKt.x * uKwSoleil.z + vKt.y * uKwSoleil.x ); vec3 e = vec3( uKwE.x, uKwE.y, uKwE.x ) / uKwE.z; kwP = vKq + vKv * ( ( kwProf - dot( vKq, vKo ) ) / min( dot( vKv, vKo ), -.15 ) ); vec3 p = kwP / e, d = S / e; float a = dot( d, d ), b = dot( p, d ), c = dot( p, p ) - 1., q = b * b - a * c; float t = q > 0. ? max( 0., ( - b + sqrt( q ) ) / a ) : 0.; kwSoi = exp( - uKwR.x * t + clamp( kwCreux * uKwF.x, -1.4, .7 ) ); }
normal = normalize( ( viewMatrix * vec4( vKt.x * kwN.x + vKt.y * kwN.z, kwN.y, vKt.x * kwN.z - vKt.y * kwN.x, 0. ) ).xyz );`)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Direct_Loin( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  /* une photo réunit des centaines de feuilles de tous sens : une part suit le relief, l'autre est la moyenne de feuilles tournées au hasard */
  float nl = dot( geometryNormal, directLight.direction ), vl = dot( geometryViewDir, directLight.direction ); float face = mix( ( 1. + vl ) * .25, max( 0., nl ), uKwR.y ), dos = mix( ( 1. - vl ) * .25, max( 0., - nl ), uKwR.y );
  reflectedLight.directDiffuse += directLight.color * kwSoi * material.diffuseColor * RECIPROCAL_PI * ( face + dos * uKwTr ); }
#undef RE_Direct
#define RE_Direct RE_Direct_Loin`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nfloat kwO = mix( .30, 1., kwLum ); reflectedLight.indirectDiffuse *= kwO * mix( vec3( .82, 1.22, .62 ), vec3( 1. ), kwLum ) * uKwR.z; reflectedLight.indirectSpecular *= kwO * kwO * uKwR.w;'); };
    m.customProgramCacheKey = () => 'kwloin' + pas; return m;
  }
  function ombre(THREE, C, U) {
    const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TETE).replace('#include <begin_vertex>', 'vec3 kwM, kwD; kwPoser( ( inverse( viewMatrix ) * vec4( 0., 0., 0., 1. ) ).xyz, true, vec3( viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2] ), kwM, kwD ); vec3 transformed = kwM;');
      s.fragmentShader = PEN + '#define KWPAS 1\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIRE).replace('#include <map_fragment>', 'vec3 kwN; float kwPr, kwLu, kwCr; if ( kwLire( kwN, kwPr, kwLu, kwCr ).a < .45 ) discard;'); };
    m.customProgramCacheKey = () => 'kwloinO'; return m;
  }
  /* l'ombre au sol, sur terrain plat : la photo prise du côté du soleil, couchée par terre. Pour les arbres hors de portée de la carte d'ombres. */
  function ombreSol(THREE, C, U, o) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.couleur || 0x0b1c1a), transparent: true, opacity: o.force || .62, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TETE).replace('#include <begin_vertex>', `vec3 kwS = normalize( vec3( uKwSoleil.x, max( uKwSoleil.y, .12 ), uKwSoleil.z ) ), kwM, kwD; kwPoser( cameraPosition, true, kwS, kwM, kwD ); kwM -= kwS * ( kwM.y - iP.y ) / kwS.y; float kwDi = distance( cameraPosition, iP.xyz ); kwM.y = iP.y + .015 + kwDi * .0006; if ( kwDi < uKwPres.x || kwDi > uKwPres.y ) kwM = vec3( 0., -1e5, 0. ); vec3 transformed = kwM;`);
      s.fragmentShader = PEN + '#define KWPAS 1\n' + s.fragmentShader.replace('#include <common>', '#include <common>\n' + LIRE).replace('#include <map_fragment>', 'vec3 kwN; float kwPr, kwLu, kwCr; diffuseColor.a *= kwLire( kwN, kwPr, kwLu, kwCr ).a; if ( diffuseColor.a < .02 ) discard;'); };
    m.customProgramCacheKey = () => 'kwloinS'; return m;
  }
  function voulu() { try { return !/[?&]loin=0/.test(racine.location ? racine.location.search : ''); } catch (e) { return true; } }
  function foret(o) {
    const THREE = o.THREE, C = o.cliche, L = o.places || [], n = Math.max(1, o.max || L.length), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(12).fill(0).map((x, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const iP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iQ = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('iP', iP); g.setAttribute('iQ', iQ);
    const f = Object.assign({}, REGLAGES[C.id], C.reglage, o.reglage), U = { uKwA: { value: C.A.texture || C.A }, uKwB: { value: C.B.texture || C.B }, uKwN: { value: C.vues }, uKwT: { value: C.tuile }, uKwC: { value: new THREE.Vector3().fromArray(C.centre) }, uKwE: { value: new THREE.Vector3(C.demi[0], C.demi[1], C.rayon) }, uKwVent: { value: new THREE.Vector3() }, uKwSoleil: { value: new THREE.Vector3(.4, .8, .3).normalize() }, uKwPres: { value: new THREE.Vector2(o.pres || 0, o.loin || 1e9) }, uKwR: { value: new THREE.Vector4(f.ombre != null ? f.ombre : .8, f.relief != null ? f.relief : .7, f.ciel != null ? f.ciel : 1, f.reflet != null ? f.reflet : 1) }, uKwF: { value: new THREE.Vector3(f.creux != null ? f.creux : 13, f.seuil != null ? f.seuil : .5, 1.5) }, uKwTr: { value: new THREE.Vector3().fromArray(f.travers || [.75, .95, .30]) }, uKwTon: { value: new THREE.Vector3().fromArray(f.ton || [1, 1, 1]) }, uMsaa: { value: 1 } };
    const m = new THREE.Mesh(g, matiere(THREE, C, o, U)); m.customDepthMaterial = ombre(THREE, C, U); m.castShadow = o.ombres !== false; m.receiveShadow = true; m.frustumCulled = false; m.name = 'arbres-au-loin'; m.onBeforeRender = r => { const c = r.getRenderTarget(); U.uMsaa.value = (c ? c.samples : r.getContextAttributes().antialias ? 4 : 0) ? 1 : 0; };
    let so = null; if (o.ombreSol) { so = new THREE.Mesh(g, ombreSol(THREE, C, U, o.ombreSol === true ? {} : o.ombreSol)); so.frustumCulled = false; so.name = 'ombres-au-loin'; so.renderOrder = 1; m.add(so); m.castShadow = false; }
    let t = 0; const F = { objet: m, cliche: C, uniformes: U, places: [] };
    F.placer = P => { F.places = P.slice(0, n); F.places.forEach((p, i) => { const h = Math.sin(i * 91.17 + p[0]) * 43758.5453, w = h - Math.floor(h); iP.setXYZW(i, p[0], p[1], p[2], p[3] || 1); iQ.setXYZW(i, p[4] || 0, o.teinte === false ? 1 : .88 + .24 * w, w, 0); }); iP.needsUpdate = iQ.needsUpdate = true; g.instanceCount = F.places.length; return F; };
    F.regler = r => { if (r.soleil) U.uKwSoleil.value.fromArray(r.soleil).normalize(); if (r.pres != null) U.uKwPres.value.x = r.pres; if (r.loin != null) U.uKwPres.value.y = r.loin; if (r.vent != null) F.vent = r.vent; return F; };
    /* les places trop proches pour une photo : là, le jeu montre la vraie plante */
    F.proches = (oeil, max) => F.places.map((p, i) => ({ i, p, d: Math.hypot(p[0] - oeil.x, p[1] + C.centre[1] * p[3] - oeil.y, p[2] - oeil.z) })).filter(q => q.d < U.uKwPres.value.x).sort((a, b) => a.d - b.d).slice(0, max || 1e9);
    F.maj = (dt, cam, r) => { t += Math.min(.1, dt || 0); if (r) F.regler(r); const v = F.vent != null ? F.vent : 3, a = C.demi[1] * .0011 * Math.min(v, 25) ** 1.35; U.uKwVent.value.set(Math.cos(1.1) * a, Math.sin(1.1) * a, t * (1.1 + v * .05)); };
    F.stats = () => ({ arbres: F.places.length, triangles: F.places.length * (so ? 4 : 2), appels: so ? 2 : 1, octets: Math.round(C.octets) }); F.liberer = () => { if (m.parent) m.parent.remove(m); g.dispose(); m.material.dispose(); if (so) so.material.dispose(); m.customDepthMaterial.dispose(); };
    F.placer(L); if (o.scene) o.scene.add(m); return F;
  }

  /* ------------------------------------------------------------ ranger les photos dans un fichier, les relire */
  /* une seule image opaque en quatre cases : couleur | part couverte ; relief et profondeur | lumière reçue */
  function ranger(o) { const { THREE, renderer: R, cliche: C } = o, N = C.vues * C.tuile, rt = new THREE.WebGLRenderTarget(N * 2, N * 2, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), p = passe(THREE, 'uniform sampler2D a; uniform sampler2D b; uniform int n; void main() { ivec2 q = ivec2( gl_FragCoord.xy ), c = q / n, k = q - c * n; vec4 A = texelFetch( a, k, 0 ), B = texelFetch( b, k, 0 ); gl_FragColor = vec4( c.y == 0 ? ( c.x == 0 ? A.rgb : A.aaa ) : ( c.x == 0 ? B.rgb : B.aaa ), 1. ); }', { a: { value: C.A.texture }, b: { value: C.B.texture }, n: { value: N } }), av = R.getRenderTarget(); R.setRenderTarget(rt); R.render(p.s, p.c); const px = new Uint8Array(N * N * 16); R.readRenderTargetPixels(rt, 0, 0, N * 2, N * 2, px); R.setRenderTarget(av); rt.dispose(); p.fin(); return { largeur: N * 2, points: px, fiche: { id: C.id, jour: C.jour, vues: C.vues, tuile: C.tuile, rayon: +C.rayon.toFixed(4), centre: C.centre.map(x => +x.toFixed(4)), demi: C.demi.map(x => +x.toFixed(4)), reglage: C.reglage || null, version: VERSION } }; }
  async function charger(o) {
    const THREE = o.THREE, R = o.renderer, f = o.fiche || await fetch(o.url + '.json').then(r => { if (!r.ok) throw new Error('photos introuvables : ' + o.url); return r.json(); }), b = await fetch(o.url + '.webp').then(r => { if (!r.ok) throw new Error('photos introuvables : ' + o.url); return r.blob(); }), im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'none' });
    const N = f.vues * f.tuile, t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; const p = passe(THREE, 'uniform sampler2D t; uniform int n; uniform int k; void main() { ivec2 q = ivec2( gl_FragCoord.xy ); int y = k * n; gl_FragColor = vec4( texelFetch( t, q + ivec2( 0, y ), 0 ).rgb, texelFetch( t, q + ivec2( n, y ), 0 ).g ); }', { t: { value: t }, n: { value: N }, k: { value: 0 } }), av = R.getRenderTarget(), S = [0, 1].map(k => { const r = planche(THREE, N, true); p.m.uniforms.k.value = k; R.setRenderTarget(r); R.render(p.s, p.c); return r; }); R.setRenderTarget(av); p.fin(); t.dispose(); if (im.close) im.close();
    return Object.assign({ A: S[0], B: S[1], octets: N * N * 8 * 4 / 3, liberer() { S.forEach(x => x.dispose()); }, distance(pixels, fov) { return distanceDe(f.rayon, f.tuile, pixels, fov); } }, f);
  }

  const API = racine.KwFX_PLANTES_LOIN = { version: VERSION, versCarre, versDirection, vueDe, voisines, repereVue, distanceDe, semer, REGLAGES, etendue, poser, prises, cuire, cuireDoucement, foret, ranger, charger, voulu };
  API.SAVOIR = { id: 'plantes-loin', sujet: 'KwFX Plantes, au loin : un arbre en deux triangles', version: VERSION, date: '2026-12-23', moduleNom: 'KwFX_PLANTES_LOIN',
    resume: 'Photographie une plante sous 64 angles (couleur, relief, profondeur, lumière reçue) et la montre au loin sur deux triangles, éclairée par le vrai soleil, avec son ombre et le vent. Sert aux forêts, vergers et paysages des jeux three.js.',
    regles: ['Une photo ne sert que là où elle a au moins autant de points que l\'écran : cliche.distance(pixels, fov).', 'Ne jamais cuire la lumière dans la photo : seulement la couleur, le relief, la profondeur et la part de ciel.', 'Au bord d\'une photo, faire déborder la couleur avant de réduire, sinon un liseré noir se voit.', 'Comparer la photo à la vraie plante, même œil et même soleil, avant de s\'en servir.', 'Près de l\'œil, montrer la vraie plante (F.proches).', 'Une toile de three.js garde une transparence même avec alpha: false : la couverture MSAA d\'un feuillage ne doit pas y écrire (mélange Max sur l\'alpha), sinon un liseré blanc l\'entoure.'],
    sources: ['three.js r187', 'Repliement octaédrique : Cigolle et al. 2014, JCGT 3(2)'], limites: ['WebGLRenderer seulement.', 'Vue par-dessous ramenée à l\'horizon.', 'Coût non mesuré sur iPhone et iPad.'] };
  if (racine.KwFX_SAVOIRS && racine.KwFX_SAVOIRS.ajouter) try { racine.KwFX_SAVOIRS.ajouter(API.SAVOIR, API); } catch (e) { /* facultatif */ }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
