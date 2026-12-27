/*!
 * KwFX Pluie 0.1 : la pluie, goutte par goutte. © Kwélafé Production (2026)
 * Lot 1 : la chute et les types de pluie. Les impacts détaillés, les parois, les flaques et les objets dans l'eau viennent aux lots suivants.
 *
 *   const P = KwFX_PLUIE.creer({ THREE, scene, camera, qualite: 2 });
 *   P.suivre(M);                                  // M = KwFX_METEO.creer(...) : la météo commande, la pluie obéit
 *   P.regler({ intensite: 45, vent: [6, 0], genre: 'orage' });   // ou à la main : mm/h, m/s (vers x, vers z), genre de gouttes
 *   P.egouttoirs([{ genre: 'bord', a, b, surface }, { genre: 'feuillage', centre, rayon, bas, surface }]);   // ce qui goutte encore après l'averse
 *   P.lumiere({ soleil: [x, y, z], couleur, ciel, horizon, sol, lampes: [{ p, c }] });
 *   // à chaque image : P.maj(dt) ; P.preparer(renderer, scene, camera) ; puis le dessin de la scène
 *   P.ralenti = 0.005; P.grossir = 5;             // les traits redeviennent des gouttes, grossies pour les voir : le dire à l'écran
 *
 * Le calcul (vitesse, forme, tailles, nombre) est pur et se teste sous Node. Le rendu demande three.js et WebGLRenderer.
 * « ?pluie=0 » coupe le rendu. Rien n'est mesuré sur un vrai iPhone ou iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_PLUIE) return;
  var VERSION = '0.1', G = 9.81, EAU = 998, AIR = 1.204, TENSION = 0.0728, DMAX = 6, DMIN = 0.1, NC = 16;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ================================================================ 1. une goutte */
  /* Vitesse de chute dans l'air calme (m/s), D en mm. Au-dessus de 0,8 mm : ajustement d'Atlas et coll. (1973) sur les mesures de Gunn et Kinzer (1949),
     la formule même de l'étude de l'Université de La Réunion à Gillot (Réchou et coll., 2014). En dessous, la formule devient fausse : on lit les mesures. */
  var PETITES = [[0, 0], [0.1, 0.27], [0.2, 0.72], [0.3, 1.17], [0.4, 1.62], [0.5, 2.06], [0.6, 2.47], [0.7, 2.87], [0.8, 3.27]];
  function densite(altitude) { return Math.pow(1 - 2.25577e-5 * (altitude || 0), 4.2559); }          /* part de l'air du bord de mer (atmosphère type) */
  function vitesse(D, altitude) {
    var v; D = Math.max(0, D);
    if (D >= 0.8) v = 9.65 - 10.3 * Math.exp(-0.6 * D); else { v = 0; for (var i = 1; i < PETITES.length; i++) if (D <= PETITES[i][0]) { var a = PETITES[i - 1], b = PETITES[i]; v = a[1] + (b[1] - a[1]) * (D - a[0]) / (b[0] - a[0]); break; } if (D > 0.6) v += (9.65 - 10.3 * Math.exp(-0.48) - 3.27) * (D - 0.6) / 0.2; }
    return v * Math.pow(densite(altitude), -0.4);                                                       /* l'air plus léger des Hauts freine moins */
  }
  /* Hauteur sur largeur d'une goutte qui tombe (Beard et Chuang, 1987, ajustement polynomial). Ronde sous 1 mm, elle s'aplatit ensuite. Jamais une larme. */
  function forme(D) { return D < 0.7 ? 1 : borne(1.0048 + 0.00057 * D - 0.02628 * D * D + 0.003682 * D * D * D - 0.0001677 * D * D * D * D, 0.5, 1); }
  function masse(D) { return EAU * Math.PI / 6 * Math.pow(D / 1000, 3); }                               /* kg */
  function energie(D, altitude) { var v = vitesse(D, altitude); return 0.5 * masse(D) * v * v; }         /* joules */
  function oscillation(D) { return Math.sqrt(16 * TENSION / (Math.PI * Math.PI * EAU * Math.pow(D / 1000, 3))); } /* Hz, premier mode de Rayleigh */
  function weber(D, v) { return AIR * v * v * (D / 1000) / TENSION; }                                   /* le vent contre la peau de l'eau */
  function casse(D) { return D >= DMAX; }                                                               /* au-delà de 6 mm environ, l'air la gonfle comme un sac et elle éclate */
  /* Départ arrêté : la goutte accélère puis plafonne. Solution exacte d'un frottement au carré de la vitesse. */
  function chute(D, t, altitude) { var vt = vitesse(D, altitude), x = G * t / vt; return { v: vt * Math.tanh(x), z: x > 15 ? vt * vt / G * (x - Math.LN2) : vt * vt / G * Math.log(Math.cosh(x)) }; }
  function duree(D, h, altitude) { var vt = vitesse(D, altitude), k = G * h / (vt * vt); return vt / G * (k > 15 ? k + Math.LN2 : Math.log(Math.exp(k) + Math.sqrt(Math.exp(2 * k) - 1))); }
  function angle(D, vent, altitude) { return Math.atan2(vent, vitesse(D, altitude)) * 180 / Math.PI; }  /* degrés par rapport à la verticale */

  /* ================================================================ 2. toutes les gouttes : combien, et de quelles tailles */
  /* N(D) = N0 exp(-L D), L = l R^-0,21 (Marshall et Palmer, 1948). Les trois genres suivent Joss et coll. (1968, Suisse) : des repères, pas des mesures de l'île.
     N0 est recalé pour que l'eau qui tombe fasse exactement l'intensité demandée. */
  var GENRES = { bruine: { nom: 'gouttes fines', N0: 30000, l: 5.7 }, continue: { nom: 'gouttes moyennes', N0: 8000, l: 4.1 }, orage: { nom: 'grosses gouttes', N0: 1400, l: 3 } };
  function melange(a, b, t) { return { N0: Math.exp(Math.log(a.N0) + (Math.log(b.N0) - Math.log(a.N0)) * t), l: a.l + (b.l - a.l) * t }; }
  function distribution(R, genre, altitude) {
    var g = typeof genre === 'object' ? genre : GENRES[genre] || GENRES.continue, L = g.l * Math.pow(Math.max(0.01, R), -0.21), n = 240, h = (DMAX - DMIN) / n, S = { flux: 0, nombre: 0, impacts: 0, eau: 0, voile: 0, energie: 0 }, T = [], i;
    for (i = 0; i <= n; i++) { var D = DMIN + i * h, N = g.N0 * Math.exp(-L * D) * h * (i === 0 || i === n ? 0.5 : 1), v = vitesse(D, altitude), vol = Math.PI / 6 * Math.pow(D / 1000, 3); T.push([D, N, v]); S.flux += N * v * vol * 3.6e6; S.nombre += N; S.impacts += N * v; S.eau += N * vol * EAU * 1000; S.voile += N * 2 * Math.PI / 4 * D * D * 1e-6; S.energie += N * v * 0.5 * EAU * vol * v * v; }
    var k = R > 0 ? R / S.flux : 0, cum = 0, vol0 = 0; T.forEach(function (x) { x[1] *= k; vol0 += x[1] * x[0] * x[0] * x[0]; }); var med = 0; for (i = 0; i < T.length; i++) { cum += T[i][1] * Math.pow(T[i][0], 3); if (cum >= vol0 / 2) { med = T[i][0]; break; } }
    return { R: R, L: L, brut: S.flux, recalage: k, N0: g.N0 * k, nombre: S.nombre * k, impacts: S.impacts * k, eau: S.eau * k, voile: S.voile * k, visibilite: S.voile * k > 0 ? 3 / (S.voile * k) : Infinity, energie: S.energie * k, mediane: med, table: T };
    /* nombre : gouttes par m³ ; impacts : par m² et par seconde ; eau : g/m³ ; voile : part de lumière arrêtée par mètre ; visibilité : mètres (pluie seule, sans brume) ; énergie : W/m² ; médiane : mm, la moitié de l'eau est dans des gouttes plus grosses */
  }
  /* seize tailles pour le dessin : bornes serrées en bas, larges en haut */
  function classes(dist, dmin) {
    var B = [], C = [], i, k, lo = dmin || 0.3; for (i = 0; i <= NC; i++) B.push(lo * Math.pow(DMAX / lo, Math.pow(i / NC, 0.85)));
    for (k = 0; k < NC; k++) C.push({ D: 0, n: 0, s: 0 }); dist.table.forEach(function (x) { if (x[0] < lo) return; for (k = 0; k < NC - 1 && x[0] > B[k + 1]; k++); C[k].n += x[1]; C[k].s += x[1] * x[0]; });
    var tot = C.reduce(function (s, c) { return s + c.n; }, 0), cum = 0; C.forEach(function (c, j) { c.D = c.n > 0 ? c.s / c.n : (B[j] + B[j + 1]) / 2; c.v = vitesse(c.D); cum += tot ? c.n / tot : 1 / NC; c.cum = cum; }); C[NC - 1].cum = 1.001; C.total = tot; return C;
  }

  /* ================================================================ 3. les pluies de l'île */
  /* t : le temps correspondant dans KwFX_METEO. Intensité et vent : repères, sauf ce qui est cité. */
  var PLUIES = [
    { id: 'bruine', nom: 'Bruine des Hauts', t: 'farine', genre: 'bruine', R: 0.8, vent: 6, dit: 'De toutes petites gouttes, serrées, qui flottent presque. Elles mouillent sans faire de bruit.' },
    { id: 'fine', nom: 'Pluie fine', t: 'pluie', genre: 'continue', R: 3, vent: 12, dit: 'La pluie tranquille qui dure. À Gillot, la saison sèche donne en moyenne 2,5 mm par heure quand il pleut.' },
    { id: 'alize', nom: 'Pluie d\'alizé', t: 'averse', genre: 'continue', R: 7, vent: 34, dit: 'L\'air de la mer monte sur les pentes de l\'Est et se vide. Un jour d\'alizé fort, l\'Université de La Réunion a relevé plus de 7 mm par heure.' },
    { id: 'averse', nom: 'Averse tropicale', t: 'avalasse', genre: 'orage', R: 45, vent: 18, dit: 'Elle arrive d\'un coup, lourde et droite, puis s\'en va.' },
    { id: 'orage', nom: 'Orage d\'été', t: 'orage', genre: 'orage', R: 70, vent: 30, dit: 'De grosses gouttes aplaties, des rafales, des éclairs. Au Baril, le 14 avril 2014, il est tombé 94 mm en une heure.' },
    { id: 'cyclone', nom: 'Pluie de cyclone', t: 'cyclone', genre: 'orage', R: 85, vent: 130, dit: 'Le vent va plus vite que les gouttes ne tombent : la pluie passe presque à l\'horizontale. Record du monde à Foc-Foc en janvier 1966 : 1 825 mm en 24 heures, soit 76 mm par heure sans arrêt.' },
    { id: 'fin', nom: 'Fin de pluie', t: 'eclaircie', genre: 'continue', R: 1.6, vent: 9, dit: 'Le soleil passe sous les nuages pendant que les dernières gouttes tombent. Dos au soleil, on cherche l\'arc-en-ciel. Les arbres gouttent encore.' }
  ];
  function pluie(id) { for (var i = 0; i < PLUIES.length; i++) if (PLUIES[i].id === id) return PLUIES[i]; return null; }
  function genreDe(temps, conv) { return temps === 'farine' || temps === 'brume' ? 'bruine' : temps === 'orage' || temps === 'avalasse' || temps === 'grain' || temps === 'cyclone' || conv > 0.5 ? 'orage' : 'continue'; }
  /* le vent près du sol : celui des bulletins est mesuré à 10 m, au-dessus d'un terrain dégagé (loi logarithmique, rugosité d'un jardin 0,3 m) */
  function ventSol(v10, z) { return v10 * Math.log(Math.max(1.05, (z || 2) / 0.3)) / Math.log(10 / 0.3); }

  /* ================================================================ 4. ce qui goutte encore après l'averse */
  /* Une réserve qui se remplit et se vide : un toit de tôle garde très peu d'eau, un houppier en garde environ un millimètre (repère). */
  function egouttoir(o) {
    var E = { genre: o.genre || 'feuillage', surface: o.surface || 10, garde: o.garde == null ? (o.genre === 'bord' ? 0.15 : 1.1) : o.garde, stock: 0, debit: 0, recu: 0, rendu: 0, seche: 0, tau: o.genre === 'bord' ? 25 : 240 };
    E.avancer = function (R, dt, sechage) { var plu = R / 3600 * dt, tr = E.genre === 'bord' ? 1 : 0.7, s; E.recu += plu * tr; E.stock += plu * tr; s = Math.max(0, E.stock - E.garde) * (1 - Math.exp(-dt / (E.genre === 'bord' ? 4 : 12))) + Math.min(E.stock, E.garde) * (1 - Math.exp(-dt / E.tau)); E.stock -= s; E.rendu += s; var e = Math.min(E.stock, (sechage || 0) / 3600 * dt); E.stock -= e; E.seche += e; E.debit = dt > 0 ? s / dt * E.surface : 0; return E; };   /* débit en litres par seconde */
    E.gouttes = function (D) { return E.debit / 1000 / (Math.PI / 6 * Math.pow((D || 5) / 1000, 3)); };  /* gouttes par seconde */
    return E;
  }

  /* ================================================================ 5. le rendu */
  var COMMUN = [
    'uniform float uTemps, uPose, uPx, uGain, uEclair; uniform vec3 uSol, uCSol, uCiel, uHor, uTer; uniform vec4 uLampe[4]; uniform vec3 uCLampe[4];',
    'uniform sampler2D tAbri; uniform mat4 uAbri, uAbriInv; uniform float uAbriOn, uAbriBiais;',
    'float ha(float n){ return fract(sin(n * 91.3458) * 47453.5453); }',
    'vec3 cielDe(vec3 d){ vec3 c = d.y > 0. ? mix(uHor, uCiel, pow(clamp(d.y, 0., 1.), .55)) : mix(uHor * .55, uTer, clamp(-d.y * 3., 0., 1.)); float s = max(dot(d, uSol), 0.); return c + uCSol * (.05 * pow(s, 8.) + .5 * pow(s, 90.)); }',
    'vec3 lampesEn(vec3 p){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 e = uLampe[i].xyz - p; c += uCLampe[i] * uLampe[i].w / (1. + dot(e, e) * 2.2); } return c; }',
    /* la carte d'abri : la scène vue depuis l'endroit d'où vient la pluie, comme une carte d'ombres. Derrière un toit, il ne pleut pas. */
    'float abrite(vec3 p){ if (uAbriOn < .5) return 0.; vec4 q = uAbri * vec4(p, 1.); vec3 c = q.xyz / q.w * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 0.; return texture2D(tAbri, c.xy).r < c.z - uAbriBiais ? 1. : 0.; }'
  ].join('\n');
  var V_GOUTTE = COMMUN + [
    '', 'attribute vec4 aG; uniform vec3 uCam, uDep[' + NC + '], uVit[' + NC + ']; uniform float uD[' + NC + '], uCum[' + NC + '], uBoite, uPart, uGros, uTurb, uBas, uPres, uPorte;',
    'varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){',
    '  int k = 0; for (int i = 0; i < ' + (NC - 1) + '; i++) if (aG.w > uCum[i]) k = i + 1;',
    '  float D = uD[k] * (.9 + .2 * ha(aG.w * 7.1)); vec3 v = uVit[k];',
    '  vec3 p = aG.xyz * uBoite + uDep[k]; float ph = ha(aG.x * 13.7 + aG.z) * 6.283; p.xz += uTurb * vec2(sin(uTemps * 1.7 + ph + p.y), cos(uTemps * 1.3 + ph * 2. + p.y * .8));',
    '  p = uCam + mod(p - uCam + uBoite * .5, vec3(uBoite)) - uBoite * .5; vec3 e = p - uCam; float dist = length(e);',
    '  float vie = step(aG.w * 0. + ha(aG.y * 31.1 + aG.w * 5.3), uPart) * step(uBas, p.y) * (1. - abrite(p));',
    '  vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p - v * uPose, 1.); float z = max(-a.z, .02), pix = uPx * z, r = D * .0005 * uGros;',
    '  if (vie < .5 || -a.z < .06 || -b.z < .06) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    '  vec2 dir = b.xy / -b.z - a.xy / -a.z; float l = length(dir); dir = l > 1e-6 ? dir / l : vec2(0., 1.); vec2 cote = vec2(-dir.y, dir.x);',
    '  float w = max(r, pix * .62), lon = length(v) * uPose; vGoutte = 1. - smoothstep(1.2, 5., lon / (2. * r)); vAplat = D;',
    '  vec3 q = mix(a.xyz, b.xyz, position.y * .5 + .5); q.xy += cote * w * position.x + dir * w * position.y * mix(1., 1. - .072 * max(0., D - 1.), vGoutte);',
    '  gl_Position = projectionMatrix * vec4(q, 1.); vU = position.xy; vVue = normalize(p - uCam);',
    /* une goutte qui file ne couvre chaque point qu'une petite part de la pose ; uGain rapproche ce que l'œil retient */
    '  float couvre = r / w, passe = min(1., 2. * r / max(lon, 1e-5)); vA = mix(min(1., couvre * passe * uGain), couvre, vGoutte);',
    '  vA *= smoothstep(uBoite * .5, uBoite * .38, dist) * smoothstep(uPres, uPres + .5, dist);',
    /* la goutte est une petite boule d'eau : elle ramasse la lumière d'un champ très large (165 degrés : Garg et Nayar, 2007), d'où un trait plus clair que le fond */
    '  float av = max(dot(vVue, uSol), 0.); vC = uHor * .52 + uCiel * .34 + uTer * .10 + uCSol * (.035 + .55 * pow(av, 10.)) + lampesEn(p) + vec3(.75, .85, 1.) * uEclair * 1.6;',
    '}'].join('\n');
  var F_GOUTTE = COMMUN + [
    '', 'uniform sampler2D tImage; uniform float uImage; uniform vec2 uRes; varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){',
    '  float bord = 1. - abs(vU.x); vec3 c = vC; float a = vA * smoothstep(0., .55, bord) * smoothstep(1., .8, abs(vU.y));',
    '  if (vGoutte > .01) {',
    '    float d2 = dot(vU, vU); if (d2 > 1. && vGoutte > .99) discard; float nz = sqrt(max(0., 1. - d2)), f = .02 + .98 * pow(1. - nz, 5.);',
    /* dans une vraie goutte, le paysage est à l'envers : le ciel en bas, le sol en haut */
    '    vec3 dr = normalize(vVue * (.35 + nz) - vec3(0., vU.y * 1.7, 0.) - cross(vVue, vec3(0., 1., 0.)) * vU.x * 1.7); vec3 g = cielDe(dr);',
    '    if (uImage > .5) { vec2 s = gl_FragCoord.xy / uRes - vU * vec2(.16, .20) * (1.2 - nz * .3); g = mix(g, texture2D(tImage, clamp(s, .002, .998)).rgb, .8); }',
    '    g = mix(g, cielDe(reflect(vVue, normalize(vec3(vU.x, vU.y, nz)))), f) * mix(.35, 1., smoothstep(0., .5, nz)); g += uCSol * .35 * smoothstep(.93, .99, 1. - length(vU - vec2(-.35, .42)));',
    '    c = mix(c, g, vGoutte); a = mix(a, vA * smoothstep(1., .93, sqrt(d2)), vGoutte);',
    '  }',
    '  if (a < .003) discard; gl_FragColor = vec4(c, min(a, 1.));',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  /* les gouttes qui se détachent d'un toit ou d'une feuille : elles partent de l'arrêt et accélèrent */
  var V_EGOUT = COMMUN + [
    '', 'attribute vec4 aA, aB; uniform vec3 uCam; uniform float uGros; uniform vec2 uVentS; varying vec3 vC; varying vec2 vU; varying float vA, vGoutte, vAplat; varying vec3 vVue;',
    'void main(){ float per = aB.y, cyc = uTemps / per + aB.x, n = floor(cyc), t = fract(cyc) * per; vec3 dep = aA.xyz + vec3(ha(n + aB.x * 9.) - .5, 0., ha(n * 1.7 + aB.x * 5.) - .5) * aB.w; float vt = 9.1, D = 4.6;',
    '  float pend = .35, tt = max(0., t - pend), z = vt * vt / 9.81 * log(cosh(min(9.81 * tt / vt, 12.))), v = vt * tanh(9.81 * tt / vt); vec3 p = dep - vec3(0., z, 0.); p.xz += uVentS * tt * tt * .5;',
    '  if (aA.w < .5 || p.y < aB.z) { gl_Position = vec4(2., 2., 2., 1.); return; } vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p + vec3(0., v * uPose, 0.), 1.); float zz = max(-a.z, .02), r = D * .0005 * uGros * min(1., .4 + t / pend * .6), w = max(r, uPx * zz * .62), lon = v * uPose;',
    '  if (-a.z < .1) { gl_Position = vec4(2., 2., 2., 1.); return; } vGoutte = 1. - smoothstep(1.2, 5., lon / (2. * r)); vAplat = D; vec2 dir = vec2(0., 1.); vec3 q = mix(a.xyz, b.xyz, position.y * .5 + .5); q.xy += vec2(w * position.x, w * position.y); gl_Position = projectionMatrix * vec4(q, 1.); vU = position.xy; vVue = normalize(p - uCam);',
    '  float couvre = r / w, passe = min(1., 2. * r / max(lon, 1e-5)); vA = mix(min(1., couvre * passe * uGain * 1.5), couvre, vGoutte) * smoothstep(40., 25., zz); float av = max(dot(vVue, uSol), 0.); vC = uHor * .55 + uCiel * .35 + uTer * .1 + uCSol * (.05 + .6 * pow(av, 10.)) + lampesEn(p) + vec3(.75, .85, 1.) * uEclair * 1.6; }'].join('\n');
  /* les impacts, version simple du lot 1 : une petite couronne là où la carte d'abri dit que la goutte touche (sol, toit, feuille). Le lot 2 les refera. */
  var V_IMPACT = COMMUN + [
    '', 'attribute vec4 aI; uniform vec3 uCam, uAxe; uniform float uPart, uRayon, uBas; varying vec2 vU; varying float vT, vA, vG; varying vec3 vC;',
    'void main(){ float per = .16 + .12 * aI.w, cyc = uTemps / per + aI.z * 17., n = floor(cyc); vT = fract(cyc); vG = ha(n * 3.1 + aI.x * 77.); float a = ha(n + aI.x * 31.) * 6.2832, d = uRayon * sqrt(ha(n * 1.3 + aI.y * 57.)); vec3 o = vec3(uCam.x + cos(a) * d, uBas, uCam.z + sin(a) * d);',
    '  vec3 h = o; if (uAbriOn > .5) { vec4 q = uAbri * vec4(o, 1.); vec2 c = q.xy / q.w * .5 + .5; if (c.x > 0. && c.x < 1. && c.y > 0. && c.y < 1.) { float z = texture2D(tAbri, c).r; vec4 w = uAbriInv * vec4(c * 2. - 1., z * 2. - 1., 1.); h = w.xyz / w.w; } }',
    '  vec4 m = viewMatrix * vec4(h, 1.); float dist = -m.z; if (ha(aI.y * 91. + aI.x) > uPart || dist < .4) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    '  float t = .03 + .04 * vG; m.xy += position.xy * t * vec2(1.5, 1.) + vec2(0., t * .85); gl_Position = projectionMatrix * m; vU = position.xy; vA = min(1., t / (uPx * dist * 3.5)) * smoothstep(uRayon, uRayon * .55, dist); vC = uHor * .6 + uCiel * .35 + uCSol * .05 + lampesEn(h) * .8 + vec3(.75, .85, 1.) * uEclair; }'].join('\n');
  var F_IMPACT = COMMUN + [
    '', 'varying vec2 vU; varying float vT, vA, vG; varying vec3 vC;',
    'void main(){ float a = 0.; vec2 u = vec2(vU.x, vU.y * .5 + .5); for (int i = 0; i < 7; i++) { float f = float(i), h = ha(f * 3.7 + vG * 50.), an = (f + .5) / 7. * 3.1416 + (h - .5) * .4; vec2 v = vec2(cos(an) * (.7 + .5 * h), sin(an) * (1.3 + .7 * h)); vec2 p = v * vT * .75; p.y -= 1.35 * vT * vT; float r = .055 + .05 * h; if (p.y > -.02) a += smoothstep(r, r * .35, length((u - p) * vec2(1.5, 1.))) * (1. - vT * .6); }',
    '  float cour = abs(length(u * vec2(1., 3.2)) - (.12 + .5 * vT)); a += .45 * smoothstep(.07, .0, cour) * (1. - vT); a = min(a, 1.) * vA * .85; if (a < .01) discard; gl_FragColor = vec4(vC, a);',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  /* au loin on ne voit plus les gouttes mais des rideaux, et l'air devient laiteux : la part de lumière arrêtée vient du nombre de gouttes calculé */
  var V_RIDEAU = 'varying vec3 vP; uniform vec3 uCam; uniform float uRay; void main(){ vP = position * vec3(uRay, uRay, uRay); vec4 p = viewMatrix * vec4(uCam + vP, 1.); gl_Position = projectionMatrix * p; }';
  var F_RIDEAU = COMMUN + [
    '', 'varying vec3 vP; uniform vec3 uCam; uniform float uBas, uRay, uVoile, uDef, uPenteX, uTraits, uArc, uGrain, uPlafond;',
    'float br(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float x0 = mod(i.x, n), x1 = mod(i.x + 1., n), a = ha(x0 + i.y * 57.), b = ha(x1 + i.y * 57.), c = ha(x0 + (i.y + 1.) * 57.), d = ha(x1 + (i.y + 1.) * 57.); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }',
    'vec3 arc(float a){ vec3 c = vec3(smoothstep(1.1, 0., abs(a - 42.1)), smoothstep(1., 0., abs(a - 41.4)), smoothstep(1., 0., abs(a - 40.7))); c += .28 * vec3(smoothstep(1.7, 0., abs(a - 50.6)), smoothstep(1.7, 0., abs(a - 51.9)), smoothstep(1.7, 0., abs(a - 53.2))); return c + vec3(.05) * smoothstep(42., 30., a); }',
    /* tour : la place autour de l'oeil, de 0 à 1 ; chaque bruit a un nombre entier de motifs par tour, donc aucune couture */
    'void main(){ vec3 d = normalize(vP); float brut = atan(vP.x, vP.z), tour = brut / 6.2831853 + .5 + vP.y * uPenteX * sin(brut + 1.2) / (6.2831853 * uRay), s = 0.;',
    '  for (int i = 0; i < 2; i++) { float e = (i == 0 ? 1. : 1.9) * uGrain, n = floor(uRay * 56. * e), m = floor(uRay * 2.) + float(i); s += br(vec2(tour * n, (vP.y + uDef * (i == 0 ? 1. : .86)) * .55 * e), n) * br(vec2(tour * m, (vP.y + uDef * .5) * .05 + uTemps * .05), m); }',
    '  float raies = smoothstep(.45, 1.35, s) * uTraits, a = clamp(uVoile * (.72 + .55 * br(vec2(tour * 9., uTemps * .07), 9.)) + raies * mix(.30, .11, smoothstep(.06, .4, d.y)), 0., .94) * smoothstep(uBas - .2, uBas + uRay * .16, vP.y + uCam.y) * smoothstep(1., .55, d.y);',
    '  float av = max(dot(d, uSol), 0.); vec3 c = uHor * 1.04 + uCSol * .10 * pow(av, 6.) + vec3(.7, .82, 1.) * uEclair * .9; c += uCiel * .15; if (uPlafond > .01) { float v = br(vec2(tour * 7., d.y * 5. + uTemps * .004), 7.) * .6 + br(vec2(tour * 19., d.y * 13. + uTemps * .007), 19.) * .4, pl = uPlafond * smoothstep(-.02, .16, d.y); c = mix(c, mix(uHor, uCiel, .55 * d.y + .25) * (.74 + .42 * v), pl); a = max(a, pl); }',
    '  if (uArc > .001) { float g = degrees(acos(clamp(dot(d, -uSol), -1., 1.))); vec3 r = arc(g) * uArc * smoothstep(-.02, .05, d.y); c += r * vec3(1.25, .95, 1.) * (length(uCSol) * .22 + .9) / max(a, .1); a = max(a, .1 * smoothstep(0., .25, r.r + r.g + r.b)); }',
    '  if (a < .004) discard; gl_FragColor = vec4(c, a);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');

  function coupe() { try { return /[?&]pluie=0/.test(global.location.search); } catch (e) { return false; } }
  function creer(o) {
    o = o || {}; var T = o.THREE, scene = o.scene, camera = o.camera, q = o.qualite == null ? 1 : borne(o.qualite | 0, 0, 2); if (!T || !scene || !camera || coupe()) return null;
    var COUCHES = [[{ boite: 6, n: 9000 }, { boite: 15, n: 12000 }], [{ boite: 6, n: 22000 }, { boite: 17, n: 34000 }], [{ boite: 6, n: 45000 }, { boite: 19, n: 80000 }]][q], racine = new T.Group(); racine.name = 'kwfx-pluie'; scene.add(racine);
    var vec = function (n) { return Array.from({ length: n }, function () { return new T.Vector3(); }); }, v4 = function (n) { return Array.from({ length: n }, function () { return new T.Vector4(); }); };
    var U = { uTemps: { value: 0 }, uPose: { value: 1 / 60 }, uPx: { value: 0.001 }, uGain: { value: 5 }, uEclair: { value: 0 }, uSol: { value: new T.Vector3(0.4, 0.7, 0.5).normalize() }, uCSol: { value: new T.Color(1, 1, 1) }, uCiel: { value: new T.Color(0.4, 0.5, 0.62) }, uHor: { value: new T.Color(0.7, 0.75, 0.8) }, uTer: { value: new T.Color(0.1, 0.12, 0.08) }, uLampe: { value: v4(4) }, uCLampe: { value: vec(4) }, tAbri: { value: null }, uAbri: { value: new T.Matrix4() }, uAbriInv: { value: new T.Matrix4() }, uAbriOn: { value: 0 }, uAbriBiais: { value: 0.004 },
      uCam: { value: new T.Vector3() }, uDep: { value: vec(NC) }, uVit: { value: vec(NC) }, uD: { value: new Array(NC).fill(1) }, uCum: { value: new Array(NC).fill(1) }, uTurb: { value: 0.02 }, uGros: { value: 1 }, uBas: { value: o.sol == null ? 0 : o.sol }, tImage: { value: null }, uImage: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uVentS: { value: new T.Vector2() }, uAxe: { value: new T.Vector3() } };
    var tous = function (x) { return Object.assign({}, U, x || {}); }, S = { R: 0, vent: [0, 0], genre: { N0: 8000, l: 4.1 }, altitude: o.altitude || 0, brume: 0, arc: 0, sechage: 0.3 }, C = { R: 0, vent: [0, 0], genre: 'continue' }, dist = distribution(0, 'continue'), cl = classes(distribution(5, 'continue'), 0.3), M = null, sale = true, abriVent = null, egs = [], t = 0, def = 0, images = 0, r0 = 1;
    var DISPO = { transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false };
    function alea(n) { var x = 0.5, r = [], i, g = 1.32471795724; for (i = 0; i < n; i++) r.push(((i + 1) / g) % 1, ((i + 1) / (g * g)) % 1, ((i + 1) / (g * g * g) + x) % 1, (i * 0.61803398875 + 0.31) % 1); return new Float32Array(r); }
    function instances(n, vs, fs, attr, unif, ordre) { var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); Object.keys(attr).forEach(function (k) { g.setAttribute(k, new T.InstancedBufferAttribute(attr[k], 4)); }); g.instanceCount = n; var m = new T.Mesh(g, new T.ShaderMaterial(Object.assign({ uniforms: tous(unif), vertexShader: vs, fragmentShader: fs }, DISPO))); m.frustumCulled = false; m.renderOrder = ordre; m.castShadow = m.receiveShadow = false; racine.add(m); return m; }
    var gouttes = COUCHES.map(function (c, i) { var a = alea(c.n); return Object.assign(instances(c.n, V_GOUTTE, F_GOUTTE, { aG: a }, { uBoite: { value: c.boite }, uPart: { value: 0 }, uPres: { value: i ? 2.2 : 0.12 }, uPorte: { value: 0 } }, 12 - i), { boite: c.boite, nb: c.n }); });
    var NI = [500, 1400, 2600][q], impacts = instances(NI, V_IMPACT, F_IMPACT, { aI: alea(NI) }, { uPart: { value: 0 }, uRayon: { value: 13 } }, 11), NE = [160, 420, 700][q], eA = new Float32Array(NE * 4), eB = new Float32Array(NE * 4), egout = instances(NE, V_EGOUT, F_GOUTTE, { aA: eA, aB: eB }, {}, 13);
    var fines = gouttes.concat([impacts, egout]);
    var cyl = new T.CylinderGeometry(1, 1, 7, 72, 1, true), RAYONS = [17, 38, 85], rideaux = RAYONS.map(function (r, i) { var m = new T.Mesh(cyl, new T.ShaderMaterial(Object.assign({ uniforms: tous({ uRay: { value: r }, uVoile: { value: 0 }, uDef: { value: 0 }, uPenteX: { value: 0 }, uTraits: { value: 0 }, uArc: { value: 0 }, uPlafond: { value: 0 }, uGrain: { value: [1, 0.8, 0.6][i] } }), vertexShader: V_RIDEAU, fragmentShader: F_RIDEAU }, DISPO, { side: T.BackSide }))); m.frustumCulled = false; m.renderOrder = 8 - i; racine.add(m); return m; });

    /* la carte d'abri */
    var ABRI = { cible: null, cam: null, centre: [0, 0, 0], rayon: 16, n: 0, mm: 0 };
    function abri(renderer) {
      var dir = new T.Vector3(S.vent[0], -vitesse(2.2, S.altitude), S.vent[1]).normalize(), n = [512, 1024, 1536][q]; if (!ABRI.cible) { ABRI.cible = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType), type: T.UnsignedByteType }); ABRI.cible.texture.minFilter = ABRI.cible.texture.magFilter = T.NearestFilter; ABRI.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100); }
      var r = ABRI.rayon, k = ABRI.cam, c = new T.Vector3().fromArray(ABRI.centre); k.left = k.bottom = -r; k.right = k.top = r; k.near = 0.1; k.far = 90; k.up.set(0, 0, Math.abs(dir.z) > 0.95 ? 0 : 1); if (Math.abs(dir.z) > 0.95) k.up.set(1, 0, 0); k.position.copy(c).addScaledVector(dir, -45); k.lookAt(c); k.updateMatrixWorld(true); k.updateProjectionMatrix();
      var vis = racine.visible, cib = renderer.getRenderTarget(), om = renderer.shadowMap.autoUpdate, fond = scene.background, env = scene.fog, caches = []; racine.visible = false; renderer.shadowMap.autoUpdate = false; scene.background = null; scene.fog = null; scene.traverse(function (x) { if (x.visible && (x.userData.kwSansAbri || x.isSky || (x.material && !Array.isArray(x.material) && x.material.transparent && !x.material.alphaTest))) { caches.push(x); x.visible = false; } });
      renderer.setRenderTarget(ABRI.cible); renderer.clear(); renderer.render(scene, k); renderer.setRenderTarget(cib); caches.forEach(function (x) { x.visible = true; }); scene.background = fond; scene.fog = env; renderer.shadowMap.autoUpdate = om; racine.visible = vis;
      U.tAbri.value = ABRI.cible.depthTexture; U.uAbri.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); U.uAbriInv.value.copy(U.uAbri.value).invert(); U.uAbriOn.value = 1; U.uAbriBiais.value = 0.06 / 90; abriVent = S.vent.slice(); sale = false; ABRI.n++;
    }
    /* l'image derrière la goutte, seulement quand on regarde des gouttes au ralenti */
    var IMG = { cible: null }, taille = new T.Vector2();
    function preparer(renderer, sc, cam) {
      sc = sc || scene; cam = cam || camera; renderer.getDrawingBufferSize(taille); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, (renderer.getRenderTarget() || { height: taille.y }).height); U.uRes.value.copy(taille); cam.updateMatrixWorld(); cam.getWorldPosition(U.uCam.value);
      if (sale || (abriVent && Math.hypot(S.vent[0] - abriVent[0], S.vent[1] - abriVent[1]) > 1.2 + Math.hypot(S.vent[0], S.vent[1]) * 0.12)) abri(renderer);
      if (P.ralenti < 0.08 && P.refraction !== false) { var w = Math.max(2, taille.x >> 1), h = Math.max(2, taille.y >> 1); if (!IMG.cible || IMG.cible.width !== w || IMG.cible.height !== h) { if (IMG.cible) IMG.cible.dispose(); IMG.cible = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType }); } var cib = renderer.getRenderTarget(), tm = renderer.toneMapping; fines.forEach(function (m) { m.userData.v = m.visible; m.visible = false; }); renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(IMG.cible); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(cib); renderer.toneMapping = tm; fines.forEach(function (m) { m.visible = m.userData.v; }); U.tImage.value = IMG.cible.texture; U.uImage.value = 1; } else U.uImage.value = 0;
    }
    function placer() {   /* répartit les gouttes d'égouttage entre les bords de toit et les houppiers, selon leur débit */
      var act = egs.map(function (e) { return Math.min(e.e.gouttes(4.6), 4000); }), tot = act.reduce(function (a, b) { return a + b; }, 0), i = 0; P.egoutte = tot; if (tot < 0.2) { for (i = 0; i < NE; i++) eA[i * 4 + 3] = 0; egout.geometry.attributes.aA.needsUpdate = true; return; }
      egs.forEach(function (E, j) { var f = act[j], per = E.o.genre === 'bord' ? 1.6 : 2.2, veut = Math.min(Math.ceil(f * per), Math.max(1, Math.floor(NE * f / tot))), k; per = Math.max(per, veut / Math.max(f, 1e-6)); for (k = 0; k < veut && i < NE; k++, i++) { var u = (k * 0.618034 + j * 0.37) % 1, w = (k * 0.754878 + j * 0.21) % 1, s = E.o; if (s.genre === 'bord') { eA[i * 4] = s.a[0] + (s.b[0] - s.a[0]) * u; eA[i * 4 + 1] = s.a[1] + (s.b[1] - s.a[1]) * u; eA[i * 4 + 2] = s.a[2] + (s.b[2] - s.a[2]) * u; eB[i * 4 + 3] = 0.03; } else { var r = s.rayon * Math.sqrt(u), a = w * 6.2832; eA[i * 4] = s.centre[0] + Math.cos(a) * r; eA[i * 4 + 1] = s.bas + (s.epais || 0.6) * ((k * 0.5698) % 1); eA[i * 4 + 2] = s.centre[2] + Math.sin(a) * r; eB[i * 4 + 3] = 0.5; } eA[i * 4 + 3] = 1; eB[i * 4] = (k * 0.414214 + j * 0.13) % 1; eB[i * 4 + 1] = per; eB[i * 4 + 2] = s.sol == null ? U.uBas.value : s.sol; } });
      for (; i < NE; i++) eA[i * 4 + 3] = 0; egout.geometry.attributes.aA.needsUpdate = egout.geometry.attributes.aB.needsUpdate = true;
    }
    var tPl = 1;
    function maj(dt) {
      dt = borne(+dt || 0, 0, 0.1); if (M) { var e = M.etat(), h = (o.versX || 0), a = (e.ventDir + 180 + h) * Math.PI / 180, v = ventSol(e.rafale / 3.6, 2.5); C.R = e.pluie; C.vent = [Math.sin(a) * v, -Math.cos(a) * v]; C.genre = P.genre || genreDe(e.temps, e.orage); S.brume = e.brume; S.arc = e.arc; S.plafond = lisse(0.72, 0.95, e.nuages) * (e.nuit ? 0.6 : 0.92); U.uEclair.value = e.eclair * e.eclair; }
      var k = 1 - Math.exp(-dt / 0.9), gk = 1 - Math.exp(-dt / 2.5), but = typeof C.genre === 'object' ? C.genre : GENRES[C.genre] || GENRES.continue; if (P.net) { k = gk = 1; P.net = false; } S.R += (C.R - S.R) * k; if (S.R < 0.01 && C.R === 0) S.R = 0; S.vent[0] += (C.vent[0] - S.vent[0]) * k; S.vent[1] += (C.vent[1] - S.vent[1]) * k; S.genre = melange(S.genre, but, gk);
      dist = distribution(S.R, S.genre, S.altitude); if (S.R > 0) cl = classes(dist, S.genre.l > 5 ? 0.15 : 0.35);
      var dr = dt * P.ralenti, i, L = COUCHES[0].boite * COUCHES[1].boite; t += dr; images++; U.uTemps.value = t % 4096; U.uPose.value = P.pose * P.ralenti; U.uGros.value = P.grossir; U.uTurb.value = 0.015 + 0.012 * Math.min(6, Math.hypot(S.vent[0], S.vent[1])); U.uVentS.value.set(S.vent[0] * 0.5, S.vent[1] * 0.5);
      for (i = 0; i < NC; i++) { var c = cl[i], vy = vitesse(c.D, S.altitude), d = U.uDep.value[i]; U.uD.value[i] = c.D; U.uCum.value[i] = c.cum; U.uVit.value[i].set(S.vent[0], -vy, S.vent[1]); d.x = (d.x + S.vent[0] * dr) % L; d.y = (d.y - vy * dr) % L; d.z = (d.z + S.vent[1] * dr) % L; }
      P.montrees = 0; P.reelles = 0; gouttes.forEach(function (m) { var vol = Math.pow(m.boite, 3), vrai = (S.R > 0 ? cl.total : 0) * vol, part = Math.min(1, vrai / m.nb); m.material.uniforms.uPart.value = part; m.geometry.instanceCount = m.nb; m.visible = part > 0.0005; P.reelles += vrai; P.montrees += Math.min(vrai, m.nb); });
      U.uGain.value = P.contraste * (S.genre.l > 5 ? 2.2 : 1); impacts.material.uniforms.uPart.value = P.impacts === false ? 0 : borne(dist.impacts / 2600, 0, 1) * (S.genre.l > 5 ? 0.15 : 1); impacts.visible = impacts.material.uniforms.uPart.value > 0.001;
      def = (def + 7.2 * dr) % 4000; var beta = dist.voile + S.brume * S.brume * 0.03, avant = 0; rideaux.forEach(function (m, j) { var x = m.material.uniforms, r = RAYONS[j]; x.uVoile.value = 1 - Math.exp(-beta * (r - avant) * (j === 2 ? 2.2 : 1)); avant = r; x.uDef.value = def; x.uPenteX.value = borne(Math.hypot(S.vent[0], S.vent[1]) / 7, 0, 4) * 0.5; x.uTraits.value = lisse(0.4, 40, S.R) * (S.genre.l > 5 ? 0.15 : 1); x.uArc.value = j === 2 ? S.arc : 0; x.uPlafond.value = j === 2 ? S.plafond || 0 : 0; m.visible = x.uVoile.value > 0.003 || x.uTraits.value > 0.01 || x.uArc.value > 0.01 || x.uPlafond.value > 0.01; });
      egs.forEach(function (E) { E.e.avancer(S.R, dt * P.ralenti, S.sechage); }); tPl += dt; if (tPl > 0.8) { tPl = 0; placer(); } egout.visible = P.egoutte > 0.2;
      return P;
    }
    var P = { version: VERSION, objet: racine, uniformes: U, ralenti: 1, grossir: 1, pose: 1 / 70, contraste: 20, genre: null, net: true, impacts: true, refraction: true, montrees: 0, reelles: 0, egoutte: 0,
      regler: function (r) { if (r.intensite != null) C.R = Math.max(0, +r.intensite); if (r.vent) C.vent = r.vent.slice(); if (r.genre) C.genre = r.genre; if (r.altitude != null) S.altitude = +r.altitude; if (r.arc != null) S.arc = +r.arc; if (r.brume != null) S.brume = +r.brume; if (r.plafond != null) S.plafond = +r.plafond; if (r.net) P.net = true; return P; },
      suivre: function (m) { M = m || null; return P; }, maj: maj, preparer: preparer,
      abri: function (r) { r = r || {}; if (r.centre) ABRI.centre = r.centre; if (r.rayon) ABRI.rayon = r.rayon; sale = true; return P; },
      egouttoirs: function (L) { egs = L.map(function (x) { return { o: x, e: egouttoir(x) }; }); tPl = 1; return egs.map(function (x) { return x.e; }); },
      lumiere: function (l) { if (l.soleil) U.uSol.value.fromArray(l.soleil).normalize(); [['couleur', 'uCSol'], ['ciel', 'uCiel'], ['horizon', 'uHor'], ['sol', 'uTer']].forEach(function (x) { if (l[x[0]]) U[x[1]].value.setRGB(l[x[0]][0], l[x[0]][1], l[x[0]][2]); }); if (l.lampes) for (var i = 0; i < 4; i++) { var a = l.lampes[i]; if (a) { U.uLampe.value[i].set(a.p[0], a.p[1], a.p[2], a.f == null ? 1 : a.f); U.uCLampe.value[i].fromArray(a.c); } else U.uLampe.value[i].w = 0; } return P; },
      etat: function () { return { version: VERSION, intensite: S.R, vent: S.vent.slice(), angle: angle(dist.mediane || 2, Math.hypot(S.vent[0], S.vent[1]), S.altitude), mediane: dist.mediane, vitesse: vitesse(dist.mediane || 0, S.altitude), nombre: dist.nombre, impacts: dist.impacts, eau: dist.eau, visibilite: dist.visibilite, energie: dist.energie, montrees: Math.round(P.montrees), reelles: Math.round(P.reelles), egoutte: P.egoutte, abris: ABRI.n, qualite: q, images: images, temps: t }; },
      liberer: function () { racine.removeFromParent(); racine.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); [ABRI.cible, IMG.cible].forEach(function (c) { if (c) { if (c.depthTexture) c.depthTexture.dispose(); c.dispose(); } }); } };
    maj(0); return P;
  }

  var SAVOIR = {
    sujet: 'la pluie goutte par goutte', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-pluie.js',
    resume: 'Tailles des gouttes selon l\'intensité, vitesse de chute selon la taille et l\'altitude, forme aplatie, vent, abri sous les toits et les arbres, rideaux au loin, égouttage après l\'averse. Calcul pur testé sous Node, rendu three.js.',
    regles: ['La météo commande (KwFX_METEO), la pluie obéit : P.suivre(M). Une seule pluie par scène.', 'Une goutte qui tombe n\'est jamais une larme : ronde sous 1 mm, aplatie comme un petit pain au-dessus.', 'L\'intensité choisie est exactement l\'eau qui tombe : le nombre de gouttes est recalé sur elle.', 'Pas de pluie sous un toit : la carte d\'abri se refait quand le vent tourne, appeler P.abri() quand un objet bouge.', 'La longueur du trait vient de la vitesse et du temps de pose ; au ralenti, le trait redevient une goutte.', 'Dire combien de gouttes sont dessinées sur combien il y en a vraiment.'],
    pieges: ['Des traits tous pareils : c\'est la variété des tailles qui fait la pluie.', 'Empiler le calque de pluie de KwFX_METEO, fx.averse et ce module.', 'Un anti-crénelage temporel : les gouttes y laissent des traînées.'],
    sources: ['R. Gunn et G. Kinzer (1949) ; D. Atlas et coll. (1973) : vitesse des gouttes', 'J. Marshall et W. Palmer (1948) ; J. Joss et coll. (1968) : tailles des gouttes', 'K. Beard et C. Chuang (1987) : forme des gouttes', 'A. Réchou et coll. (2014), Atmospheric Measurement Techniques 7, 409-422 : la pluie à Gillot, Université de La Réunion (CC BY 3.0)', 'K. Garg et S. Nayar (2007) : ce que l\'œil voit d\'une goutte qui file', 'Météo-France La Réunion : record de Foc-Foc, 1 825 mm en 24 heures (janvier 1966)']
  };
  var API = { version: VERSION, vitesse: vitesse, densite: densite, forme: forme, masse: masse, energie: energie, oscillation: oscillation, weber: weber, casse: casse, chute: chute, duree: duree, angle: angle, distribution: distribution, classes: classes, melange: melange, egouttoir: egouttoir, ventSol: ventSol, genreDe: genreDe, GENRES: GENRES, PLUIES: PLUIES, pluie: pluie, creer: creer, savoir: SAVOIR };
  global.KwFX_PLUIE = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
