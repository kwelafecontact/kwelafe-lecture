/* KwFX Lave 1.2 : la coulée de lave qui descend un vrai relief, se couvre d'une croûte, fige et construit le sol.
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
  var VERSION = '1.2';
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
  var FIGE_MAX = 38;
  var DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], DI = [1, 0.7071, 1, 0.7071, 1, 0.7071, 1, 0.7071];
  var REGLAGES = { dt: 60, debit: 25, fluidite: 0.7, epMin: 1, epFroid: 5, tSolide: 0.3, refroid: 0.0012, croute: 0.03, pluie: 0, mer: 0.22, figeage: 0.2, tunnels: 0, toitH: 0.078, cone: 1, coneH: 30, coneV: 150000, conePart: 0.15 };
  function simulation(o) {
    o = o || {};
    var R = o.relief || cone(), l = R.l, h = R.h, n = l * h, d = R.pas, aire = d * d, P = {}, k;
    for (k in REGLAGES) P[k] = o[k] != null ? +o[k] : REGLAGES[k];
    var sol0 = R.z, sol = new Float32Array(sol0), ep = new Float32Array(n), te = new Float32Array(n), fige = new Float32Array(n), cr = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n),
        dE = new Float32Array(n), dC = new Float32Array(n), fx = new Float32Array(n), fy = new Float32Array(n), mer = new Uint8Array(n), route = new Uint8Array(n), toit = new Float32Array(n), vide = new Float32Array(n), agT = new Float32Array(n), pic = new Float32Array(n), pas_ = new Float32Array(n), cn = new Float32Array(n),
        bouches = [], ecoute = {}, B = [l, -1, h, -1], E = { pas: 0, emis: 0, mer: false, route: false, fin: false }, vap = [], res = [], rnd = alea(o.graine == null ? 3 : o.graine), w = new Float32Array(8), i;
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
    /* le cône éruptif : les projections (scories, lave en fusion retombée) s'empilent autour de la bouche. Une part du volume émis sert à le bâtir : il apparaît dès que la lave sort, grandit vite puis ralentit, et se creuse d'un cratère au sommet, d'où la lave déborde sur le flanc. Hauteur maximale, volume et part sont des repères, pas des mesures. */
    function cone_(bo, vol) {
      bo.vc = (bo.vc || 0) + vol * P.cone; var np = bo.points.length, k = 1 - Math.exp(-bo.vc / (P.coneV * np)), H = P.coneH * P.cone * k, Rc = (40 + 90 * k) / d, rm = Math.ceil(Rc) + 1, j, x, y, ii, r, t, rr, dp, hs;
      if (H < 0.02) return;
      for (j = 0; j < np; j++) {
        var cx = bo.points[j] % l, cy = (bo.points[j] / l) | 0;
        for (y = Math.max(1, cy - rm); y <= Math.min(h - 2, cy + rm); y++) for (x = Math.max(1, cx - rm); x <= Math.min(l - 2, cx + rm); x++) {
          ii = y * l + x; if (mer[ii]) continue; r = Math.hypot(x - cx, y - cy) / Rc; if (r >= 1) continue;
          t = H * Math.pow(1 - r, 1.15);                                                         /* flanc du cône : pente régulière */
          rr = r / 0.28; t -= H * 0.42 * Math.exp(-rr * rr);                                      /* cratère : un creux au centre, une lèvre autour */
          if (t < 0) t = 0; dp = t - cn[ii]; if (dp <= 0) continue; dp = Math.min(dp, 0.35 + dp * 0.25); hs = Math.min(dp, FIGE_MAX - fige[ii]); if (hs <= 0) continue;
          cn[ii] += hs; sol[ii] += hs; fige[ii] += hs;
        }
      }
    }
    function unPas() {
      var tun = P.tunnels > 0 ? borne(P.tunnels, 0, 1) : 0, dtH = P.dt / 3600; res.length = 0;
      var x, y, j, ii, q, T, z, dz, som, mx, crit, mob, f, e, ch, x0, x1, y0, y1, b;
      for (b = 0; b < bouches.length; b++) {                                          /* 1. les bouches émettent */
        var bo = bouches[b]; if (!bo.actif || bo.debit <= 0) continue; var part = bo.debit * P.dt / aire / bo.points.length;
        for (j = 0; j < bo.points.length; j++) { ii = bo.points[j]; e = ep[ii] + part; te[ii] = (ep[ii] * te[ii] + part) / e; ep[ii] = e; boite(ii % l, (ii / l) | 0); }
        E.emis += bo.debit * P.dt;
        if (P.cone > 0) cone_(bo, bo.debit * P.dt * P.conePart);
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
      B[0] = bx0; B[1] = bx1; B[2] = by0; B[3] = by1; E.pas++;
    }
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
      var hc = 0; bouches.forEach(function (b) { if (b.vc) { var q = P.coneH * P.cone * (1 - Math.exp(-b.vc / (P.coneV * b.points.length))); if (q > hc) hc = q; } });
      return { version: VERSION, cone: hc, pas: E.pas, heures: E.pas * P.dt / 3600, emis: E.emis, coulant: vol * aire, surface: surf * aire, longueur: lon * d, temperature: tmax, bouches: bouches.filter(function (b) { return b.actif; }).length, mer: E.mer, route: E.route, tunnel: tl * d, resurgences: tl ? nbRes() : 0, fin: E.fin, boite: B.slice(), pluie: P.pluie, fluidite: P.fluidite };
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
      resurgences: function (nb) { var a = [], j2; for (j2 = 0; j2 < res.length; j2 += 2) a.push({ x: res[j2] % l, y: (res[j2] / l) | 0, debit: res[j2 + 1] }); return a.sort(function (p, q) { return q.debit - p.debit; }).slice(0, nb || 6); },
      vapeurs: function () { return vap.slice(0, 6); },
      avancer: function (heures) { return pas(Math.max(1, Math.round((+heures || 1) * 3600 / P.dt))); },
      sur: function (nom, f) { (ecoute[nom] = ecoute[nom] || []).push(f); return function () { ecoute[nom] = (ecoute[nom] || []).filter(function (g) { return g !== f; }); }; },
      recommencer: function () { sol.set(sol0); ep.fill(0); te.fill(0); fige.fill(0); cr.fill(0); vx.fill(0); vy.fill(0); dE.fill(0); dC.fill(0); fx.fill(0); fy.fill(0); toit.fill(0); vide.fill(0); agT.fill(0); pic.fill(0); pas_.fill(0); cn.fill(0); res.length = 0; bouches.length = 0; vap.length = 0; B[0] = l; B[1] = -1; B[2] = h; B[3] = -1; E.pas = 0; E.emis = 0; E.mer = E.route = E.fin = false; return S; }
    };
    return S;
  }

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
    'uniform sampler2D tDyn, tVit, tNor, tSol; uniform vec2 uTexel, uTaille; uniform float uEpMax, uFigeMax, uTemps, uLueur, uPas, uEchelle, uExag, uMouille, uGain, uPosee, uAvecNuages, uEmis, uSous; uniform sampler2D tNua; uniform vec2 uVise;',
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
    '  alb = mix(alb, frais, couvert);',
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
    '  c += emis*uEmis; c *= uGain;',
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
    'uniform vec3 uTeinte, uDessous; uniform float uForce; varying float vAge; varying float vG;',
    'void main(){ vec2 d = gl_PointCoord - .5; float r = dot(d, d)*4.; if (r > 1.) discard; float a = (1. - r); a = a*a*(.55 + .45*vG);',
    '  a *= smoothstep(0., .08, vAge) * (1. - smoothstep(.4, 1., vAge)) * .2 * uForce;',
    '  vec3 c = uTeinte * (.72 + .5*vG) * (.75 + .35*(.5 - d.y)) + uDessous * (1. - smoothstep(0., .3, vAge)) * (.5 + d.y);',
    '  gl_FragColor = vec4(c, a);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'
  ].join('\n');

  function creer(o) {
    o = o || {}; var T3 = o.THREE, S = o.simulation;
    if (!voulu() || !T3 || !S || !o.scene) return null;
    var R = S.relief, l = R.l, h = R.h, pas = R.pas, n = l * h, ech = o.echelle || 0.01, exag = o.exag || 1, EPMAX = 14, FIGEMAX = 40, C = S.champs, i, x, y,
        qual = o.qualite == null ? 2 : o.qualite, grp = new T3.Group(), libere = [], temps = 0, derPas = -1, hautPx = 800;
    grp.scale.setScalar(ech); o.scene.add(grp);
    /* le terrain : un point de maillage par point du relief (un sur deux en qualité légère) */
    var saut = qual < 1 ? 2 : 1, gl2 = Math.floor((l - 1) / saut), gh2 = Math.floor((h - 1) / saut), geo = new T3.PlaneGeometry(1, 1, gl2 + 2, gh2 + 2), pos = geo.attributes.position, uv = geo.attributes.uv, k = 0, loin = o.posee ? 0 : Math.max(l, h) * pas * 5, voile = o.voile || null;
    /* un rang de plus tout autour : le bord du relief est prolongé très loin à la même altitude, pour que l'île ne s'arrête pas au bord de la découpe */
    for (y = 0; y <= gh2 + 2; y++) for (x = 0; x <= gl2 + 2; x++, k++) {
      var cx = Math.min(gl2, Math.max(0, x - 1)) * saut, cy = Math.min(gh2, Math.max(0, y - 1)) * saut;
      var dehors = x === 0 || y === 0 || x === gl2 + 2 || y === gh2 + 2;
      pos.setXYZ(k, (cx - (l - 1) / 2) * pas + (x === 0 ? -loin : x === gl2 + 2 ? loin : 0), C.sol0[cy * l + cx] * (dehors && loin ? 0.55 : 1), (cy - (h - 1) / 2) * pas + (y === 0 ? -loin : y === gh2 + 2 ? loin : 0)); uv.setXY(k, (cx + 0.5) / l, (cy + 0.5) / h);
    }
    pos.needsUpdate = true; uv.needsUpdate = true; geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.2;
    var bDyn = new Uint8Array(n * 4), bVit = new Uint8Array(n * 4), bNor = new Uint8Array(n * 4);
    for (i = 0; i < n; i++) { bVit[i * 4] = bVit[i * 4 + 1] = 128; bDyn[i * 4 + 3] = 255; }
    for (y = 0; y < h; y++) for (x = 0; x < l; x++) { var xa = Math.max(0, x - 1), xb = Math.min(l - 1, x + 1), ya = Math.max(0, y - 1), yb = Math.min(h - 1, y + 1), nx = -(C.sol0[y * l + xb] - C.sol0[y * l + xa]) / ((xb - xa) * pas), nz = -(C.sol0[yb * l + x] - C.sol0[ya * l + x]) / ((yb - ya) * pas), nn = Math.hypot(nx, 1, nz); i = (y * l + x) * 4; bNor[i] = (nx / nn * 0.5 + 0.5) * 255; bNor[i + 1] = (1 / nn * 0.5 + 0.5) * 255; bNor[i + 2] = (nz / nn * 0.5 + 0.5) * 255; bNor[i + 3] = 255; }
    function tex(buf, mip) { var t = new T3.DataTexture(buf, l, h, T3.RGBAFormat, T3.UnsignedByteType); t.magFilter = T3.LinearFilter; t.minFilter = mip ? T3.LinearMipmapLinearFilter : T3.LinearFilter; t.generateMipmaps = !!mip; t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; t.needsUpdate = true; libere.push(t); return t; }
    var tDyn = tex(bDyn, true), tVit = tex(bVit, false), tNor = tex(bNor, false), tSol = o.sol || null;
    if (!tSol) { var gris = new Uint8Array([70, 64, 60, 255]); tSol = new T3.DataTexture(gris, 1, 1, T3.RGBAFormat, T3.UnsignedByteType); tSol.colorSpace = T3.SRGBColorSpace; tSol.needsUpdate = true; libere.push(tSol); }
    var U = T3.UniformsUtils.merge([T3.UniformsLib.fog, {
      uEpMax: { value: EPMAX }, uFigeMax: { value: FIGEMAX }, uExag: { value: exag }, uTemps: { value: 0 }, uLueur: { value: 1 }, uPas: { value: pas }, uEchelle: { value: ech }, uMouille: { value: 0 }, uGain: { value: 1 }, uPosee: { value: o.posee ? 1 : 0 }, uAvecNuages: { value: 0 }, uEmis: { value: 1 }, uSous: { value: 0 }, uVise: { value: new T3.Vector2(1, 1) },
      uTexel: { value: new T3.Vector2(1 / l, 1 / h) }, uTaille: { value: new T3.Vector2(l, h) }, uDemi: { value: new T3.Vector2((l - 1) / 2 * pas, (h - 1) / 2 * pas) },
      uSoleilDir: { value: new T3.Vector3(0.5, 0.7, 0.3).normalize() }, uSoleilCol: { value: new T3.Color(2.6, 2.4, 2.1) }, uCiel: { value: new T3.Color(0.5, 0.62, 0.8) }, uRebond: { value: new T3.Color(0.16, 0.13, 0.1) }
    }]);
    U.tDyn = { value: tDyn }; U.tVit = { value: tVit }; U.tNor = { value: tNor }; U.tSol = { value: tSol }; U.tNua = voile ? voile.tNua : { value: null }; if (voile) { U.uVise = voile.uEcran; U.uAvecNuages = voile.uAvecNuages; }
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
      fumees.push(nuage(NF, VS_FUM, FS_FUM, { uOrigine: { value: new T3.Vector3() }, uVent: { value: new T3.Vector3(0.25, 0, 0.1) }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uHauteur: { value: 900 }, uLarge: { value: 90 }, uTeinte: { value: new T3.Color(0.5, 0.48, 0.46) }, uDessous: { value: new T3.Color(0, 0, 0) } }, false));
    }
    for (j = 0; j < 3; j++) vapeurs.push(nuage(NF, VS_FUM, FS_FUM, { uOrigine: { value: new T3.Vector3() }, uVent: { value: new T3.Vector3(0.25, 0, 0.1) }, uTemps: { value: 0 }, uForce: { value: 0 }, uEchelle: { value: ech }, uHaut: { value: 800 }, uHauteur: { value: 420 }, uLarge: { value: 46 }, uTeinte: { value: new T3.Color(0.82, 0.83, 0.84) }, uDessous: { value: new T3.Color(0, 0, 0) } }, false));
    function monde(cx, cy, dy) { return new T3.Vector3((cx - (l - 1) / 2) * pas * ech, (altitude(C.sol, l, h, cx, cy) + (dy || 0)) * exag * ech, (cy - (h - 1) / 2) * pas * ech); }
    function empaqueter() {
      var e = S.etat(); if (e.pas === derPas) return; derPas = e.pas;
      var avecT = !!(C.toit && C.vide), ep = C.ep, te = C.te, fg = C.fige, cro = C.croute, vx = C.vx, vy = C.vy, q;
      for (q = 0; q < n; q++) { var a = q * 4, v = ep[q]; bDyn[a] = v > 0 ? Math.min(255, Math.sqrt(v / EPMAX) * 255 + 0.5) : 0; bDyn[a + 1] = te[q] * 255; v = fg[q]; bDyn[a + 2] = v > 0 ? Math.min(255, Math.sqrt(v / FIGEMAX) * 255 + 0.5) : 0; bDyn[a + 3] = cro[q] * 255; bVit[a] = borne(128 + vx[q] * 320, 0, 255); bVit[a + 1] = borne(128 + vy[q] * 320, 0, 255); if (avecT) { bVit[a + 2] = Math.min(255, C.toit[q] * 100); bVit[a + 3] = Math.min(255, C.vide[q] * 60); } }
      tDyn.needsUpdate = true; tVit.needsUpdate = true;
    }
    var lum = { nuit: 0, panache: 1, vent: [0.25, 0, 0.1], fontaine: 1 };
    var V = {
      actif: true, version: VERSION, groupe: grp, sol: sol, mer: mer, echelle: ech,
      monde: monde,
      /* où un rayon (origine et direction en unités de la scène) touche le relief : { x, y } en points, ou null */
      pointer: function (orig, dir) {
        var ox = orig.x / ech, oy = orig.y / ech / exag, oz = orig.z / ech, dx = dir.x, dy = dir.y / exag, dz = dir.z, t, lim = (l + h) * pas * 3, stp = pas * 0.5;
        for (t = 0; t < lim; t += stp) { var px = (ox + dx * t) / pas + (l - 1) / 2, pz = (oz + dz * t) / pas + (h - 1) / 2, py = oy + dy * t; if (px < 0 || pz < 0 || px > l - 1 || pz > h - 1) { if (py < -50) return null; continue; } if (py <= altitude(C.sol, l, h, px, pz)) return { x: px, y: pz, mer: C.sol0[Math.round(pz) * l + Math.round(px)] <= 0.5 }; }
        return null;
      },
      soleil: function (dir, couleur, force) { U.uSoleilDir.value.set(dir[0], dir[1], dir[2]).normalize(); var f = force == null ? 1 : force; U.uSoleilCol.value.setRGB(couleur[0] * f, couleur[1] * f, couleur[2] * f); return V; },
      ambiance: function (ciel, rebond) { U.uCiel.value.setRGB(ciel[0], ciel[1], ciel[2]); if (rebond) U.uRebond.value.setRGB(rebond[0], rebond[1], rebond[2]); return V; },
      regler: function (r) { r = r || {}; if (r.lueur != null) U.uLueur.value = +r.lueur; if (r.emission != null) U.uEmis.value = Math.max(0, +r.emission); if (r.sousToit != null) U.uSous.value = borne(+r.sousToit, 0, 1); if (r.gain != null) U.uGain.value = Math.max(0.05, +r.gain); if (r.mouille != null) U.uMouille.value = borne(+r.mouille, 0, 1); if (r.nuit != null) lum.nuit = borne(+r.nuit, 0, 1); if (r.panache != null) lum.panache = borne(+r.panache, 0, 1); if (r.fontaine != null) lum.fontaine = borne(+r.fontaine, 0, 1.5); if (r.vent) lum.vent = r.vent; if (r.hauteurEcran) hautPx = +r.hauteurEcran; if (r.fumee) fumees.forEach(function (f) { f.material.uniforms.uTeinte.value.setRGB(r.fumee[0], r.fumee[1], r.fumee[2]); }); return V; },
      maj: function (dt) {
        temps += Math.min(0.1, dt || 0.016); U.uTemps.value = temps; empaqueter();
        var bs = S.bouches(), q, vp = S.vapeurs();
        for (q = 0; q < 4; q++) {
          var b = bs[q], jt = jets[q], fu = fumees[q], on = !!b && b.debit > 0;
          jt.visible = on && lum.fontaine > 0; fu.visible = on && lum.panache > 0;
          if (!on) continue; var force = borne(b.debit / 40, 0.15, 1.3), o3 = monde(b.x, b.y, 2);
          jt.material.uniforms.uOrigine.value.copy(o3); jt.material.uniforms.uTemps.value = temps; jt.material.uniforms.uForce.value = force * lum.fontaine; jt.material.uniforms.uHaut.value = hautPx; jt.material.uniforms.uTaille.value = b.fissure ? 1.25 : 1;
          var uf = fu.material.uniforms; uf.uOrigine.value.copy(o3); uf.uTemps.value = temps; uf.uForce.value = lum.panache * (0.6 + 0.4 * force); uf.uHaut.value = hautPx; uf.uHauteur.value = 700 + 900 * force; uf.uVent.value.set(lum.vent[0], lum.vent[1], lum.vent[2]); uf.uDessous.value.setRGB(1.5 * (0.25 + lum.nuit), 0.42 * (0.25 + lum.nuit), 0.08 * (0.25 + lum.nuit));
        }
        for (q = 0; q < 3; q++) { var p = vp[q * 2] || vp[q], va = vapeurs[q]; va.visible = !!p && lum.panache > 0; if (!p) continue; var uv2 = va.material.uniforms; uv2.uOrigine.value.copy(monde(p[0], p[1], 3)); uv2.uTemps.value = temps + q * 3.3; uv2.uForce.value = lum.panache; uv2.uHaut.value = hautPx; uv2.uVent.value.set(lum.vent[0], lum.vent[1], lum.vent[2]); }
        return V;
      },
      etat: function () { return { actif: true, version: VERSION, points: [l, h], maillage: [gl2 + 1, gh2 + 1], qualite: qual, jets: jets.filter(function (z) { return z.visible; }).length, panaches: fumees.filter(function (z) { return z.visible; }).length, vapeurs: vapeurs.filter(function (z) { return z.visible; }).length, particules: NJ, temps: temps }; },
      liberer: function () { jets.concat(fumees, vapeurs).forEach(function (p) { o.scene.remove(p); }); o.scene.remove(grp); libere.forEach(function (z) { try { z.dispose(); } catch (e) {} }); V.actif = false; }
    };
    empaqueter();
    return V;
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

  var SAVOIR = {
    sujet: 'lave : coulée sur un vrai relief, croûte, fontaine, panache', version: VERSION, date: '2026-12-23', moduleNom: 'kwelafe-fx-lave.js',
    resume: 'La coulée de lave en deux parties : une simulation pure (la lave descend le relief, refroidit, fige et devient du sol, atteint la route ou la mer) et un rendu three.js (terrain déplacé, plaques de croûte emportées par le courant, fentes qui rougeoient, fontaine, panache, vapeur en mer, lueur sur les alentours).',
    quand: ['jeu ou atelier sur le volcan', 'montrer où irait une coulée', 'nuit d\'éruption', 'lave qui arrive à la mer'],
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
      'Pas de son dans le module : le jeu joue ses bruitages (sonothèque du Directeur ou ElevenLabs, jamais de voix) sur les événements mer, route et fin.'
    ],
    sources: ['Tunnels : OVPF-IPGP, communiqués des 27 février, 4, 11, 14, 22 et 25 mars et 1er avril 2026 ; L. Michon, « Tunnel de lave du Brûlé des Citrons Galets », Université de La Réunion (hal-01583115) : 1,5 m de haut en moyenne, jusqu\'à 4 m de diamètre, banquettes, stalactites, regards. Épaisseur de croûte 0,078 m par racine d\'heure : Hon et al. 1994 (Hawaï).', 'Température d\'émission du basalte d\'environ 1 150 °C, lave lisse (pāhoehoe) ou en gratons (ʻaʻā) selon le relief et le débit : article de L. Leduc, Futura, 24 décembre 2024.', 'Arrivée en mer : panaches de vapeur et de gaz acides (NASA Earth Observatory, d\'après l\'OVPF).', 'Principe des automates cellulaires de coulées de lave (épaisseur critique, refroidissement, figeage) : principes seulement, aucun code repris.', 'Relief : tuiles Terrarium ; route : OpenStreetMap (ODbL).'],
    limites: ['Repères non calés sur une éruption réelle.', 'Tunnels : le toit suit une loi mesurée à Hawaï, son pouvoir isolant est un repère ; la largeur réelle d\'un tunnel (1,5 à 4 m) est bien plus fine que la maille du relief (36 m).', 'Mesuré dans Chromium (rendu logiciel) seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  var API = { version: VERSION, voulu: voulu, relief: relief, cone: cone, simulation: simulation, creer: creer, interieur: interieur, formes: formes, ages: function () { return AGES.slice(); }, age: age, reglages: function () { var r = {}; for (var k in REGLAGES) r[k] = REGLAGES[k]; return r; }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_LAVE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
