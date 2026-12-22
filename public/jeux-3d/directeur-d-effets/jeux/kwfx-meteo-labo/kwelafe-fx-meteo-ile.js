/*! KwFX Météo de l'île 1.1 (22 décembre 2026) : le temps qu'il fait partout sur La Réunion, calculé sur le vrai relief.
 *
 *  Deux parties, comme KwFX_LAVE et KwFX_HOULE :
 *  1. le calcul (sans image, testable sous Node) : l'alizé contourne l'île et passe par les cols, l'air qui monte refroidit et fait
 *     des nuages, la pluie tombe sur les pentes au vent, l'air redescend sec de l'autre côté ; le jour la brise remonte les pentes,
 *     la nuit elle redescend ; l'inversion de l'alizé pose un couvercle sur les nuages ;
 *  2. le rendu three.js (creer) : l'île, la mer, les nuages en volume, leur ombre sur les pentes, les rideaux de pluie, l'éclair,
 *     l'arc-en-ciel, le vent en fils. L'image ne décide de rien : elle montre les champs du calcul.
 *
 *    const R = KwFX_METEO_ILE.relief(KW_RELIEF_ILE);
 *    const I = KwFX_METEO_ILE.simulation({ relief: R, meteo: M });      // M : KwFX_METEO.creer(), une seule météo pour le jeu
 *    I.avancer(dt);                                                      // avance aussi M
 *    I.lieu('maido');                                                    // { pluie, vent, ventDir, nuages, brouillard, temperature, ... }
 *    const V = KwFX_METEO_ILE.creer({ THREE, renderer, scene, camera, relief: R, simulation: I });
 *
 *  Les chiffres du modèle sont des REPÈRES réglés sur onze stations de mesure de l'île : ce n'est pas un outil de prévision. */
(function (global) {
  'use strict';
  var VERSION = '1.1', RAD = Math.PI / 180;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function alea(g) { var s = (g | 0) || 1; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function octets(b64) { if (typeof Buffer !== 'undefined' && Buffer.from) return new Uint8Array(Buffer.from(b64, 'base64')); var s = global.atob(b64), n = s.length, o = new Uint8Array(n), i; for (i = 0; i < n; i++) o[i] = s.charCodeAt(i); return o; }

  /* ============ 1. Le relief ============ */
  /* src : { l, h, pas, z1 } (bloc de fabriquer-relief.py) ou { l, h, pas, z } (tableau d'altitudes en mètres, la mer à 0). */
  function relief(src) {
    src = src || {}; var l = src.l | 0, h = src.h | 0, z = src.z ? new Float32Array(src.z) : null, i, x, y;
    if (!z && src.z1) {
      var o = octets(src.z1), k = 0, q = new Int32Array(l * h); z = new Float32Array(l * h);
      for (y = 0, i = 0; y < h; y++) for (x = 0; x < l; x++, i++) {
        var v = 0, dec = 0, b; do { b = o[k++]; v |= (b & 127) << dec; dec += 7; } while (b & 128);
        var d = (v & 1) ? -((v + 1) >> 1) : v >> 1, p = x && y ? q[i - 1] + q[i - l] - q[i - l - 1] : x ? q[i - 1] : y ? q[i - l] : 0;
        z[i] = q[i] = p + d;
      }
    }
    if (!z || z.length !== l * h || l < 16 || h < 16) throw new Error('KwFX_METEO_ILE.relief : relief illisible');
    var R = { nom: src.nom || 'relief', l: l, h: h, pas: +src.pas || 150, z: z, sommet: src.sommet || null, stations: src.stations || [], lieux: src.lieux || [], annee: src.annee || null, sources: src.sources || {} };
    if (!R.sommet) { var m = 0; for (i = 1; i < z.length; i++) if (z[i] > z[m]) m = i; R.sommet = [m % l, (m / l) | 0, Math.round(z[m])]; }
    R.alt = function (px, py) { return bili(z, l, h, px, py); };
    return R;
  }
  function bili(z, l, h, x, y) {
    x = borne(x, 0, l - 1.001); y = borne(y, 0, h - 1.001); var x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * l + x0;
    return (z[i] * (1 - fx) + z[i + 1] * fx) * (1 - fy) + (z[i + l] * (1 - fx) + z[i + l + 1] * fx) * fy;
  }
  /* une île inventée, pour les tests et les jeux sans relief réel : un cône de 2 500 m au milieu de la mer */
  function cone(o) {
    o = o || {}; var l = o.l || 256, h = o.h || 240, pas = o.pas || 300, ht = o.hauteur || 2500, ray = o.rayon || 24000, z = new Float32Array(l * h), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var r = Math.hypot(x - l / 2, y - h / 2) * pas; z[y * l + x] = Math.max(0, ht * Math.pow(Math.max(0, 1 - r / ray), 1.15)); }
    return relief({ nom: 'île inventée', l: l, h: h, pas: pas, z: z });
  }
  /* moyenne glissante séparable, deux passages : presque une cloche */
  function flouter(src, l, h, r) {
    r = Math.max(1, Math.round(r)); var a = new Float32Array(src), b = new Float32Array(l * h), n = 2 * r + 1, p, x, y, s, k;
    for (p = 0; p < 2; p++) {
      for (y = 0; y < h; y++) { s = 0; for (k = -r; k <= r; k++) s += a[y * l + borne(k, 0, l - 1)]; for (x = 0; x < l; x++) { b[y * l + x] = s / n; s += a[y * l + Math.min(l - 1, x + r + 1)] - a[y * l + Math.max(0, x - r)]; } }
      for (x = 0; x < l; x++) { s = 0; for (k = -r; k <= r; k++) s += b[borne(k, 0, h - 1) * l + x]; for (y = 0; y < h; y++) { a[y * l + x] = s / n; s += b[Math.min(h - 1, y + r + 1) * l + x] - b[Math.max(0, y - r) * l + x]; } }
    }
    return a;
  }

  /* ============ 2. Les situations : ce que le large envoie à l'île ============ */
  /* u : alizé en m/s ; zi : hauteur du couvercle (inversion) en m ; hum : humidité de l'air qui arrive (1 = air d'alizé ordinaire) ;
   * inst : air instable, 0 à 1 ; ge : pluie apportée par le large, en mm/h ; couv : cumulus de beau temps ; soleil : 0 à 1.
   * L'inversion est vue entre 2 000 et 2 500 m par les ballons-sondes, surtout en hiver (Barcelo et Coudray, 1996) ; l'alizé fort tourne autour
   * de 8 m/s (Réchou et al., 2019). Le reste est un repère. */
  var SITUATIONS = {
    beau: { u: 4.5, zi: 1950, hum: 0.92, inst: 0.05, ge: 0, couv: 0.12, soleil: 1 },
    alize: { u: 8.5, zi: 2050, hum: 1, inst: 0.05, ge: 0, couv: 0.3, soleil: 0.9 },
    eclaircie: { u: 6, zi: 2300, hum: 0.98, inst: 0.1, ge: 0, couv: 0.3, soleil: 0.85 },
    nuageux: { u: 5.5, zi: 2500, hum: 1.05, inst: 0.2, ge: 0.05, couv: 0.6, soleil: 0.6 },
    brume: { u: 2.5, zi: 2300, hum: 1.12, inst: 0.1, ge: 0.1, couv: 0.4, soleil: 0.5 },
    farine: { u: 5, zi: 2700, hum: 1.12, inst: 0.1, ge: 0.7, couv: 0.7, soleil: 0.3 },
    averse: { u: 7, zi: 3200, hum: 1.08, inst: 0.45, ge: 0.4, couv: 0.6, soleil: 0.5 },
    pluie: { u: 7.5, zi: 4500, hum: 1.12, inst: 0.35, ge: 3, couv: 0.7, soleil: 0.15 },
    avalasse: { u: 11, zi: 7000, hum: 1.2, inst: 0.8, ge: 14, couv: 0.8, soleil: 0.05 },
    grain: { u: 11, zi: 4500, hum: 1.12, inst: 0.7, ge: 2.5, couv: 0.8, soleil: 0.3 },
    orage: { u: 3, zi: 8500, hum: 1.12, inst: 1, ge: 0.8, couv: 0.5, soleil: 0.8 },
    ventFort: { u: 15, zi: 2200, hum: 1, inst: 0.1, ge: 0.05, couv: 0.4, soleil: 0.7 },
    cyclone: { u: 38, zi: 9000, hum: 1.25, inst: 0.9, ge: 16, couv: 0.9, soleil: 0 },
    oeil: { u: 5, zi: 3500, hum: 1.15, inst: 0.2, ge: 0, couv: 0.35, soleil: 0.6 }
  };
  /* d'où vient l'alizé (degrés) : plutôt de l'est en été et en automne, du sud-est en hiver et au printemps (Réchou et al., 2019) */
  var DIR_MOIS = [98, 96, 98, 104, 112, 118, 122, 122, 120, 116, 110, 102];
  /* température moyenne au bord de mer, mois par mois (Gros Piton Sainte-Rose, normales 1991-2020, ramenées à l'altitude zéro) */
  var T_MER = [27.3, 27.4, 27, 26.2, 24.5, 22.9, 21.9, 22.1, 22.8, 23.8, 25.2, 26.6];
  var GRADIENT = 0.0059;       /* °C par mètre : 23,7 °C à 181 m et 11,6 °C à 2 245 m (Météo-France, normales 1991-2020) */
  function moisDe(jour) { return Math.min(11, Math.floor((((jour - 1) % 365) + 365) % 365 / 30.42)); }
  function levers(jour) { var lat = -21.1 * RAD, dec = -23.44 * RAD * Math.cos(2 * Math.PI * (jour + 10) / 365), H = Math.acos(borne(-Math.tan(lat) * Math.tan(dec), -1, 1)) / RAD / 15; return { lever: 12 - H, coucher: 12 + H }; }
  /* la brise de pente : elle s'installe environ 110 minutes après le lever du soleil et s'inverse environ 35 minutes après le coucher (El Gdachi et al., 2024). +1 : elle monte ; -1 : elle descend. */
  function cycleBrise(heure, jour) {
    var s = levers(jour), a = s.lever + 110 / 60, b = s.coucher + 35 / 60, midi = 13;
    if (heure > a && heure < b) return heure < midi ? lisse(a, midi - 0.8, heure) : 1 - lisse(midi + 1.2, b, heure);
    var d = heure >= b ? heure - b : heure + 24 - b; return -lisse(0, 1.2, d) * (heure < a && heure > s.lever ? 1 - lisse(s.lever, a, heure) : 1);
  }

  /* ============ 3. La simulation ============ */
  /* Réglages du modèle, calés sur la pluie d'une année aux onze stations (outils/kwfx-meteo-ile/annee.cjs). Tous sont des repères. */
  var P = { voir: 2.8, lclAbri: 450, lcl: 480, lclHum: 1500, couche: 1400, montee: 0.757, brise: 4.4, descente: 2.3, seuil: 0.138, tauPluie: 500, tauChute: 1240, tauSeche: 1060, efficace: 1, abri: 0.45, eau: 20.6, satBas: 442, satHaut: 189, part: 0.428, frein: 0.198, cellules: 0.342, echelle: 600, partBrise: 0.866, amont: 4000, partAmont: 0.452 };
  function simulation(o) {
    o = o || {}; var R = o.relief, M = o.meteo || null, F = o.finesse || 4, par = Object.assign({}, P, o.reglages || {});
    if (!R || !R.z) throw new Error('KwFX_METEO_ILE.simulation : il faut un relief');
    var l = Math.floor(R.l / F), h = Math.floor(R.h / F), n = l * h, dx = R.pas * F, i, j, x, y, k, a, b;
    var z = new Float32Array(n), terre = new Float32Array(n);
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var s = 0, t = 0; for (b = 0; b < F; b++) for (a = 0; a < F; a++) { var v = R.z[(y * F + b) * R.l + x * F + a]; s += v; if (v > 0.5) t++; } z[y * l + x] = s / F / F; terre[y * l + x] = t / F / F; }
    var zs = flouter(z, l, h, 700 / dx), cote = flouter(terre, l, h, 3500 / dx);
    /* pentes : le relief lissé pour l'air qui passe au-dessus, plus la direction de la brise (vers le haut de la pente et vers la terre) */
    var zl = flouter(z, l, h, par.amont / dx), lx = new Float32Array(n), ly = new Float32Array(n);      /* le relief vu de loin : l'air freiné devant l'île monte avant la côte */
    var gx = new Float32Array(n), gy = new Float32Array(n), bx = new Float32Array(n), by = new Float32Array(n);
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) {
      i = y * l + x; var xa = Math.max(0, x - 1), xb = Math.min(l - 1, x + 1), ya = Math.max(0, y - 1), yb = Math.min(h - 1, y + 1);
      gx[i] = (zs[y * l + xb] - zs[y * l + xa]) / ((xb - xa) * dx); gy[i] = (zs[yb * l + x] - zs[ya * l + x]) / ((yb - ya) * dx); lx[i] = (zl[y * l + xb] - zl[y * l + xa]) / ((xb - xa) * dx); ly[i] = (zl[yb * l + x] - zl[ya * l + x]) / ((yb - ya) * dx);
      var cx = (cote[y * l + xb] - cote[y * l + xa]) / ((xb - xa) * dx) * 3500, cy = (cote[yb * l + x] - cote[ya * l + x]) / ((yb - ya) * dx) * 3500, g = Math.hypot(gx[i], gy[i]), f = g > 1e-5 ? lisse(0.01, 0.11, g) / g : 0;
      bx[i] = gx[i] * f + cx * 0.8 * (1 - lisse(150, 700, zs[i])); by[i] = gy[i] * f + cy * 0.8 * (1 - lisse(150, 700, zs[i])); g = Math.hypot(bx[i], by[i]); if (g > 1) { bx[i] /= g; by[i] /= g; }
    }
    bx = flouter(bx, l, h, 1); by = flouter(by, l, h, 1);

    /* --- le vent : grille deux fois plus large, avec 18 km de mer tout autour, pour que l'air ait la place de contourner l'île --- */
    var PAD = 16, wl = (l >> 1) + 2 * PAD, wh = (h >> 1) + 2 * PAD, wn = wl * wh, wdx = dx * 2, wz = new Float32Array(wn), phi = new Float64Array(wn), D = new Float32Array(wn), wu = new Float32Array(wn), wv = new Float32Array(wn), abri = new Float32Array(wn);
    for (y = 0; y < (h >> 1); y++) for (x = 0; x < (l >> 1); x++) wz[(y + PAD) * wl + x + PAD] = (zs[y * 2 * l + x * 2] + zs[y * 2 * l + x * 2 + 1] + zs[(y * 2 + 1) * l + x * 2] + zs[(y * 2 + 1) * l + x * 2 + 1]) / 4;
    var U = new Float32Array(n), V = new Float32Array(n), Ab = new Float32Array(n), W = { u: 0, dir: 0, zt: 0, faits: 0 };
    function souffler(u, dir, zt, tours) {
      /* l'air est porté par une couche d'épaisseur zt : là où le relief la remplit, il passe mal et il s'écarte (conservation de la masse) */
      var ux = -Math.sin(dir * RAD), uy = Math.cos(dir * RAD), p, q, c, r;          /* vers où va le vent ; y vers le sud */
      for (q = 0; q < wn; q++) D[q] = Math.max(0.05, 1 - wz[q] / zt);
      for (p = 0; p < tours; p++) for (c = 0; c < 2; c++) for (y = 1; y < wh - 1; y++) for (x = 1 + ((y + c) & 1); x < wl - 1; x += 2) {
        q = y * wl + x; var de = (D[q] + D[q + 1]) / 2, dw = (D[q] + D[q - 1]) / 2, ds = (D[q] + D[q + wl]) / 2, dn = (D[q] + D[q - wl]) / 2;
        r = (de * phi[q + 1] + dw * phi[q - 1] + ds * phi[q + wl] + dn * phi[q - wl] + ((de - dw) * ux + (ds - dn) * uy)) / (de + dw + ds + dn); phi[q] += 1.72 * (r - phi[q]);
      }
      /* l'abri : derrière un relief plus haut, l'alizé est coupé ; l'abri s'efface avec la distance */
      var np = Math.round(34000 / wdx);
      for (y = 1; y < wh - 1; y++) for (x = 1; x < wl - 1; x++) {
        q = y * wl + x; var gu = ux + (phi[q + 1] - phi[q - 1]) / 2, gv = uy + (phi[q + wl] - phi[q - wl]) / 2, sp = Math.hypot(gu, gv); if (sp > 2.1) { gu *= 2.1 / sp; gv *= 2.1 / sp; }
        var ab = 0; for (r = 1; r <= np; r++) { var sx = Math.round(x - ux * r), sy = Math.round(y - uy * r); if (sx < 0 || sy < 0 || sx >= wl || sy >= wh) break; var haut = wz[sy * wl + sx] - wz[q] - r * wdx * 0.042; if (haut > ab) ab = haut; }
        ab = lisse(150, 1250, ab) * (1 - lisse(2500, 6500, zt) * 0.55); abri[q] += (ab - abri[q]) * (W.faits ? 0.5 : 1); wu[q] = gu * u; wv[q] = gv * u;
      }
      for (y = 0; y < h; y++) for (x = 0; x < l; x++) { i = y * l + x; var px = (x - 0.5) / 2 + PAD, py = (y - 0.5) / 2 + PAD; U[i] = bili(wu, wl, wh, px, py); V[i] = bili(wv, wl, wh, px, py); Ab[i] = bili(abri, wl, wh, px, py); }
      W.u = u; W.dir = dir; W.zt = zt; W.faits++;
    }

    /* --- les champs --- */
    var C = { z: z, terre: terre, qc: new Float32Array(n), qr: new Float32Array(n), hum: new Float32Array(n).fill(1), pluie: new Float32Array(n), haut: new Float32Array(n), u: new Float32Array(n), v: new Float32Array(n), sol: new Float32Array(n), cumul: new Float32Array(n), base: new Float32Array(n).fill(700), nuage: new Float32Array(n), monte: new Float32Array(n) };
    var t1 = new Float32Array(n), t2 = new Float32Array(n), t3 = new Float32Array(n), t4 = new Float32Array(n), G = { t: 0, mx: 0, my: 0, minutes: 0, pas: 0, reste: 0, brise: 0, jour: 200, heure: 9 }, S = Object.assign({ dir: 112 }, SITUATIONS.alize), rnd = alea(o.graine || 974);
    /* un bruit qui boucle, pour les cumulus poussés par le vent et les cellules d'orage */
    var TB = 64, tb = new Float32Array(TB * TB), tb2 = new Float32Array(TB * TB); for (i = 0; i < TB * TB; i++) { tb[i] = rnd(); tb2[i] = rnd(); }
    function bruit(T, px, py) { var xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) * 64, y1 = ((yi + 1) & 63) * 64; return (T[y0 + x0] * (1 - fx) + T[y0 + x1] * fx) * (1 - fy) + (T[y1 + x0] * (1 - fx) + T[y1 + x1] * fx) * fy; }

    var LCL = 700, GAM = 2e-6;
    function condensation() { LCL = borne(par.lcl - (S.hum - 1) * par.lclHum, 360, 1500); GAM = 2.0e-6 * Math.exp(0.055 * (T_MER[moisDe(G.jour)] - 24)); }
    /* un pas de dt secondes (60 conseillé) */
    function pas1(dt) {
      condensation();
      var ux = -Math.sin(S.dir * RAD) * S.u, uy = Math.cos(S.dir * RAD) * S.u, br = G.brise * (G.brise > 0 ? par.brise * (0.25 + 0.75 * S.soleil) : par.descente), deux = 1 - lisse(9, 20, S.u); br *= deux;
      G.t += dt; G.mx += ux * dt; G.my += uy * dt;
      var mc = 1 / 5200, mc2 = 1 / 2100, te = G.t / 5400, inst = S.inst, jour = Math.max(0, G.brise), qmax = 9 + 16 * inst, orage = lisse(0.6, 1, inst) * (0.25 + 0.75 * Math.max(jour * S.soleil, S.ge / 14)), kdx = dt / dx, zti = zt(), vap = par.echelle * (1 + 1.5 * lisse(3500, 9000, S.zi));   /* vap : l'épaisseur de la couche humide ; un cyclone apporte de la vapeur jusqu'en altitude */
      for (y = 0; y < h; y++) for (x = 0; x < l; x++) {
        i = y * l + x; var ab = Ab[i], f = 1 - 0.9 * ab, su = U[i] * f, sv = V[i] * f, vb = br * (1 - 0.35 * lisse(1900, 2600, zs[i]));
        /* vent près du sol : l'alizé qui reste, plus la brise */
        var ue = su + bx[i] * vb, ve = sv + by[i] * vb; C.u[i] = ue; C.v[i] = ve;
        /* vent des nuages : moins freiné que celui du sol */
        var fn = (1 - 0.45 * par.abri * ab) * (1 - par.frein * lisse(5000, 2200, zti)), uc = U[i] * fn + bx[i] * vb * 0.45, vc = V[i] * fn + by[i] * vb * 0.45, sx = x - uc * kdx, sy = y - vc * kdx;
        var qc, qr, hu, dedans = sx > 0 && sy > 0 && sx < l - 1 && sy < h - 1;
        if (dedans) { var x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, q = y0 * l + x0, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
          qc = C.qc[q] * w00 + C.qc[q + 1] * w10 + C.qc[q + l] * w01 + C.qc[q + l + 1] * w11; qr = C.qr[q] * w00 + C.qr[q + 1] * w10 + C.qr[q + l] * w01 + C.qr[q + l + 1] * w11; hu = C.hum[q] * w00 + C.hum[q + 1] * w10 + C.hum[q + l] * w01 + C.hum[q + l + 1] * w11;
        } else { qc = C.qc[i] * 0.97; qr = 0; hu = 1; }
        var zz = zs[i], lc = LCL + par.lclAbri * ab * (1 - 0.7 * inst) + 160 * jour * S.soleil * terre[i], ep = borne(S.zi - zz, 0, par.couche * (1 + 2.2 * lisse(3000, 9000, S.zi))) + inst * 500;
        /* 1. l'alizé qui monte la pente : la vapeur se change en eau de nuage au-dessus du niveau de condensation */
        var pa = par.partAmont, w; w = (U[i] * (gx[i] * (1 - pa) + lx[i] * pa) + V[i] * (gy[i] * (1 - pa) + ly[i] * pa)) * fn * par.montee; if (w < 0) w *= 1 - 0.88 * ab; var sat = lisse(LCL - par.satBas, LCL + par.satHaut, Math.max(zz, zl[i] * 0.8) + par.part * ep);
        var gz = GAM * Math.exp(-zz / vap), prod = w > 0 ? 1.1 * gz * w * ep * sat * hu : 1.1 * GAM * w * Math.max(ep, 500) * 0.75;     /* mm par seconde ; en descendant, le nuage s'évapore */
        /* 2. la brise qui monte les pentes chauffées ; la nuit elle descend et le ciel se dégage */
        var wb = (bx[i] * gx[i] + by[i] * gy[i]) * vb; if (wb > 0) prod += 1.1 * GAM * Math.exp(-zz / 2300) * par.partBrise * wb * (420 + 1500 * inst) * lisse(lc - 260, lc + 330, zz + 180) * hu * (1 - lisse(S.zi - 500, S.zi + 150, zz)); else prod += 1.1 * GAM * wb * 500;
        /* 3. les cumulus de beau temps, poussés par le vent */
        var nx = x * dx - G.mx, ny = y * dx - G.my, b1 = bruit(tb, nx * mc + te * 0.13, ny * mc) * 0.62 + bruit(tb2, nx * mc2, ny * mc2 - te * 0.21) * 0.38, seuil = 0.8 - 0.42 * S.couv;
        if (b1 > seuil) prod += (b1 - seuil) * (1.1e-3 + 1.6e-3 * S.couv) * hu * (1 - 0.7 * ab * (1 - inst)) * (1 - lisse(S.zi - 300, S.zi + 300, zz));
        /* 4. les cellules d'orage : air instable, pentes chauffées, elles naissent et meurent en une heure environ */
        if (orage > 0.01) { var b2 = bruit(tb2, nx / 9000 + te * 0.35, ny / 9000 + 7.3) * 0.7 + bruit(tb, nx / 4200, ny / 4200 - te * 0.5) * 0.3; if (b2 > 0.6) prod += (b2 - 0.6) * orage * 0.13 * par.cellules * hu * (0.35 + 0.65 * terre[i]) * (0.6 + 0.8 * lisse(200, 1200, zz)); }
        /* 5. la pluie du large (dépression, cyclone) : par bandes */
        if (S.ge > 0) { var b3 = bruit(tb, nx / 26000 + te * 0.1, ny / 11000); prod += S.ge / 3600 * (0.1 + 1.8 * b3) * hu; }
        qc += prod * dt; qc -= qc * dt / par.tauSeche * (1.6 - 0.9 * lisse(0.95, 1.2, S.hum)) * (prod > 0 ? 0.35 : 1); if (qc < 0) qc = 0;
        var pl = Math.max(0, qc - par.seuil) * dt / (par.tauPluie * (1 - 0.72 * lisse(1, 6, qc) * (0.4 + 0.6 * inst))) * par.efficace; if (pl > qc) pl = qc; qc -= pl; if (qc > qmax) { pl += qc - qmax; qc = qmax; }
        qr += pl; var ch = qr * (1 - Math.exp(-dt / par.tauChute)); qr -= ch;
        /* sous le nuage, l'air qui redescend boit une partie de la pluie */
        var boit = w < 0 ? borne(-w * 0.35, 0, 0.35) : 0; var tombe = ch * (1 - boit);
        hu -= tombe / par.eau; hu += (1 - hu) * dt / (terre[i] > 0.5 ? 30000 : 9000); if (hu < 0.2) hu = 0.2;
        t1[i] = qc; t2[i] = qr; t3[i] = hu; t4[i] = tombe * 3600 / dt; C.monte[i] = w + wb;
        /* hauteur du sommet des nuages : sous le couvercle, sauf quand l'air est instable */
        C.base[i] += (baseDe(zz, qc * par.voir, lc) - C.base[i]) * Math.min(1, dt / 500); var qv = qc * par.voir, som = Math.min(S.zi, lc + 260 + 620 * Math.pow(qv, 0.62) * (1 + 2.4 * inst)) + (qv > 2 ? (qv - 2) * 420 * inst : 0); som = Math.max(som, Math.min(zz + 330 + 480 * Math.pow(qv, 0.6), Math.max(S.zi, zz) + 260)); C.haut[i] += (Math.min(som, 11500) - C.haut[i]) * Math.min(1, dt / 400);
      }
      var r = C.qc; C.qc = t1; t1 = r; r = C.qr; C.qr = t2; t2 = r; r = C.hum; C.hum = t3; t3 = r;
      for (i = 0; i < n; i++) { C.nuage[i] = C.qc[i] * par.voir; C.pluie[i] = t4[i]; C.cumul[i] += t4[i] * dt / 3600; var so = C.sol[i]; so += (lisse(0.15, 3, t4[i]) * 0.0016 - 0.000045 * (0.3 + 0.9 * jour * S.soleil) * (t4[i] < 0.15 ? 1 : 0)) * dt; C.sol[i] = so < 0 ? 0 : so > 1 ? 1 : so; }
      G.pas++; G.minutes += dt / 60;
    }
    function zt() { return Math.max(1500, S.zi * 0.86 + S.u * 70); }
    function ventSiBesoin(force) { var z1 = zt(), dd = Math.abs(((S.dir - W.dir + 540) % 360) - 180); if (force || !W.faits) { souffler(S.u, S.dir, z1, 140); return; } if (Math.abs(S.u - W.u) > 0.25 || dd > 1.5 || Math.abs(z1 - W.zt) > 60) souffler(S.u, S.dir, z1, 10); }
    /* la situation visée, d'après la météo du jeu (KwFX_METEO) ou donnée à la main */
    var vise = null;
    function viser() {
      if (vise) return vise; if (!M) return null; var e = M.etat(), q = Object.assign({}, SITUATIONS[e.temps] || SITUATIONS.nuageux);
      q.dir = DIR_MOIS[moisDe(e.jour)]; if (e.temps === 'cyclone' || e.temps === 'avalasse') { if (e.alerte) { q.u = Math.max(q.u * 0.6, e.vent / 3.6 * 0.92); q.dir = e.ventDir; } }
      if (e.alerte === 'orange') q.u = Math.max(q.u, 13);
      return q;
    }
    function glisser(dm) {                                         /* dm : minutes de l'île. On ne change pas de temps d'un coup. */
      var q = viser(); if (!q) return; var k = 1 - Math.exp(-dm / 22), c; for (c in SITUATIONS.beau) if (q[c] != null) S[c] += (q[c] - S[c]) * k;
      if (q.dir != null) S.dir = (S.dir + (((q.dir - S.dir + 540) % 360) - 180) * (1 - Math.exp(-dm / 18)) + 360) % 360;
    }
    var ecoute = { eclair: [], tonnerre: [] };
    var api = {
      version: VERSION, relief: R, meteo: M, l: l, h: h, dx: dx, finesse: F, champs: C, situation: S, reglages: par,
      /* le vent près du sol en un point du relief fin (x, y en points de R) : [vers l'est, vers le sud] en m/s */
      ventA: function (px, py) { var a1 = (px + 0.5) / F - 0.5, b1 = (py + 0.5) / F - 0.5; return [bili(C.u, l, h, a1, b1), bili(C.v, l, h, a1, b1)]; },
      /* avance de dt secondes réelles : la météo du jeu tourne à son échelle, le calcul la suit par pas de 60 secondes de l'île (14 pas au plus) */
      avancer: function (dt) {
        dt = borne(dt || 0, 0, 0.5); if (!dt) return api; var ech = M ? M._S.echelle : (o.echelle || 600), sec = dt * ech; if (M) M.avancer(dt);
        G.reste += sec; var k = 0; while (G.reste >= 60 && k < 14) { G.reste -= 60; k++; api.pas(1); } if (G.reste > 600) G.reste = 0; return api;
      },
      /* nb pas d'une minute de l'île */
      pas: function (nb) {
        for (var p = 0; p < (nb || 1); p++) {
          if (M) { var e = M._S; G.heure = e.heure; G.jour = e.jour; } else { G.heure += 1 / 60; if (G.heure >= 24) { G.heure -= 24; G.jour = G.jour % 365 + 1; } }
          G.brise = cycleBrise(G.heure, G.jour); glisser(1); ventSiBesoin(false); pas1(60);
        }
        return api;
      },
      /* donne une situation à la main ('alize' ou un objet) ; null : on suit de nouveau la météo du jeu */
      donner: function (q, tout) { vise = typeof q === 'string' ? Object.assign({ dir: DIR_MOIS[moisDe(G.jour)] }, SITUATIONS[q]) : q; if (tout && vise) { for (var c in vise) S[c] = vise[c]; ventSiBesoin(true); } return api; },
      moment: function (q) { q = q || {}; if (q.heure != null) G.heure = +q.heure; if (q.jour != null) G.jour = +q.jour; if (M) M.regler({ heure: q.heure, jour: q.jour }); return api; },
      /* prépare une scène : la situation s'installe d'un coup et le ciel a déjà vécu quelques heures (minutes de l'île, 150 conseillé) */
      installer: function (minutes) {
        var q = viser() || S, c, h0; for (c in SITUATIONS.beau) if (q[c] != null) S[c] = q[c]; if (q.dir != null) S.dir = q.dir;
        if (M) { G.heure = M._S.heure; G.jour = M._S.jour; } var nb = Math.round((minutes || 150) / 2), fin = G.heure, jj = G.jour; ventSiBesoin(true); C.qc.fill(0); C.qr.fill(0); C.hum.fill(1);
        for (h0 = 0; h0 < nb; h0++) { G.heure = (fin - (nb - h0) * 2 / 60 + 24) % 24; G.brise = cycleBrise(G.heure, jj); pas1(120); } G.heure = fin; G.brise = cycleBrise(fin, jj); return api;
      },
      vider: function () { C.cumul.fill(0); C.sol.fill(0); return api; },
      _pas: function (dt) { pas1(dt); }, _vent: function () { ventSiBesoin(true); }, _deplace: function () { return [((G.mx % 65600) + 65600) % 65600, ((G.my % 65600) + 65600) % 65600]; }, _air: { U: U, V: V, abri: Ab }, _remettre: function () { C.qc.fill(0); C.qr.fill(0); C.hum.fill(1); C.haut.fill(0); api.vider(); G.t = G.mx = G.my = 0; }, _brise: function (v) { G.brise = v; },
      /* le temps qu'il fait en un lieu : un nom de R.lieux, ou { x, y } en points du relief */
      lieu: function (q) {
        var L = typeof q === 'string' ? R.lieux.filter(function (e) { return e.id === q; })[0] : q; if (!L) return null;
        var a1 = (L.x + 0.5) / F - 0.5, b1 = (L.y + 0.5) / F - 0.5, alt = L.alt != null ? L.alt : Math.max(0, R.alt(L.x, L.y)), qc = bili(C.nuage, l, h, a1, b1), pl = bili(C.pluie, l, h, a1, b1), ht = bili(C.haut, l, h, a1, b1), uu = bili(C.u, l, h, a1, b1), vv = bili(C.v, l, h, a1, b1), base = Math.max(120, bili(C.base, l, h, a1, b1));
        var jr = levers(G.jour), sol = lisse(jr.lever, 13, G.heure) * (1 - lisse(13.5, jr.coucher + 5, G.heure)), couv = lisse(0.05, 0.75, qc), vit = Math.hypot(uu, vv);
        var bro = qc > 0.05 ? lisse(base - 120, base + 60, alt) * lisse(0.05, 0.5, qc) * (1 - lisse(ht - 40, ht + 160, alt)) : 0;
        var tp = T_MER[moisDe(G.jour)] - GRADIENT * alt + (G.brise > 0 ? 4.2 * sol * (1 - 0.6 * couv) : -2.4) * (0.7 + 0.3 * lisse(300, 1500, alt)) - Math.min(3, pl * 0.12);
        return { id: L.id || null, nom: L.nom || null, alt: alt, pluie: pl < 0.02 ? 0 : pl, cumul: bili(C.cumul, l, h, a1, b1), vent: vit * 3.6, rafale: vit * 3.6 * (1.35 + 0.35 * S.inst), ventDir: (Math.atan2(-uu, vv) / RAD + 360) % 360, nuages: couv, brouillard: bro, base: base, sommet: ht, eau: qc, monte: bili(C.monte, l, h, a1, b1), brise: G.brise, sol: bili(C.sol, l, h, a1, b1), temperature: tp, auDessus: alt > ht + 30 && qc > 0.05 };
      },
      
      etat: function () { var pm = 0, mx = 0, nu = 0, nt = 0, ou = 0; for (var q = 0; q < n; q++) if (terre[q] > 0.5) { nt++; pm += C.pluie[q]; if (C.pluie[q] > mx) { mx = C.pluie[q]; ou = q; } if (C.nuage[q] > 0.3) nu++; } return { version: VERSION, heure: G.heure, jour: G.jour, minutes: G.minutes, pas: G.pas, brise: G.brise, u: S.u, dir: S.dir, zi: S.zi, lcl: LCL, inst: S.inst, ge: S.ge, pluieMoyenne: pm / nt, pluieMax: mx, pluieMaxOu: [ou % l * F + F / 2, ((ou / l) | 0) * F + F / 2], couverture: nu / nt, points: [l, h] }; },
      sur: function (nom, f) { (ecoute[nom] = ecoute[nom] || []).push(f); return function () { var q = ecoute[nom].indexOf(f); if (q >= 0) ecoute[nom].splice(q, 1); }; }, _ecoute: ecoute
    };
    /* base des nuages : le niveau de condensation, plus bas sous la pluie, et posée sur la pente quand le relief entre dans le nuage */
    function baseDe(alt, qc, lc) { lc = lc == null ? LCL : lc; return lc - 240 * lisse(0.6, 4, qc) + 0.62 * Math.max(0, alt - lc); }
    condensation(); if (o.installer !== false) api.installer(o.installer || 120);
    return api;
  }

  /* ============ 4. Le rendu three.js ============ */
  function param(nom) { try { var m = new RegExp('[?&]' + nom + '=([^&]*)').exec((global.location && global.location.search) || ''); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function voulu() { return param('ile') !== '0'; }
  /* le soleil vrai de l'île : heure légale (UTC+4), jour de l'année. direction : x vers l'est, y vers le haut, z vers le sud. À midi il est au nord, sauf autour du 21 décembre. */
  function soleilDe(heure, jour) {
    var lat = -21.1 * RAD, dec = -23.44 * RAD * Math.cos(2 * Math.PI * (jour + 10) / 365), H = 15 * (heure - 12.3) * RAD, cd = Math.cos(dec);
    var est = -cd * Math.sin(H), nord = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * cd * Math.cos(H), haut = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * cd * Math.cos(H), el = Math.asin(borne(haut, -1, 1)) / RAD, bas = 1 - lisse(1, 26, el);
    return { direction: [est, haut, -nord], elevation: el, couleur: [1, mix(0.96, 0.56, bas), mix(0.9, 0.27, bas)], intensite: mix(1, 0.5, bas) * lisse(-1.5, 6, el), jour: lisse(-7, 7, el) };
  }

  /* Le bruit des nuages : une brique de 3D qui boucle. Rouge : gros bourgeons ; vert : détail qui ronge les bords. */
  function brique(n, graine) {
    var r = alea(graine || 974), out = new Uint8Array(n * n * n * 2), x, y, z, i = 0;
    function semis(f) { var p = new Float32Array(f * f * f * 3), k; for (k = 0; k < p.length; k++) p[k] = r(); return { f: f, p: p }; }
    var W = [semis(4), semis(8), semis(16), semis(9), semis(18)], G = [];
    function worley(S, u, v, w) { var f = S.f, X = u * f, Y = v * f, Z = w * f, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z), m = 9, i1, j1, k1; for (k1 = -1; k1 < 2; k1++) for (j1 = -1; j1 < 2; j1++) for (i1 = -1; i1 < 2; i1++) { var q = (((c + k1 + f) % f) * f + ((b + j1 + f) % f)) * f + ((a + i1 + f) % f), dx = a + i1 + S.p[q * 3] - X, dy = b + j1 + S.p[q * 3 + 1] - Y, dz = c + k1 + S.p[q * 3 + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return 1 - Math.min(1, Math.sqrt(m)); }
    [4, 8, 16].forEach(function (f) { var v = new Float32Array(f * f * f), k; for (k = 0; k < v.length; k++) v[k] = r(); G.push({ f: f, v: v }); });
    function valeur(S, u, v, w) { var f = S.f, X = u * f, Y = v * f, Z = w * f, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z), fx = X - a, fy = Y - b, fz = Z - c, g = S.v; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); a %= f; b %= f; c %= f; var a1 = (a + 1) % f, b1 = (b + 1) % f, c1 = (c + 1) % f;
      function s(p, q, t) { return g[(t * f + q) * f + p]; } return mix(mix(mix(s(a, b, c), s(a1, b, c), fx), mix(s(a, b1, c), s(a1, b1, c), fx), fy), mix(mix(s(a, b, c1), s(a1, b, c1), fx), mix(s(a, b1, c1), s(a1, b1, c1), fx), fy), fz); }
    for (z = 0; z < n; z++) for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var u = x / n, v = y / n, w = z / n, wo = worley(W[0], u, v, w) * 0.6 + worley(W[1], u, v, w) * 0.28 + worley(W[2], u, v, w) * 0.12, pe = valeur(G[0], u, v, w) * 0.55 + valeur(G[1], u, v, w) * 0.3 + valeur(G[2], u, v, w) * 0.15;
      out[i++] = borne((wo * 0.72 + pe * 0.42 - 0.16) * 1.28, 0, 1) * 255; out[i++] = borne((worley(W[3], u, v, w) * 0.62 + worley(W[4], u, v, w) * 0.38) * 1.25 - 0.1, 0, 1) * 255;
    }
    return out;
  }

  /* --- ce que le sol, la mer et les nuages partagent --- */
  var G_COMMUN = [
    'uniform sampler2D tCarte, tSolE; uniform highp sampler3D tBruit; uniform vec2 uEmprise, uDerive; uniform vec4 uBord; uniform vec3 uSoleilDir, uSoleilCol, uCielHaut, uCielBas; uniform float uM, uAlt, uTemps, uLarge, uBaseMer, uSomMer, uNuit, uGain, uDense; uniform sampler2D tCour; uniform vec4 uCyc; uniform vec3 uCycF;',
    /* un cyclone posé sur la mer (V.cyclone) : le mur de l'œil et ses bras, en spirale. uCyc : place (x, z), rayon du mur, étendue en rayons ; uCycF : force, tour */
    /* la matière des nuages : posée sur la carte et portée par le vent ; dans un cyclone, étirée le long des bras, et elle tourne avec eux */
    'vec2 kwTrame(vec2 xz){ if (uCycF.x < .5) return (xz*uM - uDerive)/8200.; vec2 p = (xz - uCyc.xy)/uCyc.z; float r = length(p) + .02, a = (atan(p.y, p.x) - uCycF.y*.5)/6.2831853, g = log(r); return uCycF.z > .5 ? vec2(a*9. + 2.7*9./6.2831853*g, a*2. - g*1.3) : vec2(a*22. + 2.7*22./6.2831853*g, a*7. - g*3.1); }',
    'vec4 kwSpirale(vec2 xz, float n){ vec2 p = (xz - uCyc.xy)/uCyc.z; float r = length(p), a = atan(p.y, p.x), b = .5 + .5*cos(2.*(a + 2.7*log(r + .05)) - uCycF.y), mur = smoothstep(.45, .85, r)*(1. - smoothstep(1.7, 3.4, r)), f = 1. - smoothstep(.45, 1.25, r/uCyc.w); float d = max(mur, (.34 + .66*smoothstep(.2, .9, b))*f*smoothstep(.7, 1.5, r)); float q = clamp(d*1.3 - (1. - n)*.5*(1. - mur*.7), 0., 1.); return vec4(q*q*6., mix(2600., 13500., max(mur*.95, smoothstep(.15, .95, d))), 600., q*q*q*18.); }',
    /* la carte du ciel, telle que le calcul la donne : eau de nuage, sommet, base, pluie. Au-delà de la carte, les cumulus du large. */
    'vec4 kwCarte(vec2 xz){ vec2 uv = xz/uEmprise + .5; vec2 e = abs(uv - .5)*2.; float d = smoothstep(.86, 1., max(e.x, e.y)); vec4 m = texture(tCarte, clamp(uv, .004, .996)); vec4 c = vec4(m.r*m.r*16., m.g*m.g*12000., m.b*3000., m.a*m.a*120.);',
    '  if (max(d, uCycF.x*uCycF.z) > 0.){ vec2 q = (xz*uM - uDerive)/65600.; float n = texture(tBruit, vec3(q, .37)).r*.65 + texture(tBruit, vec3(q*3., .71)).r*.35; float s = smoothstep(.74 - .4*uLarge, .98 - .3*uLarge, n); vec4 l = vec4(s*(.25 + 1.6*uLarge), mix(uBaseMer + 120., uSomMer, s), uBaseMer, 0.); float o = smoothstep(.7, 2.2, uBord.x); l = mix(l, vec4(uBord.x*(.45 + 1.1*n), uBord.y*(.72 + .55*n), uBord.z, uBord.w*(.2 + 1.6*n)), o*(1. - uCycF.x)); if (uCycF.x > 0.) l = mix(l, kwSpirale(xz, texture(tBruit, vec3(kwTrame(xz)*.21, .13)).r*.55 + texture(tBruit, vec3(kwTrame(xz)*.6, .57)).r*.45), uCycF.x); c = mix(c, l, max(d, uCycF.x*uCycF.z)); } return c; }',
    /* la matière du nuage en un point : la carte dit combien et entre quelles hauteurs, le bruit donne la forme */
    'float kwNuage(vec3 p, vec4 m, float fin){ float alt = p.y*uAlt, h = m.y - m.z; if (m.x < .012 || alt < m.z - 90. || alt > m.y + 60.) return 0.; h = max(h, 140.);',
    '  float hf = (alt - m.z)/h, co = 1. - exp(-2.4*m.x); co = mix(co*.86, .98, smoothstep(1., 5., m.x)); float pr = smoothstep(-.08, .1, hf)*(1. - smoothstep(mix(.35, .8, co), 1.02, hf));',
    '  float k = co*pr; if (k < .02) return 0.; vec3 q = vec3(kwTrame(p.xz), alt/mix(6200., 15000., uCycF.x) + .13*uTemps*.02).xzy; float n = texture(tBruit, q.xzy).r; if (fin > .5) n = n*.7 + texture(tBruit, q.xzy*3. + .31).r*.3;',
    '  float d = clamp((n - (1. - k))/max(k, .08), 0., 1.); if (d <= 0.) return 0.; if (fin > .5){ float e = texture(tBruit, q.xzy*5. + vec3(0., 0., -uTemps*.004)).g; d = clamp(d - (1. - e)*mix(.5, .12, uCycF.x*uCycF.z)*(1. - d*.8), 0., 1.); } return min(d*2.3, 1.)*mix(.55, 1., co); }',
    /* l'ombre des nuages sur le sol : on remonte vers le soleil jusqu'au nuage de la carte */
    'float kwOmbreNuage(vec3 p){ if (uSoleilDir.y < .03) return 1.; float t = 0., i; for (i = 0.; i < 3.; i++){ vec4 m0 = kwCarte(p.xz); float a = m0.z + (max(m0.y, m0.z + 200.) - m0.z)*(.2 + .3*i); float s = (a/uAlt - p.y)/max(uSoleilDir.y, .12), pd = smoothstep(-.6, 1.2, s); vec3 q = p + uSoleilDir*max(s, 0.); vec4 m = kwCarte(q.xz); q.y = (m.z + (m.y - m.z)*(.2 + .3*i))/uAlt; t += pd*kwNuage(q, m, __FO__)*max(m.y - m.z, 140.)*.33; } return exp(-t*.0065*uDense); }',
    'vec3 kwCiel(vec3 r){ float h = max(r.y, 0.); vec3 c = mix(uCielBas, uCielHaut, pow(h, .45)); float s = max(dot(r, uSoleilDir), 0.); return c + uSoleilCol*(pow(s, 10.)*.05 + pow(s, 110.)*.3); }'
  ].join('\n');

  var VS_SOL = 'varying vec3 vP; varying vec2 vUv;\n#include <fog_pars_vertex>\nvoid main(){ vUv = uv; vec4 w = modelMatrix*vec4(position, 1.); vP = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FS_SOL = [
    'uniform sampler2D tSol, tFin, tOmbre, tNua, tNuaD; uniform vec2 uEcran, uPetit; uniform float uExag, uMode, uAvecNuages, uVentMer, uFlash, uVoile; uniform vec3 uFlashP; varying vec3 vP; varying vec2 vUv;', G_COMMUN, '#include <fog_pars_fragment>',
    'float h2(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }',
    'vec3 rampe(float mm){ vec3 a = vec3(.90, .78, .50), b = vec3(.56, .74, .34), c = vec3(.12, .56, .50), d = vec3(.10, .32, .66), e = vec3(.34, .16, .56), f = vec3(.72, .22, .55); float x = log2(max(mm, 300.)/500.); return x < 1. ? mix(a, b, clamp(x, 0., 1.)) : x < 2. ? mix(b, c, x - 1.) : x < 3. ? mix(c, d, x - 2.) : x < 4. ? mix(d, e, x - 3.) : mix(e, f, clamp(x - 4., 0., 1.)); }',
    'void main(){ vec2 uv = clamp(vUv, 0., 1.); vec4 fin = texture2D(tFin, uv); vec3 al = texture2D(tSol, uv).rgb; vec4 et = texture2D(tSolE, uv); vec3 vue = normalize(cameraPosition - vP); float dist = length(cameraPosition - vP);',
    '  float terre = smoothstep(.10, .2, fin.b); vec3 c; float omb = uMode > .5 ? 1. : kwOmbreNuage(vP); vec3 so = uSoleilCol*omb;',
    '  vec2 nn = (fin.rg - .5)*2.; vec3 N = normalize(vec3(nn.x*uExag, sqrt(max(.02, 1. - dot(nn, nn))), nn.y*uExag)); float mont = texture2D(tOmbre, uv).r; float pres = 1. - smoothstep(24., 150., dist); { vec2 a = vP.xz*uM; float e = 7.; float b0 = vn(a/64.) + .55*vn(a/23.) + .3*vn(a/9.); vec2 g = vec2(vn((a + vec2(e, 0.))/64.) + .55*vn((a + vec2(e, 0.))/23.) + .3*vn((a + vec2(e, 0.))/9.), vn((a + vec2(0., e))/64.) + .55*vn((a + vec2(0., e))/23.) + .3*vn((a + vec2(0., e))/9.)) - b0; N = normalize(N - vec3(g.x, 0., g.y)*1.5*pres*terre); }',
    '  float grain = vn(vP.xz*uM/90.)*.45 + vn(vP.xz*uM/31.)*.3 + vn(vP.xz*uM/11.)*.25; al = mix(al, vec3(dot(al, vec3(.3, .5, .2))), .14);',
    '  vec3 sol = al*mix(1., .62 + .76*grain, pres*.75); sol *= mix(1., .58, et.r*.85); float nl = max(dot(N, uSoleilDir), 0.);',
    '  vec4 mc = kwCarte(vP.xz); float cv = (1. - exp(-mc.x*1.3))*(1. - uMode)*smoothstep(0., .4, uDense); vec3 ciel = mix(uCielHaut, vec3(dot(uCielHaut, vec3(.33))), .4)*1.15; ciel = mix(ciel, vec3(dot(ciel, vec3(.3, .5, .2)))*.62, cv*.85); c = sol*(so*nl*mont*1.25 + ciel*(.42 + .5*N.y)*mix(.8, 1., omb) + uSoleilCol*.05*max(-N.y + .8, 0.)); c += so*mont*pow(max(dot(reflect(-uSoleilDir, N), vue), 0.), 18.)*et.r*.035;',
    '  float vil = max(fin.b - .3, 0.)*1.45*texture2D(tCour, uv).r; vil *= .35 + 1.5*smoothstep(.45, .8, vn(vP.xz*uM/62.)); c += vec3(1., .60, .25)*vil*vil*uNuit*.42;',
    /* la mer : Fresnel, éclat du soleil élargi par le vent, moutons quand il force */
    '  float rug = .05 + .22*uVentMer; vec2 q = vP.xz*uM; vec3 Nm = normalize(vec3((vn(q/47. + uTemps*.7) - .5)*rug*pres + (vn(q/410. + uTemps*.11) - .5)*.05, 1., (vn(q/47. + 9. - uTemps*.6) - .5)*rug*pres + (vn(q/410. + 5.) - .5)*.05));',
    '  float fr = .02 + .98*pow(1. - max(dot(Nm, vue), 0.), 5.); fr *= mix(1., .45, uVentMer); vec3 rf = reflect(-vue, Nm); rf.y = abs(rf.y); vec3 hv = normalize(vue + uSoleilDir); float ndh = max(dot(vec3(0., 1., 0.), hv), 0.), m2 = .004 + .05*uVentMer + .02*pres; float ec = exp((ndh*ndh - 1.)/(m2*max(ndh*ndh, .02)))/(12.6*m2*pow(max(ndh, .1), 4.));',
    '  vec3 eau = al*(so*max(uSoleilDir.y, 0.)*.75 + ciel*.7); vec3 rc = mix(kwCiel(rf), vec3(dot(uCielBas, vec3(.3, .5, .2)))*.42, cv*.88); vec3 mer = mix(eau, rc*mix(.72, 1., omb), fr) + so*min(ec, 30.)*(.02 + fr)*.55; float mou = smoothstep(.78 - .5*uVentMer, .96 - .3*uVentMer, vn(q/160. + uTemps*.3)*.6 + vn(q/38.)*.4)*smoothstep(.2, .8, uVentMer); mer = mix(mer, vec3(.8, .85, .88)*(so*max(uSoleilDir.y, .1) + ciel), mou*.6*pres + (1. - pres)*.09*uVentMer);',
    '  c = mix(mer, c, terre);',
    '  if (uMode > .5){ float mm = et.a*et.a*14000.; vec3 r = rampe(mm); float l = log2(max(mm, 200.)/500.); float iso = 1. - smoothstep(0., 1.4, abs(fract(l + .5) - .5)/max(fwidth(l), 1e-4)); vec3 pe = r*(uSoleilCol*max(nl, 0.)*mont*.95 + ciel*.7 + .05); pe = mix(pe, vec3(1.)*(uSoleilCol*.5 + ciel*.4), iso*.55); c = mix(c, pe, terre*.9*uMode); }',
    '  { float d2 = distance(vP, uFlashP); c += (al*.8 + .02)*vec3(.72, .82, 1.)*uFlash*9./(1. + d2*d2*.02); }',
    '  gl_FragColor = vec4(c*uGain, 1.);', '  #include <fog_fragment>',
    /* tout au loin, la mer se perd dans la clarté de l'horizon */
    '  #ifdef USE_FOG', '  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor*uVoile, smoothstep(420., 3600., dist)*.92*min(uVoile, 1.));', '  #endif',
    /* les nuages, calculés en plus petit, posés ici avec la profondeur de ce point : pas de halo sur les crêtes */
    '  if (uAvecNuages > .5){ vec2 s = gl_FragCoord.xy/uEcran*uPetit, i = floor(s) + .5; vec4 a = vec4(0.); float p = 0.; for (int k = 0; k < 9; k++){ vec2 o = vec2(float(k%3) - 1., float(k/3) - 1.), u = i + o, e = u - s; float w = exp(-dot(e, e)*1.05); float dd = texture2D(tNuaD, u/uPetit).g; w *= 1./(.002 + abs(dd - dist)/dist) + .001; a += texture2D(tNua, u/uPetit)*w; p += w; } a /= p; gl_FragColor.rgb = gl_FragColor.rgb*a.a + a.rgb; }',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'
  ].join('\n');

  var VS_PLEIN = 'out vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, 1., 1.); }';
  var FS_NUAGE = [
    'precision highp float; precision highp int; precision highp sampler3D; layout(location = 0) out vec4 oC; layout(location = 1) out vec4 oD; in vec2 vUv;',
    'uniform sampler2D tProf, tAvC, tAvD, tFin; uniform mat4 uInvPV, uAvPV; uniform vec3 uOeil; uniform float uGrain, uMemoire, uSomMax, uPortee, uDeuxLobes, uArc, uBrumeA, uBrumeB; uniform vec3 uBrumeC; uniform vec4 uEclairs[3];', G_COMMUN,
    'float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056, .00583715)))); }',
    /* ce qui reste du soleil en ce point du nuage : quelques pas vers lui, de plus en plus longs */
    'float versSoleil(vec3 p){ float t = 0., s = 0., ds = 130.; for (int i = 0; i < __NL__; i++){ s += ds; vec3 q = p + uSoleilDir*vec3(1./uM, 1./uAlt, 1./uM)*s; vec4 m = kwCarte(q.xz); t += (kwNuage(q, m, 0.)*.0088*uDense + (q.y*uAlt < m.z ? .00003*m.w : 0.))*ds; ds *= 2.05; } return t; }',
    'float hg(float c, float g){ float g2 = g*g; return (1. - g2)/pow(1. + g2 - 2.*g*c, 1.5); }',
    'vec3 arc(float c){ float a = degrees(acos(clamp(c, -1., 1.))); vec3 d = (vec3(42.1, 41.45, 40.75) - a)/vec3(.50, .52, .55), e = (vec3(50.7, 51.6, 52.6) - a)/vec3(.85); float v = (40.05 - a)/.42; return exp(-d*d) + vec3(.42, .0, .5)*exp(-v*v) + .26*exp(-e*e) + .05*(1. - smoothstep(38.5, 41., a)); }',
    'void main(){ vec4 h = uInvPV*vec4(vUv*2. - 1., 1., 1.); vec3 rd = normalize(h.xyz/h.w - uOeil), ro = uOeil; float fond = texture(tProf, vUv).r; if (fond < .001) fond = 1e5;',
    '  float ym = uSomMax/uAlt, t0 = 0., t1 = min(fond, uPortee); if (rd.y > 1e-4){ if (ro.y > ym) t1 = -1.; else t1 = min(t1, (ym - ro.y)/rd.y); } else if (rd.y < -1e-4){ if (ro.y > ym) t0 = (ym - ro.y)/rd.y; t1 = min(t1, -ro.y/rd.y); } else if (ro.y > ym) t1 = -1.;',
    '  vec3 gH = mix(uCielHaut, vec3(dot(uCielHaut, vec3(.25, .5, .25))), .5), gB = mix(uCielBas, vec3(dot(uCielBas, vec3(.25, .5, .25))), .5); vec3 col = vec3(0.); float T = 1., dm = 0., pm = 0., pe = 0.;',
    '  if (t1 > t0){ t1 = min(t1, t0 + 380.); float nC = float(__N__)*.62, lon = t1 - t0, cu = clamp((lon - 40.)/140., 0., .88), cs = dot(rd, uSoleilDir), x = ign(gl_FragCoord.xy + uGrain)/nC; float ph = mix(hg(cs, .68), hg(cs, -.18), .42)*.36 + .14, phL = hg(cs, .92)*.12; vec3 ar = arc(-cs);',
    '    float lm = length(rd*vec3(uM, uAlt, uM)), fi = 0., vi = 0.;',
    '    for (int i = 0; i < __N__; i++){ if (x >= 1.) break; float t = t0 + lon*mix(x, x*x, cu); vec3 p = ro + rd*t; float alt = p.y*uAlt; vec4 m = kwCarte(p.xz); float d = kwNuage(p, m, 1.), rp = 0.;',
    /* on avance à grands pas ; au premier nuage touché, on recule et on finit à pas quatre fois plus courts */
    '      if (d > 0. && fi < .5){ fi = 1.; vi = 0.; x = max(x - .8/nC, 0.); continue; } float dx = (fi > .5 ? .2 : 1.)/nC, dsm = lon*mix(1., 2.*x + dx, cu)*dx*lm; x += dx; if (fi > .5){ vi = d > 0. ? 0. : vi + 1.; if (vi > 4.) fi = 0.; }',
    '      if (m.w > .06 && alt < m.z + 60.){ vec2 q = (p.xz*uM - uDerive)/1640.; float st = texture(tBruit, vec3(q + alt*vec2(.00006, -.00004), .2)).r; rp = pow(m.w, .72)*(.35 + 1.3*st*st)*smoothstep(-60., 250., alt)*(1. - smoothstep(m.z - 60., m.z + 60., alt)); }',
    '      float ex = d*.0088*uDense + rp*.000034; if (ex > 1e-6){ float ta = versSoleil(p); float so = exp(-ta*1.25) + .30*exp(-ta*.33) + .08*exp(-ta*.08); so *= .74; float po = 1. - .55*exp(-d*7.); float hf = clamp((alt - m.z)/max(m.y - m.z, 140.), 0., 1.);',
    '        vec3 S = uSoleilCol*so*(ph + phL*exp(-ta*2.))*mix(1., po, .7)*1.75 + (gH*(.24 + .36*hf) + gB*.13*(1. - hf*.6))*(.34 + .66*exp(-ta*.09));',
    '        if (rp > 0.){ float kr = rp*.000034/ex; vec3 Sr = gB*.40 + gH*.14 + uSoleilCol*exp(-ta)*(.10 + .5*pow(max(cs, 0.), 8.)); pe += T*rp*.000034*dsm*exp(-ta*1.5); S = mix(S, Sr, kr); }',
    '        if (uNuit > .02){ vec2 uv = p.xz/uEmprise + .5; float v = texture(tFin, uv, 4.5).b; S += vec3(1., .6, .28)*max(v - .3, 0.)*uNuit*texture(tCour, uv).r*.10*exp(-max(alt - m.z, 0.)/500.); }',
    '        for (int e = 0; e < 3; e++) if (uEclairs[e].w > .003){ float de = distance(p, uEclairs[e].xyz); S += vec3(.70, .80, 1.)*uEclairs[e].w*(7./(1. + de*de*.16)); }',
    '        float a = exp(-ex*dsm); col += T*(1. - a)*S; dm += T*(1. - a)*t; pm += T*(1. - a); T *= a; if (T < .012){ T = 0.; break; } } }',
    '    col += uSoleilCol*ar*uArc*.17*(1. - exp(-5.5*pe));',
    '  } float mo = pm > .001 ? dm/pm : min(fond, 900.); float br = smoothstep(uBrumeA, uBrumeB, mo); vec4 c = vec4(mix(col*uGain, uBrumeC*(1. - T), br), T);',
    /* la mémoire des images d'avant : le grain du calcul s'efface, l'image se pose */
    '  if (uMemoire > .001){ vec4 a = uAvPV*vec4(ro + rd*mo, 1.); vec2 u = a.xy/a.w*.5 + .5; if (a.w > 0. && all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))){ vec4 d0 = texture(tAvD, u); float k = uMemoire*(1. - smoothstep(.02, .08, abs(d0.g - min(fond, 9e4))/max(min(fond, 9e4), 1.))); c = mix(c, texture(tAvC, u), k); } }',
    '  oC = c; oD = vec4(mo, min(fond, 9e4), 0., 1.); }'
  ].join('\n');
  var FS_FOND = 'uniform sampler2D tNua, tNuaD; uniform vec2 uPetit; varying vec2 vUv;\nvoid main(){ vec2 s = vUv*uPetit, i = floor(s) + .5; vec4 a = vec4(0.); float p = 0.; for (int k = 0; k < 9; k++){ vec2 o = vec2(float(k%3) - 1., float(k/3) - 1.), u = i + o, e = u - s; float w = exp(-dot(e, e)*1.05)*(texture2D(tNuaD, u/uPetit).g > 5e4 ? 1. : .002); a += texture2D(tNua, u/uPetit)*w; p += w; } a /= p; gl_FragColor = vec4(a.rgb, 1. - a.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  var VS_FOND = 'varying vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, .999999, 1.); }';
  var VS_FIL = 'attribute vec4 aB; uniform vec2 uEcran; uniform float uLarg; varying float vA; void main(){ vec4 a = projectionMatrix*viewMatrix*vec4(position, 1.), b = projectionMatrix*viewMatrix*vec4(aB.xyz, 1.); vec2 d = (b.xy/max(b.w, .01) - a.xy/max(a.w, .01))*uEcran; float l = length(d); d = l > 1e-4 ? d/l : vec2(1., 0.); vec2 n = vec2(-d.y, d.x)*uLarg/uEcran*2.; float c = floor(aB.w); vA = (aB.w - c); a.xy += n*(c > .5 ? 1. : -1.)*a.w*(.35 + .65*vA); gl_Position = a; }';
  var FS_FIL = 'uniform vec3 uCoul; uniform float uForce; varying float vA; void main(){ gl_FragColor = vec4(uCoul*uForce, vA*vA*.72);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

  /* o : { THREE, renderer, scene, camera, relief, simulation, sol: texture, fin: texture, echelle: 0.004, exag: 1.4, qualite: 0 à 2 } */
  function creer(o) {
    o = o || {}; var T3 = o.THREE, I = o.simulation, R = o.relief || (I && I.relief), rd = o.renderer;
    if (!voulu() || !T3 || !I || !R || !o.scene || !rd || rd.isWebGPURenderer) return null;
    var l = R.l, h = R.h, pas = R.pas, ech = o.echelle || 0.004, exag = o.exag || 1.4, qual = o.qualite == null ? 1 : borne(o.qualite | 0, 0, 2), libere = [], grp = new T3.Group(), n = I.l * I.h, i, x, y, k = 0, temps = 0, C = I.champs;
    var saut = [2, 1, 1][qual], EX = l * pas * ech, EZ = h * pas * ech; o.scene.add(grp);
    /* le relief ; un rang de plus tout autour prolonge la mer jusqu'à l'horizon */
    var gl = Math.floor((l - 1) / saut), gh = Math.floor((h - 1) / saut), geo = new T3.PlaneGeometry(1, 1, gl + 2, gh + 2), pos = geo.attributes.position, uv = geo.attributes.uv, LOIN = 8000;
    for (y = 0; y <= gh + 2; y++) for (x = 0; x <= gl + 2; x++, k++) { var cx = Math.min(gl, Math.max(0, x - 1)) * saut, cy = Math.min(gh, Math.max(0, y - 1)) * saut; pos.setXYZ(k, (cx - (l - 1) / 2) * pas * ech + (x === 0 ? -LOIN : x === gl + 2 ? LOIN : 0), R.z[cy * l + cx] * exag * ech, (cy - (h - 1) / 2) * pas * ech + (y === 0 ? -LOIN : y === gh + 2 ? LOIN : 0)); uv.setXY(k, (cx + 0.5) / l, (cy + 0.5) / h); }
    pos.needsUpdate = uv.needsUpdate = true; geo.deleteAttribute('normal'); geo.computeBoundingSphere();
    function tex(buf, L, H, f, ty) { var t = new T3.DataTexture(buf, L, H, f || T3.RGBAFormat, ty || T3.UnsignedByteType); t.magFilter = t.minFilter = T3.LinearFilter; t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; libere.push(t); return t; }
    var bC = new Uint8Array(n * 4), bS = new Uint8Array(n * 4), fC = new Float32Array(n * 4), tC = tex(bC, I.l, I.h), tS = tex(bS, I.l, I.h), ol = l >> 1, oh = h >> 1, bO = new Uint8Array(ol * oh).fill(255), tO = tex(bO, ol, oh, T3.RedFormat), rO = new Float32Array(ol * oh);
    for (y = 0; y < oh; y++) for (x = 0; x < ol; x++) rO[y * ol + x] = R.z[y * 2 * l + x * 2];
    if (R.annee && R.annee.z) { var an = octets(R.annee.z), mx = Math.sqrt(R.annee.max / 14000); if (an.length === n) for (i = 0; i < n; i++) bS[i * 4 + 3] = borne(an[i] * mx, 0, 255); }
    var NB = qual ? 64 : 48, tB = new T3.Data3DTexture(brique(NB, 974), NB, NB, NB); tB.format = T3.RGFormat; tB.type = T3.UnsignedByteType; tB.minFilter = tB.magFilter = T3.LinearFilter; tB.wrapS = tB.wrapT = tB.wrapR = T3.RepeatWrapping; tB.unpackAlignment = 1; tB.needsUpdate = true; libere.push(tB);
    function unie(r, g, b, srgb) { var t = tex(new Uint8Array([r, g, b, 255]), 1, 1); if (srgb) t.colorSpace = T3.SRGBColorSpace; return t; }
    var U = { tCarte: { value: tC }, tSolE: { value: tS }, tBruit: { value: tB }, uEmprise: { value: new T3.Vector2(EX, EZ) }, uDerive: { value: new T3.Vector2() }, uSoleilDir: { value: new T3.Vector3(0.4, 0.8, 0.3).normalize() }, uSoleilCol: { value: new T3.Color(2.4, 2.3, 2.1) }, uCielHaut: { value: new T3.Color(0.13, 0.32, 0.72) }, uCielBas: { value: new T3.Color(0.6, 0.75, 0.92) },
      uM: { value: 1 / ech }, uAlt: { value: 1 / ech / exag }, uTemps: { value: 0 }, uLarge: { value: 0.3 }, uBaseMer: { value: 700 }, uSomMer: { value: 1700 }, uNuit: { value: 0 }, uGain: { value: 1 }, uDense: { value: 1 }, tCour: { value: null }, uCyc: { value: new T3.Vector4(0, 0, 100, 6) }, uCycF: { value: new T3.Vector3(0, 0, 0) }, uBord: { value: new T3.Vector4(0, 1500, 700, 0) } };
    var bL = new Uint8Array(n).fill(255); U.tCour.value = tex(bL, I.l, I.h, T3.RedFormat);
    function avec(q) { return Object.assign(q, U); }
    var cibles = null, petit = new T3.Vector2(2, 2), ecran = new T3.Vector2(2, 2), vise = new T3.Vector2(2, 2), echN = [0.34, 0.42, 0.5][qual], tN = { value: null }, tD = { value: null }, uMoN = { value: 0 };
    var uS = avec(T3.UniformsUtils.merge([T3.UniformsLib.fog, { uExag: { value: exag }, uMode: { value: 0 }, uVentMer: { value: 0.3 }, uFlash: { value: 0 }, uVoile: { value: 1 }, uFlashP: { value: new T3.Vector3() } }]));
    uS.tSol = { value: o.sol || unie(90, 104, 70, true) }; uS.tFin = { value: o.fin || unie(128, 128, 90) }; uS.tOmbre = { value: tO }; uS.tNua = tN; uS.tNuaD = tD; uS.uEcran = { value: vise }; uS.uPetit = { value: petit }; uS.uAvecNuages = uMoN;
    var mS = new T3.ShaderMaterial({ uniforms: uS, vertexShader: VS_SOL, fragmentShader: FS_SOL.replace('__FO__', qual ? '1.' : '0.'), fog: true }), sol = new T3.Mesh(geo, mS); sol.onBeforeRender = function () { var t = rd.getRenderTarget(); if (t) vise.set(t.width, t.height); else rd.getDrawingBufferSize(vise); };   /* une chaîne de rendu peut dessiner dans une image plus petite que l'écran */ sol.frustumCulled = false; sol.name = 'kw-ile'; grp.add(sol); libere.push(geo, mS);
    /* la profondeur, en petit : jusqu'où un rayon va avant de toucher l'île */
    var mP = new T3.ShaderMaterial({ vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 vP; void main(){ gl_FragColor = vec4(distance(cameraPosition, vP), 0., 0., 1.); }' }), scP = new T3.Scene(), mesP = new T3.Mesh(geo, mP); mesP.frustumCulled = false; scP.add(mesP); libere.push(mP);
    var pl = new T3.BufferGeometry(); pl.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); libere.push(pl);
    var uN = avec({ tProf: { value: null }, tAvC: { value: null }, tAvD: { value: null }, tFin: uS.tFin, uInvPV: { value: new T3.Matrix4() }, uAvPV: { value: new T3.Matrix4() }, uOeil: { value: new T3.Vector3() }, uGrain: { value: 0 }, uMemoire: { value: 0 }, uSomMax: { value: 3000 }, uPortee: { value: 2300 }, uDeuxLobes: { value: 1 }, uArc: { value: 1 }, uBrumeA: { value: 1e6 }, uBrumeB: { value: 2e6 }, uBrumeC: { value: new T3.Color(0.5, 0.6, 0.7) }, uEclairs: { value: [new T3.Vector4(), new T3.Vector4(), new T3.Vector4()] } });
    var mN = new T3.ShaderMaterial({ glslVersion: T3.GLSL3, uniforms: uN, vertexShader: VS_PLEIN, fragmentShader: FS_NUAGE.replace('__FO__', '0.').replace(/__NL__/g, [2, 3, 5][qual]).replace(/__N__/g, [44, 72, 110][qual]), depthTest: false, depthWrite: false }), scN = new T3.Scene(), qN = new T3.Mesh(pl, mN), camN = new T3.Camera(); qN.frustumCulled = false; scN.add(qN); libere.push(mN);
    /* les nuages devant le ciel */
    var mF = new T3.ShaderMaterial({ uniforms: { tNua: tN, tNuaD: tD, uPetit: { value: petit } }, vertexShader: VS_FOND, fragmentShader: FS_FOND, transparent: true, premultipliedAlpha: true, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, blendEquation: T3.AddEquation, depthWrite: false, depthTest: true }), qF = new T3.Mesh(pl, mF); qF.frustumCulled = false; qF.renderOrder = 3; qF.visible = false; grp.add(qF); libere.push(mF);
    function cible(L, H, nb, ty) { return new T3.WebGLRenderTarget(L, H, { count: nb, type: ty || T3.HalfFloatType, format: T3.RGBAFormat, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: nb === 1, generateMipmaps: false }); }
    function taille(L, H) { L = Math.max(16, Math.round(L)); H = Math.max(16, Math.round(H)); if (cibles && ecran.x === L && ecran.y === H && cibles.e === echN) return; ecran.set(L, H); if (cibles) [cibles.p, cibles.a, cibles.b].forEach(function (t) { t.dispose(); }); var a = Math.max(8, Math.round(L * echN)), b = Math.max(8, Math.round(H * echN)); petit.set(a, b); cibles = { p: cible(a, b, 1), a: cible(a, b, 2), b: cible(a, b, 2), e: echN, neuf: true }; [cibles.p].concat(cibles.a.textures, cibles.b.textures).forEach(function (t) { var u = t.texture || t; u.minFilter = u.magFilter = T3.NearestFilter; }); cibles.a.textures[0].minFilter = cibles.a.textures[0].magFilter = cibles.b.textures[0].minFilter = cibles.b.textures[0].magFilter = T3.LinearFilter; }
    /* l'ombre des montagnes : refaite seulement quand le soleil a bougé */
    var sOm = new T3.Vector3(0, 2, 0);
    var tOR = null, bOR = null;
    function ombreMontagnes() {
      if (tOR) return;
      var d = U.uSoleilDir.value; if (sOm.distanceTo(d) < 0.025) return; sOm.copy(d); var hz = Math.hypot(d.x, d.z); if (d.y <= 0.01) { bO.fill(0); tO.needsUpdate = true; return; } if (d.y > 0.93 * 1) { bO.fill(255); tO.needsUpdate = true; return; }
      var ux = d.x / hz, uz = d.z / hz, pp = pas * 2, mont = d.y / hz * pp, a, b, s;
      for (b = 0; b < oh; b++) for (a = 0; a < ol; a++) { var z0 = rO[b * ol + a], li = 1; for (s = 1; s < 70; s += s < 12 ? 1 : 2) { var X = a + ux * s, Y = b + uz * s; if (X < 0 || Y < 0 || X >= ol - 1 || Y >= oh - 1) break; var e = z0 + mont * s; if (e > 3100) break; var q = (rO[(Y + 0.5 | 0) * ol + (X + 0.5 | 0)] - e) / (30 + s * 7); if (1 - q < li) li = 1 - q; if (li <= 0) { li = 0; break; } } bO[b * ol + a] = borne(li, 0, 1) * 255; }
      tO.needsUpdate = true;
    }
    /* les champs du calcul, adoucis dans le temps, dans deux petites images */
    var prem = true;
    function empaqueter(dt) {
      var k1 = prem ? 1 : 1 - Math.exp(-dt / 0.45), q, a, zs = C.z, som = 1500, e = I.etat(); prem = false;
      for (q = 0; q < n; q++) { a = q * 4; var qc = C.nuage[q], ht = C.haut[q]; fC[a] += (Math.sqrt(Math.min(1, qc / 16)) - fC[a]) * k1; fC[a + 1] += (Math.sqrt(Math.min(1, ht / 12000)) - fC[a + 1]) * k1; fC[a + 2] += (borne(C.base[q] / 3000, 0, 1) - fC[a + 2]) * k1; fC[a + 3] += (Math.sqrt(Math.min(1, C.pluie[q] / 120)) - fC[a + 3]) * k1; bC[a] = fC[a] * 255 + 0.5; bC[a + 1] = fC[a + 1] * 255 + 0.5; bC[a + 2] = fC[a + 2] * 255 + 0.5; bC[a + 3] = fC[a + 3] * 255 + 0.5; bS[a] = C.sol[q] * 255; if (qc > 0.03 && ht > som) som = ht; }
      var nbB = 0, sB = [0, 0, 0, 0], lb = I.l, hb = I.h, xb, yb; for (yb = 3; yb < hb - 3; yb += 3) for (xb = 3; xb < lb - 3; xb += (yb < 6 || yb > hb - 8) ? 3 : lb - 7) { q = yb * lb + xb; sB[0] += C.nuage[q]; sB[1] += C.haut[q]; sB[2] += C.base[q]; sB[3] += C.pluie[q]; nbB++; } var uB = U.uBord.value, kB = 1 / nbB; uB.set(mix(uB.x, sB[0] * kB, k1), mix(uB.y, sB[1] * kB, k1), mix(uB.z, sB[2] * kB, k1), mix(uB.w, sB[3] * kB, k1));      /* au-delà de la carte, le ciel du bord continue */
      tC.needsUpdate = tS.needsUpdate = true; U.uSomMer.value = Math.min(I.situation.zi, e.lcl + 1000); U.uBaseMer.value = e.lcl; U.uLarge.value = borne(I.situation.couv * 0.8 + 0.12 * I.situation.inst, 0, 1); uN.uSomMax.value = Math.max(som, U.uSomMer.value, U.uCycF.value.x > 0 ? 13400 : 0) + 200; uS.uVentMer.value = borne(I.situation.u / 32, 0.05, 1);
    }

    /* --- le vent en fils : des grains d'air portés par le vent calculé, avec leur traînée --- */
    var NF = [320, 560, 820][qual], KF = 16, fp = new Float32Array(NF * KF * 3), fv = new Float32Array(NF), va = null, r1 = alea(55), fil = null, uW = { uEcran: { value: ecran }, uLarg: { value: 0.95 }, uCoul: { value: new T3.Color(1, 1, 1) }, uForce: { value: 1 } };
    function altY(px, py, plus) { return (Math.max(0, R.alt(px, py)) + plus) * exag * ech; }
    function naitre(j, partout) { var px, py, d = I.situation.dir * RAD, sx = Math.sin(d), sy = -Math.cos(d); if (partout || r1() < 0.55) { px = r1() * (l - 1); py = r1() * (h - 1); } else { var t = r1() - 0.5; px = l / 2 + sx * l * 0.55 - sy * t * l * 1.1; py = h / 2 + sy * h * 0.55 + sx * t * h * 1.1; px = borne(px, 1, l - 2); py = borne(py, 1, h - 2); } for (var q = 0; q < KF; q++) { fp[(j * KF + q) * 3] = px; fp[(j * KF + q) * 3 + 1] = py; fp[(j * KF + q) * 3 + 2] = 160; } fv[j] = 0.4 + r1() * 1.6; }
    function monterFils() {
      var g = new T3.BufferGeometry(), nb = NF * KF * 2, idx = [], j, q; for (j = 0; j < NF; j++) { naitre(j, true); for (q = 0; q < KF - 1; q++) { var a = (j * KF + q) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      g.setIndex(idx); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(nb * 3), 3).setUsage(T3.DynamicDrawUsage)); g.setAttribute('aB', new T3.BufferAttribute(new Float32Array(nb * 4), 4).setUsage(T3.DynamicDrawUsage));
      var m = new T3.ShaderMaterial({ uniforms: uW, vertexShader: VS_FIL, fragmentShader: FS_FIL, transparent: true, depthWrite: false, side: T3.DoubleSide }); fil = new T3.Mesh(g, m); fil.frustumCulled = false; fil.renderOrder = 6; fil.visible = false; o.scene.add(fil); libere.push(g, m); va = g;
    }
    function porterFils(dt) {
      if (!fil || !fil.visible) return; var P1 = va.attributes.position.array, B1 = va.attributes.aB.array, j, q, vit = 380 * dt / pas;       /* les fils vont 380 fois plus vite que l'air : sinon on ne verrait rien bouger */
      for (j = 0; j < NF; j++) {
        fv[j] -= dt * 0.35; var b = j * KF * 3, px = fp[b], py = fp[b + 1]; if (fv[j] < 0 || px < 1 || py < 1 || px > l - 2 || py > h - 2) { naitre(j, false); continue; }
        var w = I.ventA(px, py), nx = px + w[0] * vit, ny = py + w[1] * vit, av = Math.hypot(nx - fp[b + 3], ny - fp[b + 4]); fp[b] = nx; fp[b + 1] = ny;
        if (av > 2.6) for (q = KF - 1; q > 0; q--) { fp[b + q * 3] = fp[b + q * 3 - 3]; fp[b + q * 3 + 1] = fp[b + q * 3 - 2]; }
        var vie = borne(Math.min(fv[j] * 2, (2 - fv[j]) * 3), 0, 1) * borne(0.25 + Math.hypot(w[0], w[1]) / 9, 0, 1);
        for (q = 0; q < KF; q++) { var c = (j * KF + q) * 3, X = (fp[c] - (l - 1) / 2) * pas * ech, Y = altY(fp[c], fp[c + 1], 170), Z = (fp[c + 1] - (h - 1) / 2) * pas * ech, d = q < KF - 1 ? c + 3 : c - 3, X2 = (fp[d] - (l - 1) / 2) * pas * ech, Y2 = altY(fp[d], fp[d + 1], 170), Z2 = (fp[d + 1] - (h - 1) / 2) * pas * ech; if (q === KF - 1) { X2 = 2 * X - X2; Y2 = 2 * Y - Y2; Z2 = 2 * Z - Z2; } var f = Math.min(0.98, vie * (1 - q / KF)); for (var s = 0; s < 2; s++) { var e = (j * KF + q) * 2 + s; P1[e * 3] = X; P1[e * 3 + 1] = Y; P1[e * 3 + 2] = Z; B1[e * 4] = X2; B1[e * 4 + 1] = Y2; B1[e * 4 + 2] = Z2; B1[e * 4 + 3] = s + f; } }
      }
      va.attributes.position.needsUpdate = va.attributes.aB.needsUpdate = true;
    }
    /* --- l'éclair : une lueur dans le nuage et un trait jusqu'au sol, là où le calcul met l'orage --- */
    var ecl = [], trait = null, tgeo = null, uT = { uEcran: { value: ecran }, uLarg: { value: 2.1 }, uCoul: { value: new T3.Color(0.8, 0.88, 1) }, uForce: { value: 3 } }, NT = 220;
    function monterTrait() { tgeo = new T3.BufferGeometry(); var idx = [], q; for (q = 0; q < NT; q++) idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 1, q * 4 + 3, q * 4 + 2); tgeo.setIndex(idx); tgeo.setAttribute('position', new T3.BufferAttribute(new Float32Array(NT * 12), 3)); tgeo.setAttribute('aB', new T3.BufferAttribute(new Float32Array(NT * 16), 4)); var m = new T3.ShaderMaterial({ uniforms: uT, vertexShader: VS_FIL, fragmentShader: FS_FIL, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending }); trait = new T3.Mesh(tgeo, m); trait.frustumCulled = false; trait.renderOrder = 7; trait.visible = false; o.scene.add(trait); libere.push(tgeo, m); }
    function tracer(a, b, graine) {
      var P1 = tgeo.attributes.position.array, B1 = tgeo.attributes.aB.array, nb = 0, r = alea(graine); P1.fill(0); B1.fill(0);
      function seg(p, q, f) { if (nb >= NT) return; for (var e = 0; e < 4; e++) { var s = e < 2 ? p : q, t = e < 2 ? q : [2 * q[0] - p[0], 2 * q[1] - p[1], 2 * q[2] - p[2]]; P1.set(s, (nb * 4 + e) * 3); B1.set(t, (nb * 4 + e) * 4); B1[(nb * 4 + e) * 4 + 3] = (e & 1) + Math.min(0.98, f); } nb++; }
      function branche(p, q, f, prof) { var nn = 15, i1, c = p.slice(), lg = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); for (i1 = 1; i1 <= nn; i1++) { var t = i1 / nn, j = lg * 0.055 * (i1 === nn ? 0 : 1), d = [mix(p[0], q[0], t) + (r() - 0.5) * j * 2, mix(p[1], q[1], t) + (r() - 0.5) * j, mix(p[2], q[2], t) + (r() - 0.5) * j * 2]; seg(c, d, f * (prof ? 1 - t * 0.7 : 1)); if (prof < 2 && r() < 0.26 && i1 > 2) branche(d, [d[0] + (r() - 0.5) * lg * 0.6, d[1] - lg * (0.12 + 0.25 * r()), d[2] + (r() - 0.5) * lg * 0.6], f * 0.5, prof + 1); c = d; } }
      branche(a, b, 0.98, 0); tgeo.attributes.position.needsUpdate = tgeo.attributes.aB.needsUpdate = true;
    }
    monterFils(); monterTrait();
    function monde(px, py, alt) { return new T3.Vector3((px - (l - 1) / 2) * pas * ech, (alt == null ? Math.max(0, R.alt(px, py)) : alt) * exag * ech, (py - (h - 1) / 2) * pas * ech); }
    var stop = I.meteo ? I.meteo.sur('eclair', function (e) { V.eclair(e); }) : null, PV = new T3.Matrix4(), avPV = new T3.Matrix4(), im = 0, memoire = 0.92, gouv = { t: 0, n: 0, actif: o.gouverneur !== false };
    var V = {
      actif: true, version: VERSION, groupe: grp, sol: sol, echelle: ech, exag: exag, monde: monde, _cibles: function () { return cibles; },
      soleil: function (dir, coul, force) { U.uSoleilDir.value.set(dir[0], dir[1], dir[2]).normalize(); var f = force == null ? 1 : force; U.uSoleilCol.value.setRGB(coul[0] * f, coul[1] * f, coul[2] * f); return V; },
      ciel: function (a, b) { U.uCielHaut.value.setRGB(a[0], a[1], a[2]); U.uCielBas.value.setRGB(b[0], b[1], b[2]); return V; },
      regler: function (q) { q = q || {}; if (q.gain != null) U.uGain.value = +q.gain; if (q.nuit != null) U.uNuit.value = borne(+q.nuit, 0, 1); if (q.arc != null) uN.uArc.value = +q.arc; if (q.voile != null) uS.uVoile.value = +q.voile; if (q.densite != null) U.uDense.value = borne(+q.densite, 0.001, 3); if (q.vent != null) fil.visible = !!q.vent; if (q.ventForce != null) uW.uForce.value = +q.ventForce; if (q.carte != null) uS.uMode.value = borne(+q.carte, 0, 1); if (q.nuages != null) V.nuages = !!q.nuages; if (q.memoire != null) memoire = borne(+q.memoire, 0, 0.97); if (q.portee != null) uN.uPortee.value = +q.portee; return V; },
      /* un cyclone : { x, y } en points du relief, rayon du mur et étendue des nuages en mètres, force 0 à 1, tour (angle des bras), partout : aussi au-dessus de la carte (vue de l'espace) ; null : aucun */
      cyclone: function (q) { if (!q) { U.uCycF.value.x = 0; return V; } var p = monde(q.x, q.y, 0); U.uCyc.value.set(p.x, p.z, Math.max(4, q.rayon * ech), Math.max(2.5, q.etendue / q.rayon)); U.uCycF.value.set(q.force == null ? 1 : q.force, q.tour || 0, q.partout ? 1 : 0); return V; },
      /* le courant : part de lumières allumées, case par case (0 à 1) ; la carte de pluie : millimètres par case (l'échelle des couleurs va de 500 à 16 000) */
      /* v1.1 : l'ombre du relief calculée ailleurs, un point par point du relief (0 : ombre, 1 : soleil) ; null rend la main au calcul simple */
      ombrer: function (P) { if (!P) { if (tOR) { uS.tOmbre.value = tO; sOm.set(0, 2, 0); tOR.dispose(); tOR = null; } return V; } if (!tOR) { bOR = new Uint8Array(l * h); tOR = tex(bOR, l, h, T3.RedFormat); uS.tOmbre.value = tOR; } for (var q = 0; q < bOR.length; q++) bOR[q] = P[q] * 255; tOR.needsUpdate = true; return V; },
      courant: function (T) { for (var q = 0; q < n; q++) bL[q] = T ? borne(T[q], 0, 1) * 255 : 255; U.tCour.value.needsUpdate = true; return V; },
      pluies: function (T) { for (var q = 0; q < n; q++) bS[q * 4 + 3] = borne(Math.sqrt(Math.max(0, T[q]) / 14000), 0, 1) * 255; tS.needsUpdate = true; return V; },
      /* pour dessiner autre chose sur l'île sous les nuages : ce qui reste de lumière à travers eux (rgb : leur couleur, a : la transparence) */
      voile: function () { return { tNua: tN, tNuaD: tD, uEcran: uS.uEcran, uAvecNuages: uMoN }; },
      nuages: true,
      /* le ciel vient de changer d'un coup (scène installée) : ne pas adoucir */
      poser: function () { prem = true; ecl.length = 0; if (trait) trait.visible = false; if (cibles) cibles.neuf = true; return V; },
      /* un éclair : e = { force, graine } ; il part du nuage le plus chargé, tiré au sort */
      eclair: function (e) {
        e = e || {}; var r = alea(e.graine || (temps * 1000) | 0), best = -1, bq = 0, q; for (q = 0; q < 60; q++) { var c = Math.floor(r() * n), s = C.nuage[c] * (0.4 + r()); if (s > best) { best = s; bq = c; } } if (best < 0.4) return null;
        var px = (bq % I.l + r()) * I.finesse, py = (((bq / I.l) | 0) + r()) * I.finesse, base = C.base[bq], haut = monde(px, py, base + (C.haut[bq] - base) * 0.35), px2 = borne(px + (r() - 0.5) * 14, 1, l - 2), py2 = borne(py + (r() - 0.5) * 14, 1, h - 2), bas = monde(px2, py2);
        var u = { p: haut, age: 0, f: e.force == null ? 0.8 : e.force, sol: bas, triple: !!e.triple }; ecl.push(u); if (ecl.length > 3) ecl.shift(); tracer(monde(px, py, base + 120).toArray(), bas.toArray(), (e.graine || 7) + 1); trait.visible = true; trait.userData.age = 0; return u;
      },
      maj: function (dt) {
        dt = Math.min(0.1, dt || 0); temps += dt; U.uTemps.value = temps; var g = I._deplace(); U.uDerive.value.set(g[0], g[1]); empaqueter(dt || 0.016); ombreMontagnes(); porterFils(dt);
        var fl = 0, q; for (q = 0; q < 3; q++) uN.uEclairs.value[q].w = 0;
        for (q = ecl.length - 1; q >= 0; q--) { var e = ecl[q]; e.age += dt; if (e.age > 0.55) { ecl.splice(q, 1); continue; } var a = Math.exp(-e.age * 9) + (e.triple ? 0.7 * Math.exp(-Math.pow((e.age - 0.2) * 22, 2)) : 0.35 * Math.exp(-Math.pow((e.age - 0.14) * 26, 2))); uN.uEclairs.value[q].set(e.p.x, e.p.y, e.p.z, a * e.f); if (a * e.f > fl) { fl = a * e.f; uS.uFlashP.value.copy(e.p); } }
        uS.uFlash.value = fl; if (trait.visible) { trait.userData.age += dt; uT.uForce.value = 5 * Math.exp(-trait.userData.age * 8); if (trait.userData.age > 0.4) trait.visible = false; }
        if (gouv.actif && dt > 0) { gouv.t += dt; gouv.n++; if (gouv.t > 2.5) { var ms = gouv.t / gouv.n * 1000; if (ms > 34 && echN > 0.2) echN = Math.max(0.2, echN * 0.8); gouv.t = gouv.n = 0; } }
        return V;
      },
      /* à appeler à chaque image, juste avant le rendu de la scène : les nuages se calculent en petit, à part */
      preparer: function (cam) {
        cam = cam || o.camera; var t = rd.getRenderTarget(), s = rd.getSize(new T3.Vector2()), pr = rd.getPixelRatio(); uMoN.value = V.nuages ? 1 : 0; qF.visible = V.nuages; if (!V.nuages) return V;
        taille(s.x * pr * (o.superech || 1), s.y * pr * (o.superech || 1)); cam.updateMatrixWorld(); PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); uN.uInvPV.value.copy(PV).invert(); uN.uAvPV.value.copy(avPV); cam.getWorldPosition(uN.uOeil.value);
        var bouge = 0, a = PV.elements, b = avPV.elements, q; for (q = 0; q < 16; q++) bouge += Math.abs(a[q] - b[q]); uN.uMemoire.value = cibles.neuf ? 0 : bouge > 0.02 ? Math.min(memoire, 0.8) : memoire; uN.uGrain.value = (im++ % 64) * 5.588238;
        var f = o.scene.fog; if (f && f.isFog) { uN.uBrumeA.value = f.near; uN.uBrumeB.value = f.far; uN.uBrumeC.value.copy(f.color); }
        var auto = rd.autoClear, tm = rd.toneMapping, sh = rd.shadowMap.enabled; rd.autoClear = true; rd.toneMapping = T3.NoToneMapping; var cc = rd.getClearColor(new T3.Color()), ca = rd.getClearAlpha(); rd.setClearColor(0, 0);
        rd.setRenderTarget(cibles.p); rd.render(scP, cam); uN.tProf.value = cibles.p.texture; uN.tAvC.value = cibles.b.textures[0]; uN.tAvD.value = cibles.b.textures[1]; rd.setRenderTarget(cibles.a); rd.render(scN, camN);
        rd.setRenderTarget(t); rd.setClearColor(cc, ca); rd.autoClear = auto; rd.toneMapping = tm; rd.shadowMap.enabled = sh; var c = cibles.a; cibles.a = cibles.b; cibles.b = c; cibles.neuf = false; tN.value = cibles.b.textures[0]; tD.value = cibles.b.textures[1]; avPV.copy(PV); return V;
      },
      /* ce que la caméra traverse : { altitude, nuage, pluie } au point où elle est */
      camera: function (cam) { var p = (cam || o.camera).position, px = p.x / pas / ech + (l - 1) / 2, py = p.z / pas / ech + (h - 1) / 2, alt = p.y / ech / exag, dd = px > -l * 0.3 && py > -h * 0.3 && px < l * 1.3 && py < h * 1.3; if (!dd) return { altitude: alt, pluie: 0, nuage: 0, dedans: false }; var w = I.lieu({ x: borne(px, 0, l - 1), y: borne(py, 0, h - 1), alt: alt }); return { altitude: alt, pluie: alt < w.base + 100 ? w.pluie : 0, nuage: w.brouillard, dedans: true, vent: w.vent, rafale: w.rafale, ventDir: w.ventDir }; },
      /* où un rayon touche l'île : { x, y } en points du relief, ou null */
      pointer: function (a, d) { var t, py, dt = 0.6; for (t = 0; t < 1400; t += dt) { var X = (a.x + d.x * t) / pas / ech + (l - 1) / 2, Y = (a.z + d.z * t) / pas / ech + (h - 1) / 2; py = a.y + d.y * t; if (py < -1) return null; if (X < 0 || Y < 0 || X > l - 1 || Y > h - 1) continue; if (py <= Math.max(0, R.alt(X, Y)) * exag * ech) return { x: X, y: Y, mer: R.alt(X, Y) < 0.5 }; } return null; },
      etat: function () { return { actif: true, version: VERSION, qualite: qual, maillage: [gl + 1, gh + 1], ecran: [ecran.x, ecran.y], nuages: [petit.x, petit.y], pas: [44, 72, 110][qual], fils: fil.visible ? NF : 0, eclairs: ecl.length, images: im, temps: temps, carte: uS.uMode.value }; },
      liberer: function () { if (stop) stop(); [grp, fil, trait].forEach(function (q) { o.scene.remove(q); }); if (cibles) [cibles.p, cibles.a, cibles.b].forEach(function (t) { t.dispose(); }); libere.forEach(function (z) { try { z.dispose(); } catch (e) { /* déjà rendu */ } }); V.actif = false; }
    };
    empaqueter(1); ombreMontagnes(); return V;
  }

  /* ============ 5. La coupe : l'île tranchée d'une côte à l'autre ============ */
  /* Dessine sur un canvas 2D la tranche entre deux points : relief, couvercle de l'alizé, nuages, pluie et vent, tels que le calcul les donne.
   * o : { de: [x, y], a: [x, y] } en points du relief, noms: [{ t: 0..1, nom }], largeur, hauteur (pixels CSS), ratio } */
  function coupe(cv, I, o) {
    o = o || {}; var R = I.relief, c = cv.getContext('2d'), W = o.largeur || 640, H = o.hauteur || 240, rt = o.ratio || 1, A = o.de || [0, R.h * 0.4], B = o.a || [R.l - 1, R.h * 0.37], e = I.etat(), pg = 40, pb = 24, L = W - pg - 8, HT = H - pb - 8, zi = I.situation.zi, zmax = Math.max(3600, Math.min(9000, zi * 1.25)), N = 200, i, F = I.finesse;
    if (cv.width !== Math.round(W * rt) || cv.height !== Math.round(H * rt)) { cv.width = Math.round(W * rt); cv.height = Math.round(H * rt); } c.setTransform(rt, 0, 0, rt, 0, 0); c.clearRect(0, 0, W, H);
    function X(t) { return pg + t * L; } function Y(z) { return 8 + HT * (1 - z / zmax); } function P(t) { return [mix(A[0], B[0], t), mix(A[1], B[1], t)]; } function ch(T, p) { return bili(T, I.l, I.h, (p[0] + 0.5) / F - 0.5, (p[1] + 0.5) / F - 0.5); }
    var g = c.createLinearGradient(0, 0, 0, H - pb); g.addColorStop(0, '#16344c'); g.addColorStop(1, '#4d86a6'); c.fillStyle = g; c.fillRect(pg, 8, L, HT);
    c.save(); c.beginPath(); c.rect(pg, 8, L, HT); c.clip();
    /* les nuages et la pluie, colonne par colonne */
    var C = I.champs, pasX = L / N, ux = (B[0] - A[0]) / Math.hypot(B[0] - A[0], B[1] - A[1]), uy = (B[1] - A[1]) / Math.hypot(B[0] - A[0], B[1] - A[1]);
    for (i = 0; i < N; i++) { var t = (i + 0.5) / N, p = P(t), z = Math.max(0, R.alt(p[0], p[1])), qc = ch(C.nuage, p), ht = ch(C.haut, p), ba = ch(C.base, p), pl = ch(C.pluie, p), a = lisse(0.03, 0.9, qc);
      if (pl > 0.05) { c.fillStyle = 'rgba(150,200,235,' + (0.12 + 0.6 * lisse(0, 25, pl)).toFixed(3) + ')'; c.fillRect(X(t) - pasX / 2, Y(ba), pasX + 0.6, Math.max(0, Y(z) - Y(ba))); }
      if (a > 0.02 && ht > ba) { var y1 = Y(ht), y2 = Y(Math.max(ba, z)); if (y2 > y1) { var gn = c.createLinearGradient(0, y1, 0, y2); gn.addColorStop(0, 'rgba(250,252,255,' + (a * 0.35).toFixed(3) + ')'); gn.addColorStop(0.35, 'rgba(250,252,255,' + (a * 0.95).toFixed(3) + ')'); gn.addColorStop(1, 'rgba(176,190,206,' + (a * 0.92).toFixed(3) + ')'); c.fillStyle = gn; c.fillRect(X(t) - pasX / 2, y1, pasX + 0.6, y2 - y1); } }
    }
    /* le relief */
    c.beginPath(); c.moveTo(X(0), Y(0)); for (i = 0; i <= N * 2; i++) { var p2 = P(i / N / 2); c.lineTo(X(i / N / 2), Y(Math.max(0, R.alt(p2[0], p2[1])))); } c.lineTo(X(1), Y(0)); c.closePath(); g = c.createLinearGradient(0, Y(3000), 0, Y(0)); g.addColorStop(0, '#7c6a52'); g.addColorStop(0.45, '#3f5a2f'); g.addColorStop(1, '#6d8740'); c.fillStyle = g; c.fill(); c.fillStyle = '#1b5a80'; c.fillRect(pg, Y(0), L, 4);
    /* le couvercle */
    if (zi < zmax) { c.setLineDash([7, 6]); c.strokeStyle = '#ffd27a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(pg, Y(zi)); c.lineTo(pg + L, Y(zi)); c.stroke(); c.setLineDash([]); }
    /* le vent dans le plan de la coupe : des flèches couchées sur la pente */
    for (i = 0; i < 17; i++) { var tt = (i + 0.5) / 17, q = P(tt), w = I.ventA(q[0], q[1]), v = w[0] * ux + w[1] * uy, z2 = Math.max(0, R.alt(q[0], q[1])), len = borne(v * 3, -26, 26); if (Math.abs(len) < 3) continue; var q2 = P(tt + len / L), z3 = Math.max(0, R.alt(q2[0], q2[1])), x1 = X(tt), y3 = Y(z2 + zmax * 0.035), x2 = x1 + len, y4 = Y(z3 + zmax * 0.035), an = Math.atan2(y4 - y3, x2 - x1); c.strokeStyle = c.fillStyle = v * e.brise > 0 || Math.abs(v) < 9 ? '#ffffff' : '#ffffff'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x1, y3); c.lineTo(x2, y4); c.stroke(); c.beginPath(); c.moveTo(x2, y4); c.lineTo(x2 - 6 * Math.cos(an - 0.5), y4 - 6 * Math.sin(an - 0.5)); c.lineTo(x2 - 6 * Math.cos(an + 0.5), y4 - 6 * Math.sin(an + 0.5)); c.fill(); }
    c.restore();
    c.fillStyle = '#c9dbe6'; c.font = '12px system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; for (i = 0; i <= zmax; i += zmax > 6000 ? 2000 : 1000) c.fillText(i ? i / 1000 + ' km' : 'mer', pg - 5, Y(i));
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; var der = -99; (o.noms || []).forEach(function (m) { var xx = X(m.t), lg = c.measureText(m.nom).width; xx = borne(xx, pg + lg / 2, pg + L - lg / 2); if (xx - lg / 2 < der + 6) return; der = xx + lg / 2; c.fillText(m.nom, xx, H - 7); });
    if (zi < zmax) { c.textAlign = 'left'; c.fillStyle = '#ffd27a'; c.fillText('couvercle de l\'alizé', pg + 6, Y(zi) - 6); }
    return { zmax: zmax };
  }

  /* la pluie d'une année calculée, comparée aux stations : [{ nom, alt, mesure, calcul }] */
  function controle(R) {
    if (!R.annee) return []; var a = octets(R.annee.z), l = R.annee.l, h = R.annee.h, t = new Float32Array(l * h), i, F = R.l / l; for (i = 0; i < t.length; i++) t[i] = a[i] / 255 * a[i] / 255 * R.annee.max;
    return R.stations.map(function (s) { return { nom: s.nom, alt: s.alt, mesure: s.mm, calcul: Math.round(bili(t, l, h, (s.x + 0.5) / F - 0.5, (s.y + 0.5) / F - 0.5)), source: R.sources[s.source] || '' }; });
  }

  var SAVOIR = {
    sujet: 'météo de l\'île : le temps calculé sur le vrai relief de La Réunion', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-meteo-ile.js',
    resume: 'Le temps qu\'il fait partout sur l\'île, en deux parties : un calcul pur (alizé qui contourne et franchit le relief, air qui monte, nuages, pluie, air sec de l\'autre côté, brise de pente du jour et de la nuit, couvercle de l\'inversion) et un rendu three.js (île, mer, nuages en volume, ombres des nuages et des montagnes, rideaux de pluie, éclairs, arc-en-ciel, vent en fils). Il suit une météo KwFX_METEO : une seule météo par jeu.',
    quand: ['jeu ou atelier sur la carte de l\'île', 'expliquer pourquoi il pleut à l\'est et pas à l\'ouest', 'passage d\'un cyclone vu du ciel', 'temps différent selon la commune'],
    sources: [
      'Météo-France, normales reprises par l\'Insee Réunion (Tableau économique de La Réunion 2010) : pluie de sept stations',
      'Météo-France, normales 1991-2020 : Gros Piton Sainte-Rose et Bellecombe-Jacob ; Atlas climatique de La Réunion : Hauts de Sainte-Rose, 10 929 mm par an',
      'A. Barcelo et J. Coudray, Revue des sciences de l\'eau, 1996 : douze mètres de pluie par an entre 1 300 et 1 800 m sur le versant est de la Fournaise (La Réunion), inversion vue entre 2 000 et 2 500 m',
      'A. Réchou et al., Quarterly Journal of the Royal Meteorological Society, 2019 : régimes d\'alizé et saisons de La Réunion',
      'S. El Gdachi et al., 2024 (campagne BIO-MAÏDO) : brises de pente du Maïdo, heures, vitesses et rencontre avec l\'alizé',
      'Météo-France : records du monde de pluie de l\'île (Foc-Foc 1966, Commerson 2007)'
    ],
    regles: [
      'Une seule météo : KwFX_METEO choisit le temps, KwFX_METEO_ILE dit ce que l\'île en fait, lieu par lieu.',
      'L\'image obéit au calcul : là où l\'air monte il y a un nuage, là où il redescend le ciel s\'ouvre. Ne pas poser un nuage à la main.',
      'Côte au vent arrosée, côte sous le vent sèche ; le matin les pentes de l\'Ouest sont claires, les nuages y montent avec la brise, la nuit le ciel se dégage.',
      'Les hauts sommets dépassent souvent le couvercle de l\'alizé : on y est au soleil, au-dessus d\'une mer de nuages.',
      'L\'arc-en-ciel n\'est pas dessiné : il apparaît là où la pluie est éclairée, à 42 degrés du point opposé au soleil.',
      'Contrôler un modèle contre des mesures : ici la pluie d\'une année aux onze stations, comparée au calcul et montrée à l\'écran.',
      'Les nuages se calculent en petit (un tiers à la moitié de l\'écran) puis se posent avec la profondeur du sol : sans elle, un halo borde les crêtes.',
      'Appeler V.maj(dt) puis V.preparer(camera) juste avant le rendu de la scène.',
      'Dire à l\'écran que ce n\'est pas une prévision : seule la vigilance de Météo-France compte.'
    ],
    pieges: [
      'La page des normales de meteofrance.re peut rendre les mêmes chiffres pour toutes les stations : recouper avant d\'écrire une valeur.',
      'Mélanger les unités : masse volumique (kg/m³) x variation de vapeur (kg/kg par m) x vitesse x épaisseur donne des mm par seconde, sans facteur 1 000.',
      'Dans l\'hémisphère sud, le soleil de midi est au nord : KwFX_PLATEAU.soleilDe ne connaît pas le nord, prendre KwFX_METEO_ILE.soleilDe(heure, jour).',
      'Empiler ce rendu et un autre ciel de nuages (KwFX_PLATEAU nuages, KwFX_METEO.ciel) : garder les nuages du plateau à zéro.',
      'Les coefficients du modèle sont des repères réglés sur onze stations ; les cirques et les ravines étroites sont plus fins que la maille (570 m).'
    ]
  };
  var API = { version: VERSION, relief: relief, cone: cone, simulation: simulation, creer: creer, coupe: coupe, controle: controle, voulu: voulu, soleilDe: soleilDe, SITUATIONS: SITUATIONS, REGLAGES: P, cycleBrise: cycleBrise, levers: levers, DIR_MOIS: DIR_MOIS, T_MER: T_MER, GRADIENT: GRADIENT, moisDe: moisDe, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; global.KwFX_METEO_ILE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
})(typeof window !== 'undefined' ? window : globalThis);
