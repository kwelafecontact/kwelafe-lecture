/* KwFX Houle 1.1 : la mer de La Réunion, de la houle du large jusqu'au déferlement sur la barrière de corail.
 *
 * Deux parties. L'état de mer est du calcul pur (il se teste sans navigateur) ; le rendu se pose dans une scène three.js.
 *
 *   const E = KwFX_HOULE.etat({ type: 'australe' });          // ou { hauteur: 2.5, periode: 9, direction: 110, vent: 30, ventDir: 110 }
 *   E.hauteur(x, z, t);                                       // niveau de l'eau en un point du large (mètres)
 *   E.champ(x, z, t, out);                                    // hauteur, déplacement, normale, pli de la surface
 *   E.locale(profondeur);                                     // la houle par ce fond : gonfle-t-elle, déferle-t-elle ?
 *   KwFX_HOULE.longueur(15); KwFX_HOULE.celerite(15);         // théorie linéaire : 351 m et 23,4 m/s en eau profonde
 *   KwFX_HOULE.abri(fond, direction, periode, hauteur);       // ce qui reste de la houle derrière un récif ou une pointe
 *
 *   const V = KwFX_HOULE.creer({ THREE, scene, etat: E, fond: { l, h, pas, origine: [x, z], z, nature }, qualite: 0 | 1 | 2 });   // WebGLRenderer seulement
 *   // niveau: -4 pose la mer plus bas que zéro (le fond se compte toujours depuis la mer) ; V.terre.visible = false si le jeu dessine déjà sa côte
 *   V.soleil(direction, couleur, force); V.ciel(haut, bas);   // la lumière : la mer renvoie ce ciel
 *   V.maj(dt, x, z);                                          // à chaque image, avant le dessin ; (x, z) : là où le maillage doit être fin (sous l'œil)
 *   V.changer(E2);                                            // une autre mer, sans refaire le maillage
 *   V.regler({ gain, jour, ecume });                          // gain : l'exposition (avec KwFX Chaîne, environ 2,6)
 *   V.hauteur(x, z);                                          // le niveau de l'eau DESSINÉE, récif compris : pour une barque
 *   V.facteur(x, z); V.fond(x, z);                            // la part de la houle qui arrive là, et la profondeur
 *
 * Direction : d'où VIENT la houle, en degrés de boussole (0 = du nord, 90 = de l'est, 225 = du sud-ouest). Est = +x, nord = -z.
 * Hauteur : la hauteur significative Hs (moyenne du tiers des vagues les plus hautes), celle des bulletins de Météo-France.
 * Modèle : somme de trains d'ondes de Gerstner. Sur les petits fonds la houle ralentit, ses crêtes se resserrent, elle gonfle puis
 * déferle (0,78 fois la profondeur) et ne retrouve pas derrière le récif ce qu'elle a perdu dessus. Les types de mer sont des
 * REPÈRES sauf la houle australe ; ce n'est pas un outil de prévision. Coupe-circuit du rendu : ?houle=0.
 * Le rendu ne lit pas le réglage « Réduire les animations ». Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.3', G = 9.81, PI2 = Math.PI * 2, RAD = Math.PI / 180;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function alea(g) { var s = (g >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function param(n) { try { return new URLSearchParams(global.location.search).get(n); } catch (e) { return null; } }
  function voulu() { return param('houle') !== '0'; }

  /* ---- théorie linéaire des vagues (Airy) : la relation de dispersion w² = g k tanh(k d) ---- */
  function nombreOnde(T, d) {
    var w = PI2 / T, k0 = w * w / G, k, i, th;
    if (d == null || !isFinite(d) || k0 * d > 12) return k0;
    if (d <= 0) return Infinity;
    k = k0 / Math.sqrt(Math.tanh(k0 * d));
    for (i = 0; i < 10; i++) { th = Math.tanh(k * d); k -= (G * k * th - w * w) / (G * th + G * k * d * (1 - th * th)); }
    return k;
  }
  function longueur(T, d) { return PI2 / nombreOnde(T, d); }
  function celerite(T, d) { return (PI2 / T) / nombreOnde(T, d); }
  function groupe(T, d) { var k = nombreOnde(T, d), kd; if (d == null || !isFinite(d) || k * d > 12) return celerite(T) / 2; kd = k * d; return celerite(T, d) * 0.5 * (1 + 2 * kd / Math.sinh(2 * kd)); }
  /* la houle qui arrive sur un fond qui remonte ralentit, se resserre et grandit (coefficient de gonflement) */
  function gonflement(T, d) { return Math.sqrt(groupe(T) / groupe(T, d)); }
  /* elle déferle quand sa hauteur dépasse environ 0,78 fois la profondeur (critère classique de McCowan) */
  var INDICE = 0.78;
  function deferlement(H, d) { var max = INDICE * Math.max(0, d); return { deferle: H > max, hauteurMax: max, indice: INDICE }; }
  /* l'échelle de Douglas : le nom de l'état de la mer d'après la hauteur des vagues */
  var DOUGLAS = [[0, 'calme'], [0.1, 'ridée'], [0.5, 'belle'], [1.25, 'peu agitée'], [2.5, 'agitée'], [4, 'forte'], [6, 'très forte'], [9, 'grosse'], [14, 'très grosse'], [Infinity, 'énorme']];
  function douglas(Hs) { var i; if (!(Hs > 0)) return { degre: 0, nom: DOUGLAS[0][1] }; for (i = 1; i < DOUGLAS.length; i++) if (Hs <= DOUGLAS[i][0]) return { degre: i, nom: DOUGLAS[i][1] }; return { degre: 9, nom: 'énorme' }; }

  /* ---- les mers de La Réunion ---- */
  var TYPES = {
    lagon: { nom: 'Mer belle', hauteur: 0.4, periode: 6, direction: 235, etalement: 22, vent: 12, ventDir: 110, preuve: 'repère',
      note: 'Un jour calme sur la côte ouest, à l\'abri des alizés.' },
    alize: { nom: 'Houle d\'alizé', hauteur: 2.2, periode: 8.5, direction: 110, etalement: 18, vent: 35, ventDir: 110, preuve: 'repère',
      note: 'Les alizés d\'est-sud-est lèvent une mer courte sur les côtes est et sud, surtout en hiver austral.' },
    australe: { nom: 'Houle australe', hauteur: 4.5, periode: 15, direction: 225, etalement: 8, vent: 15, ventDir: 110, preuve: 'source',
      note: 'Née des dépressions des quarantièmes, elle arrive du sud-ouest en longs trains réguliers et frappe l\'ouest et le sud, parfois par grand beau temps. Avis de houle de Météo-France du 6 juillet 2020 : 4,5 à 5 m pour une période de 15 à 16 s.' },
    cyclonique: { nom: 'Houle cyclonique', hauteur: 6, periode: 12, direction: 30, etalement: 14, vent: 100, ventDir: 60, preuve: 'repère',
      note: 'Levée par un cyclone, elle vient le plus souvent du nord et de l\'est et arrive avant lui.' }
  };
  var CHAMPS = ['hauteur', 'periode', 'direction', 'etalement', 'vent', 'ventDir'];
  function vers(deg) { var a = (deg + 180) * RAD; return [Math.sin(a), -Math.cos(a)]; }       /* d'où elle vient -> où elle va (x = est, z = sud) */

  /* etat({ type, hauteur, periode, direction, etalement, vent, ventDir, fetch, raideur, trains, graine }) */
  function etat(o) {
    o = o || {}; var base = TYPES[o.type] || TYPES.lagon, c = { type: TYPES[o.type] ? o.type : null }, i, k;
    for (i = 0; i < CHAMPS.length; i++) { k = CHAMPS[i]; c[k] = o[k] != null && isFinite(+o[k]) ? +o[k] : base[k]; }
    c.hauteur = borne(c.hauteur, 0, 14); c.periode = borne(c.periode, 3, 22); c.vent = borne(c.vent, 0, 200); c.etalement = borne(c.etalement, 2, 60);
    c.fetch = borne(o.fetch == null ? 0.35 : +o.fetch, 0.05, 1);        /* mer du vent loin d'être pleinement levée près d'une île : repère */
    c.raideur = borne(o.raideur == null ? 0.9 : +o.raideur, 0, 1);      /* part du mouvement horizontal de Gerstner : 1 = orbites rondes, crêtes pointues */
    var N = Math.round(borne(o.trains == null ? 20 : +o.trains, 4, 32)), rnd = alea(o.graine == null ? 2026 : o.graine), U = c.vent / 3.6,
        HsV = 0.21 * U * U / G * c.fetch, TpV = Math.max(1.6, 0.73 * U * Math.sqrt(c.fetch) * 1.1),            /* Pierson-Moskowitz, réduit par le fetch */
        nV = U < 1 ? 0 : Math.max(2, Math.round(N * (HsV > c.hauteur ? 0.6 : 0.4))), nH = N - nV, ondes = [], grp, som, u, T, d, p, m0;
    function train(T, dirDeg, poids, type) { var kk = PI2 * PI2 / (G * T * T), v = vers(dirDeg); return { dx: v[0], dz: v[1], k: kk, a: poids, w: PI2 / T, phase: rnd() * PI2, T: T, type: type }; }
    /* la houle : des périodes serrées autour de la période de pic, des directions serrées autour de la direction */
    grp = []; for (i = 0; i < nH; i++) { u = nH > 1 ? i / (nH - 1) * 2 - 1 : 0; T = c.periode * (1 + 0.15 * u + 0.03 * (rnd() - 0.5)); d = c.direction + c.etalement * (rnd() * 2 - 1); p = Math.exp(-u * u * 1.7) * (0.75 + 0.5 * rnd()); grp.push(train(T, d, p, 'houle')); }
    som = 0; grp.forEach(function (g) { som += g.a; }); m0 = c.hauteur * c.hauteur / 16;
    grp.forEach(function (g) { g.a = Math.sqrt(2 * m0 * g.a / (som || 1)); ondes.push(g); });
    /* la mer du vent : des vagues plus courtes, dans toutes les directions autour du vent */
    grp = []; for (i = 0; i < nV; i++) { u = nV > 1 ? i / (nV - 1) : 0; T = TpV * Math.pow(0.36, u) * (0.92 + 0.16 * rnd()); d = c.ventDir + 38 * (rnd() * 2 - 1); p = Math.pow(T / TpV, 2.2) * (0.7 + 0.6 * rnd()); grp.push(train(Math.max(1.2, T), d, p, 'vent')); }
    som = 0; grp.forEach(function (g) { som += g.a; }); m0 = HsV * HsV / 16;
    grp.forEach(function (g) { g.a = Math.sqrt(2 * m0 * g.a / (som || 1)); ondes.push(g); });
    ondes.sort(function (a, b) { return b.T - a.T; });

    var E = { type: c.type, nom: c.type ? TYPES[c.type].nom : 'Mer réglée à la main', reglages: c, ondes: ondes, raideur: c.raideur, hauteurVent: HsV, periodeVent: TpV };
    function hs(liste) { var s = 0; (liste || ondes).forEach(function (g) { s += g.a * g.a / 2; }); return 4 * Math.sqrt(s); }
    E.hs = function () { return hs(); };
    /* champ(x, z, t, out) -> out = [hauteur, déplacement x, déplacement z, nx, ny, nz, pli]
       x et z sont les coordonnées « au repos » ; le point de la surface est en (x + out[1], out[0], z + out[2]).
       pli (jacobien) : 1 = surface au repos, près de 0 ou négatif = la crête se referme, c'est là que naît l'écume. */
    E.champ = function (x, z, t, out) {
      out = out || new Float64Array(7); var y = 0, ox = 0, oz = 0, sx = 0, sz = 0, jxx = 1, jzz = 1, jxz = 0, q = E.raideur, i, g, ph, co, si, ka;
      for (i = 0; i < ondes.length; i++) { g = ondes[i]; ph = g.k * (g.dx * x + g.dz * z) - g.w * t + g.phase; co = Math.cos(ph); si = Math.sin(ph); ka = g.k * g.a;
        y += g.a * co; ox -= q * g.a * g.dx * si; oz -= q * g.a * g.dz * si; sx -= ka * g.dx * si; sz -= ka * g.dz * si;
        jxx -= q * ka * g.dx * g.dx * co; jzz -= q * ka * g.dz * g.dz * co; jxz -= q * ka * g.dx * g.dz * co; }
      var nx = sz * jxz - jzz * sx, ny = jzz * jxx - jxz * jxz, nz = jxz * sx - sz * jxx, n = Math.hypot(nx, ny, nz) || 1;
      out[0] = y; out[1] = ox; out[2] = oz; out[3] = nx / n; out[4] = ny / n; out[5] = nz / n; out[6] = jxx * jzz - jxz * jxz; return out;
    };
    /* le niveau de l'eau à la verticale d'un point du monde (on remonte le déplacement horizontal en trois passes) */
    var tmp = new Float64Array(7);
    E.hauteur = function (x, z, t) { var u = x, v = z, i; for (i = 0; i < 3; i++) { E.champ(u, v, t, tmp); u = x - tmp[1]; v = z - tmp[2]; } return E.champ(u, v, t, tmp)[0]; };
    /* la hauteur significative mesurée sur la surface simulée : sert de contrôle (elle doit retrouver la hauteur demandée) */
    E.mesurer = function (n, graine) { var r = alea(graine || 7), s = 0, s2 = 0, i, y; n = n || 4000; for (i = 0; i < n; i++) { y = E.champ((r() - 0.5) * 9000, (r() - 0.5) * 9000, r() * 3600, tmp)[0]; s += y; s2 += y * y; } return 4 * Math.sqrt(Math.max(0, s2 / n - (s / n) * (s / n))); };
    /* la houle sur un fond de profondeur d (mètres) : elle gonfle, puis déferle */
    E.locale = function (d) { var Ks = d > 0 ? Math.min(2.2, gonflement(c.periode, d)) : 0, H = c.hauteur * Ks, b = deferlement(H, d); return { profondeur: d, gonflement: Ks, hauteur: Math.min(H, b.hauteurMax), deferle: b.deferle, longueur: d > 0 ? longueur(c.periode, d) : 0, celerite: d > 0 ? celerite(c.periode, d) : 0 }; };
    /* n trains pour un rendu léger : la houle et la mer du vent gardent chacune leur part et leur hauteur significative */
    E.pour = function (n) {
      function copie(g) { var q = {}, k; for (k in g) q[k] = g[k]; return q; }
      n = Math.max(1, Math.min(n | 0, ondes.length)); if (n >= ondes.length) return ondes.map(copie);
      var Ho = ondes.filter(function (g) { return g.type === 'houle'; }), Ve = ondes.filter(function (g) { return g.type === 'vent'; }),
          nv = Ve.length && n > 1 ? Math.max(1, Math.round(n * Ve.length / ondes.length)) : 0, nh = Ho.length ? Math.max(1, n - nv) : 0; if (!Ho.length) nv = n;
      function prendre(l, m) { var r = [], i, f; if (!m || !l.length) return r; m = Math.min(m, l.length); for (i = 0; i < m; i++) r.push(copie(l[Math.min(l.length - 1, Math.floor((i + 0.5) * l.length / m))])); f = hs(l) / (hs(r) || 1); r.forEach(function (g) { g.a *= f; }); return r; }
      return prendre(Ho, nh).concat(prendre(Ve, nv));
    };
    E.resume = function () { var H = hs(); return { nom: E.nom, hauteur: H, periode: c.periode, direction: c.direction, vent: c.vent, longueur: longueur(c.periode), celerite: celerite(c.periode), etat: douglas(H), maximale: H * 1.86, trains: ondes.length }; };
    return E;
  }
  /* ---- le fond et l'abri : ce que la houle rencontre avant d'arriver ---- */
  /* le gonflement, en version rapide (la même formule dans le shader) : exact à quelques centièmes près entre 0,5 m et le large */
  function gonfleVite(k0, d) { var x = Math.max(k0 * d, 0.004), t = borne((x - 0.15) / 1.45, 0, 1), s = t * t * (3 - 2 * t); return borne(Math.pow(4 * x, -0.25) * (1 - s) + s, 0.92, 2.2); }
  /* fond = { l, h, pas, origine: [x, z], z: altitudes en mètres (positif = terre, négatif = sous la mer), nature: 0 sable, 128 corail, 255 basalte }
     abri(fond, direction, periode, hauteur) -> pour chaque point, ce qui reste de la houle après le chemin parcouru depuis le large :
       hauteur : la hauteur des vagues sur place. La houle gonfle sur les petits fonds, déferle dès qu'elle dépasse 0,78 fois la
                 profondeur, et ne retrouve pas derrière le récif ce qu'elle a perdu dessus.
       ecume   : la hauteur perdue en déferlant sur le chemin, qui s'efface avec la distance (l'écume dérive puis disparaît).
       retard  : le retard de phase pris sur les petits fonds (radians) : les crêtes ralentissent et se resserrent. */
  /* sur un petit fond la houle ralentit et ses crêtes se resserrent : son nombre d'onde sur place (formule d'Eckart, à 5 % près) */
  function ondeLocale(k0, d) { return k0 / Math.sqrt(Math.tanh(Math.max(k0 * Math.max(d, 0.25), 1e-4))); }
  var PORTEE = 45;                                                               /* mètres pour que l'écume perde les deux tiers de sa force : repère */
  /* j0, j1 et vers_ (facultatifs) : seulement ces lignes, rangées dans un résultat déjà commencé (chaque ligne est indépendante) */
  function abri(fond, direction, periode, hauteur, j0, j1, vers_) {
    var l = fond.l, h = fond.h, n = l * h, loc = vers_ ? vers_.hauteur : new Float32Array(n), ecu = vers_ ? vers_.ecume : new Float32Array(n), v = vers(direction), k0 = nombreOnde(periode), Hs = hauteur == null ? 1 : Math.max(0, +hauteur),
        MAXP = Math.ceil(Math.hypot(l, h)) + 2, prof = new Float32Array(MAXP), att = Math.exp(-fond.pas / PORTEE), ret = vers_ ? vers_.retard : new Float32Array(n), i, j, s, np, px, py, ix, iy, d, terre, e, H, max, F, ks, R;
    for (j = j0 || 0; j < (j1 == null ? h : Math.min(h, j1)); j++) for (i = 0; i < l; i++) {
      np = 0; terre = false; px = i; py = j;
      for (s = 0; s < MAXP; s++) { ix = Math.round(px); iy = Math.round(py); if (ix < 0 || iy < 0 || ix >= l || iy >= h) break;
        d = -fond.z[iy * l + ix]; if (d <= 0.02) { if (s > 0) { terre = true; break; } d = 0.02; }
        prof[np++] = d; px -= v[0]; py -= v[1]; }
      e = terre ? Math.min(Hs, 0.12) : Hs; F = 0; H = e; R = 0;                  /* derrière une pointe : un reste de houle qui contourne (repère) */
      for (s = np - 1; s >= 0; s--) { d = prof[s]; ks = gonfleVite(k0, d); H = e * ks; max = INDICE * d; F *= att; if (H > max) { F += H - max; H = max; e = H / ks; } R += (ondeLocale(k0, d) - k0) * fond.pas; }
      loc[j * l + i] = fond.z[j * l + i] > -0.02 ? 0 : H; ecu[j * l + i] = F; ret[j * l + i] = R;
    }
    return { hauteur: loc, ecume: ecu, retard: ret, periode: periode, direction: direction, houle: Hs };
  }
  /* par petites tranches : fait(pas) rend vrai quand c'est fini ; jamais plus de quelques millisecondes d'affilée */
  function tranches(fait, fini) { var arret = false; (function suite() { var t = Date.now(), f = false; if (arret) return; while (!(f = fait()) && Date.now() - t < 4); if (f) fini(); else setTimeout(suite, 0); })(); return function () { arret = true; }; }
  /* le même calcul que abri(), sans arrêter l'image : dans un fil à part (Worker), sinon par tranches entre deux images. Rend de quoi l'annuler. */
  function abriDoux(fond, direction, periode, hauteur, fini) {
    var W = null, url = null, stop = null, clos = false;
    function ranger() { if (W) { W.terminate(); W = null; } if (url) { global.URL.revokeObjectURL(url); url = null; } }
    function parTranches() { var n = fond.l * fond.h, A = { hauteur: new Float32Array(n), ecume: new Float32Array(n), retard: new Float32Array(n), periode: periode, direction: direction, houle: hauteur }, j = 0;
      stop = tranches(function () { abri(fond, direction, periode, hauteur, j, j + 1, A); return ++j >= fond.h; }, function () { if (!clos) { clos = true; fini(A, 'tranches'); } }); }
    function secours() { ranger(); if (!clos && !stop) parTranches(); }
    try {
      if (param('houlefil') === '0' || !global.Worker || !global.Blob || !global.URL) throw 0;
      url = global.URL.createObjectURL(new global.Blob(['var G=' + G + ',PI2=' + PI2 + ',RAD=' + RAD + ',INDICE=' + INDICE + ',PORTEE=' + PORTEE + ';' + [borne, nombreOnde, vers, gonfleVite, ondeLocale, abri].join(';') +
        ';onmessage=function(e){var m=e.data,A=abri(m.f,m.d,m.p,m.h);postMessage(A,[A.hauteur.buffer,A.ecume.buffer,A.retard.buffer])}'], { type: 'text/javascript' }));
      W = new global.Worker(url);
      W.onmessage = function (e) { ranger(); if (!clos) { clos = true; fini(e.data, 'fil'); } };
      W.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); secours(); };
      W.postMessage({ f: { l: fond.l, h: fond.h, pas: fond.pas, z: fond.z }, d: direction, p: periode, h: hauteur });
    } catch (e) { secours(); }
    return function () { clos = true; ranger(); if (stop) stop(); };
  }

  /* ---- rendu three.js (WebGLRenderer) ---- */
  var BRUIT = [
    'float kwH(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }',
    'float kwB(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(kwH(i), kwH(i + vec2(1., 0.)), f.x), mix(kwH(i + vec2(0., 1.)), kwH(i + vec2(1., 1.)), f.x), f.y); }',
    'float kwF(vec2 p){ return kwB(p)*.5 + kwB(p*2.03 + 7.1)*.3 + kwB(p*4.1 + 3.7)*.2; }'
  ].join('\n');
  var COMMUN = [
    'uniform vec4 uOndeA[NB]; uniform vec4 uOndeB[NB]; uniform float uTemps, uRaideur, uHs, uKp, uWp; uniform sampler2D tFond; uniform sampler2D tRetard; uniform vec4 uFondBoite; uniform float uFondActif; uniform float uLarge;',
    '/* le fond sous un point : x = profondeur en mètres, y = nature, z = hauteur des vagues sur place, w = écume laissée par le déferlement.',
    '   Hors de la carte du fond, le bord se prolonge : la côte continue tout droit. Avec uLarge (en mètres), c\'est le large qui prend la suite, en autant de mètres. */',
    'vec2 kwUv(vec2 p){ return clamp((p - uFondBoite.xy) / uFondBoite.zw, vec2(.002), vec2(.998)); }',
    'vec4 kwFond(vec2 p){ if (uFondActif < .5) return vec4(400., 0., uHs, 0.); vec4 t = texture2D(tFond, kwUv(p)); vec4 f = vec4(t.r*t.r*64., t.g, t.b*t.b*16., t.a*t.a*4.); if (uLarge < 1.) return f; vec2 h = max(uFondBoite.xy - p, p - uFondBoite.xy - uFondBoite.zw); return mix(f, vec4(60., f.y, uHs, 0.), smoothstep(0., uLarge, max(h.x, h.y))); }',
    'float kwRetard(vec2 p){ return uFondActif < .5 ? 0. : texture2D(tRetard, kwUv(p)).r; }',
    '/* ce que le fond fait à la houle : la part de sa hauteur du large qui arrive ici */',
    'float kwFacteur(vec4 f){ return f.z / max(uHs, .02) * smoothstep(0., .12, f.x); }',
    '/* le nombre d\'onde sur place : la houle ralentit sur les petits fonds, ses crêtes se resserrent (la mer du vent, courte, ne le sent pas) */',
    'float kwOnde(float k, float d, float houle){ return mix(k, k / sqrt(tanh(clamp(k*max(d, .25), 1e-4, 8.))), houle); }'
  ].join('\n');
  var VS_MER = [
    '#define NB __NB__', 'attribute float maille;', COMMUN, 'uniform vec2 uCentre; uniform float uNiveau, uEch; uniform vec2 uDec; varying vec3 vMonde; varying vec2 vRepos; varying float vFact; varying float vRet;', '#include <fog_pars_vertex>',
    'void main(){ vec2 p0 = position.xz + uCentre; vec4 f = kwFond(p0); float fa = kwFacteur(f); float ret = kwRetard(p0); vec3 dep = vec3(0.);',
    '  for (int i = 0; i < NB; i++) { vec4 A = uOndeA[i]; vec4 B = uOndeB[i]; float ho = 1. - B.z; float kl = kwOnde(A.z, f.x, ho);',
    '    float filtre = clamp(6.2832/(kl*maille*2.6) - .55, 0., 1.);                                    /* pas d\'onde plus courte que la maille */',
    '    float a = A.w*filtre*fa; float ph = A.z*dot(A.xy, p0) + ret*(B.x/uWp)*ho - B.x*uTemps + B.y; dep.y += a*cos(ph); dep.xz -= uRaideur*a*A.xy*sin(ph); }',
    '  vec3 P = vec3(p0.x + dep.x, dep.y + uNiveau, p0.y + dep.z); vMonde = P; vRepos = p0; vFact = fa; vRet = ret;',
    '  vec4 mvPosition = viewMatrix * vec4((P + vec3(uDec.x, 0., uDec.y))*uEch, 1.); gl_Position = projectionMatrix * mvPosition;', '  #include <fog_vertex>', '}'
  ].join('\n');
  var FS_MER = [
    '#define NB __NB__', '#define ND __ND__', '#define QUAL __QUAL__', COMMUN, BRUIT,
    'uniform float uEch; uniform vec2 uDec;', 'uniform vec3 uSoleilDir, uSoleilCol, uCielHaut, uCielBas, uEauLarge, uEauClaire; uniform float uVent, uJour, uSeuil, uEcume, uGain, uSigV, uSeuilM, uCouvM, uMssFin; uniform vec2 uVentDir;',
    'uniform vec4 uDetA[ND]; uniform vec4 uDetB[ND];',
    'varying vec3 vMonde; varying vec2 vRepos; varying float vFact; varying float vRet;', '#include <fog_pars_fragment>',
    'vec3 kwCiel(vec3 r){ float h = max(r.y, 0.); vec3 c = mix(uCielBas, uCielHaut, pow(h, .42)); float s = max(dot(r, uSoleilDir), 0.); return c + uSoleilCol * (pow(s, 12.)*.06 + pow(s, 90.)*.25); }',
    '/* le fond vu à travers l\'eau : sable ridé, pâtés de corail, dalle de basalte */',
    'vec3 kwSol(vec2 p, float nature, float d){ float rides = sin(p.x*1.9 + kwF(p*.21)*7.) * .5 + .5; vec3 sable = vec3(.78, .72, .58) * (.86 + .16*rides*smoothstep(8., .5, d));',
    '  float dens = smoothstep(0., .5, nature) * (1. - smoothstep(.55, .9, nature));                     /* la carte donne la densité du corail, le dessin fait les pâtés */',
    '  float pates = smoothstep(1. - dens*.7, 1.08 - dens*.7, kwB(p*.21 + 3.)*.62 + kwB(p*.55 + 8.)*.38 + .12*(kwB(p*1.9) - .5));',
    '  vec3 corail = mix(vec3(.44, .35, .2), vec3(.3, .31, .17), kwB(p*.4)) * (.72 + .5*kwB(p*1.7)); vec3 c = mix(sable, corail, pates);',
    '  vec3 basalte = vec3(.05, .05, .055) * (.6 + .9*kwF(p*.35)); return mix(c, basalte, smoothstep(.55, .9, nature)); }',
    'void main(){',
    '  vec3 oeil = cameraPosition / uEch - vec3(uDec.x, 0., uDec.y);',
    '  float dist = length(oeil - vMonde); vec2 gx = dFdx(vRepos), gy = dFdy(vRepos); float pix = sqrt(length(gx)*length(gy)); vec4 fond = kwFond(vRepos);        /* le fond relu au pixel : le récif garde ses détails */',
    '  float d = fond.x;',
    '  /* la pente et le pli de la surface, recalculés ici avec tous les trains que le pixel peut porter */',
    '  float sx = 0., sz = 0., jxx = 1., jzz = 1., jxz = 0., haut = 0., hautV = 0.;',
    '  for (int i = 0; i < NB; i++) { vec4 A = uOndeA[i]; vec4 B = uOndeB[i]; float ho = 1. - B.z; float kl = kwOnde(A.z, d, ho); float fp = abs(dot(gx, A.xy)) + abs(dot(gy, A.xy)); float filtre = clamp((6.2832/(kl*fp + 1e-5) - 1.)/2.5, 0., 1.); float a = A.w*filtre*vFact; float ka = kl*a;',
    '    float ph = A.z*dot(A.xy, vRepos) + vRet*(B.x/uWp)*ho - B.x*uTemps + B.y + B.z*2.4*(kwB(vRepos*A.z*.05 + B.y) - .5); float c = cos(ph), s = sin(ph); haut += a*c; hautV += a*c*B.z; sx -= ka*A.x*s; sz -= ka*A.y*s;',
    '    jxx -= uRaideur*ka*A.x*A.x*c; jzz -= uRaideur*ka*A.y*A.y*c; jxz -= uRaideur*ka*A.x*A.y*c; }',
    '  float pli = jxx*jzz - jxz*jxz;',
    '  /* le clapot fin que le maillage ne porte pas : de petits trains de vaguelettes levés par le vent, calculés au pixel.',
    '     Ce que le pixel ne peut plus montrer (trop loin) devient de la rugosité : l\'éclat du soleil s\'élargit. */',
    '  float abrite = mix(.5, 1., smoothstep(0., .6, vFact)); float nonvu = uMssFin;',
    '  vec2 pd = vRepos + .35*vec2(kwF(vRepos*.25 + 2.), kwF(vRepos*.25 + 9.4));                      /* les vaguelettes ne sont pas des règles : leurs crêtes ondulent */',
    '  for (int i = 0; i < ND; i++) { vec4 A = uDetA[i]; vec4 B = uDetB[i]; float fp = abs(dot(gx, A.xy)) + abs(dot(gy, A.xy)); float filtre = clamp((6.2832/(A.z*fp + 1e-5) - 2.5)/4., 0., 1.);',
    '    vec2 pg = pd*A.z*.06 + B.y; float ph = A.z*dot(A.xy, pd) - B.x*uTemps + B.y + 3.*kwB(pg); float pk = .5 + .5*sin(ph);       /* la phase dérive, la crête est courte : pas de quadrillage */',
    '    float s = cos(ph)*(.35 + 1.3*pk*pk)*1.27*A.w*abrite*(.35 + 1.3*kwB(pg*.6 + 4.7));                /* profil pointu, par paquets */',
    '    sx -= s*A.x*filtre; sz -= s*A.y*filtre; nonvu += (1. - filtre)*A.w*A.w*.5; }',
    '  #if QUAL > 0',
    '  float pres = 1. - smoothstep(40., 500., dist); vec2 q1 = vRepos*.9 + uTemps*vec2(.35, .22); float e = .22;',
    '  vec2 rid = vec2(kwF(q1 + vec2(e, 0.)) - kwF(q1 - vec2(e, 0.)), kwF(q1 + vec2(0., e)) - kwF(q1 - vec2(0., e)));',
    '  sx += rid.x * (.03 + .16*uVent) * pres; sz += rid.y * (.03 + .16*uVent) * pres;',
    '  #endif',
    '  vec3 n = normalize(vec3(sz*jxz - jzz*sx, max(jzz*jxx - jxz*jxz, .05), jxz*sx - sz*jxx));',
    '  vec3 v = normalize(oeil - vMonde); float nv = max(dot(n, v), 0.);',
    '  /* une mer rugueuse ne fait pas miroir à l\'horizon : ce que le pixel ne montre plus adoucit le reflet et le relève vers le ciel */',
    '  float sig = sqrt(nonvu*abrite*abrite + .006*smoothstep(150., 2500., dist));',
    '  float sf_ = min(sig, .14); float fres = .02 + .98*pow(1. - nv, 5.*exp(-2.69*sf_)) / (1. + 22.7*pow(sf_, 1.5));',
    '  vec3 r = reflect(-v, n); r.y = abs(r.y) + .02 + sig*.8; r = normalize(r); vec3 reflet = kwCiel(r);',
    '  /* l\'éclat du soleil : lobe étroit de près, plus large au loin où les vaguelettes ne se voient plus une à une */',
    '  float rug = max(sig, .035); vec3 hv = normalize(v + uSoleilDir); float nh = max(dot(n, hv), 0.); float a2 = rug*rug; float dd = nh*nh*(a2 - 1.) + 1.;',
    '  float eclat = a2/(3.1416*dd*dd) * max(dot(n, uSoleilDir), 0.) * (.02 + .98*pow(1. - max(dot(hv, v), 0.), 5.)); eclat = min(eclat, 60.) * uJour;',
    '  /* la couleur de l\'eau : le fond dans le lagon, le bleu du large au-delà, la crête qui s\'éclaire à contre-jour */',
    '  vec3 lum = uSoleilCol*max(uSoleilDir.y, .1)*.55 + uCielHaut*.72;',
    '  vec2 pf = vRepos + n.xz * min(d, 6.) * .55; vec3 sol = kwSol(pf, fond.y, d);',
    '  float caus = 0.;', '  #if QUAL > 0', '  { vec2 c1 = pf*1.7 + uTemps*vec2(.3, .2), c2 = pf*2.4 - uTemps*vec2(.25, .3); float m = abs(kwF(c1) - kwF(c2 + 3.1)); caus = smoothstep(.07, 0., m) * smoothstep(7., .4, d) * uJour * (1. - smoothstep(.15, .6, pix)); }', '  #endif',
    '  sol *= (.94 + .55*caus) * (uSoleilCol*max(uSoleilDir.y, .12)*.85 + uCielHaut*.6);',
    '  float de = max(d + haut*smoothstep(.3, 2.5, d), .03);                                          /* sous la crête il y a plus d\'eau que sous le creux : la vague se lit dans la couleur */',
    '  vec3 absorb = exp(-de * 2.2 * vec3(.42, .085, .055)); vec3 diffus = uEauClaire * lum;           /* la lumière descend puis remonte : elle traverse plus de deux fois la profondeur */',
    '  vec3 large = uEauLarge * lum;',
    '  float amp = .5*uHs*vFact + .04; float hn = haut / amp;                                        /* où l\'on est dans la vague : creux -1, crête +1 et plus */',
    '  float bande = 1. + .2*clamp(hn*.6, -1., 1.)*smoothstep(.3, 1.5, uHs*vFact);                       /* la crête renvoie un peu plus de lumière que le creux : la houle se lit de loin */',
    '  vec3 corps = sol*absorb + (diffus*(1. - exp(-de*.22))*exp(-de*.035) + large*(1. - exp(-de*.035)))*bande;',
    '  float contre = pow(max(dot(v, -normalize(vec3(uSoleilDir.x, 0., uSoleilDir.z))), 0.), 3.);',
    '  corps += uEauClaire * uSoleilCol * smoothstep(.3, 1.6, hn) * smoothstep(.3, 1.5, uHs*vFact) * (.12 + .7*contre) * uJour * .55;',
    '  /* l\'eau brassée par le déferlement : laiteuse, turquoise, pleine de bulles */',
    '  float brasse = min(.6, fond.w*.3) * smoothstep(.02, .3, d); corps = mix(corps, vec3(.5, .8, .78)*lum, brasse);',
    '  vec3 c = mix(corps, reflet, fres) + uSoleilCol * eclat;',
    '  /* l\'écume. Trois origines : les moutons du vent (la surface se referme), le rouleau (la houle dépasse ce que le fond porte),',
    '     la nappe que le déferlement laisse derrière lui. Elle se dessine en dentelle : des filaments blancs autour de trous d\'eau. */',
    '  float w1 = abs(kwF(vRepos*.33 + uTemps*vec2(.03, .02)) - kwF(vRepos*.47 + 5.3 - uTemps*vec2(.02, .035)));',
    '  #if QUAL > 0', '  float w2 = abs(kwB(vRepos*2.3 + 1.7) - kwB(vRepos*3.1 - uTemps*.06));', '  #else', '  float w2 = w1;', '  #endif',
    '  float loin = smoothstep(.35, 1.6, pix);                                                        /* de loin le détail ne se voit plus : on garde sa moyenne */',
    '  /* les moutons : des paquets d\'écume allongés le long des crêtes, qui filent sous le vent. Leur part de la mer suit la force du vent ;',
    '     ils préfèrent le haut des vagues. */',
    '  vec2 pw = vec2(dot(vRepos, uVentDir), dot(vRepos, vec2(-uVentDir.y, uVentDir.x)));',
    '  float champM = kwF(vec2(pw.x*.13 - uTemps*.55, pw.y*.045 + 2.)) + .05*clamp(hn, -1., 1.5) + .04*(kwB(vRepos*.9) - .5);',
    '  float moutons = smoothstep(uSeuilM, uSeuilM + .05, champM) * step(.0005, uCouvM) * smoothstep(.25, .6, vFact);',
    '  float sillage = smoothstep(uSeuilM - .13, uSeuilM, champM) * step(.0005, uCouvM) * smoothstep(.25, .6, vFact) * .3;             /* l\'écume qui reste derrière le mouton */',
    '  moutons = mix(moutons, min(1., uCouvM*1.3), loin); sillage = mix(sillage, min(1., uCouvM), loin);',
    '  /* par vent de tempête, l\'écume s\'étire en longues traînées dans le lit du vent */',
    '  float trainees = smoothstep(.56, .8, kwF(vec2(pw.x*.022 - uTemps*.2, pw.y*.6))) * smoothstep(.55, 1., uVent) * .45;',
    '  float lim = .78*max(d, .02); float casse = smoothstep(.86, .99, fond.z / lim) * smoothstep(.1, .7, fond.z);          /* la houle est à sa limite : elle déferle ici */',
    '  float rouleau = casse * smoothstep(.05, .65, hn);',
    '  float nappe = (1. - exp(-fond.w*1.2)) * smoothstep(.02, .2, d) * .85 * (.4 + .6*smoothstep(-1.2, .3, hn));         /* plus dense derrière la vague qui vient de passer */',
    '  float couv = clamp((nappe + trainees + sillage) * uEcume, 0., 1.);',
    '  float s1 = .2*couv + .27*couv*couv*couv*couv, s2 = s1*.8;',
    '  float dent = max(1. - smoothstep(s1*.5, s1, w1), (1. - smoothstep(s2*.5, s2, w2))*.85*smoothstep(.3, .7, couv));',
    '  dent = mix(dent, couv*.8, loin);',
    '  float ecume = max(dent, max(rouleau, moutons) * uEcume * (.8 + .2*dent));',
    '  /* la frange du rivage : un liseré de dentelle qui avance et recule avec la vaguelette */',
    '  float bord = d + sin(uTemps*.55 + kwB(vRepos*.05)*6.)*.05; float frange = smoothstep(.2, .02, bord) * smoothstep(0., .015, d) * (.45 + .55*min(1., fond.z*4.));',
    '  float sf = .05 + .3*frange; ecume = max(ecume, (1. - smoothstep(sf*.5, sf, min(w1, w2*1.3))) * smoothstep(.05, .5, frange));',
    '  ecume *= .82 + .36*kwB(vRepos*7. + uTemps*.1) * (1. - loin);                                     /* le grain des bulles */',
    '  vec3 blanc = vec3(.93, .96, .97) * (uSoleilCol*max(uSoleilDir.y, .1)*.8 + uCielHaut*.75) * (.84 + .16*(1. - w2*3.));',
    '  c = mix(c, blanc, clamp(ecume, 0., 1.));',
    '  gl_FragColor = vec4(c * uGain, 1.);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '  #include <fog_fragment>', '}'
  ].join('\n');
  var VS_TERRE = ['attribute float nature; uniform float uNiveau; varying vec3 vMonde; varying vec3 vNor; varying float vNat;', '#include <fog_pars_vertex>',
    'void main(){ vMonde = position; vNor = normal; vNat = nature; vec4 mvPosition = viewMatrix * vec4(position + vec3(0., uNiveau, 0.), 1.); gl_Position = projectionMatrix * mvPosition;', '  #include <fog_vertex>', '}'].join('\n');
  var FS_TERRE = [BRUIT, 'uniform vec3 uSoleilDir, uSoleilCol, uCielHaut; uniform float uMouille, uTemps, uGain; varying vec3 vMonde; varying vec3 vNor; varying float vNat;', '#include <fog_pars_fragment>',
    'void main(){ if (vMonde.y < -1.2) discard; vec2 p = vMonde.xz; float g = kwF(p*.6), g2 = kwF(p*.07 + 9.), grain = kwB(p*11.) - .5, pas_ = smoothstep(.62, .8, kwB(p*1.6 + 4.));',
    '  vec3 sable = mix(vec3(.86, .75, .56), vec3(.76, .64, .46), g2) * (.93 + .1*g + .09*grain - .05*pas_); vec3 basalte = vec3(.055, .052, .055) * (.55 + 1.1*kwF(p*.45)) + vec3(.02)*step(.72, kwB(p*2.3));',
    '  vec3 alb = mix(sable, basalte, smoothstep(.75, .95, vNat)); alb = mix(alb, vec3(.4, .34, .22)*(.7 + .5*g), smoothstep(.3, .6, vNat)*(1. - smoothstep(.75, .95, vNat)));',
    '  float vert = smoothstep(2.2, 4.2, vMonde.y + g2*1.6) * (1. - smoothstep(.75, .95, vNat)*.55) * smoothstep(.72, .93, normalize(vNor).y + .12*(g - .5));       /* la falaise reste nue */',
    '  alb *= mix(.75 + .5*kwB(vec2(p.x*.4 + p.y, vMonde.y*1.3)), 1., smoothstep(.6, .9, normalize(vNor).y));                 /* les coulées empilées se lisent dans la paroi */',
    '  vert = vert; alb = mix(alb, mix(vec3(.09, .17, .06), vec3(.2, .24, .09), kwF(p*.3)) * (.8 + .5*kwB(p*3.)), vert);',
    '  float humide = smoothstep(uMouille + .35, uMouille - .05, vMonde.y); alb *= 1. - .4*humide;',
    '  vec3 n = normalize(vNor + vec3(kwB(p*1.3) - .5, 0., kwB(p*1.3 + 5.) - .5)*mix(.09, .3, smoothstep(.75, .95, vNat)) + vec3(kwB(p*9.) - .5, 0., kwB(p*9. + 5.) - .5)*.12*(1. - humide)); float ndl = max(dot(n, uSoleilDir), 0.);',
    '  vec3 ciel = mix(uCielHaut, vec3(dot(uCielHaut, vec3(.33))), .45) * 1.25;                          /* la lumière du ciel : moins bleue que le zénith */',
    '  vec3 c = alb * (uSoleilCol*ndl + ciel*(.2 + .16*n.y)); vec3 v = normalize(cameraPosition - vMonde); float nv = max(dot(vec3(0., 1., 0.), v), 0.);',
    '  c = mix(c, mix(ciel*1.6, uSoleilCol*.5, .2), humide * (.04 + .5*pow(1. - nv, 4.)));                 /* le sable mouillé renvoie le ciel */',
    '  c += uSoleilCol * pow(max(dot(n, normalize(v + uSoleilDir)), 0.), 60.) * humide * .5 * ndl;',
    '  gl_FragColor = vec4(c * uGain, 1.);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '  #include <fog_fragment>', '}'].join('\n');

  function creer(o) {
    o = o || {}; var T3 = o.THREE; if (!voulu() || !T3 || !o.scene || !o.etat) return null;
    var qual = o.qualite == null ? 2 : borne(o.qualite | 0, 0, 2), NB = [8, 14, 20][qual], ND = [8, 12, 16][qual], NR = [110, 180, 260][qual], NT = [128, 192, 240][qual], R0 = o.pres || 4, RMAX = o.rayon || 7000,
        E = o.etat, grp = new T3.Group(), libere = [], temps = 0, F = o.fond || null, A = null, texFond = null, donnees = null, texRet = null, retards = null, trains = [], i, j;
    o.scene.add(grp);
    /* le maillage : des anneaux de plus en plus larges autour du point regardé, fins là où l'on regarde */
    var nv = NR * NT + 1, pos = new Float32Array(nv * 3), mail = new Float32Array(nv), idx = [], r, rp, a, k = 1;
    mail[0] = R0;
    for (i = 0; i < NR; i++) { r = R0 * Math.pow(RMAX / R0, i / (NR - 1)); rp = i ? R0 * Math.pow(RMAX / R0, (i - 1) / (NR - 1)) : 0;
      for (j = 0; j < NT; j++, k++) { a = j / NT * PI2 + (i % 2) * Math.PI / NT; pos[k * 3] = Math.cos(a) * r; pos[k * 3 + 2] = Math.sin(a) * r; mail[k] = Math.max(r - rp, r * PI2 / NT); } }
    for (j = 0; j < NT; j++) idx.push(0, 1 + (j + 1) % NT, 1 + j);
    for (i = 0; i < NR - 1; i++) for (j = 0; j < NT; j++) { var p = 1 + i * NT + j, q = 1 + i * NT + (j + 1) % NT, p2 = p + NT, q2 = q + NT; idx.push(p, q, p2, q, q2, p2); }
    var geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(pos, 3)); geo.setAttribute('maille', new T3.BufferAttribute(mail, 1)); geo.setIndex(idx); libere.push(geo);
    var U = T3.UniformsUtils.merge([T3.UniformsLib.fog, {}]), oa = new Float32Array(NB * 4), ob = new Float32Array(NB * 4);
    U.uOndeA = { value: oa }; U.uOndeB = { value: ob }; U.uTemps = { value: 0 }; U.uRaideur = { value: 0.9 }; U.uHs = { value: 1 }; U.uKp = { value: 0.05 }; U.uCentre = { value: new T3.Vector2() }; U.uNiveau = { value: +o.niveau || 0 }; U.uEch = { value: +o.echelle || 1 }; U.uDec = { value: new T3.Vector2(o.decalage ? +o.decalage[0] : 0, o.decalage ? +o.decalage[1] : 0) };
    U.tFond = { value: null }; U.tRetard = { value: null }; U.uWp = { value: 1 }; U.uFondBoite = { value: new T3.Vector4(0, 0, 1, 1) }; U.uFondActif = { value: 0 }; U.uLarge = { value: Math.max(0, +o.large || 0) };
    U.uSoleilDir = { value: new T3.Vector3(0.3, 0.8, 0.4).normalize() }; U.uSoleilCol = { value: new T3.Vector3(1.4, 1.3, 1.15) }; U.uCielHaut = { value: new T3.Vector3(0.2, 0.42, 0.8) }; U.uCielBas = { value: new T3.Vector3(0.62, 0.76, 0.92) };
    U.uEauLarge = { value: new T3.Vector3(0.012, 0.07, 0.16) }; U.uEauClaire = { value: new T3.Vector3(0.05, 0.42, 0.44) }; U.uVent = { value: 0.2 }; U.uJour = { value: 1 }; U.uSeuil = { value: 0.8 }; var da = new Float32Array(ND * 4), db = new Float32Array(ND * 4);
    U.uDetA = { value: da }; U.uDetB = { value: db }; U.uSigV = { value: 0.1 }; U.uMssFin = { value: 0.001 }; U.uSeuilM = { value: 3 }; U.uCouvM = { value: 0 }; U.uVentDir = { value: new T3.Vector2(1, 0) }; U.uEcume = { value: 1 }; U.uGain = { value: 1 };
    var mat = new T3.ShaderMaterial({ uniforms: U, vertexShader: VS_MER.replace('__NB__', NB), fragmentShader: FS_MER.replace('__NB__', NB).replace('__ND__', ND).replace('__QUAL__', qual), fog: true }); libere.push(mat);
    var mer = new T3.Mesh(geo, mat); mer.frustumCulled = false; mer.renderOrder = 2; grp.add(mer);
    /* la terre : le même fond, vu au-dessus de l'eau */
    var terre = null, UT = null;
    if (F && o.terre !== false) {
      var gl = new T3.PlaneGeometry((F.l - 1) * F.pas, (F.h - 1) * F.pas, F.l - 1, F.h - 1); gl.rotateX(-Math.PI / 2); var pp = gl.attributes.position, nat = new Float32Array(F.l * F.h);
      var LOIN = o.prolonge == null ? 9000 : +o.prolonge, ci, cj;                 /* le bord de la carte se prolonge : la côte continue tout droit jusqu'à l'horizon */
      for (i = 0; i < F.l * F.h; i++) { ci = i % F.l; cj = Math.floor(i / F.l); pp.setY(i, F.z[i]); pp.setX(i, F.origine[0] + ci * F.pas + (ci === 0 ? -LOIN : ci === F.l - 1 ? LOIN : 0)); pp.setZ(i, F.origine[1] + cj * F.pas + (cj === 0 ? -LOIN : cj === F.h - 1 ? LOIN : 0)); nat[i] = (F.nature ? F.nature[i] : 0) / 255; }
      gl.setAttribute('nature', new T3.BufferAttribute(nat, 1)); gl.computeVertexNormals(); libere.push(gl);
      UT = T3.UniformsUtils.merge([T3.UniformsLib.fog, {}]); UT.uSoleilDir = U.uSoleilDir; UT.uSoleilCol = U.uSoleilCol; UT.uCielHaut = U.uCielHaut; UT.uMouille = { value: 0.3 }; UT.uTemps = U.uTemps; UT.uGain = U.uGain; UT.uNiveau = U.uNiveau;
      var mt = new T3.ShaderMaterial({ uniforms: UT, vertexShader: VS_TERRE, fragmentShader: FS_TERRE, fog: true }); libere.push(mt);
      terre = new T3.Mesh(gl, mt); terre.renderOrder = 1; grp.add(terre);
    }
    if (F) {
      donnees = new Uint8Array(F.l * F.h * 4); texFond = new T3.DataTexture(donnees, F.l, F.h, T3.RGBAFormat); texFond.magFilter = texFond.minFilter = T3.LinearFilter; texFond.wrapS = texFond.wrapT = T3.ClampToEdgeWrapping; libere.push(texFond);
      retards = new Uint16Array(F.l * F.h * 4); texRet = new T3.DataTexture(retards, F.l, F.h, T3.RGBAFormat, T3.HalfFloatType); texRet.magFilter = texRet.minFilter = T3.LinearFilter; texRet.wrapS = texRet.wrapT = T3.ClampToEdgeWrapping; libere.push(texRet); U.tRetard.value = texRet;
      U.tFond.value = texFond; U.uFondBoite.value.set(F.origine[0], F.origine[1], (F.l - 1) * F.pas, (F.h - 1) * F.pas); U.uFondActif.value = 1;
    }
    /* option large : de 0 (sur la carte) à 1 (plus loin que o.large mètres du bord), comme dans le shader */
    function auLarge(x, z) { var L = U.uLarge.value, h, t; if (!F || L < 1) return 0; h = Math.max(F.origine[0] - x, x - F.origine[0] - (F.l - 1) * F.pas, F.origine[1] - z, z - F.origine[1] - (F.h - 1) * F.pas); t = borne(h / L, 0, 1); return t * t * (3 - 2 * t); }
    function fondSous(x, z) { if (!F) return 400; var e = auLarge(x, z); if (e >= 1) return 60; return surCarte(x, z) * (1 - e) + 60 * e; }
    function surCarte(x, z) { var u = borne(Math.round((x - F.origine[0]) / F.pas), 0, F.l - 1), v = borne(Math.round((z - F.origine[1]) / F.pas), 0, F.h - 1); return -F.z[v * F.l + u]; }
    function case_(x, z) { return borne(Math.round((z - F.origine[1]) / F.pas), 0, F.h - 1) * F.l + borne(Math.round((x - F.origine[0]) / F.pas), 0, F.l - 1); }
    function facteur(x, z) { if (!F || !A) return 1; var e = auLarge(x, z); return A.hauteur[case_(x, z)] / Math.max(E.hs(), 0.02) * (1 - e) + e; }
    /* le niveau de l'eau telle qu'elle est dessinée : les mêmes trains, la même hauteur sur place, le même retard sur les petits fonds */
    function niveau(x, z) {
      var fa = 1, ret = 0, wp = PI2 / E.reglages.periode, q = E.raideur, u = x, v = z, y = 0, ox, oz, p, i, g, ph, ho;
      if (F && A) { i = case_(x, z); fa = facteur(x, z); ret = A.retard[i]; }
      for (p = 0; p < 3; p++) { y = 0; ox = 0; oz = 0;
        for (i = 0; i < trains.length; i++) { g = trains[i]; ho = g.type === 'vent' ? 0 : 1; ph = g.k * (g.dx * u + g.dz * v) + ret * (g.w / wp) * ho - g.w * temps + g.phase; y += g.a * fa * Math.cos(ph); ox -= q * g.a * fa * g.dx * Math.sin(ph); oz -= q * g.a * fa * g.dz * Math.sin(ph); }
        u = x - ox; v = z - oz; }
      return y + U.uNiveau.value;
    }
    /* la carte du fond pour la carte graphique : profondeur, nature, hauteur de la houle, écume, retard */
    var demande = null, annuler = null, parVoie = null;
    function ecrire(B, de, a, hs) { for (var i = de; i < a; i++) { var d = -F.z[i]; donnees[i * 4] = Math.round(255 * Math.sqrt(borne(d, 0, 64) / 64)); donnees[i * 4 + 1] = F.nature ? F.nature[i] : 0; donnees[i * 4 + 2] = Math.round(255 * Math.sqrt(borne(B ? B.hauteur[i] : d > 0.02 ? hs : 0, 0, 16) / 16)); donnees[i * 4 + 3] = B ? Math.round(255 * Math.sqrt(borne(B.ecume[i], 0, 4) / 4)) : 0; retards[i * 4] = B ? T3.DataUtils.toHalfFloat(Math.min(B.retard[i], 60000)) : 0; } }
    function montrer() { texFond.needsUpdate = true; texRet.needsUpdate = true; }
    function changer(E2) {
      E = E2 || E; var l = E.pour(NB), c = E.reglages, g; trains = l;
      for (i = 0; i < NB; i++) { g = l[i]; oa[i * 4] = g ? g.dx : 1; oa[i * 4 + 1] = g ? g.dz : 0; oa[i * 4 + 2] = g ? g.k : 1; oa[i * 4 + 3] = g ? g.a : 0; ob[i * 4] = g ? g.w : 1; ob[i * 4 + 1] = g ? g.phase : 0; ob[i * 4 + 2] = g && g.type === 'vent' ? 1 : 0; }
      U.uRaideur.value = E.raideur; U.uHs.value = Math.max(0.02, E.hs()); U.uKp.value = nombreOnde(c.periode); U.uWp.value = PI2 / c.periode; U.uVent.value = borne(c.vent / 90, 0, 1); U.uSeuil.value = 0.3;
      /* le clapot : de petits trains dont la pente totale suit le vent (pente quadratique moyenne de Cox et Munk : 0,003 + 0,00512 U) */
      var Uv = c.vent / 3.6, mss = (0.003 + 0.00512 * Uv) * 0.75, rd = alea(77), vd = vers(c.ventDir), sv = 0, W, tq, dir, lam;
      U.uMssFin.value = 0.0006 + 0.00035 * Uv;                                    /* les rides trop fines pour être dessinées : elles restent dans l'éclat */
      for (i = 0; i < ND; i++) { lam = 5 * Math.pow(0.011, ND > 1 ? i / (ND - 1) : 0) * (0.85 + 0.3 * rd()); dir = vers(c.ventDir + 60 * (rd() * 2 - 1)); g = PI2 / lam;
        da[i * 4] = dir[0]; da[i * 4 + 1] = dir[1]; da[i * 4 + 2] = g; da[i * 4 + 3] = Math.sqrt(2 * mss / ND) * (0.75 + 0.5 * rd()); db[i * 4] = Math.sqrt(G * g); db[i * 4 + 1] = rd() * PI2; }
      /* les moutons : la part de mer blanche suit le vent (loi de Monahan, bornée), le seuil est le quantile qui donne cette part */
      for (i = 0; i < l.length; i++) if (l[i].type === 'vent') sv += l[i].a * l[i].a / 2;
      W = borne(3.84e-6 * Math.pow(Uv, 3.41), 0, 0.1); tq = W > 1e-5 ? Math.sqrt(-2 * Math.log(W)) : 9; tq = tq - (2.515517 + 0.802853 * tq + 0.010328 * tq * tq) / (1 + 1.432788 * tq + 0.189269 * tq * tq + 0.001308 * tq * tq * tq);
      U.uSigV.value = Math.max(0.005, Math.sqrt(sv)); U.uSeuilM.value = W > 1e-5 ? 0.5 + 0.123 * tq : 9;      /* le bruit des moutons : moyenne 0,5, écart-type 0,123 */ U.uCouvM.value = W; U.uVentDir.value.set(vd[0], vd[1]);
      if (F) { var cle = c.direction + '|' + c.periode, hs = E.hs();
        if (!demande || demande.cle !== cle || Math.abs(demande.hs - hs) > 0.01) { demande = { cle: cle, hs: hs }; if (annuler) { annuler(); annuler = null; }
          if (!o.fil) { A = abri(F, c.direction, c.periode, hs); ecrire(A, 0, F.l * F.h); montrer(); }
          else { if (!A) { ecrire(null, 0, F.l * F.h, hs); montrer(); }                  /* en attendant : la houle du large partout, sur le vrai fond */
            annuler = abriDoux(F, c.direction, c.periode, hs, function (B, voie) { var k = 0, n = F.l * F.h; annuler = tranches(function () { ecrire(B, k, Math.min(n, k += 4000)); return k >= n; }, function () { A = B; annuler = null; parVoie = voie; montrer(); }); }); } } }
      return V;
    }
    var V = {
      groupe: grp, mer: mer, terre: terre, qualite: qual, trains: NB,
      changer: changer,
      soleil: function (d, c, f) { U.uSoleilDir.value.set(d[0], d[1], d[2]).normalize(); f = f == null ? 1 : f; U.uSoleilCol.value.set(c[0] * f, c[1] * f, c[2] * f); return V; },
      ciel: function (haut, bas) { U.uCielHaut.value.set(haut[0], haut[1], haut[2]); U.uCielBas.value.set(bas[0], bas[1], bas[2]); return V; },
      regler: function (r) { r = r || {}; if (r.gain != null) U.uGain.value = Math.max(0.05, +r.gain); if (r.jour != null) U.uJour.value = borne(+r.jour, 0, 1); if (r.ecume != null) U.uEcume.value = borne(+r.ecume, 0, 2); if (r.eauLarge) U.uEauLarge.value.set(r.eauLarge[0], r.eauLarge[1], r.eauLarge[2]); if (r.eauClaire) U.uEauClaire.value.set(r.eauClaire[0], r.eauClaire[1], r.eauClaire[2]); if (r.mouille != null && UT) UT.uMouille.value = +r.mouille; return V; },
      centrer: function (x, z) { U.uCentre.value.set(x, z); return V; },
      maj: function (dt, x, z) { temps += dt || 0; U.uTemps.value = temps; if (x != null) U.uCentre.value.set(x, z); return V; },
      temps: function () { return temps; },
      /* le niveau de l'eau là où le jeu en a besoin : la même mer que celle qui est dessinée, fond compris */
      hauteur: niveau,
      fond: fondSous, facteur: facteur,
      etat: function () { return { actif: true, version: VERSION, qualite: qual, trains: NB, sommets: nv, fond: !!F, temps: temps, hs: E.hs(), calcul: annuler ? 'en cours' : A ? parVoie || 'direct' : null }; },
      liberer: function () { if (annuler) annuler(); o.scene.remove(grp); libere.forEach(function (x) { if (x.dispose) x.dispose(); }); }
    };
    changer(E);
    return V;
  }

  var SAVOIR = {
    sujet: 'houle : mer du large, houle australe, déferlement sur la barrière', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-houle.js',
    resume: 'La mer en deux parties : un état de mer pur (trains d\'ondes de Gerstner construits depuis la hauteur significative, la période, la direction et le vent ; théorie linéaire pour le gonflement, le ralentissement et le déferlement ; abri du récif calculé sur la carte du fond) et un rendu three.js (maillage qui suit l\'œil, clapot fin au pixel, reflet du ciel, éclat du soleil, moutons selon le vent, déferlement et nappe d\'écume sur la barrière, lagon calme et fond visible, plage et falaise).',
    quand: ['jeu en mer ou au bord de l\'eau', 'houle australe, alizés, cyclone', 'faire flotter une barque ou un objet', 'lagon et barrière de corail', 'côte de basalte battue par la mer'],
    regles: [
      'La hauteur est la hauteur significative des bulletins (Hs) : les plus grosses vagues font près du double. Le dire quand un chiffre s\'affiche.',
      'Les types de mer sont des repères sauf la houle australe (avis de Météo-France). Ce n\'est pas un outil de prévision : en cas de houle, seule la vigilance de Météo-France compte.',
      'La direction est celle d\'où VIENT la houle, comme dans les bulletins. La houle australe vient du sud-ouest, l\'alizé de l\'est-sud-est. Une côte tournée de l\'autre côté est à l\'abri.',
      'Une houle longue est régulière et lisse ; c\'est le vent qui fait le clapot et les moutons. Ne pas mettre d\'écume partout par mer belle.',
      'La houle déferle quand sa hauteur dépasse environ 0,78 fois la profondeur : sur la barrière, pas dans le lagon. Le lagon reste calme derrière le récif.',
      'Pour faire flotter un objet, lire V.hauteur(x, z) : la même mer pour le dessin et pour le jeu, jamais deux.',
      'Régler la lumière avec le gain et la force du soleil, pas avec les couleurs : un sable trop éclairé devient blanc et passe pour de l\'écume.',
      'WebGLRenderer seulement. Une seule mer par scène ; ne pas l\'empiler avec fx.mer3d, fx.marine ni l\'eau de KwFX_TSL. Avec KwFX Chaîne : sol: false, ombres: false, et pas de reflets d\'écran sur la mer.',
      'Ton doux : la mer se respecte. Pas de noyade ni de bateau brisé à l\'écran ; on montre la houle, la barrière qui protège et les gestes de prudence.',
      'Dans un jeu où l\'on se déplace, créer la mer avec fil: true : l\'abri du récif (une à quatre secondes de calcul sur une grande carte) se fait dans un fil à part, l\'image ne s\'arrête pas. terre: false si le jeu a déjà son relief.',
      'Pas de son dans le module : le jeu joue ses bruitages de mer (sonothèque du Directeur ou ElevenLabs, jamais de voix).'
    ],
    sources: ['Houle australe : fiches « événements remarquables » de la DEAL Réunion (mai 2007, juillet 2017, juin 2022 : 5,4 m de hauteur significative et 8,5 m au maximum au large de Saint-Louis) et avis de houle de Météo-France du 6 juillet 2020 (4,5 à 5 m, période de 15 à 16 s).', 'Houle cyclonique : supports de formation de Météo-France pour l\'OMM (la houle s\'échappe du cyclone et le précède).', 'Récif frangeant de Saint-Gilles et de La Saline : fiches d\'habitats de la DEAL Réunion (platier et dépression d\'arrière-récif vers 1 m de fond, haut de pente externe de 3 à 5 m, éperons et sillons de 5 à 15 m) ; lagons larges de 100 à 500 m.', 'Théorie linéaire des vagues (dispersion, vitesse de groupe, gonflement), formule d\'Eckart pour le nombre d\'onde sur un petit fond, critère de déferlement de McCowan (0,78), spectre de Pierson et Moskowitz, pente des vaguelettes de Cox et Munk, part de mer blanche de Monahan, échelle de Douglas : littérature publique.', 'Rendu : principes des notes de cours de J. Tessendorf (« Simulating Ocean Water »), du reflet d\'une mer rugueuse d\'E. Bruneton et de l\'écume par le pli de la surface ; aucun code repris.'],
    limites: ['Types de mer en repères, sauf la houle australe. La mer du vent est une formule simple, bornée près de l\'île.', 'Les crêtes ralentissent et se resserrent sur les petits fonds, mais l\'énergie ne tourne pas : pas de réfraction complète, pas de diffraction derrière une pointe, pas de courant ni de marée.', 'Pas de rouleau qui se referme ni d\'embruns : le déferlement est une écume qui avance, la vague ne dépasse pas ce que le fond porte.', 'La phase des vaguelettes du vent est brouillée au pixel : leur dessin et V.hauteur diffèrent de quelques centimètres.', 'Lourd au pixel : coût non mesuré sur tablette ; trois qualités (8, 14 ou 20 trains).', 'Mesuré dans Chromium (rendu logiciel) seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  var API = { version: VERSION, voulu: voulu, etat: etat, types: function () { var r = {}; for (var k in TYPES) { r[k] = {}; for (var j in TYPES[k]) r[k][j] = TYPES[k][j]; } return r; },
    nombreOnde: nombreOnde, longueur: longueur, celerite: celerite, groupe: groupe, gonflement: gonflement, deferlement: deferlement, douglas: douglas,
    abri: abri, abriDoux: abriDoux, gonfleVite: gonfleVite, ondeLocale: ondeLocale, creer: creer, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_HOULE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
