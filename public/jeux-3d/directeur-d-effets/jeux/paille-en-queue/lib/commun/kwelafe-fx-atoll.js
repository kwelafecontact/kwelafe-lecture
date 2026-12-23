/* KwFX Atoll 1.0 (KwFX_ATOLL) : une île basse, son récif et son lagon, d'après un vrai relevé terre et mer.
 * 1. Calcul pur, testé sous Node : marée, surface hors de l'eau, soleil, couleur d'une eau peu profonde, lecture des cartes de hauteur, semis des plantes.
 * 2. Rendu three.js (WebGLRenderer) : KwFX_ATOLL.creer({ THREE, renderer, scene, camera, ... }). Une seule peau pour la terre et l'eau : le maillage monte au niveau de la mer,
 *    et la couleur du fond est vue à travers l'eau, à la bonne profondeur. Quand la marée change, le lagon change de couleur et le platier se découvre.
 * Né du labo jeux/iles-eparses (Europa, Juan de Nova, Glorieuses, Tromelin). Aucun moteur modifié. ?atoll=0 coupe le rendu. */
(function (racine, fabrique) { const M = fabrique(); if (racine.KwFX_SAVOIRS) { try { racine.KwFX_SAVOIRS.ajouter(M.savoir, M); } catch (e) { /* iakwfx absent */ } } if (typeof module === 'object' && module.exports) module.exports = M; racine.KwFX_ATOLL = M; })(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const PHI = (1 + Math.sqrt(5)) / 2, OR = Math.PI * (3 - Math.sqrt(5)), RAD = Math.PI / 180, borne = (x, a, b) => x < a ? a : x > b ? b : x, doux = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /* atténuation d'une eau très claire, par mètre : rouge, vert, bleu (repère, la même que dans outils/iles-eparses/cartes.py) */
  const K = [0.35, 0.075, 0.045], PIED = -100, PAS = 0.002, MAXR = 0.8;
  const hauteur16 = (r, v) => (r * 256 + v) * PAS + PIED;
  function lireHauteurs(px, n) { const H = new Float32Array(n); for (let i = 0; i < n; i++) H[i] = hauteur16(px[i * 4], px[i * 4 + 1]); return H; }
  /* marée semi-diurne : lune (12,42 h) et soleil (12 h) ; vive : 0 = morte-eau, 1 = vive-eau ; h en heures ; N = { bas, moyen, haut } au-dessus du zéro des cartes */
  function maree(h, N, vive) { const v = vive == null ? 1 : vive, a = Math.min(N.haut - N.moyen, N.moyen - N.bas); return borne(N.moyen + a * (0.72 * Math.cos(2 * Math.PI * h / 12.42) + 0.28 * (2 * v - 1) * Math.cos(2 * Math.PI * h / 12)), N.bas, N.haut); }
  /* km² au-dessus d'un niveau, d'après la courbe { '0.0': km2, '0.25': km2, ... } mesurée sur le relevé */
  function surface(courbe, z) { const k = Object.keys(courbe).map(Number).sort((a, b) => a - b), v = x => courbe[Object.keys(courbe).find(c => +c === x)]; if (z <= k[0]) return v(k[0]); for (let i = 1; i < k.length; i++) if (z <= k[i]) { const t = (z - k[i - 1]) / (k[i] - k[i - 1]); return v(k[i - 1]) * (1 - t) + v(k[i]) * t; } return v(k[k.length - 1]); }
  /* le soleil : lat en degrés, jour de l'année, heure solaire ; vecteur (est, haut, sud), est = +x, sud = +z */
  function soleil(lat, jour, heure) { const d = 23.44 * RAD * Math.sin(2 * Math.PI * (jour - 81) / 365.25), H = (heure - 12) * 15 * RAD, l = lat * RAD, haut = Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(H), est = -Math.cos(d) * Math.sin(H), nord = Math.cos(l) * Math.sin(d) - Math.sin(l) * Math.cos(d) * Math.cos(H); return { x: est, y: haut, z: -nord, el: Math.asin(borne(haut, -1, 1)) / RAD }; }
  /* réflectance vue d'en haut : fond A sous p mètres d'eau, eau sans fond W */
  function couleurEau(A, W, p) { return A.map((a, i) => { const e = Math.exp(-2 * K[i] * Math.max(0, p)); return W[i] * (1 - e) + a * e; }); }
  function retirerEau(R, W, p) { return R.map((r, i) => W[i] + (r - W[i]) * Math.exp(2 * K[i] * Math.max(0, p))); }
  const distance = (a, b) => { const p = (b[0] - a[0]) * RAD, q = (b[1] - a[1]) * RAD, s = Math.sin(p / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(q / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); };
  const hasard = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /* le semis : une plante au plus par case de 'maille' mètres, toujours la même à la même place ; lire(x, z) → { ndvi, man, h } ; espece(info, tirage) → [nom, taille] ou null */
  function semis(o) { const L = [], m = o.maille, i0 = Math.floor((o.x - o.r) / m), i1 = Math.floor((o.x + o.r) / m), j0 = Math.floor((o.z - o.r) / m), j1 = Math.floor((o.z + o.r) / m); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.12 + 0.76 * hasard(i, j, 1)) * m, z = (j + 0.12 + 0.76 * hasard(i, j, 2)) * m, d = Math.hypot(x - o.x, z - o.z); if (d > o.r) continue; const I = o.lire(x, z); if (!I) continue; const e = o.espece(I, hasard(i, j, 3), hasard(i, j, 4), hasard(i, j, 6)); if (e) L.push({ x, z, y: I.h, n: e[0], t: e[1], a: hasard(i, j, 5) * 6.2832, d }); } return L; }

  /* ------------------------------------------------------------ GLSL commun : lumière, ciel, brume */
  const COMMUN = `
  uniform vec3 uSol, uSolC, uCielC, uHor, uZen; uniform float uT, uNuit, uBrume; uniform vec3 uOeil;
  float h21(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a * bruit(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
  vec3 ciel(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(uHor, uZen, 1. - exp(-h * 4.2)); float s = max(dot(d, uSol), 0.); c += uSolC * (.045 * pow(s, 8.) + .10 * pow(s, 90.)); return c; }
  vec3 brume(vec3 c, vec3 p){ vec3 v = p - uOeil; float l = length(v), f = 1. - exp(-l * uBrume * (v.y > 0. ? 1. : min(1., 1200. / (uOeil.y + 200.)) + .10)); vec3 d = normalize(vec3(v.x, 0., v.z) + 1e-5); return mix(c, ciel(vec3(d.x, .015, d.z)), f); }
  `;
  const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const TERRE_V = `
  uniform sampler2D uH; uniform vec4 uCadre, uBloc; uniform float uMer, uLarge; varying vec3 vP; varying vec2 vU;
  void main(){ vec2 p = uBloc.xy + (position.xz) * uBloc.zw; vU = (p - uCadre.xy) / uCadre.zw + .5; float h = uLarge > 1.5 ? -90. : texture2D(uH, vU).r; vP = vec3(p.x, max(h, uMer) - (uLarge > 1.5 ? .6 : 0.), p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
  const TERRE_F = COMMUN + `
  uniform sampler2D uH, uC, uV; uniform vec4 uCadre, uTrou0, uTrou1, uTrou2; uniform float uMer, uLarge, uPx, uDetail, uHoule; uniform vec3 uEau; varying vec3 vP; varying vec2 vU;
  bool dans(vec2 p, vec4 t){ return t.z > 0. && all(lessThan(abs(p - t.xy), t.zw)); }
  float H(vec2 u){ return texture2D(uH, u).r; }
  vec3 sol(vec2 u){ return pow(texture2D(uC, u).rgb, vec3(2.2)) * .8; }
  /* pentes de l'eau : quatre trains de rides bruitées ; ce qui est plus petit que le pixel devient de la rugosité */
  vec2 rides(vec2 p, float px, out float flou){ vec2 g = vec2(0.); flou = 0.; float l = 46.; vec2 dir = normalize(vec2(-.86, -.5)); for(int i = 0; i < 6; i++){ float a = float(i) * 2.39996, k = 6.2832 / l; vec2 d = normalize(dir + .85 * vec2(cos(a), sin(a))); float v = 1. - smoothstep(.18, .55, px / l), am = (.020 + .030 / (1. + l * .12)) * uHoule; float ph = dot(p, d) * k - uT * sqrt(9.81 * k) + 4.5 * bruit(p / l * .7 + float(i) * 9.1); g += d * cos(ph) * am * v; flou += am * am * (1. - v) * .5; l *= .43; } return g; }
  float caust(vec2 p){ float s = 0.; vec2 q = p; for(int i = 0; i < 3; i++){ q += vec2(sin(q.y * 1.7 + uT * .9 + float(i)), cos(q.x * 1.6 - uT * .8 + float(i) * 2.)) * .55; s += pow(1. - abs(sin(q.x + q.y * .6 + uT * .3)) , 5.) + pow(1. - abs(sin(q.y - q.x * .55 - uT * .25)), 5.); q = mat2(.8, .6, -.6, .8) * q * 1.35; } return s / 6.; }
  void main(){
    vec2 p = vP.xz; if(dans(p, uTrou0) || dans(p, uTrou1) || dans(p, uTrou2)) discard;
    vec3 w = uOeil - vP; float L = length(w); w /= L; float px = L * uPx / max(w.y, .06);
    bool ouvert = uLarge > 1.5; float h = ouvert ? -350. : H(vU), d = uMer - h; vec3 c;
    vec4 v = ouvert ? vec4(0.) : texture2D(uV, vU); float jour = max(uSol.y, 0.);
    if(d <= 0.){                                                       /* la terre */
      vec2 e = vec2(1. / float(textureSize(uH, 0).x)); float m = uCadre.z * e.x; vec3 n = normalize(vec3(H(vU - vec2(e.x, 0.)) - H(vU + vec2(e.x, 0.)), 2. * m, H(vU - vec2(0., e.y)) - H(vU + vec2(0., e.y))));
      vec3 a = sol(vU); float verdure = smoothstep(.14, .5, v.r), pres = uDetail * (1. - smoothstep(.6, 3.2, px)), tpres = uDetail * (1. - smoothstep(.03, .22, px));
      float g1 = fbm(p * .16), g2 = fbm(p * .9 + 3.1); a *= 1. + pres * (.55 * (g1 - .47) + .55 * (g2 - .47)) * (.45 + verdure);
      vec3 herbe = mix(vec3(.10, .105, .042), vec3(.23, .20, .105), g2), sable = vec3(.60, .55, .45); float touffe = smoothstep(.50, .64, fbm(p * 1.7) + .30 * (verdure - .5)); a = mix(a, mix(sable * .74 * (dot(a, vec3(.33)) + .25), herbe * (.65 + .8 * dot(a, vec3(1.)) ), touffe * smoothstep(.05, .35, verdure)), .52 * pres * smoothstep(.05, .3, verdure));
      if(tpres > .01){ float s = bruit(p * 9.) * .5 + bruit(p * 27.) * .5; a *= 1. + tpres * .34 * (s - .5); float r = sin(dot(p, vec2(5.2, 2.1)) + 3. * bruit(p * .8)); n.xz += tpres * (1. - verdure) * .10 * r * vec2(.93, .37); n = normalize(n); }
      float mouille = 1. - smoothstep(.0, .55, -d - .25 * bruit(p * .4 + uT * .04)); a *= mix(vec3(1.), vec3(.55, .57, .60), mouille * .85);
      float ndl = max(dot(n, uSol), 0.); c = a * (uSolC * ndl + uCielC * (.55 + .45 * n.y)); vec3 r = reflect(-w, n); c += mouille * ciel(r) * .18 * pow(1. - max(dot(n, w), 0.), 4.);
    } else {                                                           /* l'eau, et le fond vu à travers */
      float flou; vec2 g = rides(p, px, flou); vec3 n = normalize(vec3(-g.x, 1., -g.y)); float cv = max(dot(n, w), .02), nu = 1. / 1.34;
      vec3 t = refract(-w, n, nu); float ch = min(d, 9.) * (1. - smoothstep(1500., 6000., L)); vec2 pf = p + t.xz / max(-t.y, .35) * ch, uf = (pf - uCadre.xy) / uCadre.zw + .5; vec3 a = uEau; float df = d;
      if(!ouvert){ float hf = H(uf); if(uMer - hf < .02) uf = vU; else df = uMer - hf; a = sol(uf); }
      float pres = uDetail * (1. - smoothstep(.4, 2.6, px)); if(pres > .01 && df < 14.){ float s = fbm(pf * .42), s2 = fbm(pf * 1.9 + 5.); float patate = smoothstep(.56, .70, s + .16 * (.36 - dot(a, vec3(.33)))); a *= 1. + pres * .7 * (s2 - .47); a = mix(a, a * vec3(.52, .46, .36) + vec3(.012, .010, .004), pres * patate * .8 * smoothstep(.25, .9, df)); }
      float soleilE = sqrt(1. - (1. - uSol.y * uSol.y) * nu * nu); vec3 k = vec3(.35, .075, .045), e = exp(-k * df * (1. / max(-t.y, .5) + 1. / max(soleilE, .5)));
      float cau = 0.; if(df < 9.) cau = (caust(pf * .85) - .27) * 1.5 * exp(-df * .28) * smoothstep(.05, .5, df) * (1. - smoothstep(.15, 1.1, px)) * smoothstep(.05, .5, jour);
      vec3 bas = (uEau * (1. - e) + a * e * (1. + cau)) * (uSolC * jour + uCielC); float F = .02 + .98 * pow(1. - cv, 5.); F *= 1. / (1. + 9. * sqrt(flou)); vec3 r = reflect(-w, n); r.y = abs(r.y) + .03; r = normalize(r);
      float s2 = .0018 + flou * 1.3 + .0022 * uHoule; vec3 hv = normalize(w + uSol); vec2 q = hv.xz / max(hv.y, .05) + g; float gl = exp(-dot(q, q) / (2. * s2)) / (6.2832 * s2); float fr = .02 + .98 * pow(1. - max(dot(w, hv), 0.), 5.); c = bas * (1. - F) + ciel(r) * F + uSolC * min(gl * fr * .055, 6.) * smoothstep(0., .06, uSol.y);
      /* l'écume : là où le satellite voit la mer casser, et un liseré sur la plage */
      float lame = .5 + .5 * sin(uT * .55 + 5. * bruit(p * .012)), brod = fbm(p * .35 + vec2(uT * .10, -uT * .07)), fine = px > 2.5 ? .5 : fbm(p * 1.9 - uT * .15); float casse = v.g * smoothstep(.05, .5, d) * (1. - smoothstep(4., 7.5, d)); float vague = pow(.5 + .5 * sin(uT * .8 + d * 2.2 + 6. * bruit(p * .02) + p.x * .01), 2.), tissu = .55 * brod + .45 * fine + .16 * vague; float ec = smoothstep(.58 - .20 * casse, .86 - .16 * casse, tissu + .10 * casse) * smoothstep(.04, .45, casse) * .9;
      vec2 e1 = vec2(6. / uCadre.z, 0.); float pente = ouvert ? 0. : length(vec2(H(vU + e1) - H(vU - e1), H(vU + e1.yx) - H(vU - e1.yx))) / 12.; float bord = smoothstep(.012, .05, pente) * exp(-pow((d - .10 - .10 * lame) / .07, 2.)) * smoothstep(.38, .60, brod + .16) * (1. - smoothstep(1.5, 9., px)); ec = max(ec, bord * .75); c = mix(c, vec3(.80) * (uSolC * jour * .9 + uCielC), clamp(ec, 0., 1.) * .92);
      c = mix(sol(vU) * vec3(.55, .57, .60) * (uSolC * jour + uCielC), c, ouvert ? 1. : smoothstep(0., .06, d));
    }
    gl_FragColor = vec4(brume(c, vP), 1.);` + FIN + '}';
  const PLANTE_V = `
  attribute float _souple; varying vec3 vC, vN, vP; varying float vA; uniform float uT, uVent; attribute vec3 teinte;
  void main(){ vec3 q = position; vec4 m = instanceMatrix * vec4(q, 1.); float ph = instanceMatrix[3].x * .11 + instanceMatrix[3].z * .07, s = _souple * _souple * uVent; m.x += s * (.55 + .30 * sin(uT * 1.3 + ph) + .14 * sin(uT * 4.1 + ph * 3. + position.y * 2.)) * -1.; m.z += s * (.22 + .16 * sin(uT * 1.7 + ph * 1.3)); vN = normalize(mat3(instanceMatrix) * normal); vC = color.rgb * teinte; vA = color.a; vec4 w = modelMatrix * m; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const PLANTE_F = COMMUN + `
  varying vec3 vC, vN, vP; varying float vA;
  void main(){ vec3 n = normalize(vN), w = normalize(uOeil - vP); if(!gl_FrontFacing) n = -n; float l = dot(n, uSol), j = smoothstep(-.02, .10, uSol.y); vec3 c = vC * ((uSolC * j) * (max(l, 0.) * .62 + .20 * max(-l, 0.) + .16) * mix(.45, 1., vA) + uCielC * (.72 + .28 * n.y) * vA); gl_FragColor = vec4(brume(c, vP), 1.);` + FIN + '}';
  const OISEAU_V = `
  attribute float _souple; attribute vec4 vol, tour; varying vec3 vC, vN, vP; varying float vA; uniform float uT;
  void main(){ float a = tour.x + uT * tour.y, e = tour.z; vec3 o = vol.xyz + vec3(cos(a) * vol.w, 6. * sin(a * 1.7 + e * 9.) + 3. * sin(uT * .3 + e * 40.), sin(a) * vol.w * (.55 + .4 * e)); vec3 f = normalize(vec3(-sin(a), 0., cos(a) * (.55 + .4 * e)) * sign(tour.y)), d = vec3(f.z, 0., -f.x); float pl = smoothstep(.1, .6, sin(uT * .45 + e * 50.)), b = sin(uT * tour.w + e * 60. - _souple * 1.1) * (1. - .85 * pl) * .55 + .10; vec3 q = position; q.y += _souple * abs(position.x) * b * 1.1; q.x *= 1. - .22 * _souple * abs(b); float g = .35 * sign(tour.y), cg = cos(g), sg = sin(g); q.xy = vec2(q.x * cg - q.y * sg, q.x * sg + q.y * cg); vec3 p = o + (d * q.x + vec3(0., 1., 0.) * q.y + f * q.z) * 1.; vN = normalize(d * normal.x + vec3(0., 1., 0.) * normal.y + f * normal.z); vC = color.rgb; vA = 1.; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
  const OMBRE_F = COMMUN + 'varying vec2 vQ; varying vec3 vP; uniform float uOmbre; void main(){ float r = length(vQ); if(r > 1.) discard; gl_FragColor = vec4(.05, .06, .05, uOmbre * (1. - smoothstep(.45, 1., r)) * .62); }';
  const OMBRE_V = 'varying vec2 vQ; varying vec3 vP; void main(){ vQ = position.xz; vec4 w = instanceMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const CIEL_V = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }';
  const CIEL_F = COMMUN + `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = ciel(d); float s = dot(d, uSol); c += uSolC * 14. * smoothstep(.99994, .99998, s);
    if(d.y > .02){ vec2 q = d.xz / (d.y + .10) * 2.2 + vec2(uT * .004, uT * .0015); float f = fbm(q) + .35 * fbm(q * 3.1) ; float n = smoothstep(.72, .98, f) * smoothstep(.02, .14, d.y) * .8, o = smoothstep(.70, 1.15, fbm(q + uSol.xz * .10) + .35 * fbm(q * 3.1 + uSol.xz * .3)); c = mix(c, (uSolC * .30 + uCielC * .55) * mix(1.15, .62, o), n); }
    if(uNuit > .01 && d.y > 0.){ vec2 g = vec2(atan(d.z, d.x) * 95., asin(d.y) * 95.); vec2 i = floor(g); float e = h21(i); vec2 o = fract(g) - .5 - .6 * (vec2(h21(i + 3.), h21(i + 7.)) - .5); c += uNuit * step(.955, e) * exp(-dot(o, o) * 90.) * (e - .95) * 22. * smoothstep(0., .25, d.y); }
    gl_FragColor = vec4(c, 1.);` + FIN + '}';

  /* ------------------------------------------------------------ rendu */
  function creer(o) {
    if (typeof location !== 'undefined' && /[?&]atoll=0/.test(location.search)) return null;
    const T = o.THREE, scene = o.scene, U = { uSol: { value: new T.Vector3(0, 1, 0) }, uSolC: { value: new T.Color() }, uCielC: { value: new T.Color() }, uHor: { value: new T.Color() }, uZen: { value: new T.Color() }, uT: { value: 0 }, uNuit: { value: 0 }, uBrume: { value: 0.000018 }, uOeil: { value: new T.Vector3() }, uMer: { value: 0 }, uPx: { value: 0.001 }, uDetail: { value: o.qualite === 0 ? 0.0 : 1 }, uHoule: { value: 1 }, uVent: { value: 0.5 }, uEau: { value: new T.Color(0.006, 0.012, 0.027) }, uOmbre: { value: 1 } };
    const monde = new T.Group(); scene.add(monde); let ile = null, blocs = [], proche = null, plantes = {}, ombre = null, centre = null, oiseaux = [], bati = null, fini = false; const Q = o.qualite == null ? 1 : o.qualite, tampons = [], ANG = {};
    const mat = (vs, fs, u, p) => { const m = new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, u) }, p || {})); tampons.push(m); return m; };
    const dome = new T.Mesh(new T.SphereGeometry(10, 32, 20), mat(CIEL_V, CIEL_F, {}, { side: T.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 5; monde.add(dome);
    const grille = n => { const g = new T.PlaneGeometry(1, 1, n, n); g.rotateX(-Math.PI / 2); return g; };
    const RIEN = () => new T.Vector4(0, 0, 0, 0);
    function texH(H, n) { const D = new Uint16Array(H.length), f = T.DataUtils.toHalfFloat; for (let i = 0; i < H.length; i++) D[i] = f(H[i]); const t = new T.DataTexture(D, n, n, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; return t; }
    function texI(c, mip) { const t = new T.Texture(c); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = !!mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = mip ? 8 : 1; t.needsUpdate = true; return t; }
    /* cartes : [{ id, x, z, cote, n, H (Float32Array, nord en haut), couleur (image), verdure (image), V (pixels de la verdure), nv }], la première est la grande */
    function poser(I) {
      vider(); ile = I; U.uEau.value.setRGB(I.eau[0], I.eau[1], I.eau[2]); const petites = I.cartes.slice(1), trous = petites.map(c => new T.Vector4(c.x, c.z, c.cote * 0.47, c.cote * 0.47)); while (trous.length < 2) trous.push(RIEN());
      I.cartes.forEach((c, i) => { c.tex = { uH: { value: texH(c.H, c.n) }, uC: { value: texI(c.couleur, true) }, uV: { value: texI(c.verdure, true) } }; const u = Object.assign({ uCadre: { value: new T.Vector4(c.x, c.z, c.cote, c.cote) }, uBloc: { value: new T.Vector4(c.x, c.z, c.cote, c.cote) }, uLarge: { value: i ? 0 : 1 }, uTrou0: { value: i ? RIEN() : trous[0] }, uTrou1: { value: i ? RIEN() : trous[1] }, uTrou2: { value: RIEN() } }, c.tex), m = new T.Mesh(grille(i ? [192, 256, 400][Q] : [128, 192, 256][Q]), mat(TERRE_V, TERRE_F, u)); m.frustumCulled = false; m.userData.u = u; monde.add(m); blocs.push(m); });
      const g = I.cartes[0]; { const u = Object.assign({ uCadre: { value: new T.Vector4(g.x, g.z, g.cote, g.cote) }, uBloc: { value: new T.Vector4(0, 0, 240000, 240000) }, uLarge: { value: 2 }, uTrou0: { value: new T.Vector4(g.x, g.z, g.cote / 2 - 90, g.cote / 2 - 90) }, uTrou1: { value: RIEN() }, uTrou2: { value: RIEN() } }, g.tex), m = new T.Mesh(grille(64), mat(TERRE_V, TERRE_F, u)); m.frustumCulled = false; monde.add(m); blocs.push(m); }
      /* le bloc fin, qui suit le regard : une maille tous les deux mètres environ */
      { const c = I.cartes[1] || g, u = Object.assign({ uCadre: { value: new T.Vector4(c.x, c.z, c.cote, c.cote) }, uBloc: { value: new T.Vector4(0, 0, 1, 1) }, uLarge: { value: 0 }, uTrou0: { value: RIEN() }, uTrou1: { value: RIEN() }, uTrou2: { value: RIEN() } }, c.tex); proche = new T.Mesh(grille([96, 160, 260][Q]), mat(TERRE_V, TERRE_F, u)); proche.frustumCulled = false; proche.visible = false; proche.userData.u = u; monde.add(proche); }
      centre = null; peupler(I);
    }
    const dansCarte = (c, x, z, b) => Math.abs(x - c.x) < c.cote / 2 - (b || 0) && Math.abs(z - c.z) < c.cote / 2 - (b || 0);
    const carteDe = (x, z) => ile && (ile.cartes.slice(1).find(c => dansCarte(c, x, z, 4)) || (dansCarte(ile.cartes[0], x, z, 4) ? ile.cartes[0] : null));
    function hauteur(x, z) { const c = carteDe(x, z); if (!c) return -350; const s = c.n / c.cote, u = borne((x - c.x + c.cote / 2) * s - 0.5, 0, c.n - 1.001), v = borne((z - c.z + c.cote / 2) * s - 0.5, 0, c.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = c.H, k = j * c.n + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + c.n] * (1 - a) + H[k + c.n + 1] * a) * b; }
    function verdure(x, z) { const c = carteDe(x, z); if (!c) return null; const i = borne(((x - c.x) / c.cote + 0.5) * c.nv | 0, 0, c.nv - 1), j = borne(((z - c.z) / c.cote + 0.5) * c.nv | 0, 0, c.nv - 1), k = (j * c.nv + i) * 4; return { ndvi: c.V[k] / 255, ecume: c.V[k + 1] / 255, man: c.V[k + 2] / 255, h: hauteur(x, z), c }; }
    /* végétation : deux niveaux de détail par espèce, refaits quand on a bougé */
    const NB = [[40, 1100], [80, 2400], [170, 5000]][Q], RAY = [[60, 600], [90, 950], [140, 1500]][Q];
    function modeles(G) { Object.keys(G).forEach(n => { ['1', '3'].forEach((v, k) => { const g0 = G[n][k]; if (!g0) return; const g = g0.clone(), nb = NB[k]; g.setAttribute('teinte', new T.InstancedBufferAttribute(new Float32Array(nb * 3).fill(1), 3)); const m = new T.InstancedMesh(g, matPlante(), nb); m.count = 0; m.frustumCulled = false; m.renderOrder = 2; monde.add(m); plantes[n + v] = m; }); }); const go = new T.CircleGeometry(1, 14); go.rotateX(-Math.PI / 2); ombre = new T.InstancedMesh(go, mat(OMBRE_V, OMBRE_F, {}, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), NB[0] * 2 + NB[1]); ombre.count = 0; ombre.frustumCulled = false; ombre.renderOrder = 1; monde.add(ombre); centre = null; }
    let _mp; const matPlante = () => _mp || (_mp = mat(PLANTE_V, PLANTE_F, {}, { side: T.DoubleSide, vertexColors: true }));
    const M4 = new T.Matrix4(), QT = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3();
    function planter(x, z, force) {
      if (!ombre || !ile) return; if (!force && centre && Math.hypot(x - centre[0], z - centre[1]) < RAY[0] * 0.22) return; centre = [x, z]; const L = semis({ x, z, r: RAY[1], maille: ile.maille || 7, lire: (a, b) => { const v = verdure(a, b); return v && v.h > ile.nm + 0.2 && !(ile.bati || []).some(q => Math.abs(q[1] - a) < 13 && Math.abs(q[2] - b) < 13) ? v : null; }, espece: ile.espece });
      (ile.arbres || []).forEach((a, i) => { const d = Math.hypot(a[0] - x, a[1] - z); if (d < RAY[1]) L.push({ x: a[0], z: a[1], y: hauteur(a[0], a[1]), n: ile.arbre || 'cocotier', t: 0.8 + 0.4 * hasard(i, 3, 8), a: i * OR, d }); });
      L.sort((a, b) => a.d - b.d); const c = {}; let no = 0; const s = U.uSol.value, sy = Math.max(s.y, 0.12), R = { cocotier: [2.6, 11], filao: [1.9, 12], veloutier: [1.7, 1.6], paletuvier: [2.2, 3.5], euphorbe: [1.6, 2.8] };
      for (const p of L) { let k = p.d < RAY[0] ? '1' : '3', m = plantes[p.n + k]; if (!m) continue; let i = c[p.n + k] || 0; if (k === '1' && i >= m.instanceMatrix.count) { k = '3'; m = plantes[p.n + k]; i = c[p.n + k] || 0; } if (i >= m.instanceMatrix.count) continue; c[p.n + k] = i + 1; QT.setFromAxisAngle(Y, p.a); M4.compose(P3.set(p.x, p.y - 0.06, p.z), QT, S3.set(p.t, p.t * (0.9 + 0.2 * ((p.a * PHI) % 1)), p.t)); m.setMatrixAt(i, M4); const f = 0.80 + 0.36 * ((p.a * 7.3) % 1), j = ((p.a * 3.1) % 1); m.geometry.attributes.teinte.setXYZ(i, f * (0.95 + 0.12 * j), f, f * (0.92 + 0.1 * (1 - j)));
        const r = R[p.n]; if (r && no < ombre.instanceMatrix.count) { const l = borne(r[1] * p.t / sy, 0, 26), ang = Math.atan2(-s.z, -s.x); QT.setFromAxisAngle(Y, -ang); const al = l * 0.35; M4.compose(P3.set(p.x - s.x / Math.max(0.2, Math.hypot(s.x, s.z)) * al * Math.hypot(s.x, s.z), p.y + 0.12, p.z - s.z / Math.max(0.2, Math.hypot(s.x, s.z)) * al * Math.hypot(s.x, s.z)), QT, S3.set(r[0] * p.t + al * 0.6 * Math.hypot(s.x, s.z), 1, r[0] * p.t)); ombre.setMatrixAt(no++, M4); } }
      Object.keys(plantes).forEach(n => { const m = plantes[n]; m.count = c[n] || 0; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.teinte.needsUpdate = true; }); ombre.count = no; ombre.instanceMatrix.needsUpdate = true; W.semees = L.length;
    }
    const oisG = {}; function modelesOiseaux(G) { Object.assign(oisG, G); if (ile) peupler(ile); }
    function peupler(I) { oiseaux.forEach(m => { monde.remove(m); m.geometry.dispose(); }); oiseaux = []; (I.oiseaux || []).forEach((b, q) => { const g0 = oisG[b.n]; if (!g0) return; const n = Math.round(b.nb * [0.4, 1, 1.4][Q]), g = new T.InstancedBufferGeometry(); g.index = g0.index; Object.keys(g0.attributes).forEach(a => g.setAttribute(a, g0.attributes[a])); const V = new Float32Array(n * 4), R = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = b.r * Math.sqrt((i + 0.5) / n), a = i * OR; V.set([b.x + Math.cos(a) * r, b.y + 34 * hasard(i, q, 1) ** 1.6, b.z + Math.sin(a) * r, 14 + 60 * hasard(i, q, 2)], i * 4); const v = b.v / V[i * 4 + 3]; R.set([a, (i % 3 ? 1 : -1) * v, hasard(i, q, 3), b.f * (0.9 + 0.2 * hasard(i, q, 4))], i * 4); } g.setAttribute('vol', new T.InstancedBufferAttribute(V, 4)); g.setAttribute('tour', new T.InstancedBufferAttribute(R, 4)); g.instanceCount = n; const m = new T.Mesh(g, _mo || (_mo = mat(OISEAU_V, PLANTE_F, {}, { side: T.DoubleSide, vertexColors: true }))); m.frustumCulled = false; m.renderOrder = 3; monde.add(m); oiseaux.push(m); }); }
    let _mo;
    function batir(G) { if (bati) monde.remove(bati); bati = new T.Group(); const m = _mb || (_mb = mat(PLANTE_V.replace('instanceMatrix * vec4(q, 1.)', 'vec4(q, 1.)').replace(/instanceMatrix\[3\]\.[xz]/g, '0.').replace('mat3(instanceMatrix)', 'mat3(modelMatrix)').replace('attribute vec3 teinte;', '').replace(' * teinte', '').replace('attribute float _souple;', 'const float _souple = 0.;'), PLANTE_F, {}, { side: T.DoubleSide, vertexColors: true })); (ile.bati || []).forEach(b => { const g = G[b[0]]; if (!g) return; const k = new T.Mesh(g, m); k.position.set(b[1], hauteur(b[1], b[2]), b[2]); k.renderOrder = 2; k.frustumCulled = false; bati.add(k); }); monde.add(bati); }
    let _mb;
    function lumiere(s) { const e = s.y, j = doux(-0.10, 0.12, e), h = doux(0.02, 0.42, e); U.uSol.value.set(s.x, s.y, s.z).normalize(); if (e < 0) U.uSol.value.set(s.x, Math.max(s.y, -0.05), s.z).normalize(); U.uSolC.value.setRGB(2.55, 1.35 + 1.05 * h, 0.55 + 1.62 * h).multiplyScalar(doux(-0.02, 0.22, e)); U.uCielC.value.setRGB(0.30 + 0.12 * h, 0.40 + 0.18 * h, 0.55 + 0.25 * h).multiplyScalar(0.10 + 0.90 * j); const soir = (1 - h) * j; U.uHor.value.setRGB(0.50 + 0.42 * soir, 0.66 - 0.12 * soir, 0.80 - 0.42 * soir).multiplyScalar(0.045 + 0.955 * j * (0.55 + 0.45 * h)); U.uZen.value.setRGB(0.075, 0.20, 0.52).multiplyScalar(0.06 + 0.94 * j * (0.35 + 0.65 * h)); U.uNuit.value = 1 - doux(-0.16, -0.02, e); U.uOmbre.value = doux(0.03, 0.2, e); centre = null; }
    const W = {
      monde, U, poser, modeles, modelesOiseaux, batir, hauteur, verdure, planter, lumiere, semees: 0,
      mer(z) { U.uMer.value = z; }, houle(h) { U.uHoule.value = h; },
      maj(dt, camera, cible, hPx) {
        U.uT.value += dt; U.uOeil.value.copy(camera.position); U.uPx.value = 2 * Math.tan(camera.fov * RAD / 2) / (hPx || 800); dome.position.copy(camera.position);
        if (!ile) return; const c = ile.cartes.slice(1).find(q => dansCarte(q, cible.x, cible.z, 0)), h = camera.position.y - Math.max(U.uMer.value, hauteur(camera.position.x, camera.position.z)); const large = ile.cartes.slice(1);
        const ax = h < 60 ? camera.position.x : cible.x, az = h < 60 ? camera.position.z : cible.z, c2 = large.find(q => dansCarte(q, ax, az, 0)) || c;
        if (c2 && h < 900) { const t = Math.min(c2.cote * 0.5, borne(h * 2.4, 420, 1500)), n = [96, 160, 260][Q], pas = t / n, u = proche.userData.u, x = borne(Math.round(ax / pas) * pas, c2.x - c2.cote / 2 + t / 2, c2.x + c2.cote / 2 - t / 2), z = borne(Math.round(az / pas) * pas, c2.z - c2.cote / 2 + t / 2, c2.z + c2.cote / 2 - t / 2); proche.visible = true; Object.assign(u.uH, c2.tex.uH); Object.assign(u.uC, c2.tex.uC); Object.assign(u.uV, c2.tex.uV); u.uCadre.value.set(c2.x, c2.z, c2.cote, c2.cote); u.uBloc.value.set(x, z, t, t); blocs.forEach((b, i) => { const q = b.userData.u; if (q && i) q.uTrou2.value.set(x, z, t * 0.475, t * 0.475); }); }
        else { proche.visible = false; blocs.forEach(b => { if (b.userData.u) b.userData.u.uTrou2.value.set(0, 0, 0, 0); }); }
        if (h < 2200) planter(ax, az); const vu = h < 3000; Object.values(plantes).forEach(m => { m.visible = vu; }); if (ombre) ombre.visible = vu;
      },
      liberer() { vider(); tampons.forEach(m => m.dispose()); scene.remove(monde); fini = true; }
    };
    function vider() { blocs.forEach(b => { monde.remove(b); b.geometry.dispose(); b.material.dispose(); }); blocs = []; if (proche) { monde.remove(proche); proche.geometry.dispose(); proche.material.dispose(); proche = null; } if (ile) ile.cartes.forEach(c => { if (c.tex) Object.values(c.tex).forEach(t => t.value.dispose()); }); if (bati) { monde.remove(bati); bati = null; } oiseaux.forEach(m => { monde.remove(m); }); oiseaux = []; Object.values(plantes).forEach(m => { m.count = 0; }); if (ombre) ombre.count = 0; ile = null; }
    return W;
  }
  const savoir = {
    sujet: 'atoll, lagon et marée d\'après un vrai relevé', version: '1.0', date: '2026-12-23', moduleNom: 'kwelafe-fx-atoll.js', resume: 'Une île basse, son récif et son lagon d\'après un relevé laser terre et mer : une seule peau pour la terre et l\'eau, le fond vu à travers l\'eau à la vraie profondeur, une marée qui découvre le platier, l\'écume là où le satellite la voit, un semis de plantes d\'après la verdure mesurée.',
    regles: ['Retirer l\'eau de l\'image satellite avec la profondeur mesurée, puis la remettre avec la marée du moment : sinon la couleur du lagon est peinte et ne bouge plus.', 'Écume : proche infrarouge clair au-dessus d\'au moins 60 cm d\'eau, le sable sous l\'eau n\'en renvoie presque pas.', 'Faire monter le maillage au niveau de la mer au lieu d\'ajouter un plan d\'eau : le rivage est juste au pixel et il n\'y a qu\'un dessin.', 'Les hauteurs partent des plus basses mers, pas du niveau moyen : le dire à l\'écran.', 'Rides plus petites que le pixel : les changer en rugosité, sinon la mer scintille.', 'Ne jamais publier l\'emplacement d\'un nid ni inviter à débarquer : ces îles sont protégées.'],
    limites: ['Atténuation de l\'eau, vent, tailles et espèces de chaque plante : repères.', 'Au-delà du relevé, le tombant est inventé.', 'Non testé sur iPhone ni iPad.'],
    sources: ['Shom et IGN, Litto3D Éparses 2012, Licence Ouverte', 'Copernicus Sentinel-2', 'Shom, Références altimétriques maritimes, 2025', 'OpenStreetMap, ODbL']
  };
  return { version: '1.0', K, MAXR, hauteur16, lireHauteurs, maree, surface, soleil, couleurEau, retirerEau, distance, semis, hasard, creer, savoir, regles: () => savoir.regles.slice() };
});
