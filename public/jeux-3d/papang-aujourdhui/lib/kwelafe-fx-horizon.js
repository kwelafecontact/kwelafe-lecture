/*!
 * KwFX Horizon 1.0 : la vraie ville jusqu'à l'horizon, avec ses ombres. © Kwélafé Production (2026)
 *
 * Trois idées, pour les jeux où l'on survole une ville bâtie sur de vraies données :
 *   1. LES MÊMES BÂTIMENTS. Chaque bâtiment tient dans une fiche de 24 octets tirée des mêmes données que la version détaillée : même place, mêmes
 *      murs, même hauteur, même forme de toit, mêmes couleurs. Une seule petite forme (30 sommets) est dessinée des milliers de fois ; dès que la
 *      version détaillée d'un quartier est prête, elle prend sa place, exactement au même endroit. Un bâtiment plus petit qu'un point d'écran n'est pas dessiné.
 *   2. L'OMBRE GARDÉE. Une grande carte d'ombres couvre quelques kilomètres devant l'oiseau. Elle n'est refaite que lorsqu'on a assez avancé ou que le
 *      soleil a changé, morceau par morceau, dans une seconde carte, puis échangée d'un coup : entre deux, l'ombre ne coûte qu'une lecture.
 *   3. L'OMBRE IMPRIMÉE. Au-delà, chaque bâtiment pose au sol l'hexagone exact de son ombre (son pied glissé dans le sens du soleil), en six sommets.
 * Et l'ombre des nuages d'alizé, qui glisse sur les pentes, calculée sans image.
 *
 *   KwFX_HORIZON.fiche(b)                 { x, z, y, h, l, t, an, re, genre, mur, toit, n } en mètres et octets ; ecrire(liste), lire(octets)
 *   KwFX_HORIZON.rectangles(contour, an)  un contour en L ou en U devient un à quatre rectangles
 *   KwFX_HORIZON.nombre(paliers, m)       combien de bâtiments dessiner quand un point d'écran vaut m mètres
 *   KwFX_HORIZON.cadrer(o)                place de la grande carte d'ombres, calée sur ses propres points (l'ombre ne tremble pas)
 *   KwFX_HORIZON.GLSL, .uniformes(T)      l'ombre dans les matières du jeu : kwSoleil(position, normale)
 *   KwFX_HORIZON.maisons(T, o)            forme, matière et lots ; KwFX_HORIZON.ombre(T, o) la carte gardée
 * Unité de la scène : le kilomètre. Aucune image, aucune photo. Calculs purs testés sous Node.
 */
(function (global) {
  'use strict';
  if (global.KwFX_HORIZON) return;
  var TAILLE = 24, PALIERS = 24, G0 = 2.5, RAISON = 1.2, borne = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  // ---------------------------------------------------------------- 1. les fiches
  function dedans(p, x, z) { var r = false; for (var i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) if ((p[i * 2 + 1] > z) !== (p[j * 2 + 1] > z) && x < (p[j * 2] - p[i * 2]) * (z - p[i * 2 + 1]) / (p[j * 2 + 1] - p[i * 2 + 1]) + p[i * 2]) r = !r; return r; }
  /* contour [x0,z0,x1,z1…] en mètres, an : sens du faîtage. Rend [{x,z,l,t}] : centres et demi-côtés dans l'axe du bâtiment */
  function rectangles(e, an, max) {
    var ca = Math.cos(an), sa = Math.sin(an), n = e.length / 2, q = new Array(n * 2), l0 = 1e9, l1 = -1e9, t0 = 1e9, t1 = -1e9, S = 0, i, j;
    for (i = 0; i < n; i++) { var l = e[i * 2] * ca + e[i * 2 + 1] * sa, t = -e[i * 2] * sa + e[i * 2 + 1] * ca; q[i * 2] = l; q[i * 2 + 1] = t; l0 = Math.min(l0, l); l1 = Math.max(l1, l); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    for (i = 0; i < n; i++) { j = (i + 1) % n; S += q[i * 2] * q[j * 2 + 1] - q[j * 2] * q[i * 2 + 1]; }
    var L = l1 - l0, U = t1 - t0, plein = Math.abs(S / 2) / (L * U || 1);
    var sortir = function (a, b, c, d) { var l = (a + b) / 2, t = (c + d) / 2; return { x: l * ca - t * sa, z: l * sa + t * ca, l: (b - a) / 2, t: (d - c) / 2 }; };
    if (plein > .8 || L < 7 || U < 7 || max === 1) { var k = Math.sqrt(borne(plein, .5, 1)), R = sortir(l0, l1, t0, t1); if (plein < .96) { R.l *= k; R.t *= k; } return [R]; }
    var N = 14, G = new Uint8Array(N * N), reste = 0; for (j = 0; j < N; j++) for (i = 0; i < N; i++) if (dedans(q, l0 + (i + .5) * L / N, t0 + (j + .5) * U / N)) { G[j * N + i] = 1; reste++; }
    var tout = reste, O = [];
    while (O.length < (max || 4) && reste > tout * .1) { // le plus grand rectangle encore libre, puis le suivant
      var best = 0, B = null, H = new Uint8Array(N);
      for (j = 0; j < N; j++) { for (i = 0; i < N; i++) H[i] = G[j * N + i] ? H[i] + 1 : 0; for (i = 0; i < N; i++) { var m = N; for (var w = i; w < N && H[w]; w++) { m = Math.min(m, H[w]); var a = m * (w - i + 1); if (a > best) { best = a; B = [i, w + 1, j + 1 - m, j + 1]; } } } }
      if (!B) break; for (j = B[2]; j < B[3]; j++) for (i = B[0]; i < B[1]; i++) G[j * N + i] = 0; reste -= best;
      if (best < tout * .06) break; O.push(sortir(l0 + B[0] * L / N, l0 + B[1] * L / N, t0 + B[2] * U / N, t0 + B[3] * U / N));
    }
    return O.length ? O : [sortir(l0, l1, t0, t1)];
  }
  /* 24 octets : x, z (pas de 2 cm dans la dalle, 1 310 m au plus), y et h (5 cm), demi-côtés (5 cm), sens, pente, genre, deux couleurs, numéro du bâtiment */
  function ecrire(L, pas) { var o = new Uint8Array(L.length * TAILLE), D = new DataView(o.buffer); pas = pas || .02;
    L.forEach(function (f, i) { var p = i * TAILLE, u = function (q, v) { D.setUint16(p + q, borne(Math.round(v), 0, 65535), true); };
      u(0, f.x / pas); u(2, f.z / pas); u(4, f.y * 20); u(6, f.h * 20); u(8, f.l * 20); u(10, f.t * 20);
      o[p + 12] = Math.round((((f.an % Math.PI) + Math.PI) % Math.PI) / Math.PI * 256) & 255; o[p + 13] = borne(Math.round(f.re * 20), 0, 255); o[p + 14] = f.genre | (f.double ? 16 : 0);
      for (var c = 0; c < 3; c++) { o[p + 15 + c] = borne(Math.round(f.mur[c]), 0, 255); o[p + 18 + c] = borne(Math.round(f.toit[c]), 0, 255); }
      u(21, f.n); }); return o; }
  function lire(o, i, pas, f) { f = f || {}; var p = i * TAILLE, u = function (q) { return o[p + q] | o[p + q + 1] << 8; }; pas = pas || .02;
    f.x = u(0) * pas; f.z = u(2) * pas; f.y = u(4) / 20; f.h = u(6) / 20; f.l = u(8) / 20; f.t = u(10) / 20; f.an = o[p + 12] / 256 * Math.PI; f.re = o[p + 13] / 20; f.genre = o[p + 14] & 15; f.double = !!(o[p + 14] & 16);
    f.mur = [o[p + 15], o[p + 16], o[p + 17]]; f.toit = [o[p + 18], o[p + 19], o[p + 20]]; f.n = u(21); return f; }
  var grandeur = function (f) { return Math.max(2 * Math.max(f.l, f.t) * .8, f.h + f.re); };
  /* tailles triées de la plus grande à la plus petite → combien dépassent 2,5 m, 3 m, 3,6 m… */
  function paliers(T) { var P = new Uint32Array(PALIERS); for (var k = 0; k < PALIERS; k++) { var s = G0 * Math.pow(RAISON, k), n = 0; while (n < T.length && T[n] >= s) n++; P[k] = n; } return P; }
  function nombre(P, m, total) { if (!(m > G0)) return total == null ? P[0] : total; return P[Math.min(PALIERS - 1, Math.floor(Math.log(m / G0) / Math.log(RAISON)))]; }

  // ---------------------------------------------------------------- 2. la carte d'ombres gardée : son cadre
  /* o : { soleil:[x,y,z] vers le soleil, x, y, z : centre voulu, rayon, taille en points } ; rend les axes, le centre calé, et la distance à l'œil */
  function cadrer(o) {
    var s = o.soleil, hy = Math.max(.24, s[1]), n = Math.hypot(s[0], hy, s[2]), w = [s[0] / n, hy / n, s[2] / n], a = Math.abs(w[1]) > .999 ? [1, 0, 0] : [0, 1, 0];
    var u = [a[1] * w[2] - a[2] * w[1], a[2] * w[0] - a[0] * w[2], a[0] * w[1] - a[1] * w[0]], k = Math.hypot(u[0], u[1], u[2]); u = [u[0] / k, u[1] / k, u[2] / k];
    var v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], pt = 2 * o.rayon / o.taille, c = [o.x, o.y, o.z], d = function (p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; };
    var cu = Math.round(d(c, u) / pt) * pt, cv = Math.round(d(c, v) / pt) * pt, cw = d(c, w), C = [0, 1, 2].map(function (i) { return u[i] * cu + v[i] * cv + w[i] * cw; });
    return { u: u, v: v, w: w, centre: C, point: pt };
  }

  // ---------------------------------------------------------------- 3. dans les matières
  function uniformes(T) { return {
    kwHm: { value: new T.Matrix4() }, kwHa: { value: 0 }, kwHt: { value: null }, kwHp: { value: new T.Vector4(0, 0, 1, 0) }, // centre et demi-largeur de l'ombre fine du jeu, 1 si elle est allumée
    kwHn: { value: new T.Vector4(0, 0, 0, 1) }, // nuages : dérive x, z, force ; dernier : grain (km) d'un point de la carte
    kwHs: { value: new T.Vector4(0, 1, 0, 0) } }; } // vers le soleil ; w : 0 au sol, 1 en vol (contraste de l'air clair)
  var NUAGE = 'uniform vec4 kwHn;\n'
    + 'float kwNuage(vec2 p){if(kwHn.z<.01)return 0.;p+=kwHn.xy;p+=.45*vec2(sin(p.y*1.7+.6),sin(p.x*1.9+2.1));'
    + 'float a=sin(p.x*.93+1.6*sin(p.y*.51))+sin(p.y*1.21+1.4*sin(p.x*.67+2.))+.55*sin(p.x*2.7-p.y*1.9)+.30*sin(p.x*4.1+p.y*5.3+1.)+.16*sin(p.x*11.3-p.y*8.7)+.10*sin(p.x*17.9+p.y*21.1);return smoothstep(.95,1.75,a)*kwHn.z;}\n';
  var GLSL = NUAGE + 'uniform vec4 kwHs;uniform highp sampler2DShadow kwHt;uniform mat4 kwHm;uniform float kwHa;uniform vec4 kwHp;\n'
    // part de la carte gardée qui vaut ici : 1 au milieu, 0 au bord
    + 'float kwPart(vec3 c){vec2 e=abs(c.xy-.5);return kwHa*(1.-smoothstep(.40,.49,max(e.x,e.y)));}\n'
    /* x : part du soleil direct (près de l'oiseau, l'ombre fine du jeu s'en charge) ; y : part du ciel, partout */
    + 'vec2 kwSoleil(vec3 P,vec3 nVue){vec2 s=vec2(1.);if(kwHa>.001){vec3 N=normalize((vec4(nVue,0.)*viewMatrix).xyz);vec3 c=(kwHm*vec4(P+N*kwHn.w*.7,1.)).xyz;float w=kwPart(c),v=w;'
    + 'if(kwHp.w>.5){vec2 q=abs(P.xz-kwHp.xy)/kwHp.z;w*=smoothstep(.55,.85,max(q.x,q.y));}' // près de l'oiseau, l'ombre fine du jeu suffit
    + 'if(v>.004&&c.z<1.){vec2 t=vec2(KW_H_POINT);float o=0.;\n'
    + '#if KW_H_LECTURES>1\n'
    + 'o=(texture(kwHt,vec3(c.xy+t*vec2(-.9,-.35),c.z))+texture(kwHt,vec3(c.xy+t*vec2(.35,-.9),c.z))+texture(kwHt,vec3(c.xy+t*vec2(.9,.35),c.z))+texture(kwHt,vec3(c.xy+t*vec2(-.35,.9),c.z)))*.25;\n'
    + '#else\no=texture(kwHt,c);\n#endif\n'
    + 's=mix(vec2(1.),vec2(o),vec2(w,v));}}return s*(1.-.62*kwNuage(P.xz));}\n';
  /* vu d'en haut, l'air de l'île est clair : le soleil porte plus, l'ombre est franche et bleutée. Au sol (w = 0), seule l'ombre joue */
  var JOUR = 'vec3 kwHdirect(float s){return vec3(s)*mix(vec3(1.),vec3(1.14,1.10,1.02),kwHs.w);}vec3 kwHciel(float s){return mix(mix(vec3(.80),vec3(.55,.59,.64),kwHs.w),mix(vec3(1.),vec3(.82,.85,.91),kwHs.w),s);}\n';
  GLSL += JOUR;
  function glsl(taille, lectures) { return '#define KW_H_LECTURES ' + lectures + '\n#define KW_H_POINT ' + (1 / taille).toFixed(7) + '\n' + GLSL; }

  // ---------------------------------------------------------------- 4. la petite forme et ses lots
  /* 30 sommets. position : (côté le long du faîtage, étage 0 pied, 1 égout, 2 faîtage, côté en travers) ; aK : 0 mur, 1 pan, 2 bout (pignon ou croupe) */
  function forme(T) {
    var P = [], K = [], I = [], n = 0, face = function (pts, k, inv) { pts.forEach(function (p) { P.push(p[0], p[1], p[2]); K.push(k[0], k[1], k[2]); }); for (var i = 1; i < pts.length - 1; i++) inv ? I.push(n, n + i + 1, n + i) : I.push(n, n + i, n + i + 1); n += pts.length; };
    face([[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [0, 0, 1]); face([[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]], [0, 0, -1]);
    face([[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]], [1, 0, 0]); face([[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]], [-1, 0, 0]);
    face([[-1, 1, 1], [1, 1, 1], [1, 2, 0], [-1, 2, 0]], [0, 1, 1]); face([[1, 1, -1], [-1, 1, -1], [-1, 2, 0], [1, 2, 0]], [0, 1, -1]);
    face([[1, 1, 1], [1, 1, -1], [1, 2, 0]], [1, 2, 0]); face([[-1, 1, -1], [-1, 1, 1], [-1, 2, 0]], [-1, 2, 0]);
    return { position: new T.BufferAttribute(new Int8Array(P), 3), aK: new T.BufferAttribute(new Int8Array(K), 3), index: new T.BufferAttribute(new Uint16Array(I), 1) };
  }
  var TETE = 'attribute vec3 aK;attribute vec4 iP;attribute vec4 iD;attribute vec4 iC;varying vec3 vK;varying float vMur;\n';
  // deux entiers de 8 bits rangés dans un de 16
  var POSE = 'float hG=mod(iC.w,8.),hSe=floor(iC.w/8.),hL=iD.x*.05,hU=iD.y*.05,hR=floor(iD.w/256.)*.05,hA=mod(iD.w,256.)/256.*3.14159265,hCa=cos(hA),hSa=sin(hA),hH=iP.w,hB=iD.z*.05;vec3 hK=aK;'
    + 'float toit=step(.5,hK.y)*step(.01,hR),deb=hK.y>.5&&hG>.5&&hG<2.5||hK.y>.5&&hK.y<1.5&&hG>2.5?.45:0.;vec3 hP=vec3(position.x*(hL+deb),position.y<.5?-hB:hH,position.z*(hU+deb));'
    + 'if(position.y<1.5&&position.y>.5&&hK.y>.5&&hG>.5&&hG<2.5)hP.y-=deb*hR/hU;'
    + 'if(position.y>1.5){hP.y=hH+hR;hP.z=hG<2.5?0.:hG<3.5?hU:-hU;if(hG>1.5&&hG<2.5)hP.x=sign(position.x)*max(0.,hL-min(hL,hU));}'
    + 'float mur=hK.y<.5||hK.y>1.5&&(hG<1.5||hG>2.5)||hK.y>.5&&hK.y<1.5&&(hG>2.5&&hG<3.5&&hK.z>0.||hG>3.5&&hK.z<0.)?1.:0.;'
    + 'vec3 hN=vec3(hK.x,0.,hK.z);if(mur<.5){if(hK.y<1.5)hN=hG>2.5?normalize(vec3(0.,2.*hU,hG<3.5?-hR:hR)):normalize(vec3(0.,hU,hK.z*hR));else hN=normalize(vec3(hK.x*hR,min(hL,hU),0.));}else if(hK.y>1.5)hN=vec3(hK.x,0.,0.);'
    + 'hN=vec3(hN.x*hCa-hN.z*hSa,hN.y,hN.x*hSa+hN.z*hCa);hP=iP.xyz+vec3(hP.x*hCa-hP.z*hSa,hP.y,hP.x*hSa+hP.z*hCa)*.001;\n';
  var COUL = 'vMur=mur;{vec3 a=vec3(mod(iC.x,256.),floor(iC.x/256.),mod(iC.y,256.)),b=vec3(floor(iC.y/256.),mod(iC.z,256.),floor(iC.z/256.));vK=(mur>.5?a:b)/255.;}\n';
  // très loin, la profondeur de l'écran est grossière : le bâtiment est tiré d'un rien vers l'œil, sinon le sol le mangerait
  function tirer(k) { return '{vec4 hq=projectionMatrix*vec4(mvPosition.xyz*' + k + ',1.);gl_Position.z=hq.z*gl_Position.w/hq.w;}\n'; }
  /* o : { air : habille une matière avec la brume et les lumières du jeu (m, clef, sommet, fragment), mer(x,z)… } */
  function maisons(T, o) {
    var F = forme(T), base = new T.MeshLambertMaterial({ color: 0xffffff }), mat = o.air(base, 'horizon', { tete: TETE, corps: '' }, { tete: 'varying vec3 vK;varying float vMur;\n', couleur: 'diffuseColor.rgb=pow(vK,vec3(2.2));', emis: 'if(uNuit>.02&&vMur>.5){vec3 q=vPw*vec3(290.,330.,290.),w=fwidth(q),c=floor(q);float h=fract(sin(dot(c,vec3(12.99,78.23,37.72)))*43758.54),f=smoothstep(.5,1.6,max(w.x+w.z,w.y));totalEmissiveRadiance+=mix(vec3(1.,.62,.26),vec3(.85,.92,1.),step(.96,h))*uNuit*mix(step(.86,h)*1.1,.055,f);}' /* des fenêtres allumées, puis leur moyenne quand elles sont plus petites qu'un point */ });
    var av = mat.onBeforeCompile; mat.onBeforeCompile = function (s, r) { av.call(mat, s, r); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', POSE + COUL + 'vec3 objectNormal=hN;').replace('#include <begin_vertex>', 'vec3 transformed=hP;').replace('#include <project_vertex>', '#include <project_vertex>\n' + tirer('.9986')); };
    // l'ombre imprimée : le pied du bâtiment glissé dans le sens du soleil, un hexagone
    var U = o.uniformes, imp = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader:
      'attribute float aS;attribute vec4 iP;attribute vec4 iD;attribute vec4 iC;uniform vec4 kwHs;varying vec3 vPw;varying float vF;\nvoid main(){float hG=mod(iC.w,8.),hL=iD.x*.05,hU=iD.y*.05,hR=floor(iD.w/256.)*.05,hA=mod(iD.w,256.)/256.*3.14159265,hCa=cos(hA),hSa=sin(hA);'
      + 'float haut=iP.w+(hG<1.5?hR*.6:hR*.5);vec2 g=-kwHs.xz/max(.2,kwHs.y)*haut;vec2 s=vec2(g.x*hCa+g.y*hSa,-g.x*hSa+g.y*hCa);float a=s.x<0.?-1.:1.,b=s.y<0.?-1.:1.;'
      + 'vec2 p;bool g1=false;if(aS<.5)p=vec2(-a,-b);else if(aS<1.5)p=vec2(a,-b);else if(aS<2.5){p=vec2(a,-b);g1=true;}else if(aS<3.5){p=vec2(a,b);g1=true;}else if(aS<4.5){p=vec2(-a,b);g1=true;}else p=vec2(-a,b);p*=vec2(hL,hU);if(g1)p+=s;'
      + 'vec3 q=iP.xyz+vec3(p.x*hCa-p.y*hSa,.12,p.x*hSa+p.y*hCa)*.001;vec4 w=modelMatrix*vec4(q,1.);vPw=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;' + tirer('.9992') + 'vF=length(mvPosition.xyz);}',
      fragmentShader: 'uniform mat4 kwHm;uniform float kwHa,kwHf;varying vec3 vPw;varying float vF;' + 'void main(){vec2 e=abs((kwHm*vec4(vPw,1.)).xy-.5);float w=kwHa*(1.-smoothstep(.40,.49,max(e.x,e.y)));float a=kwHf*(1.-w)*(1.-smoothstep(3.6,6.5,vF))*exp(-vF*.10);if(a<.01)discard;gl_FragColor=vec4(.02,.035,.06,a);}' });
    var aS = new T.BufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5]), 1), iS = new T.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]), 1); imp.side = T.DoubleSide;
    /* un lot : fiches déjà posées [{X,Y,Z (km, monde), h, l, t, an, re, genre, mur, toit, bas}] ; rend { murs, sol, paliers } */
    function lot(L, impression) {
      L.sort(function (a, b) { return b.g - a.g; }); var n = L.length, ox = 0, oz = 0, i, y0 = 1e9, y1 = -1e9; for (i = 0; i < n; i++) { ox += L[i].X / n; oz += L[i].Z / n; }
      var A = new Float32Array(n * 4), B = new Uint16Array(n * 8), R = 0, u8 = function (a, b) { return a | b << 8; };
      for (i = 0; i < n; i++) { var f = L[i]; A[i * 4] = f.X - ox; A[i * 4 + 1] = f.Y; A[i * 4 + 2] = f.Z - oz; A[i * 4 + 3] = f.h; R = Math.max(R, Math.hypot(f.X - ox, f.Z - oz) + (f.l + f.t) * .001); y0 = Math.min(y0, f.Y); y1 = Math.max(y1, f.Y + (f.h + f.re) * .001);
        B[i * 8] = Math.round(f.l * 20); B[i * 8 + 1] = Math.round(f.t * 20); B[i * 8 + 2] = Math.round(borne(f.bas, 0, 400) * 20); B[i * 8 + 3] = u8(Math.round(f.an / Math.PI * 256) & 255, borne(Math.round(f.re * 20), 0, 255));
        B[i * 8 + 4] = u8(f.mur[0], f.mur[1]); B[i * 8 + 5] = u8(f.mur[2], f.toit[0]); B[i * 8 + 6] = u8(f.toit[1], f.toit[2]); B[i * 8 + 7] = f.genre; }
      var a = new T.InstancedBufferAttribute(A, 4), b = new T.InstancedInterleavedBuffer(B, 8), rendre = function (q) { q.onUpload(function () { this.array = new this.array.constructor(0); }); }; rendre(a); rendre(b); // la page ne garde pas de copie
      var iD = new T.InterleavedBufferAttribute(b, 4, 0), iC = new T.InterleavedBufferAttribute(b, 4, 4), S = new T.Sphere(new T.Vector3(0, (y0 + y1) / 2, 0), Math.hypot(R, (y1 - y0) / 2) + .01), G = function (at, ix) { var g = new T.InstancedBufferGeometry(); for (var k in at) g.setAttribute(k, at[k]); g.setAttribute('iP', a); g.setAttribute('iD', iD); g.setAttribute('iC', iC); g.setIndex(ix); g.instanceCount = n; g.boundingSphere = S; return g; };
      var m = new T.Mesh(G({ position: F.position, aK: F.aK }, F.index), mat), s = impression ? new T.Mesh(G({ aS: aS }, iS), imp) : null; m.position.set(ox, 0, oz); m.name = 'horizon'; m.receiveShadow = true; if (s) { s.position.copy(m.position); s.name = 'horizon-ombre'; s.renderOrder = 1; }
      return { murs: m, sol: s, total: n, paliers: paliers(L.map(function (f) { return f.g; })), x: ox, z: oz, r: R, octets: A.byteLength + B.byteLength, liberer: function () { [m, s].forEach(function (q) { if (!q) return; if (q.parent) q.parent.remove(q); q.geometry.deleteAttribute('position'); q.geometry.deleteAttribute('aK'); q.geometry.deleteAttribute('aS'); q.geometry.setIndex(null); q.geometry.dispose(); }); } };
    }
    // la même forme pour la carte d'ombres
    var prof = new T.MeshBasicMaterial({ side: T.DoubleSide }); prof.onBeforeCompile = function (s) { s.vertexShader = 'attribute vec3 aK;attribute vec4 iP;attribute vec4 iD;attribute vec4 iC;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vec3 transformed=hP;'); }; prof.customProgramCacheKey = function () { return 'kwhorizon-ombre'; };
    return { lot: lot, matiere: mat, ombre: prof, imprimee: imp };
  }

  // ---------------------------------------------------------------- 5. la carte gardée
  /* o : { renderer, uniformes, taille, rayon (km), parImage : morceaux dessinés par image, jeteurs(x, z, rayon) → [{objet, matiere, bas}] } */
  function ombre(T, o) {
    var U = o.uniformes, ren = o.renderer, N = o.taille, R = o.rayon, H = R * 1.45 + 1.6, C = new T.OrthographicCamera(-R, R, R, -R, 0, 2 * H), sc = new T.Scene(), rien = new T.MeshBasicMaterial({ side: T.DoubleSide });
    sc.matrixWorldAutoUpdate = false; var biais = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), fond = null, cibles = [0, 1].map(function () { var t = new T.WebGLRenderTarget(N, N, { depthBuffer: true, format: T.RedFormat, generateMipmaps: false }); if (fond) t.texture = fond; else fond = t.texture; // la couleur ne sert pas : une seule pour les deux
      t.depthTexture = new T.DepthTexture(N, N, T.UnsignedShortType); t.depthTexture.compareFunction = T.LessEqualCompare; t.depthTexture.magFilter = t.depthTexture.minFilter = T.LinearFilter; ren.initRenderTarget(t); return t; }); // prêtes avant la première matière qui les lit
    var S = { file: null, n: 0, lue: 0, pos: null, soleil: '', clef: '', refaites: 0, M: new T.Matrix4(), t: -1e9, montee: 0 }, mailles = [];
    U.kwHt.value = cibles[0].depthTexture; U.kwHn.value.w = 2 * R / N;
    // la caméra du soleil est posée une fois pour toute la carte, même si l'oiseau avance pendant qu'on la dessine
    function commencer(x, y, z, soleil) { var k = cadrer({ soleil: soleil, x: x, y: y, z: z, rayon: R, taille: N }), c = k.centre; C.position.set(c[0] + k.w[0] * H, c[1] + k.w[1] * H, c[2] + k.w[2] * H); C.up.set(k.v[0], k.v[1], k.v[2]); C.lookAt(c[0], c[1], c[2]); C.updateMatrixWorld(); C.updateProjectionMatrix();
      S.M.copy(biais).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse); var e = S.M.elements; e[14] -= (k.point * .45 + .0004) / (2 * H); S.file = o.jeteurs(x, z, R * 1.15); S.n = 0; S.neuve = true; }
    function dessiner(nb) {
      var t = cibles[1 - S.lue], av = ren.getRenderTarget(), auto = ren.autoClear, om = ren.shadowMap.needsUpdate; ren.shadowMap.needsUpdate = false; ren.autoClear = false; ren.setRenderTarget(t); if (S.neuve) { ren.clear(); S.neuve = false; }
      var fin = Math.min(S.file.length, S.n + nb), q = 0; while (sc.children.length) sc.remove(sc.children[0]);
      for (; S.n < fin; S.n++, q++) { var j = S.file[S.n], src = j.objet; if (!src.geometry || !src.geometry.attributes.position) continue; var m = mailles[q] || (mailles[q] = new T.Mesh()); m.geometry = src.geometry; m.material = j.matiere || rien; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(src.matrixWorld); if (j.bas) m.matrixWorld.elements[13] -= j.bas; m.frustumCulled = !j.entier; sc.add(m); }
      if (sc.children.length) ren.render(sc, C); ren.setRenderTarget(av); ren.autoClear = auto; ren.shadowMap.needsUpdate = om;
      if (S.n >= S.file.length) { S.lue = 1 - S.lue; U.kwHt.value = cibles[S.lue].depthTexture; U.kwHm.value.copy(S.M); S.file = null; S.refaites++; }
    }
    return {
      /* à chaque image : x, y, z : centre voulu ; soleil : vers le soleil ; clef : change quand le décor change ; force 0..1 */
      maj: function (x, y, z, soleil, clef, force, t, tout) {
        if (force <= .001 && U.kwHa.value <= .001) return; U.kwHa.value = S.refaites ? force : 0;
        if (!S.file) { var s = soleil.map(function (v) { return v.toFixed(3); }).join(), loin = !S.pos || Math.hypot(x - S.pos[0], z - S.pos[2]) > R * .2 || Math.abs(y - S.pos[1]) > .5; if (!(loin || s !== S.soleil || clef !== S.clef && t - S.t > 1.2 || tout && clef !== S.clef)) return; S.pos = [x, y, z]; S.soleil = s; S.clef = clef; S.t = t; commencer(x, y, z, soleil); }
        dessiner(tout ? 1e9 : o.parImage || 8); if (S.refaites) U.kwHa.value = force; },
      etat: function () { return { refaites: S.refaites, points: N, rayon: R, enCours: S.file ? S.n + '/' + S.file.length : null, octets: N * N * 5 }; }, cibles: cibles,
      liberer: function () { cibles.forEach(function (t) { t.depthTexture.dispose(); t.dispose(); }); } };
  }

  var SAVOIR = { sujet: 'ville lointaine et ombres vues du ciel', version: '1.0', date: '2026-12-30', moduleNom: 'kwelafe-fx-horizon.js',
    resume: 'Les mêmes bâtiments de près et de loin (une fiche par bâtiment), une grande carte d\'ombres gardée, l\'ombre imprimée au-delà et l\'ombre des nuages. Premier jeu : Papang.', regles: [
    'Un bâtiment lointain se tire des mêmes données que sa version détaillée, jamais d\'un décor à part : même place, même toit, mêmes couleurs, et il ne disparaît que lorsque la version détaillée est posée.',
    'Une ombre lointaine ne se refait pas à chaque image : une carte gardée, refaite par morceaux dans une seconde carte puis échangée, calée sur ses propres points.',
    'Plus loin que la carte, l\'ombre d\'un bâtiment est un hexagone : son pied glissé dans le sens du soleil.',
    'Ne pas dessiner un bâtiment plus petit qu\'un point d\'écran : trier chaque quartier du plus grand au plus petit et couper la liste.',
    'À plusieurs kilomètres, la profondeur de l\'écran se trompe de plusieurs mètres : tirer les bâtiments d\'un rien vers l\'œil.'] };
  var api = { version: '1.0', TAILLE: TAILLE, rectangles: rectangles, ecrire: ecrire, lire: lire, grandeur: grandeur, paliers: paliers, nombre: nombre, cadrer: cadrer, uniformes: uniformes, NUAGE: NUAGE + 'uniform vec4 kwHs;\n' + JOUR, glsl: glsl, forme: forme, maisons: maisons, ombre: ombre, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  global.KwFX_HORIZON = api; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, api); } catch (e) { /* iakwfx absent */ } }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
