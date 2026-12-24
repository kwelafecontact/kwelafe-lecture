/*! KwFX Récif 1.1 : le récif vivant de La Réunion (24 décembre 2026)
 * window.KwFX_RECIF : du calcul seul, testé sous Node, sans image.
 *   chantier(o)      : 8 500 ans de construction, une coupe de la plage au large, couche après couche
 *   carre(o)         : un carré de platier, colonie par colonie, semaine après semaine : la chaleur, l'algue dorée qui part, la faim, la mort, le gazon, les brouteurs, les jeunes, le retour
 *   derouler(C, o)   : joue des années et garde une image de temps en temps
 *   polype(S)        : ce que vit un polype selon ce qui lui reste d'algues dorées
 * La chaleur est celle des satellites (NOAA Coral Reef Watch), au large de Saint-Gilles. Ce n'est pas un outil de prévision.
 * Outil d'atelier : ni score, ni minuteur, ni voix. Dépend de rien.
 */
(function (global) {
  'use strict';
  var VERSION = '1.1', PI = Math.PI, PI2 = 2 * PI, MMM = 27.92;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mel(a, b, t) { return a + (b - a) * t; }
  function alea(g) { var s = g >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function normal(rd) { return Math.sqrt(-2 * Math.log(1 - rd())) * Math.cos(PI2 * rd()); }

  /* ================= 1. le chantier : 8 500 ans =================
     Le niveau de la mer : environ vingt mètres de montée en 8 500 ans, vite d'abord, puis lentement, à sa place d'aujourd'hui il y a 2 000 à 3 000 ans (Camoin et coll., 1997, forages de Maurice, La Réunion et Mayotte ; Montaggioni et Faure, 1980). */
  var MER = [[11000, -30], [10000, -24], [8500, -15.2], [7500, -7.6], [7000, -5.6], [6000, -3.9], [5000, -2.6], [4000, -1.3], [3000, -0.3], [2500, 0], [0, 0]];
  function mer(age) { for (var i = 1; i < MER.length; i++) if (age >= MER[i][0]) return mel(MER[i][1], MER[i - 1][1], (age - MER[i][0]) / (MER[i - 1][0] - MER[i][0])); return 0; }
  /* la lumière baisse avec la profondeur, la pousse suit : tangente hyperbolique de la lumière (Bosscher et Schlager, 1992) */
  function pousse(prof, max) { return prof <= 0 ? 0 : max * Math.tanh(2000 * Math.exp(-0.1 * prof) / 300) * lisse(0, 0.5, prof); }
  function chantier(o) {
    o = o || {}; var DX = 5, N = 200, PAS = 25, debut = o.debut || 8500, max = o.pousse || 4.6, plafond = 0.45, socle = new Float64Array(N), haut = new Float64Array(N), couches = [], i, k, age, z, d, t, m, tour;
    /* la pente de basalte noyée peu à peu : douce près de la côte, plus raide au large (repère) */
    for (i = 0; i < N; i++) { d = i * DX; socle[i] = 1.6 - 0.030 * d - (o.pente || 0.0002) * Math.pow(Math.max(0, d - (o.coude || 330)), 2) + 0.35 * Math.sin(d * 0.045) + 0.2 * Math.sin(d * 0.11 + 1); haut[i] = socle[i]; }
    function couche(a) { couches.push({ age: a, mer: mer(a), haut: Float64Array.from(haut) }); }
    couche(debut);
    for (age = debut - PAS; age >= 0; age -= PAS) {
      m = mer(age); var bord = 0, av = Float64Array.from(haut); for (i = 0; i < N; i++) if (m - haut[i] < 1.4 && m - haut[i] > -2) bord = i;
      for (i = 0; i < N; i++) {
        z = m - haut[i]; if (z <= 0) continue; /* l'eau du large renouvelle tout ; derrière la barrière, le sable et l'eau chaude freinent */
        var dehors = lisse(-26, -2, i - bord), v = pousse(z, max) * mel(0.34, 1, dehors) * PAS / 1000, reste = Math.max(0, z - plafond); t = Math.min(v, reste); haut[i] += t;
        /* ce qui dépasse casse : la houle en jette au pied du bord et sur le platier */
        d = (v - t) * 0.55; if (d > 0) { for (k = i; k < N - 1 && m - haut[k] < 1.2; k++); if (k - i < 14) haut[k] += d * 0.62 * Math.min(1, 6 / Math.max(1, k - i + 1)); k = Math.max(0, i - 6); if (m - haut[k] > 0.9) haut[k] += d * 0.3; }
      }
      /* un talus trop raide s'éboule (un peu plus de 20 degrés) */
      for (tour = 0; tour < 3; tour++) for (i = N - 2; i >= 0; i--) { d = haut[i] - haut[i + 1] - DX * (o.talus || 0.4); if (d > 0 && haut[i] > socle[i] + 0.01) { d = Math.min(d / 2, haut[i] - socle[i]); haut[i] -= d; haut[i + 1] += d; } }
      for (i = 0; i < N; i++) haut[i] = Math.min(haut[i], av[i] + 7 * PAS / 1000);                                             /* jamais plus vite que le plus rapide des forages : 7 mm par an */
      if (age % 250 === 0) couche(age);
    }
    var ep = 0, ou = 0, plat = 0; for (i = 0; i < N; i++) { if (haut[i] - socle[i] > ep) { ep = haut[i] - socle[i]; ou = i; } if (haut[i] > -1.6 && haut[i] < 0.2 && haut[i] - socle[i] > 0.5) plat++; }
    function a(age_) { var c0 = couches[0], j; for (j = 1; j < couches.length; j++) { if (couches[j].age <= age_) { t = (c0.age - age_) / Math.max(1, c0.age - couches[j].age); var h = new Float64Array(N); for (i = 0; i < N; i++) h[i] = mel(c0.haut[i], couches[j].haut[i], t); return { age: age_, mer: mer(age_), haut: h }; } c0 = couches[j]; } return c0; }
    /* depuis quand la surface est-elle là, au plus épais ; et la vitesse de montée entre deux âges, en millimètres par an */
    function vitesse(a0, a1, x) { return (a(a1).haut[x] - a(a0).haut[x]) * 1000 / (a0 - a1); }
    var vmax = 0, rattrape = null; for (k = 1; k < couches.length; k++) { t = vitesse(couches[k - 1].age, couches[k].age, ou); vmax = Math.max(vmax, t); if (rattrape == null && couches[k].mer - couches[k].haut[ou] < 1.0) rattrape = couches[k].age; }
    return { pas: DX, n: N, socle: socle, couches: couches, a: a, epaisseur: ep, ou: ou * DX, largeur: plat * DX, moyenne: ep * 1000 / debut, vmax: vmax, rattrape: rattrape, vitesse: vitesse, debut: debut };
  }

  /* ================= 2. le carré vivant =================
     croit : le rayon gagné par an (m) ; seuil : la chaleur accumulée dans le lagon (semaines-degrés, voir LAGON) qui fait partir les algues dorées d'une colonie moyenne ; faim : les semaines que tient une colonie blanche ; tient : les années avant que le squelette s'effondre ; kg : le calcaire fait par an sur un mètre carré de corail vivant */
  var ESPECES = {
    corne: { nom: 'Acropora muricata', court: 'Cornes de cerf', types: ['corne0', 'corne1'], croit: 0.074, rmax: 0.60, seuil: 3.2, faim: 3.4, tient: 3.5, kg: 11, part: 0.36, neuf: 0.25, casse: 1, haute: 0.9 },
    doigt: { nom: 'Acropora digitifera', court: 'Doigts', types: ['doigt0', 'doigt1'], croit: 0.026, rmax: 0.30, seuil: 3.4, faim: 3.4, tient: 6, kg: 9, part: 0.10, neuf: 0.12, casse: 0.4, haute: 0.7 },
    monti: { nom: 'Montipora circumvallata', court: 'Montipora', types: ['monti0'], croit: 0.024, rmax: 0.48, seuil: 5.4, faim: 4.4, tient: 5, kg: 8, part: 0.17, neuf: 0.12, casse: 0.5, haute: 0.7 },
    chou: { nom: 'Pocillopora', court: 'Choux-fleurs', types: ['chou0', 'chou1'], croit: 0.024, rmax: 0.19, seuil: 7.4, faim: 4, tient: 5, kg: 8, part: 0.07, neuf: 0.36, casse: 0.3, haute: 0.5 },
    rus: { nom: 'Porites rus', court: 'Porites rus', types: ['rus0'], croit: 0.018, rmax: 0.62, seuil: 10, faim: 8.7, tient: 14, kg: 9, part: 0.14, neuf: 0.07, casse: 0.25, haute: 0.6 },
    massif: { nom: 'Porites lutea', court: 'Gros massifs', types: ['massif0', 'massif1'], croit: 0.010, rmax: 0.85, seuil: 9, faim: 13.4, tient: 40, kg: 12, part: 0.10, neuf: 0.05, casse: 0.02, haute: 0.55 },
    cerveau: { nom: 'Platygyra, Favites', court: 'Cerveaux', types: ['cerveau0', 'favites0', 'gonia0'], croit: 0.0065, rmax: 0.34, seuil: 9, faim: 10.7, tient: 30, kg: 9, part: 0.06, neuf: 0.03, casse: 0.02, haute: 0.4 }
  }, NOMS = Object.keys(ESPECES);
  /* algues dorées par centimètre carré chez Acropora muricata à Planch'Alizés : 2,11 millions (Denis et coll., 2013) */
  var ALGUES = 2.11e6;
  /* la chaleur du lagon : une sonde posée dans l'eau à Livingstone (La Saline) a compté 2, 4 et 3 semaines-degrés en 2003, 2004 et 2005, quand le satellite en compte 3,5, 4,8 et 7,0 au large (Nicet et Turquet, 2004 ; Guillaume et Turquet, 2005). Les autres années n'ont pas de mesure publiée dans le lagon : on garde la moyenne des trois. */
  var LAGON = { 2003: 0.57, 2004: 0.83, 2005: 0.43 }, LAGON_MOYEN = 0.61;
  function lagon(an) { return LAGON[an] || LAGON_MOYEN; }
  /* ecart : la différence de résistance d'une colonie à l'autre ; endurci : ce que gagne une colonie qui a blanchi et survécu ; herite : la part de résistance que les jeunes tiennent des adultes en vie (repères) */
  var VIE = { ecart: 0.75, endurci: 0.10, plafond: 0.35, herite: 0.7, morceaux: 6.2, jeunes: 1.55 };
  function carre(o) {
    o = o || {}; var cote = o.cote || 16, rd = alea(o.graine || 974), C = [], semaine = 0, id = 0, brout = o.brouteurs == null ? 0.55 : o.brouteurs, boue = o.boue || 0, oursins = o.oursins == null ? 0.5 : o.oursins, chronique = o.chronique == null ? 0.18 : o.chronique, ph0 = PI2 * rd(), ph1 = PI2 * rd(), ph2 = PI2 * rd(), G = Math.round(cote / 0.1), cas = 1, ncas = Math.floor(cote / cas), grille = [], i, j, k, journal = [], aujourd = { sst: MMM, dhw: 0 }, part = LAGON_MOYEN, souche = {}; NOMS.forEach(function (a) { souche[a] = o.endurcis || 0; });                      /* endurcis : la résistance de départ, quand les étés chauds ont déjà trié les coraux */
    function mod(x) { return ((x % cote) + cote) % cote; }
    function ecart(a, b) { var d = Math.abs(a - b); return d > cote / 2 ? cote - d : d; }                                                    /* le carré se referme sur lui-même : il se répète sans bord */
    /* du sable entre les patates : le corail ne prend que sur du dur, un peu plus des trois quarts du carré */
    function dur(x, z) { var a = PI2 / cote; return 0.5 + 0.30 * Math.sin(a * (x + 2 * z) + ph0) * Math.sin(a * (2 * x - z) + ph1) + 0.20 * Math.sin(a * (3 * x + 2 * z) + ph2) + 0.12 * Math.sin(a * (5 * z - 4 * x) + ph0) + 0.08 * Math.sin(a * (7 * x + 6 * z) + ph1); }
    function neuve(e, x, z, r, mere) { var q = ESPECES[e], c = { id: ++id, e: e, k: NOMS.indexOf(e), t: q.types[Math.floor(rd() * q.types.length)], x: mod(x), z: mod(z), r: r, tour: rd() * PI2, teinte: rd(), v: 0.88 + 0.24 * rd(), cran: q.seuil * Math.exp((souche[e] || 0) + VIE.ecart * normal(rd)), force: Math.exp(0.22 * normal(rd)), dur: 0, bl: 0, S: 1, E: 1, p: 1, mort: 0, algue: 0, use: 0, ne: semaine }; if (mere) { c.cran = mere.cran; c.force = mere.force; c.dur = mere.dur; } return c; }
    function ranger() { var n = ncas * ncas; if (grille.length !== n) grille = Array.from({ length: n }, function () { return []; }); else for (i = 0; i < n; i++) grille[i].length = 0; for (i = 0; i < C.length; i++) grille[Math.min(ncas - 1, Math.floor(C[i].z / cote * ncas)) * ncas + Math.min(ncas - 1, Math.floor(C[i].x / cote * ncas))].push(C[i]); }
    function voisins(x, z, r, f) { var a = cote / ncas, u = Math.ceil((r + 0.9) / a), ci = Math.floor(x / a), cj = Math.floor(z / a), p, q, l, m; for (q = -u; q <= u; q++) for (p = -u; p <= u; p++) { l = grille[((cj + q) % ncas + ncas) % ncas * ncas + ((ci + p) % ncas + ncas) % ncas]; for (m = 0; m < l.length; m++) if (f(l[m]) === false) return false; } return true; }
    function libre(x, z, r, tout) { if (dur(mod(x), mod(z)) < 0.33) return false; return voisins(x, z, r, function (c) { var d = Math.hypot(ecart(c.x, x), ecart(c.z, z)); if (c.mort && !tout) return d > c.r * 0.35 + r; return d > (c.r + r) * 0.80; }); }
    /* la part du fond couverte, vue du dessus, sur une grille de dix centimètres ; un squelette couvert d'algues ne compte pas comme du corail */
    function mesurer() {
      var g = new Uint8Array(G * G), h = cote / G, n = [0, 0, 0, 0, 0], par = {}, kg = 0; NOMS.forEach(function (q) { par[q] = 0; });
      C.slice().sort(function (a, b) { return (a.mort ? 0 : 1) - (b.mort ? 0 : 1); }).forEach(function (c) { var q = ESPECES[c.e], R = c.r * 0.93, R2 = R * R, a, b, u, v, ai, bi, ph = c.tour; for (b = Math.floor((c.z - R) / h); b <= (c.z + R) / h; b++) for (a = Math.floor((c.x - R) / h); a <= (c.x + R) / h; a++) { u = (a + 0.5) * h - c.x; v = (b + 0.5) * h - c.z; if (u * u + v * v > R2) continue; ai = ((a % G) + G) % G; bi = ((b % G) + G) % G; var vit = !c.mort && hach(ai * 0.7 + ph, bi * 0.7) < c.p; g[bi * G + ai] = vit ? (c.S < 0.35 ? 3 : c.S < 0.65 ? 2 : 1) + 8 * (c.k + 1) : 4; } });
      for (i = 0; i < g.length; i++) { k = g[i] & 7; n[k]++; if (k && k < 4) { par[NOMS[(g[i] >> 3) - 1]]++; } }
      var t = G * G, viv = (n[1] + n[2] + n[3]) / t; NOMS.forEach(function (q) { par[q] /= t; kg += par[q] * ESPECES[q].kg * 0.9; });
      var sain = viv ? (n[1] + 0.5 * n[2]) / (n[1] + n[2] + n[3]) : 0; kg = kg * (0.25 + 0.75 * sain) + (1 - viv) * 0.55 * brout * (1 - boue);                                            /* les algues roses cimentent un peu, là où c'est brouté et propre */
      var ronge = 0.35 + 5.2 * oursins * (0.35 + 0.65 * (1 - viv)) + 1.1 * brout, net = kg - ronge;
      return { vivant: viv, sain: n[1] / t, pale: n[2] / t, blanc: n[3] / t, squelette: n[4] / t, algues: Math.max(0, 1 - viv) * (1 - 0.35 * brout), blanchi: viv ? (n[2] + n[3]) / (n[1] + n[2] + n[3]) : 0, par: par, colonies: C.length, vivantes: C.filter(function (c) { return !c.mort; }).length, batit: kg, ronge: ronge, net: net, monte: net * 0.69, gazon: 1 - brout };
    }
    function hach(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
    function peupler(part) {
      var t = 0, but = part * cote * cote, e, r, q, n, tot = 0, W = NOMS.map(function (a) { var w = o.parts ? o.parts[a] || 0 : ESPECES[a].part; tot += w; return w; }); ranger(); for (n = 0; n < 60000 && t < but * 1.06; n++) { q = rd() * tot; for (e = 0; e < NOMS.length - 1 && q > W[e]; e++) q -= W[e]; e = NOMS[e]; q = ESPECES[e]; r = q.rmax * (0.22 + 0.72 * Math.pow(rd(), 1.4)); var x = rd() * cote, z = rd() * cote; if (!libre(x, z, r, true)) continue; var c = neuve(e, x, z, r); C.push(c); grille[Math.min(ncas - 1, Math.floor(c.z / cote * ncas)) * ncas + Math.min(ncas - 1, Math.floor(c.x / cote * ncas))].push(c); t += PI * r * r * 0.86; }
    }
    function mourir(c) { c.p = 0; c.mort = semaine || 1; c.S = 0; c.E = 0; }
    /* une semaine : la chaleur vient des satellites, tout le reste se calcule ici */
    function pas(m) {
      semaine++; aujourd = m || { sst: 26, dhw: 0 }; part = aujourd.part == null ? LAGON_MOYEN : aujourd.part; var chaud = aujourd.sst > MMM + 0.6, ete = lisse(23.5, 27.5, aujourd.sst), c, q, x, f; if (semaine % 13 === 1) ranger();
      for (i = 0; i < C.length; i++) {
        c = C[i]; q = ESPECES[c.e];
        if (c.mort) { c.algue += (1 - c.algue) * 0.16; c.use += (0.45 + 0.9 * oursins + 0.35 * brout) / (q.tient * 52); continue; }
        x = aujourd.dhw * part / (c.cran * (1 + c.dur)); f = lisse(0.92, 1.5, x) * (chaud || x > 1.15 ? 1 : 0.35); c.S *= 1 - 0.30 * f; if (f < 0.12) c.S += (0.02 + 0.13 * c.S) * Math.max(0, 1 - c.S);
        if (c.S < 0.65) c.bl = 1; else if (c.bl && c.S > 0.9) { c.bl = 0; c.dur = Math.min(VIE.plafond, c.dur + VIE.endurci); } /* elle a blanchi, elle s'est remise : un peu plus dure à la chaleur */
        /* les algues dorées donnent presque toute la nourriture : sans elles, la réserve fond */
        c.E = borne(c.E + (c.S > 0.42 ? 0.035 * c.S : -(1 - c.S / 0.42) / (q.faim * c.force)), 0, 1);
        if (c.E <= 0) { c.p -= 0.05 + 0.22 * c.p; if (c.p < 0.06) { mourir(c); continue; } } else if (c.E > 0.5 && c.p < 1) c.p = Math.min(1, c.p + (0.002 + 0.006 * c.p) * (1 - 0.6 * boue));
        if (semaine % 13 === c.id % 13 && c.r < q.rmax && c.E > 0.4) { f = q.croit / 4 * (0.35 + 0.65 * c.S) * c.p * mel(0.7, 1.15, ete) * (1 - 0.55 * boue) * Math.pow(1 - c.r / q.rmax, 0.35) * (1 - 0.4 * Math.pow(1 - brout, 1.5)); var gene = 1; voisins(c.x, c.z, c.r, function (v) { if (v === c || v.mort && v.use > 0.6) return; var d = Math.hypot(ecart(v.x, c.x), ecart(v.z, c.z)), s = (c.r + v.r) * (c.e === 'corne' ? 0.72 : 0.80); if (d < s && v.r > c.r * 0.35) { gene *= 0.25; if (!v.mort && c.e === 'corne' && v.r < c.r && !/massif|rus/.test(v.e)) v.p -= 0.06; } }); c.r += f * gene; }
        /* sous un gazon haut, les jeunes étouffent */
        if (c.r < 0.07 && rd() < 0.05 * Math.pow(1 - brout, 2)) { mourir(c); continue; }
        /* la vie ordinaire : maladies, sable, coups de queue, étoiles, petites marées basses */
        if (rd() < chronique / 52 * (c.e === 'massif' ? 0.35 : c.e === 'cerveau' || c.e === 'rus' ? 0.6 : 1.15) * (1 + 2.2 * boue)) c.p *= rd() < 0.45 ? 0 : 0.35 + 0.5 * rd();
        if (c.p < 0.06) mourir(c);
      }
      if (semaine % 4 === 0) {
        C = C.filter(function (v) { return !(v.mort && v.use >= 1); }); ranger();
        /* les jeunes : très peu sur cette île (Jouval et coll., 2019), et seulement là où le gazon est court et l'eau propre */
        var viv = 0, cor = 0, S = cote * cote; for (i = 0; i < C.length; i++) if (!C[i].mort) { f = PI * C[i].r * C[i].r * C[i].p; viv += f; if (C[i].e === 'corne') cor += f; } viv /= S; cor /= S;
        NOMS.forEach(function (a) { var t = 0, w = 0, m; for (i = 0; i < C.length; i++) if (C[i].e === a && !C[i].mort) { m = C[i].r * C[i].r * C[i].p; w += m; t += m * Math.log(C[i].cran / ESPECES[a].seuil); } if (w) souche[a] = VIE.herite * t / w; });
        var place = Math.pow(brout, 1.6) * (1 - 0.92 * boue) * (0.45 + 1.8 * Math.min(0.3, viv)), n = VIE.jeunes * place * S / 13, e, z; n = Math.floor(n) + (rd() < n % 1 ? 1 : 0);
        for (k = 0; k < n; k++) { q = rd(); for (e = 0; e < NOMS.length - 1 && q > ESPECES[NOMS[e]].neuf; e++) q -= ESPECES[NOMS[e]].neuf; e = NOMS[e]; x = rd() * cote; z = rd() * cote; if (libre(x, z, 0.03, false)) C.push(neuve(e, x, z, 0.015 + 0.01 * rd())); }
        /* les cornes se plantent aussi par morceaux tombés près de la mère */
        n = VIE.morceaux * cor * (1 - 0.8 * boue) * S / 13; n = Math.floor(n) + (rd() < n % 1 ? 1 : 0); var meres = n ? C.filter(function (v) { return v.e === 'corne' && !v.mort && v.r > 0.16; }) : []; for (k = 0; k < n && meres.length; k++) { q = meres[Math.floor(rd() * meres.length)]; f = rd() * PI2; e = q.r * (1.1 + 1.5 * rd()); x = mod(q.x + Math.cos(f) * e); z = mod(q.z + Math.sin(f) * e); if (libre(x, z, 0.06, false)) C.push(neuve('corne', x, z, 0.05 + 0.03 * rd(), q)); } ranger();
      }
      return api;
    }
    /* un coup : cyclone (la houle casse), boue des ravines, marée trop basse, étoiles ou ancre */
    function coup(type, f) {
      f = borne(f, 0, 1); var n = 0; journal.push({ semaine: semaine, type: type, force: f }); C.slice().forEach(function (c) {
        var q = ESPECES[c.e], d; if (type === 'houle') { d = f * q.casse * (0.35 + 0.65 * c.r / q.rmax) * (c.mort ? 1.4 : 1); if (rd() < d) { n++; if (rd() < 0.55 || c.mort) c.use = 2, c.mort || mourir(c); else c.r *= 0.35 + 0.3 * rd(); } }
        else if (type === 'boue') { d = f * (c.e === 'corne' || c.e === 'doigt' ? 1.12 : /massif|cerveau/.test(c.e) ? 0.62 : 0.88); if (!c.mort && rd() < d) { n++; mourir(c); c.algue = 0.7; } }
        else if (type === 'maree') { d = f * q.haute * (0.55 + 0.6 * c.r / q.rmax) * (0.6 + 0.8 * rd()); if (!c.mort) { c.p *= 1 - Math.min(0.97, d); n++; if (c.p < 0.2) mourir(c); } }
      }); C = C.filter(function (c) { return c.use < 1.5; }); ranger(); return n;
    }
    function etat() { return C; }
    /* ce que les étés chauds ont trié : le logarithme de la résistance moyenne des colonies en vie, rapportée à celle de 1999 */
    function resistance() { var t = 0, w = 0; C.forEach(function (c) { if (c.mort) return; var m = c.r * c.r * c.p; w += m; t += m * Math.log(c.cran * (1 + c.dur) / ESPECES[c.e].seuil); }); return w ? t / w : 0; }
    var api = { cote: cote, dur: dur, pas: pas, coup: coup, mesurer: mesurer, colonies: etat, resistance: resistance, journal: journal, semaine: function () { return semaine; }, mer: function () { return aujourd; },
      regler: function (r) { if (r.brouteurs != null) brout = borne(r.brouteurs, 0, 1); if (r.boue != null) boue = borne(r.boue, 0, 1); if (r.oursins != null) oursins = borne(r.oursins, 0, 1); return api; }, reglages: function () { return { brouteurs: brout, boue: boue, oursins: oursins }; }, planter: function (n) { var m = 0, x, z; for (k = 0; k < n * 8 && m < n; k++) { x = rd() * cote; z = rd() * cote; if (libre(x, z, 0.08, false)) { C.push(neuve(rd() < 0.75 ? 'corne' : 'doigt', x, z, 0.07)); m++; } } ranger(); return m; },
      cliche: function () { var l = new Array(C.length), c; for (i = 0; i < C.length; i++) { c = C[i]; l[i] = { id: c.id, e: c.e, t: c.t, x: c.x, z: c.z, r: c.r, tour: c.tour, teinte: c.teinte, v: c.v, S: c.S, p: c.p, algue: c.algue, use: c.use, mort: !!c.mort }; } return { semaine: semaine, colonies: l, mer: { sst: aujourd.sst, dhw: aujourd.dhw }, mesure: mesurer() }; } };
    peupler(o.couvert == null ? 0.42 : o.couvert); return api;
  }

  /* le fond sous le carré, pour KwFX_LAGON.creer({ site }) : un platier par un mètre et demi à deux mètres d'eau, des patates de roche et du sable entre elles ; il se répète tous les « cote » mètres comme le carré */
  function fond(C, o) {
    o = o || {}; var prof = o.prof || 1.9, L = C.cote, a = PI2 / L;
    function dur(x, z) { return lisse(0.02, 0.40, C.dur(x, z)); }
    function mesure(x, z) { return -prof - 0.30 * (1 - dur(x, z)) + 0.16 * Math.sin(a * (x - z) + 0.7) + 0.10 * Math.sin(a * (2 * x + z)) - 0.05 * Math.max(0, z - 24) + 0.02 * Math.max(0, -22 - z); }
    function sol(x, z) { var d = dur(x, z), y = mesure(x, z); return y + d * (0.065 * Math.sin(a * 9 * x + 2.2 * Math.sin(a * 4 * z)) * Math.sin(a * 8 * z + 1.7 * Math.sin(a * 5 * x)) + 0.030 * Math.sin(a * 23 * x + 1) * Math.sin(a * 21 * z)) + (1 - d) * 0.012 * Math.sin(z * 12 + 3 * Math.sin(x * 1.3)); }
    function zones(x, z) { var d = dur(x, z); return { herbier: 0, sable: 1 - d, jardin: d * 0.8, platier: d * 0.75, barriere: 0, plage: 0, dur: d, prof: -mesure(x, z) }; }
    return { site: Object.assign({ coraux: {}, couvre: 0, mer: 0, mort: 0, roches: 0, halimede: 0.10, habitants: { oursin0: 34, oursin2: 5, holo0: 5, holo2: 4, linckia0: 3, ophiure0: 6 } }, o.site || {}), sol: sol, zones: zones, mesure: mesure, dur: dur, largeur: 31, lieu: 'site', nuage: 1, fin: 37, coupe: function (z) { return sol(0, z); }, arriere: function () { return 0; }, bornes: { x: 26, z0: -20, z1: 35 }, lettre: function (x, z) { return dur(x, z) < 0.35 ? 's' : 'j'; } };
  }
  /* la liste des colonies pour L.peupler : le carré répété tout autour, chaque colonie avec son état (blanc, algue, part vivante, usure) */
  function planter(colonies, cote, o) {
    o = o || {}; var n = o.tours == null ? 1 : o.tours, l = [], i, j, k, c, x, z; for (k = 0; k < colonies.length; k++) { c = colonies[k]; for (j = -n; j <= n; j++) for (i = -n; i <= n; i++) { x = c.x - cote / 2 + i * cote; z = c.z - cote / 2 + 4 + j * cote; if (Math.abs(x) > 30.5 || z < -42 || z > 46) continue; if ((i || j) && c.r < 0.05) continue; l.push({ id: c.id * 81 + (j + 4) * 9 + i + 4, type: c.t, x: x, z: z, r: c.r, tour: c.tour, teinte: c.teinte, v: c.v, e: [1 - c.S, c.algue, c.p, Math.min(1, c.use)], mort: c.mort, esp: c.e, src: c.id }); } }
    if (o.max && l.length > o.max) { l.forEach(function (q) { q.w = q.r / (1 + Math.hypot(q.x, q.z - 4) / 5); }); l.sort(function (a, b) { return b.w - a.w; }); l.length = o.max; } return l;
  }

  /* ================= 3. dérouler des années =================
     serie : { an : [[sst, dhw] par semaine] } ; coups : [{ an, sem, type, force }] ; garder(an, sem) dit quand garder une image */
  function derouler(C, o) {
    var images = [], a, s, m, l; for (a = o.de; a <= o.a; a++) { l = typeof o.serie === 'function' ? o.serie(a) : o.serie[a]; if (!l) continue; for (s = 0; s < 52; s++) { if (o.fin && a === o.a && s >= o.fin) break; m = l[Math.min(s, l.length - 1)]; C.pas({ sst: m[0] + (o.plus || 0), dhw: m[1], part: lagon(a) }); (o.coups || []).forEach(function (c) { if (c.an === a && c.sem === s) C.coup(c.type, c.force); }); if (!o.garder || o.garder(a, s)) { var q = C.cliche(); q.an = a; q.sem = s; images.push(q); } } if (o.suivi) o.suivi((a - o.de + 1) / (o.a - o.de + 1)); } return images;
  }
  /* la chaleur accumulée sur douze semaines, comme la compte la NOAA : ce qui dépasse d'un degré la moyenne du mois le plus chaud */
  function dhw(sst, mmm) { mmm = mmm == null ? MMM : mmm; return sst.map(function (x, i) { var s = 0, j; for (j = Math.max(0, i - 11); j <= i; j++) if (sst[j] - mmm >= 1) s += sst[j] - mmm; return s; }); }
  /* un été inventé pour « Et après » : une année fraîche ou chaude, tirée des vraies ; chaleur de 0 à 20 semaines-degrés */
  function ete(d) { var l = [], s, t, v; for (s = 0; s < 52; s++) { t = 25.4 + 2.55 * Math.cos((s - 7) / 52 * PI2) + 0.075 * d * Math.exp(-Math.pow((s - 8) / 8, 2)); v = d * lisse(3, 14, s) * (1 - lisse(15, 25, s)); l.push([t, v]); } return l; }

  /* ================= 4. un polype =================
     S : la part d'algues dorées qui reste (1 = tout va bien) ; lumiere : 0 à 1 */
  function polype(S, lumiere) { var l = lumiere == null ? 1 : lumiere, sucre = Math.min(1, S / 0.8) * l; return { algues: S * ALGUES, nourri: Math.round(100 * (0.1 + 0.9 * Math.min(1, S / 0.8))) / 100, squelette: 0.17 * (0.25 + 0.75 * Math.min(1, S / 0.8)), couleur: S < 0.35 ? 'blanc' : S < 0.65 ? 'pâle' : 'doré', oxygene: sucre, tentacules: l > 0.35 ? 0.35 : 1 }; }

  /* les événements de l'île (rapport IFRECOR, 2026 ; GCRMN, 2017). La force de chaque coup est réglée, pas mesurée. */
  var EVENEMENTS = [
    { an: 2002, sem: 3, type: 'houle', force: 0.10, nom: 'Cyclone Dina' }, { an: 2007, sem: 8, type: 'houle', force: 0.07, nom: 'Cyclone Gamède' },
    { an: 2004, sem: 27, type: 'houle', force: 0.06, nom: 'Forte houle australe' },
    { an: 2012, sem: 5, type: 'boue', force: 0.05, nom: 'Fortes pluies, eau boueuse' }, { an: 2015, sem: 34, type: 'maree', force: 0.82, nom: 'Marées exceptionnellement basses' },
    { an: 2024, sem: 40, type: 'maree', force: 0.12, nom: 'Marées basses' }, { an: 2025, sem: 9, type: 'boue', force: 0.16, nom: 'Cyclone Garance, boue des ravines' }
  ];
  /* corail vivant sur les platiers, moyenne des stations, en part du fond : lu sur la courbe du rapport IFRECOR 2026 (à un ou deux points près) */
  var RELEVE = { 1999: 42.5, 2000: 36.4, 2001: 47, 2002: 46, 2003: 51.5, 2004: 40.3, 2005: 36, 2006: 42, 2007: 43, 2008: 51, 2009: 40, 2010: 44, 2011: 50.7, 2012: 37.5, 2013: 41, 2014: 46, 2015: 54.4, 2016: 24.5, 2017: 21, 2018: 25.7, 2019: 35, 2020: 33, 2021: 29.6, 2022: 23, 2023: 33.3, 2024: 24.7, 2025: 24.2, 2026: 13 };

  var SAVOIR = {
    sujet: 'le récif vivant', version: VERSION, date: '2026-12-24', moduleNom: 'kwelafe-fx-recif.js',
    resume: 'Le récif vivant de La Réunion en calcul pur : 8 500 ans de construction en coupe, un carré de platier colonie par colonie avec la vraie chaleur de la mer, le blanchissement, la faim, la mort, le gazon d\'algues, les brouteurs et le retour.',
    regles: [
      'La chaleur vient des satellites de la NOAA, ramenée à celle du lagon par la seule sonde publiée (2003 à 2005) : elle ne s\'invente pas ; ce qui est tiré au sort (« Et après ») se dit à l\'écran.',
      'Un corail blanc n\'est pas mort : il a faim. Montrer les trois états, blanc, mort couvert d\'algues, revenu.',
      'Dire quel relevé a réglé le calcul et lequel le contrôle ; montrer l\'écart même quand il est grand.',
      'Ce n\'est pas un outil de prévision. Ne pas annoncer la fin du récif, ne pas promettre son retour.',
      'Dans une scène de lagon : KwFX_LAGON.creer({ site }) puis L.peupler(liste) ; ne pas refaire un second corail à part.',
      'On ne marche pas sur le corail, on n\'y touche pas, on ne nourrit pas les poissons ; dans la réserve, on n\'en prend jamais.'
    ],
    sources: [
      'État des récifs, 2026 : Wickel, Rognard, Kerninon et coll., IFRECOR, archimer.ifremer.fr/doc/01111/122214 (corail vivant 1999-2026, blanchissement de 2025 : 62 % touchés, 43 % morts, coulées de boue, marées basses, gazon d\'algues).',
      'Chaleur : NOAA Coral Reef Watch, produit quotidien à 5 km, version 3.1, point 21,075 S et 55,175 E (domaine public).',
      'Blanchissement de 2016 : projet BECOMING, dans GCRMN, océan Indien occidental, 2017 (35 % des colonies du platier, 45 % de la pente, mortalité sous 10 % presque partout).',
      'Blanchissement de 2019 : BECOMING 2019 et bilan national (40 % touchés, 15 % de morts sur les platiers).',
      'Blanchissement de 2004 et chaleur dans le lagon : Nicet et Turquet, 2004, eaureunion.fr, ETUDE_01196 (sept stations du platier : de 2 à 73 % de colonies blanchies, 37 % en moyenne ; corail vivant de 51 à 40 %).',
      'Blanchissement de 2005 : Guillaume et Turquet, 2005, eaureunion.fr, ETUDE_01094 (24 % en moyenne ; chaleur de la sonde de Livingstone en 2003, 2004 et 2005).',
      'Houles australes et marées basses : Hoarau et coll., 2023, archimer.ifremer.fr/doc/00843/95494.',
      'Vitesse de pousse des cornes de cerf : aucune mesure trouvée à La Réunion ; 4,7 cm par an en Malaisie, jusqu\'à 18,5 cm aux Samoa (Mayer, 1924). Ici 7,4 cm au plus.',
      'Construction : Montaggioni et Faure, 1980, repris par la Réserve marine et le rectorat, 2012 ; Camoin et coll., 1997, doi 10.1007/s003380050080 (0,9 à 7 mm par an).',
      'Oursins et poissons qui rongent : Conand et coll., 1997 ; Peyrot-Clausade et coll., 2000 ; Chazottes et coll., 2002 (La Saline).',
      'Jeunes coraux : Jouval et coll., 2019, doi 10.1371/journal.pone.0214163 (48 à 150 par mètre carré l\'été, moins de 11 l\'hiver, sur des plaques).',
      'Algues dorées : Denis et coll., 2013, doi 10.1371/journal.pone.0072618 (Planch\'Alizés).',
      'Retour après un cyclone : Tourrand et coll., 2013 (Toboggan, La Saline : Acropora de 1,9 % en 1993 à 25,8 % en 2002).'
    ],
    limites: ['Vitesse de pousse, résistance à la chaleur et durée du jeûne de chaque espèce : repères, réglés pour retrouver les relevés.', 'La force des cyclones, de la boue et des marées basses est réglée, pas mesurée.', 'Le carré est inventé : ce n\'est aucun lieu du lagon.', 'La chaleur du lagon n\'a été publiée que pour trois étés ; les autres années prennent leur moyenne, 0,61 fois celle du satellite.', 'Les colonies qui guérissent deviennent un peu plus dures à la chaleur et les jeunes tiennent en partie des survivants : c\'est une hypothèse, réglée et pas mesurée.', 'Le blanchissement de 2005 n\'est pas retrouvé : 24 % relevés, presque rien dans le calcul, parce que la sonde du lagon dit l\'été 2005 moins chaud que 2004.', 'Pas d\'acidification.', 'La pente de basalte sous le récif est un repère : l\'épaisseur en dépend.', 'À faire relire par la Réserve marine ou l\'Université de La Réunion.']
  };
  var API = { version: VERSION, MMM: MMM, ALGUES: ALGUES, especes: function () { return JSON.parse(JSON.stringify(ESPECES)); }, noms: function () { return NOMS.slice(); }, mer: mer, pousse: pousse, chantier: chantier, carre: carre, fond: fond, planter: planter, derouler: derouler, dhw: dhw, lagon: lagon, toboggan: function (g) { return { graine: g, couvert: 0.09, brouteurs: 0.8, oursins: 0.9, parts: { corne: 0.16, doigt: 0.05, monti: 0.2, rus: 0.25, massif: 0.24, cerveau: 0.1 } }; }, ete: ete, polype: polype, evenements: function () { return JSON.parse(JSON.stringify(EVENEMENTS)); }, releve: function () { return Object.assign({}, RELEVE); }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_RECIF = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
