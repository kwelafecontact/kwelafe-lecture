/*!
 * KwFX Eau vive v1.1 : la rivière claire, le lagon et les petits poissons de La Réunion (22 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Deux parties. Le calcul est pur et se teste sous Node ; le rendu three.js (WebGLRenderer) dessine ce que le calcul dit.
 *   Le calcul : la lumière qui se perd dans l'eau couleur par couleur, les vaguelettes et les caustiques (chaque rayon est dévié, rien n'est
 *   créé ni perdu), le courant d'un tronçon de rivière (équations de Saint-Venant), la turbidité d'une crue, un banc de petits poissons
 *   qui remonte par la route la moins fatigante, les bichiques qui grimpent la cascade à la vitesse mesurée sur l'île.
 *
 *   const A = KwFX_EAU_VIVE.creer({ THREE, scene, camera, renderer, modeles: gltf, lieu: 'riviere' | 'lagon', etats, qualite: 0 | 1 | 2, debit: 1.83, vent: 3 });
 *   A.lumiere({ direction, couleur, ciel, direct })   // la lumière du jeu : direction du soleil, couleur × force, lumière du ciel, part de soleil direct
 *   // dans la boucle, avant le dessin :
 *   A.maj(dt); A.preparer(); renderer.render(scene, camera)
 *   A.debit(44) ; A.vent(6) ; A.toucher(x, z) ; A.niveau(x, z) ; A.courant.sonde(x, z) ; A.etat() ; A.liberer()
 *
 *   KwFX_EAU_VIVE.extinction({ eau, nfu }) ; reste(profondeur, K) ; vagues(...) ; caustiques(...) ; lit() ; courant() ; chemin(...) ; banc(...) ; grimpeur(espece)
 *
 * ?eauvive=0 coupe le rendu : creer() rend null. L'effet 2D fx.eauClaire et le banc 2D fx.alevins restent ceux des jeux en 2D.
 */
(function (global) {
  'use strict';
  var VERSION = '1.4', G = 9.81, PI2 = Math.PI * 2, N_EAU = 1.333;
  function voulu() { try { return !/[?&]eauvive=0/.test(global.location ? global.location.search : ''); } catch (e) { return true; } }
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mel(a, b, t) { return a + (b - a) * t; }
  function alea(g) { var s = g >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hach(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function bruit(x, y) { var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hach(i, j) * (1 - u) + hach(i + 1, j) * u) * (1 - v) + (hach(i, j + 1) * (1 - u) + hach(i + 1, j + 1) * u) * v; }

  /* ================= la lumière dans l'eau =================
     Trois coefficients (rouge, vert, bleu), en « par mètre ». Lagon : réglé pour laisser passer 67 % de la lumière à un mètre,
     comme mesuré dans l'arrière-récif de Saint-Gilles (Bouchon, 1978). Rivière : l'eau de source est proche de l'eau pure ;
     les particules ajoutent leur part, proportionnelle à la turbidité (repère : 0,06 par mètre et par NFU). */
  var EAUX = { riviere: [0.24, 0.075, 0.07], lagon: [0.62, 0.33, 0.30] }, PAR_NFU = 0.06;
  function extinction(o) { o = o || {}; var b = EAUX[o.eau] || EAUX.riviere, t = Math.max(0, +o.nfu || 0) * PAR_NFU; return [b[0] + t * 0.86, b[1] + t, b[2] + t * 1.35]; }     /* la terre en suspension mange d'abord le bleu : l'eau de crue est brune */
  function reste(prof, K) { return (Math.exp(-K[0] * prof) + Math.exp(-K[1] * prof) + Math.exp(-K[2] * prof)) / 3; }                                              /* part de la lumière visible encore là */
  function visibilite(K) { return 4.8 / (2.2 * (K[0] + K[1] + K[2]) / 3); }                          /* jusqu'où l'œil distingue une forme, en mètres : ordre de grandeur (contraste de 1 %) */
  /* la turbidité selon le débit. Aucun chiffre public trouvé : seul le seuil du transport solide de Langevin (44 m3/s) est une donnée, le reste est un repère. */
  function turbidite(Q) { return Q <= 2.5 ? 0.6 + 0.15 * Q : 1 + 900 * Math.pow(borne((Q - 2.5) / 41.5, 0, 1.6), 1.7); }

  /* ================= la surface : loi de Snell, loi de Fresnel, petites vagues ================= */
  function refracter(d, n, eta) { var c = -(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]), k = 1 - eta * eta * (1 - c * c); if (k < 0) return null; var q = eta * c - Math.sqrt(k); return [eta * d[0] + q * n[0], eta * d[1] + q * n[1], eta * d[2] + q * n[2]]; }
  function fresnel(cosi, eta) { var s2 = eta * eta * (1 - cosi * cosi); if (s2 >= 1) return 1; var c2 = Math.sqrt(1 - s2), rs = (eta * cosi - c2) / (eta * cosi + c2), rp = (eta * c2 - cosi) / (eta * c2 + cosi); return (rs * rs + rp * rp) / 2; }
  function fenetre() { return Math.asin(1 / N_EAU) * 180 / Math.PI; }                                 /* la fenêtre de Snell : sous l'eau, tout le ciel tient dans un cône de 48,6 degrés autour de la verticale */
  function penteVent(U) { return 0.003 + 0.00512 * Math.max(0, U); }                                  /* pente quadratique moyenne selon le vent en m/s (Cox et Munk, 1954) */
  /* un carreau de petites vagues qui se répète : des ondes entières sur le carreau, relation de dispersion des rides et des vaguelettes (gravité et tension de surface) */
  function vagues(o) {
    o = o || {}; var L = o.carreau || 2.4, n = o.nombre || 28, mss = o.pente == null ? 0.006 : o.pente, lmin = o.lmin || 0.07, lmax = o.lmax || L / 1.5, dir = o.direction || 0, et = o.etalement == null ? 1.1 : o.etalement, prof = o.profondeur || 0.6, rd = alea(o.graine || 974), l = [], i, vu = {}, garde = 0;
    while (l.length < n && garde++ < 4000) {
      var lam = lmax * Math.pow(lmin / lmax, (l.length + rd() * 0.9) / n), a = dir + et * (rd() + rd() - 1) * 1.6, I = Math.round(L / lam * Math.cos(a)), J = Math.round(L / lam * Math.sin(a)); if (!I && !J) continue; if (vu[I + ',' + J] && garde < 3000) continue; vu[I + ',' + J] = 1;
      var kx = PI2 * I / L, kz = PI2 * J / L, k = Math.sqrt(kx * kx + kz * kz); l.push({ i: I, j: J, kx: kx, kz: kz, k: k, a: Math.sqrt(2 * mss / n) / k, w: Math.sqrt((G * k + 7.3e-5 * k * k * k) * Math.tanh(k * prof)), ph: rd() * PI2 });
    }
    return { carreau: L, ondes: l, pente: mss,
      hauteur: function (x, z, t) { var s = 0; for (i = 0; i < l.length; i++) s += l[i].a * Math.cos(l[i].kx * x + l[i].kz * z - l[i].w * (t || 0) + l[i].ph); return s; },
      pentes: function (x, z, t) { var a = 0, b = 0, q; for (i = 0; i < l.length; i++) { q = l[i].a * Math.sin(l[i].kx * x + l[i].kz * z - l[i].w * (t || 0) + l[i].ph); a -= q * l[i].kx; b -= q * l[i].kz; } return [a, b]; } };
  }
  /* les caustiques : chaque rayon de soleil est dévié par la pente de l'eau, on compte ce qui tombe sur chaque case du fond. La lumière n'est ni créée ni perdue. */
  function caustiques(o) {
    var W = o.vagues, d = o.profondeur, N = o.cases || 96, m = o.rayons || 5, L = W.carreau, r = new Float64Array(N * N), i, j, p, T, x, z, u, v, c = 1 / (m * m);
    for (j = 0; j < N * m; j++) for (i = 0; i < N * m; i++) { x = (i + 0.5) / (N * m) * L; z = (j + 0.5) / (N * m) * L; p = W.pentes(x, z, o.t || 0); var q = 1 / Math.sqrt(1 + p[0] * p[0] + p[1] * p[1]); T = refracter([0, -1, 0], [-p[0] * q, q, -p[1] * q], 1 / N_EAU);
      u = x - T[0] / T[1] * d; v = z - T[2] / T[1] * d; u = ((u % L) + L) % L; v = ((v % L) + L) % L; r[Math.min(N - 1, Math.floor(v / L * N)) * N + Math.min(N - 1, Math.floor(u / L * N))] += c; }
    var mx = 0, s = 0, s2 = 0; for (i = 0; i < N * N; i++) { if (r[i] > mx) mx = r[i]; s += r[i]; s2 += r[i] * r[i]; } s /= N * N; return { grille: r, cases: N, moyenne: s, max: mx, contraste: Math.sqrt(s2 / (N * N) - s * s) };
  }
  function foyer(amplitude, k) { return N_EAU / (N_EAU - 1) / (amplitude * k * k); }                  /* une crête est une loupe : elle concentre le soleil à cette profondeur */

  /* ================= le lit de la rivière =================
     Un tronçon inventé de 24 mètres, à la manière du cours moyen d'une rivière de l'île : un seuil de basalte avec sa petite cascade, un bassin,
     un radier de galets, un plat courant. x vers l'aval, z vers la rive droite (plage de galets) ; la rive gauche est au pied du rempart. */
  var BOITE = { x0: -10, z0: -7, l: 24, p: 14 };
  function lit(graine) {
    var rd = alea(graine || 1848), blocs = [], g = 0, seuil = -4.2;
    function axe(x) { return 0.75 * Math.sin(x * 0.24 + 0.4); }
    function demi(x) { return 3.35 + 1.15 * Math.exp(-Math.pow((x + 0.6) / 3.6, 2)) + 0.25 * Math.sin(x * 0.9); }
    function sol(x, z) {
      var c = z - axe(x), w = demi(x), u = c / w, au, y, b;
      /* le profil en long */
      var amont = 1.18 + 0.035 * (seuil - x) + 0.10 * (bruit(x * 1.1, z * 1.1) - 0.5), bassin = mel(-1.15, -0.12, lisse(-1.4, 4.9, x)) - 0.04 * Math.max(0, x - 4.9);
      bassin += 0.16 * (bruit(x * 0.7 + 4, z * 0.7) - 0.5) + 0.5 * Math.pow(Math.min(1.2, Math.abs(u)), 3) * (1 - 0.5 * lisse(3, 6, x));
      /* le seuil : une barre de basalte échancrée ; le gros de l'eau passe dans l'échancrure, un film mince mouille la dalle de droite */
      var ech = Math.exp(-Math.pow((c + 1.15) / 0.75, 4)), dalle = lisse(0.45, 0.9, c) * (1 - lisse(2.2, 2.7, c));
      au = amont + 0.20 * lisse(-6.2, -4.9, x) * (1 - 1.55 * ech) + 0.262 * dalle; au += 0.10 * Math.pow(Math.abs(u), 4); au += (0.30 * (bruit(z * 1.7 + 3, x * 0.7) - 0.5) + 0.12 * (bruit(z * 4.1, x * 1.6) - 0.5)) * lisse(-5.6, -4.7, x) * (1 - dalle);
      var face = seuil + 0.22 * Math.sin(z * 2.1) * (1 - dalle) + 0.25 * ech, larg = mel(0.42, 0.72, dalle);         /* la dalle est moins raide : 60 degrés environ */
      y = mel(au, bassin, lisse(face - 0.05, face + larg * 1.5, x));
      /* les rives */
      b = c - w; if (b > 0) y = Math.max(y, y + 0.17 * b + 0.42 * Math.max(0, b - 1.3) + 0.05 * (bruit(x * 2.1, z * 2.1) - 0.5)); b = -c - w; if (b > 0) y += 1.25 * b + 0.5 * (bruit(x * 0.8, z * 1.3 + 7) - 0.35) * Math.min(1, b * 1.4);
      return y;
    }
    /* les gros blocs, posés au hasard mais toujours les mêmes ; un seul occupe une place */
    while (blocs.length < 30 && g++ < 900) {
      var x = -9.6 + 23 * rd(), z = axe(x) + (rd() * 2 - 1) * (demi(x) + 1.2), r = 0.2 + 0.62 * Math.pow(rd(), 2.2), bon = true, i; if (x > seuil - 1.2 && x < seuil + 1.9) continue; if (x > -2.4 && x < 3.6 && Math.abs(z - axe(x)) < 1.7 && r > 0.4) continue;
      for (i = 0; i < blocs.length; i++) if (Math.hypot(blocs[i].x - x, blocs[i].z - z) < (blocs[i].r + r) * 1.08) { bon = false; break; } if (!bon) continue;
      blocs.push({ x: x, z: z, r: r, h: r * (0.62 + 0.3 * rd()), y: sol(x, z) - r * 0.22, tour: rd() * PI2, forme: Math.floor(rd() * 4) });
    }
    function fond(x, z) { var y = sol(x, z), i, b, d; for (i = 0; i < blocs.length; i++) { b = blocs[i]; d = ((x - b.x) * (x - b.x) + (z - b.z) * (z - b.z)) / (b.r * b.r); if (d < 1) y = Math.max(y, b.y + b.h * Math.sqrt(1 - d)); } return y; }
    return { boite: BOITE, sol: sol, fond: fond, blocs: blocs, seuil: seuil, axe: axe, demi: demi, poser: function (x, z, r) { var b = { x: x, z: z, r: r, h: r * 0.8, y: sol(x, z) - r * 0.2, tour: x * 7, forme: blocs.length % 4 }; blocs.push(b); return b; } };
  }

  /* ================= le courant =================
     Les équations de Saint-Venant (eaux peu profondes) sur une grille de 20 cm : l'eau tombe, accélère, contourne les blocs, ralentit dans le bassin.
     Volumes finis, flux HLL, reconstruction hydrostatique (un lac au repos reste au repos), frottement de Manning-Strickler. */
  function courant(o) {
    o = o || {}; var B = o.boite || BOITE, dx = o.maille || 0.2, nx = Math.round(B.l / dx), nz = Math.round(B.p / dx), n = nx * nz, K = o.strickler || 20, zf = new Float32Array(n), h = new Float32Array(n), qx = new Float32Array(n), qz = new Float32Array(n),
        dh = new Float32Array(n), dqx = new Float32Array(n), dqz = new Float32Array(n), ecume = new Float32Array(n), ec2 = new Float32Array(n), pertes = new Float32Array(n), q0 = new Float32Array(nz), h0 = new Float32Array(nz), Q = 0, vise = 0, SEC = 2e-3, temps = 0, vmax = 3, S = o.pente || 0.03, i, j, k;
    function fond(f) { for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) zf[j * nx + i] = f(B.x0 + (i + 0.5) * dx, B.z0 + (j + 0.5) * dx); return C; }
    /* l'eau qui entre : à débit donné, la hauteur d'eau de la section amont qui le laisse passer (Manning-Strickler) */
    function entree(q) { var a = 1e9, b, m, s, e, it; for (j = 0; j < nz; j++) a = Math.min(a, zf[j * nx]); b = a + 6; var bas = a;
      for (it = 0; it < 40; it++) { m = (a + b) / 2; s = 0; for (j = 0; j < nz; j++) { e = m - zf[j * nx]; if (e > 0) s += K * Math.pow(e, 5 / 3) * Math.sqrt(S) * dx; } if (s > q) b = m; else a = m; }
      for (j = 0; j < nz; j++) { e = Math.max(0, m - zf[j * nx]); h0[j] = e; q0[j] = K * Math.pow(e, 5 / 3) * Math.sqrt(S); } Q = q; return m - bas; }
    function debit(q, brusque) { vise = Math.max(0, q); if (brusque || !Q) entree(vise); return C; }
    function remplir(niveau) { for (k = 0; k < n; k++) { h[k] = Math.max(0, niveau - zf[k]); qx[k] = qz[k] = 0; } return C; }
    function flux(a, b, ex) {
      var za = zf[a], zb = zf[b], zm = za > zb ? za : zb, ha = h[a] + za - zm, hb = h[b] + zb - zm; if (ha < 0) ha = 0; if (hb < 0) hb = 0; if (ha < 1e-6 && hb < 1e-6) return;
      var ia = h[a] > SEC ? 1 / h[a] : 0, ib = h[b] > SEC ? 1 / h[b] : 0, ua, va, ub, vb; if (ex) { ua = qx[a] * ia; va = qz[a] * ia; ub = qx[b] * ib; vb = qz[b] * ib; } else { ua = qz[a] * ia; va = qx[a] * ia; ub = qz[b] * ib; vb = qx[b] * ib; }
      var ca = Math.sqrt(G * ha), cb = Math.sqrt(G * hb), sg = ua - ca < ub - cb ? ua - ca : ub - cb, sd = ua + ca > ub + cb ? ua + ca : ub + cb, f0, f1, f2, fa0 = ha * ua, fb0 = hb * ub, fa1 = fa0 * ua + 0.5 * G * ha * ha, fb1 = fb0 * ub + 0.5 * G * hb * hb; if (sg > 0) sg = 0; if (sd < 0) sd = 0; if (sd - sg < 1e-9) return;
      var r = 1 / (sd - sg), p = sg * sd * r; f0 = (sd * fa0 - sg * fb0) * r + p * (hb - ha); f1 = (sd * fa1 - sg * fb1) * r + p * (hb * ub - ha * ua); f2 = f0 > 0 ? f0 * va : f0 * vb;
      var pa = f1 - 0.5 * G * ha * ha, pb = f1 - 0.5 * G * hb * hb;           /* la pente du fond : reconstruction hydrostatique d'Audusse et al. (2004) */
      dh[a] -= f0; dh[b] += f0; if (ex) { dqx[a] -= pa; dqx[b] += pb; dqz[a] -= f2; dqz[b] += f2; } else { dqz[a] -= pa; dqz[b] += pb; dqx[a] -= f2; dqx[b] += f2; }
    }
    function etape(dt) {
      dh.fill(0); dqx.fill(0); dqz.fill(0); var r = dt / dx, m, u, v, w, c, mx = 0.5;
      for (j = 0; j < nz; j++) { m = j * nx; if (Q > 0) { if (h0[j] > SEC) { dh[m + 1] += q0[j]; dqx[m + 1] += q0[j] * q0[j] / h0[j]; } } else flux(m, m + 1, true);          /* à l'amont, le débit voulu entre exactement */
        for (i = 1; i < nx - 1; i++) if (h[m + i] > 1e-6 || h[m + i + 1] > 1e-6) flux(m + i, m + i + 1, true); }
      for (j = 0; j < nz - 1; j++) { m = j * nx; for (i = 0; i < nx; i++) if (h[m + i] > 1e-6 || h[m + i + nx] > 1e-6) flux(m + i, m + i + nx, false); }
      for (k = 0; k < n; k++) { if (!(h[k] > 0) && dh[k] === 0) continue; c = h[k]; h[k] = c + dh[k] * r; if (h[k] < SEC) { if (h[k] < 0) h[k] = 0; qx[k] = qz[k] = 0; continue; }
        u = qx[k] + dqx[k] * r; v = qz[k] + dqz[k] * r; c = h[k]; w = Math.sqrt(u * u + v * v) / c; if (w > 9) { u *= 9 / w; v *= 9 / w; w = 9; } var f = 1 + dt * G * w / (K * K * Math.pow(c, 4 / 3)); qx[k] = u / f; qz[k] = v / f; w = w / f + Math.sqrt(G * c); if (w > mx) mx = w; }
      vmax = mx;
      if (Q > 0) for (j = 0; j < nz; j++) { k = j * nx; h[k] = h0[j]; qx[k] = q0[j]; qz[k] = 0; k += nx - 1; h[k] = h[k - 1]; qx[k] = Math.max(0, qx[k - 1]); qz[k] = qz[k - 1]; }
      temps += dt;
    }
    /* avancer d'un temps donné ; « budget » : nombre d'étapes au plus, pour ne jamais bloquer l'image */
    function avancer(T, budget) { var fait = 0, e = 0, dt; if (Math.abs(vise - Q) > 1e-3) entree(Q + (vise - Q) * Math.min(1, T / 5)); while (fait < T - 1e-6 && e < (budget || 1e9)) { dt = Math.min(0.42 * dx / vmax, T - fait); etape(dt); fait += dt; e++; } blanchir(fait); return { temps: fait, etapes: e }; }
    /* l'écume naît là où l'eau perd son énergie d'un coup (pied de cascade, ressaut derrière un bloc), le courant l'emporte, elle meurt en une seconde et demie */
    function charge(a) { return zf[a] + h[a] + (h[a] > 0.01 ? (qx[a] * qx[a] + qz[a] * qz[a]) / (h[a] * h[a] * 2 * G) : 0); }
    function blanchir(dt) {
      var u, v, x, z, a, b, fx, fz, i0, j0, s, d = Math.exp(-dt / 1.5), m; if (!dt) return;
      for (j = 1; j < nz - 1; j++) for (i = 1; i < nx - 1; i++) { k = j * nx + i; if (h[k] < 0.004) { ec2[k] = 0; pertes[k] = 0; continue; } u = qx[k] / h[k]; v = qz[k] / h[k]; m = Math.sqrt(u * u + v * v); a = u > 0 ? k - 1 : k + 1; b = v > 0 ? k - nx : k + nx; s = 0;
        if (h[a] > 0.004) s += Math.abs(u) * (charge(a) - charge(k)); if (h[b] > 0.004) s += Math.abs(v) * (charge(b) - charge(k)); s /= dx; pertes[k] = pertes[k] * 0.9 + 0.1 * Math.max(0, s);
        x = i - u * dt / dx; z = j - v * dt / dx; x = borne(x, 0, nx - 1.001); z = borne(z, 0, nz - 1.001); i0 = Math.floor(x); j0 = Math.floor(z); fx = x - i0; fz = z - j0; a = j0 * nx + i0; s = (ecume[a] * (1 - fx) + ecume[a + 1] * fx) * (1 - fz) + (ecume[a + nx] * (1 - fx) + ecume[a + nx + 1] * fx) * fz;
        ec2[k] = Math.min(1, s * d + dt * 2.4 * lisse(0.12, 0.9, pertes[k]) * lisse(0.35, 1.3, m)); }
      var t = ecume; ecume = ec2; ec2 = t; C.ecume = ecume;
    }
    function lire(t, x, z) { x = borne((x - B.x0) / dx - 0.5, 0, nx - 1.001); z = borne((z - B.z0) / dx - 0.5, 0, nz - 1.001); var i0 = Math.floor(x), j0 = Math.floor(z), fx = x - i0, fz = z - j0, a = j0 * nx + i0; return (t[a] * (1 - fx) + t[a + 1] * fx) * (1 - fz) + (t[a + nx] * (1 - fx) + t[a + nx + 1] * fx) * fz; }
    function sonde(x, z) { var e = lire(h, x, z), u = e > SEC ? lire(qx, x, z) / e : 0, v = e > SEC ? lire(qz, x, z) / e : 0, w = Math.sqrt(u * u + v * v); return { h: e, u: u, v: v, vitesse: w, froude: e > SEC ? w / Math.sqrt(G * e) : 0, niveau: lire(zf, x, z) + e, ecume: lire(ecume, x, z) }; }
    function debitA(x) { i = borne(Math.round((x - B.x0) / dx - 0.5), 0, nx - 1); var s = 0; for (j = 0; j < nz; j++) s += qx[j * nx + i] * dx; return s; }
    function volume() { var s = 0; for (k = 0; k < n; k++) s += h[k]; return s * dx * dx; }
    /* la part de la rivière qu'un petit poisson peut remonter : là où l'eau, près du fond, va moins vite que lui */
    function passage(vmaxi, xa, xb) { var m = 0, l = 0, e, w; for (i = 0; i < nx; i++) { var x = B.x0 + (i + 0.5) * dx; if (x < xa || x > xb) continue; for (j = 0; j < nz; j++) { k = j * nx + i; if (h[k] < 0.03) continue; m++; w = Math.sqrt(qx[k] * qx[k] + qz[k] * qz[k]) / h[k]; e = presFond(w, h[k], 0.04); if (e < vmaxi) l++; } } return m ? l / m : 0; }
    function coder() { var r = new Uint8Array(n * 3), a = Math.sqrt, mx = 0; for (k = 0; k < n; k++) { mx = Math.max(mx, h[k]); r[k * 3] = Math.round(255 * a(borne(h[k], 0, 4) / 4)); var u = h[k] > SEC ? qx[k] / h[k] : 0, v = h[k] > SEC ? qz[k] / h[k] : 0; r[k * 3 + 1] = Math.round(127.5 + 127.5 * Math.sign(u) * a(borne(Math.abs(u), 0, 8) / 8)); r[k * 3 + 2] = Math.round(127.5 + 127.5 * Math.sign(v) * a(borne(Math.abs(v), 0, 8) / 8)); } return r; }
    function decoder(r, q) { for (k = 0; k < n; k++) { var a = r[k * 3] / 255, u = (r[k * 3 + 1] - 127.5) / 127.5, v = (r[k * 3 + 2] - 127.5) / 127.5; h[k] = 4 * a * a; if (h[k] < 0.004) h[k] = 0; if (Math.abs(u) < 0.006) u = 0; if (Math.abs(v) < 0.006) v = 0; qx[k] = h[k] * 8 * u * Math.abs(u); qz[k] = h[k] * 8 * v * Math.abs(v); } vise = q; entree(q); ecume.fill(0); vmax = 9; return C; }
    var C = { nx: nx, nz: nz, maille: dx, boite: B, zf: zf, h: h, qx: qx, qz: qz, ecume: ecume, pertes: pertes, fond: fond, debit: debit, remplir: remplir, avancer: avancer, sonde: sonde, debitA: debitA, volume: volume, passage: passage, coder: coder, decoder: decoder, lire: lire,
      debitActuel: function () { return Q; }, debitVise: function () { return vise; }, temps: function () { return temps; } };
    return C;
  }
  /* les lectures rapides dont le banc a besoin : le fond en cache (5 cm), le courant près du fond, la surface. « flux » rend toujours le même tableau. */
  function milieu(L, C) {
    var B = C.boite, m = 0.05, nx = Math.round(B.l / m) + 1, nz = Math.round(B.p / m) + 1, f = new Float32Array(nx * nz), r = [0, 0], i, j, M;
    function refaire() { for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) f[j * nx + i] = L.fond(B.x0 + i * m, B.z0 + j * m); return M; }
    function fond(x, z) { x = borne((x - B.x0) / m, 0, nx - 1.001); z = borne((z - B.z0) / m, 0, nz - 1.001); var a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, k = b * nx + a; return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + nx] * (1 - u) + f[k + nx + 1] * u) * v; }
    function surface(x, z) { var h = C.lire(C.h, x, z); return h > 0.003 ? C.lire(C.zf, x, z) + h : fond(x, z); }
    function flux(x, y, z) { var h = C.lire(C.h, x, z); if (h < 0.01) { r[0] = r[1] = 0; return r; } var g = presFond(1, h, Math.max(0.012, y - fond(x, z))) / h; r[0] = C.lire(C.qx, x, z) * g; r[1] = C.lire(C.qz, x, z) * g; return r; }
    M = { fond: fond, surface: surface, flux: flux, refaire: refaire, grille: f, nx: nx, nz: nz, maille: m }; return refaire();
  }
  /* le chemin des bichiques : depuis chaque case mouillée, la route la moins fatigante vers le pied de la cascade.
     Un mètre coûte d'autant plus que l'eau y va vite près du fond ; ils passent donc le long des rives et derrière les blocs. */
  function chemin(C, cx, cz, vmaxi) {
    var nx = C.nx, nz = C.nz, n = nx * nz, B = C.boite, dx = C.maille, cout = new Float32Array(n), d = new Float64Array(n).fill(1e9), i, j, k, T = [], r = [0, 0], w;
    for (k = 0; k < n; k++) { if (C.h[k] < 0.025) { cout[k] = -1; continue; } w = presFond(Math.sqrt(C.qx[k] * C.qx[k] + C.qz[k] * C.qz[k]) / C.h[k], C.h[k], 0.03) / vmaxi; cout[k] = 1 + 3 * w * w + (C.h[k] < 0.05 ? 1.5 : 0); }
    function mettre(a, v) { var q = T.length, m; T.push([v, a]); while (q > 0) { m = (q - 1) >> 1; if (T[m][0] <= T[q][0]) break; w = T[m]; T[m] = T[q]; T[q] = w; q = m; } }
    function prendre() { var t = T[0], f = T.pop(), q = 0, m; if (T.length) { T[0] = f; for (;;) { m = 2 * q + 1; if (m >= T.length) break; if (m + 1 < T.length && T[m + 1][0] < T[m][0]) m++; if (T[q][0] <= T[m][0]) break; w = T[m]; T[m] = T[q]; T[q] = w; q = m; } } return t; }
    i = borne(Math.floor((cx - B.x0) / dx), 0, nx - 1); j = borne(Math.floor((cz - B.z0) / dx), 0, nz - 1); d[j * nx + i] = 0; mettre(j * nx + i, 0);
    while (T.length) { var t = prendre(), a = t[1]; if (t[0] > d[a]) continue; i = a % nx; j = (a - i) / nx; for (var u = -1; u < 2; u++) for (var v = -1; v < 2; v++) { if (!u && !v || i + u < 0 || j + v < 0 || i + u >= nx || j + v >= nz) continue; k = a + u + v * nx; if (cout[k] < 0) continue; var c = t[0] + (cout[a] + cout[k]) / 2 * dx * (u && v ? 1.414 : 1); if (c < d[k]) { d[k] = c; mettre(k, c); } } }
    function lire(x, z) { i = Math.floor((x - B.x0) / dx); j = Math.floor((z - B.z0) / dx); return i < 0 || j < 0 || i >= nx || j >= nz ? 1e9 : d[j * nx + i]; }
    return { distances: d, distance: lire, vers: function (x, z) { var m = 1e9, a, b = 0, q = 0; for (var u = -1; u < 2; u++) for (var v = -1; v < 2; v++) if (u || v) { a = lire(x + u * dx, z + v * dx); if (a < m) { m = a; b = u; q = v; } } a = Math.sqrt(b * b + q * q) || 1; r[0] = m < 1e8 ? b / a : 0; r[1] = m < 1e8 ? q / a : 0; return r; } };
  }
  /* près du fond, entre les galets, l'eau va moins vite qu'au milieu : profil en puissance (repère) */
  function presFond(vitesse, h, y) { return vitesse * 1.4 * Math.pow(borne(y / Math.max(h, 0.02), 0.01, 1), 0.42); }

  /* ================= les petits poissons =================
     Tailles et vitesses de grimpe mesurées à La Réunion ; vitesses de nage et distances du banc : repères. */
  var ESPECES = {
    bichique:   { nom: 'Bichique', savant: 'Sicyopterus lagocephalus', eau: 'riviere', longueur: [0.0265, 0.037], croisiere: 3.6, pointe: 13, voisin: 1.1, ecart: 0.55, remonte: 1, fond: 0.05, hauteur: 0.12, vue: 5, peur: 0.5 },
    capucin:    { nom: 'Capucin nain', savant: 'Mulloidichthys flavolineatus', eau: 'lagon', longueur: [0.06, 0.09], croisiere: 1.5, pointe: 10, voisin: 1.35, ecart: 0.6, remonte: 0, fond: 0.12, hauteur: 0.3, vue: 5, peur: 0.9 },
    demoiselle: { nom: 'Demoiselle à trois bandes', savant: 'Dascyllus aruanus', eau: 'lagon', longueur: [0.025, 0.06], croisiere: 0.9, pointe: 9, voisin: 1.6, ecart: 1.0, remonte: 0, fond: 0.2, hauteur: 0.35, vue: 4, peur: 0.7, maison: true },
    bagnard:    { nom: 'Chirurgien bagnard', savant: 'Acanthurus triostegus', eau: 'lagon', longueur: [0.05, 0.11], croisiere: 1.3, pointe: 9, voisin: 1.7, ecart: 0.8, remonte: 0, fond: 0.1, hauteur: 0.25, vue: 5, peur: 0.9 }
  };
  /* battements de la queue par seconde pour une vitesse donnée (Bainbridge, 1958 : V = L (3f - 4) / 4) */
  function battement(vitesse, longueur) { return Math.max(1.2, (4 * vitesse / longueur + 4) / 3); }
  function banc(o) {
    o = o || {}; var S = ESPECES[o.espece] || ESPECES.bichique, n = o.nombre || 200, rd = alea(o.graine || 33), p = new Float32Array(n * 3), v = new Float32Array(n * 3), lg = new Float32Array(n), ph = new Float32Array(n), bat = new Float32Array(n), peur = new Float32Array(n), cap = new Float32Array(n * 3), but = new Float32Array(n * 3), etat = new Uint8Array(n), i, j,
        fond = o.fond || function () { return -1; }, surface = o.surface || function () { return 0; }, flux = o.flux || function () { return [0, 0]; }, bord = o.bord || null, maisons = o.maisons || null, dep = o.depart, arrive = o.arrivee || null, tour = 0, L0 = (S.longueur[0] + S.longueur[1]) / 2, but0 = o.but || null, gr = {}, R = S.voisin * L0 * S.vue;
    function placer(i, neuf) { var c = maisons ? maisons[i % maisons.length] : (neuf && o.retour ? o.retour : dep) || [0, 0, 1], r = c[2] || 0.6, a = rd() * PI2, q = Math.sqrt(rd()) * r, x = c[0] + Math.cos(a) * q, z = c[1] + Math.sin(a) * q, y0 = fond(x, z), y1 = surface(x, z);
      p[i * 3] = x; p[i * 3 + 2] = z; p[i * 3 + 1] = Math.min(y1 - 0.02, y0 + S.fond + rd() * Math.max(0.01, Math.min(S.hauteur, y1 - y0 - S.fond - 0.02))); v[i * 3] = (rd() - 0.5) * L0; v[i * 3 + 1] = 0; v[i * 3 + 2] = (rd() - 0.5) * L0; but[i * 3] = c[0]; but[i * 3 + 1] = maisons ? c[3] : 0; but[i * 3 + 2] = c[1]; etat[i] = 0; }
    for (i = 0; i < n; i++) { lg[i] = mel(S.longueur[0], S.longueur[1], (rd() + rd()) / 2); ph[i] = rd() * PI2; cap[i * 3] = -1; placer(i); }
    function case_(x, z) { return Math.floor(x / R) * 73856 + Math.floor(z / R); }
    function maj(dt) {
      dt = Math.min(dt, 0.05); if (!dt) return A; tour++; var k, c, x, y, z, ax, ay, az, m, d, dx, dy, dz, l, cx, cz, q, sep, vm, f, y0, y1, w, e; gr = {};
      for (i = 0; i < n; i++) if (etat[i] < 2) { k = case_(p[i * 3], p[i * 3 + 2]); (gr[k] || (gr[k] = [])).push(i); }
      for (i = 0; i < n; i++) {
        if (etat[i] > 1) continue; c = i * 3; x = p[c]; y = p[c + 1]; z = p[c + 2]; l = lg[i]; ax = ay = az = 0; var mx = 0, my = 0, mz = 0, hx = 0, hy = 0, hz = 0, nb = 0; cx = Math.floor(x / R); cz = Math.floor(z / R); sep = S.ecart * l;
        for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { q = gr[(cx + a) * 73856 + cz + b]; if (!q) continue; for (j = (tour + i) % 2; j < q.length && nb < 9; j += 2) { m = q[j]; if (m === i) continue; m *= 3; dx = p[m] - x; dy = p[m + 1] - y; dz = p[m + 2] - z; d = dx * dx + dy * dy + dz * dz; if (d > R * R || d < 1e-10) continue; d = Math.sqrt(d); if (dx * cap[c] + dy * cap[c + 1] + dz * cap[c + 2] < -0.6 * d) continue;      /* il ne voit pas derrière lui */
          nb++; mx += dx; my += dy; mz += dz; hx += cap[m]; hy += cap[m + 1]; hz += cap[m + 2]; if (d < sep) { e = (sep - d) / sep / d * 7; ax -= dx * e; ay -= dy * e; az -= dz * e; } if (peur[m / 3] > 0.7 && peur[i] < 0.5) peur[i] = peur[m / 3] * 0.86; } }                       /* la peur gagne le banc de proche en proche */
        if (nb) { e = 1 / nb; ax += mx * e / R * 1.5; ay += my * e / R * 0.8; az += mz * e / R * 1.5; ax += hx * e * 1.1; ay += hy * e * 0.4; az += hz * e * 1.1; }
        w = flux(x, y, z); var ux = w[0], uz = w[1], uu = Math.sqrt(ux * ux + uz * uz);
        if (S.remonte) {                                                                              /* il fait face au courant et suit la route la moins fatigante */
          if (uu > 0.01) { ax -= ux / uu * 0.9; az -= uz / uu * 0.9; }
          if (o.route) { w = o.route.vers(x, z); e = l * 2.2; dx = w[0] * e - ux; dz = w[1] * e - uz; d = Math.sqrt(dx * dx + dz * dz) || 1; ax += dx / d * 3.4; az += dz / d * 3.4; ay *= 0.35; }                 /* il corrige sa dérive : sa route sur le fond, pas son cap, mène au but */
        } else if (maisons) { dx = but[c] - x; dy = but[c + 1] - y; dz = but[c + 2] - z; e = peur[i] > 0.25 ? 9 : 2.2; ax += dx * e; ay += dy * e; az += dz * e; ax += Math.sin(ph[i] * 0.31 + i) * 0.7; az += Math.cos(ph[i] * 0.23 + i * 1.7) * 0.7; ay += Math.sin(ph[i] * 0.17 + i * 2.3) * 0.4; }
        else if (but0) { d = tour * 0.004; dx = but0[0] + Math.cos(d * 0.7) * but0[2] - x; dz = but0[1] + Math.sin(d) * but0[2] - z; d = Math.hypot(dx, dz) || 1; ax += dx / d * 0.55; az += dz / d * 0.55; }
        ax += (rd() - 0.5) * 0.9; az += (rd() - 0.5) * 0.9; ay += (rd() - 0.5) * 0.4;
        y0 = fond(x, z); y1 = surface(x, z); e = y - y0; if (e < S.fond) ay += (S.fond - e) / S.fond * 3; if (e > S.fond + S.hauteur) ay -= borne((e - S.fond - S.hauteur) / 0.15, 0, 2); if (y1 - y < 0.03) ay -= 3; if (bord) { w = bord(x, z); ax += w[0]; az += w[1]; }
        if (peur[i] > 0.02) { peur[i] *= Math.exp(-dt / 0.55); if (peur[i] > 0.2 && !maisons) { ax += but[c] * 6 * peur[i]; az += but[c + 2] * 6 * peur[i]; } }
        /* le cap tourne vers la direction voulue ; la vitesse est celle du poisson dans l'eau, le courant s'y ajoute */
        m = Math.sqrt(ax * ax + ay * ay + az * az) || 1; e = Math.min(1, dt * (peur[i] > 0.2 ? 11 : 3.4)); cap[c] += (ax / m - cap[c]) * e; cap[c + 1] += (borne(ay / m, -0.5, 0.5) - cap[c + 1]) * e; cap[c + 2] += (az / m - cap[c + 2]) * e; d = Math.sqrt(cap[c] * cap[c] + cap[c + 1] * cap[c + 1] + cap[c + 2] * cap[c + 2]) || 1; cap[c] /= d; cap[c + 1] /= d; cap[c + 2] /= d;
        vm = l * (S.croisiere * (0.75 + 0.5 * ((i * 0.618) % 1)) * (nb ? 1 : 1.35)); if (S.remonte) vm = Math.min(l * S.pointe, Math.max(vm, uu * 1.12 + l * 1.8)); if (peur[i] > 0.12) vm = Math.max(vm, l * S.pointe * Math.min(1, peur[i] * 1.6)); f = Math.sqrt(v[c] * v[c] + v[c + 1] * v[c + 1] + v[c + 2] * v[c + 2]); f += (vm - f) * Math.min(1, dt * (S.remonte ? 20 : 5));
        if (S.remonte && uu > l * S.pointe * 0.6) { ux = uz = 0; e = Math.sin(ph[i] * 0.35 + i) > -0.2 ? 3.2 : 0.2; f += (l * e - f) * 0.5; cap[c + 1] *= 0.3; y -= 0.15 * dt; }      /* trop de courant pour lui : il se colle à la pierre avec sa ventouse et avance par petits bonds */
        v[c] = cap[c] * f; v[c + 1] = cap[c + 1] * f; v[c + 2] = cap[c + 2] * f; x += (v[c] + ux) * dt; y += v[c + 1] * dt; z += (v[c + 2] + uz) * dt;
        y0 = fond(x, z) + l * 0.12; y1 = surface(x, z) - l * 0.15; if (y1 < y0) { x = p[c]; z = p[c + 2]; cap[c] *= -0.4; cap[c + 2] *= -1; y0 = fond(x, z) + l * 0.12; y1 = surface(x, z) - l * 0.15; } y = borne(y, y0, Math.max(y0, y1)); p[c] = x; p[c + 1] = y; p[c + 2] = z;
        bat[i] += (battement(f, l) - bat[i]) * Math.min(1, dt * 6); ph[i] += bat[i] * PI2 * dt;
        if (arrive && Math.hypot(arrive[0] - x, arrive[1] - z) < arrive[2]) { if (o.auPied) o.auPied(i, A); else placer(i, true); }
        if (o.sortie && o.sortie(x, z)) placer(i, true);
      }
      return A;
    }
    /* l'ombre d'une main, un oiseau, un bruit : ceux qui sont près partent en flèche, à l'opposé */
    function effrayer(x, z, r) { var c, d, q = 0; r = r || S.peur; for (i = 0; i < n; i++) { c = i * 3; d = Math.hypot(p[c] - x, p[c + 2] - z) || 0.01; if (d < r) { peur[i] = 1; if (!maisons) { but[c] = (p[c] - x) / d; but[c + 2] = (p[c + 2] - z) / d; } q++; } } return q; }
    function mesure() { var s = 0, a = [0, 0], q = 0, m = 0, x = 0, z = 0; for (i = 0; i < n; i++) if (etat[i] < 2) { a[0] += cap[i * 3]; a[1] += cap[i * 3 + 2]; x += p[i * 3]; z += p[i * 3 + 2]; q++; s += Math.sqrt(v[i * 3] * v[i * 3] + v[i * 3 + 2] * v[i * 3 + 2]) / lg[i]; if (peur[i] > 0.2) m++; } q = q || 1; return { nombre: q, alignement: Math.hypot(a[0], a[1]) / q, vitesse: s / q, peur: m, centre: [x / q, z / q] }; }
    var A = { espece: o.espece, fiche: S, nombre: n, positions: p, vitesses: v, caps: cap, longueurs: lg, phases: ph, battements: bat, etat: etat, peurs: peur, maj: maj, effrayer: effrayer, mesure: mesure, placer: placer };
    return A;
  }

  /* ================= grimper la cascade =================
     Mesuré à La Réunion (rivière Saint-Étienne, avril 2015 ; article paru en 2019 dans Integrative Organismal Biology) : vitesse en mouvement, part du temps en mouvement, durée d'un effort. */
  var GRIMPE = {
    lagocephalus: { nom: 'Bichique à tête ronde', savant: 'Sicyopterus lagocephalus', enMouvement: 0.0062, part: 0.472, effort: 3.34, ecart: 1.51, net: 0.0028, longueur: 0.025, facon: 'ventouse et bouche, pas à pas' },
    acutipinnis:  { nom: 'Bichique de La Réunion', savant: 'Cotylopus acutipinnis', enMouvement: 0.0073, part: 0.135, effort: 2.49, ecart: 0.52, net: 0.0009, longueur: 0.016, facon: 'coups de queue puis longs repos' }
  };
  function grimpeur(espece, graine) {
    var S = GRIMPE[espece] || GRIMPE.lagocephalus, rd = alea(graine || 7), repos = S.effort * (1 - S.part) / S.part, bouge = rd() < S.part, reste_ = (bouge ? S.effort : repos) * rd(), haut = 0, t = 0, T = { espece: S,
      maj: function (dt) { t += dt; while (dt > 0) { var d = Math.min(dt, reste_); if (bouge) haut += d * S.enMouvement; dt -= d; reste_ -= d; if (reste_ <= 1e-9) { bouge = !bouge; var u = Math.sqrt(-2 * Math.log(Math.max(1e-6, rd()))) * Math.cos(PI2 * rd()); reste_ = bouge ? Math.max(0.6, S.effort + S.ecart * u) : Math.max(0.5, repos * (1 + 0.45 * u)); } } return haut; },
      hauteur: function () { return haut; }, bouge: function () { return bouge; }, temps: function () { return t; }, vitesse: function () { return t ? haut / t : 0; }, poser: function (h) { haut = h || 0; } };
    return T;
  }
  function dureeGrimpe(espece, hauteur) { return hauteur / (GRIMPE[espece] || GRIMPE.lagocephalus).net; }

  /* ================= le lagon =================
     Un coin d'arrière-récif inventé : sable corallien ridé, un mètre à un mètre et demi d'eau (la dépression d'arrière-récif ne dépasse guère 1,50 m), des buissons d'Acropora et des patates de corail. */
  function fondLagon(graine) {
    var rd = alea(graine || 1978), col = [], g = 0;
    function sol(x, z) { return -1.22 + 0.34 * (bruit(x * 0.16 + 3, z * 0.16) - 0.5) + 0.12 * (bruit(x * 0.6, z * 0.6 + 9) - 0.5) + 0.016 * Math.sin(x * 11 + 3.5 * bruit(x * 0.5, z * 0.5) * 2.4 + z * 2.1) * lisse(0.25, 0.6, bruit(x * 0.35 + 7, z * 0.35)); }
    function poser(t, x, z, r) { for (var i = 0; i < col.length; i++) if (Math.hypot(col[i].x - x, col[i].z - z) < (col[i].r + r) * 0.72) return null; var c = { type: t, x: x, z: z, r: r, y: sol(x, z), tour: rd() * PI2 }; col.push(c); return c; }
    [['acropora0', 0, 0, 0.72], ['acropora1', 1.15, -0.75, 0.6], ['porites', -1.35, -0.7, 0.55], ['acropora0', 0.4, -1.5, 0.66], ['pocillopora', -0.7, 0.75, 0.24], ['acropora1', -2.6, 1.3, 0.7], ['porites', 2.7, 0.9, 0.42]].forEach(function (c) { poser(c[0], c[1], c[2], c[3]); });
    while (col.length < 58 && g++ < 900) { var a = rd() * PI2, d = 3 + 15 * Math.sqrt(rd()), x = Math.cos(a) * d, z = Math.sin(a) * d, t = rd(); if (bruit(x * 0.22 + 5, z * 0.22) < 0.42) continue; poser(t < 0.34 ? 'acropora0' : t < 0.58 ? 'acropora1' : t < 0.78 ? 'porites' : 'pocillopora', x, z, t < 0.58 ? 0.45 + 0.4 * rd() : t < 0.78 ? 0.3 + 0.4 * rd() : 0.16 + 0.12 * rd()); }
    return { sol: sol, fond: function (x, z) { var y = sol(x, z), i, c, q; for (i = 0; i < col.length; i++) { c = col[i]; q = ((x - c.x) * (x - c.x) + (z - c.z) * (z - c.z)) / (c.r * c.r); if (q < 1) y = Math.max(y, c.y + c.r * (c.type === 'porites' ? 0.5 : 0.75) * Math.sqrt(1 - q)); } return y; }, colonies: col };
  }

  /* ================= le rendu (three.js, WebGLRenderer) ================= */
  var ONDES = 28, PROFS = [0.12, 0.35, 0.8, 1.7];
  var EAU_GLSL = [
    'uniform sampler2D tEau, tEcume, tVagues, tCaus; uniform vec4 uBoite, uRonds[6], uHoule[4]; uniform vec3 uK, uKv, uDiffus, uSoleilDir, uSoleilEau, uSoleilCol, uCielCol; uniform float uCaustique, uFilets, uCalme, uTemps, uAmp, uCarreau, uNiveau, uLagon, uDirect, uPasse, uDome, uTrouble, uFondH; uniform vec4 uLames; uniform vec2 uLamesZ;',
    'float kwH(vec2 p){ p = fract(p*vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x); }',
    'float kwB(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(kwH(i), kwH(i + vec2(1., 0.)), f.x), mix(kwH(i + vec2(0., 1.)), kwH(i + vec2(1., 1.)), f.x), f.y); }',
    'float kwF(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a*kwB(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p; a *= .5; } return s; }',
    'float kwB3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); vec2 u = i.xy + i.z*vec2(37., 17.); return mix(mix(mix(kwH(u), kwH(u + vec2(1., 0.)), f.x), mix(kwH(u + vec2(0., 1.)), kwH(u + vec2(1., 1.)), f.x), f.y), mix(mix(kwH(u + vec2(37., 17.)), kwH(u + vec2(38., 17.)), f.x), mix(kwH(u + vec2(37., 18.)), kwH(u + vec2(38., 18.)), f.x), f.y), f.z); }',
    '/* le plan d\'eau en un point : niveau, épaisseur, vitesse */',
    'float kwHoule(vec2 p){ float s = 0.; for (int i = 0; i < 4; i++) { vec4 w = uHoule[i]; s += w.z*sin(dot(w.xy, p) - w.w*uTemps); } return s; }',
    '/* les vagues qui cassent (o.lames) : niveau et mousse calculés dehors, rangés dans tEau, que le lagon n\'utilise pas autrement ; en x l\'image se répète en miroir */',
    'vec2 kwLames(vec2 p){ return uLames.x > 0. ? textureLod(tEau, vec2(p.x/uLames.x*.5 + .5, (p.y - uLames.y)*uLames.z), 0.).xy*step(p.y, uLames.y + 1./uLames.z) : vec2(0.); }',
    'vec4 kwE(vec2 p){ if (uLagon > .5) return vec4(uNiveau + kwHoule(p)*(uLames.x > 0. ? (1. - smoothstep(72., 92., p.y))*(1. - smoothstep(140., 210., abs(p.x))) : 1.) + kwLames(p).x, 9., .05, .03); return texture2D(tEau, (p - uBoite.xy)/uBoite.zw); }',
    'float kwForce(vec2 v){ return uAmp*mix(.55, 2.2, smoothstep(.12, 1.6, length(v))); }',
    '/* les vaguelettes glissent avec le courant : deux copies décalées qui se relaient, pour ne jamais s\'étirer */',
    'vec4 kwGlisse(sampler2D t, vec2 p, vec2 v, float lod){ if (uLagon > .5) return textureLod(t, p/uCarreau, lod); float c = uTemps/1.3, a = fract(c), b = fract(c + .5); vec2 q = v*1.3; vec4 A = textureLod(t, (p - q*(a - .5))/uCarreau, lod), B = textureLod(t, (p - q*(b - .5))/uCarreau + .37, lod); return mix(A, B, abs(1. - 2.*a)); }',
    'vec2 kwRonds(vec2 p){ vec2 s = vec2(0.); for (int i = 0; i < 6; i++) { vec4 r = uRonds[i]; float t = uTemps - r.z; if (r.w <= 0. || t < 0. || t > 4.) continue; vec2 d = p - r.xy; float l = length(d) + 1e-3; float x = l - t*.42; s += d/l*sin(x*38.)*exp(-x*x*26.)*exp(-t*1.1)*r.w*.5; } return s; }',
    'float kwCausProf(vec4 c, float d){ float a = clamp((d - ' + PROFS[0].toFixed(3) + ')/' + (PROFS[1] - PROFS[0]).toFixed(3) + ', 0., 1.), b = clamp((d - ' + PROFS[1].toFixed(3) + ')/' + (PROFS[2] - PROFS[1]).toFixed(3) + ', 0., 1.), e = clamp((d - ' + PROFS[2].toFixed(3) + ')/' + (PROFS[3] - PROFS[2]).toFixed(3) + ', 0., 1.); float r = mix(c.x, c.y, a); r = mix(r, c.z, b); r = mix(r, c.w, e); r = mix(1., r, smoothstep(.0, .06, d)); return mix(r, 1., smoothstep(2.2, 5., d)); }',
    '/* le soleil qui atteint un point sous l\'eau : dévié en surface, concentré par les vagues, filtré par le trajet */',
    'vec3 kwSoleilSous(vec3 P, float prof, vec4 e, float lod){ float tr = prof/max(uSoleilEau.y, .3); vec2 s = P.xz + uSoleilEau.xz*tr; float f = kwForce(e.zw); vec4 c = kwGlisse(tCaus, s, e.zw, lod); float d = tr*f; vec3 k = vec3(kwCausProf(c, d*.985), kwCausProf(c, d), kwCausProf(c, d*1.014)); if (uFilets > 0.) k = mix(k, pow(max(k, vec3(0.)), vec3(1.9))*.52, uFilets); k = mix(vec3(1.), k, uDirect*uCaustique); return k*exp(-uK*tr); }',
    'vec3 kwVoile(vec3 dir, float prof){ float av = max(dot(dir, uSoleilEau), 0.); vec3 l = (uSoleilCol*max(uSoleilDir.y, .05)*(.55 + 1.5*pow(av, 6.)) + uCielCol)*exp(-min(uK*max(prof, 0.)*.8, vec3(.75))); return uDiffus*l*.3183; }'
  ].join('\n');
  var MESH_DECL = ['varying vec3 vKw; varying vec3 vKwLoc;'].join('\n');

  function creer(o) {
    o = o || {}; var T3 = o.THREE; if (!voulu() || !T3 || !o.scene || !o.renderer || !o.camera) return null;
    var qual = o.qualite == null ? 2 : borne(o.qualite | 0, 0, 2), lagon = o.lieu === 'lagon', r3 = o.renderer, sc = o.scene, cam = o.camera, grp = new T3.Group(), libere = [], temps = 0, i, j, k, D = T3.DataUtils, H = D.toHalfFloat, rd = alea(o.graine || 611);
    sc.add(grp); function garder(x) { libere.push(x); return x; }
    var NIV = [128, 256, 256][qual], MC = [72, 120, 176][qual], EB = [0.6, 0.75, 1][qual];
    /* ---- la scène calculée ---- */
    var L = null, C = null, M = null, Q0 = o.debit || 1.83, nfu = 0.8, vent = o.vent == null ? 3 : o.vent, maree = 0;
    if (!lagon) { L = lit(o.graineLit); C = courant(); C.fond(L.fond); M = milieu(L, C); if (o.etats) charger(Q0); else { C.remplir(0.1); for (k = 0; k < C.h.length; k++) if (k % C.nx < 30) C.h[k] = 0; C.debit(Q0, true); C.avancer(45); } }
    else L = o.terrain || fondLagon(o.graineLit);      /* o.terrain = { sol(x, z), fond(x, z) } : le lagon d'un autre module ; il pose lui-même son décor avec A.baigner */
    function charger(q) { var m = null, d = 1e9; for (var e in o.etats) if (Math.abs(Math.log(+e / q)) < d) { d = Math.abs(Math.log(+e / q)); m = e; } if (m == null) return false; var b = global.atob ? global.atob(o.etats[m]) : Buffer.from(o.etats[m], 'base64').toString('binary'), u = new Uint8Array(b.length), a; for (a = 0; a < b.length; a++) u[a] = b.charCodeAt(a); C.decoder(u, +m); C.avancer(1.5); C.debit(q); return true; }
    /* ---- les réglages communs, partagés par toutes les matières ---- */
    var U = { tEau: { value: null }, tEcume: { value: null }, tVagues: { value: null }, tCaus: { value: null }, uBoite: { value: new T3.Vector4(BOITE.x0, BOITE.z0, BOITE.l, BOITE.p) }, uRonds: { value: [0, 1, 2, 3, 4, 5].map(function () { return new T3.Vector4(0, 0, -99, 0); }) }, uHoule: { value: [0, 1, 2, 3].map(function () { return new T3.Vector4(); }) },
      uK: { value: new T3.Vector3() }, uKv: { value: new T3.Vector3() }, uDiffus: { value: new T3.Vector3() }, uSoleilDir: { value: new T3.Vector3(0.3, 0.8, -0.4).normalize() }, uSoleilEau: { value: new T3.Vector3(0, 1, 0) }, uSoleilCol: { value: new T3.Vector3(3, 2.9, 2.6) }, uCielCol: { value: new T3.Vector3(0.9, 1.1, 1.4) },
      uTemps: { value: 0 }, uAmp: { value: 1 }, uCarreau: { value: 2.4 }, uNiveau: { value: 0 }, uLagon: { value: lagon ? 1 : 0 }, uDirect: { value: 1 }, uCaustique: { value: o.caustiques == null ? 1 : o.caustiques }, uFilets: { value: o.filets || 0 }, uCalme: { value: o.calme || 0 }, uPasse: { value: 0 }, uDome: { value: 0.1 }, uTrouble: { value: 0 }, uSoleilVue: { value: new T3.Vector3() }, tRoche: { value: null }, tGravier: { value: null }, tVert: { value: null }, tSable: { value: null }, uFondH: { value: 1.25 }, uLames: { value: new T3.Vector4() }, uLamesZ: { value: new T3.Vector2(1e6, 1e6) } }, lamesDe = null, hou0 = null;
    /* ---- le carreau de vaguelettes et ses caustiques, refaits à chaque image par la carte graphique ---- */
    var V = null, rVagues = garder(new T3.WebGLRenderTarget(NIV, NIV, { type: T3.HalfFloatType, format: T3.RGBAFormat, wrapS: T3.RepeatWrapping, wrapT: T3.RepeatWrapping, magFilter: T3.LinearFilter, minFilter: T3.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false })), rCaus = garder(rVagues.clone());
    rVagues.texture.anisotropy = 4; U.tVagues.value = rVagues.texture; U.tCaus.value = rCaus.texture;
    var petite = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), sV = new T3.Scene(), sC = new T3.Scene(), uw = [], up = []; for (i = 0; i < ONDES; i++) { uw.push(new T3.Vector4()); up.push(0); }
    var mV = garder(new T3.ShaderMaterial({ uniforms: { uW: { value: uw }, uP: { value: up }, uTemps: U.uTemps, uL: U.uCarreau }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 vU; uniform vec4 uW[' + ONDES + ']; uniform float uP[' + ONDES + ']; uniform float uTemps, uL; void main(){ vec2 s = vec2(0.); float h = 0., k = 6.2831853/uL; for (int i = 0; i < ' + ONDES + '; i++) { vec4 w = uW[i]; float a = 6.2831853*dot(w.xy, vU) - w.w*uTemps + uP[i]; h += w.z*cos(a); s -= w.z*k*w.xy*sin(a); } gl_FragColor = vec4(s, h, dot(s, s)); }' }));
    sV.add(new T3.Mesh(garder(new T3.PlaneGeometry(2, 2)), mV));
    var gC = garder(new T3.PlaneGeometry(1.44, 1.44, MC, MC)), mC = garder(new T3.ShaderMaterial({ uniforms: { t: U.tVagues, uS: U.uSoleilDir, uD: { value: 1 }, uC: { value: new T3.Vector4(1, 0, 0, 0) }, uL: U.uCarreau }, depthTest: false, depthWrite: false, transparent: true, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendSrcAlpha: T3.OneFactor, blendDstAlpha: T3.OneFactor, side: T3.DoubleSide,
      vertexShader: ['uniform sampler2D t; uniform vec3 uS; uniform float uD, uL; varying float vI; const float N = ' + N_EAU + ';', 'vec2 ou(vec2 s){ vec2 p = textureLod(t, s, 0.).xy; vec3 n = normalize(vec3(-p.x, 1., -p.y)), a = refract(-uS, n, 1./N), b = refract(-uS, vec3(0., 1., 0.), 1./N); return (a.xz/-a.y - b.xz/-b.y)*uD/uL; }',
        'void main(){ vec2 s = position.xy + .5; float e = 1.5/' + NIV + '.; vec2 d = ou(s), dx = (ou(s + vec2(e, 0.)) - ou(s - vec2(e, 0.)))/(2.*e), dy = (ou(s + vec2(0., e)) - ou(s - vec2(0., e)))/(2.*e); float J = abs((1. + dx.x)*(1. + dy.y) - dx.y*dy.x); vI = 1./max(J, .045); gl_Position = vec4((s + d)*2. - 1., 0., 1.); }'].join('\n'), fragmentShader: 'uniform vec4 uC; varying float vI; void main(){ gl_FragColor = uC*vI; }' }));
    var mcm = new T3.Mesh(gC, mC); mcm.frustumCulled = false; sC.add(mcm);
    function ondes() { var U_ = lagon ? vent : 0, d = lagon ? 0.6 : 0; V = vagues({ carreau: lagon ? 3.6 : 2.4, nombre: ONDES, pente: lagon ? penteVent(U_) * 0.55 : 0.0062, lmin: lagon ? 0.09 : 0.06, lmax: lagon ? 2 : 1, direction: d, etalement: lagon ? 0.95 : 1.9, profondeur: lagon ? 1.2 : 0.7, graine: 974 }); U.uCarreau.value = V.carreau; V.ondes.forEach(function (w, n) { uw[n].set(w.i, w.j, w.a, w.w); up[n] = w.ph; }); }
    ondes(); if (lagon) [[1.5, 0.35, 0.016], [0.8, -0.5, 0.02], [2.6, 1.1, 0.008], [0.42, 0.25, 0.022]].forEach(function (w, n) { var kk = Math.hypot(w[0], w[1]); U.uHoule.value[n].set(w[0], w[1], w[2] * (o.houle == null ? 1 : o.houle), Math.sqrt(G * kk * Math.tanh(kk * 1.2))); });
    /* ---- les textures du courant ---- */
    var dE = null, tE = null, dF = null, tF = null, nivS = null;
    if (C) { dE = new Uint16Array(C.nx * C.nz * 4); tE = garder(new T3.DataTexture(dE, C.nx, C.nz, T3.RGBAFormat, T3.HalfFloatType)); dF = new Uint16Array(C.nx * C.nz * 4); tF = garder(new T3.DataTexture(dF, C.nx, C.nz, T3.RGBAFormat, T3.HalfFloatType)); [tE, tF].forEach(function (t) { t.magFilter = t.minFilter = T3.LinearFilter; t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; }); U.tEau.value = tE; U.tEcume.value = tF; nivS = new Float32Array(C.nx * C.nz); }
    function verser() {                                                                              /* le niveau de l'eau se prolonge sous la berge : la rive est la rencontre du plan d'eau et du terrain */
      var nx = C.nx, nz = C.nz, h, n, s, m, p, e = []; for (k = 0; k < nx * nz; k++) { h = C.h[k]; nivS[k] = h > 0.004 ? C.zf[k] + h : NaN; }
      for (p = 0; p < 4; p++) { e.length = 0; for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { k = j * nx + i; if (nivS[k] === nivS[k]) continue; s = 0; m = 0; if (i > 0 && (n = nivS[k - 1]) === n) { s += n; m++; } if (i < nx - 1 && (n = nivS[k + 1]) === n) { s += n; m++; } if (j > 0 && (n = nivS[k - nx]) === n) { s += n; m++; } if (j < nz - 1 && (n = nivS[k + nx]) === n) { s += n; m++; } if (m) e.push(k, Math.min(s / m, C.zf[k] - 0.012)); } for (n = 0; n < e.length; n += 2) nivS[e[n]] = e[n + 1]; }
      for (k = 0; k < nx * nz; k++) { h = C.h[k]; m = h > 0.01 ? 1 / h : 0; dE[k * 4] = H(nivS[k] === nivS[k] ? nivS[k] : C.zf[k] - 0.4); dE[k * 4 + 1] = H(h); dE[k * 4 + 2] = H(borne(C.qx[k] * m, -8, 8)); dE[k * 4 + 3] = H(borne(C.qz[k] * m, -8, 8)); dF[k * 4] = H(C.ecume[k]); dF[k * 4 + 1] = H(C.pertes[k]); }
      tE.needsUpdate = tF.needsUpdate = true;
    }
    /* ---- mouiller une matière : la lumière du soleil filtrée et concentrée par l'eau, la pierre qui fonce quand elle est humide, le voile quand l'œil est dessous ---- */
    function baigner(m, x) {
      x = x || {}; m.onBeforeCompile = function (s) {
        for (var n in U) s.uniforms[n] = U[n]; if (x.uniforms) for (n in x.uniforms) s.uniforms[n] = x.uniforms[n];
        s.vertexShader = (x.vDecl || '') + '\n' + MESH_DECL + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (x.vertex || '')).replace('#include <project_vertex>', '#include <project_vertex>\n vec4 kwW = vec4(transformed, 1.); vKwLoc = position;\n #ifdef USE_INSTANCING\n kwW = instanceMatrix*kwW; vKwLoc = position*length(instanceMatrix[0].xyz) + fract(instanceMatrix[3].xyz*7.7)*9.;\n #endif\n vKw = (modelMatrix*kwW).xyz;');
        var f = s.fragmentShader; f = f.replace('#include <common>', '#include <common>\n' + EAU_GLSL + '\nuniform vec3 uSoleilVue; uniform sampler2D tRoche, tGravier, tVert, tSable;\n' + MESH_DECL + '\n' + (x.fDecl || ''));
        f = f.replace('#include <map_fragment>', '#include <map_fragment>\n vec4 kwP = kwE(vKw.xz); float kwProf = kwP.x - vKw.y; if (uLagon < .5 && kwP.y < .002) kwProf = min(kwProf, -.02); float kwDans = smoothstep(-.002, .004, kwProf), kwHumide = 1. - smoothstep(' + (x.humide || '.02, .13') + ', -kwProf);');
        f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + (x.couleur || ''));
        f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (x.sec ? '' : ' diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .5, .52), kwHumide*' + (x.poreux == null ? '1.' : x.poreux.toFixed(2)) + '); roughnessFactor = mix(roughnessFactor, .24, kwHumide*(1. - kwDans));'));
        f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (x.normale || ''));
        f = f.replace('#include <lights_fragment_begin>', ' vec3 kwL = vec3(1.), kwA = vec3(1.); if (kwProf > 0.) { float lod = log2(max(1., length(fwidth(vKw.xz))/uCarreau*' + NIV + '.)); vec3 k = kwSoleilSous(vKw, kwProf, kwP, lod); kwL = k*.96; kwA = exp(-uK*kwProf*1.25)*.9; }\n' + T3.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\( directionalLight, directLight \);/g, 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= kwL; if (kwProf > 0.) directLight.direction = uSoleilVue;'));
        f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n irradiance *= kwA;\n #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )\n iblIrradiance *= kwA;\n #endif\n #ifdef USE_ENVMAP\n radiance *= mix(vec3(1.), kwA*.1, kwDans);\n #endif\n' + (x.lumiere || ''));
        f = f.replace('#include <opaque_fragment>', (x.sortie || '') + '\n bool kwSo = false; if (uPasse < .5) { vec3 kd = vKw - cameraPosition; float kl = length(kd); kd /= kl; vec3 kn = cameraPosition + kd*uDome; vec4 ke = kwE(kn.xz); float ko = ke.x; if (kn.y < ko && ke.y > .12) { kwSo = true; vec3 kt = exp(-uKv*kl); outgoingLight = outgoingLight*kt + kwVoile(kd, ko - mix(kn.y, vKw.y, .35))*(1. - kt); } }\n #include <opaque_fragment>');
        f = f.replace('#include <fog_fragment>', 'if (!kwSo) {\n#include <fog_fragment>\n}'); s.fragmentShader = f;
      };
      m.customProgramCacheKey = function () { return 'kweau' + (x.cle || '') + NIV; }; return m;
    }
    /* ---- la pierre : basalte de rivière, gris bleu, brun ou presque noir, percé de petites bulles ; algues brunes sur le dessus des galets noyés, mousse et lichen au sec ---- */
    var PIERRE = { cle: 'pierre', poreux: 0.95,
      couleur: ['{ vec3 q = vKwLoc*' + (lagon ? '3.' : '5.') + '; vec3 bl = abs(normalize(cross(dFdx(vKwLoc), dFdy(vKwLoc)) + 1e-9)); bl = pow(bl, vec3(4.)); bl /= bl.x + bl.y + bl.z; vec3 ro = texture2D(tRoche, q.zy*.5).rgb*bl.x + texture2D(tRoche, q.xz*.5).rgb*bl.y + texture2D(tRoche, q.xy*.5).rgb*bl.z;',
        ' float lu = dot(ro, vec3(.33)); float gr = kwB3(vKwLoc*26.), gr2 = kwB3(vKwLoc*7.); diffuseColor.rgb *= vec3(.235, .225, .21)*(.55 + 2.2*lu)*(.66 + .6*gr2)*(.84 + .32*gr); float bu = smoothstep(.72, .8, kwB3(vKwLoc*70.))*smoothstep(.45, .6, gr2); diffuseColor.rgb *= 1. - .55*bu*(1. - smoothstep(.0008, .004, fwidth(vKwLoc.x)));',
        ' vec3 kN = normalize(cross(dFdx(vKw), dFdy(vKw))); if (kN.y*sign(cameraPosition.y - vKw.y + 1e-3) < 0. && abs(kN.y) > .3) kN = -kN; float haut = smoothstep(.15, .85, normalize(vNormal*mat3(viewMatrix)).y); float al = kwDans*haut*smoothstep(.35, .75, kwF(vKw.xz*2.3) + .25*gr2)*smoothstep(.02, .3, kwProf); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.155, .125, .045)*(.6 + .7*gr), al*.72);',
        ' float se = (1. - kwHumide)*smoothstep(.12, .7, -kwProf); float mo = se*haut*smoothstep(.5, .72, kwF(vKw.xz*1.7 + 4.)); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tVert, vKw.xz*1.4).rgb*vec3(.55, .7, .35), mo*.8); float li = se*smoothstep(.66, .72, kwB3(vKwLoc*11. + 3.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .45, .4), li*.5*(1. - mo)); }'].join('\n'),
      normale: '{ vec3 e = vec3(.012, 0., 0.); vec3 q = vKwLoc; float a = kwB3(q*18.) + .5*kwB3(q*44.), l = 1. - smoothstep(.002, .012, fwidth(q.x)); vec3 g = vec3(kwB3((q + e.xyy)*18.) + .5*kwB3((q + e.xyy)*44.) - a, kwB3((q + e.yxy)*18.) + .5*kwB3((q + e.yxy)*44.) - a, kwB3((q + e.yyx)*18.) + .5*kwB3((q + e.yyx)*44.) - a)/.012; normal = normalize(normal - normalMatrix_*g*.02*l); }', fDecl: '#define normalMatrix_ mat3(viewMatrix)' };
    if (qual === 0) { PIERRE.normale = ''; }
    /* ---- les petits poissons : le corps ondule de la tête vers la queue, l'onde va à la vitesse de la nage ---- */
    var NAGE = { cle: 'nage', sec: true, vDecl: 'attribute vec4 iNage;', vertex: '{ float s = .5 - transformed.x; float a = iNage.y*(.012 + .012*s + .085*s*s); float an = 6.2832*s*.95 - iNage.x; transformed.z += a*sin(an) + iNage.z*s*s*.35; transformed.y += iNage.w*s*s*.12; }' };
    var modeles = {}, F_ = {};
    function lireModeles(g) { (g.scene || g).traverse(function (m) { if (m.isMesh) modeles[m.name] = m; else if (m.children && m.children.length && m.children[0].isMesh && m.name) modeles[m.name + '#'] = m.children.slice(); }); }
    function matDe(nom, x, p) { var s = modeles[nom] && modeles[nom].material, c = nom + (x && x.cle || ''); if (F_[c]) return F_[c]; var m = new T3.MeshStandardMaterial(Object.assign({ map: s && s.map || null, alphaTest: s && (s.alphaTest || s.transparent) ? 0.5 : 0, side: s && s.side === T3.DoubleSide ? T3.DoubleSide : T3.FrontSide, roughness: s ? s.roughness : 0.8, metalness: 0, color: s && !s.map && !s.vertexColors ? s.color : 0xffffff, vertexColors: !!(s && modeles[nom].geometry.attributes.color) }, p || {})); if (m.map) m.map.anisotropy = 4; F_[c] = garder(baigner(m, x || { cle: 'nu', sec: true })); return F_[c]; }
    function semer(nom, liste, mat, ombre) { var g = modeles[nom]; if (!g || !liste.length) return null; var n = new T3.InstancedMesh(g.geometry, mat, liste.length), q = new T3.Quaternion(), e = new T3.Euler(), p = new T3.Vector3(), s = new T3.Vector3(), mt = new T3.Matrix4(), c = new T3.Color(); liste.forEach(function (a, z) { e.set(a.rx || 0, a.ry || 0, a.rz || 0, 'YXZ'); q.setFromEuler(e); p.set(a.x, a.y, a.z); if (a.sx) s.set(a.sx, a.sy, a.sz); else s.set(a.s, a.s, a.s); mt.compose(p, q, s); n.setMatrixAt(z, mt); if (a.c) { c.setRGB(a.c[0], a.c[1], a.c[2]); n.setColorAt(z, c); } }); n.castShadow = ombre !== false; n.receiveShadow = true; n.frustumCulled = false; grp.add(n); return n; }
    function bancDessine(B, nom, pres) { var a = [], f = [nom, nom + '_loin']; f.forEach(function (x, z) { var g = modeles[x].geometry.clone(), n = z ? B.nombre : Math.min(B.nombre, [40, 130, 260][qual]), at = new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(T3.DynamicDrawUsage); g.setAttribute('iNage', at); garder(g); var m = new T3.InstancedMesh(g, matDe(nom, NAGE, { roughness: 0.34, side: T3.DoubleSide }), n); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; m.count = 0; grp.add(m); a.push({ m: m, at: at, max: n }); }); return { banc: B, mailles: a, pres: pres || 1.3 }; }
    var mm = new Float32Array(16);
    function poserBanc(d) {
      var B = d.banc, a = d.mailles[0], b = d.mailles[1], na = 0, nb = 0, c, t, l, cx, cy, cz, x, y, z, u, q, e, r2 = d.pres * d.pres; for (i = 0; i < B.nombre; i++) { if (B.etat[i] > 1) continue; c = i * 3; x = B.positions[c]; y = B.positions[c + 1]; z = B.positions[c + 2]; l = B.longueurs[i]; cx = B.caps[c]; cy = B.caps[c + 1]; cz = B.caps[c + 2]; e = (x - cam.position.x) * (x - cam.position.x) + (y - cam.position.y) * (y - cam.position.y) + (z - cam.position.z) * (z - cam.position.z); t = e < r2 && na < a.max ? a : b; q = t === a ? na++ : nb++; if (q >= t.max) continue;
        u = Math.sqrt(cx * cx + cz * cz) || 1e-3; mm[0] = cx * l; mm[1] = cy * l; mm[2] = cz * l; mm[4] = -cx * cy / u * l; mm[5] = u * l; mm[6] = -cz * cy / u * l; mm[8] = -cz / u * l; mm[9] = 0; mm[10] = cx / u * l; mm[12] = x; mm[13] = y; mm[14] = z; mm[15] = 1; t.m.instanceMatrix.array.set(mm, q * 16); e = Math.sqrt(B.vitesses[c] * B.vitesses[c] + B.vitesses[c + 2] * B.vitesses[c + 2]) / l; t.at.array[q * 4] = B.phases[i]; t.at.array[q * 4 + 1] = 0.55 + Math.min(0.75, e * 0.07); t.at.array[q * 4 + 2] = 0; t.at.array[q * 4 + 3] = 0; }
      a.m.count = na; b.m.count = nb; [a, b].forEach(function (t) { t.m.instanceMatrix.needsUpdate = true; t.at.needsUpdate = true; });
    }
    /* ================= la surface ================= */
    var UE = { tFond: { value: null }, tProf: { value: null }, tCiel: { value: null }, uPV: { value: new T3.Matrix4() }, uIPV: { value: new T3.Matrix4() }, uFondMoyen: { value: new T3.Vector3(0.1, 0.1, 0.09) }, uEcran: { value: 1 }, uMiroir: { value: o.miroir == null ? 1 : o.miroir } }; for (k in U) UE[k] = U[k];
    var VS_EAU = [EAU_GLSL, 'varying vec3 vM;', 'void main(){ vec2 p = position.xz; vec4 e = kwE(p); if (uLagon < .5) e.x += .05*smoothstep(.09, .02, e.y)*smoothstep(.004, .012, e.y)*smoothstep(.12, .3, kwE(p - vec2(.2, 0.)).x - kwE(p + vec2(.2, 0.)).x); vM = vec3(p.x, e.x, p.y); gl_Position = projectionMatrix*viewMatrix*vec4(vM, 1.); }'].join('\n');
    var FS_EAU = ['#define QUAL ' + qual, EAU_GLSL, '#ifdef LAME', 'varying vec3 vN; varying vec4 vL;', '#endif', 'varying vec3 vM; uniform sampler2D tFond, tProf; uniform samplerCube tCiel; uniform mat4 uPV, uIPV; uniform vec3 uFondMoyen; uniform float uEcran, uMiroir;',
      'vec3 lieu(vec2 uv){ vec4 c = uIPV*vec4(vec3(uv, texture2D(tProf, uv).x)*2. - 1., 1.); return c.xyz/c.w; }',
      'vec2 ecran(vec3 P){ vec4 c = uPV*vec4(P, 1.); return c.w > 0. ? c.xy/c.w*.5 + .5 : vec2(-1.); }',
      'float fres(float c, float eta){ float s2 = eta*eta*(1. - c*c); if (s2 >= 1.) return 1.; float t = sqrt(1. - s2), a = (eta*c - t)/(eta*c + t), b = (eta*t - c)/(eta*t + c); return .5*(a*a + b*b); }',
      'float dents(vec2 p, vec2 v){ float c = uTemps/.8, a = fract(c), b = fract(c + .5); vec2 q = v*.8; return mix(kwF((p - q*(a - .5))*vec2(8., 14.)), kwF((p - q*(b - .5) + 3.7)*vec2(8., 14.)), abs(1. - 2.*a)); }',
      'void main(){',
      ' vec2 p = vM.xz; vec4 e = kwE(p); vec3 V = cameraPosition - vM; float dist = length(V); V /= dist; float sp = length(e.zw);',
      ' #ifndef LAME', ' if (p.y > uLamesZ.x && p.y < uLamesZ.y && abs(p.x) < 220.) discard;', ' #else', ' if (p.y < uLamesZ.x - 2.) discard;', ' #endif', ' if ((uLagon < .5 && e.y < .003) || dist < uDome) { discard; }                                 /* tout contre l\'œil, il n\'y a pas de surface : le hublot */',
      ' /* la pente : celle du plan d\'eau calculé, puis les vaguelettes ; ce que le pixel ne montre plus devient de la rugosité */',
      ' float q = uLagon > .5 ? .05 : .1; vec2 g = vec2(kwE(p + vec2(q, 0.)).x - kwE(p - vec2(q, 0.)).x, kwE(p + vec2(0., q)).x - kwE(p - vec2(0., q)).x)/(2.*q);',
      ' vec2 fw = max(abs(dFdx(p)), abs(dFdy(p))); float lod = log2(max(1., max(fw.x, fw.y)/uCarreau*' + NIV + '.*.7)); vec4 r = kwGlisse(tVagues, p, e.zw, lod); vec4 r2 = kwGlisse(tVagues, p.yx*.31 + .5, e.wz, lod - 1.7);',
      ' float f = kwForce(e.zw); vec2 s = clamp(g, -1.6, 1.6) + (r.xy + (uLagon > .5 ? .6 : .35)*r2.xy)*f + kwRonds(p); float var_ = max(r.w - dot(r.xy, r.xy), 0.)*f*f + .00004;',
      ' if (uLagon < .5 && length(g) > .5) { float mi = smoothstep(.12, .02, e.y); vec2 fl = vec2(kwB(vec2(p.y*46., vM.y*9. + uTemps*5.)), kwB(vec2(p.y*46. + 7., vM.y*9. + uTemps*5.))) - .5; float on = sin(vM.y*70. + uTemps*24. + 5.*kwB(vec2(p.y*9., vM.y*3.))); s += (fl*vec2(.5, 1.6) + vec2(on*.28, 0.))*mi*(1. - smoothstep(.004, .02, fw.x + fw.y)); }',
      ' vec3 N = normalize(vec3(-s.x, 1., -s.y)); vec3 kn = cameraPosition - V*uDome; vec4 ke = kwE(kn.xz); bool dessous = ke.y > .12 && kn.y < ke.x && dot(V, normalize(vec3(-g.x, 1., -g.y))) < .25 && cameraPosition.y < vM.y + .3;',
      ' #ifdef LAME', ' /* la peau d\'une vague : la vraie normale de la forme, les vaguelettes posées dessus */', ' dessous = kn.y < ke.x && cameraPosition.y < ke.x; vec3 nl = normalize(vN); if (dessous == (dot(nl, V) > 0.)) nl = -nl; { vec2 rs = (r.xy + .6*r2.xy)*f*(1. - .5*vL.z); vec3 a = normalize(cross(vec3(0., 0., 1.), nl) + vec3(1e-4)), b2 = cross(nl, a); vec3 up = dessous ? -nl : nl; N = normalize(up - a*rs.x - b2*rs.y); if (dessous) N = -normalize(nl + a*rs.x*.6 + b2*rs.y*.6); } s = -N.xz/max(N.y, .25);', ' #endif',
      ' vec4 b = uLagon > .5 ? vec4(kwLames(p).y, 0., 0., 0.) : texture2D(tEcume, (p - uBoite.xy)/uBoite.zw); vec3 ciel, c; vec3 lum = (uSoleilCol*max(uSoleilDir.y, .05) + uCielCol)*.3183;',
      ' #ifdef LAME', ' b.x = max(b.x*step(p.y, 44.), vL.x);', ' #endif', ' if (!dessous) {',
      '  float cv = max(dot(N, V), .02); float F = fres(cv, 1./1.333); vec3 Nr = normalize(vec3(-s.x/(1. + dist*.16), 1., -s.y/(1. + dist*.16))); vec3 T = refract(-V, Nr, 1./1.333); float h = max(e.y, .008); if (uLagon > .5) h = uFondH;',
      '  #ifdef LAME', '  Nr = N; T = refract(-V, Nr, 1./1.333);', '  #endif',
      '  float t = h/max(-T.y, .2); vec2 uv = ecran(vM + T*t); vec3 W;',
      '  for (int i = 0; i < 3; i++) { W = lieu(clamp(uv, .002, .998)); t = clamp(dot(W - vM, T), .004, 14.); uv = ecran(vM + T*t); }',
      '  vec2 droit = ecran(vM); vec2 bord = smoothstep(vec2(0.), vec2(.04), uv)*smoothstep(vec2(0.), vec2(.04), 1. - uv); float ok = bord.x*bord.y; W = lieu(clamp(uv, .002, .998)); if (W.y > vM.y + .03) { uv = droit; W = lieu(uv); t = max(length(W - vM), .004); if (W.y > vM.y + .05) t = h*1.3; }',
      '  #ifdef LAME', '  float dehors = max(smoothstep(vM.y - .05, vM.y + .25, W.y), smoothstep(5., 8., length(W - vM))); t = mix(t, 14., max(dehors, smoothstep(.45, .85, 1. - abs(nl.y)))); T.y = min(T.y, -.05);', '  #endif',
      '  uv = clamp(uv, .002, .998); vec3 fond = texture2D(tFond, uv).rgb;',
      '  #if QUAL > 1', '  { vec2 ch = (uv - droit)*.012; fond.r = texture2D(tFond, clamp(uv - ch, .002, .998)).r; fond.b = texture2D(tFond, clamp(uv + ch, .002, .998)).b; }                  /* le violet se courbe un peu plus que le rouge */', '  #endif',
      '  #ifdef LAME', '  fond *= 1. - dehors;', '  #endif',
      '  vec3 abs_ = exp(-uKv*t); vec3 dans = fond*abs_ + kwVoile(T, t*-T.y*.5)*(1. - abs_);',
      '  #ifdef LAME', '  /* la crête est mince : le soleil la traverse et l\'allume en vert */', '  { float tra = pow(max(dot(-V, uSoleilDir), 0.), 2.)*.9 + .30; dans += vec3(.05, .42, .36)*(uSoleilCol*tra*uDirect*.55 + uCielCol*.35)*.3183*vL.y*(1. - .6*vL.x); dans *= 1. - .55*vL.z*(1. - vL.y); }', '  #endif',
      '  float bulles = b.x*smoothstep(.02, .25, e.y); dans = mix(dans, vec3(.62, .72, .7)*lum*1.2, clamp(bulles*.75, 0., .8));',
      '  vec3 R = reflect(-V, N); R.y = abs(R.y); float ru = sqrt(var_); ciel = textureLod(tCiel, vec3(-R.x, R.yz), clamp(ru*26., 0., 5.)).rgb*uMiroir; ciel = mix(ciel, vec3(dot(ciel, vec3(.3, .5, .2)))*vec3(.98, 1.02, 1.07) + uCielCol*.06*(1. - uDirect), .28 + .62*(1. - uDirect)); F = mix(F, min(F, .5), smoothstep(.0, .2, ru));',
      '  vec3 Hv = normalize(V + uSoleilDir); float nh = max(dot(N, Hv), 0.), a2 = var_*2. + .00008; float dd = nh*nh*(a2 - 1.) + 1.; float ec = a2/(3.1416*dd*dd)*fres(max(dot(Hv, V), 0.), 1./1.333)/(4.*max(cv, .15)); vec3 eclat = uSoleilCol*min(ec, 30.)*uDirect*max(dot(N, uSoleilDir), 0.);',
      '  c = mix(dans, ciel, F) + eclat;',
      '  /* l\'eau blanche : là où le calcul dit que l\'eau perd son énergie, étirée dans le sens du courant */',
      '  float raide = uLagon > .5 ? 0. : smoothstep(.45, 1.4, length(g))*smoothstep(.7, 2.4, sp); float col = kwF(vec2(p.y*3.1, 2.)) + .5*(kwB(vec2(p.y*11., 7.)) - .5); float cv2 = clamp(b.x*1.05*(1. - .55*raide) + raide*(.05 + 1.25*col*smoothstep(.0, .09, e.y)), 0., 1.);',
      '  if (uLagon > .5 && b.x > .015) {                                                              /* la mousse d\'une vague : pleine sur le rouleau, puis une dentelle qui se troue et se défait */',
      '   #ifdef LAME', '   vec2 fp = mix(p, vec2(vM.x, vL.w), smoothstep(.2, .6, vL.x));', '   #else', '   vec2 fp = p;', '   #endif',
      '   float px = max(fw.x, fw.y), n1 = kwF(fp*1.7 + vec2(0., uTemps*.12)), c1 = abs(kwB(fp*3.3 + 2.*n1 + vec2(uTemps*.15, 0.)) - .5)*2., c2 = abs(kwB(fp*8.1 + 3.*n1 - vec2(0., uTemps*.2)) - .5)*2., gr = kwB(fp*31.); float lace = 1. - min(1., c1*.75 + c2*.45*(1. - smoothstep(.05, .2, px))); float k = b.x*1.25 + (n1 - .5)*.5; float a = clamp(smoothstep(.98 - k, 1.12 - k*.72, lace*.62 + .30*n1 + .16), 0., 1.)*smoothstep(.015, .12, b.x);',
      '   /* le relief de la mousse : des bouillons, éclairés pour de bon ; les creux restent gris bleu */',
      '   float l1 = 1. - smoothstep(.04, .3, px), l2 = 1. - smoothstep(.008, .06, px); vec2 q1 = fp*vec2(2.2, 2.9) + vec2(0., uTemps*.5), q2 = fp*vec2(7.5, 9.) + vec2(uTemps*.3, uTemps*1.1), ee = vec2(.12, 0.); float h1 = kwF(q1), h2 = kwF(q2); vec2 gd = vec2(kwF(q1 + ee) - h1, kwF(q1 + ee.yx) - h1)*3.2*l1 + vec2(kwF(q2 + ee) - h2, kwF(q2 + ee.yx) - h2)*2.6*l2;',
      '   vec3 bN = N; vec3 e1 = normalize(cross(vec3(0., 0., 1.), bN) + vec3(1e-4)), e2 = cross(bN, e1); vec3 Nm = normalize(bN + vec3(0., .25, 0.) - (e1*gd.x + e2*gd.y)*min(1., b.x*1.3)); float creux = smoothstep(.22, .62, h1*.62 + h2*.38);',
      '   vec3 bl = (uSoleilCol*(max(dot(Nm, uSoleilDir)*.52 + .48, .36)*.84 + .34*pow(max(dot(-V, uSoleilDir), 0.), 2.))*uDirect*mix(vec3(.80, .92, .95), vec3(1., .985, .95), creux) + uCielCol*(.90 + .25*max(Nm.y, 0.))*vec3(.85, .96, 1.))*.3183*(.60 + .44*creux)*1.18; c = mix(c, bl, a*mix(.80, .97, creux)); }',
      '  if (uLagon < .5 && cv2 > .01) { float n = dents(p, e.zw); if (raide > .01) { float ch = vM.y*2.1 + uTemps*3.4, la = p.y + .06*kwB(vec2(vM.y*4., p.y*3.)); float nc = .62*kwF(vec2(la*17., ch)) + .38*kwB(vec2(la*52., ch*2.3 + 5.)); n = mix(n, nc, raide); } float d = smoothstep(1.02 - cv2, 1.38 - cv2*.75, n + .3); vec3 bl = vec3(.88, .92, .94)*(uSoleilCol*max(dot(normalize(vec3(-s.x*.6, 1., -s.y*.6)), uSoleilDir), .06) + uCielCol*.9)*.3183*(.42 + .8*n)*mix(vec3(1.), vec3(.74, .6, .45), uTrouble); c = mix(c, bl, d*.92); }',
      '  c = mix(c, fond, 1. - smoothstep(.0, .02, e.y));',
      ' } else {',
      '  /* vue de dessous : la fenêtre de Snell (tout le ciel dans un cône de 97 degrés), et autour, le miroir du fond */',
      '  vec3 n = normalize(mix(-N, vec3(0., -1., 0.), uCalme)); float cv = max(dot(n, V), .01); float F = fres(cv, 1.333); vec3 T = refract(-V, n, 1.333); vec3 R = reflect(-V, n); if (R.y > -.02) R.y = -.02; float h = uLagon > .5 ? uFondH : max(e.y, .05), t = min(h/-R.y, 9.); vec3 Q = vM + R*t; vec2 uv = ecran(Q); vec3 mir = uFondMoyen*lum*3.1416*exp(-uK*h);',
      '  vec2 bord = smoothstep(vec2(0.), vec2(.08), uv)*smoothstep(vec2(0.), vec2(.08), 1. - uv); float ok = bord.x*bord.y; if (ok > 0.) mir = mix(mir, texture2D(tFond, uv).rgb, ok); mir = mix(mir, uFondMoyen*lum*3.1416*exp(-uK*h), uCalme*.75); vec3 ab = exp(-uKv*t); mir = mir*ab + kwVoile(R, h*.5)*(1. - ab);',
      '  if (F < .999) { ciel = textureLod(tCiel, vec3(-T.x, T.yz), 1.).rgb; float so = pow(max(dot(T, uSoleilDir), 0.), 900.)*14. + pow(max(dot(T, uSoleilDir), 0.), 60.)*.6; ciel += uSoleilCol*so*uDirect; } else ciel = vec3(0.);',
      '  c = mix(ciel*.98, mir, F); if (uLagon > .5) { float n1 = kwF(p*2.1 + vec2(0., uTemps*.3)), n2 = kwF(p*6.3 - vec2(0., uTemps*.5)); float a = smoothstep(.95 - b.x*1.1, 1.25 - b.x*.8, n1*.6 + n2*.5 + .1)*smoothstep(.02, .15, b.x); c = mix(c, vec3(.62, .84, .86)*lum*(.55 + .7*n2), a*.88); } else c = mix(c, vec3(.75, .85, .84)*lum*1.4, clamp(b.x*.8, 0., .75));',
      '  vec3 k = exp(-uKv*dist); float oe = max(uNiveau - cameraPosition.y, 0.); c = c*k + kwVoile(-V, max(.12, oe*(1.2 - .7*abs(V.y))*smoothstep(2., 4., oe)))*(1. - k);',
      ' }',
      ' gl_FragColor = vec4(max(c, vec3(0.)), 1.);', ' #include <tonemapping_fragment>', ' #include <colorspace_fragment>', '}'].join('\n');
    var gE, mE = garder(new T3.ShaderMaterial({ uniforms: UE, vertexShader: VS_EAU, fragmentShader: FS_EAU, side: T3.DoubleSide }));
    if (lagon) { gE = new T3.PlaneGeometry(2, 2, 150, 150); gE.rotateX(-Math.PI / 2); var pe = gE.attributes.position; for (i = 0; i < pe.count; i++) { var a_ = pe.getX(i), b_ = pe.getZ(i); pe.setX(i, Math.sign(a_) * (8 * Math.abs(a_) + 392 * Math.pow(Math.abs(a_), 5))); pe.setZ(i, Math.sign(b_) * (8 * Math.abs(b_) + 392 * Math.pow(Math.abs(b_), 5))); } }
    else { gE = new T3.PlaneGeometry(BOITE.l + 20, BOITE.p, Math.round((BOITE.l + 20) / 0.1), Math.round(BOITE.p / 0.1)); gE.rotateX(-Math.PI / 2); gE.translate(BOITE.x0 + BOITE.l / 2, 0, BOITE.z0 + BOITE.p / 2); }
    garder(gE); var mer = new T3.Mesh(gE, mE); mer.frustumCulled = false; mer.renderOrder = 5; grp.add(mer);
    /* ================= le décor ================= */
    var bancs = [], grimpeurs = [], gGr = null, voies = [], pied = null, pousses = [], ombreux = [];
    function texture(nom, taille, rep) { var X = global.KwFX_TEXTURES, t; if (!X) { t = new T3.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; } else t = X.versTexture(T3, X.generer(nom, { taille: taille, graine: 7 })); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; t.colorSpace = T3.SRGBColorSpace; return garder(t); }
    function maillage(x0, z0, l, p, pas, f, trou) { var g = new T3.PlaneGeometry(l, p, Math.round(l / pas), Math.round(p / pas)), a, x, z; g.rotateX(-Math.PI / 2); g.translate(x0 + l / 2, 0, z0 + p / 2); a = g.attributes.position; for (var n = 0; n < a.count; n++) { x = a.getX(n); z = a.getZ(n); a.setY(n, f(x, z) - (trou && x > trou[0] && x < trou[1] && z > trou[2] && z < trou[3] ? 0.7 : 0)); } g.computeVertexNormals(); return garder(g); }
    function riviere() {
      U.tRoche.value = texture('basalte', 512); U.tGravier.value = texture('galet', 512); U.tVert.value = texture('mousse', 256); U.tSable.value = texture('sable-noir', 256);
      var fin = function (x, z) { return L.sol(x, z) + 0.035 * (bruit(x * 6, z * 6) - 0.5) + 0.02 * (bruit(x * 15, z * 15) - 0.5); };
      var LIT = { cle: 'lit', poreux: 0.9, humide: '.02, .16', couleur: ['{ vec3 kN = normalize(vNormal*mat3(viewMatrix)); float pente = 1. - kN.y; vec2 q = vKw.xz; float n = kwF(q*1.3), n2 = kwB(q*9.); vec3 gv = texture2D(tGravier, q*1.35).rgb*(.55 + .9*dot(texture2D(tGravier, q.yx*.43 + .3).rgb, vec3(.33))); vec3 gri = vec3(dot(gv, vec3(.33))); gv = mix(gri, gv, .4)*vec3(.92, .86, .76); vec3 sa = texture2D(tSable, q*1.7).rgb*1.5 + vec3(.05, .045, .035); vec3 bl = pow(abs(kN), vec3(3.)); bl /= bl.x + bl.y + bl.z; vec3 tx = texture2D(tRoche, vKw.zy*.9).rgb*bl.x + texture2D(tRoche, q*.9).rgb*bl.y + texture2D(tRoche, vKw.xy*.9).rgb*bl.z; float gp = .5*kwB3(vKw*3.1) + .3*kwB3(vKw*9.7 + 2.) + .2*kwB3(vKw*27.); float gf = kwB3(vKw*85.)*.5 + kwB3(vKw*230.)*.5; vec3 ro = mix(vec3(.075, .072, .072), vec3(.185, .165, .145), gp)*(.7 + 2.2*dot(tx, vec3(.33)))*(.78 + .44*gf); { float bu = smoothstep(.8, .88, kwB3(vKw*260.))*(1. - smoothstep(.0005, .002, fwidth(vKw.y) + fwidth(vKw.x))); ro *= (1. - .3*bu)*(.82 + .36*kwB3(vKw*240.)); }',
        ' vec3 c = mix(gv, sa, smoothstep(.52, .66, n)*.75); c = mix(c, ro*(.7 + .6*n2), smoothstep(.16, .42, pente + .12*(n - .5))); float haut = smoothstep(.55, 1.6, -kwProf + .8*(n - .5)); vec3 te = mix(vec3(.05, .042, .024), vec3(.085, .07, .035), n2); vec3 ve = texture2D(tVert, q*.8).rgb; ve = mix(vec3(dot(ve, vec3(.3, .6, .1))), ve, .55)*vec3(.42, .46, .27); ve = mix(ve, vec3(.03, .05, .018)*(.6 + .9*n2), smoothstep(2., 5., -kwProf)*.8); c = mix(c, mix(te, ve, smoothstep(.35, .62, kwF(q*.9 + 3.))), haut*(1. - smoothstep(.45, .8, pente)*.45)); float foret = smoothstep(2.2, 5., -kwProf + 2.*(n - .5)); vec3 fv = mix(vec3(.026, .046, .016), vec3(.085, .125, .042), kwF(q*.8 + vKw.y*.6))*(.6 + .8*kwB3(vKw*2.6)); c = mix(c, mix(fv, ro*1.1, smoothstep(.56, .74, pente + .2*(kwF(q*.35 + 2.) - .5))*.7), foret); float mo = smoothstep(.02, .5, -kwProf)*smoothstep(.5, .7, kwF(q*2.1 + 8.))*(1. - haut)*smoothstep(.15, .5, pente); c = mix(c, ve, mo*.75);',
        ' float al = kwDans*smoothstep(.42, .72, kwF(q*2.1 + 1.)); c = mix(c, vec3(.13, .105, .04)*(.6 + .8*n2), al*.5); diffuseColor.rgb = c; }'].join('\n'), normale: '{ vec2 q = vKw.xz*24.; float a = kwB(q), l = 1. - smoothstep(.004, .03, fwidth(vKw.x) + fwidth(vKw.z)); vec3 g = vec3(kwB(q + vec2(.35, 0.)) - a, 0., kwB(q + vec2(0., .35)) - a); normal = normalize(normal - mat3(viewMatrix)*g*.55*l); float rl = smoothstep(.2, .5, 1. - abs((vNormal*mat3(viewMatrix)).y))*(1. - smoothstep(.003, .02, fwidth(vKw.y) + fwidth(vKw.x))); if (rl > .01) { vec3 w = vKw, e = vec3(.008, 0., 0.); float b0 = kwB3(w*13.) + .5*kwB3(w*37.) + .08*kwB3(w*90.); vec3 h = vec3(kwB3((w + e.xyy)*13.) + .5*kwB3((w + e.xyy)*37.) + .08*kwB3((w + e.xyy)*90.), kwB3((w + e.yxy)*13.) + .5*kwB3((w + e.yxy)*37.) + .08*kwB3((w + e.yxy)*90.), kwB3((w + e.yyx)*13.) + .5*kwB3((w + e.yyx)*37.) + .08*kwB3((w + e.yyx)*90.)); normal = normalize(normal - mat3(viewMatrix)*((h - b0)/.008*.028)*rl); } }' };
      var mL = garder(baigner(new T3.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }), LIT)), sL = new T3.Mesh(maillage(-15, -8, 34, 16, [0.16, 0.1, 0.07][qual], fin), mL); sL.receiveShadow = true; sL.castShadow = true; grp.add(sL);
      var detail = function (x, z) { var c = z - L.axe(x), b = lisse(0.35, 0.6, c) * (1 - lisse(2.5, 2.8, c)) * lisse(-5.2, -4.9, x) * (1 - lisse(-3.1, -2.8, x)); return fin(x, z) - 0.03 * (1 - b) + b * (0.006 + 0.03 * (bruit(x * 7 + 2, z * 5) - 0.5) + 0.012 * (bruit(x * 19, z * 17) - 0.5)); }, sD = new T3.Mesh(maillage(-5.3, 0.6, 2.6, 3.2, [0.05, 0.03, 0.02][qual], detail), mL); sD.receiveShadow = sD.castShadow = true; grp.add(sD);      /* la dalle que grimpent les bichiques, vue de tout près */
      /* la vallée autour : le rempart boisé d'un côté, une terrasse puis un versant de l'autre */
      function coude(x) { var d = Math.max(0, -12.5 - x); return 0.02 * d * d; }                       /* vers l'amont la rivière tourne : le versant ferme la vue, comme au fond d'une vraie ravine */
      function vallee(x, z) { var d, y; z -= coude(x); if (z < -7) { d = -7 - z; y = fin(x, -7) + 0.4 * d + 1.15 * Math.max(0, d - 2) + 5 * (bruit(x * 0.07, z * 0.09) - 0.5) * lisse(2, 14, d) + 2 * (bruit(x * 0.23, z * 0.3) - 0.5) * lisse(1, 6, d); } else if (z > 7) { d = z - 7; y = fin(x, 7) + 0.12 * d + 0.75 * Math.max(0, d - 9) + 4 * (bruit(x * 0.08 + 5, z * 0.09) - 0.5) * lisse(5, 20, d) + 0.8 * (bruit(x * 0.3, z * 0.3) - 0.5) * lisse(0, 4, d); } else y = L.sol(x, z); d = Math.abs(x - 2) - 20; if (d > 0) y += (Math.abs(z) > 5 ? 0.35 : 0) * d; return y; }
      var sV2 = new T3.Mesh(maillage(-58, -62, 120, 124, [2, 1.3, 1][qual], vallee, [-14.5, 18.5, -7.6, 7.6]), mL); sV2.receiveShadow = true; grp.add(sV2);
      /* les pierres */
      var li = [[], [], [], [], [], []], lo = [[], [], [], [], [], []], bl = [[], [], [], []], n = [1500, 3600, 6000][qual], f, x, z, r, y, t, w, u; for (f = 0; f < n; f++) { x = -13 + 30 * rd(); u = rd() * 2 - 1; w = L.demi(x); z = L.axe(x) + u * (w + 1.6); r = 0.022 * Math.exp(1.75 * Math.sqrt(-2 * Math.log(1 - rd() * 0.995)) * 0.52); if (r > 0.17) r = 0.17; if (x > L.seuil - 0.3 && x < L.seuil + 1.1 && r > 0.03) { if (rd() < 0.85) continue; } y = L.sol(x, z); if (Math.abs(L.sol(x + 0.15, z) - y) > 0.14 || Math.abs(L.sol(x, z + 0.15) - y) > 0.16) continue; for (k = 0, t = false; k < L.blocs.length; k++) if (Math.hypot(L.blocs[k].x - x, L.blocs[k].z - z) < L.blocs[k].r * 0.85) { t = true; break; } if (t) continue;
        t = teinte(rd); u = { x: x, y: y + r * (0.12 + 0.25 * rd()), z: z, s: r, rx: (rd() - 0.5) * 0.7, ry: rd() * PI2, rz: (rd() - 0.5) * 0.7, c: t }; (r > 0.05 && Math.hypot(x + 0.5, z) < [3, 5, 8][qual] ? li : lo)[Math.floor(rd() * 6)].push(u); }
      var mP = matPierre(); for (f = 0; f < 6; f++) { semer('galet' + f, li[f], mP); semer('galet' + f + '_loin', lo[f], mP, false); } L.blocs.forEach(function (b) { bl[b.forme].push({ x: b.x, y: b.y - b.h * 0.12, z: b.z, sx: b.r * 1.02, sy: b.h * 1.12, sz: b.r * 1.02, ry: b.tour, c: teinte(rd, true) }); }); for (f = 0; f < 4; f++) semer('bloc' + f, bl[f], mP);
      /* la berge : songes les pieds dans l'eau, fougères, herbes, fougères arborescentes, buissons du sous-bois */
      var s0 = [[], []], fo = [[], []], he = [], fa = [], bu = [], FE = { cle: 'feuille', sec: true, lumiere: 'irradiance += directionalLights[0].color*.16*vec3(.75, 1., .35)*max(dot(-normal, directLight.direction), 0.);' }, g, d; function cote(sens, ec) { x = -12 + 27 * rd(); w = L.axe(x) + sens * (L.demi(x) + ec); return { x: x, y: L.sol(x, w), z: w, ry: rd() * PI2 }; }
      function sec(a) { return !C || C.lire(C.h, a.x, a.z) < 0.05; }
      for (f = 0; f < 26; f++) { g = cote(rd() < 0.65 ? -1 : 1, 0.35 + 0.7 * rd()); if (g.x > -6.5 && g.x < -2 || !sec(g)) continue; g.s = 0.55 + 0.45 * rd(); s0[f % 2].push(g); } for (f = 0; f < 70; f++) { g = cote(rd() < 0.62 ? -1 : 1, 0.7 + 1.9 * rd()); if (!sec(g)) continue; g.s = 0.6 + 0.6 * rd(); fo[f % 2].push(g); } for (f = 0; f < 150; f++) { g = cote(rd() < 0.35 ? -1 : 1, 0.9 + 2 * rd()); if (!sec(g)) continue; g.s = 0.35 + 0.5 * rd(); he.push(g); }
      for (f = 0; f < 13; f++) { d = rd(); x = -16 + 34 * rd(); z = f % 4 === 3 ? 8.4 + 4 * d : -6.9 - 5 * d; fa.push({ x: x, y: vallee(x, z) - 0.1, z: z, s: 0.75 + 0.55 * rd(), ry: rd() * PI2 }); }
      for (f = 0; f < [420, 900, 1500][qual]; f++) { x = -40 + 84 * rd(); d = rd(); z = rd() < 0.6 ? -7.4 - 30 * d * d : 8 + 28 * d * d; if (rd() < 0.42) { x = rd() < 0.78 ? -(12 + 24 * Math.pow(rd(), 0.8)) : 21 + 13 * rd(); z = -9 + 18 * rd(); if (Math.abs(x) < 18 && Math.abs(z) < 4.6) z = z < 0 ? z - 4.6 : z + 4.6; } z += coude(x); t = 0.8 + 0.5 * rd(); bu.push({ x: x, y: vallee(x, z) - 0.15, z: z, s: (0.9 + 1.7 * rd()) * (0.75 + 0.05 * Math.abs(z)), ry: rd() * PI2, c: [1.05 * t, 1.0 * t * (0.9 + 0.2 * rd()), 0.55 * t] }); }
      for (f = 0; f < 2; f++) { semer('songe' + f, s0[f], matDe('songe' + f, FE, { roughness: 0.42 })); semer('songe' + f + '_tige', s0[f], matDe('songe' + f + '_tige', { cle: 'nu', sec: true })); semer('fougere' + f, fo[f], matDe('fougere' + f, FE)); } semer('touffe', he, matDe('touffe', FE), false); semer('buisson', bu, matDe('buisson', FE), false);
      ['fanjan', 'fanjan_1', 'fanjan_2'].forEach(function (nm) { if (modeles[nm]) semer(nm, fa, matDe(nm, FE)); }); for (nm_ in modeles) if (/^fanjan/.test(nm_) && !/^fanjan(_1|_2)?$/.test(nm_)) semer(nm_, fa, matDe(nm_, FE)); var nm_;
      /* les feuilles mortes que le courant emporte */
      for (f = 0; f < 9; f++) pousses.push({ x: -8 + 20 * rd(), z: (rd() - 0.5) * 3, a: rd() * 6, s: 0.1 + 0.07 * rd(), t: rd() * 5 }); if (modeles.feuille) { pousses.mesh = new T3.InstancedMesh(modeles.feuille.geometry, matDe('feuille', { cle: 'nu', sec: true }), pousses.length); pousses.mesh.frustumCulled = false; pousses.mesh.castShadow = true; grp.add(pousses.mesh); }
      /* les bichiques : du radier au pied de la cascade par la rive, puis sur la dalle mouillée */
      pied = [-2.95, L.axe(-2.95) + 1.45, 0.38]; route(); bancs.push(bancDessine(banc({ espece: 'bichique', nombre: [260, 560, 950][qual], depart: [0.8, 1.55, 1.1], retour: [4.6, 2.9, 0.6], flux: M.flux, fond: M.fond, surface: M.surface, arrivee: pied, route: { vers: function (a, b) { return chem.vers(a, b); } }, graine: 5 }), 'bichique', 1.6));
      for (f = 0; f < 7; f++) { var c0 = 0.95 + f * 0.17, pt = [], x1 = -3.0, z1, lg = 0, py; for (z1 = L.axe(-4) + c0; x1 > -5.0; x1 -= 0.02) { y = detail(x1, z1); if (pt.length) { py = pt[pt.length - 1]; lg += Math.hypot(x1 - py[0], y - py[1]); } pt.push([x1, y, z1, lg]); } voies.push(pt); } ligne();
      for (f = 0; f < [70, 130, 220][qual]; f++) { var G_ = grimpeur(f % 6 === 5 ? 'acutipinnis' : 'lagocephalus', f + 3); G_.voie = f % 2 ? 2 + f % 3 : f % 7; G_.dz = (rd() - 0.5) * 0.2; G_.base = 0; G_.poser(rd() * 1.25); G_.lg = (f % 6 === 5 ? 0.02 : 0.031) * (0.9 + 0.2 * rd()); G_.ph = rd() * 6; grimpeurs.push(G_); }
      var gg = modeles.bichique.geometry.clone(); garder(gg); gGr = new T3.InstancedMesh(gg, matDe('bichique', NAGE, { roughness: 0.34, side: T3.DoubleSide }), grimpeurs.length); gGr.at = new T3.InstancedBufferAttribute(new Float32Array(grimpeurs.length * 4), 4); gg.setAttribute('iNage', gGr.at); gGr.frustumCulled = false; gGr.castShadow = true; grp.add(gGr);
    }
    function teinte(r, bloc) { var t = r(), v = bloc ? 0.75 + 0.45 * r() : 0.6 + 0.95 * r(); return t < 0.55 ? [0.95 * v, 0.98 * v, 1.04 * v] : t < 0.75 ? [1.15 * v, 0.98 * v, 0.86 * v] : t < 0.86 ? [1.4 * v, 0.92 * v, 0.74 * v] : t < 0.95 ? [0.55 * v, 0.56 * v, 0.6 * v] : [1.0 * v, 1.08 * v, 0.84 * v]; }
    function matPierre() { return F_.pierre || (F_.pierre = garder(baigner(new T3.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), PIERRE))); }
    function ligne() { voies.forEach(function (v) { var n = C.sonde(-2.9, v[0][2]).niveau, a = 0; while (a < v.length - 1 && v[a][1] < n - 0.02) a++; v.base = v[a][3]; }); }                /* où la dalle sort du bassin : c'est là que la grimpe commence */
    var chem = null; function route() { chem = chemin(C, pied[0], pied[1], 0.45); chem.q = C.debitActuel(); }
    function lagon_() {
      U.tRoche.value = texture('corail-mort', 512); U.tGravier.value = texture('sable-clair', 512); U.tVert.value = texture('herbier', 256); U.tSable.value = texture('sable-blanc', 512); if (o.terrain) return;
      var SA = { cle: 'sable', poreux: 0.5, couleur: '{ vec2 q = vKw.xz; float n = kwF(q*.7), g = kwB(q*60.); vec3 c = texture2D(tSable, q*.9).rgb*.6 + texture2D(tGravier, q*.33 + .2).rgb*.42; c *= vec3(.98, .93, .82)*(.86 + .22*n + .1*(g - .5)); c = mix(c, vec3(.34, .29, .2), smoothstep(.6, .8, kwF(q*.5 + 6.))*.4); diffuseColor.rgb = c; }', normale: '{ vec2 q = vKw.xz; float w = sin(q.x*11. + 8.4*kwB(q*.5) + q.y*2.1), l = 1. - smoothstep(.01, .08, fwidth(q.x) + fwidth(q.y)); vec2 e = vec2(.02, 0.); float a = kwB(q*38.); vec3 g = vec3(cos(q.x*11. + 8.4*kwB(q*.5) + q.y*2.1)*.2 + (kwB(q*38. + vec2(.4, 0.)) - a)*.5, 0., (kwB(q*38. + vec2(0., .4)) - a)*.5); normal = normalize(normal - mat3(viewMatrix)*g*l*.8); }' };
      var mS = garder(baigner(new T3.MeshStandardMaterial({ roughness: 0.95 }), SA)), s1 = new T3.Mesh(maillage(-14, -14, 28, 28, [0.2, 0.12, 0.08][qual], L.sol), mS), s2 = new T3.Mesh(maillage(-400, -400, 800, 800, 10, function (x, z) { var d = Math.hypot(x, z); return L.sol(x, z) - 0.02 * Math.max(0, Math.min(d - 14, 60)); }, [-13.5, 13.5, -13.5, 13.5]), mS); s1.receiveShadow = s2.receiveShadow = true; var rid = new T3.Mesh(garder(new T3.CylinderGeometry(330, 330, 30, 48, 1, true)), garder(baigner(new T3.MeshStandardMaterial({ color: 0x8a8468, side: T3.BackSide }), { cle: 'nu', sec: true }))); rid.position.y = -14.94; grp.add(s1, s2, rid);
      var CO = { cle: 'corail', sec: true, couleur: '{ float g = kwB3(vKwLoc*150.), g2 = kwB3(vKwLoc*17.); diffuseColor.rgb *= (.74 + .4*g2)*(1. - .28*smoothstep(.55, .75, g)*(1. - smoothstep(.0005, .003, fwidth(vKwLoc.x)))); }' }, l = {}, f, a, x, z, r, t; L.colonies.forEach(function (c) { t = c.r / (c.type === 'porites' ? 1 : c.type === 'pocillopora' ? 0.2 : 0.62); a = { x: c.x, y: c.y - 0.02, z: c.z, s: t, ry: c.tour, c: [0.8 + 0.4 * rd(), 0.8 + 0.4 * rd(), 0.8 + 0.4 * rd()] }; var nm = c.type === 'acropora0' && Math.hypot(c.x, c.z) > [3, 5, 9][qual] ? 'acropora0_loin' : c.type; (l[nm] || (l[nm] = [])).push(a); });
      for (t in l) semer(t, l[t], matDe(t, CO, { roughness: 0.85 })); var de = [[], [], []], ou = [], ho = []; for (f = 0; f < [90, 200, 360][qual]; f++) { a = rd() * PI2; r = 13 * Math.sqrt(rd()); x = Math.cos(a) * r; z = Math.sin(a) * r; if (bruit(x * 0.5 + 2, z * 0.5) < 0.45) continue; de[f % 3].push({ x: x, y: L.sol(x, z) + 0.006, z: z, s: 0.05 + 0.09 * rd(), ry: rd() * PI2, rx: (rd() - 0.5) * 0.4, c: [0.75 + 0.4 * rd(), 0.72 + 0.4 * rd(), 0.6 + 0.4 * rd()] }); } de.forEach(function (d, n) { semer('debris' + n, d, matDe('debris' + n, CO, { roughness: 0.95 })); });
      L.colonies.forEach(function (c, n) { if (c.type === 'porites') for (var q = 0; q < 3; q++) { a = rd() * PI2; ou.push({ x: c.x + Math.cos(a) * c.r * 1.02, y: L.sol(c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r) + 0.03, z: c.z + Math.sin(a) * c.r * 1.02, s: 0.075 + 0.03 * rd(), ry: a }); } }); for (f = 0; f < 22; f++) { a = rd() * PI2; r = 1.6 + 10 * rd(); x = Math.cos(a) * r; z = Math.sin(a) * r; ho.push({ x: x, y: L.sol(x, z) - 0.012, z: z, s: 0.2 + 0.1 * rd(), ry: rd() * PI2 }); } semer('oursin', ou, matDe('oursin', CO)); semer('holothurie', ho, matDe('holothurie', CO));
      var dem = L.colonies.filter(function (c) { return /acropora|pocillo/.test(c.type); }).slice(0, 7).map(function (c) { return [c.x, c.z, c.r * 0.9, c.y + c.r * 0.85 + 0.08]; }), calme = function (r_) { r_[0] = r_[1] = 0; return r_; }, nul = [0, 0], su = function () { return -0.03; };
      bancs.push(bancDessine(banc({ espece: 'demoiselle', nombre: [26, 42, 64][qual], maisons: dem, fond: L.sol, surface: su, flux: function () { return calme(nul); }, graine: 9 }), 'demoiselle', 2.4));
      bancs.push(bancDessine(banc({ espece: 'capucin', nombre: [70, 130, 210][qual], depart: [1.6, 1.6, 0.9], but: [0.4, 0.9, 2.6], fond: L.fond, surface: su, flux: function () { return calme(nul); }, graine: 4 }), 'capucin', 2.4)); bancs.push(bancDessine(banc({ espece: 'bagnard', nombre: [10, 16, 26][qual], depart: [-1.6, 1.2, 0.8], but: [-0.6, -0.4, 2.1], fond: L.fond, surface: su, flux: function () { return calme(nul); }, graine: 14 }), 'bagnard', 2.4));
    }
    /* les particules en suspension : elles donnent l'échelle et montrent le courant quand on est sous l'eau */
    var np = [120, 260, 420][qual], pp = new Float32Array(np * 3), gP = garder(new T3.BufferGeometry()), CUBE = 1.6; for (i = 0; i < np * 3; i++) pp[i] = rd() * CUBE; gP.setAttribute('position', new T3.BufferAttribute(pp, 3)); var mPt = garder(new T3.ShaderMaterial({ uniforms: Object.assign({ uDecal: { value: new T3.Vector3() }, uTaille: { value: 3 } }, U), transparent: true, depthWrite: false, vertexShader: EAU_GLSL + '\nuniform vec3 uDecal; uniform float uTaille; varying float vA; void main(){ vec3 P = mod(position - uDecal - cameraPosition, ' + CUBE.toFixed(1) + ') - ' + (CUBE / 2).toFixed(2) + ' + cameraPosition; float d = length(P - cameraPosition); vA = smoothstep(.8, .5, d)*smoothstep(.06, .16, d)*step(P.y, kwE(P.xz).x - .01); vec4 m = viewMatrix*vec4(P, 1.); gl_Position = projectionMatrix*m; gl_PointSize = uTaille*(.35 + fract(position.x*37.))/max(-m.z, .08); }', fragmentShader: EAU_GLSL + '\nvarying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || vA < .02) discard; gl_FragColor = vec4((uSoleilCol*.5 + uCielCol)*.3183*vec3(.8, .85, .75), vA*.3*smoothstep(.5, .1, d)); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }'.replace('; #include', ';\n #include') })), pts = new T3.Points(gP, mPt), derive = [0, 0, 0]; pts.frustumCulled = false; pts.renderOrder = 7; pts.visible = false; grp.add(pts);
    /* ================= la vie de l'image ================= */
    var camP = new T3.PerspectiveCamera(), LARGE = 1.24, rFond = null, cube = garder(new T3.WebGLCubeRenderTarget([64, 128, 256][qual], { type: T3.HalfFloatType, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter })), camCube = new T3.CubeCamera(0.3, 900, cube), envFait = false, tEtat = 0, idR = 0, images = 0, sousLeau = false; UE.tCiel.value = cube.texture;
    function passe(nom, debut) { if (o.passe) o.passe(nom, debut, sousLeau); }                       /* o.passe : le décor d'un autre module se met à l'abri pendant les dessins préparatoires */
    function cible() { var v = new T3.Vector2(); r3.getDrawingBufferSize(v); var eb = o.terrain && sousLeau ? EB * 0.5 : EB, w = Math.max(64, Math.round(v.x * eb * 1.12)), h = Math.max(64, Math.round(v.y * eb * 1.12)); if (rFond && rFond.width === w && rFond.height === h) return; if (rFond) { rFond.depthTexture.dispose(); rFond.dispose(); } rFond = new T3.WebGLRenderTarget(w, h, { type: T3.HalfFloatType, depthTexture: new T3.DepthTexture(w, h, T3.UnsignedIntType) }); UE.tFond.value = rFond.texture; UE.tProf.value = rFond.depthTexture; }
    function environnement() { var v = [mer.visible, pts.visible]; mer.visible = pts.visible = false; bancs.forEach(function (b) { b.mailles[0].m.visible = b.mailles[1].m.visible = false; }); U.uPasse.value = 1; passe('ciel', true); camCube.position.set(lagon ? 0 : 0.5, (lagon ? 0 : 0.35) + 0.45, 0); sc.add(camCube); var ac = r3.autoClear; r3.autoClear = true; camCube.update(r3, sc); r3.autoClear = ac; sc.remove(camCube); passe('ciel', false); U.uPasse.value = 0; mer.visible = v[0]; pts.visible = v[1]; bancs.forEach(function (b) { b.mailles[0].m.visible = b.mailles[1].m.visible = true; }); envFait = true; return A; }
    function eau() { var K = extinction(lagon ? { eau: 'lagon' } : { eau: 'riviere', nfu: nfu }), t = lagon ? 0 : borne(nfu / 60, 0, 1), c = lagon ? [0.03, 0.215, 0.25] : [mel(0.028, 0.36, t), mel(0.058, 0.235, t), mel(0.052, 0.115, t)]; if (o.eau) { K = o.eau.absorbe || K; c = o.eau.couleur || c; } if (o.clarte) K = K.map(function (x) { return x / o.clarte; }); U.uTrouble.value = t; U.uK.value.set(K[0], K[1], K[2]); U.uKv.value.set(K[0], K[1], K[2]); if (lagon) U.uKv.value.multiplyScalar(0.5);                    /* sur le trajet du regard, une bonne part de la lumière déviée reste dans l'axe */ U.uDiffus.value.set(c[0], c[1], c[2]); return K; }
    function maj(dt) {
      dt = Math.min(dt || 0, 0.1); temps += dt; U.uTemps.value = temps; var c, n, x, y, z, b, s, a;
      if (C) { if (dt) C.avancer(dt, [5, 8, 14][qual]); nfu += (turbidite(C.debitVise()) - nfu) * Math.min(1, dt / 4); if (dt || !tEtat) verser(); tEtat = 1; if (chem && Math.abs(Math.log(C.debitActuel() / chem.q)) > 0.25) route(); eau(); }
      if (o.terrain) U.uFondH.value = borne(-L.sol(cam.position.x, cam.position.z), 0.25, o.eau ? 9 : 4);
      bancs.forEach(function (d) { if (dt) { d.banc.maj(dt); if (dt > 0.05) d.banc.maj(dt - 0.05); } poserBanc(d); });
      if (gGr) { gGr.visible = C.debitActuel() < 4.5; if (images % 90 === 0) ligne(); for (n = 0; n < grimpeurs.length; n++) { c = grimpeurs[n]; if (dt) c.maj(dt * (o.montee || 1)); s = voies[c.voie]; y = s.base + c.hauteur(); b = s[s.length - 1][3]; if (y > b - 0.3) { c.poser(0); y = s.base; } for (a = 1; a < s.length - 1 && s[a][3] < y; a++); x = s[a]; z = s[a - 1]; var f = (y - z[3]) / Math.max(1e-5, x[3] - z[3]), px = z[0] + (x[0] - z[0]) * f, py = z[1] + (x[1] - z[1]) * f, q0 = s[Math.max(0, a - 2)], q1 = s[Math.min(s.length - 1, a + 2)], tx = q1[0] - q0[0], ty = q1[1] - q0[1], tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl; var nx = -ty * -1, ny = tx * -1; if (ny < 0) { nx = -nx; ny = -ny; } if (nx < 0) { nx = -nx; ny = -ny; if (ny < 0) { ny = -ny; } } f = c.lg; if (c.bouge() && dt) c.ph += dt * (c.voie === 9 ? 1 : 16);
            mm[0] = tx * f; mm[1] = ty * f; mm[2] = 0; mm[4] = nx * f; mm[5] = ny * f; mm[6] = 0; mm[8] = 0; mm[9] = 0; mm[10] = (tx * ny - ty * nx) * f; mm[12] = px + nx * f * 0.075; mm[13] = py + ny * f * 0.075; mm[14] = x[2] + c.dz; mm[15] = 1; gGr.instanceMatrix.array.set(mm, n * 16); gGr.at.array[n * 4] = c.ph; gGr.at.array[n * 4 + 1] = c.bouge() ? 0.75 : 0.12; gGr.at.array[n * 4 + 2] = 0.05 * Math.sin(n); } gGr.instanceMatrix.needsUpdate = gGr.at.needsUpdate = true; }
      if (pousses.mesh) { var q = new T3.Quaternion(), e = new T3.Euler(), P = new T3.Vector3(), S = new T3.Vector3(), Mx = new T3.Matrix4(); pousses.forEach(function (l, i) { var w = C.sonde(l.x, l.z); if (dt) { l.x += w.u * dt * 0.9; l.z += w.v * dt * 0.9; l.a += dt * (0.2 + w.v * 0.8); } if (l.x > 13.5 || w.h < 0.03 || Math.abs(l.z) > 6) { l.x = -9.5; l.z = L.axe(-9.5) + (Math.sin(i * 7 + temps) * 1.6); } e.set(0.06 * Math.sin(temps * 2 + i), l.a, 0.06 * Math.cos(temps * 1.7 + i)); q.setFromEuler(e); P.set(l.x, w.niveau + 0.004, l.z); S.setScalar(l.s); Mx.compose(P, q, S); pousses.mesh.setMatrixAt(i, Mx); }); pousses.mesh.instanceMatrix.needsUpdate = true; }
      s = C ? C.sonde(cam.position.x, cam.position.z) : { u: 0.03, v: 0.02, niveau: 0 }; derive[0] += (s.u || 0) * dt * 0.5; derive[1] += 0.006 * dt; derive[2] += (s.v || 0) * dt * 0.5; mPt.uniforms.uDecal.value.set(-derive[0], -derive[1], -derive[2]);
      return A;
    }
    /* à appeler juste avant de dessiner : les vaguelettes, les caustiques, puis la scène sans l'eau (ce que l'eau laissera voir) */
    function preparer() {
      var rt = r3.getRenderTarget(), ac = r3.autoClear, cc = new T3.Color(), ca = r3.getClearAlpha(), n; r3.getClearColor(cc); cible();
      r3.autoClear = true; r3.setRenderTarget(rVagues); r3.render(sV, petite); r3.setClearColor(0x000000, 0); r3.setRenderTarget(rCaus); r3.clear(true, false, false); r3.autoClear = false; for (n = 0; n < 4; n++) { mC.uniforms.uD.value = PROFS[n]; mC.uniforms.uC.value.set(n === 0 ? 1 : 0, n === 1 ? 1 : 0, n === 2 ? 1 : 0, n === 3 ? 1 : 0); r3.render(sC, petite); }
      r3.autoClear = true; r3.setClearColor(cc, ca); if (!envFait) environnement();
      cam.updateMatrixWorld(); U.uSoleilVue.value.copy(U.uSoleilEau.value).transformDirection(cam.matrixWorldInverse); camP.near = cam.near; camP.far = cam.far; camP.matrixAutoUpdate = false; camP.matrix.copy(cam.matrixWorld); camP.matrixWorld.copy(cam.matrixWorld); camP.matrixWorldInverse.copy(cam.matrixWorldInverse); camP.matrixWorldNeedsUpdate = false; camP.projectionMatrix.copy(cam.projectionMatrix); camP.projectionMatrix.elements[0] /= LARGE; camP.projectionMatrix.elements[5] /= LARGE; camP.projectionMatrixInverse.copy(camP.projectionMatrix).invert(); UE.uPV.value.multiplyMatrices(camP.projectionMatrix, cam.matrixWorldInverse); UE.uIPV.value.copy(UE.uPV.value).invert();      /* un champ un peu plus large que l'écran : la réfraction trouve de quoi lire au bord */
      var cx = cam.position.x, cz = cam.position.z, nv = C ? (C.lire(C.h, cx, cz) > 0.02 ? C.sonde(cx, cz).niveau : -99) : U.uNiveau.value + (lamesDe ? lamesDe(cx, cz) : 0); sousLeau = cam.position.y < nv && (!C || C.lire(C.h, cx, cz) > 0.12);                /* un film d'eau sur une paroi n'est pas de l'eau où l'on plonge */ pts.visible = false; mPt.uniforms.uTaille.value = r3.getDrawingBufferSize(new T3.Vector2()).y * 0.0035;
      mer.visible = false; U.uPasse.value = 1; r3.shadowMap.autoUpdate = images % (qual > 1 ? 1 : 2) === 0 || images < 4; r3.setRenderTarget(rFond); passe('fond', true); r3.render(sc, camP); passe('fond', false); U.uPasse.value = 0; mer.visible = true; pts.visible = sousLeau || cam.position.y < nv + 0.12; r3.setRenderTarget(rt); r3.autoClear = ac; r3.shadowMap.autoUpdate = false; images++; return A;            /* la carte d'ombres vient d'être faite : le vrai dessin s'en ressert */
    }
    function lumiere(l) { var d = l.direction, m = Math.hypot(d[0], d[1], d[2]) || 1; U.uSoleilDir.value.set(d[0] / m, d[1] / m, d[2] / m); var e = refracter([-d[0] / m, -d[1] / m, -d[2] / m], [0, 1, 0], 1 / N_EAU); if (e) U.uSoleilEau.value.set(-e[0], -e[1], -e[2]).normalize(); U.uSoleilCol.value.set(l.couleur[0], l.couleur[1], l.couleur[2]); if (l.ciel) U.uCielCol.value.set(l.ciel[0], l.ciel[1], l.ciel[2]); U.uDirect.value = l.direct == null ? 1 : borne(l.direct, 0, 1); envFait = false; return A; }
    var A = { groupe: grp, eau: mer, lieu: lagon ? 'lagon' : 'riviere', lit: L, courant: C, milieu: M, bancs: bancs.map ? bancs : [], reglages: U, grimpeurs: grimpeurs, pied: null, qualite: qual, maj: maj, preparer: preparer, lumiere: lumiere, environnement: environnement, eauDe: eau, baigner: baigner, texture: texture, NIV: NIV, particules: pts,
      debit: function (q, brusque) { if (!C) return A; if (brusque) { if (!(o.etats && charger(q))) C.debit(q, true); nfu = turbidite(q); route(); } else C.debit(q); return A; },
      vent: function (v) { vent = Math.max(0, +v || 0); if (lagon) ondes(); return A; }, montee: function (v) { o.montee = v; return A; }, clarte: function (v) { o.clarte = v; eau(); return A; },
      /* les vagues d'un autre module : { texture (niveau, mousse), demi (demi-largeur), z0, long, creux: [de, à] (la mer plate s'efface là où l'autre module dessine sa peau), niveau(x, z) }. peau() : la matière de l'eau pour une forme de vague */
      lames: function (l) { if (!lagon) return A; if (!l) { U.uLames.value.set(0, 0, 0, 0); U.uLamesZ.value.set(1e6, 1e6); lamesDe = null; U.tEau.value = null; return A; } U.tEau.value = l.texture; U.uLames.value.set(l.demi, l.z0, 1 / l.long, 0); if (l.creux) U.uLamesZ.value.set(l.creux[0], l.creux[1]); lamesDe = l.niveau || null; return A; },
      /* la marée (lagon seulement) : toute la nappe monte ou descend de h mètres. houler(k) : la houle du large, k fois celle de départ */
      maree: function (h) { if (lagon) U.uNiveau.value = +h || 0; return A; },
      houler: function (k) { if (!lagon) return A; if (!hou0) hou0 = U.uHoule.value.map(function (w) { return w.z; }); U.uHoule.value.forEach(function (w, n) { w.z = hou0[n] * k; }); return A; },
      peau: function (p) { var u = {}, k; for (k in UE) u[k] = UE[k]; for (k in p.uniforms || {}) u[k] = p.uniforms[k]; return garder(new T3.ShaderMaterial({ defines: { LAME: 1 }, uniforms: u, vertexShader: EAU_GLSL + '\n' + p.vertex, fragmentShader: FS_EAU, side: T3.DoubleSide })); },
      toucher: function (x, z, f) { U.uRonds.value[idR].set(x, z, temps, f || 1); idR = (idR + 1) % 6; var n = 0; bancs.forEach(function (d) { n += d.banc.effrayer(x, z, (f || 1) * d.banc.fiche.peur); }); return n; },
      niveau: function (x, z) { if (C) return C.lire(C.h, x, z) > 0.01 ? C.sonde(x, z).niveau : null; var s = 0; U.uHoule.value.forEach(function (w) { s += w.z * Math.sin(w.x * x + w.y * z - w.w * temps); }); s += U.uNiveau.value; return lamesDe ? s + lamesDe(x, z) : s; }, fond: function (x, z) { return L.fond(x, z); }, extinction: function () { var u = U.uK.value; return [u.x, u.y, u.z]; }, turbidite: function () { return lagon ? 0 : nfu; }, sousLeau: function () { return sousLeau; },
      etat: function () { return { actif: true, version: VERSION, lieu: A.lieu, qualite: qual, images: images, temps: temps, sousLeau: sousLeau, nfu: lagon ? null : nfu, debit: C ? C.debitActuel() : null, bancs: bancs.map(function (d) { return Object.assign({ espece: d.banc.espece, pres: d.mailles[0].m.count, loin: d.mailles[1].m.count }, d.banc.mesure()); }), grimpeurs: grimpeurs.length }; },
      liberer: function () { r3.shadowMap.autoUpdate = true; sc.remove(grp); grp.traverse(function (x) { if (x.isInstancedMesh) x.dispose(); }); libere.forEach(function (x) { if (x && x.dispose) x.dispose(); }); if (rFond) rFond.dispose(); } };
    lireModeles(o.modeles); eau(); if (lagon) lagon_(); else riviere(); A.pied = pied; A.voies = voies; if (lagon) UE.uFondMoyen.value.set(0.42, 0.38, 0.28); maj(0); return A;
  }

  var SAVOIR = {
    sujet: 'eau vive : rivière claire, lagon, alevins et bichiques', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-eau-vive.js',
    resume: 'Un tronçon de rivière et un coin de lagon calculés : courant de Saint-Venant, turbidité selon le débit, lumière absorbée couleur par couleur, caustiques par rayons déviés, bancs de petits poissons et bichiques qui grimpent la cascade à la vitesse mesurée à La Réunion. Rendu three.js avec vraie réfraction, fenêtre de Snell et vue mi-air mi-eau.',
    quand: ['rivière, bassin, radier ou cascade à voir de près', 'lagon vu de dessus ou de dessous', 'montée des bichiques', 'banc de petits poissons', 'crue qui trouble l\'eau', 'vue sous l\'eau ou à fleur d\'eau'],
    regles: [
      'L\'eau claire se voit par ce qu\'il y a dessous : galets, sable et poissons d\'abord, reflet et éclat ensuite. Une eau peinte en bleu n\'est pas claire.',
      'La lumière baisse avec la profondeur, le rouge en premier. Dans le lagon de l\'Ouest, il reste 67 % de la lumière à un mètre.',
      'Les caustiques viennent des vaguelettes : fines près du bord, larges et nettes à un mètre, floues plus bas. Pas de soleil direct, pas de caustiques.',
      'Sous l\'eau, tout le ciel tient dans un cône de 97 degrés ; autour, la surface fait miroir.',
      'Une rivière de l\'île a des galets et des blocs de basalte, un radier, un bassin, un seuil. L\'eau blanchit là où elle perd son énergie, pas partout.',
      'En crue l\'eau devient brune et on n\'y voit plus à quelques centimètres : dire qu\'on sort du lit de la rivière dès que l\'eau se trouble ou monte.',
      'Les bichiques arrivent de la mer et remontent par les bords et derrière les blocs. Ils grimpent les cascades avec leur ventouse, lentement : environ 3 millimètres par seconde, repos compris.',
      'Sicyopterus lagocephalus avance pas à pas, Cotylopus acutipinnis par coups de queue et longs repos. Ne pas les confondre.',
      'Capucins nains : pêche traditionnelle réglementée. Donner la règle en cours, jamais une astuce pour la contourner.',
      'Le corail ne se touche pas et ne se piétine pas. Dans un jeu, le joueur nage au-dessus.',
      'Un banc fuit l\'ombre et le bruit ; la peur gagne de proche en proche, puis il se regroupe.',
      'WebGLRenderer seulement. Une seule eau par scène ; ne pas l\'empiler avec KwFX Houle, KwFX TSL ni fx.eauClaire. Avec KwFX Chaîne : sol: false, et pas de reflets d\'écran.',
      'Appeler A.preparer() juste avant le dessin, dans la même image : la scène est d\'abord dessinée sans l\'eau, puis vue à travers.',
      'Pas de son dans le module : le jeu joue ses bruitages d\'eau (sonothèque du Directeur ou ElevenLabs, jamais de voix).'
    ],
    sources: [
      'Grimpe des bichiques : mesures sur des juvéniles de la rivière Saint-Étienne (avril 2015), « Functional Diversity of Evolutionary Novelties », Integrative Organismal Biology, 2019.',
      'Tailles à l\'entrée en rivière et zones des cours d\'eau : thèse de Nils Teichert, 2012 (S. lagocephalus 26,5 à 37 mm, C. acutipinnis 17 à 23 mm ; cours moyen : 30 à 75 cm/s, pente sous 10 %).',
      'Durée de la vie en mer : Hoareau et al., 2007 (199 jours en moyenne pour S. lagocephalus, 101 pour C. acutipinnis).',
      'Rampes et pentes : « Étude sur les capacités de franchissement des cabots bouches-rondes », Bulletin français de la pêche et de la pisciculture, 2002 (58 % de réussite à 50 degrés, 45 % à 70, 20 % à la verticale).',
      'Rivière Langevin : module de 1,83 m3/s (suivi EDF et Ocea Consult\'), transport solide au-delà de 44 m3/s (étude ENSEEIHT, 1998).',
      'Lumière du lagon : 67 % à un mètre dans l\'arrière-récif de Saint-Gilles (Bouchon, 1978, repris dans une thèse de l\'université de La Réunion, 2006) ; profondeur d\'eau sous 1,50 m (Faure, 1982).',
      'Capucins nains : fiche 2026 de la direction de la mer Sud océan Indien (1er février au 30 avril, 5 h à 9 h, du mercredi au dimanche hors jours fériés, carte obligatoire).',
      'Demoiselle à trois bandes : Dascyllus abudafur dans l\'océan Indien, distinguée de D. aruanus (Comptes rendus Biologies, 2014).',
      'Physique : Snell, Fresnel, Beer-Lambert ; pente des vagues selon le vent (Cox et Munk, 1954) ; battements de queue (Bainbridge, 1958) ; reconstruction hydrostatique (Audusse et al., 2004).'
    ],
    limites: ['La rivière et le lagon sont inventés d\'après la forme des vrais : ce ne sont pas des lieux.', 'Turbidité selon le débit : repère, aucune mesure publique trouvée. Vitesses de nage, distances du banc et rugosité du lit : repères.', 'Le courant est calculé en deux dimensions : une cascade n\'est pas une lame d\'eau qui se détache, il n\'y a ni remous vertical ni embruns.', 'L\'eau ne laisse voir que ce qui est à l\'image : au bord de l\'écran la réfraction s\'arrête.']
  };
  var API = { version: VERSION, voulu: voulu, extinction: extinction, reste: reste, visibilite: visibilite, turbidite: turbidite, refracter: refracter, fresnel: fresnel, fenetre: fenetre, penteVent: penteVent, vagues: vagues, caustiques: caustiques, foyer: foyer,
    lit: lit, courant: courant, milieu: milieu, chemin: chemin, presFond: presFond, fondLagon: fondLagon, banc: banc, battement: battement, especes: function () { return JSON.parse(JSON.stringify(ESPECES)); }, grimpeur: grimpeur, dureeGrimpe: dureeGrimpe, grimpe: function () { return JSON.parse(JSON.stringify(GRIMPE)); },
    GLSL: EAU_GLSL, creer: creer, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_EAU_VIVE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
