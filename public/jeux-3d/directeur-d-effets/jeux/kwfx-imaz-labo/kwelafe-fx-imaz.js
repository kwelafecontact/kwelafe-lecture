/*! KwFX Imaz vivan 1.0 (23 décembre 2026) : une image de La Réunion qui vit, avec la vraie lumière du lieu.
 *
 *  Première image : « Piton des Neiges. Vue prise de la Mare à Poule-d'Eau » (Salazie), dessinée par Antoine Roussin, gravée sur pierre
 *  par Charles Merme en 1851. Wellcome Collection 22706i, domaine public.
 *
 *  Deux parties, comme KwFX_LAVE, KwFX_HOULE et KwFX_OMBRES_ILE :
 *  1. le calcul (sans image, testable sous Node) : la vraie montagne posée derrière le dessin, sa lumière à chaque heure, la distance de
 *     chaque plan, les vagues que le vent lève sur une petite mare, l'altitude des nuages, ce qu'un pas de côté fait bouger ;
 *     et, pour les images de KWélafé, le découpage en plans et le remplissage de ce qu'un plan cachait ;
 *  2. le rendu (creer) : un seul dessin WebGL2, sans three.js. L'image d'origine n'est jamais repeinte : on l'éclaire.
 *
 *    const I = KwFX_IMAZ;
 *    const V = await I.creer({ canvas, scene: KwImazSalazie, dossier: 'img/' });
 *    V.regler({ mois: 6, jour: 21, heure: 16.5, vent: 12, brume: 0.4, pluie: 0, couleur: 0 });
 *    V.maj(dt); V.rendre();          // dans la boucle
 *    V.image(1600)                   // la même image, fixe, pour un livre
 *
 *  Demande KwFX_OMBRES_ILE (le soleil). Avec KwFX_NUIT, la Lune et les étoiles sont à leur vraie place. */
(function (global) {
  'use strict';
  var VERSION = '1.0', RAD = Math.PI / 180, G = 9.81;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function octets(b64) { if (typeof Buffer !== 'undefined' && Buffer.from) return new Uint8Array(Buffer.from(b64, 'base64')); var s = global.atob(b64), n = s.length, o = new Uint8Array(n), i; for (i = 0; i < n; i++) o[i] = s.charCodeAt(i); return o; }
  function mots(b64) { var o = octets(b64), r = new Float32Array(o.length >> 1), i; for (i = 0; i < r.length; i++) r[i] = o[2 * i] | (o[2 * i + 1] << 8); return r; }
  function astres() { var K = global.KwFX_OMBRES_ILE; if (!K && typeof require === 'function') { try { K = require('./kwelafe-fx-ombres-ile.js'); } catch (e) { K = null; } } K = K && K.soleil ? K : global.KwFX_OMBRES_ILE; return K; }

  /* ============ 1. La montagne derrière le dessin ============ */
  /* S : la scène fabriquée par outils/kwfx-imaz/decouper.py. Chaque point de la montagne gravée connaît sa distance, sa place sur l'île,
     son altitude et la pente du terrain qu'il montre. */
  function montagne(S) {
    if (S._montagne) return S._montagne;
    var M = S.montagne, R = S.relief, v = S.vue, d = mots(M.d), z = mots(R.z), n = R.n, i, j, k, f = v.focale, cap = v.cap * RAD, N = M.l * M.h; for (i = 0; i < z.length; i++) z[i] /= 10;
    var x = new Float32Array(N), y = new Float32Array(N), alt = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N), nz = new Float32Array(N), c0 = Math.sin(cap) * R.centre, c1 = Math.cos(cap) * R.centre;
    function bas(px, py) { px = borne(px, 0, n - 1.001); py = borne(py, 0, n - 1.001); var a = px | 0, b = py | 0, fx = px - a, fy = py - b, q = b * n + a; return (z[q] * (1 - fx) + z[q + 1] * fx) * (1 - fy) + (z[q + n] * (1 - fx) + z[q + n + 1] * fx) * fy; }
    for (j = 0; j < M.h; j++) for (i = 0; i < M.l; i++) {
      k = j * M.l + i; if (!d[k]) continue; var az = cap + Math.atan(((i + 0.5) / M.l * S.largeur - S.largeur / 2) / f), e = Math.sin(az) * d[k] - c0, nn = Math.cos(az) * d[k] - c1, px = e / R.pas + n / 2, py = -nn / R.pas + n / 2;
      x[k] = px; y[k] = py; alt[k] = bas(px, py); var gx = (bas(px + 0.8, py) - bas(px - 0.8, py)) / (1.6 * R.pas), gy = (bas(px, py + 0.8) - bas(px, py - 0.8)) / (1.6 * R.pas), l = 1 / Math.sqrt(gx * gx + gy * gy + 1); nx[k] = -gx * l; ny[k] = l; nz[k] = -gy * l;       /* x : est, y : haut, z : sud, comme le soleil de KwFX_OMBRES_ILE */
    }
    return (S._montagne = { l: M.l, h: M.h, y0: M.y0, y1: M.y1, distance: d, x: x, y: y, alt: alt, nx: nx, ny: ny, nz: nz, z: z, n: n, pas: R.pas, bas: bas });
  }
  /* la part de soleil de chaque point : l'angle entre la pente et le soleil, et l'ombre que les autres montagnes portent jusque-là (0 : ombre, 1 : plein soleil) */
  function eclairer(S, dir) {
    var M = montagne(S), N = M.l * M.h, r = new Float32Array(N), k, h = Math.hypot(dir[0], dir[2]) || 1e-6, ux = dir[0] / h, uy = dir[2] / h, t = dir[1] / h; if (dir[1] <= 0) return r;
    for (k = 0; k < N; k++) {
      if (!M.distance[k]) continue; var c = M.nx[k] * dir[0] + M.ny[k] * dir[1] + M.nz[k] * dir[2]; if (c <= 0) continue;
      var v = 1, s = 1.2, z0 = M.alt[k] + 6; while (s < 170) { var px = M.x[k] + ux * s, py = M.y[k] + uy * s; if (px < 0 || py < 0 || px > M.n - 1 || py > M.n - 1) break; var L = s * M.pas, m = (z0 + t * L - M.bas(px, py)) / (L * 0.0093 * 1.6 + 8); if (m < 1) { v = Math.min(v, lisse(-1, 1, m)); if (v <= 0) break; } if (z0 + t * L > 3100) break; s += Math.max(0.8, s * 0.05); }       /* 0,53° de large : l'ombre est floue au loin */
      r[k] = c * v;
    }
    return r;
  }
  /* corrélation de deux images là où le poids est non nul, une fois retirées leurs grandes nappes claires et sombres */
  function ressemble(A, B, l, h, garde) {
    function detail(P) { var o = new Float32Array(l * h), i, j, a, b, n, s; for (j = 0; j < h; j++) for (i = 0; i < l; i++) { if (!garde[j * l + i]) continue; n = s = 0; for (b = Math.max(0, j - 12); b <= Math.min(h - 1, j + 12); b += 3) for (a = Math.max(0, i - 24); a <= Math.min(l - 1, i + 24); a += 4) if (garde[b * l + a]) { n++; s += P[b * l + a]; } o[j * l + i] = P[j * l + i] - s / n; } return o; }
    var x = detail(A), y = detail(B), k, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0, n = 0; for (k = 0; k < l * h; k++) if (garde[k]) { n++; sx += x[k]; sy += y[k]; xx += x[k] * x[k]; yy += y[k] * y[k]; xy += x[k] * y[k]; }
    return (n * xy - sx * sy) / Math.sqrt(Math.max(1e-9, (n * xx - sx * sx) * (n * yy - sy * sy)));
  }
  /* à quelle heure les ombres du vrai relief ressemblent-elles le plus aux ombres gravées ? */
  function heureGravee(S, mois) {
    var K = astres(), M = montagne(S), E = octets(S.encre.v), g = new Uint8Array(E.length), k, r = [], h, best = null; for (k = 0; k < E.length; k++) g[k] = E[k] > 0 && M.distance[k] > 2500 ? 1 : 0;
    for (h = 6.5; h <= 17.5; h += 0.5) { var s = K.soleil({ mois: mois || 6, jour: 21, heure: h, lat: S.vue.lat, lon: S.vue.lon }), c = s.elevation > 1 ? ressemble(eclairer(S, s.direction), E, M.l, M.h, g) : 0; r.push({ heure: h, ressemblance: c }); if (!best || c > best.ressemblance) best = r[r.length - 1]; }
    return { heure: best.heure, ressemblance: best.ressemblance, toutes: r };
  }

  /* ============ 2. La lumière qui tombe sur le papier ============ */
  /* Ce que reçoit un point au soleil et un point à l'ombre, en couleurs. L'œil s'habitue : on garde les écarts, pas la force absolue. */
  function lumiere(q) {
    var K = astres(), s = K.soleil(q), L = s.lumiere, e = s.elevation, jour = lisse(-7, 3, e), soir = lisse(14, 1, e) * lisse(-8, -1, e), nuit = 1 - lisse(-9, 1, e), d = Math.min(1, L.directe / 100), i;
    var S = [d * L.couleur[0], d * L.couleur[1], d * L.couleur[2]], C = [0, 0, 0], bleu = [0.24, 0.29, 0.37], or = [0.3, 0.2, 0.17], n = [0.028, 0.042, 0.078]; for (i = 0; i < 3; i++) C[i] = bleu[i] * jour * (1 - soir * 0.55) + or[i] * soir * 0.55 + n[i] * nuit;
    var tot = 0.35 * (S[0] * 0.5 + C[0]) + 0.5 * (S[1] * 0.5 + C[1]) + 0.15 * (S[2] * 0.5 + C[2]);
    return { soleil: S, ciel: C, total: tot, expo: Math.pow(0.62 / Math.max(tot, 0.01), mix(0.72, 0.5, nuit)), elevation: e, azimut: s.azimut, direction: s.direction, jour: jour, soir: soir, nuit: nuit };
  }

  /* ============ 3. L'eau, le vent, les nuages, un pas de côté ============ */
  /* Une mare est petite : le vent n'a pas la place de lever de grosses vagues (croissance limitée par la longueur d'eau, relations JONSWAP).
     vent en km/h, course en mètres. Rend hauteur (m), période (s), longueur (m) et pente moyenne. */
  function clapot(vent, course) { var U = Math.max(0.3, vent / 3.6), F = G * (course || 180) / (U * U), H = 0.0016 * Math.sqrt(F) * U * U / G, T = 0.286 * Math.pow(F, 1 / 3) * U / G, L = G * T * T / (2 * Math.PI); return { hauteur: H, periode: T, longueur: L, pente: vent < 1 ? 0.004 : Math.PI * H / L * lisse(0, 8, vent) + 0.004 }; }
  /* la vitesse d'un rond dans l'eau : pesanteur et peau de l'eau ensemble (longueur d'onde en mètres). Aucun ne va moins vite que 23 cm/s. */
  function rond(l) { var k = 2 * Math.PI / l; return Math.sqrt(G / k + 0.0728 / 998 * k); }
  /* ce qu'on voit glisser quand on fait un pas de côté (en points de l'image) : le proche bouge, la montagne non */
  function glisse(S, pas, distance) { return S.vue.focale * pas / distance; }
  /* à quelle distance est l'eau sous un point de l'image : l'œil est à « oeil » mètres au-dessus de la mare */
  function surEau(S, y) { var o = S.oeil || 4, h = S.niveau || S.rive - o * S.vue.focale / (S.course || 150); return o * S.vue.focale / Math.max(1, y - h); }
  /* où tombe dans l'image une direction du ciel (azimut et hauteur en degrés) ; null si c'est derrière nous */
  function projeter(S, az, el) { var a = ((az - S.vue.cap + 540) % 360 - 180) * RAD; if (Math.abs(a) > 1.3) return null; return { x: S.largeur / 2 + Math.tan(a) * S.vue.focale, y: S.vue.horizon - Math.tan(el * RAD) / Math.cos(a) * S.vue.focale * S.vue.echelle }; }
  /* le bas des nuages dans un cirque au fil du jour : dégagé au lever, ils montent des pentes en fin de matinée et se défont le soir. REPÈRE : une journée ordinaire, pas une prévision. */
  function nuages(h) { var p = lisse(8.5, 13, h) * (1 - 0.75 * lisse(15.5, 18, h)) * (1 - lisse(18, 21, h)); return { part: 0.08 + 0.62 * p, bas: mix(2900, 1950, p) }; }
  /* un arbre plie comme une tige : la force du vent va comme le carré de sa vitesse, et il revient à son rythme à lui (période en secondes selon la hauteur, repère) */
  function plier(vent, t, haut, phase) { var U = vent / 3.6, F = Math.min(1, U * U / 160), T = 1.1 + (haut || 12) * 0.17, r = 0.62 + 0.38 * Math.sin(t * 0.37 + (phase || 0)) * Math.sin(t * 0.23 + 1.7 * (phase || 0)); return F * r * (0.72 + 0.28 * Math.sin(2 * Math.PI * t / T + (phase || 0))); }

  /* ============ 4. Tes propres images : les plans et ce qu'ils cachaient ============ */
  /* remplir les trous par les bords, du plus gros au plus fin (pyramide). rgb : 0 à 255, poids : 0 ou 1. */
  function remplir(rgb, poids, l, h) {
    var N = [], c = new Float32Array(l * h * 3), p = new Float32Array(l * h), i, j, k, n; for (i = 0; i < l * h; i++) { p[i] = poids[i]; for (k = 0; k < 3; k++) c[i * 3 + k] = rgb[i * 3 + k] * poids[i]; } N.push({ c: c, p: p, l: l, h: h });
    while (N[N.length - 1].l > 1 || N[N.length - 1].h > 1) { var A = N[N.length - 1], L = Math.max(1, (A.l + 1) >> 1), H = Math.max(1, (A.h + 1) >> 1), B = { c: new Float32Array(L * H * 3), p: new Float32Array(L * H), l: L, h: H }; for (j = 0; j < A.h; j++) for (i = 0; i < A.l; i++) { n = (j >> 1) * L + (i >> 1); var m = j * A.l + i; B.p[n] += A.p[m] / 4; for (k = 0; k < 3; k++) B.c[n * 3 + k] += A.c[m * 3 + k] / 4; } N.push(B); }
    var T = N[N.length - 1], q = new Float32Array(3); for (k = 0; k < 3; k++) q[k] = T.p[0] > 0 ? T.c[k] / T.p[0] : 128; var pl = 1, ph = 1;
    for (n = N.length - 2; n >= 0; n--) { var C = N[n], o = new Float32Array(C.l * C.h * 3); for (j = 0; j < C.h; j++) for (i = 0; i < C.l; i++) { var fx = borne((i + 0.5) / 2 - 0.5, 0, pl - 1), fy = borne((j + 0.5) / 2 - 0.5, 0, ph - 1), x = fx | 0, y = fy | 0, x1 = Math.min(pl - 1, x + 1), y1 = Math.min(ph - 1, y + 1), a = Math.min(1, C.p[j * C.l + i]); fx -= x; fy -= y; for (k = 0; k < 3; k++) { var u = (q[(y * pl + x) * 3 + k] * (1 - fx) + q[(y * pl + x1) * 3 + k] * fx) * (1 - fy) + (q[(y1 * pl + x) * 3 + k] * (1 - fx) + q[(y1 * pl + x1) * 3 + k] * fx) * fy; o[(j * C.l + i) * 3 + k] = a > 0 ? C.c[(j * C.l + i) * 3 + k] / C.p[j * C.l + i] * a + u * (1 - a) : u; } } q = o; pl = C.l; ph = C.h; }
    return q;
  }
  function flou(a, l, h, r) { var t = new Float32Array(a.length), o = new Float32Array(a.length), i, j, s, n = 2 * r + 1; for (j = 0; j < h; j++) { s = 0; for (i = -r; i <= r; i++) s += a[j * l + borne(i, 0, l - 1)]; for (i = 0; i < l; i++) { t[j * l + i] = s / n; s += a[j * l + Math.min(l - 1, i + r + 1)] - a[j * l + Math.max(0, i - r)]; } } for (i = 0; i < l; i++) { s = 0; for (j = -r; j <= r; j++) s += t[borne(j, 0, h - 1) * l + i]; for (j = 0; j < h; j++) { o[j * l + i] = s / n; s += t[Math.min(h - 1, j + r + 1) * l + i] - t[Math.max(0, j - r) * l + i]; } } return o; }
  /* le bord du doigt est grossier : on le cale sur les vrais contours de l'image (filtre guidé, He, Sun et Tang 2010) */
  function affiner(gris, m, l, h, r, eps) { var n = l * h, i, Ig = flou(gris, l, h, r), Pm = flou(m, l, h, r), II = new Float32Array(n), IP = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n); for (i = 0; i < n; i++) { II[i] = gris[i] * gris[i]; IP[i] = gris[i] * m[i]; } II = flou(II, l, h, r); IP = flou(IP, l, h, r); for (i = 0; i < n; i++) { a[i] = (IP[i] - Ig[i] * Pm[i]) / (II[i] - Ig[i] * Ig[i] + eps); b[i] = Pm[i] - a[i] * Ig[i]; } a = flou(a, l, h, r); b = flou(b, l, h, r); var o = new Float32Array(n); for (i = 0; i < n; i++) o[i] = borne(((a[i] * gris[i] + b[i]) - 0.5) * 1.7 + 0.5, 0, 1); return o; }
  /* zones : un octet par point (0 ciel, 1 loin, 2 eau, 3 proche). Rend quatre images pleines et trois transparences. */
  function plans(rgba, l, h, zones) {
    var n = l * h, rgb = new Float32Array(n * 3), gris = new Float32Array(n), i, k, z, R = { l: l, h: h, images: [], parts: [] }; for (i = 0; i < n; i++) { for (k = 0; k < 3; k++) rgb[i * 3 + k] = rgba[i * 4 + k]; gris[i] = (rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11) / 255; }
    var rayon = Math.max(3, Math.round(l / 160)); for (z = 0; z < 4; z++) { var m = new Float32Array(n), compte = 0; for (i = 0; i < n; i++) if (zones[i] === z) { m[i] = 1; compte++; } var fin = compte ? affiner(gris, m, l, h, rayon, 2e-3) : m, sur = flou(m, l, h, 2), g = new Float32Array(n); for (i = 0; i < n; i++) g[i] = sur[i] > 0.999 && fin[i] > 0.6 ? 1 : 0; R.parts.push(fin); R.images.push(remplir(rgb, compte ? g : new Float32Array(n).fill(1), l, h)); } return R;
  }
  var CALCUL = { montagne: montagne, eclairer: eclairer, heureGravee: heureGravee, ressemble: ressemble, lumiere: lumiere, clapot: clapot, rond: rond, glisse: glisse, surEau: surEau, projeter: projeter, nuages: nuages, plier: plier, remplir: remplir, affiner: affiner, plans: plans };

  /* ============ 5. Le rendu ============ */
  var SOMMET = '#version 300 es\nin vec2 a;out vec2 vU;void main(){vU=a*.5+.5;vU.y=1.-vU.y;gl_Position=vec4(a,0.,1.);}';
  var FRAG = ['#version 300 es', 'precision highp float;precision highp sampler2D;in vec2 vU;out vec4 oC;',
    'uniform sampler2D tCiel,tMont,tCol,tEau,tPres,tMasq,tDist,tOis,tCarte,tAstres,tFeuille;',
    'uniform vec2 uTaille,uPas,uPx,uCadre0,uCadreL;uniform vec4 uVue,uBande;uniform float uT,uFoc,uRive,uNiv,uOeil,uVent,uPli,uPluie,uBrume,uPart,uBas,uNuit,uSoir,uJour,uCouleur,uVu,uFeuille,uDCol,uDMont,uQ,uAlt0,uMouille;',
    'uniform vec3 uS,uC,uS0,uC0,uLune;uniform vec4 uOis[6],uOis2[6],uRonds[8];uniform vec4 uOnde[5];',
    'float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*31.7);}',
    'float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float s=0.,a=.5;int n=uQ>1.5?5:uQ>.5?4:3;for(int i=0;i<5;i++){if(i>=n)break;s+=a*bruit(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s/(1.-a*2.);}',
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}float gris(vec3 c){return dot(c,vec3(.3,.59,.11));}',
    'vec2 pc(vec2 p){return p/uTaille;}',
    /* la lumière d'aujourd'hui divisée par celle de la gravure : à l'heure de la gravure, on retrouve exactement l'image d'origine */
    'vec3 jourSur(float l,float l0){return clamp((uC+uS*l)/(uC0+uS0*l0),vec3(.012),vec3(3.));}',
    /* les traits de crayon gras : un grain qui ne bouge pas avec le nuage, comme si on l'avait dessiné sur la pierre */
    'float crayon(vec2 p){return bruit(p*.62)*.55+bruit(p*.27+7.)*.45;}',
    'vec3 blancGratte(vec3 c,float k,vec2 p,vec3 teinte){float g=smoothstep(1.02-k*1.12,1.22-k*1.12,crayon(p)*.55+.42);return mix(c,teinte,clamp(k*.62+g*k*.38,0.,1.));}',
    'vec3 lavis(vec3 c,vec3 t,vec2 p){float n=fbm(p*.0045+3.)*.7+fbm(p*.03)*.3;vec3 d=pow(c,vec3(.8))*1.06;return mix(c,d*mix(t,vec3(1.),(n-.5)*.55+.08),uCouleur);}',
    'void main(){',
    ' vec2 f=mix(uVue.xy,uVue.zw,vU);vec2 p=(f-uCadre0);', /* f : dans la feuille, p : dans le cadre, en points de la gravure */
    ' vec2 ce0=vec2(uTaille.x*.5-14.,uTaille.y*.5-9.);vec2 q=abs(p-ce0)-ce0+vec2(8.,7.)+215.;float bord=length(max(q,0.))+min(max(q.x,q.y),0.)-215.;vec2 dh=min(p,uTaille-p);float dedans=uFeuille>.5?1.-smoothstep(-3.,2.,bord):step(0.,min(dh.x,dh.y));',
    ' vec2 fe=min(f,uCadreL-f);float hors=-min(fe.x,fe.y);vec3 table=vec3(.165,.140,.112)*(1.-.55*exp(-max(hors,0.)/70.));vec3 papier=uFeuille>.5&&hors<0.?texture(tFeuille,f/uCadreL).rgb:table;if(dedans<.002){oC=vec4(papier,1.);return;}',
    /* --- le ciel */
    ' vec2 u=pc(p);float haut=1.-clamp(p.y/(uRive*.62),0.,1.);vec3 c=lin(texture(tCiel,u).rgb);c=lavis(c,mix(vec3(1.,.96,.88),vec3(.5,.74,.95),smoothstep(-.15,.95,haut)),p);',
    ' vec3 fondCiel=(uC*1.35+uS*.42)/(uC0*1.35+uS0*.42);fondCiel*=mix(vec3(1.),mix(vec3(1.28,.86,.52),vec3(.72,.68,.86),smoothstep(0.,.8,haut)),uSoir);fondCiel*=mix(1.,mix(.95,.42,haut),uNuit);c*=fondCiel;',
    ' vec4 as=texture(tAstres,u);c+=as.rgb*as.a*uNuit*(1.-uPart*.8)*(.75+.25*sin(uT*3.+hh(floor(p/6.))*40.));',
    ' vec2 nv=vec2(uT*(.006+uVent*.0011),uT*.003);float nb=fbm(vec2(p.x*.0011,p.y*.0030)-nv);float nua=smoothstep(.62-uPart*.36,.86-uPart*.30,nb)*uPart;nua=max(nua,smoothstep(.72,.42,haut)*smoothstep(.40,.74,uPart)*(.55+.45*nb));vec3 lumN=lin(vec3(.955,.925,.885))*mix(fondCiel,jourSur(.75*uVu,.75),.55);',
    ' float ventre=smoothstep(.0,.16,fbm(vec2(p.x*.0011,(p.y+90.)*.0030)-nv)-nb+.05);c=blancGratte(c,nua*.9,p,lumN*mix(1.,.72,ventre*nua)*(1.-.42*uPluie));',
    /* --- la haute montagne : chaque point connaît sa distance, son altitude et sa part de soleil */
    ' vec2 pm=p+uPas*uFoc/uDMont;vec3 mq=texture(tMasq,pc(pm)).rgb;if(mq.r>.003){vec2 uc=vec2(pm.x/uTaille.x,(pm.y-uBande.x)/(uBande.y-uBande.x));vec4 k=texture(tCarte,uc);vec3 m=lin(texture(tMont,pc(pm)).rgb);m=lavis(m,mix(vec3(.50,.70,.92),vec3(.66,.88,.58),smoothstep(uRive*.42,uRive*.62,p.y)),p);',
    '  vec3 r=jourSur(mix(1.,k.r,uBande.z),mix(1.,k.g,uBande.z));m*=mix(r,vec3(gris(r)),.15);float alt=k.b*3200.,d=k.a*10000.;',
    '  float voile=1.-exp(-d*(.00016*uBrume+.00030*uPluie));m=mix(m,lin(vec3(.86,.835,.79))*fondCiel*mix(1.,.8,uPluie)*(1.-.45*uSoir)*(1.-.35*uNuit),voile*uBande.z);',
    '  float nm=fbm(vec2(p.x*.0021,p.y*.0040)-nv*2.2);float coiffe=smoothstep(uBas-260.,uBas+240.,alt+(nm-.5)*2600.)*smoothstep(.02,.35,uPart)*uBande.z;m=blancGratte(m,coiffe*min(.9,uPart*1.1),p,lumN*mix(.86,1.06,nm)*(1.-.42*uPluie));c=mix(c,m,mq.r);}',
    /* --- la colline et l'autre rive */
    ' vec2 ph=p+uPas*uFoc/uDCol;vec3 mh=texture(tMasq,pc(ph)).rgb;float ligne=uRive+uPas.y*0.;if(mh.g>.003){vec3 m=lin(texture(tCol,pc(ph)).rgb);float g=gris(m);m=lavis(m,mix(vec3(.46,.70,.30),vec3(1.05,.93,.70),smoothstep(.12,.52,g)),p);m*=jourSur(uVu,1.);',
    '  float voile=1.-exp(-uDCol*(.0011*uBrume+.0013*uPluie));m=mix(m,lin(vec3(.86,.835,.79))*fondCiel,voile);c=mix(c,m,mh.g);}',
    /* --- la mare : le vent plie le reflet gravé */
    ' vec4 ea=vec4(0.);if(p.y>uRive-3.){float d=uOeil*uFoc/max(p.y-uNiv,1.);vec2 pe=p+vec2(uPas.x*uFoc/d,0.);vec2 w=vec2((pe.x-uTaille.x*.5)*d/uFoc,d);float pas=d*d/(uOeil*uFoc)*uPx.x;vec2 s=vec2(0.);',
    '  for(int i=0;i<5;i++){vec4 o=uOnde[i];float ff=exp(-pow(o.z*pas*.55,2.));float a=dot(w,o.xy)*o.z-uT*o.w;s+=o.xy*cos(a+bruit(w*.35+float(i)*9.)*5.)*ff;}s*=uOnde[0].w>0.?uVent:0.;s*=.55+.9*bruit(w*vec2(.05,.09)-uT*.05);',
    '  for(int i=0;i<8;i++){vec4 o=uRonds[i];if(o.w<=0.)continue;vec2 e=w-o.xy;float r=length(e),age=o.z,front=age*.32;float env=smoothstep(front+.12,front-.05,r)*smoothstep(front-1.1-age*.12,front-.1,r)*exp(-age*.55)*o.w;s+=e/max(r,.02)*cos((r-front)*26.)*env*.34;}',
    '  for(int i=0;i<3;i++){vec4 o=uOis[i];if(uOis2[i].w<.5)continue;float dd=uOeil*uFoc/max(o.y-uNiv,1.);vec2 b=vec2((o.x-uTaille.x*.5)*dd/uFoc,dd);vec2 e=w-b;e.x*=-sign(uOis2[i].x);if(e.x>0.&&e.x<5.){float v=abs(e.y)-e.x*.34;s.y+=exp(-v*v*70.)*exp(-e.x*.7)*.20*uOis2[i].z*sin(e.x*15.-uT*3.);}}',
    '  if(uPluie>.01){for(int j=0;j<2;j++){vec2 g=w*(j==0?2.2:3.7)+float(j)*7.3;vec2 ci=floor(g);float ph2=hh(ci),tt=uT*(.9+ph2*.5)+ph2*13.;float n=floor(tt);tt-=n;vec2 ce=fract(g)-.5-(vec2(hh(ci+n),hh(ci-n))-.5)*.5;float r=length(ce);float on=step(hh(ci+n*3.1),uPluie*.9);s+=on*ce/max(r,.03)*exp(-pow((r-tt*.42)*16.,2.))*(1.-tt)*.30*exp(-pas*5.);}}',
    '  vec2 dep=clamp(vec2(s.x*.30,s.y)*uFoc*.10,vec2(-70.),vec2(70.));vec2 uE=pe+dep;uE.y=max(uE.y,uRive-1.);ea=texture(tEau,pc(uE));vec3 e=lin(ea.rgb);e=lavis(e,vec3(.56,.80,.90),p);',
    '  float rel=clamp(1.+s.y*2.1-abs(s.x)*.4,.45,1.75);e*=rel;e*=mix(fondCiel,jourSur(.7*uVu,.7),.45);e+=uLune*pow(clamp(1.-abs(p.x+dep.x*3.-uLune.r*0.-uBande.w)/260.,0.,1.),3.)*(.18+max(s.y,0.)*2.)*step(0.,uBande.w);',
    '  e=mix(e,lin(vec3(.86,.835,.79))*fondCiel*mix(1.,.8,uPluie),1.-exp(-d*(.0011*uBrume+.0030*uPluie)));float a=ea.a*smoothstep(uRive-1.5,uRive+1.5,p.y);c=mix(c,e,a);ea.a=a;}',
    /* --- la brume du matin, posée sur l'eau et contre la colline */
    ' if(uBrume>.01){float b=fbm(vec2(p.x*.0014+uT*(.010+uVent*.05),p.y*.0052-uT*.004));float bande=exp(-pow((p.y-uRive+uBrume*70.)/(120.+uBrume*300.),2.));c=blancGratte(c,clamp(bande*uBrume*smoothstep(.26,.70,b)*1.25,0.,.93),p,lin(vec3(.93,.905,.865))*mix(fondCiel,jourSur(.6*uVu,.75),.5));}',
    /* --- les oiseaux */
    ' for(int i=0;i<6;i++){vec4 o=uOis[i],o2=uOis2[i];if(o2.w<.5)continue;vec2 e=(p-o.xy)/vec2(o2.x,o2.y);vec2 t=e/o.zw+.5;if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)continue;vec4 k=texture(tOis,vec2((float(i)*80.+t.x*o.z)/480.,t.y*o.w/80.));c=mix(c,lin(k.rgb)*jourSur(.6*uVu,.6),k.a);}',
    /* --- la végétation proche : elle plie, et ses feuilles claires sont celles que le soleil touche */
    ' float dp=texture(tDist,u).r*51.;vec2 pp=p+uPas*uFoc/max(dp,4.);float pl=texture(tMasq,pc(pp)).b;float ph3=pp.x*.0021+pp.y*.0008;pp.x-=pl*(uPli*(70.+16.*sin(uT*1.7+ph3*3.))+uVent*0.);pp.x=pp.x<14.?28.-pp.x:pp.x>uTaille.x-46.&&uFeuille>.5?2.*(uTaille.x-46.)-pp.x:pp.x;pp+=(vec2(bruit(pp*.021+uT*1.9),bruit(pp*.021+31.-uT*1.6))-.5)*pl*uPli*26.;',
    ' vec4 v=texture(tPres,pc(pp));if(v.a>.003){vec3 m=lin(v.rgb);float l=smoothstep(.05,.62,gris(textureLod(tPres,pc(pp),4.).rgb));float g=gris(m);float roche=1.-smoothstep(.55,1.,length((u-vec2(.665,.865))/vec2(.17,.10)));m=lavis(m,mix(mix(vec3(.42,.66,.22),vec3(1.05,1.08,.50),smoothstep(.03,.34,g)),vec3(.92,.80,.64),roche*.8),p);',
    '  m*=jourSur(l*uVu,l);m*=mix(1.,.80,uMouille);m=mix(m,lin(vec3(.86,.835,.79))*fondCiel,(1.-exp(-dp*(.010*uBrume+.006*uPluie))));c=mix(c,m,v.a);}',
    /* --- la pluie : des traits fins grattés dans l'encre */
    ' if(uPluie>.01){float tr=0.;for(int j=0;j<3;j++){float z=1.+float(j)*.8;float la=max(9.,uPx.x*4.5);vec2 r=p/vec2(la,300.)*z;r.x+=p.y/la*z*(.05+uVent*.55);r.y+=hh(vec2(floor(r.x),float(j)*3.))*9.-uT*(5.6-float(j));vec2 i=floor(r);float n=hh(i+float(j)*57.);r.x+=n*.6;vec2 fr=fract(r);tr+=step(1.-uPluie*.34,hh(floor(r)+float(j)*31.))*smoothstep(.5,.06,abs(fr.x-.5))*smoothstep(0.,.25,fr.y)*smoothstep(1.,.55,fr.y)*(.60-.15*float(j));}c=mix(c,lin(vec3(.90,.88,.85))*fondCiel*.9,clamp(tr,0.,.75)*.62);c*=1.-.16*uPluie;}',
    ' vec3 o=pow(max(c,0.),vec3(1./2.2));o=mix(o,1.-exp(-(o-.92)*7.)*.08,step(.92,o));oC=vec4(mix(papier,o,dedans),1.);}'].join('\n');

  function param(n) { try { var m = new RegExp('[?&]' + n + '=([^&]*)').exec((global.location && global.location.search) || ''); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function lireImage(src) { return new Promise(function (ok, ko) { var i = new global.Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('image introuvable : ' + src)); }; i.src = src; }); }
  /* o : { canvas, scene, dossier, qualite: 0 à 2 }. scene : KwImazSalazie, ou ce que rend I.sceneDe(image, zones) */
  function creer(o) {
    if (param('imaz') === '0') return Promise.resolve(null);
    var S = o.scene, cv = o.canvas, gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) return Promise.resolve(null);
    var dos = o.dossier || 'img/', noms = ['ciel', 'montagne', 'colline', 'eau', 'proche', 'masques', 'distances', 'oiseaux', 'feuille'], ext = { distances: '.png' };
    return (S.toiles ? Promise.resolve(S.toiles) : Promise.all(noms.map(function (n) { return lireImage(dos + n + (ext[n] || '.webp')); }))).then(function (im) { return monter(o, S, cv, gl, im); });
  }
  function monter(o, S, cv, gl, im) {
    /* une ombre plus fine que le dessin ne s'enlève pas de la gravure, elle y ferait un éclat : la lumière de départ et celle du moment sont adoucies pareil */
    function adoucir(a, l, h) { var r = Float32Array.from(a), q = new Float32Array(r.length), pp, x, y, d, n, v; for (pp = 0; pp < 2; pp++) { for (y = 0; y < h; y++) for (x = 0; x < l; x++) { for (v = n = 0, d = -2; d <= 2; d++) if (x + d >= 0 && x + d < l) { v += r[y * l + x + d]; n++; } q[y * l + x] = v / n; } for (y = 0; y < h; y++) for (x = 0; x < l; x++) { for (v = n = 0, d = -1; d <= 1; d++) if (y + d >= 0 && y + d < h) { v += q[(y + d) * l + x]; n++; } r[y * l + x] = v / n; } } return r; }
    var P, U = {}, T = [], A, taille = [1, 1], V, E = { mois: 6, jour: 21, heure: 8.5, vent: 8, pluie: 0, brume: 0, nuages: null, couleur: 0, pas: [0, 0], feuille: S.feuille ? 1 : 0, animaux: 1 }, t = 0, ronds = [], carte, cle = '', L0, L, ME = S.montagne ? montagne(S) : null, l0 = null, mouille = 0, lune = null, perdu = false, ventVu = 8, dernierPli = 0, q = o.qualite == null ? 2 : o.qualite, noms = ['tCiel', 'tMont', 'tCol', 'tEau', 'tPres', 'tMasq', 'tDist', 'tOis', 'tFeuille', 'tCarte', 'tAstres'];
    var gravure = S.montagne ? { mois: 6, jour: 21, heure: 8.5 } : { mois: 6, jour: 21, heure: 10 }, ou = S.vue || {};
    function compiler(g, s) { var h = gl.createShader(g); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('KwFX_IMAZ : ' + gl.getShaderInfoLog(h)); return h; }
    function toile(i, src, brut) { var x = T[i] || (T[i] = gl.createTexture()); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); if (brut) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, brut[0], brut[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, brut[2]); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); var mip = !brut && i !== 7 && i !== 10; if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    function preparer() {
      T = []; U = {}; P = gl.createProgram(); gl.attachShader(P, compiler(gl.VERTEX_SHADER, SOMMET)); gl.attachShader(P, compiler(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('KwFX_IMAZ : ' + gl.getProgramInfoLog(P)); gl.useProgram(P);
      A = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, A); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      im.forEach(function (x, i) { toile(i, x); }); noms.forEach(function (n, i) { gl.uniform1i(gl.getUniformLocation(P, n), i); }); cle = ''; toile(10, null, [1, 1, new Uint8Array(4)]);
    }
    function u(n) { return n in U ? U[n] : (U[n] = gl.getUniformLocation(P, n)); }
    function f1(n, v) { gl.uniform1f(u(n), v); } function f3(n, v) { gl.uniform3f(u(n), v[0], v[1], v[2]); }
    function lieu(q) { return { mois: q.mois, jour: q.jour, heure: q.heure, lat: ou.lat, lon: ou.lon }; }
    L0 = lumiere(lieu(gravure)); var dir0 = L0.direction;
    /* le ciel de ce soir-là : les vraies étoiles et la vraie Lune, à leur place derrière la crête */
    function nuit() {
      lune = null; var N = global.KwFX_NUIT, d = E.annee || 2026, x = global.document && L.nuit > 0.02 && S.montagne && N && N.ciel ? global.document.createElement('canvas') : null; if (!x) { toile(10, null, [1, 1, new Uint8Array(4)]); return; }
      x.width = 1536; x.height = Math.round(1536 * S.hauteur / S.largeur); var g = x.getContext('2d'), k = x.width / S.largeur, C; g.fillStyle = '#000'; g.fillRect(0, 0, x.width, x.height); try { C = N.ciel({ date: new Date(Date.UTC(d, E.mois - 1, E.jour) + (E.heure - 4) * 36e5), lat: ou.lat, lon: ou.lon, pollution: 1 }); } catch (e) { V && (V.ennui = String(e)); return; }
      for (var i = 0; i < 5080; i++) { var Et = N.etoiles(), Mt = C.matrice; if (i >= Et.n) break; var vx = Et.vec[i * 3], vy = Et.vec[i * 3 + 1], vz = Et.vec[i * 3 + 2], e0 = Mt[0] * vx + Mt[1] * vy + Mt[2] * vz, e1 = Mt[3] * vx + Mt[4] * vy + Mt[5] * vz, e2 = Mt[6] * vx + Mt[7] * vy + Mt[8] * vz, s = { mag: Et.mag[i], hauteur: Math.asin(borne(e1, -1, 1)) / RAD, azimut: (Math.atan2(e0, -e2) / RAD + 360) % 360 }; if (s.hauteur < 1) continue; var p = projeter(S, s.azimut, s.hauteur); if (!p || p.x < 0 || p.x > S.largeur || p.y < 0) continue; var m = borne((6.6 - s.mag) / 7, 0.05, 1), r = 0.8 + m * m * 3; g.fillStyle = 'rgba(255,248,232,' + (0.35 + m * 0.65) + ')'; g.beginPath(); g.arc(p.x * k, p.y * k, r, 0, 7); g.fill(); }
      if (C.lune && C.lune.hauteur > 0) { var a = projeter(S, C.lune.azimut, C.lune.hauteur), w = C.lune.fraction; lune = { hauteur: C.lune.hauteur, azimut: C.lune.azimut, part: w == null ? 0.5 : w, x: a ? a.x : -1 }; if (a && a.y > 0 && a.x > -100 && a.x < S.largeur + 100) { var R = 13, h = g.createRadialGradient(a.x * k, a.y * k, R, a.x * k, a.y * k, R * 7); h.addColorStop(0, 'rgba(255,240,205,' + 0.42 * lune.part + ')'); h.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = h; g.fillRect(0, 0, x.width, x.height); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(a.x * k, a.y * k, R, 0, 7); g.fill(); } }
      toile(10, x);
    }
    function eclaire() {
      var c = [E.mois, E.jour, Math.round(E.heure * 20), E.annee].join(); if (c === cle) return; cle = c; L = lumiere(lieu(E)); nuit(); var K = global.KwFX_NUIT, l, k, dir = L.direction;
      if (lune && lune.hauteur > 2 && L.nuit > 0.5) { var ce = Math.cos(lune.hauteur * RAD), F = 0.10 * lune.part; dir = [Math.sin(lune.azimut * RAD) * ce, Math.sin(lune.hauteur * RAD), -Math.cos(lune.azimut * RAD) * ce]; L.soleil = [0.62 * F, 0.74 * F, F]; L.total += F * 0.35; L.expo = Math.pow(0.62 / L.total, 0.62); L.lune = true; }
      if (ME) { if (!l0) l0 = adoucir(eclairer(S, dir0), ME.l, ME.h); l = adoucir(eclairer(S, dir), ME.l, ME.h); /* Roussin n'a gravé qu'une petite part des ombres calculées : loin de l'heure de départ on n'enlève que celle-là, sinon une ombre absente du dessin ferait une fausse lueur */ var part0 = mix(0.15, 1, lisse(0.8, 0.999, dir[0] * dir0[0] + dir[1] * dir0[1] + dir[2] * dir0[2])), moy0 = 0, nb0 = 0; for (k = 0; k < l0.length; k++) if (ME.distance[k] > 2500) { moy0 += l0[k]; nb0++; } moy0 /= nb0 || 1; if (!carte) carte = new Uint8Array(ME.l * ME.h * 4); for (k = 0; k < l.length; k++) { carte[k * 4] = l[k] * 255; carte[k * 4 + 1] = (moy0 + (l0[k] - moy0) * part0) * 255; carte[k * 4 + 2] = Math.min(255, ME.alt[k] / 3200 * 255); carte[k * 4 + 3] = Math.min(255, ME.distance[k] / 10000 * 255); } for (var ii = 0; ii < ME.l; ii++) { var hau = -1, der = 0, jj, c0, c1; for (jj = 0; jj < ME.h; jj++) { c0 = (jj * ME.l + ii); if (ME.distance[c0] > 200) { if (hau < 0) hau = jj; der = jj; } } for (jj = 0; jj < ME.h; jj++) if (hau >= 0 && (jj < hau || jj > der)) { c0 = (jj * ME.l + ii) * 4; c1 = ((jj < hau ? hau : der) * ME.l + ii) * 4; for (var kk = 0; kk < 4; kk++) carte[c0 + kk] = carte[c1 + kk]; } } toile(9, null, [ME.l, ME.h, carte]); } else toile(9, null, [1, 1, new Uint8Array([255, 255, 60, 10])]);
      L.vu = lisse(ou.cap ? 7 : 2, ou.cap ? 17 : 9, L.lune ? lune.hauteur : L.elevation);       /* au fond du cirque, les remparts cachent le soleil bas */
    }
    function oiseaux() {
      var a = new Float32Array(24), b = new Float32Array(24), B = S.oiseaux || [], i; for (i = 0; i < 6; i++) { if (!B[i]) continue; var o2 = B[i], cx = o2.x + o2.l / 2, cy = o2.y + o2.h / 2, sx = 1, sy = 1, vit = 0, on = E.animaux && t > 0 ? 1 : 0;
        if (on) { if (o2.genre === 'nage') { var w = 0.055 + i * 0.011, ph = t * w + i * 1.9, am = [90, 70, 95][i % 3]; cx += (Math.sin(ph) - Math.sin(i * 1.9)) * am + [-90, 10, 60][i] * lisse(0, 12, t); cy += Math.sin(ph * 0.7) * 10; vit = Math.cos(ph); sx = (vit > 0 ? -1 : 1) * lisse(0, 0.12, Math.abs(vit)) || 0.02; if (Math.abs(sx) < 0.25) sx = 0.25 * (vit > 0 ? -1 : 1); cy += Math.sin(t * 1.9 + i) * 1.6 * (0.4 + E.vent * 0.03); sx *= -DESSIN[i]; }
          else { var tv = t * (0.10 + i * 0.012) + i * 2.1; cx = S.largeur * (0.30 + 0.17 * Math.sin(tv)) + i * 30; cy = S.rive - 60 + 170 * (0.5 + 0.5 * Math.sin(tv * 1.37 + i)) - (i - 3) * 90; var v = Math.cos(tv); sx = (v > 0 ? 1 : -1) * Math.max(0.3, Math.min(1, Math.abs(v) * 3)); sx *= 0.75 + (cy - S.rive + 260) / 1100; sy = (0.62 + 0.38 * Math.sin(t * (13 + i))) * Math.abs(sx); if (L && L.nuit > 0.6) on = 0; } }
        else on = 1;
        a.set([cx, cy, o2.l, o2.h], i * 4); b.set([sx, sy, Math.abs(vit), on], i * 4); }
      gl.uniform4fv(u('uOis[0]'), a); gl.uniform4fv(u('uOis2[0]'), b);
    }
    var DESSIN = [-1, -1, -1, 1, 1, 1];                       /* les trois nageuses regardent vers la gauche sur la gravure */
    function dessiner(l, h) {
      if (perdu) return; eclaire(); gl.viewport(0, 0, l, h); gl.useProgram(P); var i, F = S.feuille && E.feuille ? S.feuille : null, r = l / h, cx, cy, w, hh, W = S.largeur, H = S.hauteur, x0 = S.feuille ? S.feuille.x : 0, y0 = S.feuille ? S.feuille.y : 0, fl = S.feuille ? S.feuille.l : W, fh = S.feuille ? S.feuille.h : H;
      if (F) { w = Math.max(F.l, F.h * r); hh = w / r; cx = F.l / 2; cy = F.h / 2; } else if (!S.feuille) { w = Math.max(W, H * r); hh = w / r; cx = W / 2; cy = H / 2; } else { w = Math.min(W - 40, (H - 40) * r); hh = w / r; cx = x0 + W / 2 + (V.cadrage || 0) * (W - 40 - w) / 2; cy = y0 + H / 2; }
      gl.uniform4f(u('uVue'), cx - w / 2, cy - hh / 2, cx + w / 2, cy + hh / 2); gl.uniform2f(u('uCadre0'), x0, y0); gl.uniform2f(u('uCadreL'), fl, fh); f1('uFeuille', S.feuille ? 1 : 0); gl.uniform2f(u('uTaille'), W, H); gl.uniform2f(u('uPx'), w / l, hh / h);
      var nu = nuages(E.heure), part = E.nuages == null ? nu.part * (t > 0 ? 1 : 0) : E.nuages, C = clapot(E.vent, S.course), fo = ou.focale || W / 2 / Math.tan(24 * RAD), oeil = S.oeil || 4, niv = S.niveau || S.rive - oeil * fo / (S.course || 150), on = new Float32Array(20), dirs = [0.15, -0.5, 0.75, -1.0, 0.42], lg = [1, 0.62, 0.4, 0.26, 0.17];
      for (i = 0; i < 5; i++) { var k = 2 * Math.PI / Math.max(0.05, C.longueur * lg[i]); on.set([Math.sin(dirs[i]), Math.cos(dirs[i]), k, Math.sqrt(G * k + 0.0000729 * k * k * k)], i * 4); } gl.uniform4fv(u('uOnde[0]'), on);
      f1('uT', t % 3600); f1('uFoc', fo); f1('uRive', S.rive); f1('uNiv', niv); f1('uOeil', oeil); f1('uVent', C.pente * 1.5 * (t > 0 ? 1 : 0)); f1('uPli', dernierPli); f1('uPluie', E.pluie); f1('uBrume', E.brume); f1('uPart', Math.min(1, part + E.pluie * 0.35)); f1('uBas', mix(nu.bas, 1300, E.pluie)); f1('uNuit', L.nuit); f1('uSoir', L.soir); f1('uJour', L.jour); f1('uCouleur', E.couleur); f1('uVu', L.vu); f1('uDCol', 480); f1('uDMont', ME ? 6000 : 260); f1('uQ', q); f1('uMouille', mouille); f1('uAlt0', ou.alt || 0);
      gl.uniform2f(u('uPas'), E.pas[0], E.pas[1]); var x = L.expo, z = L0.expo, som = 1 + 0.25 * E.pluie, s1 = L.soleil.map(function (v) { return v * x * (1 - 0.85 * E.pluie) * (1 - 0.35 * part); }), c1 = L.ciel.map(function (v) { return v * x * som; }); f3('uS', s1); f3('uC', c1); f3('uS0', L0.soleil.map(function (v) { return v * z; })); f3('uC0', L0.ciel.map(function (v) { return v * z; }));
      if (S.montagne) gl.uniform4f(u('uBande'), ME.y0, ME.y1, 1, lune && L.nuit > 0.5 ? lune.x : -1e4); else gl.uniform4f(u('uBande'), 0, 1, 0, -1e4); f3('uLune', lune && L.nuit > 0.5 ? [0.5 * lune.part, 0.46 * lune.part, 0.36 * lune.part] : [0, 0, 0]);
      oiseaux(); var ro = new Float32Array(32); ronds = ronds.filter(function (r2) { return t - r2.t < 9; }).slice(-8); ronds.forEach(function (r2, i2) { ro.set([r2.x, r2.z, t - r2.t, r2.f], i2 * 4); }); gl.uniform4fv(u('uRonds[0]'), ro);
      for (i = 0; i < T.length; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i]); } gl.drawArrays(gl.TRIANGLES, 0, 3); V._cadre = { x: cx - w / 2 - x0, y: cy - hh / 2 - y0, l: w, h: hh, foc: fo, niv: niv, oeil: oeil };
    }
    function perte(e) { e.preventDefault(); perdu = true; } function retour() { perdu = false; preparer(); }
    cv.addEventListener('webglcontextlost', perte); cv.addEventListener('webglcontextrestored', retour); preparer();
    V = { version: VERSION, scene: S, reglages: E, cadrage: 0,
      regler: function (r) { for (var k in r) if (r[k] !== undefined) E[k] = r[k]; return V; },
      tailler: function (l, h) { cv.width = Math.max(2, Math.round(l)); cv.height = Math.max(2, Math.round(h)); return V; },
      maj: function (dt) { t += Math.min(dt, 0.1); ventVu += (E.vent - ventVu) * Math.min(1, dt * 0.8); dernierPli = plier(ventVu, t, 14, 0); mouille += ((E.pluie > 0.05 ? 1 : 0) - mouille) * Math.min(1, dt * (E.pluie > 0.05 ? 0.4 : 0.06)); return V; },
      rendre: function () { dessiner(cv.width, cv.height); return V; },
      /* toucher l'image (0 à 1) : un rond dans l'eau là où elle est. Rend le plan touché. */
      toucher: function (a, b) { var c = V._cadre; if (!c) return null; var x = c.x + a * c.l, y = c.y + b * c.h; if (x < 0 || y < 0 || x > S.largeur || y > S.hauteur) return 'papier'; if (y > S.rive + 2) { var d = c.oeil * c.foc / (y - c.niv); ronds.push({ x: (x - S.largeur / 2) * d / c.foc + E.pas[0], z: d, t: t, f: 1 }); return 'eau'; } return y > S.rive - 580 ? 'colline' : 'montagne'; },
      image: function (l, type, qual) { var a = cv.width, b = cv.height, r = E.feuille && S.feuille ? S.feuille.l / S.feuille.h : S.feuille ? (S.largeur - 40) / (S.hauteur - 40) : S.largeur / S.hauteur; cv.width = l || 1600; cv.height = Math.round(cv.width / r); dessiner(cv.width, cv.height); var u2 = cv.toDataURL(type || 'image/jpeg', qual || 0.9); cv.width = a; cv.height = b; dessiner(a, b); return u2; },
      etat: function () { eclaire(); return { actif: !perdu, version: VERSION, heure: E.heure, elevation: L.elevation, nuit: L.nuit, lune: lune, clapot: clapot(E.vent, S.course), temps: t, pli: dernierPli, montagne: !!ME }; },
      instant: function (s) { t = s; dernierPli = plier(E.vent, t, 14, 0); ventVu = E.vent; mouille = E.pluie > 0.05 ? 1 : 0; return V; },
      liberer: function () { cv.removeEventListener('webglcontextlost', perte); cv.removeEventListener('webglcontextrestored', retour); T.forEach(function (x) { gl.deleteTexture(x); }); gl.deleteProgram(P); gl.deleteBuffer(A); perdu = true; } };
    return V;
  }
  /* une image de KWélafé (canvas ou img) et ses zones peintes au doigt (0 ciel, 1 loin, 2 eau, 3 proche), à la même taille que l'image réduite */
  function sceneDe(img, zones, l, h) {
    var D = global.document; function c(a, b) { var x = D.createElement('canvas'); x.width = a; x.height = b; return x; }
    var L = img.naturalWidth || img.width, H = img.naturalHeight || img.height, e = Math.min(1, 1600 / Math.max(L, H)), W = Math.round(L * e), J = Math.round(H * e), a = c(l, h), g = a.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, l, h); var R = plans(g.getImageData(0, 0, l, h).data, l, h, zones), toiles = [], z, i, k;
    function grand(im, part, alpha) { var p = c(l, h), pg = p.getContext('2d'), d = pg.createImageData(l, h); for (i = 0; i < l * h; i++) { for (k = 0; k < 3; k++) d.data[i * 4 + k] = im[i * 3 + k]; d.data[i * 4 + 3] = 255; } pg.putImageData(d, 0, 0); var o = c(W, J), og = o.getContext('2d', { willReadFrequently: true }); og.imageSmoothingQuality = 'high'; og.drawImage(p, 0, 0, W, J); var F = og.getImageData(0, 0, W, J); var s = c(W, J), sg = s.getContext('2d', { willReadFrequently: true }); sg.drawImage(img, 0, 0, W, J); var O = sg.getImageData(0, 0, W, J).data, x, y; for (y = 0; y < J; y++) for (x = 0; x < W; x++) { var fx = borne((x + 0.5) * l / W - 0.5, 0, l - 1.001), fy = borne((y + 0.5) * h / J - 0.5, 0, h - 1.001), a0 = fx | 0, b0 = fy | 0, q = b0 * l + a0, m = (part[q] * (1 - fx + a0) + part[q + 1] * (fx - a0)) * (1 - fy + b0) + (part[q + l] * (1 - fx + a0) + part[q + l + 1] * (fx - a0)) * (fy - b0), n = (y * W + x) * 4, v = lisse(0.45, 0.9, m); for (k = 0; k < 3; k++) F.data[n + k] = mix(F.data[n + k], O[n + k], v); if (alpha) F.data[n + 3] = m * 255; } return alpha ? new global.ImageData(F.data, W, J) : (og.putImageData(F, 0, 0), o); }
    var rive = h, bas = 0; for (i = 0; i < l * h; i++) if (zones[i] === 2) { var y = (i / l) | 0; if (y < rive) rive = y; bas = 1; } if (!bas) rive = h * 4;
    toiles.push(grand(R.images[0], R.parts[0])); toiles.push(grand(R.images[1], R.parts[1])); toiles.push(c(1, 1)); toiles.push(grand(R.images[2], R.parts[2], true)); toiles.push(grand(R.images[3], R.parts[3], true));
    var mq = c(l, h), mg = mq.getContext('2d'), md = mg.createImageData(l, h), pied = new Float32Array(l), tete = new Float32Array(l).fill(h), x; for (x = 0; x < l; x++) for (i = 0; i < h; i++) if (zones[i * l + x] === 3) { pied[x] = i; if (i < tete[x]) tete[x] = i; }
    for (i = 0; i < l * h; i++) { x = i % l; var yy = (i / l) | 0, pli = pied[x] > tete[x] ? Math.pow(borne((pied[x] - yy) / Math.max(h * 0.25, pied[x] - tete[x]), 0, 1), 1.6) : 0; md.data[i * 4] = (1 - R.parts[0][i]) * 255; md.data[i * 4 + 1] = 0; md.data[i * 4 + 2] = pli * 200; md.data[i * 4 + 3] = 255; } mg.putImageData(md, 0, 0); toiles.push(mq);
    var di = c(1, 1), dg = di.getContext('2d'); dg.fillStyle = 'rgb(60,60,60)'; dg.fillRect(0, 0, 1, 1); toiles.push(di); toiles.push(c(1, 1)); toiles.push(c(1, 1));
    return { largeur: W, hauteur: J, rive: rive * J / h, oeil: 1.6, course: 120, oiseaux: [], toiles: toiles, plans: R };
  }
  /* la page d'un livre, sans JavaScript : les images prises par V.image(), un bouton rond par moment, un fondu entre les deux (EPUB, Apple Books) */
  function page(o) {
    var id = o.id || 'imaz', I = o.images, css = '.' + id + '{position:relative;margin:0 auto;max-width:' + (o.largeur || 900) + 'px}.' + id + ' input{position:absolute;opacity:0;pointer-events:none}.' + id + ' .vues{position:relative}.' + id + ' .vues img{display:block;width:100%;opacity:0;transition:opacity 1.6s;position:absolute;left:0;top:0}.' + id + ' .vues img:first-child{position:relative;opacity:1}.' + id + ' p{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:14px 28px 28px}.' + id + ' label{min-height:44px;min-width:44px;padding:10px 16px;box-sizing:border-box;border-radius:22px;background:#2f2a22;color:#fff8ea;font:700 16px/24px sans-serif}'; I.forEach(function (x, i) { css += '#' + id + i + ':checked~.vues img:nth-child(' + (i + 1) + '){opacity:1;z-index:1}#' + id + i + ':checked~p label[for=' + id + i + ']{background:#b4541e}'; });
    return '<style>' + css + '</style>\n<div class="' + id + '">\n' + I.map(function (x, i) { return '<input type="radio" name="' + id + '" id="' + id + i + '"' + (i ? '' : ' checked="checked"') + '/>'; }).join('\n') + '\n<div class="vues">' + I.map(function (x) { return '<img src="' + x.src + '" alt="' + (o.alt || '') + ', ' + x.nom.toLowerCase() + '"/>'; }).join('') + '</div>\n<p>' + I.map(function (x, i) { return '<label class="zone-interactive" for="' + id + i + '">' + x.nom + '</label>'; }).join('') + '</p>\n</div>';
  }

  var API = { version: VERSION, creer: creer, sceneDe: sceneDe, page: page, voulu: function () { return param('imaz') !== '0'; } }, cc; for (cc in CALCUL) API[cc] = CALCUL[cc];
  var REGLES = [
    'Une image ancienne ne se repeint pas : on l\'éclaire. À l\'heure de référence et sans vent, on doit retrouver l\'image d\'origine (test).',
    'Dire de qui est l\'image, sa date, où elle est gardée et son droit ; dire à l\'écran que le mouvement est une interprétation d\'aujourd\'hui.',
    'Une image du domaine public se prend dans une collection qui l\'écrit ; une photo de site ne se découpe pas.',
    'Un lieu réel a sa vraie montagne : poser le relief derrière le dessin, puis calculer le soleil dessus.',
    'Ce qui est près bouge avec un pas de côté, la montagne presque pas : la distance se donne en mètres.',
    'La pluie, la brume et les nuages gardent la matière du dessin (traits grattés, grain de la pierre).',
    'Pour un livre : V.image() puis page(), sans JavaScript, boutons loin des bords.'];
  if (typeof module === 'object' && module.exports) module.exports = API;
  global.KwFX_IMAZ = API;
  var SAVOIR = {
    id: 'imaz-vivan', sujet: 'KwFX Imaz vivan : une image fixe de La Réunion qui vit (gravure de Salazie, 1851)', version: VERSION, date: '2026-12-23', moduleNom: 'KwFX_IMAZ',
    resume: 'Une image fixe de La Réunion qui vit : la gravure de Roussin et Merme (Mare à Poule-d\'Eau, Salazie, 1851) posée sur le vrai relief, éclairée par le vrai soleil, avec vent, brume, pluie, nuit étoilée, eau qui répond au doigt ; et le même outil pour ses propres images, avec une page de livre sans JavaScript.',
    motsCles: ['gravure', 'lithographie', 'Roussin', 'Merme', 'Salazie', 'mare', 'illustration', 'image', 'livre', 'EPUB', 'parallaxe', 'plans', 'Piton des Neiges'],
    quand: ['une image de livre doit s\'animer', 'montrer La Réunion d\'autrefois', 'faire passer l\'heure ou le temps sur une illustration'],
    appel: 'const V = await KwFX_IMAZ.creer({ canvas, scene: KwImazSalazie, dossier: \'img/\' }); V.regler({ heure: 17 }); V.maj(dt); V.rendre();',
    fonctions: ['creer', 'sceneDe', 'page', 'plans', 'eclairer', 'heureGravee', 'lumiere', 'clapot', 'rond', 'glisse', 'projeter', 'nuages'],
    regles: REGLES,
    sources: [
      'Gravure : « Piton des Neiges. Vue prise de la Mare à Poule-d\'Eau », Album de Salazie, planche 12, A. Roussin del., Ch. Merme lith. 1851 (date gravée dans l\'image). Wellcome Collection 22706i, domaine public (Public Domain Mark).',
      'Roussin, Merme et l\'album de douze planches de 1851 : exposition « Au cœur d\'une île », musée Léon Dierx, 2017.',
      'Relief : carte 3D de l\'île du Studio. Place de la mare et du Piton des Neiges : OpenStreetMap.',
      'Soleil : KwFX_OMBRES_ILE. Lune et étoiles : KwFX_NUIT.',
      'Vagues : croissance limitée par la longueur d\'eau (JONSWAP, Hasselmann et al. 1973). Contours : filtre guidé (He, Sun, Tang 2010).'
    ],
    limites: ['La crête ne suffit pas à retrouver la place exacte du dessinateur : à quelques centaines de mètres près.', 'L\'heure gravée n\'est pas prouvée : les ombres ressemblent un peu plus à celles du matin, sans plus.', 'Distances des arbres, course du vent sur la mare, nuages de la journée, couleurs du lavis : repères.', 'Les oiseaux glissent et battent des ailes, ils ne sont pas redessinés.', 'Sur une image à soi, le découpage dépend du soin des zones ; il n\'y a pas de vrai relief derrière.']
  };
  API.savoir = SAVOIR; API.regles = function () { return REGLES.slice(); };
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
