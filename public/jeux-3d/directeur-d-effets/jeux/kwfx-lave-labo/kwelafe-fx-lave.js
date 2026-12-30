/* KwFX Lave 2.1 : la coulée de lave qui descend un vrai relief, se couvre d'une croûte, fige et construit le sol.
 *
 * Deux parties. La simulation est du calcul pur (elle se teste sans navigateur) ; le rendu se pose dans une scène three.js.
 *
 *   const R = KwFX_LAVE.relief(KW_RELIEF_FOURNAISE);        // ou KwFX_LAVE.cone({ l: 160, h: 120 }) pour un volcan inventé
 *   const S = KwFX_LAVE.simulation({ relief: R });
 *   S.ouvrir({ x: 150, y: 150, debit: 25 });                // une bouche, en points du relief ; fissure: { dx, dy, n } pour une fissure
 *   S.pas(2);                                               // à chaque image : 2 pas = 2 minutes d'éruption
 *   S.sur('mer', e => ...); S.sur('route', e => ...); S.sur('fin', e => ...);
 *   S.fermer();                                             // l'éruption s'arrête, la lave refroidit et fige
 *   S.etat();                                               // heures, volume, surface, longueur, température, mer, route
 *
 *   const V = KwFX_LAVE.creer({ THREE, scene, relief: R, simulation: S, sol: textureDuSol });   // WebGLRenderer seulement
 *   V.soleil(direction, couleur, force); V.maj(dt);         // à chaque image, avant le rendu
 *   V.regler({ gain, lueur, nuit, mouille, panache })       // gain : l'exposition du terrain (avec KwFX Chaîne, environ 2,6 le jour, plus la nuit)
 *   creer({ posee: true, voile, mer: false })               // v1.1 : seule la lave est dessinée, posée sur le terrain d'un autre module (la Simulation de l'île) ; voile : KwFX_METEO_ILE.creer().voile()
 *   simulation({ relief: R, tunnels: 1 })                  // v1.2 : la croûte devient un toit, la lave passe dessous, ressort plus bas, le tunnel se vide
 *   S.etat().tunnel, .resurgences ; S.resurgences() ; V.regler({ sousToit: 1 })   // longueur en mètres, points de sortie, vue sous le toit
 *   KwFX_LAVE.interieur({ THREE, scene, modele })          // v1.2 : une coupe de tunnel (modèle Blender), du chenal ouvert au tunnel vide : .regler({ age: 0 à 1 }), .maj(dt)
 *   const K = KwFX_LAVE.edifice({ fissure }); K.avancer(heures, debit)            // v2.0 : le cône éruptif bâti par ses projections, calé sur 2022 et 2026
 *   const G = KwFX_LAVE.monterCone({ THREE, scene, rendu: V, edifice: K, bouche, modeles }); G.maj(dt, camera, hauteurPx)
 *   const P = KwFX_LAVE.cheveux({ relief: R }); P.souffler(heures, { x, y, dessus, debit, vent })   // v2.0 : cheveux de Pelé, où ils retombent ; V.retombees(P)
 *   KwFX_LAVE.loupe({ THREE, scene, modele })              // v2.0 : cheveux, larmes et olivines de tout près (modeles/pele.glb)
 *   KwFX_LAVE.ecoute(heures, debit), .trace(x, e)          // v2.0 : séismes, gonflement, trémor
 *   KwFX_LAVE.fonds(relief) ; simulation({ houle: 1 })     // v2.0 : la mer devient profonde, la houle ronge la plateforme
 *   V.regler({ laves: 1, gaz: 1 }) ; creer({ vegetal })    // v2.0 : lave cordée et gratons, panache bleuté, branles qui brûlent au front
 *   V.pointer(rayon) -> { x, y }                            // où le doigt touche le relief
 *
 * Modèle (automate cellulaire, principes des simulateurs de coulées) : la lave passe vers les points voisins plus bas, d'autant
 * plus vite qu'elle est chaude ; sous une épaisseur critique elle ne bouge plus ; elle refroidit plus vite quand elle est mince,
 * sous la pluie et dans la mer ; figée, elle devient du sol et dévie la lave suivante (levées, chenaux, delta en mer).
 * TOUT est REPÈRE : débits, vitesses, refroidissement et épaisseurs ne sont calés sur aucune éruption réelle. Ce n'est pas un outil de prévision.
 * Coupe-circuit du rendu : ?lave=0. Le rendu ne lit pas le réglage « Réduire les animations ».
 * Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '2.1';
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function alea(g) { var s = (g >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function param(n) { try { return new URLSearchParams(global.location.search).get(n); } catch (e) { return null; } }
  function voulu() { return param('lave') !== '0'; }

  /* ---- relief ---- */
  function octets(b64) {
    if (typeof atob === 'function') { var s = atob(b64), a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  /* relief({ l, h, pas, z10 (Int16 en décimètres, base64) ou z (mètres) }) -> { l, h, pas, z, sommet, route, alt(x, y) } */
  function relief(src) {
    src = src || {}; var l = src.l | 0, h = src.h | 0, z = src.z ? new Float32Array(src.z) : null, i;
    if (!z && src.z10) { var o = octets(src.z10), v = new DataView(o.buffer, o.byteOffset, o.byteLength); z = new Float32Array(l * h); for (i = 0; i < l * h; i++) z[i] = v.getInt16(i * 2, true) / 10; }
    if (!z || z.length !== l * h || l < 4 || h < 4) throw new Error('KwFX_LAVE.relief : relief illisible');
    var R = { nom: src.nom || 'relief', l: l, h: h, pas: +src.pas || 30, z: z, sommet: src.sommet || null, route: src.route || [], sources: src.sources || '' };
    if (!R.sommet) { var m = 0; for (i = 1; i < z.length; i++) if (z[i] > z[m]) m = i; R.sommet = [m % l, (m / l) | 0, Math.round(z[m])]; }
    R.alt = function (x, y) { return altitude(z, l, h, x, y); };
    return R;
  }
  function altitude(z, l, h, x, y) {
    x = borne(x, 0, l - 1.001); y = borne(y, 0, h - 1.001); var x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * l + x0;
    return (z[i] * (1 - fx) + z[i + 1] * fx) * (1 - fy) + (z[i + l] * (1 - fx) + z[i + l + 1] * fx) * fy;
  }
  /* la mer devient profonde (v2.0) : le relief s'arrête à zéro ; chaque point de mer descend selon sa distance à la côte. pente 0,45 : REPÈRE, les flancs sous-marins sont raides */
  function fonds(R, q) {
    q = q || {}; var l = R.l, h = R.h, n = l * h, d = new Float32Array(n), i, x, y, p = q.pente || 0.45, z = new Float32Array(R.z), D2 = 1.4142; for (y = 0; y < h; y++) for (x = 0; x < l; x++) { i = y * l + x; var terre = R.z[i] > 0.5, a, b; if (terre && R.z[i] < 3.5) { terre = false; for (b = -2; b <= 2 && !terre; b++) for (a = -2; a <= 2; a++) if (x + a >= 0 && x + a < l && y + b >= 0 && y + b < h && R.z[i + a + b * l] > 3.5) { terre = true; break; } } d[i] = terre ? 0 : 1e6; }      /* un banc de moins de 3 m loin de toute terre est un défaut des tuiles */
    for (y = 1; y < h; y++) for (x = 1; x < l - 1; x++) { i = y * l + x; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - l] + 1, d[i - l - 1] + D2, d[i - l + 1] + D2); }
    for (y = h - 2; y >= 0; y--) for (x = l - 2; x > 0; x--) { i = y * l + x; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + l] + 1, d[i + l + 1] + D2, d[i + l - 1] + D2); }
    for (i = 0; i < n; i++) if (d[i] > 0) z[i] = -Math.min(d[i], 60) * R.pas * p;
    return relief({ nom: R.nom, l: l, h: h, pas: R.pas, z: z, sommet: R.sommet, route: R.route, sources: R.sources });
  }
  /* un volcan inventé, pour les jeux sans relief réel et pour les tests : cône, cratère, pente vers la mer à l'est */
  function cone(o) {
    o = o || {}; var l = o.l || 160, h = o.h || 120, pas = o.pas || 40, haut = o.hauteur || 900, rnd = alea(o.graine == null ? 7 : o.graine), z = new Float32Array(l * h), x, y;
    var cx = l * 0.36, cy = h * 0.5, ray = Math.min(l, h) * 0.34, bosses = [], k;
    for (k = 0; k < 26; k++) bosses.push([rnd() * l, rnd() * h, 4 + rnd() * 14, (rnd() - 0.4) * haut * 0.035]);
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) {
      var d = Math.hypot(x - cx, y - cy) / ray, v = haut * Math.exp(-d * d * 1.9) + haut * 0.42 * Math.max(0, 1 - x / (l * 0.9));
      v -= haut * 0.16 * Math.exp(-d * d * 60);                                    /* cratère */
      for (k = 0; k < bosses.length; k++) { var b = bosses[k], q = ((x - b[0]) * (x - b[0]) + (y - b[1]) * (y - b[1])) / (b[2] * b[2]); if (q < 4) v += b[3] * Math.exp(-q); }
      z[y * l + x] = x > l * 0.9 ? Math.min(v, -2 - (x - l * 0.9) * 2) : Math.max(v, 1.5);   /* la mer à l'est */
    }
    return relief({ nom: 'volcan inventé', l: l, h: h, pas: pas, z: z });
  }

  /* ---- simulation ---- */
  var DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], DI = [1, 0.7071, 1, 0.7071, 1, 0.7071, 1, 0.7071];
  var REGLAGES = { dt: 60, debit: 25, fluidite: 0.7, epMin: 1, epFroid: 5, tSolide: 0.3, refroid: 0.0012, croute: 0.03, pluie: 0, mer: 0.22, figeage: 0.2, tunnels: 0, toitH: 0.078, houle: 0 };
  function simulation(o) {
    o = o || {};
    var R = o.relief || cone(), l = R.l, h = R.h, n = l * h, d = R.pas, aire = d * d, P = {}, k;
    for (k in REGLAGES) P[k] = o[k] != null ? +o[k] : REGLAGES[k];
    var sol0 = R.z, sol = new Float32Array(sol0), ep = new Float32Array(n), te = new Float32Array(n), fige = new Float32Array(n), cr = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n),
        dE = new Float32Array(n), dC = new Float32Array(n), fx = new Float32Array(n), fy = new Float32Array(n), mer = new Uint8Array(n), route = new Uint8Array(n), toit = new Float32Array(n), vide = new Float32Array(n), agT = new Float32Array(n), pic = new Float32Array(n), pas_ = new Float32Array(n),
        bouches = [], ecoute = {}, B = [l, -1, h, -1], E = { pas: 0, emis: 0, ronge: 0, mer: false, route: false, fin: false }, vap = [], res = [], rnd = alea(o.graine == null ? 3 : o.graine), w = new Float32Array(8), i;
    for (i = 0; i < n; i++) mer[i] = sol0[i] <= 0.5 ? 1 : 0;
    (R.route || []).forEach(function (seg) { for (var s = 1; s < seg.length; s++) { var a = seg[s - 1], b = seg[s], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)), t; for (t = 0; t <= m; t++) { var x = Math.round(a[0] + (b[0] - a[0]) * t / m), y = Math.round(a[1] + (b[1] - a[1]) * t / m); if (x >= 0 && y >= 0 && x < l && y < h) route[y * l + x] = 1; } } });
    function emettre(nom, e) { (ecoute[nom] || []).forEach(function (f) { try { f(e); } catch (x) {} }); }
    function boite(x, y) { if (x < B[0]) B[0] = x; if (x > B[1]) B[1] = x; if (y < B[2]) B[2] = y; if (y > B[3]) B[3] = y; }
    function ouvrir(q) {
      q = q || {}; var x = q.x == null ? R.sommet[0] : +q.x, y = q.y == null ? R.sommet[1] : +q.y, f = q.fissure, nb = f ? Math.max(2, f.n | 0 || 6) : 1, pts = [], j;
      for (j = 0; j < nb; j++) { var px = Math.round(x + (f ? (f.dx || 0) * (j - (nb - 1) / 2) : 0)), py = Math.round(y + (f ? (f.dy || 0) * (j - (nb - 1) / 2) : 0)); if (px > 1 && py > 1 && px < l - 2 && py < h - 2 && !mer[py * l + px]) pts.push(py * l + px); }
      if (!pts.length) return null;
      var b = { x: x, y: y, points: pts, debit: q.debit == null ? P.debit : +q.debit, actif: true, fissure: !!f }; bouches.push(b); E.fin = false; return b;
    }
    function unPas() {
      var tun = P.tunnels > 0 ? borne(P.tunnels, 0, 1) : 0, dtH = P.dt / 3600; res.length = 0;
      var x, y, j, ii, q, T, z, dz, som, mx, crit, mob, f, e, ch, x0, x1, y0, y1, b;
      for (b = 0; b < bouches.length; b++) {                                          /* 1. les bouches émettent */
        var bo = bouches[b]; if (!bo.actif || bo.debit <= 0) continue; var part = bo.debit * P.dt / aire / bo.points.length;
        for (j = 0; j < bo.points.length; j++) { ii = bo.points[j]; e = ep[ii] + part; te[ii] = (ep[ii] * te[ii] + part) / e; ep[ii] = e; boite(ii % l, (ii / l) | 0); }
        E.emis += bo.debit * P.dt;
      }
      if (B[1] < 0) { E.pas++; return; }
      x0 = Math.max(1, B[0] - 1); x1 = Math.min(l - 2, B[1] + 1); y0 = Math.max(1, B[2] - 1); y1 = Math.min(h - 2, B[3] + 1);
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {                          /* 2. la lave passe vers les voisins plus bas */
        ii = y * l + x; e = ep[ii]; if (e <= 0) { vx[ii] *= 0.9; vy[ii] *= 0.9; continue; }
        T = te[ii]; mob = lisse(P.tSolide, 0.95, T); crit = P.epMin + (P.epFroid - P.epMin) * (1 - mob) * (1 - mob); q = e - crit;
        if (tun && toit[ii] > 0.12) q = e - Math.min(e * 0.5, toit[ii] * tun) - (1 - 0.8 * tun) * crit;      /* sous le toit, la lave reste fluide : elle passe encore quand elle est mince */
        if (q <= 0) { vx[ii] *= 0.9; vy[ii] *= 0.9; continue; }
        z = sol[ii] + e; som = 0; mx = 0;
        for (j = 0; j < 8; j++) { var jj = ii + DX[j] + DY[j] * l; dz = z - sol[jj] - ep[jj]; if (dz > 0) { w[j] = dz * dz * DI[j]; som += w[j]; if (dz > mx) mx = dz; } else w[j] = 0; }   /* le carré de la chute : la lave prend surtout la plus grande pente et fait un chenal */
        if (som <= 0) { vx[ii] *= 0.9; vy[ii] *= 0.9; continue; }
        q = Math.min(q, mx * 0.5) * (0.12 + 0.88 * mob) * P.fluidite * 0.85; var ax = 0, ay = 0;
        for (j = 0; j < 8; j++) if (w[j] > 0) { f = q * w[j] / som; var kk = ii + DX[j] + DY[j] * l; dE[kk] += f; dC[kk] += f * T; ax += f * DX[j]; ay += f * DY[j]; }
        dE[ii] -= q; dC[ii] -= q * T; if (tun && toit[ii] > 0.15 && T > 0.6 && q > 0.01) { for (j = 0; j < 8; j++) if (w[j] > 0.25 * mx * mx * DI[j] && toit[ii + DX[j] + DY[j] * l] < 0.12) { res.push(ii, q); break; } }      /* la lave ressort à l'air libre : une résurgence */
        fx[ii] = ax / (e + 0.3); fy[ii] = ay / (e + 0.3);
      }
      var bx0 = l, bx1 = -1, by0 = h, by1 = -1, nv = 0; vap.length = 0;
      x0 = Math.max(1, x0 - 1); x1 = Math.min(l - 2, x1 + 1); y0 = Math.max(1, y0 - 1); y1 = Math.min(h - 2, y1 + 1);
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {                          /* 3. bilan, refroidissement, figeage */
        ii = y * l + x; e = ep[ii]; var de = dE[ii]; T = te[ii];
        var c = cr[ii];
        if (de !== 0 || dC[ii] !== 0) { ch = e * T + dC[ii]; e += de; if (e < 1e-5) e = 0; if (e > 0) T = borne(ch / e, 0, 1); if (de > 0 && e > 0) c *= (e - de) / e; dE[ii] = 0; dC[ii] = 0; }   /* la lave qui arrive n'a pas encore de croûte */
        vx[ii] = vx[ii] * 0.8 + fx[ii] * 0.2; vy[ii] = vy[ii] * 0.8 + fy[ii] * 0.2; fx[ii] = 0; fy[ii] = 0;
        /* la croûte se forme en surface dès que la lave ralentit ; le courant la casse et l'emporte */
        if (e > 0) { var al = Math.abs(vx[ii]) + Math.abs(vy[ii]); c += (1 - c) * P.croute * (1 + 2 * P.pluie) - c * Math.min(1, al * 2.2) * 0.3; c = borne(c, 0, 1); } else c = 1;
        cr[ii] = c;
        if (tun) {                                                                     /* le toit : la croûte qui tient s'épaissit comme la racine du temps ; quand la lave s'en va dessous, il reste un vide */
          if (e > 0.5 && c > 0.5 && !mer[ii]) agT[ii] += dtH; else if (e > 0 && toit[ii] < 0.25) agT[ii] = Math.max(0, agT[ii] - dtH * 4);
          if (e > 0) toit[ii] = P.toitH * Math.sqrt(agT[ii]);
          if (toit[ii] > 0.3) { pas_[ii] += (Math.abs(vx[ii]) + Math.abs(vy[ii]) - pas_[ii]) * 0.002; if (e > pic[ii]) pic[ii] = e; vide[ii] = pas_[ii] > 0.004 || vide[ii] > 0 ? borne(pic[ii] - Math.max(e, toit[ii]), 0, 4) : 0; } else { vide[ii] = 0; pic[ii] = e; }
        }
        if (e > 0) {
          var kr = P.refroid * (1 + 3 * P.pluie) / (0.4 + e * e);   /* une coulée épaisse garde sa chaleur sous sa croûte */ if (tun && toit[ii] > 0.05) kr /= 1 + tun * toit[ii] * 40;   /* le toit isole */
          if (mer[ii] && sol[ii] <= 0.5) { kr += P.mer; if (nv < 6 || rnd() < 0.1) { vap[nv % 6] = [x, y]; nv++; } if (!E.mer) { E.mer = true; emettre('mer', { x: x, y: y, heures: E.pas * P.dt / 3600 }); } }
          T -= kr * (0.35 + T * T * T); if (T < 0) T = 0;
          if (route[ii] && e > 0.3 && !E.route) { E.route = true; emettre('route', { x: x, y: y, heures: E.pas * P.dt / 3600 }); }
          if (T < P.tSolide) { var s = Math.max(0.05, e * P.figeage); if (s > e) s = e; sol[ii] += s; fige[ii] += s; e -= s; pic[ii] = Math.max(0, pic[ii] - s); if (e < 0.02) { sol[ii] += e; fige[ii] += e; e = 0; } }
        } else if (T > 0) { T *= 1 - 0.004 * (1 + 2 * P.pluie); if (T < 0.004) T = 0; }
        ep[ii] = e; te[ii] = T;
        if (e > 0 || T > 0) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
      }
      B[0] = bx0; B[1] = bx1; B[2] = by0; B[3] = by1; E.pas++; if (P.houle > 0 && E.mer && E.pas % 60 === 0) ronger();
    }
    /* la houle ronge le bord de la plateforme ; parfois un pan entier part d'un coup */
    var J = [l, -1, h, -1];
    function ronger() {
      var x, y, i2, j, v, q; for (y = B[2]; y <= B[3]; y++) for (x = B[0]; x <= B[1]; x++) { i2 = y * l + x; if (mer[i2] && fige[i2] > 0) { if (x < J[0]) J[0] = x; if (x > J[1]) J[1] = x; if (y < J[2]) J[2] = y; if (y > J[3]) J[3] = y; } }
      for (y = J[2]; y <= J[3]; y++) for (x = J[0]; x <= J[1]; x++) { i2 = y * l + x; if (!mer[i2] || sol[i2] <= -1 || fige[i2] <= 0) continue; v = 0; for (j = 0; j < 8; j += 2) if (sol[i2 + DX[j] + DY[j] * l] + ep[i2 + DX[j] + DY[j] * l] < -3) v++; if (!v) continue; q = 0.012 * v * P.houle; if (rnd() < 0.0016 * v * P.houle) { q = 6 + 9 * rnd(); emettre('ecroulement', { x: x, y: y, heures: E.pas * P.dt / 3600 }); } q = Math.min(q, fige[i2]); sol[i2] -= q; fige[i2] -= q; E.ronge += q * aire; }
    }
    function plateforme() { var a = 0, i2; for (i2 = 0; i2 < n; i2++) if (mer[i2] && sol[i2] + ep[i2] > 0.5) a++; return a * aire; }
    function coulant() { var t = 0, i2; if (B[1] < 0) return 0; for (var y = B[2]; y <= B[3]; y++) for (var x = B[0]; x <= B[1]; x++) { i2 = y * l + x; t += ep[i2]; } return t * aire; }
    function pas(nb) {
      nb = Math.max(1, nb | 0 || 1); for (var j = 0; j < nb; j++) unPas();
      if (!E.fin && E.emis > 0 && !bouches.some(function (b) { return b.actif; }) && E.pas % 20 === 0 && coulant() < aire * 0.5) { E.fin = true; emettre('fin', etat()); }
      return S;
    }
    /* le tunnel : les points couverts d'un toit d'au moins 25 cm sous lequel passe (ou est passée) la lave, comptés le long de la pente */
    function sousToit(i2) { return toit[i2] > 0.25 && (vide[i2] > 0.4 || (ep[i2] > 0.6 && te[i2] > 0.55)); }
    function longueurTunnel() { if (!(P.tunnels > 0) || B[1] < 0) return 0; var g = {}, m = 0, b0 = bouches[0], x, y; if (!b0) return 0; for (y = B[2]; y <= B[3]; y++) for (x = B[0]; x <= B[1]; x++) if (sousToit(y * l + x)) g[Math.round(Math.hypot(x - b0.x, y - b0.y))] = 1; for (x in g) m++; return m; }
    function nbRes() { return Math.min(99, res.length / 2); }
    function etat() {
      var tl = longueurTunnel(), surf = 0, vol = 0, tmax = 0, lon = 0, x, y, i2, b0 = bouches[0];
      if (B[1] >= 0) for (y = B[2]; y <= B[3]; y++) for (x = B[0]; x <= B[1]; x++) { i2 = y * l + x; var c = ep[i2] + fige[i2]; if (c > 0.05) { surf++; if (b0) { var dd = Math.hypot(x - b0.x, y - b0.y); if (dd > lon) lon = dd; } } vol += ep[i2]; if (ep[i2] > 0.05 && te[i2] > tmax) tmax = te[i2]; }
      return { version: VERSION, pas: E.pas, heures: E.pas * P.dt / 3600, emis: E.emis, ronge: E.ronge, coulant: vol * aire, surface: surf * aire, longueur: lon * d, temperature: tmax, bouches: bouches.filter(function (b) { return b.actif; }).length, mer: E.mer, route: E.route, tunnel: tl * d, resurgences: tl ? nbRes() : 0, fin: E.fin, boite: B.slice(), pluie: P.pluie, fluidite: P.fluidite };
    }
    var S = {
      relief: R, l: l, h: h, pasM: d, reglages: P,
      champs: { sol: sol, sol0: sol0, ep: ep, te: te, fige: fige, croute: cr, vx: vx, vy: vy, mer: mer, route: route, toit: toit, vide: vide },
      ouvrir: ouvrir, pas: pas, etat: etat,
      fermer: function () { bouches.forEach(function (b) { b.actif = false; }); return S; },
      debit: function (q) { bouches.forEach(function (b) { if (b.actif) b.debit = Math.max(0, +q || 0); }); P.debit = Math.max(0, +q || 0); return S; },
      regler: function (r) { r = r || {}; for (var c in r) if (c in P && isFinite(+r[c])) P[c] = +r[c]; return S; },
      bouches: function () { return bouches.filter(function (b) { return b.actif; }); },
      sousToit: function (x, y) { return sousToit(Math.round(y) * l + Math.round(x)); },
      plateforme: plateforme,
      /* reprendre une image calculée à l'avance : f(champs, etat) remplit les champs, etat { heures, emis, mer, route, boite } */
      charger: function (f) { var q = f(S.champs) || {}; if (q.heures != null) E.pas = Math.round(q.heures * 3600 / P.dt); if (q.emis != null) E.emis = q.emis; if (q.mer != null) E.mer = !!q.mer; if (q.route != null) E.route = !!q.route; if (q.boite) { B[0] = q.boite[0]; B[1] = q.boite[1]; B[2] = q.boite[2]; B[3] = q.boite[3]; } E.vue = (E.vue || 0) + 1; vap = q.vapeurs || []; return S; }, vue: function () { return E.vue || 0; },
      resurgences: function (nb) { var a = [], j2; for (j2 = 0; j2 < res.length; j2 += 2) a.push({ x: res[j2] % l, y: (res[j2] / l) | 0, debit: res[j2 + 1] }); return a.sort(function (p, q) { return q.debit - p.debit; }).slice(0, nb || 6); },
      vapeurs: function () { return vap.slice(0, 6); },
      avancer: function (heures) { return pas(Math.max(1, Math.round((+heures || 1) * 3600 / P.dt))); },
      sur: function (nom, f) { (ecoute[nom] = ecoute[nom] || []).push(f); return function () { ecoute[nom] = (ecoute[nom] || []).filter(function (g) { return g !== f; }); }; },
      recommencer: function () { sol.set(sol0); ep.fill(0); te.fill(0); fige.fill(0); cr.fill(0); vx.fill(0); vy.fill(0); dE.fill(0); dC.fill(0); fx.fill(0); fy.fill(0); toit.fill(0); vide.fill(0); agT.fill(0); pic.fill(0); pas_.fill(0); res.length = 0; bouches.length = 0; vap.length = 0; B[0] = l; B[1] = -1; B[2] = h; B[3] = -1; E.pas = 0; E.emis = 0; E.ronge = 0; J[0] = l; J[1] = -1; J[2] = h; J[3] = -1; E.mer = E.route = E.fin = false; return S; }
    };
    return S;
  }

  /* ---- le cône éruptif qui grandit (v2.0), calcul pur : les projections retombent, se soudent, glissent ; la bouche reste ouverte par la lave ----
   * const K = KwFX_LAVE.edifice({ fissure: { dx, dy, n }, breche: angle });  K.avancer(heures, debit, { vent: [x, z] });  K.etat() ; K.champs.H (mètres au-dessus du sol)
   * Part projetée : 2 % de la lave émise (L. Leduc, Futura). Ce qui en reste sur le cône est calé sur quatre hauteurs mesurées :
   * 2022, 19 m le 5e jour et près de 40 m le 14e ; 2026, 19 m le 14e jour et environ 25 m le 37e. Le reste est REPÈRE. */
  var EDIF = { n: 128, maille: 2, projete: 0.02, tient: 0.7, hautK: 5.2, hautP: 0.85, talus: 0.8, soude: 1.5 };
  function hauteurFontaine(q) { return q > 0 ? EDIF.hautK * Math.pow(q, EDIF.hautP) : 0; }
  function edifice(o) {
    o = o || {}; var N = o.n || EDIF.n, m = o.maille || EDIF.maille, nn = N * N, H = new Float32Array(nn), F = new Float32Array(nn), G = new Float32Array(nn), rnd, demi = (N - 1) / 2, ecoute = {}, A, bases, tient = o.tient || EDIF.tient, K;
    var fi = o.fissure || null, nb = fi ? Math.max(2, fi.n | 0 || 6) : 1, pm = o.pas || 35.656, prin = fi ? (o.principale == null ? nb - 1 : o.principale) : 0;
    function normale() { return Math.sqrt(-2 * Math.log(1 - rnd() * 0.9999)) * Math.cos(6.28318 * rnd()); }
    function zero() {
      rnd = alea(o.graine == null ? 11 : o.graine); H.fill(0); F.fill(0); var j; bases = [];
      A = { heures: 0, emis: 0, projete: 0, rendu: 0, emporte: 0, hors: 0, lateral: 0, fontaine: 0, bouche: 4, lac: 0, haut: 0, crete: 0, bas: 0, rayon: 0, conc: 0, breche: o.breche == null ? 0 : +o.breche, debit: 0, repos: 0, pans: 0, trop: 0, resteH: 0, ouvert: 0 };
      for (j = 0; j < nb; j++) bases.push(fi ? [(fi.dx || 0) * (j - prin) * pm, (fi.dy || 0) * (j - prin) * pm] : [0, 0]);
    }
    function emettre(nom, e) { (ecoute[nom] || []).forEach(function (f) { try { f(e); } catch (x) {} }); }
    function poser(x, z, v, r) {      /* un paquet de lambeaux : une petite bosse de volume v */
      var cx = x / m + demi, cz = z / m + demi, R2 = Math.ceil(r / m * 2), i, j, s = 0, w = [], ix = Math.round(cx), iz = Math.round(cz), a, k;
      for (j = -R2; j <= R2; j++) for (i = -R2; i <= R2; i++) { a = ix + i; k = iz + j; if (a < 1 || k < 1 || a > N - 2 || k > N - 2) continue; var d = ((a - cx) * (a - cx) + (k - cz) * (k - cz)) * m * m / (r * r), g = Math.exp(-d * 1.6); s += g; w.push(k * N + a, g); }
      if (!w.length || s < 0.05) { A.hors += v; return; }
      for (i = 0; i < w.length; i += 2) { H[w[i]] += v * w[i + 1] / s / (m * m); F[w[i]] = Math.min(1, F[w[i]] + w[i + 1] * 0.75); }
    }
    function talus(tours) {           /* ce qui est trop raide glisse ; près de la bouche les lambeaux chauds se soudent et tiennent debout */
      var t, x, z, i, j, k, dh, lim, q; for (t = 0; t < tours; t++) for (z = 1; z < N - 1; z++) for (x = 1; x < N - 1; x++) {
        i = z * N + x; if (H[i] < 0.05) continue; var r = Math.hypot(x - demi, z - demi) * m, rr = Math.max(3, A.rayon); lim = EDIF.talus + (EDIF.soude - EDIF.talus) * (1 - lisse(rr * 0.75, rr * 1.35, r)); lim *= 0.9 + 0.2 * G[i];
        for (j = 0; j < 8; j += 1) { k = i + DX[j] + DY[j] * N; dh = H[i] - H[k] - lim * m * (j & 1 ? 1.414 : 1); if (dh > 0) { q = dh * 0.22; H[i] -= q; H[k] += q; } }
      }
    }
    function ecart(a, b) { var d = (a - b) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; }
    function creuser() {              /* la lave garde son conduit ouvert et, tant que le flanc n'est pas fermé, un couloir vers l'aval */
      var x, z, i, rb = A.bouche, fond = A.lac, ouv = 1 - A.lateral, dem = rb * 0.9 + 2, cap0 = A.haut * A.lateral * A.lateral * 1.15 + 0.4;
      for (z = 0; z < N; z++) for (x = 0; x < N; x++) {
        i = z * N + x; if (H[i] <= 0) continue; var X = (x - demi) * m, Z = (z - demi) * m, r = Math.hypot(X, Z), cap = 1e9, v;
        if (A.debit > 0 && r < rb * 2.4) cap = Math.max(0.2, fond - 1) + Math.max(0, r - rb) * EDIF.soude * 1.25;
        if (A.debit > 0 && ouv > 0.001) { var c = Math.cos(A.breche), s = Math.sin(A.breche), le = X * c + Z * s, tr = Math.abs(-X * s + Z * c); if (le > 0) cap = Math.min(cap, cap0 + Math.max(0, tr - dem * (0.55 + 0.45 * ouv) - le * 0.10) * 1.15); }
        if (H[i] > cap) { v = (H[i] - cap) * Math.min(1, 0.6) * m * m; H[i] -= v / (m * m); if (r < rb * 2.4) A.rendu += v; else A.emporte += v; F[i] = Math.max(F[i], 0.35); }
      }
    }
    function mesurer() {              /* hauteur de la crête et diamètre de la bouche, lus direction par direction, hors du couloir */
      var a, r, k, som = 0, nd = 0, hm = 0, L = [], bas = 1e9; for (k = 0; k < 48; k++) { a = k / 48 * 6.28318; var mx = 0, rm = 0; for (r = 2; r < demi * m - 3; r += 1.5) { var h2 = K.hauteur(Math.cos(a) * r, Math.sin(a) * r); if (h2 > mx) { mx = h2; rm = r; } } if (mx < bas) bas = mx; if (A.lateral < 0.95 && Math.abs(ecart(a, A.breche)) < 0.75) continue; if (mx > 0.5) { som += rm; nd++; L.push(mx); } if (mx > hm) hm = mx; }
      A.haut = hm; A.bas = bas; L.sort(function (p, q) { return p - q; }); A.crete = L.length ? L[L.length >> 1] : 0; A.rayon = nd ? som / nd : 0;
    }
    function pan() {                  /* un pan de paroi trop chargé s'effondre : la crête s'ébrèche, l'intérieur se rallume */
      var a = rnd() * 6.28318, z, x, i, v = 0; for (z = 0; z < N; z++) for (x = 0; x < N; x++) { i = z * N + x; var X = (x - demi) * m, Z = (z - demi) * m, r = Math.hypot(X, Z); if (H[i] < A.haut * 0.45 || r > A.rayon * 1.5) continue; var d = Math.abs(ecart(Math.atan2(Z, X), a)); if (d > 0.42) continue; var q = (H[i] - A.haut * 0.45) * 0.55 * (1 - d / 0.42); H[i] -= q; v += q * m * m; F[i] = 1; }
      A.rendu += v; A.pans++; emettre('pan', { angle: a, volume: v, heures: A.heures });
    }
    function unPas(dt, q, vent) {
      A.heures += dt; A.debit = q; var i, j, dep, hf;
      for (i = 0; i < nn; i++) if (F[i] > 0) F[i] *= Math.pow(0.5, dt / 0.35);      /* un lambeau noircit vite */
      if (q <= 0) { A.fontaine = 0; A.repos += dt; if (A.lac > 0) { var cible = A.haut * 0.22; A.lac += (Math.min(A.lac, cible) - A.lac) * Math.min(1, dt / 9); } return; }
      A.repos = 0; A.conc = lisse(5, 34, A.heures); A.emis += q * 3600 * dt; dep = q * 3600 * dt * EDIF.projete; A.projete += dep; var reste = tient * (1 - 0.72 * A.lateral * A.lateral); A.rendu += dep * (1 - reste); dep *= reste;      /* cône refermé : l'essentiel retombe dans la bouche */
      var parB = nb > 1 ? 1 / nb + (1 - 1 / nb) * A.conc : 1; hf = hauteurFontaine(q * parB); A.fontaine = hf; A.bouche += (borne(1.8 + 0.115 * hf, 2, 16) - A.bouche) * Math.min(1, dt / 10);
      /* le flanc aval se ferme quand le débit reste faible ; un fort débit le garde ouvert */
      if (A.conc > 0.9) A.lateral = borne(A.lateral + dt * (q < 12 ? 1 / 420 : q > 18 ? -1 / 1500 : 1 / 1100), 0, 1);
      var nc = Math.max(10, Math.min(70, Math.round(26 * Math.sqrt(dt / 0.5) * Math.sqrt(q / 8)))), v = dep / nc, bv = vent || [0, 0];
      for (i = 0; i < nc; i++) {
        var b = prin; if (nb > 1 && rnd() > parB) b = (rnd() * nb) | 0; if (nb > 1 && b !== prin && A.conc > 0.98) b = prin;
        var th = Math.abs(normale()) * 0.17 + 0.02, hz = hf * (0.45 + 0.6 * rnd()), port = 2 * hz * Math.sin(2 * th), a = rnd() * 6.28318, tv = Math.sqrt(hz * 8 / 9.81), B = bases[b];
        if (b === prin && A.lac * 0.35 + hz < A.crete * 1.02) { A.rendu += v; continue; }      /* le jet ne passe plus la crête : les lambeaux retombent dans la bouche et refondent */
        poser(B[0] + Math.cos(a) * (port + A.bouche * 0.5) + bv[0] * tv * 0.22, B[1] + Math.sin(a) * (port + A.bouche * 0.5) + bv[1] * tv * 0.22, v, 3.2 + 2.6 * rnd());
      }
      var niv = A.lateral < 0.5 ? 0.12 * A.crete : (0.12 + 0.62 * lisse(0.5, 1, A.lateral) * borne(0.55 + q / 30, 0, 1.15)) * A.crete; if (A.lateral >= 0.5) niv = Math.min(niv, Math.max(0.5, A.bas - 1.2));      /* le lac ne dépasse jamais le point le plus bas de la crête */ A.lac += (niv - A.lac) * Math.min(1, dt / 5);
      talus(3); creuser(); mesurer();
      if (A.lateral > 0.8 && A.crete > 10) { var seuil = q > 15 ? 34 : 130; A.trop += dt; if (A.trop > seuil * (0.7 + 0.6 * rnd())) { A.trop = 0; if (rnd() < 0.4) pan(); else emettre('debordement', { heures: A.heures, angle: A.breche + (rnd() - 0.5) * 2 }); } }
    }
    K = {
      n: N, maille: m, champs: { H: H, F: F, grain: G }, bases: function () { return bases; }, principale: prin,
      hauteur: function (x, z) { var a = x / m + demi, b = z / m + demi; if (a < 0 || b < 0 || a > N - 1.01 || b > N - 1.01) return 0; return altitude(H, N, N, a, b); },
      avancer: function (heures, debit, q) { q = q || {}; A.resteH += Math.max(0, +heures || 0); while (A.resteH >= 0.5) { unPas(0.5, Math.max(0, +debit || 0), q.vent); A.resteH -= 0.5; } return K; },
      breche: function (a) { A.breche = +a || 0; return K; },
      etat: function () { var v = 0, i; for (i = 0; i < nn; i++) v += H[i]; return { heures: A.heures, hauteur: A.crete || 0, sommet: A.haut, bouche: A.rayon * 2, conduit: A.bouche, lac: A.lac, fontaine: A.fontaine, auDessus: Math.max(0, A.fontaine - (A.crete || 0)), lateral: A.lateral, concentration: A.conc, breche: A.breche, volume: v * m * m, projete: A.projete, rendu: A.rendu, emporte: A.emporte, hors: A.hors, emis: A.emis, pans: A.pans, repos: A.repos, debit: A.debit, etape: A.heures <= 0 ? 'rien' : A.debit <= 0 ? 'repos' : A.conc < 0.35 ? 'rideau' : A.conc < 0.9 ? 'bouches' : A.lateral < 0.9 ? 'ouvert' : 'ferme' }; },
      charger: function (h, e) { for (var c = 0; c < nn; c++) { H[c] = h[c]; F[c] = 0; } A.heures = e.heures; A.crete = e.hauteur; A.haut = e.sommet; A.rayon = e.bouche / 2; A.bouche = e.conduit; A.lac = e.lac; A.lateral = e.lateral; A.conc = e.concentration; A.fontaine = e.fontaine; A.debit = e.debit; A.breche = e.breche; A.repos = e.repos; A.projete = e.projete; if (e.debit > 0) { var hr = alea((e.heures * 10) | 0); for (c = 0; c < 260; c++) { var an = hr() * 6.28318, ra = A.rayon * (0.55 + 0.9 * hr()), ix = Math.round(Math.cos(an) * ra / m + demi), iz = Math.round(Math.sin(an) * ra / m + demi); if (ix > 0 && iz > 0 && ix < N && iz < N && ra + 2 < e.auDessus * 2 + A.rayon) F[iz * N + ix] = 0.4 + 0.6 * hr(); } } return K; },
      sur: function (nom, f) { (ecoute[nom] = ecoute[nom] || []).push(f); return K; }, recommencer: function () { zero(); return K; }
    };
    zero(); var g0 = alea(97), i0; for (i0 = 0; i0 < nn; i0++) G[i0] = g0(); return K;
  }
  /* l'histoire de deux éruptions réelles : débits répartis dans le temps à la main entre les fourchettes publiées (REPÈRE), hauteurs mesurées (SOURCE) */
  var HISTOIRES = {
    sept2022: { tient: 1, nom: 'Septembre 2022', debits: [[0, 24], [12, 14], [36, 9], [120, 13], [168, 21], [240, 27], [300, 30], [384, 30], [386, 0]], fin: 386, cone: [[120, 19], [336, 40]], bouche: [[120, 25], [336, 75]], fissure: { dx: 0.7, dy: 0.8, n: 6 } },
    fev2026: { nom: 'Février 2026', debits: [[0, 63], [4, 45], [12, 20], [24, 12], [72, 6], [240, 4], [480, 6], [528, 9], [600, 14], [670, 15], [740, 14], [765, 8], [805, 10], [822, 25], [845, 25], [880, 9], [962, 6], [962.5, 0], [1032, 0], [1033, 4], [1170, 2.5], [1170.2, 0], [1299, 0], [1299.2, 3], [1356, 3], [1366, 15], [1374, 3], [1405, 2], [1405.2, 0]], fin: 1405, cone: [[334, 19], [888, 25]], fissure: { dx: 1.2, dy: 1, n: 6 } },
    /* v2.1 : le Grand Brûlé, à 590 m d'altitude. Débits calés sur la route (5 h 30) et la mer (11 h), comme dans la Simulation de l'île ; pic quand le Dolomieu s'effondre */
    avril2007: { nom: 'Avril 2007', bouche: [306, 262], debits: [[0, 60], [48, 70], [72, 90], [96, 170], [120, 140], [168, 100], [336, 82], [500, 68], [690, 40], [697, 0]], fin: 697, fissure: { dx: 1.2, dy: -1.2, n: 6 } }
  };
  function debitA(h, t) { var q = h.debits, i; if (t < 0) return 0; for (i = 1; i < q.length; i++) if (t <= q[i][0]) { var a = q[i - 1], b = q[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0] || 1); } return 0; }

  /* ---- cheveux de Pelé (v2.0), calcul pur : naissance dans les fontaines, transport par le vent, retombées ----
   * const P = KwFX_LAVE.cheveux({ relief: R });  P.souffler(heures, { x, y, dessus, debit, vent: [vx, vy] en m/s });  P.champ : densité relative, 0 à 1 et plus
   * dessus : hauteur des fontaines au-dessus de la crête. Cône refermé : presque plus de cheveux. Chute : 1,2 m/s (REPÈRE). */
  function cheveux(o) {
    o = o || {}; var R = o.relief, l = R.l, h = R.h, D = new Float32Array(l * h), A = { nes: 0, dehors: 0, loin: 0, max: 0, bord: false }, rnd = alea(23), CHUTE = 1.2;
    return { champ: D, relief: R,
      souffler: function (heures, q) {
        var f = Math.max(0, q.dessus || 0), v = q.vent || [0, 0], vit = Math.hypot(v[0], v[1]); if (f <= 0.5 || !(q.debit > 0) || !(heures > 0)) return this;
        var prod = heures * Math.pow(f / 20, 1.5) * (0.35 + 0.65 * lisse(1, 9, vit)), nb = 90, i, part = prod / nb, x, y; A.nes += prod;
        for (i = 0; i < nb; i++) { var haut = f * (0.5 + rnd()) + (150 + 500 * rnd() * rnd()) * lisse(0.3, 3, f / 8), t = haut / (CHUTE * (0.55 + 0.9 * rnd())), et = 25 + t * 0.7;
          x = q.x + (v[0] * t + (rnd() + rnd() - 1) * et * 1.5) / R.pas; y = q.y + (v[1] * t + (rnd() + rnd() - 1) * et * 1.5) / R.pas; var ix = Math.round(x), iy = Math.round(y), dd = Math.hypot(x - q.x, y - q.y) * R.pas; if (dd > A.loin) A.loin = dd;
          if (ix < 1 || iy < 1 || ix > l - 2 || iy > h - 2) { A.dehors += part; A.bord = true; continue; }
          for (var b = -1; b <= 1; b++) for (var a = -1; a <= 1; a++) { var k = (iy + b) * l + ix + a; D[k] += part * (a || b ? 0.075 : 0.4); if (D[k] > A.max) A.max = D[k]; } }
        return this;
      },
      etat: function () { return { nes: A.nes, dehors: A.dehors, loin: A.loin, max: A.max, bord: A.bord }; }, recommencer: function () { D.fill(0); A.nes = A.dehors = A.loin = A.max = 0; A.bord = false; return this; } };
  }

  /* ---- le volcan écouté (v2.0) : ce que dessine un sismomètre, avant, pendant et après ----
   * t : heures depuis l'ouverture des fissures. 13 février 2026 (OVPF) : crise à 9 h 25, 247 séismes en 35 minutes, sol qui bouge dès 9 h 40, trémor vers 10 h. */
  var AVANT = { crise: -0.583, sol: -0.333, seismes: 247, depl: 30 };
  function ecoute(t, debit, o) {
    o = o || {}; var g = o.crete || 0, tr = debit > 0 ? Math.min(1, 0.13 + 0.16 * Math.pow(debit / 10, 0.8) + 0.006 * g) : 0, s = t < 0 ? borne((t - AVANT.crise) / (0 - AVANT.crise), 0, 1) : 1;
    return { phase: t < AVANT.crise ? 'calme' : t < 0 ? 'crise' : debit > 0 ? 'eruption' : 'pause', seismes: t < AVANT.crise ? 0 : Math.round(AVANT.seismes * s), gonflement: Math.round(AVANT.depl * lisse(AVANT.sol, 0.4, t)), tremor: t < 0 ? 0 : tr };
  }
  function trace(x, e) {               /* le trait du sismogramme à l'instant x (secondes) : bruit de fond, secousses isolées, vibration continue */
    var a = Math.sin(x * 37.1) * 0.5 + Math.sin(x * 61.7 + 1.3) * 0.3 + Math.sin(x * 23.3 + 0.7) * 0.4, y = a * 0.03 + a * e.tremor * (0.75 + 0.25 * Math.sin(x * 1.7) * Math.sin(x * 0.61)), k = Math.floor(x / 0.55), r = Math.abs(Math.sin(k * 127.1) * 43758.5) % 1;
    if (e.phase === 'crise' && r > 0.35) { var u = x / 0.55 - k; y += Math.sin(x * 48) * Math.exp(-u * 5) * (0.3 + 0.7 * r); } else if (e.phase === 'pause' && r > 0.93) { y += Math.sin(x * 48) * Math.exp(-(x / 0.55 - k) * 5) * 0.25; }
    return borne(y, -1, 1);
  }

  /* ---- avril 2007 : le Dolomieu s'effondre (v2.1), calcul pur ----
   * const D = KwFX_LAVE.dolomieu(relief);  D.poser(h) -> relief.z suit l'heure h (depuis le 2 avril 2007, 10 h) ; D.poser(Infinity) : le cratère d'aujourd'hui
   * D.etat(h) : paliers, profondeur, volume (mesuré sur les points du relief). Le relief du Studio date d'AVANT 2007 : sans poser(), le trou manque.
   * Mesures : Michon et al. 2007 ; Derrien et al. 2020 ; Staudacher et al. ; Scientific Reports 2019. Forme du fond, éboulis et partage entre paliers : REPÈRES. */
  var D07 = { debut: 86.8, x: 135.4, y: 152.2, ax: 16.2, ay: 12, plein: 2480, bord: 2600, fond: 220, volume: 126.6 };
  var PALIERS = (function () { var t = [0], n; for (n = 0; n < 47; n++) t.push(t[n] + 0.5 + 1.5 * Math.exp(-n / 3) + (n > 20 ? 36.5 * Math.pow((n - 20) / 26, 5) : 0)); return t; })();
  var CREUX = [[0, 26], [3, 64], [8, 116], [14, 158], [30, 194], [96, 210], [200, 217], [330, 220]];   /* heures depuis le premier palier, mètres creusés sous l'ancien plancher (2 480 m) ; le bord le plus haut est à 2 600 m, d'où 340 m à la fin */
  function profondeur2007(h) { var t = h - D07.debut, k = 0, i, a, b; if (!(t >= 0)) return 0; while (k < PALIERS.length - 1 && PALIERS[k + 1] <= t) k++; t = t >= 330 ? 330 : PALIERS[k] < 200 ? PALIERS[k] : t; for (i = 1; i < CREUX.length; i++) if (t <= CREUX[i][0]) { a = CREUX[i - 1]; b = CREUX[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return D07.fond; }
  function dolomieu(R) {
    var l = R.l, x0 = Math.max(1, Math.floor(D07.x - 20)), x1 = Math.min(l - 2, Math.ceil(D07.x + 20)), y0 = Math.max(1, Math.floor(D07.y - 16)), y1 = Math.min(R.h - 2, Math.ceil(D07.y + 16)), L = [], x, y;
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { var u = (x - D07.x) / D07.ax, v = (y - D07.y) / D07.ay, a = Math.atan2(v, u), r = Math.hypot(u, v) / (1 + 0.045 * Math.sin(a * 3 + 1.1) + 0.03 * Math.sin(a * 5 + 0.4)), z = R.z[y * l + x]; if (r > 1.12) continue;
      L.push({ i: y * l + x, r: r, a: a, z: z, plein: z < D07.plein ? z + (D07.plein - z) * (1 - lisse(0.84, 1, r)) : z }); }
    function part(q, h) {                      /* 0 au bord, 1 au fond : parois raides, éboulis, fond ; les replats de l'est et du sud tiennent jusqu'au 10 avril */
      var t = h - D07.debut, s = 0.9 + 0.1 * lisse(14, 96, t), r = q.r / s, f = r >= 1 ? 0 : r < 0.5 ? 1 : r < 0.86 ? 1 - 0.36 * Math.pow((r - 0.5) / 0.36, 1.1) : 0.64 * Math.pow((1 - r) / 0.14, 0.5);
      var cote = Math.max(0, Math.cos(q.a - 0.5)), tient = (1 - lisse(20, 96, t)) * lisse(0.68, 0.78, r) * lisse(0.25, 0.6, cote); return f * (1 - 0.82 * tient); }
    var D = { debut: D07.debut, paliers: PALIERS.length, boite: [x0, x1, y0, y1], centre: [D07.x, D07.y],
      poser: function (h, quoi) { var p = h === Infinity ? D07.fond : profondeur2007(h), g = h === Infinity ? 1e4 : h, z = quoi || R.z; L.forEach(function (q) { z[q.i] = q.plein - p * (p > 0 ? part(q, g) : 0); }); return D; },
      creuser: function (p, quoi, g) { var z = quoi || R.z; g = g == null ? 1e4 : D07.debut + g; L.forEach(function (q) { z[q.i] = q.plein - p * (p > 0 ? part(q, g) : 0); }); return D; },      /* p : mètres sous l'ancien plancher */
      altitude: function (h) { var p = h === Infinity ? D07.fond : profondeur2007(h); return D07.plein - p; },
      etat: function (h) { var t = h - D07.debut, k = 0, p = profondeur2007(h), v = 0; while (k < PALIERS.length && PALIERS[k] <= t) k++; if (p > 0) L.forEach(function (q) { v += p * part(q, h); });
        return { avant: t < 0, palier: t < 0 ? 0 : k, paliers: PALIERS.length, prochain: k < PALIERS.length ? D07.debut + PALIERS[k] : null, profondeur: p > 0 ? D07.bord - D07.plein + p : 0, creuse: p, volume: v * R.pas * R.pas, fini: t >= 330 }; } };
    return D;
  }

  /* ---- la surveillance (v2.1), calcul pur ---- stations sismiques du réseau PF de l'OVPF-IPGP (doi 10.18715/REUNION.PF, ws.resif.fr), calées sur le relief : écart d'altitude médian de 3 m */
  var STATIONS = [['BON', 115.5, 138.5, 2552], ['BOR', 106.3, 160.9, 2540], ['C98', 213.4, 15.8, 1639], ['CFN', 191.5, 136.6, 1872], ['CRA', 257.1, 87.4, 998], ['CSS', 43.6, 159.5, 2193], ['DSO', 129.6, 166.4, 2517], ['ENO', 74.3, 125.7, 2240], ['FJS', 153.6, 106.6, 2123], ['FOR', 143.2, 207.8, 2049], ['GBS', 319.8, 245.3, 471], ['GPN', 241.5, 138.8, 1413], ['GPS', 268.2, 225.1, 1004], ['HDL', 352.6, 173, 242], ['HIM', 147.6, 49.2, 1958], ['PVD', 210, 211, 1694], ['RVA', 85.4, 181, 2231], ['SFR', 131.1, 138.5, 2530], ['SNE', 140.8, 136.7, 2505], ['FRE', 75.3, 20.2, 1775]];
  function stations() { return STATIONS.map(function (s) { return { code: s[0], x: s[1], y: s[2], z: s[3], retiree: s[0] === 'PVD' || s[0] === 'GPS' }; }); }      /* PVD et GPS : retirées en 2026, la lave approchait */
  /* un séisme en (x, y) points et z mètres : à quelle seconde et avec quelle force chaque station le sent. Vitesse des ondes P : 3,5 km/s, REPÈRE */
  function ondes(q, R) { var pas = R ? R.pas : 35.656, V = 3.5, F = q.force == null ? 1 : q.force; return stations().filter(function (s) { return !s.retiree || q.toutes; }).map(function (s) { var d = Math.hypot((s.x - q.x) * pas, (s.y - q.y) * pas, s.z - q.z) / 1000; return { code: s.code, x: s.x, y: s.y, km: d, t: d / V, s: d / V * 1.73, a: F * Math.min(1, Math.pow(1.6 / Math.max(0.6, d), 1.35)) }; }).sort(function (a, b) { return a.t - b.t; }); }
  /* le trait d'une station, u secondes après le séisme : silence, onde P, onde S plus forte, puis la queue */
  function onde(o, u) { var b = Math.sin(u * 91 + o.km * 7) * 0.02, p = u - o.t, s = u - o.s; if (p > 0) b += o.a * 0.4 * Math.exp(-p * 1.7) * Math.sin(p * 74); if (s > 0) b += o.a * Math.exp(-s * 1.05) * Math.sin(s * 47 + 0.4) * Math.min(1, s * 9); return borne(b, -1, 1); }
  /* où est le séisme ? on essaie chaque point du relief : le bon est celui où les heures d'arrivée collent (moindres carrés) */
  function localiser(arrivees, o) { o = o || {}; var pas = o.pas || 35.656, m = { e: 1e9 }, x, y, z; for (z = o.zMax == null ? 2400 : o.zMax; z >= -1500; z -= 300) for (y = 60; y < 260; y += 5) for (x = 50; x < 300; x += 5) { var S0 = 0, S1 = 0, n = arrivees.length, i, r; for (i = 0; i < n; i++) { var a = arrivees[i], st = a.st; r = a.t - Math.hypot((st.x - x) * pas, (st.y - y) * pas, st.z - z) / 3500; S0 += r; S1 += r * r; } var e = S1 / n - S0 * S0 / n / n; if (e < m.e) m = { e: e, x: x, y: y, z: z, t0: S0 / n }; } return m; }

  /* ---- les niveaux du dispositif ORSEC volcan (arrêté préfectoral n° 2242 du 8 novembre 2021) ---- */
  var NIVEAUX = [
    { id: 'vigilance', nom: 'Vigilance volcanique', veut: 'Le volcan peut se réveiller dans les jours ou les semaines qui viennent.', enclos: 'ouvert', dit: 'La partie haute de l\'Enclos reste ouverte, sur les sentiers balisés.', rn2: 'ouverte' },
    { id: '1', nom: 'Alerte 1', veut: 'Éruption probable ou imminente.', enclos: 'ferme', dit: 'L\'Enclos est fermé. Les randonneurs qui s\'y trouvent sont évacués.', rn2: 'ouverte' },
    { id: '2-1', nom: 'Alerte 2-1', veut: 'Éruption dans l\'Enclos, sans menace pour les habitants ni la route.', enclos: 'ferme', dit: 'L\'Enclos est fermé. On regarde l\'éruption de loin.', rn2: 'ouverte' },
    { id: '2-2', nom: 'Alerte 2-2', veut: 'Éruption dans l\'Enclos, avec une menace, par exemple pour la route.', enclos: 'ferme', dit: 'L\'Enclos est fermé.', rn2: 'fermee' },
    { id: '2-3', nom: 'Alerte 2-3', veut: 'Éruption hors de l\'Enclos : des habitants sont menacés.', enclos: 'ferme', dit: 'L\'Enclos est fermé. Des quartiers peuvent être évacués.', rn2: 'fermee' },
    { id: 'sauvegarde', nom: 'Phase de sauvegarde', veut: 'L\'éruption est finie, mais le terrain reste dangereux.', enclos: 'ferme', dit: 'Des équipes vérifient les sentiers avant de rouvrir.', rn2: 'ouverte' }];
  /* 2026, en heures depuis le 13 février 10 h : communiqués de la préfecture et de l'OVPF. La route a été fermée cinq heures après le passage en 2-2. */
  var ALERTES26 = [[-1e9, 'vigilance', 'depuis le 27 janvier'], [0.17, '2-1', '13 février, 10 h 10'], [648, '2-2', '12 mars, 10 h'], [1940, 'sauvegarde', '5 mai, 6 h'], [1997, 'vigilance', '7 mai, 15 h']];
  function alerte(h) { var a = ALERTES26[0]; ALERTES26.forEach(function (z) { if (h >= z[0]) a = z; }); var n = NIVEAUX.filter(function (z) { return z.id === a[1]; })[0], r = {}; for (var k in n) r[k] = n[k]; r.depuis = a[2]; if (a[1] === '2-2' && h < 653) r.rn2 = 'ouverte'; return r; }

  /* ---- le volcan en coupe (v2.1), calcul pur : ce qui se passe dessous, de 0 (calme) à 1 ----
   * Mesuré : réservoir autour du niveau de la mer, 1,5 à 2 km sous le sommet (OVPF) ; toit vers 300 m d'altitude, 1,4 km sur 1 km (Peltier et al.) ; séismes profonds 6 à 8 km sous la mer, à l'ouest.
   * SUPPOSÉ : la forme du réservoir, son épaisseur, le tracé exact de la fissure. mode 'ordinaire' (13 février 2026) ou 'effondrement' (avril 2007). */
  var DESSOUS = { x: 134, reservoir: { y: 152, haut: 300, bas: -260, demi: 500 }, sortie: { x: 133, y: 204 }, profond: [-8000, -6000] };
  var AGESC = { ordinaire: [
    { id: 'calme', de: 0, nom: 'Le calme', texte: 'Le magma attend dans une poche, près de 2 km sous le sommet, à peu près au niveau de la mer.' },
    { id: 'recharge', de: 0.16, nom: 'La poche se remplit', texte: 'Du magma arrive d\'en bas. La poche gonfle, et tout le sommet avec elle : quelques centimètres, que seuls les instruments sentent.' },
    { id: 'crise', de: 0.36, nom: 'La roche craque', texte: 'La pression devient trop forte. Le 13 février 2026, 247 séismes sont comptés en 35 minutes.' },
    { id: 'montee', de: 0.5, nom: 'Le magma monte', texte: 'Il ouvre une fissure mince comme une feuille : environ un mètre de large, plusieurs centaines de mètres de long. Il fait moins de 2 km.' },
    { id: 'eruption', de: 0.7, nom: 'La terre s\'ouvre', texte: 'La lave sort sur le flanc, souvent loin du sommet. En se vidant, la poche se dégonfle un peu.' },
    { id: 'fin', de: 0.92, nom: 'La fissure se fige', texte: 'La lave restée dans la fissure devient une lame de roche dure : un dyke. Il y en a des centaines, l\'un à côté de l\'autre, dans le volcan.' }],
  effondrement: [
    { id: 'plein', de: 0, nom: 'Le 2 avril 2007', texte: 'Le cratère Dolomieu est rempli de vieille lave, presque à ras bord. La poche est pleine.' },
    { id: 'vidange', de: 0.18, nom: 'La poche se vide', texte: 'Le magma s\'échappe de côté et sort 7 km plus bas, au Grand Brûlé, à 590 m d\'altitude. Sous le sommet, le toit n\'est plus porté.' },
    { id: 'chute', de: 0.42, nom: 'Le toit tombe', texte: 'Dans la nuit du 5 au 6 avril, à 0 h 48, la colonne de roche descend d\'un coup, comme un piston. Puis encore, et encore : 48 fois.' },
    { id: 'pousse', de: 0.7, nom: 'Le piston pousse', texte: 'En tombant, la roche chasse le magma. Le 6 avril, au Grand Brûlé, la lave jaillit à 200 m de haut.' },
    { id: 'trou', de: 0.92, nom: 'Le grand trou', texte: 'Le Dolomieu est devenu un gouffre de 340 m, long de 1 100 m. C\'est lui qu\'on voit aujourd\'hui du bord.' }] };
  function ageCoupe(t, mode) { var L = AGESC[mode] || AGESC.ordinaire, a = L[0]; L.forEach(function (x) { if (t >= x.de) a = x; }); return a; }
  function dessous(t, mode) { t = borne(+t || 0, 0, 1);
    if (mode === 'effondrement') { var c = borne((t - 0.42) / 0.5, 0, 1), k = Math.floor(c * 12 + 1e-6), p = c <= 0 ? 0 : Math.pow((k + lisse(0, 0.35, c * 12 - k)) / 12.35, 0.62); p = c >= 1 ? 1 : Math.min(1, p); return { plein: 1 - 0.3 * lisse(0.18, 0.42, t) - 0.25 * p, gonfle: 0, seismes: t > 0.3 && t < 0.92 ? 0.5 + 0.5 * (c > 0 ? 1 : 0) : 0, tete: 0, ouvert: 0, fige: 0, fontaine: 0, cote: lisse(0.16, 0.3, t) * (1 - lisse(0.93, 1, t)) * (0.55 + 0.45 * lisse(0.6, 0.72, t)), piston: p * D07.fond, secoue: c > 0 && c < 1 ? 1 - lisse(0, 0.4, c * 12 - k) : 0, profond: 0 }; }
    var r = lisse(0.16, 0.42, t), e = lisse(0.7, 0.74, t) * (1 - lisse(0.9, 0.95, t));
    return { plein: 0.62 + 0.38 * r - 0.22 * lisse(0.72, 0.92, t), gonfle: r * (1 - 0.6 * lisse(0.72, 0.92, t)), seismes: 0.12 * r + lisse(0.34, 0.4, t) * (1 - lisse(0.7, 0.76, t)), tete: lisse(0.48, 0.71, t), ouvert: lisse(0.48, 0.56, t), fige: lisse(0.92, 1, t), fontaine: e, cote: 0, piston: 0, secoue: 0, profond: lisse(0.12, 0.2, t) * (1 - lisse(0.7, 0.85, t)) }; }

  /* ---- cinq roches à comparer (v2.1) : modèles/roches-volcan.glb, 1 unité = 1 cm ---- */
  var ROCHESV = [
    { id: 'corde', nom: 'La lave cordée', dit: 'Une lave très fluide, qui coule doucement. Sa peau refroidit, reste souple et se plisse comme un drap qu\'on pousse.', ou: 'Tu en vois près du Pas de Bellecombe, sur le sentier du Formica Leo.' },
    { id: 'graton', nom: 'Les gratons', dit: 'Une lave qui avance vite ou qui a déjà perdu du gaz. La croûte casse, roule et se hérisse. À La Réunion on dit gratons ; ailleurs, on dit aa.', ou: 'Ça coupe les chaussures et les mains : on ne marche pas dessus.' },
    { id: 'scorie', nom: 'La scorie', dit: 'De la mousse de lave, projetée en l\'air et figée d\'un coup. Les trous sont des bulles de gaz. Elle est très légère.', ou: 'Ce sont elles qui construisent les cônes, comme le Formica Leo.' },
    { id: 'bombe', nom: 'La bombe', dit: 'Un paquet de lave encore molle lancé par le volcan. Il prend sa forme en vol et s\'aplatit en retombant.', ou: 'Celle-ci est inspirée d\'une bombe du Piton Chisny, montrée à la Maison du Volcan.' },
    { id: 'oceanite', nom: 'L\'océanite', dit: 'Une lave pleine d\'olivine, des cristaux vert doré nés en profondeur. L\'éruption de 2007 en a sorti beaucoup.', ou: 'Quand la mer casse cette roche, il reste les cristaux : c\'est le sable vert du Tremblet.' }];

  /* ---- rendu three.js (WebGLRenderer) ---- */
  var BRUIT = [
    'float kwH(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x*p.y); }',
    'vec2 kwH2(vec2 p){ float n = kwH(p); return vec2(n, kwH(p + n + 17.1)); }',
    'float kwB(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(kwH(i), kwH(i + vec2(1., 0.)), f.x), mix(kwH(i + vec2(0., 1.)), kwH(i + vec2(1., 1.)), f.x), f.y); }',
    'float kwF(vec2 p){ return kwB(p)*.55 + kwB(p*2.03 + 7.1)*.28 + kwB(p*4.1 + 3.7)*.17; }',
    '/* plaques de croûte : x = teinte de la plaque, y = distance au bord (0 dans la fente) */',
    'vec2 kwPlaques(vec2 p){ vec2 ip = floor(p), fp = fract(p); float d1 = 8., d2 = 8., id = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 r = g + kwH2(ip + g) - fp; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = kwH(ip + g + 3.3); } else if (d < d2) d2 = d; } return vec2(id, sqrt(d2) - sqrt(d1)); }',
    'vec3 kwCorpsNoir(float x){ x = clamp(x, 0., 1.3); return vec3(smoothstep(.1, .46, x), smoothstep(.42, 1.1, x)*.62, smoothstep(.85, 1.35, x)*.3) * (.16 + 5.2*x*x*x); }'
  ].join('\n');
  var VS_SOL = [
    'uniform sampler2D tDyn, tVit; uniform float uEpMax, uFigeMax, uExag, uPosee; varying vec2 vUv; varying vec3 vMonde; varying vec3 vLocal; varying float vLave;',
    '#include <common>', '#include <fog_pars_vertex>',
    'void main(){ vUv = uv; vec4 dn = texture2D(tDyn, uv); float ep = dn.r*dn.r*uEpMax, fg = dn.b*dn.b*uFigeMax; vLave = ep;',
    '  vec3 p = position; vLocal = position; p.y = (p.y + ep + fg + texture2D(tVit, uv).a*4.25) * uExag; vec4 mp = modelMatrix * vec4(p, 1.); vMonde = mp.xyz; if (uPosee > .5) mp.xyz = cameraPosition + (mp.xyz - cameraPosition)*.9955; vec4 mvPosition = viewMatrix * mp; gl_Position = projectionMatrix * mvPosition;',
    '  #include <fog_vertex>', '}'
  ].join('\n');
  var FS_SOL = [
    'uniform sampler2D tDyn, tVit, tNor, tSol; uniform vec2 uTexel, uTaille; uniform float uEpMax, uFigeMax, uTemps, uLueur, uPas, uEchelle, uExag, uMouille, uGain, uPosee, uAvecNuages, uEmis, uSous, uLaves, uRet; uniform sampler2D tNua, tRet; uniform vec2 uVise;',
    'uniform vec3 uSoleilDir, uSoleilCol, uCiel, uRebond; uniform vec2 uDemi; varying vec2 vUv; varying vec3 vMonde; varying vec3 vLocal; varying float vLave;',
    '#include <common>', '#include <fog_pars_fragment>', BRUIT,
    'float epais(vec2 u){ vec4 d = texture2D(tDyn, u); return d.r*d.r*uEpMax + d.b*d.b*uFigeMax; }',
    'void main(){',
    '  vec2 m = vUv * uTaille * uPas;                                  /* mètres sur le terrain */',
    '  vec2 uvL = vUv + (vec2(kwB(m/23.), kwB(m/23. + 5.3)) - .5) * uTexel * 1.5;      /* le bord de la coulée ne suit pas la grille du relief */',
    '  vec4 dn = texture2D(tDyn, uvL); float ep = dn.r*dn.r*uEpMax, T = dn.g, fg = dn.b*dn.b*uFigeMax, cr = dn.a;',
    '  float dist = length(cameraPosition - vMonde) / uEchelle;        /* mètres jusqu\'à l\'œil */',
    '  /* normale : relief, bosse de la lave, grain de la roche qui s\'efface au loin */',
    '  vec3 n = texture2D(tNor, vUv).xyz * 2. - 1.;',
    '  float ex = epais(vUv + vec2(uTexel.x, 0.)) - epais(vUv - vec2(uTexel.x, 0.)), ez = epais(vUv + vec2(0., uTexel.y)) - epais(vUv - vec2(0., uTexel.y));',
    '  n = normalize(n + vec3(-ex, 0., -ez) / (2.*uPas) * 1.4);',
    '  float pres = 1. - smoothstep(250., 2600., dist), g1 = kwF(m/5.5), g2 = kwF(m/38. + 11.);',
    '  vec2 gr = vec2(kwF(m/5.5 + vec2(.35, 0.)) - g1, kwF(m/5.5 + vec2(0., .35)) - g1) * pres * 2.2 + vec2(kwF(m/38. + vec2(11.3, 11.)) - g2, kwF(m/38. + vec2(11., 11.3)) - g2) * 1.2;',
    '  n = normalize(n + vec3(-gr.x, 0., -gr.y)); n = normalize(vec3(n.x, n.y / max(uExag, .2), n.z));',
    '  vec3 alb = texture2D(tSol, vUv).rgb; alb *= .86 + .28*g2;',
    '  float pres2 = 1. - smoothstep(60., 900., dist); alb *= 1. + ((g1 - .5)*.55 + (kwF(m/1.4 + 3.) - .5)*.5*pres2) * pres;      /* de près, le grain du sol prend le relais de l\'image */',
    '  /* au-delà de la découpe : une terre unie, sans détail, que la brume efface */',
    '  float dehors = clamp((max(abs(vLocal.x) - uDemi.x, abs(vLocal.z) - uDemi.y) + 420.) / 420., 0., 1.); dehors *= dehors;      /* le fondu se fait à l\'intérieur du bord : la jupe n\'étire jamais l\'image du sol */',
    '  alb = mix(alb, vec3(.06, .072, .05) * (.8 + .4*kwF(vLocal.xz/900.)), dehors); n = normalize(mix(n, vec3(0., 1., 0.), dehors));',
    '  /* la lave : plaques de croûte emportées par le courant (deux phases fondues), fentes qui rougeoient */',
    '  float couvert = smoothstep(.03, .22, ep + fg), coule = smoothstep(.03, .25, ep);',
    '  vec4 vt = texture2D(tVit, vUv); float tt = vt.b*2.55, clos = 1. - exp(-tt*5.); vec2 vit = (vt.rg - .5) * 2.; float allure = length(vit);',
    '  float ph = fract(uTemps*.11), ph2 = fract(ph + .5); vec2 q = m / 7.;',
    '  vec2 pA = kwPlaques(q - vit*ph*7.), pB = kwPlaques(q - vit*ph2*7. + 3.7); float fondu = abs(1. - 2.*ph);',
    '  vec2 pl = mix(pA, pB, fondu), gros = kwPlaques(m/46. - vit*ph*1.2);',
    '  float fin = 1. - smoothstep(.2, .85, max(fwidth(q.x), fwidth(q.y)));          /* de loin, les plaques se fondent en leur moyenne */',
    '  float teinte = mix(.5, pl.x, fin)*.6 + gros.x*.4, bord = mix(.22, pl.y, fin);',
    '  float croute = clamp(cr*1.5 - .2 + (teinte - .5)*.8 + (.55 - T)*.9, 0., 1.);       /* la croûte vient de la simulation : lave lente = croûte */',
    '  float fente = (1. - smoothstep(0., .07 + .3*T, bord)) * fin + (1. - smoothstep(0., .1, gros.y)) * .55;',
    '  float chaud = T * mix(1., .1, croute) + min(1., fente) * T * .95 * croute;',
    '  float courant = mix(kwF(q*.5 - vit*ph*5.), kwF(q*.5 - vit*ph2*5. + 2.1), fondu);       /* des veines plus chaudes emportées par le courant */',
    '  chaud *= 1. - .8*clos;                                      /* sous un toit épais, la surface est sombre : la lave passe dessous */',
    '  vec3 emis = kwCorpsNoir(chaud * (.58 + .52*courant)) * coule;',
    '  emis += kwCorpsNoir(T * 1.05 * min(1., fente)) * smoothstep(.34, .62, T) * (1. - coule) * couvert * .55 * clamp(uLueur*1.6 - .75, 0.08, 1.) * (1. - clos);      /* la roche figée garde un cœur rouge dans ses fentes */',
    '  /* roche fraîche : presque noire, lisse et un peu brillante quand elle était très fluide (lave cordée), mate sinon (gratons) */',
    '  float cordee = kwB(m/3. + vec2(g2*6., 0.));',
    '  vec3 frais = vec3(.013, .012, .0125) * (.7 + .6*cordee) + vec3(.006)*g1;',
    '  frais *= mix(1., .72 + .6*pl.x, fin) * (1. - .55*(1. - smoothstep(0., .12, bord))*fin);          /* dalles et gratons : chaque plaque a sa teinte, les joints sont sombres */',
    '  if (uLaves > .5 && couvert > .01) {      /* deux laves : cordée et lisse sur les replats, gratons sur les pentes et quand le courant est vif */',
    '    vec2 pe = texture2D(tNor, vUv).xz*2. - 1.; float raide = smoothstep(.14, .34, length(pe)), grat = clamp(raide*.85 + smoothstep(.22, .55, allure)*.4 + (kwB(m/70. + 3.) - .5)*.55, 0., 1.), px = 1. - smoothstep(220., 1100., dist);',
    '    vec2 dv = normalize(pe + vec2(.001, .002)); float le = dot(m, dv), tr = dot(m, vec2(-dv.y, dv.x)), lob = kwB(vec2(tr/6.5, le/11.))*7., arc = le*1.35 + lob + 1.4*sin(tr*.9 + kwB(m/5.)*5.), co = sin(arc*2.1), co2 = cos(arc*2.1); float rug = kwF(m/1.05) + .6*kwF(m/.42);',
    '    vec2 bo = dv*co2*.75*(1. - grat) - (vec2(kwF(m/1.05 + vec2(.2, 0.)) + .6*kwF(m/.42 + vec2(.5, 0.)), kwF(m/1.05 + vec2(0., .2)) + .6*kwF(m/.42 + vec2(0., .5))) - rug)*3.6*grat; n = normalize(n + vec3(bo.x, 0., bo.y)*px*couvert);',
    '    frais = mix(vec3(.030, .031, .036)*(.75 + .35*co), vec3(.017, .0145, .0135)*(.45 + 1.1*rug), grat); cordee = 1. - grat; emis *= mix(1., .82 + .36*rug, grat*px); }',
    '  alb = mix(alb, frais, couvert);',
    '  vec3 codeRet = vec3(0.); float ret = texture2D(tRet, vUv).r; if (uRet > .001 && ret > .002) { float br = kwF(vec2(m.x/2.1 + m.y*.2, m.y/.5)), dr = clamp(ret*1.6, 0., 1.); alb = mix(alb, vec3(.36, .235, .07)*(.7 + .7*br), dr*smoothstep(.32, .62, br + dr*.25)*.20*pres); float ba = ceil(clamp(ret, 0., 1.)*4. - .12)/4.; codeRet = mix(vec3(.55, .30, .10), vec3(1., .80, .22), ba)*step(.12, ba)*(.72 + .28*step(.35, fract((m.x + m.y)/46.))); }',
    '  alb *= 1. - .35*uMouille;                                              /* sol mouillé par la pluie */',
    '  float ndl = max(dot(n, uSoleilDir), 0.);',
    '  vec3 dif = uSoleilCol * ndl + mix(uRebond, uCiel, n.y*.5 + .5);',
    '  vec3 v = normalize(cameraPosition - vMonde), hv = normalize(v + uSoleilDir);',
    '  float brillant = pow(max(dot(n, hv), 0.), 20.) * (.025 + .1*couvert*cordee*(1. - croute*.4) + .1*uMouille) * ndl;',
    '  vec3 c = alb * dif + uSoleilCol * brillant;',
    '  /* la lave éclaire ce qui l\'entoure : la chaleur floue des points voisins */',
    '  vec4 fl = texture2DLodEXT(tDyn, vUv, 2.6), fl2 = texture2DLodEXT(tDyn, vUv, 4.9);',
    '  float halo = fl.g * fl.g * (.4 + fl.r) * uLueur, loin = fl2.g * (.3 + fl2.r) * uLueur * uLueur;     /* près : net ; loin : la lueur rouge que la nuit laisse voir */',
    '  vec3 rouge = (alb + .02) * vec3(1., .33, .07) * (halo * 9. + loin * 5.) * (1. - coule*.7); if (uPosee > .5) { vec2 be = min(vUv, 1. - vUv)*uTaille; rouge *= smoothstep(1., 26., min(be.x, be.y)); } c += rouge;',
    '  if (uSous > .001) { float file = smoothstep(.25, .6, tt), vif = smoothstep(.3, .5, T) * smoothstep(.25, .6, ep), onde = .8 + .2*sin((length(m - uTaille*uPas*vec2(.3, .5)))/26. - uTemps*3.2); vec3 sous = mix(vec3(.10, .36, .62), vec3(2.4, .62, .07) * onde, vif); float vis = file * max(vif, smoothstep(.1, .3, vt.a)); c = mix(c, c*.3, uSous*.7*(1. - vis)); c = mix(c, sous*.55/max(uGain, .05), uSous*vis*.9); }      /* « voir sous le toit » : orange = la lave passe, bleu = tunnel vide */',
    '  c += emis*uEmis; if (uRet > 1.5) c = mix(c, codeRet/max(uGain, .05)*.62, clamp(codeRet.r*2., 0., .62)*(1. - coule)); c *= uGain;      /* retombées de cheveux : code de couleurs, pas ce que l\'œil verrait */',
    '  if (uPosee > .5 && couvert + max(rouge.r, 0.)*uGain < .004) discard;',
    '  gl_FragColor = vec4(c, 1.);',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '  #include <fog_fragment>',
    '  if (uPosee > .5) { float jour = uAvecNuages > .5 ? texture2D(tNua, gl_FragCoord.xy/uVise).a : 1.; gl_FragColor = vec4(mix(rouge*uGain, gl_FragColor.rgb, couvert), couvert) * mix(.12, 1., jour); }', '}'
  ].join('\n').replace(/texture2DLodEXT/g, 'textureLod');
  var VS_JET = [
    'attribute vec4 graine; uniform vec3 uOrigine; uniform float uTemps, uForce, uEchelle, uHaut, uTaille; varying float vAge; varying float vG;',
    'void main(){ float vie = .9 + graine.x*1.6, t = fract(uTemps/vie + graine.w); vAge = t; vG = graine.y;',
    '  float a = graine.z * 6.2832, ouv = .1 + graine.y*graine.y*.42, v0 = (34. + 40.*graine.x) * (.55 + .45*uForce);',
    '  vec3 dir = normalize(vec3(cos(a)*ouv, 1., sin(a)*ouv)); float s = t*vie*1.25;',
    '  vec3 p = dir*v0*s - vec3(0., 4.9*s*s*1.7, 0.); p.y = max(p.y, -1.);',
    '  vec4 mv = modelViewMatrix * vec4(uOrigine + p*uEchelle, 1.); gl_Position = projectionMatrix * mv;',
    '  gl_PointSize = max(1.6, uTaille * (5. + 7.*graine.y) * (1. - t*.55) * uEchelle * uHaut / -mv.z) * step(.001, uForce); }'
  ].join('\n');
  var FS_JET = [
    'varying float vAge; varying float vG;', BRUIT,
    'void main(){ vec2 d = gl_PointCoord - .5; float r = dot(d, d)*4.; if (r > 1.) discard; float a = (1. - r); a *= a;',
    '  vec3 c = kwCorpsNoir(1.12 - vAge*.78 - vG*.12) * 1.5; gl_FragColor = vec4(c * a, a);',
    '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'
  ].join('\n');
  var VS_FUM = [
    'attribute vec4 graine; uniform vec3 uOrigine, uVent; uniform float uTemps, uForce, uEchelle, uHaut, uHauteur, uLarge; varying float vAge; varying float vG;',
    'void main(){ float vie = 16. + graine.x*10., t = fract(uTemps/vie + graine.w); vAge = t; vG = graine.y; float a = graine.z*6.2832;',
    '  float mont = uHauteur * (1. - exp(-t*2.6)) * (.75 + .5*graine.x), etal = uLarge * (.3 + t*2.4) * (.4 + 1.2*graine.y);',
    '  vec3 p = vec3(cos(a)*etal, mont, sin(a)*etal) + uVent * (t*t*uHauteur*1.5 + t*uHauteur*.3);',
    '  p.xz += vec2(sin(uTemps*.21 + graine.z*9.), cos(uTemps*.17 + graine.x*7.)) * uLarge * .35 * t;',
    '  vec4 mv = modelViewMatrix * vec4(uOrigine + p*uEchelle, 1.); gl_Position = projectionMatrix * mv;',
    '  gl_PointSize = min(380., uLarge * (1.6 + 5.5*t) * (.7 + .6*graine.y) * uEchelle * uHaut / -mv.z) * step(.001, uForce); }'
  ].join('\n');
  var FS_FUM = [
    'uniform vec3 uTeinte, uDessous; uniform float uForce, uGaz; varying float vAge; varying float vG;', BRUIT,
    'void main(){ vec2 d = gl_PointCoord - .5; if (uGaz > .01) { vec2 w = gl_PointCoord*2.6 + vG*17.; d += (vec2(kwF(w + vAge*3.), kwF(w + 7.3 - vAge*2.)) - .5)*.42*uGaz; } float r = dot(d, d)*4.; if (r > 1.) discard; float a = (1. - r); a = a*a*(.55 + .45*vG);',
    '  a *= smoothstep(0., .08, vAge) * (1. - smoothstep(.4, 1., vAge)) * .2 * uForce;',
    '  vec3 c = uTeinte * (.72 + .5*vG) * (.75 + .35*(.5 - d.y)) + uDessous * (1. - smoothstep(0., .3, vAge)) * (.5 + d.y);',
    '  if (uGaz > .01) { c = mix(c, c*vec3(.80, .95, 1.22), .75*uGaz*(1. - .5*vAge)); a *= mix(1., .55 + .9*kwF(gl_PointCoord*4.3 + vG*31. + vAge*2.), uGaz); }      /* gaz soufrés : voile bleuté près de la bouche */',
    '  gl_FragColor = vec4(c, a);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'
  ].join('\n');

  function creer(o) {
    o = o || {}; var T3 = o.THREE, S = o.simulation;
    if (!voulu() || !T3 || !S || !o.scene) return null;
    var R = S.relief, l = R.l, h = R.h, pas = R.pas, n = l * h, ech = o.echelle || 0.01, exag = o.exag || 1, EPMAX = 14, FIGEMAX = 40, C = S.champs, i, x, y,
        qual = o.qualite == null ? 2 : o.qualite, grp = new T3.Group(), libere = [], temps = 0, derPas = -1, hautPx = 800;
    grp.scale.setScalar(ech); o.scene.add(grp);
    /* le terrain : un point de maillage par point du relief (un sur deux en qualité légère) */
    var saut = qual < 1 ? 2 : 1, gl2 = Math.floor((l - 1) / saut), gh2 = Math.floor((h - 1) / saut), geo = new T3.PlaneGeometry(1, 1, gl2 + 2, gh2 + 2), pos = geo.attributes.position, uv = geo.attributes.uv, k = 0, profond = C.sol0.some(function (v) { return v < -5; }), loin = o.posee ? 0 : Math.max(l, h) * pas * 5, voile = o.voile || null;
    /* un rang de plus tout autour : le bord du relief est prolongé très loin à la même altitude, pour que l'île ne s'arrête pas au bord de la découpe */
    for (y = 0; y <= gh2 + 2; y++) for (x = 0; x <= gl2 + 2; x++, k++) {
      var cx = Math.min(gl2, Math.max(0, x - 1)) * saut, cy = Math.min(gh2, Math.max(0, y - 1)) * saut;
      var dehors = x === 0 || y === 0 || x === gl2 + 2 || y === gh2 + 2, large = profond && x === gl2 + 2;      /* mer profonde : à l'est, le bord plonge au lieu de se prolonger */
      pos.setXYZ(k, (cx - (l - 1) / 2) * pas + (x === 0 ? -loin : x === gl2 + 2 ? (large ? 300 : loin) : 0), large ? -90 : C.sol0[cy * l + cx] * (dehors && loin ? 0.55 : 1), (cy - (h - 1) / 2) * pas + (y === 0 ? -loin : y === gh2 + 2 ? loin : 0)); uv.setXY(k, (cx + 0.5) / l, (cy + 0.5) / h);
    }
    pos.needsUpdate = true; uv.needsUpdate = true; geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.2;
    var bDyn = new Uint8Array(n * 4), bVit = new Uint8Array(n * 4), bNor = new Uint8Array(n * 4);
    for (i = 0; i < n; i++) { bVit[i * 4] = bVit[i * 4 + 1] = 128; bDyn[i * 4 + 3] = 255; }
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var xa = Math.max(0, x - 1), xb = Math.min(l - 1, x + 1), ya = Math.max(0, y - 1), yb = Math.min(h - 1, y + 1), nx = -(C.sol0[y * l + xb] - C.sol0[y * l + xa]) / ((xb - xa) * pas), nz = -(C.sol0[yb * l + x] - C.sol0[ya * l + x]) / ((yb - ya) * pas), nn = Math.hypot(nx, 1, nz); i = (y * l + x) * 4; bNor[i] = (nx / nn * 0.5 + 0.5) * 255; bNor[i + 1] = (1 / nn * 0.5 + 0.5) * 255; bNor[i + 2] = (nz / nn * 0.5 + 0.5) * 255; bNor[i + 3] = 255; }
    function tex(buf, mip) { var t = new T3.DataTexture(buf, l, h, T3.RGBAFormat, T3.UnsignedByteType); t.magFilter = T3.LinearFilter; t.minFilter = mip ? T3.LinearMipmapLinearFilter : T3.LinearFilter; t.generateMipmaps = !!mip; t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; t.needsUpdate = true; libere.push(t); return t; }
    var tDyn = tex(bDyn, true), tVit = tex(bVit, false), tNor = tex(bNor, false), tSol = o.sol || null;
    if (!tSol) { var gris = new Uint8Array([70, 64, 60, 255]); tSol = new T3.DataTexture(gris, 1, 1, T3.RGBAFormat, T3.UnsignedByteType); tSol.colorSpace = T3.SRGBColorSpace; tSol.needsUpdate = true; libere.push(tSol); }
    var U = T3.UniformsUtils.merge([T3.UniformsLib.fog, {
      uEpMax: { value: EPMAX }, uFigeMax: { value: FIGEMAX }, uExag: { value: exag }, uTemps: { value: 0 }, uLueur: { value: 1 }, uPas: { value: pas }, uEchelle: { value: ech }, uMouille: { value: 0 }, uGain: { value: 1 }, uPosee: { value: o.posee ? 1 : 0 }, uAvecNuages: { value: 0 }, uEmis: { value: 1 }, uSous: { value: 0 }, uLaves: { value: 0 }, uRet: { value: 0 }, uVise: { value: new T3.Vector2(1, 1) },
      uTexel: { value: new T3.Vector2(1 / l, 1 / h) }, uTaille: { value: new T3.Vector2(l, h) }, uDemi: { value: new T3.Vector2((l - 1) / 2 * pas, (h - 1) / 2 * pas) },
      uSoleilDir: { value: new T3.Vector3(0.5, 0.7, 0.3).normalize() }, uSoleilCol: { value: new T3.Color(2.6, 2.4, 2.1) }, uCiel: { value: new T3.Color(0.5, 0.62, 0.8) }, uRebond: { value: new T3.Color(0.16, 0.13, 0.1) }
    }]);
    U.tDyn = { value: tDyn }; U.tVit = { value: tVit }; U.tNor = { value: tNor }; U.tSol = { value: tSol }; var tRet = new T3.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, T3.RGBAFormat, T3.UnsignedByteType), bRet = null; tRet.needsUpdate = true; libere.push(tRet); U.tRet = { value: tRet }; var UG = { value: 0 }; U.tNua = voile ? voile.tNua : { value: null }; if (voile) { U.uVise = voile.uEcran; U.uAvecNuages = voile.uAvecNuages; }
    var mat = new T3.ShaderMaterial({ uniforms: U, vertexShader: VS_SOL, fragmentShader: FS_SOL, fog: true, transparent: !!o.posee, depthWrite: !o.posee, premultipliedAlpha: !!o.posee }), sol = new T3.Mesh(geo, mat);
    sol.frustumCulled = false; if (o.posee) sol.renderOrder = 3; grp.add(sol); libere.push(geo, mat);
    /* la mer : un grand plan à l'altitude zéro, éclairé par les lumières de la scène */
    var mer = null;
    if (o.mer !== false) { var gm = new T3.PlaneGeometry(l * pas * 6, h * pas * 6), mm = new T3.MeshStandardMaterial({ color: new T3.Color(o.merCouleur || '#0c3044'), roughness: 0.16, metalness: 0.05 }); mer = new T3.Mesh(gm, mm); mer.rotation.x = -Math.PI / 2; mer.position.y = 0.4; grp.add(mer); libere.push(gm, mm); }
    /* fontaines de lave et panaches : des points dont la course est calculée par la carte graphique */
    function nuage(nb, vs, fs, unif, additif) {
      var g = new T3.BufferGeometry(), a = new Float32Array(nb * 4), p = new Float32Array(nb * 3), rnd = alea(nb * 7 + (additif ? 1 : 2)), j;
      for (j = 0; j < nb * 4; j++) a[j] = rnd();
      g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('graine', new T3.BufferAttribute(a, 4));
      var m2 = new T3.ShaderMaterial({ uniforms: unif, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: additif ? T3.AdditiveBlending : T3.NormalBlending, premultipliedAlpha: !!additif });
      var pt = new T3.Points(g, m2); pt.frustumCulled = false; pt.visible = false; pt.renderOrder = additif ? 6 : 5; o.scene.add(pt); libere.push(g, m2); return pt;
    }
    var NJ = [0, 260, 520, 900][Math.min(3, Math.max(0, qual + 1))] || 520, NF = [0, 70, 130, 200][Math.min(3, Math.max(0, qual + 1))] || 130, jets = [], fumees = [], vapeurs = [], j;
    for (j = 0; j < 4; j++) {
      jets.push(nuage(NJ, VS_JET, FS_JET, { uOrigine: { value: new T3.Vector3() }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uTaille: { value: 1 } }, true));
      fumees.push(nuage(NF, VS_FUM, FS_FUM, { uOrigine: { value: new T3.Vector3() }, uVent: { value: new T3.Vector3(0.25, 0, 0.1) }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uHauteur: { value: 900 }, uLarge: { value: 90 }, uGaz: UG, uTeinte: { value: new T3.Color(0.5, 0.48, 0.46) }, uDessous: { value: new T3.Color(0, 0, 0) } }, false));
    }
    for (j = 0; j < 3; j++) vapeurs.push(nuage(NF, VS_FUM, FS_FUM, { uOrigine: { value: new T3.Vector3() }, uVent: { value: new T3.Vector3(0.25, 0, 0.1) }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uHauteur: { value: 420 }, uLarge: { value: 46 }, uGaz: UG, uTeinte: { value: new T3.Color(0.82, 0.83, 0.84) }, uDessous: { value: new T3.Color(0, 0, 0) } }, false));
    /* les branles et les fougères brûlent au front : trois foyers au plus, petites flammes et fumée grise */
    var feux = [], tFeu = 9; if (o.vegetal) for (j = 0; j < 3; j++) feux.push({ f: nuage([50, 90, 140][Math.max(0, Math.min(2, qual))], VS_JET, FS_JET, { uOrigine: { value: new T3.Vector3() }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech * 0.22 }, uHaut: { value: 800 }, uTaille: { value: 1.6 } }, true), s: nuage(60, VS_FUM, FS_FUM, { uGaz: { value: 0 }, uOrigine: { value: new T3.Vector3() }, uVent: { value: new T3.Vector3() }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uHauteur: { value: 190 }, uLarge: { value: 20 }, uTeinte: { value: new T3.Color(0.5, 0.49, 0.47) }, uDessous: { value: new T3.Color(0.3, 0.08, 0.01) } }, false), p: null });
    function chercherFeux() { var b = S.etat().boite, L = [], a, c, k2, jj; if (b[1] >= 0) for (a = b[2]; a <= b[3]; a++) for (c = b[0]; c <= b[1]; c++) { k2 = a * l + c; if (C.ep[k2] < 0.35 || C.te[k2] < 0.5 || C.mer[k2]) continue; for (jj = 0; jj < 8; jj++) { var kk = k2 + DX[jj] + DY[jj] * l; if (C.ep[kk] + C.fige[kk] < 0.05 && o.vegetal(c + DX[jj], a + DY[jj]) > 0.3) { L.push([c + DX[jj] * 0.75, a + DY[jj] * 0.75]); break; } } } feux.forEach(function (q, z) { q.p = L.length ? L[Math.floor((z + 0.5) / 3 * L.length)] : null; }); }
    function monde(cx, cy, dy) { return new T3.Vector3((cx - (l - 1) / 2) * pas * ech, (altitude(C.sol, l, h, cx, cy) + (dy || 0)) * exag * ech, (cy - (h - 1) / 2) * pas * ech); }
    function empaqueter() {
      var e = S.etat(); var cle = e.pas + S.vue() * 1e7; if (cle === derPas) return; derPas = cle;
      var avecT = !!(C.toit && C.vide), ep = C.ep, te = C.te, fg = C.fige, cro = C.croute, vx = C.vx, vy = C.vy, q;
      for (q = 0; q < n; q++) { var a = q * 4, v = ep[q]; bDyn[a] = v > 0 ? Math.min(255, Math.sqrt(v / EPMAX) * 255 + 0.5) : 0; bDyn[a + 1] = te[q] * 255; v = fg[q]; bDyn[a + 2] = v > 0 ? Math.min(255, Math.sqrt(v / FIGEMAX) * 255 + 0.5) : 0; bDyn[a + 3] = cro[q] * 255; bVit[a] = borne(128 + vx[q] * 320, 0, 255); bVit[a + 1] = borne(128 + vy[q] * 320, 0, 255); if (avecT) { bVit[a + 2] = Math.min(255, C.toit[q] * 100); bVit[a + 3] = Math.min(255, C.vide[q] * 60); } }
      tDyn.needsUpdate = true; tVit.needsUpdate = true;
    }
    var lum = { nuit: 0, panache: 1, vent: [0.25, 0, 0.1], fontaine: 1 };
    var V = {
      actif: true, version: VERSION, groupe: grp, sol: sol, mer: mer, echelle: ech, uniformes: U, simulation: S,
      nuage: function (nb, clarte, hauteur, large) { return nuage(nb, VS_FUM, FS_FUM, { uGaz: { value: 0.6 }, uOrigine: { value: new T3.Vector3() }, uVent: { value: new T3.Vector3() }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uHauteur: { value: hauteur }, uLarge: { value: large }, uTeinte: { value: new T3.Color(clarte, clarte, clarte) }, uDessous: { value: new T3.Color(0, 0, 0) } }, false); },
      /* v2.0 : les cheveux de Pelé retombés, lus sur KwFX_LAVE.cheveux() ; V.regler({ retombees: 1 }) les montre, 2 les code en couleur */
      retombees: function (P) { if (!P) { U.uRet.value = 0; return V; } if (!bRet) { bRet = new Uint8Array(n * 4); tRet = tex(bRet, false); U.tRet.value = tRet; } var mx = Math.max(0.02, P.etat().max * 0.35), q; for (q = 0; q < n; q++) bRet[q * 4] = Math.min(255, Math.pow(P.champ[q] / mx, 0.6) * 200); tRet.needsUpdate = true; return V; },
      /* v2.1 : le relief a changé (effondrement du Dolomieu) dans la boîte [x0, x1, y0, y1] : hauteurs et normales sont refaites, la lave posée reste */
      relever: function (b) { b = b || [0, l - 1, 0, h - 1]; var x, y, i, u, v, w = gl2 + 3; for (y = b[2]; y <= b[3]; y++) for (x = b[0]; x <= b[1]; x++) { i = y * l + x; C.sol[i] = C.sol0[i] + C.fige[i]; if (x % saut || y % saut || x / saut > gl2 || y / saut > gh2) continue; pos.setY((y / saut + 1) * w + x / saut + 1, C.sol0[i]); }
        pos.needsUpdate = true; for (y = Math.max(1, b[2] - 1); y <= Math.min(h - 2, b[3] + 1); y++) for (x = Math.max(1, b[0] - 1); x <= Math.min(l - 2, b[1] + 1); x++) { i = y * l + x; u = -(C.sol0[i + 1] - C.sol0[i - 1]) / (2 * pas); v = -(C.sol0[i + l] - C.sol0[i - l]) / (2 * pas); w = Math.hypot(u, 1, v); bNor[i * 4] = (u / w * 0.5 + 0.5) * 255; bNor[i * 4 + 1] = (1 / w * 0.5 + 0.5) * 255; bNor[i * 4 + 2] = (v / w * 0.5 + 0.5) * 255; } tNor.needsUpdate = true; return V; },
      monde: monde,
      /* où un rayon (origine et direction en unités de la scène) touche le relief : { x, y } en points, ou null */
      pointer: function (orig, dir) {
        var ox = orig.x / ech, oy = orig.y / ech / exag, oz = orig.z / ech, dx = dir.x, dy = dir.y / exag, dz = dir.z, t, lim = (l + h) * pas * 3, stp = pas * 0.5;
        for (t = 0; t < lim; t += stp) { var px = (ox + dx * t) / pas + (l - 1) / 2, pz = (oz + dz * t) / pas + (h - 1) / 2, py = oy + dy * t; if (px < 0 || pz < 0 || px > l - 1 || pz > h - 1) { if (py < -50) return null; continue; } if (py <= altitude(C.sol, l, h, px, pz)) return { x: px, y: pz, mer: C.sol0[Math.round(pz) * l + Math.round(px)] <= 0.5 }; }
        return null;
      },
      soleil: function (dir, couleur, force) { U.uSoleilDir.value.set(dir[0], dir[1], dir[2]).normalize(); var f = force == null ? 1 : force; U.uSoleilCol.value.setRGB(couleur[0] * f, couleur[1] * f, couleur[2] * f); return V; },
      ambiance: function (ciel, rebond) { U.uCiel.value.setRGB(ciel[0], ciel[1], ciel[2]); if (rebond) U.uRebond.value.setRGB(rebond[0], rebond[1], rebond[2]); return V; },
      regler: function (r) { r = r || {}; if (r.lueur != null) U.uLueur.value = +r.lueur; if (r.emission != null) U.uEmis.value = Math.max(0, +r.emission); if (r.sousToit != null) U.uSous.value = borne(+r.sousToit, 0, 1); if (r.gain != null) U.uGain.value = Math.max(0.05, +r.gain); if (r.mouille != null) U.uMouille.value = borne(+r.mouille, 0, 1); if (r.laves != null) U.uLaves.value = +r.laves; if (r.gaz != null) UG.value = borne(+r.gaz, 0, 1); if (r.retombees != null) U.uRet.value = +r.retombees; if (r.nuit != null) lum.nuit = borne(+r.nuit, 0, 1); if (r.panache != null) lum.panache = borne(+r.panache, 0, 1); if (r.fontaine != null) lum.fontaine = borne(+r.fontaine, 0, 1.5); if (r.vent) lum.vent = r.vent; if (r.hauteurEcran) hautPx = +r.hauteurEcran; if (r.fumee) fumees.forEach(function (f) { f.material.uniforms.uTeinte.value.setRGB(r.fumee[0], r.fumee[1], r.fumee[2]); }); return V; },
      maj: function (dt) {
        temps += Math.min(0.1, dt || 0.016); U.uTemps.value = temps; empaqueter();
        var bs = S.bouches(), q, vp = S.vapeurs();
        for (q = 0; q < 4; q++) {
          var b = bs[q], jt = jets[q], fu = fumees[q], on = !!b && b.debit > 0;
          jt.visible = on && lum.fontaine > 0 && !b.cone; fu.visible = on && lum.panache > 0;
          if (!on) continue; var force = borne(b.debit / 40, 0.15, 1.3), o3 = monde(b.x, b.y, 2 + (b.cone ? b.cone.etat().hauteur : 0));
          jt.material.uniforms.uOrigine.value.copy(o3); jt.material.uniforms.uTemps.value = temps; jt.material.uniforms.uForce.value = force * lum.fontaine; jt.material.uniforms.uHaut.value = hautPx; jt.material.uniforms.uTaille.value = b.fissure ? 1.25 : 1;
          var uf = fu.material.uniforms; uf.uOrigine.value.copy(o3); uf.uTemps.value = temps; uf.uForce.value = lum.panache * (0.6 + 0.4 * force); uf.uHaut.value = hautPx; uf.uHauteur.value = 700 + 900 * force; uf.uVent.value.set(lum.vent[0], lum.vent[1], lum.vent[2]); uf.uDessous.value.setRGB(1.5 * (0.25 + lum.nuit), 0.42 * (0.25 + lum.nuit), 0.08 * (0.25 + lum.nuit));
        }
        for (q = 0; q < 3; q++) { var p = vp[q * 2] || vp[q], va = vapeurs[q]; va.visible = !!p && lum.panache > 0; if (!p) continue; var uv2 = va.material.uniforms; uv2.uOrigine.value.copy(monde(p[0], p[1], 3)); uv2.uTemps.value = temps + q * 3.3; uv2.uForce.value = lum.panache; uv2.uHaut.value = hautPx; uv2.uVent.value.set(lum.vent[0], lum.vent[1], lum.vent[2]); }
        if (feux.length) { tFeu += dt || 0; if (tFeu > 1.5 || !dt) { chercherFeux(); tFeu = 0; } feux.forEach(function (q2, z) { var a = !!q2.p; q2.f.visible = q2.s.visible = a; if (!a) return; var oo = monde(q2.p[0], q2.p[1], 1); [q2.f, q2.s].forEach(function (w) { var u2 = w.material.uniforms; u2.uOrigine.value.copy(oo); u2.uTemps.value = temps + z * 3.7; u2.uForce.value = w === q2.f ? 0.75 : 0.9; u2.uHaut.value = hautPx; }); q2.s.material.uniforms.uVent.value.set(lum.vent[0], lum.vent[1], lum.vent[2]); }); }
        return V;
      },
      etat: function () { return { feux: feux.filter(function (z) { return z.p; }).length, actif: true, version: VERSION, points: [l, h], maillage: [gl2 + 1, gh2 + 1], qualite: qual, jets: jets.filter(function (z) { return z.visible; }).length, panaches: fumees.filter(function (z) { return z.visible; }).length, vapeurs: vapeurs.filter(function (z) { return z.visible; }).length, particules: NJ, temps: temps }; },
      liberer: function () { jets.concat(fumees, vapeurs, feux.map(function (z) { return z.f; }), feux.map(function (z) { return z.s; })).forEach(function (p) { o.scene.remove(p); }); o.scene.remove(grp); libere.forEach(function (z) { try { z.dispose(); } catch (e) {} }); V.actif = false; }
    };
    empaqueter();
    return V;
  }

  /* ---- le cône et ses projections, rendu three.js (v2.0) ----
   * const G = KwFX_LAVE.monterCone({ THREE, scene, rendu: V, edifice: K, bouche: { x, y }, modeles: gltf.scene, qualite });  G.maj(dt) ; G.regler({ vent: [x, z], cheveux, mire, soufre, fumerolles, nuit }) ; G.liberer()
   * Le relief n'a qu'un point tous les 36 m : le cône a son propre maillage (2 m), posé sur le terrain et sur la lave de la simulation. Mêmes lumières que V. */
  var VS_CONE = ['attribute float chaud; attribute float inter; attribute float haut; varying vec3 vP; varying vec3 vN; varying vec3 vMonde; varying float vC; varying float vI; varying float vH;', '#include <common>', '#include <fog_pars_vertex>',
    'void main(){ vP = position; vP.y = haut; vN = normal; vC = chaud; vI = inter; vH = haut; vec4 w = modelMatrix*vec4(position, 1.); vMonde = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;', '#include <fog_vertex>', '}'].join('\n');
  var TETE = 'uniform vec3 uSoleilDir, uSoleilCol, uCiel, uRebond; uniform float uGain, uMouille, uTemps, uFeu, uLueur;\n';
  var FS_CONE = [TETE + 'uniform float uLac, uCrete, uRayon, uDem, uLat, uActif, uSoufre, uBraise; uniform vec2 uBr; varying vec3 vP; varying vec3 vN; varying vec3 vMonde; varying float vC; varying float vI; varying float vH;', '#include <common>', '#include <fog_pars_fragment>', BRUIT,
    'float rel(vec3 p){ vec2 q = p.xz + p.y*vec2(.37, -.51); vec2 w = vec2(kwB(q/1.7), kwB(q/1.7 + 5.2))*2.4; vec2 b = kwPlaques((q + w)/3.4); return kwF(q/1.3)*.85 + kwF(q/6.7 + 4.)*1.7 + smoothstep(0., .55, b.y)*b.x*.5 + kwF(q*2.3)*.34; }',
    'void main(){ float g = kwF(vP.xz/5. + 2.); if (vH < .25 + .7*g) discard; vec3 n = normalize(vN); float h0 = rel(vP), e = .22;',
    '  vec3 gr = vec3(rel(vP + vec3(e, 0., 0.)) - h0, rel(vP + vec3(0., e, 0.)) - h0, rel(vP + vec3(0., 0., e)) - h0)/e; float loin = length(cameraPosition - vMonde)*100.; n = normalize(n - gr*.34*(1. - smoothstep(300., 1500., loin)));',
    '  float r = length(vP.xz), cre = smoothstep(.45, 1., vP.y/max(uCrete, 1.)), ox = smoothstep(.50, .74, kwF(vP.xz/8. + vP.y*.09 + 3.))*(.22 + .78*cre);',
    '  vec3 alb = mix(vec3(.014, .0145, .018), vec3(.034, .033, .037), smoothstep(.6, 2.2, h0)); alb = mix(alb, vec3(.075, .024, .014), ox*.7); alb *= .75 + .5*kwB(vP.xz*1.7 + vP.y);',
    '  float sf = uSoufre*smoothstep(.52, .72, kwF(vP.xz/2.1 + vP.y*.31 + 9.))*(.25 + .75*cre)*(.4 + .6*vI); alb = mix(alb, vec3(.52, .43, .12), sf*.42); alb = mix(alb, vec3(.34, .33, .31), uSoufre*.22*smoothstep(.55, .8, kwF(vP.xz/6. + 21.))*cre); alb *= 1. - .35*uMouille;',
    '  float ndl = max(dot(n, uSoleilDir), 0.); vec3 c = alb*(uSoleilCol*ndl + mix(uRebond, uCiel, n.y*.5 + .5)*(1. - .55*vI));',
    '  /* la fontaine et le lac éclairent les parois, puis le dos de la crête */',
    '  vec3 L = vec3(0., uLac + 9. + uFeu*8., 0.) - vP; float d2 = dot(L, L); float lam = max(dot(n, L)/sqrt(d2), 0.); c += alb*vec3(1., .30, .055)*uFeu*uLueur*lam*2600./(120. + d2); float bas = exp(-max(0., vP.y - uLac)*.22)*vI*uActif; c += (alb + .015)*vec3(1., .26, .04)*bas*uLueur*5.;',
    '  /* les lambeaux qui viennent de retomber rougeoient, puis noircissent un à un */',
    '  vec2 qh = vP.xz + vP.y*vec2(.4, -.3); vec2 pl = kwPlaques((qh + (vec2(kwB(qh*.9), kwB(qh*.9 + 4.)) - .5)*2.2)/1.7); float tire = clamp(kwF(qh/1.1 + 6.)*1.5 - .28 + (pl.x - .5)*.35, 0., 1.), ch = smoothstep(0., .42, vC*.98 - tire); vec3 em = kwCorpsNoir(ch*(.42 + .4*vC))*.75;',
    '  em += kwCorpsNoir(.50*uBraise)*(1. - smoothstep(.0, .05, pl.y))*smoothstep(.55, .75, kwF(vP.xz/7. + 30.))*cre*.8;      /* fissures encore rouges après la fin */',
    '  /* le couloir de lave, tant que le flanc aval n\'est pas fermé */',
    '  float le = dot(vP.xz, uBr), tr = abs(dot(vP.xz, vec2(-uBr.y, uBr.x))), lw = uDem*.72; float cou = (1. - smoothstep(lw*.75, lw*1.08, tr + 1.6*(g - .5)))*smoothstep(-2., 2., le)*uActif*(1. - smoothstep(.35, .8, uLat));',
    '  if (cou > .01) { vec2 q = vec2(le - uTemps*3.2, tr*sign(dot(vP.xz, vec2(-uBr.y, uBr.x)))); vec2 p2 = kwPlaques(q/3.1); float T = .98 - .16*smoothstep(0., lw, tr) - .22*p2.x*smoothstep(.04, .2, p2.y); em = mix(em, kwCorpsNoir(T*(.86 + .2*kwF(q/1.7))), cou); alb *= 1. - cou; c *= 1. - .7*cou; }',
    '  c += em; c *= uGain; gl_FragColor = vec4(c, 1.);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '#include <fog_fragment>', '}'].join('\n');
  var FS_LAC = [TETE + 'uniform float uActif, uBord; varying vec2 vQ;', BRUIT, 'void main(){ float r = length(vQ); vec2 der = vec2(uTemps*.5, sin(uTemps*.23)*.6), q = vQ/2.9 - der + (vec2(kwB(vQ/3. + uTemps*.3), kwB(vQ/3. + 9. - uTemps*.24)) - .5)*.9; vec2 p = kwPlaques(q); float remous = exp(-dot(vQ - vec2(sin(uTemps*.4)*2.2, cos(uTemps*.31)*1.8), vQ - vec2(sin(uTemps*.4)*2.2, cos(uTemps*.31)*1.8))/7.);',
    '  float f = 1. - smoothstep(0., .13, p.y), cr = clamp(.62 + (p.x - .5)*.8 - remous*1.4, 0., 1.), T = mix(1.04, .40, cr) + f*.55*cr; T = mix(T, max(T, .97), uActif*smoothstep(uBord*.72, uBord, r)); gl_FragColor = vec4(kwCorpsNoir(T*mix(.42, 1., uActif)*(.88 + .2*kwF(vQ*.8 + uTemps*.2)))*uGain, 1.);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n');
  /* projections : chaque lambeau est un trait de lumière étiré par sa vitesse (temps de pose d'une photo), sur une vraie trajectoire de chute */
  var VS_LAMB = ['attribute vec4 graine; uniform float uTemps, uV, uEch, uEv, uPxM, uPart, uPose, uSombre; uniform vec3 uVent; uniform vec4 uBases[8]; varying float vT; varying vec2 vK; varying float vS;',
    'float h1(float x){ return fract(sin(x*127.1)*43758.5453); }',
    'void main(){ vK = position.xy; float base = uV*sqrt(.32 + .72*graine.x), vie = 2.*base/9.81*1.45, cyc = uTemps/vie + graine.w*13.7, k = floor(cyc), t = fract(cyc)*vie; float s1 = h1(k + graine.y*91.), s2 = h1(k*1.7 + graine.z*57.), s3 = h1(k*2.3 + graine.x*31.);',
    '  float nais = uTemps - t, bouf = .62 + .38*sin(nais*1.9 + sin(nais*.73)*2.2)*sin(nais*.61 + 1.); float v0 = base*sqrt(max(.12, bouf)); float th = .03 + .30*s1*s1 + .05*s3, a = s2*6.2832; int ib = 0; if (s3 > uPart) ib = int(floor(h1(k*3.1 + graine.w*77.)*7.99)); vec4 B = uBases[ib];',
    '  vec3 dir = vec3(cos(a)*sin(th), cos(th), sin(a)*sin(th)); vec3 vit = dir*v0 + vec3(0., -9.81*t, 0.) + uVent*.35; vec3 p = B.xyz + vec3(cos(a), 0., sin(a))*B.w*s1 + dir*v0*t + vec3(0., -4.905*t*t, 0.) + uVent*.35*t;',
    '  float ta = (.14 + .85*pow(graine.y, 5.))*mix(1., 1.5, uSombre); vS = s2; vT = 1.16 - t*(.20 - .09*graine.y) - .10*s3;',
    '  vec4 c0 = modelViewMatrix*vec4(p*uEch, 1.), c1 = modelViewMatrix*vec4((p - vit*uPose)*uEch, 1.); vec2 ax = c0.xy - c1.xy; float lg = length(ax); ax = lg > 1e-6 ? ax/lg : vec2(0., 1.); vec2 pe = vec2(-ax.y, ax.x); float px = max(ta*uEv, 1.15*(-c0.z)/uPxM); vec4 c = mix(c1, c0, step(0., position.y)); c.xy += (pe*position.x + ax*sign(position.y)*.5)*px; if (vT < .12 || c0.z > -.05) c = vec4(2e5); gl_Position = projectionMatrix*c; }'].join('\n');
  var FS_LAMB = ['uniform float uGain, uSombre; varying float vT; varying vec2 vK; varying float vS;', BRUIT, 'void main(){ vec2 k = vK*2.; k.x *= 1. + .55*max(0., -k.y) + .22*sin(vS*40. + k.y*3.); float r = length(k); float a = 1. - smoothstep(.55, 1., r); if (a < .02) discard; vec3 c = kwCorpsNoir(clamp(vT, 0., 1.15))*(.55 + .25*(1. - r)); if (uSombre > .5) c = mix(vec3(.018), c*.5, step(.78, vS)); gl_FragColor = vec4(c*uGain, a);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n');
  /* cheveux de Pelé en vol : longueur et épaisseur grossies pour être vus (dit à l'écran) ; ils brillent surtout à contre-jour */
  var VS_FIL = ['attribute vec4 graine; uniform float uTemps, uEch, uEv, uPxM, uDessus, uGros; uniform vec3 uVent; varying float vY; varying float vB; varying vec3 vTg; varying vec3 vVue;',
    'vec3 forme(float s, float ta){ float a = graine.z*6.2832 + uTemps*(.3 + graine.y)*.5, b = graine.x*9. + uTemps*.23; vec3 d = normalize(vec3(cos(a), .35*sin(b), sin(a))), n = normalize(cross(d, vec3(.2, 1., .1))), u = cross(n, d); return (d*s + n*sin(s*2.6 + graine.w*6.)*.09 + u*(s*s*.22*(graine.w - .5)*2. + sin(s*4. + b)*.022))*ta; }',
    'void main(){ float vit = length(uVent), vie = 16. + 16.*graine.x, t = fract(uTemps/vie + graine.w)*vie, s = position.y; float haut0 = uDessus*(.35 + .9*graine.y); vec3 p = vec3((graine.z - .5)*16., haut0 + 6.*sin(t*.35 + graine.x*6.) - .9*t, (graine.y - .5)*16.) + uVent*t*(.55 + .35*graine.y) + vec3(sin(t*.7 + graine.w*9.), 0., cos(t*.6 + graine.x*8.))*(2. + t*.35);',
    '  float ta = uGros*(.5 + 1.1*graine.x); vec3 q = p + forme(s, ta), q2 = p + forme(s + .04, ta); vec4 a = modelViewMatrix*vec4(q*uEch, 1.), b = modelViewMatrix*vec4(q2*uEch, 1.); vec2 ax = normalize(b.xy - a.xy + 1e-7); float w = max(.003*uGros*uEv, .50*(-a.z)/uPxM)*(1. - .55*s); a.xy += vec2(-ax.y, ax.x)*position.x*w; vTg = normalize(b.xyz - a.xyz); vVue = normalize(-a.xyz); vY = s; vB = smoothstep(0., .08, t/vie)*(1. - smoothstep(.75, 1., t/vie)); gl_Position = projectionMatrix*a; }'].join('\n');
  var FS_FIL = ['uniform vec3 uSoleilVue, uSoleilCol, uCiel; uniform float uGain, uFeu; varying float vY; varying float vB; varying vec3 vTg; varying vec3 vVue;', 'void main(){ vec3 T = normalize(vTg), H = normalize(uSoleilVue + normalize(vVue)); float th = dot(T, H), sp = pow(max(0., 1. - th*th), 40.), con = pow(max(0., dot(-uSoleilVue, normalize(vVue))), 3.); vec3 or_ = mix(vec3(.34, .18, .045), vec3(.62, .42, .13), vY); vec3 c = or_*(uCiel*.9 + uSoleilCol*(.22 + 1.1*con)) + uSoleilCol*vec3(1., .82, .45)*sp*.75 + or_*vec3(1., .4, .1)*uFeu*.5; gl_FragColor = vec4(c*uGain, vB*(.75 - .35*vY));', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n');
  /* scories, bombes, blocs du front, randonneur : la même roche, éclairée comme le terrain */
  var VS_BLOC = ['attribute vec3 color; attribute float feu; varying vec3 vCol; varying vec3 vNb; varying vec3 vL; varying float vF; varying vec3 vMonde;', '#include <common>', '#include <fog_pars_vertex>', 'void main(){ vCol = color; vL = position; vF = feu; vec4 w = modelMatrix*instanceMatrix*vec4(position, 1.); vNb = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vMonde = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;', '#include <fog_vertex>', '}'].join('\n');
  var FS_BLOC = [TETE + 'varying vec3 vCol; varying vec3 vNb; varying vec3 vL; varying float vF; varying vec3 vMonde;', '#include <common>', '#include <fog_pars_fragment>', BRUIT, 'void main(){ vec3 n = normalize(vNb); float g = kwF(vL.xz*9. + vL.y*5.); vec3 alb = vCol*(.7 + .7*g)*(1. - .35*uMouille); float ndl = max(dot(n, uSoleilDir), 0.); vec3 c = alb*(uSoleilCol*ndl + mix(uRebond, uCiel, n.y*.5 + .5)); vec2 p = kwPlaques(vL.xz*3.1 + vL.y*2.3); c += kwCorpsNoir(vF*(.35 + .6*(1. - smoothstep(0., .22, p.y))))*smoothstep(.05, .3, vF)*.8; gl_FragColor = vec4(c*uGain, 1.);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '#include <fog_fragment>', '}'].join('\n');

  function monterCone(o) {
    o = o || {}; var T3 = o.THREE, V = o.rendu, K = o.edifice; if (!voulu() || !T3 || !V || !V.actif || !K || !o.scene) return null;
    var S = V.simulation, R = S.relief, C = S.champs, ech = V.echelle, U = V.uniformes, qual = o.qualite == null ? 2 : o.qualite, N = K.n, m = K.maille, demi = (N - 1) / 2, nn = N * N, H = K.champs.H, F = K.champs.F, vu = new Float32Array(nn), B = { x: o.bouche.x, y: o.bouche.y }, g = new T3.Group(), libere = [], temps = 0, vent = [2, 0], P = { cheveux: 1, mire: 0, soufre: 0, fumerolles: 0, nuit: 0, braise: 0 }, base0 = 0, lacY = 0, chg = true, tMaille = 9, tScor = 9, i, x, z;
    g.scale.setScalar(ech); o.scene.add(g);
    function partage(q) { ['uSoleilDir', 'uSoleilCol', 'uCiel', 'uRebond', 'uGain', 'uMouille', 'uLueur'].forEach(function (k) { q[k] = U[k]; }); q.uTemps = UT; q.uFeu = UF; return q; }
    var UT = { value: 0 }, UF = { value: 0 }, UA = { value: 1 }, fog = function () { return T3.UniformsUtils.clone(T3.UniformsLib.fog); };
    /* le cône */
    var geo = new T3.BufferGeometry(), pos = new Float32Array(nn * 3), nor = new Float32Array(nn * 3), cha = new Float32Array(nn), int_ = new Float32Array(nn), hau = new Float32Array(nn), idx = new Uint32Array((N - 1) * (N - 1) * 6), q = 0;
    for (z = 0; z < N - 1; z++) for (x = 0; x < N - 1; x++) { i = z * N + x; if ((x + z) & 1) { idx[q++] = i; idx[q++] = i + N; idx[q++] = i + 1; idx[q++] = i + 1; idx[q++] = i + N; idx[q++] = i + N + 1; } else { idx[q++] = i; idx[q++] = i + N; idx[q++] = i + N + 1; idx[q++] = i; idx[q++] = i + N + 1; idx[q++] = i + 1; } }
    geo.setAttribute('position', new T3.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T3.BufferAttribute(nor, 3)); geo.setAttribute('chaud', new T3.BufferAttribute(cha, 1)); geo.setAttribute('inter', new T3.BufferAttribute(int_, 1)); geo.setAttribute('haut', new T3.BufferAttribute(hau, 1)); geo.setIndex(new T3.BufferAttribute(idx, 1));
    var UC = partage(fog()); Object.assign(UC, { uLac: { value: 0 }, uCrete: { value: 1 }, uRayon: { value: 5 }, uDem: { value: 5 }, uLat: { value: 0 }, uActif: UA, uSoufre: { value: 0 }, uBraise: { value: 0 }, uBr: { value: new T3.Vector2(1, 0) } });
    var mc = new T3.ShaderMaterial({ uniforms: UC, vertexShader: VS_CONE, fragmentShader: FS_CONE, fog: true }), cone_ = new T3.Mesh(geo, mc); cone_.frustumCulled = false; g.add(cone_); libere.push(geo, mc);
    var gl = new T3.CircleGeometry(1, 40), UL = partage({ uActif: UA, uBord: { value: 5 } }), ml = new T3.ShaderMaterial({ uniforms: UL, vertexShader: 'varying vec2 vQ; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vQ = position.xy*length(modelMatrix[0].xyz)*' + (1 / ech).toFixed(4) + '; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: FS_LAC }), lac = new T3.Mesh(gl, ml); lac.rotation.x = -Math.PI / 2; lac.visible = false; g.add(lac); libere.push(gl, ml);
    /* projections */
    function lambeaux(nb, sombre) { var ge = new T3.InstancedBufferGeometry(), a = new Float32Array(nb * 4), rnd = alea(nb + 5), j; for (j = 0; j < nb * 4; j++) a[j] = rnd(); ge.setAttribute('position', new T3.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); ge.setIndex([0, 1, 2, 0, 2, 3]); ge.setAttribute('graine', new T3.InstancedBufferAttribute(a, 4)); ge.instanceCount = nb;
      var bs = [], u; for (j = 0; j < 8; j++) bs.push(new T3.Vector4(0, 0, 0, 2)); u = { uTemps: UT, uV: { value: 10 }, uEch: { value: 1 }, uEv: { value: ech }, uPxM: { value: 900 }, uPart: { value: 1 }, uPose: { value: 0.045 }, uSombre: { value: sombre ? 1 : 0 }, uVent: { value: new T3.Vector3() }, uBases: { value: bs }, uGain: U.uGain };
      var mt = new T3.ShaderMaterial({ uniforms: u, vertexShader: VS_LAMB, fragmentShader: FS_LAMB, transparent: true, depthWrite: false, side: T3.DoubleSide }), me = new T3.Mesh(ge, mt); me.frustumCulled = false; me.visible = false; me.renderOrder = 6; libere.push(ge, mt); return me; }
    var jet = lambeaux([900, 2200, 3800][qual], false), eclat = lambeaux([90, 160, 260][qual], true); g.add(jet, eclat);
    /* cheveux en vol */
    var NS = 9, nf = [90, 200, 340][qual], gf = new T3.InstancedBufferGeometry(), pf = [], idf = [], af = new Float32Array(nf * 4), r0 = alea(31); for (i = 0; i <= NS; i++) pf.push(-1, i / NS, 0, 1, i / NS, 0); for (i = 0; i < NS; i++) idf.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); for (i = 0; i < nf * 4; i++) af[i] = r0();
    gf.setAttribute('position', new T3.BufferAttribute(new Float32Array(pf), 3)); gf.setIndex(idf); gf.setAttribute('graine', new T3.InstancedBufferAttribute(af, 4)); gf.instanceCount = nf;
    var UFi = { uTemps: UT, uEch: { value: 1 }, uEv: { value: ech }, uPxM: { value: 900 }, uDessus: { value: 20 }, uGros: { value: 8 }, uVent: { value: new T3.Vector3() }, uSoleilVue: { value: new T3.Vector3(0, 1, 0) }, uSoleilCol: U.uSoleilCol, uCiel: U.uCiel, uGain: U.uGain, uFeu: UF }, mf = new T3.ShaderMaterial({ uniforms: UFi, vertexShader: VS_FIL, fragmentShader: FS_FIL, transparent: true, depthWrite: false, side: T3.DoubleSide }), fils = new T3.Mesh(gf, mf); fils.frustumCulled = false; fils.visible = false; fils.renderOrder = 7; g.add(fils); libere.push(gf, mf);
    /* blocs : scories et bombes du cône, blocs qui roulent au front, randonneur */
    var mb = new T3.ShaderMaterial({ uniforms: partage(fog()), vertexShader: VS_BLOC, fragmentShader: FS_BLOC, fog: true }), tas = [], parNom = {}, front = [], perso = null; libere.push(mb);
    function paquet(ms, nb) { var ge = ms.geometry.clone(); ge.setAttribute('feu', new T3.InstancedBufferAttribute(new Float32Array(nb), 1)); if (ge.attributes.color && ge.attributes.color.itemSize === 4) { var c4 = ge.attributes.color, c3 = new Float32Array(c4.count * 3), j; for (j = 0; j < c4.count; j++) { c3[j * 3] = c4.getX(j); c3[j * 3 + 1] = c4.getY(j); c3[j * 3 + 2] = c4.getZ(j); } ge.setAttribute('color', new T3.BufferAttribute(c3, 3)); } var im = new T3.InstancedMesh(ge, mb, nb); im.frustumCulled = false; im.count = 0; libere.push(ge); return im; }
    if (o.modeles) { o.modeles.traverse(function (a) { if (a.isMesh) parNom[a.name] = a; }); ['scorie_0', 'scorie_1', 'scorie_2', 'bombe'].forEach(function (n, k) { if (parNom[n]) { var t = paquet(parNom[n], [60, 130, 220][qual] >> (k === 3 ? 2 : 0)); g.add(t); tas.push(t); } }); [0, 2].forEach(function (k) { if (parNom['scorie_' + k]) { var t = paquet(parNom['scorie_' + k], [30, 70, 130][qual]); g.add(t); front.push(t); } }); if (parNom.randonneur) { perso = paquet(parNom.randonneur, 1); perso.count = 1; g.add(perso); } }
    /* la mire : une règle de 10 m en 10 m, repère de lecture */
    var mire = new T3.Group(), gm = new T3.CylinderGeometry(0.35, 0.35, 10, 8), mr = new T3.MeshBasicMaterial({ color: '#d8402a', fog: false }), mw = new T3.MeshBasicMaterial({ color: '#f4efe8', fog: false }); for (i = 0; i < 5; i++) { var tr = new T3.Mesh(gm, i & 1 ? mw : mr); tr.position.y = i * 10 + 5; mire.add(tr); } mire.visible = false; g.add(mire); libere.push(gm, mr, mw);
    var fumer = []; for (i = 0; i < 3; i++) fumer.push(V.nuage(40, 0.86, 26, 5));

    function sol(X, Z) { var a = B.x + X / R.pas, b = B.y + Z / R.pas; return altitude(C.sol, R.l, R.h, a, b) + altitude(C.ep, R.l, R.h, a, b); }
    var socle = new Float32Array(nn);
    function socler() { for (var z2 = 0; z2 < N; z2++) for (var x2 = 0; x2 < N; x2++) socle[z2 * N + x2] = sol((x2 - demi) * m, (z2 - demi) * m); base0 = sol(0, 0); }
    function mailler() {
      var e = K.etat(), a, k; for (k = 0; k < nn; k++) { pos[k * 3] = (k % N - demi) * m; pos[k * 3 + 1] = socle[k] - base0 + vu[k]; pos[k * 3 + 2] = (((k / N) | 0) - demi) * m; hau[k] = vu[k]; cha[k] = F[k]; }
      for (var z2 = 1; z2 < N - 1; z2++) for (var x2 = 1; x2 < N - 1; x2++) { k = z2 * N + x2; var nx = -(pos[k * 3 + 4] - pos[k * 3 - 2]) / (2 * m), nz = -(pos[(k + N) * 3 + 1] - pos[(k - N) * 3 + 1]) / (2 * m), l2 = 1 / Math.sqrt(nx * nx + 1 + nz * nz); nor[k * 3] = nx * l2; nor[k * 3 + 1] = l2; nor[k * 3 + 2] = nz * l2; var X = pos[k * 3], Z = pos[k * 3 + 2], r = Math.hypot(X, Z) || 1; a = -(nx * X + nz * Z) / r * l2; int_[k] = r < e.bouche * 0.5 + 8 ? borne(a * 2.2, 0, 1) : 0; }
      ['position', 'normal', 'chaud', 'inter', 'haut'].forEach(function (n) { geo.attributes[n].needsUpdate = true; });
      UC.uLac.value = e.lac; UC.uCrete.value = Math.max(1, e.hauteur); UC.uRayon.value = e.bouche / 2; UC.uDem.value = e.conduit * 0.9 + 2; UC.uLat.value = e.lateral; UC.uBr.value.set(Math.cos(e.breche), Math.sin(e.breche));
      lac.visible = e.hauteur > 2 && (e.debit > 0 || e.repos < (e.lateral < 0.5 ? 2 : 60)); lacY = e.lac + 0.05; if (e.lateral > 0.3) { var bas = 1e9; for (a = 0; a < 32; a++) { var an = a / 32 * 6.28318, hm = -1e9; for (k = 4; k < 70; k += 3) hm = Math.max(hm, auSol(Math.cos(an) * k, Math.sin(an) * k)); if (hm < bas) bas = hm; } lacY = Math.min(lacY, Math.max(0.3, bas - 1.5)); }      /* le terrain penche : le lac s'arrête sous le point le plus bas de la crête */
      UC.uLac.value = lacY; lac.position.y = lacY; UL.uBord.value = Math.max(2, Math.min(e.bouche * 0.5 + 1, e.conduit * (0.92 + 0.23 * e.lateral) + Math.max(0, e.lac) * 0.35 * e.lateral)); if (e.lateral > 0.3) for (a = 0; a < 32; a++) { var a2 = a / 32 * 6.28318, dedans2 = true; for (k = 2; k < 60; k += 1.5) { var y3 = auSol(Math.cos(a2) * k, Math.sin(a2) * k); if (dedans2 && y3 > lacY) dedans2 = false; else if (!dedans2 && y3 < lacY + 0.4) { UL.uBord.value = Math.max(3, Math.min(UL.uBord.value, k - 1.5)); break; } } } lac.scale.setScalar(UL.uBord.value);
      g.position.copy(V.monde(B.x, B.y, 0)); g.position.y = base0 * ech;
    }
    var mt4 = new T3.Matrix4(), qt = new T3.Quaternion(), eu = new T3.Euler(), v3 = new T3.Vector3(), s3 = new T3.Vector3();
    function auSol(X, Z) { return sol(X, Z) - base0 + K.hauteur(X, Z); }
    function semer() {      /* bombes et scories tombées autour du cône : d'autant plus nombreuses que le cône a projeté */
      var e = K.etat(), r = alea(77), pr = lisse(0, 40000, e.projete); tas.forEach(function (t, k) { var nb = Math.floor(t.instanceMatrix.count * pr), j, f = t.geometry.attributes.feu; for (j = 0; j < t.instanceMatrix.count; j++) { var a = j * 2.39996 + k * 1.3, d = e.bouche * 0.5 + 4 + Math.pow(r(), 1.5) * (26 + e.hauteur * 3.4), X = Math.cos(a) * d + vent[0] * 1.5 * r(), Z = Math.sin(a) * d + vent[1] * 1.5 * r(), ta = (0.35 + 1.9 * Math.pow(r(), 4)) * (k === 3 ? 0.8 : 1); eu.set(r() * 6.3, r() * 6.3, r() * 6.3); qt.setFromEuler(eu); mt4.compose(v3.set(X, auSol(X, Z) + ta * 0.12, Z), qt, s3.setScalar(ta)); var kc = Math.round(B.y + Z / R.pas) * R.l + Math.round(B.x + X / R.pas); if (C.ep[kc] > 0.3 && C.te[kc] > 0.5 && K.hauteur(X, Z) < 1) mt4.makeScale(0, 0, 0); t.setMatrixAt(j, mt4); f.array[j] = e.debit > 0 && r() < 0.13 ? 0.35 + 0.5 * r() : 0; } t.count = nb; t.instanceMatrix.needsUpdate = true; f.needsUpdate = true; });
      if (perso) { var ap, dp, X1, Z1, libre = false, es; for (es = 0; es < 40 && !libre; es++) { ap = e.breche + 1.28 + (es % 8) * 0.22; dp = e.bouche * 0.5 + e.hauteur * 1.45 + 20 + ((es / 8) | 0) * 14; X1 = Math.cos(ap) * dp; Z1 = Math.sin(ap) * dp; var kx = Math.round(B.x + X1 / R.pas), ky = Math.round(B.y + Z1 / R.pas), chaudP = 0, u1, u2; for (u1 = -1; u1 < 2; u1++) for (u2 = -1; u2 < 2; u2++) { var kp = (ky + u1) * R.l + kx + u2; if (C.ep[kp] > 0.05 || C.te[kp] > 0.15) chaudP = 1; } libre = !chaudP; }      /* jamais sur la lave ni à côté */
        perso.visible = libre; eu.set(0, -ap - 1.57, 0); qt.setFromEuler(eu); mt4.compose(v3.set(X1, auSol(X1, Z1), Z1), qt, s3.setScalar(1)); perso.setMatrixAt(0, mt4); perso.instanceMatrix.needsUpdate = true; mire.position.set(X1 + 4, auSol(X1 + 4, Z1), Z1 + 1); G.place = [X1, Z1]; }
    }
    /* au front de la coulée, des blocs de croûte basculent et roulent */
    var fr = [], tFront = 9;
    function chercherFront() { fr = []; var b = S.etat().boite, r = alea(5 + (temps | 0)), l = R.l; if (b[1] < 0) return; for (var y = b[2]; y <= b[3]; y++) for (var x2 = b[0]; x2 <= b[1]; x2++) { var k = y * l + x2; if (C.ep[k] < 0.5 || C.te[k] < 0.4 || C.mer[k]) continue; for (var j = 0; j < 8; j++) { var kk = k + DX[j] + DY[j] * l; if (C.ep[kk] + C.fige[kk] < 0.05 && C.sol[kk] < C.sol[k]) { fr.push([x2, y, DX[j], DY[j], C.ep[k] + C.fige[k], C.te[k]]); break; } } } for (var a = fr.length - 1; a > 0; a--) { var c = (r() * (a + 1)) | 0, t = fr[a]; fr[a] = fr[c]; fr[c] = t; } }
    function rouler() { front.forEach(function (t, k) { var nb = t.instanceMatrix.count, f = t.geometry.attributes.feu, j, r = alea(9 + k); for (j = 0; j < nb; j++) { var a = r(), b = r(), c = r(), d = r(), cel = fr.length ? fr[j % fr.length] : null; if (!cel) { mt4.makeScale(0, 0, 0); t.setMatrixAt(j, mt4); continue; } var vie = 7 + 9 * a, ph = (temps / vie + b) % 1, ro = lisse(0.5, 1, ph), ta = 1 + 2.6 * c * c, xx = cel[0] + cel[2] * (0.30 + 0.5 * ro) + (d - 0.5) * 0.95 * (cel[3] ? 1 : 0.3), yy = cel[1] + cel[3] * (0.30 + 0.5 * ro) + (b - 0.5) * 0.95 * (cel[2] ? 1 : 0.3), h = altitude(C.sol, R.l, R.h, xx, yy) + altitude(C.ep, R.l, R.h, xx, yy) + ta * 0.2; eu.set(a * 6 + ro * 5, b * 6, c * 6 + ro * 4); qt.setFromEuler(eu); mt4.compose(v3.set((xx - B.x) * R.pas, h - base0, (yy - B.y) * R.pas), qt, s3.setScalar(ta)); t.setMatrixAt(j, mt4); f.array[j] = cel[5] * (0.35 + 0.65 * d) * (1 - 0.4 * ro); } t.count = nb; t.instanceMatrix.needsUpdate = true; f.needsUpdate = true; }); }
    var G = { actif: true, groupe: g, edifice: K, bouche: B, place: [60, 0],
      hauteur: function () { return base0; }, altitudeLocale: function (X, Z) { return (base0 + auSol(X, Z)) * ech; }, point: function (X, y, Z) { return new T3.Vector3(X * ech + g.position.x, (base0 + y) * ech, Z * ech + g.position.z); },
      regler: function (r) { r = r || {}; for (var k in r) if (k in P) P[k] = +r[k]; if (r.vent) vent = r.vent; mire.visible = P.mire > 0; return G; },
      net: function () { for (var k = 0; k < nn; k++) vu[k] = H[k]; chg = true; tMaille = tScor = tFront = 9; return G; },
      maj: function (dt, cam, hautPx) {
        dt = Math.min(0.1, dt || 0); temps += dt; UT.value = temps; var e = K.etat(), k, d, mx = 0, act = e.debit > 0; tMaille += dt; tScor += dt; tFront += dt;
        UA.value += ((act ? 1 : 0) - UA.value) * Math.min(1, dt * 1.5 + (dt ? 0 : 1)); UF.value = act ? borne(0.35 + e.auDessus / 45, 0.3, 1.5) * (0.88 + 0.12 * Math.sin(temps * 7.3) * Math.sin(temps * 3.1)) : 0; UC.uSoufre.value = P.soufre; UC.uBraise.value = P.braise;
        for (k = 0; k < nn; k++) { d = H[k] - vu[k]; if (d > 0.01 || d < -0.01) { vu[k] += d * Math.min(1, dt * 4); if (Math.abs(d) > mx) mx = Math.abs(d); } }
        if (chg || (tMaille > 0.12 && (mx > 0.02 || tMaille > 0.6))) { socler(); mailler(); tMaille = 0; chg = false; } if (tScor > 2.5) { semer(); tScor = 0; } if (tFront > 3) { chercherFront(); tFront = 0; } if (front.length) rouler();
        var hf = e.fontaine, u = jet.material.uniforms, bs = K.bases(), pr = K.principale; hautPx = hautPx || 900; jet.visible = act && hf > 1; u.uV.value = Math.sqrt(2 * 9.81 * Math.max(1, hf + 2)); u.uPxM.value = hautPx; u.uPart.value = bs.length > 1 ? 1 / bs.length + (1 - 1 / bs.length) * e.concentration : 1; u.uVent.value.set(vent[0], 0, vent[1]);
        for (k = 0; k < 8; k++) { var b = k === 0 ? bs[pr] : bs[k % bs.length]; u.uBases.value[k].set(b[0], (k === 0 ? lacY : sol(b[0], b[1]) - base0) + (k === 0 ? 0 : 0.5), b[1], k === 0 ? e.conduit * 0.55 : 7); }
        var v = S.vapeurs()[0], ue = eclat.material.uniforms; eclat.visible = !!v; if (v) { ue.uV.value = 13 + 9 * Math.max(0, Math.sin(temps * 0.7)); ue.uPxM.value = hautPx; for (k = 0; k < 8; k++) ue.uBases.value[k].set((v[0] - B.x) * R.pas, altitude(C.sol, R.l, R.h, v[0], v[1]) - base0 + 2, (v[1] - B.y) * R.pas, 14); }
        fils.visible = act && P.cheveux > 0 && e.auDessus > 1; if (fils.visible) { gf.instanceCount = Math.round(nf * borne(e.auDessus / 22, 0.12, 1) * P.cheveux); UFi.uPxM.value = hautPx; UFi.uDessus.value = e.hauteur + e.auDessus; UFi.uVent.value.set(vent[0], 0, vent[1]); if (cam) UFi.uSoleilVue.value.copy(U.uSoleilDir.value).transformDirection(cam.matrixWorldInverse); }
        fumer.forEach(function (f, j) { var on = P.fumerolles > 0 && e.hauteur > 3; f.visible = on; if (!on) return; var a = e.breche + 2.2 + j * 1.35, rr = e.bouche * 0.5 + 1, X = Math.cos(a) * rr, Z = Math.sin(a) * rr, w = f.material.uniforms; w.uOrigine.value.copy(G.point(X, auSol(X, Z), Z)); w.uTemps.value = temps + j * 5; w.uForce.value = P.fumerolles * 0.8; w.uHaut.value = hautPx; w.uVent.value.set(vent[0] * 0.12, 0, vent[1] * 0.12); });
        return G;
      },
      etat: function () { return { lambeaux: jet.visible ? jet.geometry.instanceCount : 0, cheveux: fils.visible ? gf.instanceCount : 0, scories: tas.reduce(function (a, t) { return a + t.count; }, 0), front: fr.length, eclats: eclat.visible, lac: lac.visible, fumerolles: fumer[0].visible, mire: mire.visible, randonneur: !!perso && perso.visible }; },
      liberer: function () { o.scene.remove(g); fumer.forEach(function (f) { o.scene.remove(f); }); libere.forEach(function (a) { a.dispose(); }); G.actif = false; } };
    G.net(); return G;
  }
  /* la loupe : une dalle de 34 cm où le vent a accroché des cheveux et des larmes de Pelé (modèle Blender, 1 unité = 1 cm). Le vent fait frémir les bouts libres. */
  function loupe(o) {
    o = o || {}; var T3 = o.THREE; if (!voulu() || !T3 || !o.scene || !o.modele) return null; var g = new T3.Group(), libere = [], Ut = { value: 0 }, Uv = { value: 0.5 }, parNom = {};
    (o.modele.scene || o.modele).traverse(function (a) { if (a.isMesh && a.name.indexOf(o.prefixe || 'loupe_') === 0) parNom[a.name] = a; });
    Object.keys(parNom).forEach(function (n) { var a = parNom[n], me = new T3.Mesh(a.geometry), mt;
      if (n === 'loupe_cheveux') { mt = new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, specularIntensity: 1, transparent: true, opacity: 0.93, side: T3.DoubleSide, envMapIntensity: 1.2 }); mt.onBeforeCompile = function (s) { s.uniforms.uT = Ut; s.uniforms.uW = Uv; s.vertexShader = 'uniform float uT, uW; varying vec3 vLm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float k = uv.x*uv.x*uW, f = uv.y*40.; transformed += vec3(sin(uT*(5. + 3.*uv.y) + f), .6*sin(uT*(6.3 + 2.*uv.y) + f*1.7), cos(uT*(4.4 + 3.*uv.y) + f*1.3))*k*.16; vLm = transformed; }');
          s.fragmentShader = 'varying vec3 vLm;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#if NUM_DIR_LIGHTS > 0\n { vec3 l0 = directionalLights[0].direction; float tr = pow(max(0., dot(-l0, normalize(vViewPosition))), 2.); outgoingLight += diffuseColor.rgb*directionalLights[0].color*(.05 + .55*tr); }\n#endif\n#include <opaque_fragment>'); }; }
      else if (n === 'loupe_larmes') mt = new T3.MeshPhysicalMaterial({ color: '#14100c', roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 });
      else if (/_olivine/.test(n)) mt = new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.9, envMapIntensity: 1.3, emissive: new T3.Color('#1a2404'), emissiveIntensity: 0.25 });
      else { mt = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }); mt.onBeforeCompile = function (s) { s.vertexShader = 'varying vec3 vLr; varying vec3 vNr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLr = position; vNr = normal;'); s.fragmentShader = 'varying vec3 vLr;\n' + BRUIT + '\nvarying vec3 vNr;\nfloat k3(vec3 p){ vec3 w = pow(abs(normalize(vNr)), vec3(4.)); w /= w.x + w.y + w.z; return kwF(p.zy)*w.x + kwF(p.xz)*w.y + kwF(p.xy)*w.z; } float kr(vec3 p){ return k3(p*1.9)*.55 + k3(p*6.3)*.45 - .30*smoothstep(.60, .72, k3(p*3.7 + 9.)); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float kg = kr(vLr); diffuseColor.rgb *= .55 + .95*kg;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float de = dot(dx, r1); vec3 gd = sign(de)*(dFdx(kg)*r1 + dFdy(kg)*r2); normal = normalize(abs(de)*normal - gd*.13); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor - (kg - .5)*.5, .3, 1.);'); }; }
      me.material = mt; me.castShadow = me.receiveShadow = true; libere.push(mt); g.add(me); });
    o.scene.add(g); return { actif: true, groupe: g, noms: Object.keys(parNom), regler: function (r) { if (r && r.vent != null) Uv.value = borne(+r.vent, 0, 1.6); return this; }, maj: function (dt) { Ut.value += Math.min(0.1, dt || 0); return this; }, liberer: function () { o.scene.remove(g); libere.forEach(function (a) { a.dispose(); }); this.actif = false; } };
  }

  /* ---- l'intérieur d'un tunnel : cinq âges sur un modèle Blender (modeles/tunnel.glb) ---- */
  var AGES = [
    { id: 'chenal', de: 0, nom: 'Le chenal', texte: 'La lave coule à l\'air libre entre deux bords figés, les levées.' },
    { id: 'toit', de: 0.2, nom: 'Le toit se ferme', texte: 'La surface refroidit la première. La croûte part des bords et finit par se rejoindre.' },
    { id: 'plein', de: 0.42, nom: 'La lave passe dessous', texte: 'Sous le toit, elle ne perd presque plus de chaleur : elle peut aller loin et rester fluide.' },
    { id: 'banquettes', de: 0.6, nom: 'Le niveau baisse', texte: 'À chaque arrêt du niveau, la lave fige contre les parois et laisse une marche : une banquette.' },
    { id: 'vide', de: 0.85, nom: 'Le tunnel vide', texte: 'L\'éruption est finie, la lave est partie. Le plafond fondu a coulé en stalactites, et un bout de toit est tombé.' }
  ];
  function age(t) { var a = AGES[0]; AGES.forEach(function (x) { if (t >= x.de) a = x; }); return a; }
  /* les formes à un âge donné, en calcul pur : ouvert (1 chenal, 0 toit fermé), mince, niveau de la lave en mètres, banquettes, gouttes, puits */
  function formes(t) { t = borne(+t || 0, 0, 1);
    var bas = lisse(0.58, 0.7, t) * 0.55 + lisse(0.74, 0.92, t) * 1.05;
    return { ouvert: 1 - lisse(0.14, 0.42, t), mince: 1 - lisse(0.3, 0.72, t), niveau: 1.62 - bas, vide: lisse(0.9, 0.98, t), banquettes: lisse(0.6, 0.76, t), gouttes: lisse(0.62, 0.86, t), puits: lisse(0.94, 0.985, t), chaleur: 1 - lisse(0.84, 1, t) * 0.97 }; }
  var VS_TUN = 'varying vec2 vM; varying vec3 vN2; varying vec3 vP; void main(){ vM = position.xz; vec4 w = modelMatrix*vec4(position, 1.); vP = w.xyz; vN2 = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }';
  var FS_TUN = ['uniform float uTemps, uChaleur, uCroute, uGain; varying vec2 vM; varying vec3 vN2; varying vec3 vP;', BRUIT,
    'void main(){ float bord = 1. - smoothstep(.55, 1.7, abs(vM.x)), v = .25 + .75*bord; vec2 q = vec2(vM.x*2.1, vM.y*1.5) + (vec2(kwB(vM*2.3), kwB(vM*2.3 + 9.)) - .5)*.8; float ph = fract(uTemps*.12), ph2 = fract(ph + .5), k = abs(1. - 2.*ph);',
    '  vec2 a = kwPlaques(q - vec2(0., v*ph*3.2)), b = kwPlaques(q - vec2(0., v*ph2*3.2) + 3.7), p = mix(a, b, k); float gr = kwF(vM*3.1 - vec2(0., uTemps*v*.35));',
    '  float cr = clamp(uCroute + (p.x - .5)*.7 - bord*.25, 0., 1.), f = 1. - smoothstep(.0, .16, p.y), T = uChaleur*(mix(1.02, .42, cr) + f*.42*cr)*(.86 + .22*gr);',
    '  vec3 c = kwCorpsNoir(T)*.3 + vec3(.02, .018, .017)*(.6 + gr)*cr; gl_FragColor = vec4(c*uGain, 1.);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  function interieur(o) {
    o = o || {}; var T3 = o.THREE; if (!voulu() || !T3 || !o.scene || !o.modele) return null;
    var g = new T3.Group(), src = o.modele.scene || o.modele, libere = [], U = { uTemps: { value: 0 }, uChaleur: { value: 1 }, uCroute: { value: 0.5 }, uGain: { value: 1 } }, F = formes(0), t = 0, morphes = [], parNom = {}, roche = { uChaud: { value: 1 }, uNiv: { value: 1.6 } };
    var m = src.clone(true); g.add(m); o.scene.add(g);
    m.traverse(function (x) { if (x.name) parNom[x.name] = x; if (!x.isMesh) return; if (x.morphTargetDictionary) morphes.push(x);
      x.castShadow = x.receiveShadow = true; var mt = x.material.clone(); libere.push(mt); x.material = mt; mt.envMapIntensity = 0.5;
      /* grain de la roche et parois rougies par la lave toute proche, calculés au pixel : le modèle reste léger */
      mt.onBeforeCompile = function (sh) { sh.uniforms.uChaud = roche.uChaud; sh.uniforms.uNiv = roche.uNiv;
        sh.vertexShader = 'varying vec3 vL0; varying vec3 vNL;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vL0 = (modelMatrix * vec4(transformed, 1.)).xyz; vNL = mat3(modelMatrix) * objectNormal;\n#include <project_vertex>');
        sh.fragmentShader = 'uniform float uChaud, uNiv; varying vec3 vL0; varying vec3 vNL;\n' + BRUIT + '\nfloat kwT(vec3 p){ vec3 w = pow(abs(normalize(vNL)), vec3(4.)); w /= w.x + w.y + w.z; return kwF(p.zy)*w.x + kwF(p.xz)*w.y + kwF(p.xy)*w.z; }\n' + sh.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n float kg = kwT(vL0*3.1), kp = kwT(vL0*17.), kv = smoothstep(.62, .74, kwT(vL0*41.)); diffuseColor.rgb *= (.62 + .5*kg + .34*kp) * (1. - .22*kv);')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (kp - .5)*.5, .16, 1.);')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float h0 = kg*.05 + kp*.016 - kv*.006; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float de = dot(dx, r1); vec3 gd = sign(de)*(dFdx(h0)*r1 + dFdy(h0)*r2); normal = normalize(abs(de)*normal - gd*1.25); }')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float devant = smoothstep(-.02, -.35, vL0.z) + .25*smoothstep(2.0, 1.72, abs(vL0.x))*step(vL0.y, 2.6)*step(1.5, vL0.y), d = max(0., vL0.y - uNiv), pr = exp(-d*1.5) * smoothstep(2.3, 1.5, abs(vL0.x)); totalEmissiveRadiance += diffuseColor.rgb*vec3(4.6, 1.0, .16)*pr*uChaud*min(1., devant) + vec3(.4, .05, .006)*uChaud*min(1., devant)*exp(-d*9.)*smoothstep(2.1, 1.6, abs(vL0.x)); }'); };
    });
    var gl = new T3.PlaneGeometry(3.9, o.long || 26, 40, 60); gl.rotateX(-Math.PI / 2); gl.translate(0, 0, -(o.long || 26) / 2); var ml = new T3.ShaderMaterial({ uniforms: U, vertexShader: VS_TUN, fragmentShader: FS_TUN }), lave = new T3.Mesh(gl, ml); g.add(lave); libere.push(gl, ml);
    /* la tranche de lave vue à la coupe : elle suit le contour du tunnel sous le niveau */
    var gt = new T3.PlaneGeometry(2, 1, 40, 20), mt2 = new T3.ShaderMaterial({ uniforms: Object.assign({ uNiv: roche.uNiv }, U), vertexShader: 'uniform float uNiv; varying vec2 vM; varying float vB; void main(){ float y = (position.y + .5)*uNiv, X = 1.72*pow(max(0., 1. - pow(max(0., 1. - y/1.62), 1.9)), .4); vB = abs(position.x); vM = vec2(position.x*X, y); gl_Position = projectionMatrix*modelViewMatrix*vec4(vM, .05, 1.); }',
      fragmentShader: 'uniform float uTemps, uChaleur, uGain; varying vec2 vM; varying float vB;\n' + BRUIT + '\nvoid main(){ float n = kwF(vM*2.6 + vec2(uTemps*.05, 0.)), b = smoothstep(1., .72, vB)*smoothstep(0., .3, vM.y); vec3 c = kwCorpsNoir(uChaleur*(.5 + .48*b)*(.84 + .26*n))*.3; gl_FragColor = vec4(c*uGain, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), tranche = new T3.Mesh(gt, mt2); tranche.frustumCulled = false; g.add(tranche); libere.push(gt, mt2);
    var lampes = [-1.5, -8, -15, -22].map(function (z) { var L = new T3.PointLight(new T3.Color(1, 0.32, 0.07), 30, 14, 1.6); L.position.set(0, 1, z); g.add(L); return L; });
    function poser() {
      morphes.forEach(function (x) { var d = x.morphTargetDictionary, w = x.morphTargetInfluences; if (d.ouvert != null) w[d.ouvert] = F.ouvert; if (d.mince != null) w[d.mince] = F.mince; if (d.absent != null) w[d.absent] = x.name.indexOf('banquette') === 0 ? 1 - F.banquettes : x.name.indexOf('gouttes') === 0 ? 1 - F.gouttes : 0; });
      if (parNom.gouttes) parNom.gouttes.visible = F.gouttes > 0.01 && F.ouvert < 0.02; if (parNom.banquettes) parNom.banquettes.visible = F.banquettes > 0.01;
      if (parNom.eboulis) parNom.eboulis.visible = F.puits > 0.5; if (parNom.bouchon) parNom.bouchon.visible = F.puits <= 0.5; if (parNom.levres) parNom.levres.visible = F.puits > 0.5;
      lave.position.y = F.niveau; lave.visible = tranche.visible = F.vide < 0.99; U.uChaleur.value = F.chaleur; U.uCroute.value = F.ouvert > 0.5 ? 0.72 : 0.72 - 0.42 * (1 - F.ouvert);
      roche.uChaud.value = F.chaleur * (1 - F.vide); roche.uNiv.value = F.niveau; lampes.forEach(function (L) { L.position.y = F.niveau + 0.45; L.intensity = 17 * F.chaleur * (1 - F.vide); });
    }
    poser();
    var I = { actif: true, groupe: g, uniformes: U, noms: function () { return Object.keys(parNom); }, etat: function () { return { age: t, etape: age(t).id, formes: F }; },
      regler: function (r) { r = r || {}; if (r.age != null) { t = borne(+r.age, 0, 1); F = formes(t); poser(); } if (r.gain != null) U.uGain.value = +r.gain; return I; },
      maj: function (dt) { U.uTemps.value += Math.min(0.1, dt || 0); return I; }, liberer: function () { o.scene.remove(g); libere.forEach(function (z) { z.dispose(); }); I.actif = false; } };
    return I;
  }

  /* ---- le volcan en coupe (v2.1), rendu ---- le vrai relief coupé du nord au sud par le Dolomieu et la fissure du 13 février 2026, sans exagérer les hauteurs ; 1 unité = 100 m
   * const C = KwFX_LAVE.coupe({ THREE, scene, relief, sol }); C.regler({ t: 0 à 1, mode: 'ordinaire' | 'effondrement' }).maj(dt, hauteurPx) ; C.point(nom) : où poser une étiquette
   * La paroi coupée est peinte par le calcul : couches qui suivent la pente, vieux dykes, roche cuite, failles, réservoir. Dykes et fissure dessinés plus épais qu'en vrai (environ 1 m) pour être vus. */
  var FS_COUPE = ['uniform float uTemps, uPlein, uGonfle, uTete, uOuvert, uFige, uCote, uPiston, uPlan, uBas, uProfond, uSecoue; uniform vec2 uCh[14]; varying vec2 vP; varying float vRef; varying float vSurf;', BRUIT,
    'float seg(vec2 p, vec2 a, vec2 b, out float k){ vec2 d = b - a; k = clamp(dot(p - a, d)/dot(d, d), 0., 1.); return length(p - a - d*k); }',
    'float faille(float alt, float s){ return s*mix(500., 455., smoothstep(200., 2400., alt)) + (kwB(vec2(alt*.006, s*3.)) - .5)*46.; }',
    'void main(){ vec2 p = vP; float ax = 1.3*fwidth(p.x) + 1.3*fwidth(p.y); bool dedans = uPlan > .5 && p.x > faille(p.y, -1.) && p.x < faille(p.y, 1.) && p.y > 250. - uPiston;',
    '  vec2 q = p; if (dedans) q.y += uPiston; float prof = vRef - q.y;',
    '  /* couches de lave : elles suivent la pente, plus épaisses et plus sourdes en profondeur */',
    '  float on = prof + (kwF(q*.0021) - .5)*170. + (kwF(q*vec2(.008, .013) + 3.) - .5)*34., ep = 34., c = on/ep, id = floor(c), f = fract(c), h0 = kwH(vec2(id, 3.7)), ec = 3. + 17.*kwH(vec2(id, 8.1));',
    '  float fin = clamp(1. - ax/11., 0., 1.), joint = smoothstep(0., .10 + ax/ep, f)*smoothstep(1., .90 - ax/ep, f), gr = kwF(q*.045), g2 = kwF(q*.19 + 4.);',
    '  vec3 col = mix(vec3(.115, .108, .108), vec3(.205, .188, .176), h0); col *= .72 + .55*gr; float sc = step(.72, kwH(vec2(id, 5.5)))*smoothstep(.42, .62, kwB(vec2(q.x*.0016 + id*7.3, id))); col = mix(col, vec3(.29, .125, .075)*(.7 + .6*gr), sc*.75*(1. - smoothstep(900., 2200., prof)));',
    '  col *= mix(1., .55 + .45*joint, .85*(1. - smoothstep(700., 2600., prof))); col *= .84 + .32*g2*fin + .16*(1. - fin);',
    '  float pris = smoothstep(.93, .99, kwB(vec2(q.x*.11 + id*5., id*1.7)))*step(.45, h0)*fin; col *= 1. - .35*pris;',
    '  /* roche cuite par l\'eau chaude, sous le sommet, à plus de 350 m (Peltier et al. 2012) */',
    '  float cuit = smoothstep(330., 620., prof)*exp(-pow(q.x/(620. + 240.*kwF(q*.002)), 4.))*smoothstep(-100., 500., q.y); col = mix(col, vec3(.30, .235, .12)*(.6 + .75*kwF(q*vec2(.02, .011))), cuit*.42);',
    '  /* vieux dykes : la lave des anciennes éruptions, figée dans ses fissures */',
    '  for (int j = 0; j < 2; j++) { float pa = j == 0 ? 126. : 209.; float cx = floor((q.x + 40.*float(j))/pa); float a = kwH(vec2(cx, 11.3 + float(j))), b = kwH(vec2(cx, 23.1 + float(j))), x0 = (cx + .5 + (a - .5)*.7)*pa - 40.*float(j) + (q.y - 1000.)*(b - .5)*.22 + (kwB(vec2(q.y*.011, cx)) - .5)*30., haut = 700. + 1650.*b*exp(-abs(q.x)/2600.), w = 3.5 + 4.*a; float d = abs(q.x - x0) - w; float m = (1. - smoothstep(-ax, ax, d))*smoothstep(haut + 60., haut - 60., q.y)*step(60., prof); col = mix(col, vec3(.27, .27, .285)*(.8 + .4*g2)*(1. - .35*smoothstep(-w*.6, 0., d)), m*.85); }',
    '  col *= 1. - .35*smoothstep(26., 0., prof); vec3 lum = vec3(0.);',
    '  if (uPlan > .5) {',
    '    /* failles du piston */ for (int s = 0; s < 2; s++) { float d = abs(p.x - faille(p.y, s == 0 ? -1. : 1.)); float m = (1. - smoothstep(2. + ax, 5. + ax*1.6, d))*step(260. - uPiston, p.y); col = mix(col, vec3(.04, .03, .028), m*(.35 + .6*step(1., uPiston))); lum += vec3(.9, .5, .25)*m*uSecoue*.25; }',
    '    /* le réservoir : une poche de magma et de cristaux */',
    '    float toit = 300. - uPiston*.9, bas = -260., cy = (toit + bas)*.5, hy = (toit - bas)*.5*(.90 + .14*uGonfle)*(.8 + .2*uPlein), hx = 500.*(.93 + .06*uGonfle)*(.9 + .1*uPlein); vec2 e = vec2(p.x/hx, (p.y - cy)/hy); float an = atan(e.y, e.x), r = length(e) + (kwB(vec2(an*3., 2.) + 5.) - .5)*.16 + (kwF(p*.012) - .5)*.09;',
    '    float dR = (r - 1.)*min(hx, hy), poche = 1. - smoothstep(-7. - ax, 7. + ax, dR); vec2 cv = p*.0065 + vec2(kwF(p*.004 + uTemps*.012), kwF(p*.004 + 7. - uTemps*.015))*1.5; float T = (.55 + .22*uPlein + .16*kwF(cv + vec2(0., -uTemps*.03)))*(1. - .20*smoothstep(-90., 0., dR));',
    '    vec3 mg = kwCorpsNoir(T)*.62; float cri = smoothstep(.80, .86, kwB(p*.085 + vec2(uTemps*.03, 0.))); mg = mix(mg, mg*.62 + vec3(.05, .09, .0), cri*.4*fin); col = mix(col, mg, poche); lum += vec3(.95, .26, .05)*.30*uPlein*exp(-max(dR, 0.)/85.)*(1. - poche)*(.5 + gr);',
    '    /* arrivée d\'en bas : des fissures verticales, sous la poche */',
    '    { float x0 = 70. + (kwB(vec2(p.y*.0016, 9.)) - .5)*220.*smoothstep(-200., -2500., p.y), d = abs(p.x - x0), w = 7. + uProfond*5. + (uBas < -2000. ? 14. : 0.); float m = (1. - smoothstep(w, w + 2.*ax, d))*smoothstep(-190., -260., p.y), v = .75 + .25*sin(p.y*.012 - uTemps*2.2); col = mix(col, kwCorpsNoir(.34 + .46*uProfond*v)*.6 + vec3(.05, .02, .015), m); lum += vec3(.9, .25, .05)*.28*uProfond*v*exp(-max(d - w, 0.)/(26. + ax*3.))*smoothstep(-190., -260., p.y)*(1. - m); }',
    '    /* la fissure du 13 février 2026 */',
    '    if (uOuvert > 0.) { float best = 1e5, ou = 0.; for (int i = 0; i < 13; i++) { float k; float d = seg(p, uCh[i], uCh[i + 1], k); if (d < best) { best = d; ou = (float(i) + k)/13.; } } best += (kwF(p*.03) - .5)*7.; float va = 1. - smoothstep(uTete - .015, uTete + .004, ou), w = (7.5 + 3.*sin(ou*31.))*mix(.45, 1., smoothstep(uTete + .02, uTete - .10, ou))*(1. - .2*uFige), m = (1. - smoothstep(w, w + 1.6*ax, best))*va; float cr = (1. - smoothstep(1.5, 2. + 1.6*ax, best))*(1. - va)*(1. - smoothstep(uTete, uTete + .09, ou));',
    '      float Tf = mix(.95, .0, uFige)*(.82 + .18*sin(ou*60. - uTemps*7.)); vec3 fc = kwCorpsNoir(Tf)*.8 + vec3(.30, .30, .315)*uFige*(.8 + .4*g2); col = mix(col, fc, m); col = mix(col, vec3(.015), cr*.8); lum += vec3(1., .33, .06)*.5*exp(-max(best - w, 0.)/(18. + ax*2.))*va*(1. - m)*(1. - uFige); }',
    '    /* 2007 : la lame de magma part vers le Grand Brûlé, vers toi ; on la voit par la tranche */',
    '    if (uCote > 0.) { float x0 = 455. + (p.y - 100.)*.06 + (kwB(vec2(p.y*.02, 4.)) - .5)*22., d = abs(p.x - x0), H = smoothstep(-60., 0., p.y)*smoothstep(520., 380., p.y), m = (1. - smoothstep(9., 9. + 1.6*ax, d))*H; col = mix(col, kwCorpsNoir((.62 + .4*uCote)*(.86 + .14*sin(p.y*.03 - uTemps*5.)))*.8, m*uCote); lum += vec3(1., .33, .06)*.45*uCote*exp(-max(d - 9., 0.)/30.)*H*(1. - m); }',
    '    /* le niveau de la mer, en pointillés */ { float m = (1. - smoothstep(1.2*ax, 2.*ax, abs(p.y)))*step(.5, fract(p.x/90.))*step(1., abs(p.x) - 620.); col = mix(col, vec3(.45, .68, .82), m*.75); }',
    '  }',
    '  float bord = smoothstep(uBas, uBas + (uBas < -2000. ? 900. : 330.), p.y); float bx = dFdx(gr), by = dFdy(gr); float relf = clamp(1. + (bx - by)*2.2*fin, .7, 1.4);',
    '  col = (col*relf*1.55 + lum)*mix(.10, 1., bord); gl_FragColor = vec4(col, 1.);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n');
  function coupe(o) {
    o = o || {}; var T3 = o.THREE; if (!voulu() || !T3 || !o.scene || !o.relief) return null;
    var R = o.relief, pas = R.pas, E = 0.01, XC = 136, Y0 = 94, Y1 = 238, X0 = 2, g = new T3.Group(), libere = [], st = { t: 0, mode: 'ordinaire', large: 0 }, z = new Float32Array(o.zAvant || R.z), K = { z: z, l: R.l, h: R.h, pas: pas }, D = dolomieu({ l: R.l, h: R.h, pas: pas, z: new Float32Array(z) }), F = dessous(0), i, j, k;
    var ref = new Float32Array(z); D.creuser(0, ref);
    function haut(x, y, q) {                    /* lissage de Catmull-Rom entre les points du relief : pas de facettes de 36 m */
      q = q || z; var x1 = Math.floor(x), y1 = Math.floor(y), fx = x - x1, fy = y - y1, a = [], n, m; function c(p0, p1, p2, p3, f) { return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); }
      for (n = -1; n <= 2; n++) { var r = []; for (m = -1; m <= 2; m++) r.push(q[borne(y1 + n, 0, R.h - 1) * R.l + borne(x1 + m, 0, R.l - 1)]); a.push(c(r[0], r[1], r[2], r[3], fx)); } return c(a[0], a[1], a[2], a[3], fy); }
    function X(x) { return (x - XC) * pas * E; } function Z(y) { return (y - DESSOUS.reservoir.y) * pas * E; }
    /* le dessus : un point tous les 18 m, plus serré vers la coupe */
    var nx = 190, ny = 288, xs = [], gt = new T3.BufferGeometry(), P = new Float32Array((nx + 1) * (ny + 1) * 3), UV = new Float32Array((nx + 1) * (ny + 1) * 2), I = []; for (i = 0; i <= nx; i++) xs.push(XC - (XC - X0) * Math.pow(i / nx, 1.25));
    for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { k = j * (nx + 1) + i; var yy = Y0 + (Y1 - Y0) * j / ny; P[k * 3] = X(xs[i]); P[k * 3 + 2] = Z(yy); UV[k * 2] = (xs[i] + 0.5) / R.l; UV[k * 2 + 1] = (yy + 0.5) / R.h; if (i < nx && j < ny) I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    gt.setAttribute('position', new T3.BufferAttribute(P, 3)); gt.setAttribute('uv', new T3.BufferAttribute(UV, 2)); gt.setIndex(I);
    var US = { uFl: { value: 0 }, uT: { value: 0 }, uFis: { value: new T3.Vector2(X(DESSOUS.sortie.x), Z(DESSOUS.sortie.y)) } }, ms = new T3.MeshStandardMaterial({ map: o.sol || null, color: o.sol ? '#ffffff' : '#6a5f58', roughness: 0.95, side: T3.DoubleSide });
    ms.onBeforeCompile = function (s) { Object.assign(s.uniforms, US); s.vertexShader = 'varying vec3 vMo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMo = position;');
      s.fragmentShader = 'uniform float uFl, uT; uniform vec2 uFis; varying vec3 vMo;\n' + BRUIT + '\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec2 mm = vMo.xz*100.; float gA = kwF(mm/9.), gB = kwF(mm/52. + 3.); diffuseColor.rgb *= (.62 + .5*gA + .36*gB)*1.25; vec2 dF = vMo.xz - uFis; float lg = abs(dF.y + dF.x*.35 + (kwF(mm/30.) - .5)*.5), coul = smoothstep(.34, .10, lg)*smoothstep(-.5, .0, dF.x)*uFl; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02), coul);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float hh = gA*.10 + gB*.42; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float de = dot(dx, r1); vec3 gd = sign(de)*(dFdx(hh)*r1 + dFdy(hh)*r2); normal = normalize(abs(de)*normal - gd*.55); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec2 pl = kwPlaques(mm/13. - vec2(uT*.35, 0.)); totalEmissiveRadiance += kwCorpsNoir(.55 + .5*(1. - smoothstep(0., .22, pl.y)))*coul*.7; }'); };
    var dessus = new T3.Mesh(gt, ms); dessus.castShadow = dessus.receiveShadow = true; g.add(dessus); libere.push(gt, ms);
    /* la paroi coupée et les deux bouts */
    var U = { uTemps: { value: 0 }, uPlein: { value: 0.6 }, uGonfle: { value: 0 }, uTete: { value: 0 }, uOuvert: { value: 0 }, uFige: { value: 0 }, uCote: { value: 0 }, uPiston: { value: 0 }, uProfond: { value: 0 }, uSecoue: { value: 0 }, uBas: { value: -900 }, uCh: { value: [] } };
    var zs = haut(XC, DESSOUS.sortie.y), Zs = (DESSOUS.sortie.y - DESSOUS.reservoir.y) * pas; for (i = 0; i < 14; i++) { var u = i / 13, a = 1 - u, b0 = [150, 270], b1 = [330, 950], b2 = [1560, 1050], b3 = [Zs, zs + 2]; U.uCh.value.push(new T3.Vector2(a * a * a * b0[0] + 3 * a * a * u * b1[0] + 3 * a * u * u * b2[0] + u * u * u * b3[0], a * a * a * b0[1] + 3 * a * a * u * b1[1] + 3 * a * u * u * b2[1] + u * u * u * b3[1])); }
    var VS = 'attribute vec3 aP; uniform float uBas; varying vec2 vP; varying float vRef; varying float vSurf; void main(){ float al = mix(uBas, aP.y, uv.y); vP = vec2(aP.x, al); vRef = aP.z; vSurf = aP.y; vec3 p = position; p.y = al*.01; gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }', murs = [];
    function mur(n, f, plan) { var q = new T3.BufferGeometry(), p = new Float32Array((n + 1) * 6), a2 = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), id = []; for (var e = 0; e < n; e++) id.push(e * 2, e * 2 + 2, e * 2 + 1, e * 2 + 1, e * 2 + 2, e * 2 + 3); for (e = 0; e <= n; e++) { uv[e * 4 + 1] = 0; uv[e * 4 + 3] = 1; }
      q.setAttribute('position', new T3.BufferAttribute(p, 3)); q.setAttribute('aP', new T3.BufferAttribute(a2, 3)); q.setAttribute('uv', new T3.BufferAttribute(uv, 2)); q.setIndex(id); var mt = new T3.ShaderMaterial({ uniforms: Object.assign({}, U, { uPlan: { value: plan } }), vertexShader: VS, fragmentShader: FS_COUPE, side: T3.DoubleSide }), me = new T3.Mesh(q, mt); me.frustumCulled = false; g.add(me); libere.push(q, mt); murs.push({ q: q, n: n, f: f }); }
    mur(576, function (e) { var y = Y0 + (Y1 - Y0) * e / 576; return [X(XC), Z(y), (y - DESSOUS.reservoir.y) * pas, haut(XC, y), haut(XC, y, ref)]; }, 1);
    [Y0, Y1].forEach(function (y) { mur(150, function (e) { var x = xs[e]; return [X(x), Z(y), (x - XC) * pas + y * 31, haut(x, y), haut(x, y, ref)]; }, 0); }); mur(144, function (e) { var y = Y0 + (Y1 - Y0) * e / 144; return [X(X0), Z(y), (y - 40) * pas, haut(X0, y), haut(X0, y, ref)]; }, 0);
    function batir() { var a; for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) P[(j * (nx + 1) + i) * 3 + 1] = haut(xs[i], Y0 + (Y1 - Y0) * j / ny) * E; gt.attributes.position.needsUpdate = true; gt.computeVertexNormals();
      murs.forEach(function (m) { var p = m.q.attributes.position.array, q = m.q.attributes.aP.array; for (var e = 0; e <= m.n; e++) { a = m.f(e); for (var s = 0; s < 2; s++) { p[e * 6 + s * 3] = a[0]; p[e * 6 + s * 3 + 1] = a[3] * E; p[e * 6 + s * 3 + 2] = a[1]; q[e * 6 + s * 3] = a[2]; q[e * 6 + s * 3 + 1] = a[3]; q[e * 6 + s * 3 + 2] = a[4]; } } m.q.attributes.position.needsUpdate = m.q.attributes.aP.needsUpdate = true; }); }
    /* séismes : de petits éclats sur la paroi ; fontaine : des lambeaux sur leur vraie course */
    var NS = 90, r0 = alea(17), sg = new T3.BufferGeometry(), sp = new Float32Array(NS * 3), sa = new Float32Array(NS * 3); function placer(m) { for (i = 0; i < NS; i++) { var y, al; if (m === 'effondrement') { var c = i % 2 ? 1 : -1; y = c * (480 + 50 * (r0() - 0.5)); al = 350 + 1950 * r0(); } else { var q = Math.pow(r0(), 0.8); y = -260 + 640 * r0() + 420 * q; al = 330 + 1700 * q; } sp[i * 3] = 0.06; sp[i * 3 + 1] = al * E; sp[i * 3 + 2] = y * E; sa[i * 3] = r0(); sa[i * 3 + 1] = 0.35 + 0.65 * Math.pow(r0(), 2); sa[i * 3 + 2] = 0.6 + r0() * 0.9; } sg.attributes.position && (sg.attributes.position.needsUpdate = sg.attributes.a.needsUpdate = true); } placer('ordinaire');
    sg.setAttribute('position', new T3.BufferAttribute(sp, 3)); sg.setAttribute('a', new T3.BufferAttribute(sa, 3)); var UQ = { uT: { value: 0 }, uF: { value: 0 }, uPx: { value: 900 }, uG: { value: 1 } }, sm = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: UQ, vertexShader: 'attribute vec3 a; uniform float uT, uF, uPx, uG; varying float v; void main(){ float c = fract(uT*a.z*.55 + a.x); v = step(a.x*.97, uF)*exp(-c*5.)*smoothstep(0., .02, c); vec4 m = modelViewMatrix*vec4(position, 1.); gl_PointSize = uPx*uG*(.10 + .30*a.y + .35*c*a.y)/max(.1, -m.z); gl_Position = projectionMatrix*m; }', fragmentShader: 'varying float v; void main(){ float r = length(gl_PointCoord - .5)*2.; float a = (smoothstep(.34, .0, r) + .55*smoothstep(.12, .0, abs(r - .82)))*v; if (a < .01) discard; gl_FragColor = vec4(1., .93, .62, a); }' }), seis = new T3.Points(sg, sm); seis.frustumCulled = false; seis.renderOrder = 4; g.add(seis); libere.push(sg, sm);
    var NF = 420, fg = new T3.BufferGeometry(), fa = new Float32Array(NF * 4); for (i = 0; i < NF * 4; i++) fa[i] = r0(); fg.setAttribute('position', new T3.BufferAttribute(new Float32Array(NF * 3), 3)); fg.setAttribute('a', new T3.BufferAttribute(fa, 4)); var UF = { uT: { value: 0 }, uF: { value: 0 }, uPx: { value: 900 }, uO: { value: new T3.Vector3() } };
    var fm = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: UF, vertexShader: 'attribute vec4 a; uniform float uT, uF, uPx; uniform vec3 uO; varying float v; void main(){ float V = sqrt(2.*9.81*62.)*(.45 + .55*a.x)*sqrt(uF), du = 2.*V/9.81 + .4, t = fract(uT/du*1. + a.y)*du, an = a.z*6.283, e = 5.5*a.w; vec3 p = vec3(cos(an)*e*t*.7, V*t - 4.905*t*t, sin(an)*e*t*.7 + (a.w - .5)*70.); v = (1. - .6*t/du)*step(.02, uF); vec4 m = modelViewMatrix*vec4(uO + p*.01, 1.); gl_PointSize = max(1.5, uPx*.042*(.5 + a.x)/max(.1, -m.z)); gl_Position = projectionMatrix*m; }', fragmentShader: 'varying float v; void main(){ float a = smoothstep(1., .1, length(gl_PointCoord - .5)*2.)*v; gl_FragColor = vec4(vec3(1., .42*v, .09*v)*a, a); }' }), font = new T3.Points(fg, fm); font.frustumCulled = false; font.renderOrder = 5; g.add(font); libere.push(fg, fm); UF.uO.value.set(X(DESSOUS.sortie.x), zs * E, Z(DESSOUS.sortie.y));
    var lampe = new T3.PointLight('#ff6a24', 0, 14, 1.5); lampe.position.copy(UF.uO.value).add(new T3.Vector3(0.3, 0.7, 0)); g.add(lampe);
    var pose = null; function creuser(p) { if (pose === p) return; pose = p; D.creuser(p, z, st.mode === 'effondrement' ? 90 + 60 * p / D07.fond : 1e4); batir(); }
    function poser() { F = dessous(st.t, st.mode); creuser(st.mode === 'effondrement' ? F.piston : D07.fond); U.uPlein.value = F.plein; U.uGonfle.value = F.gonfle; U.uTete.value = F.tete * 1.03; U.uOuvert.value = F.ouvert; U.uFige.value = F.fige; U.uCote.value = F.cote; U.uPiston.value = F.piston; U.uProfond.value = F.profond; U.uSecoue.value = F.secoue; UQ.uF.value = F.seismes; UF.uF.value = F.fontaine; font.visible = F.fontaine > 0.02; US.uFl.value = F.fontaine; }
    poser(); o.scene.add(g);
    var LD = { sommet: [0.1, function () { return haut(110, 150) * E; }, Z(150), X(110)], dolomieu: [0, function () { return haut(XC, 152) * E; }, 0], poche: [0, function () { return 0.1; }, 0], failles: [0, function () { return 12.5; }, 4.7], dyke: [0, function () { return 9.6; }, 10.2], sortie: [0, function () { return zs * E; }, Z(DESSOUS.sortie.y)], mer: [0, function () { return 0; }, -11], profond: [0, function () { return -62; }, 0.7], arrivee: [0, function () { return -5; }, 0.7], cote: [0, function () { return 3.6; }, 4.8], vieux: [0, function () { return 7.5; }, -9.5], couches: [0, function () { return haut(XC, 118) * E - 2.2; }, Z(118)] };
    var C = { actif: true, groupe: g, uniformes: U, etat: function () { return { t: st.t, mode: st.mode, age: ageCoupe(st.t, st.mode).id, formes: F, large: st.large, fond: haut(XC, 152) }; },
      point: function (n) { var a = LD[n]; return a ? new T3.Vector3(a[3] == null ? a[0] : a[3], a[1](), a[2]) : null; },
      regler: function (r) { r = r || {}; if (r.mode && r.mode !== st.mode) { st.mode = r.mode === 'effondrement' ? 'effondrement' : 'ordinaire'; pose = null; placer(st.mode); } if (r.t != null) st.t = borne(+r.t, 0, 1); if (r.large != null) st.large = r.large ? 1 : 0; U.uBas.value = st.large ? -8800 : -900; UQ.uG.value = st.large ? 1.8 : 1; poser(); return C; },
      maj: function (dt, px) { dt = Math.min(0.1, dt || 0); U.uTemps.value += dt; UQ.uT.value += dt; UF.uT.value += dt; US.uT.value += dt; if (px) UQ.uPx.value = UF.uPx.value = px; lampe.intensity = F.fontaine * (26 + 6 * Math.sin(U.uTemps.value * 9)); return C; },
      liberer: function () { o.scene.remove(g); libere.forEach(function (q) { q.dispose(); }); C.actif = false; } };
    return C;
  }

  var SAVOIR = {
    sujet: 'lave : coulée sur un vrai relief, croûte, fontaine, panache', version: VERSION, date: '2026-12-30', moduleNom: 'kwelafe-fx-lave.js',
    resume: 'La coulée de lave en deux parties : une simulation pure (la lave descend le relief, refroidit, fige et devient du sol, atteint la route ou la mer) et un rendu three.js (terrain déplacé, plaques de croûte emportées par le courant, fentes qui rougeoient, fontaine, panache, vapeur en mer, lueur sur les alentours). Depuis la 2.0 : cône éruptif bâti par ses projections, cheveux et larmes de Pelé, lave cordée et gratons, gaz, trémor, plateforme en mer rongée par la houle. Depuis la 2.1 : le volcan en coupe (poche, fissure, piston de 2007), l\'effondrement du Dolomieu palier par palier, vingt stations sismiques et la recherche d\'une secousse, les niveaux d\'alerte de 2026, cinq roches.',
    quand: ['volcan en coupe', 'surveillance du volcan', 'niveaux d\'alerte', 'effondrement du Dolomieu', 'cône éruptif qui grandit', 'cheveux de Pelé', 'jeu ou atelier sur le volcan', 'montrer où irait une coulée', 'nuit d\'éruption', 'lave qui arrive à la mer'],
    regles: [
      'Tout est repère : débits, vitesses, refroidissement et épaisseurs ne sont calés sur aucune éruption réelle. Le dire à l\'écran dès qu\'un chiffre s\'affiche. Ce n\'est pas un outil de prévision.',
      'La simulation est pure et rejouable : la tester sous Node avant de toucher au rendu. Le rendu ne change jamais la simulation.',
      'La lave figée devient du sol : c\'est elle qui fait les levées, les chenaux et le delta en mer. Ne pas la remettre à plat entre deux coulées.',
      'Le jour, une coulée est sombre avec des fentes orange ; c\'est la nuit qu\'elle éclaire. Régler la lueur avec l\'heure, pas à la main.',
      'Une coulée vue de loin est un ruban : garder des plaques assez grandes pour être lues de loin, et les fondre en leur moyenne quand elles passent sous le pixel.',
      'WebGLRenderer seulement. Avec KwFX Chaîne : sol: false et ombres: false, le terrain a son propre éclairage. Pour un rendu WebGPU, KwFX_TSL a sa matière de lave.',
      'Ton doux : pas de maison détruite ni de panique à l\'écran. On montre le phénomène, la route coupée et la mer atteinte, et ce que font les gardiens de l\'île.',
      'Pour poser une coulée sur le terrain d\'un autre module : posee: true, mer: false, et donner des altitudes (champs.sol0) un peu au-dessus de ce terrain.',
      'Tunnels : option tunnels (0 à 1, zéro par défaut, rien ne change sans elle). Le toit naît quand la croûte tient des heures sur un débit régulier ; il isole, la lave va plus loin et ressort plus bas (résurgences). « Voir sous le toit » se dit à l\'écran : la couleur est un code, pas ce que l\'œil verrait.',
      'Le cône grandit par ses projections : jamais en agrandissant un modèle. Environ 2 % de la lave émise est projetée ; quatre hauteurs réelles (2022, 2026) règlent ce qui reste, les débits de 2022 sont supposés.',
      'Cheveux de Pelé : en vol ils sont grossis pour être vus, le dire à l\'écran ; de tout près (la loupe) ils sont à l\'échelle. Toujours donner la consigne : ne pas toucher à main nue, laver fruits et légumes, surveiller les pâturages.',
      'Le relief des tuiles date d\'avant avril 2007 : pour montrer le volcan d\'aujourd\'hui, dolomieu(R).poser(Infinity) avant toute chose.',
      'Coupe : la profondeur de la poche et des séismes est mesurée, sa forme et le trajet du magma sont supposés, les fissures sont grossies. Le dire à l\'écran.',
      'Alerte : l\'observatoire propose, le préfet décide. Expliquer, jamais donner une consigne à la place de la préfecture.',
      'Une éruption longue se calcule à l\'avance (outils/kwfx-lave/eruption2026.cjs) et se relit dans les deux sens par S.charger().',
      'Pas de son dans le module : le jeu joue ses bruitages (sonothèque du Directeur ou ElevenLabs, jamais de voix) sur les événements mer, route et fin.'
    ],
    sources: ['Avril 2007 : Michon et al. 2007 (GRL) ; Derrien et al. 2020 (Volcanica) pour les volumes ; Peltier et al. 2012 pour l\'eau chaude sous le sommet.', 'Stations : réseau PF, OVPF-IPGP, doi 10.18715/REUNION.PF (Résif).', 'Alertes : préfecture de La Réunion et OVPF-IPGP, communiqués de janvier à mai 2026 ; dispositif ORSEC, arrêté du 8 novembre 2021.', 'Cône : 19 m le 24 septembre et près de 40 m le 3 octobre 2022 (Futura) ; 19 m le 27 février 2026 (OVPF-IPGP, bulletin de février) ; environ 25 m le 22 mars 2026 (Objectif Volcans). Part projetée, environ 2 % (L. Leduc, Futura ; Ph. Mairine, académie de La Réunion : 1 à 2 %). Forme observée sur la photo de D. Smittarello, 18 juillet 2017 (imaggeo, CC BY 3.0).', 'Éruption du 13 février au 12 avril 2026 : bulletins mensuels de l\'OVPF-IPGP de février et d\'avril 2026.', 'Cheveux de Pelé : 1 à 300 micromètres de diamètre, verre brun (Duffield et al. 1977, USGS) ; consignes de la préfecture et de l\'ARS de La Réunion ; retombées d\'avril 2020 au Tampon et à la Plaine des Cafres (La 1ère).', 'Olivine : océanite d\'avril 2007 (L. Michon, hal-01583061).', 'Tunnels : OVPF-IPGP, communiqués des 27 février, 4, 11, 14, 22 et 25 mars et 1er avril 2026 ; L. Michon, « Tunnel de lave du Brûlé des Citrons Galets », Université de La Réunion (hal-01583115) : 1,5 m de haut en moyenne, jusqu\'à 4 m de diamètre, banquettes, stalactites, regards. Épaisseur de croûte 0,078 m par racine d\'heure : Hon et al. 1994 (Hawaï).', 'Température d\'émission du basalte d\'environ 1 150 °C, lave lisse (pāhoehoe) ou en gratons (ʻaʻā) selon le relief et le débit : article de L. Leduc, Futura, 24 décembre 2024.', 'Arrivée en mer : panaches de vapeur et de gaz acides (NASA Earth Observatory, d\'après l\'OVPF).', 'Principe des automates cellulaires de coulées de lave (épaisseur critique, refroidissement, figeage) : principes seulement, aucun code repris.', 'Relief : tuiles Terrarium ; route : OpenStreetMap (ODbL).'],
    limites: ['Avril 2007 : la plateforme en mer calculée est deux fois et demie trop grande ; le relevé de la profondeur du trou est compté depuis le bord le plus haut, faute de repère publié.', 'Vitesse des ondes sismiques : une seule valeur, 3,5 km/s.', 'Repères non calés sur une éruption réelle.', 'Tunnels : le toit suit une loi mesurée à Hawaï, son pouvoir isolant est un repère ; la largeur réelle d\'un tunnel (1,5 à 4 m) est bien plus fine que la maille du relief (36 m).', 'Mesuré dans Chromium (rendu logiciel) seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  var API = { version: VERSION, voulu: voulu, relief: relief, cone: cone, simulation: simulation, creer: creer, fonds: fonds, edifice: edifice, monterCone: monterCone, hauteurFontaine: hauteurFontaine, histoires: function () { return HISTOIRES; }, debitA: debitA, cheveux: cheveux, loupe: loupe, ecoute: ecoute, trace: trace, avant: function () { return AVANT; }, dolomieu: dolomieu, stations: stations, ondes: ondes, onde: onde, localiser: localiser, niveaux: function () { return NIVEAUX.slice(); }, alerte: alerte, dessous: dessous, ageCoupe: ageCoupe, agesCoupe: function (m) { return (AGESC[m] || AGESC.ordinaire).slice(); }, coupe: coupe, lieuxDessous: function () { return DESSOUS; }, roches: function () { return ROCHESV.slice(); }, interieur: interieur, formes: formes, ages: function () { return AGES.slice(); }, age: age, reglages: function () { var r = {}; for (var k in REGLAGES) r[k] = REGLAGES[k]; return r; }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_LAVE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
