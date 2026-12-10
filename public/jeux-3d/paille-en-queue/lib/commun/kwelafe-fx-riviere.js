/*!
 * KwFX Rivière v1.2 « Gorge » (recentrage au fond de la vallée, parois irrégulières, rochers procéduraux) : des rivières qui ont creusé la roche, avec berges rocheuses, rochers et eau qui coule.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module du cœur de KwFX, né du jeu « Paille-en-queue » (7 décembre 2026). Il prend le tracé d'une rivière
 * (KwFX_VOL.RELIEF.reseau) et en fait : (1) une gorge (deux parois de roche + lèvre + tablier de roche posé sur le sol),
 * (2) un trou dans le terrain le long du tracé pour que la gorge soit réellement creuse, (3) une eau à écoulement
 * (deux phases en fondu : pas de dérive, vitesse selon la pente, écume sur les bords et dans les rapides),
 * (4) des rochers sur les deux berges et quelques blocs dans le courant.
 *
 *   const S = KwFX_RIVIERE.sections(pts, { px2w, sol, petit });        // pts = [[px,py,m,acc]...] ; sol(x,z) = altitude du sol en km
 *   KwFX_RIVIERE.dessinerMasque(ctx, listeDeSections, { W, H, KM });   // trou à découper dans le terrain (canvas, rouge > .5 = trou)
 *   const R = KwFX_RIVIERE.construire(THREE, scene, listeDeSections, { sol, petit, graine });
 *   R.maj(t, dt, nuit)                                                  // à appeler à chaque image
 *   KwFX_RIVIERE.rayon(section)                                         // rayon à tenir dégagé (arbres, bâtiments)
 *
 * Unités : kilomètres (1 unité = 1 km). Aucune dépendance de logique ; THREE n'est utilisé que par `construire`.
 */
(function (global) {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }

  /* Largeur de l'eau, profondeur de la gorge et tablier de roche selon le débit (acc) : une rivière plus forte a creusé plus profond. */
  function profil(acc, petit) {
    var larg = Math.min(0.045, 0.0095 + 0.0055 * Math.sqrt(Math.max(acc, 1) / 110)) * (petit ? 1.25 : 1);
    var prof = Math.min(0.03, 0.006 + 0.5 * larg);
    return { larg: larg, prof: prof, bas: larg * 0.9, levre: larg * 1.15 + prof * 0.6, tablier: larg * 0.9 + 0.012 };
  }
  /* Rayon à tenir dégagé autour du tracé (lèvre + tablier). */
  function rayon(s) { return s.levre + s.tablier; }

  function lisse(P) {
    var a = P.map(function (q) { return q.slice(0, 4); });
    for (var it = 0; it < 2; it++) {
      var b = [a[0]];
      for (var i = 0; i < a.length - 1; i++) {
        var p = a[i], q = a[i + 1];
        b.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25, p[2] * .75 + q[2] * .25, p[3] * .75 + q[3] * .25],
               [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75, p[2] * .25 + q[2] * .75, p[3] * .25 + q[3] * .75]);
      }
      b.push(a[a.length - 1]); a = b;
    }
    return a;
  }

  /* Sections le long d'une rivière : position, direction, normale, distance cumulée, profil, vitesse et écume (selon la pente). */
  function sections(pts, o) {
    o = o || {};
    if (!pts || pts.length < 2) return [];
    var P = lisse(pts), S = [], L = 0, i, q;
    for (i = 0; i < P.length; i++) {
      q = P[i];
      var w = o.px2w(q[0], q[1]), nx = P[Math.min(P.length - 1, i + 1)], pv = P[Math.max(0, i - 1)];
      var dx = nx[0] - pv[0], dz = nx[1] - pv[1], n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
      if (i) L += Math.hypot(w[0] - S[i - 1].x, w[1] - S[i - 1].z);
      var pr = profil(q[3], o.petit);
      S.push({ x: w[0], z: w[1], dx: dx, dz: dz, nx: -dz, nz: dx, L: L, m: q[2], acc: q[3], larg: pr.larg, prof: pr.prof, bas: pr.bas, levre: pr.levre, tablier: pr.tablier, vit: 1, ecume: 0 });
    }
    if (o.sol && o.recentrer !== false) recentrer(S, o.sol);
    // pente sur 4 sections de chaque côté -> vitesse et écume (m = mètres réels d'altitude, L = km)
    for (i = 0; i < S.length; i++) {
      var a = S[Math.max(0, i - 3)], b = S[Math.min(S.length - 1, i + 3)], d = (b.L - a.L) * 1000 || 1;
      var pente = Math.max(0, (a.m - b.m) / d);
      S[i].pente = pente;
      S[i].vit = clamp(0.3 + pente * 6, 0.3, 1.5);
      S[i].ecume = clamp((pente - 0.04) * 7, 0, 1);
    }
    return S;
  }

  /* Recentrage au fond de la vallée (v1.1) : le tracé suit des coordonnées réelles qui tombent parfois sur le flanc. Chaque section glisse
     sur sa normale vers le point le plus bas du sol réel (au plus 140 m), puis le décalage est lissé le long du cours d'eau ; une rivière
     coule ainsi toujours au pied des montagnes, jamais sur la pente. sol(x,z) = altitude en km. */
  function recentrer(S, sol) {
    var n = S.length, pas = 0.012, K = 12, maxd = 0.14, off = [], i, k;
    for (i = 0; i < n; i++) {
      var s = S[i], bk = 0, bh = 1e9;
      for (k = -K; k <= K; k++) {
        var d = k * pas, h = (sol(s.x + s.nx * d, s.z + s.nz * d) + sol(s.x + s.nx * (d + pas * 0.5), s.z + s.nz * (d + pas * 0.5))) * 0.5 + Math.abs(d) * 0.0006;
        if (h < bh) { bh = h; bk = k; }
      }
      off.push(clamp(bk * pas, -maxd, maxd));
    }
    for (var pass = 0; pass < 6; pass++) {
      var o2 = off.slice();
      for (i = 1; i < n - 1; i++) o2[i] = off[i - 1] * 0.25 + off[i] * 0.5 + off[i + 1] * 0.25;
      off = o2;
    }
    for (i = 0; i < n; i++) { S[i].x += S[i].nx * off[i]; S[i].z += S[i].nz * off[i]; }
    // Affinage (10 déc. 2026) : une rivière ne doit jamais couler en surplomb. Si le sol est nettement plus bas d'un côté (à 15, 30 ou 50 m), la section glisse vers ce côté, par petits pas, puis le décalage est lissé.
    for (var ra = 0; ra < 9; ra++) {
      var dec = [];
      for (i = 0; i < n; i++) {
        var q = S[i], yc = sol(q.x, q.z), best = 0, ymin = yc;
        for (k = -6; k <= 6; k++) { if (!k) continue; var dd = k * 0.012, yy = sol(q.x + q.nx * dd, q.z + q.nz * dd); if (yy < ymin - 0.006) { ymin = yy; best = dd; } }
        dec.push(best ? clamp(best, -0.05, 0.05) : 0);
      }
      for (var ps = 0; ps < 2; ps++) { var d2 = dec.slice(); for (i = 1; i < n - 1; i++) d2[i] = dec[i - 1] * 0.25 + dec[i] * 0.5 + dec[i + 1] * 0.25; dec = d2; }
      for (i = 0; i < n; i++) { S[i].x += S[i].nx * dec[i]; S[i].z += S[i].nz * dec[i]; }
    }
    // Fond de vallée (10 déc. 2026) : les sections encore en surplomb (sol à plus de 12 m plus bas à moins de 28 m) cherchent jusqu'à 140 m de chaque côté la position où le surplomb est le plus faible, sans monter sur le versant.
    function surplomb(x, z, nx, nz) {
      var yc = sol(x, z), m = 0, dq, k2;
      for (k2 = 0; k2 < 3; k2++) { dq = [0.01, 0.02, 0.04][k2]; m = Math.max(m, yc - sol(x + nx * dq, z + nz * dq), yc - sol(x - nx * dq, z - nz * dq)); }
      return m;
    }
    for (var rf = 0; rf < 3; rf++) {
      var dec2 = [], chg = 0;
      for (i = 0; i < n; i++) {
        var q2 = S[i], s0 = surplomb(q2.x, q2.z, q2.nx, q2.nz), b2 = 0;
        if (s0 > 0.009) {
          var sc0 = s0, yc0 = sol(q2.x, q2.z);
          for (k = -12; k <= 12; k++) { if (!k) continue; var d3 = k * 0.012, x3 = q2.x + q2.nx * d3, z3 = q2.z + q2.nz * d3, sv = surplomb(x3, z3, q2.nx, q2.nz) + Math.max(0, sol(x3, z3) - yc0) * 0.5 + Math.abs(d3) * 0.02; if (sv < sc0 * 0.7) { sc0 = sv; b2 = d3; } }
        }
        dec2.push(b2); if (b2) chg++;
      }
      if (!chg) break;
      for (var ps2 = 0; ps2 < 2; ps2++) { var d4 = dec2.slice(); for (i = 1; i < n - 1; i++) d4[i] = dec2[i - 1] * 0.25 + dec2[i] * 0.5 + dec2[i + 1] * 0.25; dec2 = d4; }
      for (i = 0; i < n; i++) { S[i].x += S[i].nx * dec2[i]; S[i].z += S[i].nz * dec2[i]; }
    }
    // Tête de rivière sur une paroi : on retire (8 sections au plus) les premières sections dont le sol tombe de plus de 30 m à côté ; l'eau commence au pied de la paroi.
    for (var tr = 0; tr < 40 && S.length > 12 && surplomb(S[0].x, S[0].z, -(S[1].z - S[0].z) / (Math.hypot(S[1].x - S[0].x, S[1].z - S[0].z) || 1), (S[1].x - S[0].x) / (Math.hypot(S[1].x - S[0].x, S[1].z - S[0].z) || 1)) > 0.03; tr++) S.shift();
    // Cheminement propre (10 déc. 2026) : (1) une boucle où le tracé se recoupe est supprimée (le point de croisement la remplace) ; (2) un demi-tour brutal (plus de 120° sur un tronçon court) est retiré ; (3) un trou de plus de 150 m entre deux sections reçoit des sections intermédiaires, replacées au fond du vallon ; (4) le tout est refait jusqu'à ce que le tracé soit net.
    (function nettoyer() {
      function inter(a, b, c, d) { var den = (b.x - a.x) * (d.z - c.z) - (b.z - a.z) * (d.x - c.x); if (Math.abs(den) < 1e-12) return null; var t = ((c.x - a.x) * (d.z - c.z) - (c.z - a.z) * (d.x - c.x)) / den, u = ((c.x - a.x) * (b.z - a.z) - (c.z - a.z) * (b.x - a.x)) / den; return (t > 0 && t < 1 && u > 0 && u < 1) ? [t, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t] : null; }
      function mix(a, b, t) { var o = {}; for (var key in a) { o[key] = (typeof a[key] === 'number' && typeof b[key] === 'number') ? a[key] + (b[key] - a[key]) * t : a[key]; } return o; }
      for (var tour = 0; tour < 6; tour++) {
        var change = false, m = S.length, a, b, j;
        for (a = 0; a < m - 3 && !change; a++) for (b = a + 2; b < m - 1; b++) {
          if (Math.abs(S[a].x - S[b].x) > 0.6 || Math.abs(S[a].z - S[b].z) > 0.6) continue;
          var X = inter(S[a], S[a + 1], S[b], S[b + 1]);
          if (X && b - a <= 60) { var np = mix(S[a], S[a + 1], X[0]); np.x = X[1]; np.z = X[2]; S.splice(a + 1, b - a, np); change = true; break; }
        }
        for (j = 1; j < S.length - 1; j++) {
          var p0 = S[j - 1], p1 = S[j], p2 = S[j + 1], ax = p1.x - p0.x, az = p1.z - p0.z, bx = p2.x - p1.x, bz = p2.z - p1.z, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
          if (la < 1e-9 || lb < 1e-9) { S.splice(j, 1); j--; change = true; continue; }
          var cs = (ax * bx + az * bz) / (la * lb);
          if (cs < -0.5 && Math.min(la, lb) < 0.1) { S.splice(j, 1); j--; change = true; }
        }
        for (j = 0; j < S.length - 1; j++) {
          var dd = Math.hypot(S[j + 1].x - S[j].x, S[j + 1].z - S[j].z);
          if (dd > 0.15) {
            var nb = Math.ceil(dd / 0.1) - 1, ins = [], u;
            for (u = 1; u <= nb; u++) {
              var f = u / (nb + 1), q2 = mix(S[j], S[j + 1], f), best = 0, bh = 1e9, dir = Math.hypot(S[j + 1].x - S[j].x, S[j + 1].z - S[j].z) || 1, tnx = -(S[j + 1].z - S[j].z) / dir, tnz = (S[j + 1].x - S[j].x) / dir, k2;
              for (k2 = -4; k2 <= 4; k2++) { var h2 = sol(q2.x + tnx * k2 * 0.012, q2.z + tnz * k2 * 0.012) + Math.abs(k2) * 0.0006; if (h2 < bh) { bh = h2; best = k2; } }
              q2.x += tnx * best * 0.012; q2.z += tnz * best * 0.012; ins.push(q2);
            }
            Array.prototype.splice.apply(S, [j + 1, 0].concat(ins)); j += nb; change = true;
          }
        }
        if (!change) break;
      }
    })();
    n = S.length;
    var L = 0;
    for (i = 0; i < n; i++) {
      var a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, m = Math.hypot(dx, dz) || 1;
      dx /= m; dz /= m; S[i].dx = dx; S[i].dz = dz; S[i].nx = -dz; S[i].nz = dx;
      if (i) L += Math.hypot(S[i].x - S[i - 1].x, S[i].z - S[i - 1].z);
      S[i].L = L;
    }
  }

  /* Distance d'un point au tracé (km) et rayon de la section la plus proche. */
  function distanceAuTrace(S, x, z) {
    var best = 1e9, r = 0;
    for (var i = 0; i < S.length; i++) { var d = Math.hypot(S[i].x - x, S[i].z - z); if (d < best) { best = d; r = rayon(S[i]); } }
    return { d: best, rayon: r };
  }

  /* Trou du terrain : rayon = lèvre + 30 % du tablier, pour que le tablier cache le bord crénelé du trou. */
  function rayonTrou(s) { return s.levre + s.tablier * 0.3; }
  function dessinerMasque(ctx, liste, o) {
    var cv = ctx.canvas, Sx = cv.width / o.W, Sy = cv.height / o.H;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#f00'; ctx.fillStyle = '#f00'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    liste.forEach(function (S) {
      for (var i = 1; i < S.length; i++) {
        var a = S[i - 1], b = S[i];
        ctx.lineWidth = Math.max(0.6, 2 * rayonTrou(b) / o.KM * Sx);
        ctx.beginPath(); ctx.moveTo((a.x / o.KM + o.W / 2) * Sx, (a.z / o.KM + o.H / 2) * Sy); ctx.lineTo((b.x / o.KM + o.W / 2) * Sx, (b.z / o.KM + o.H / 2) * Sy); ctx.stroke();
      }
    });
  }

  /* Bruit de valeur lisse 1D le long du cours d'eau (v1.2) : fait varier les parois en douceur, sans effet de canal régulier. */
  function bruit1(x, g) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return hash(i, g, 11) * (1 - f) + hash(i + 1, g, 11) * f; }
  function relief1(L, g) { return (bruit1(L * 38, g) - .5) * 0.9 + (bruit1(L * 110 + 5, g + 1) - .5) * 0.6 + (bruit1(L * 290 + 9, g + 2) - .5) * 0.35; }

  /* Gorge : 8 points par section (tablier G, lèvre G, mi-paroi G, fond G, fond D, mi-paroi D, lèvre D, tablier D). Données brutes. */
  function geometrieGorge(S, sol) {
    var pos = [], uv = [], col = [], idx = [], niveaux = [], lignes = [];
    /* Pesanteur (v1.3) : l'eau ne remonte jamais. Les sections vont de la source vers l'embouchure ; le fond de la gorge est le profil
       qui descend sans jamais remonter et qui reste le plus proche du sol (régression isotone, « pool adjacent violators ») : une
       bosse ou une cuvette du terrain est lissée au lieu de faire grimper l'eau ou de creuser un trou profond. */
    var yb0s = [];
    for (var j = 0; j < S.length; j++) {
      var sj = S[j], cxl = sj.x + sj.nx * sj.levre, czl = sj.z + sj.nz * sj.levre, cxr = sj.x - sj.nx * sj.levre, czr = sj.z - sj.nz * sj.levre;
      yb0s.push(Math.max(-0.002, Math.min(sol(sj.x, sj.z), sol(cxl, czl), sol(cxr, czr)) - sj.prof));
    }
    var blocs = [];
    for (var j2 = 0; j2 < yb0s.length; j2++) {
      blocs.push({ v: yb0s[j2], n: 1 });
      while (blocs.length > 1 && blocs[blocs.length - 2].v < blocs[blocs.length - 1].v) {
        var b2 = blocs.pop(), b1 = blocs.pop();
        blocs.push({ v: (b1.v * b1.n + b2.v * b2.n) / (b1.n + b2.n), n: b1.n + b2.n });
      }
    }
    var ybs = [], yws = [], ywMin = 1e9;
    blocs.forEach(function (bl) { for (var q = 0; q < bl.n; q++) ybs.push(bl.v); });
    // Garde-fou (10 déc. 2026) : quand le tracé franchit une crête, la régression « l'eau ne remonte pas » creusait un fond à des centaines de mètres sous le sol, et la paroi se voyait comme une dalle brune géante. Le fond ne descend jamais à plus de 4 profils (au moins 25 m) sous le sol de la section.
    for (var jc = 0; jc < S.length; jc++) { var dmax = Math.max(S[jc].prof * 3, 0.034); if (ybs[jc] < yb0s[jc] - dmax) ybs[jc] = yb0s[jc] - dmax; }
    for (var j3 = 0; j3 < S.length; j3++) { ywMin = Math.min(ywMin, ybs[j3] + S[j3].prof * 0.45); yws.push(Math.max(ywMin, ybs[j3] + S[j3].prof * 0.2)); }
    /* Fluide (11 déc. 2026) : l'eau ne remonte jamais vers l'aval, et une embouchure arrive au niveau de la mer. (1) niveau d'eau en minimum glissant le long du cours ;
       (2) sur les 0,35 km avant une côte (sol < 30 m), le niveau descend linéairement jusqu'à 0,3 m ; (3) le fond reste au moins 0,8 m sous l'eau (toujours décroissant). */
    for (var jm = 1; jm < yws.length; jm++) if (yws[jm] > yws[jm - 1]) yws[jm] = yws[jm - 1];
    var em = S[S.length - 1];
    if (em && sol(em.x, em.z) < 0.03) {
      var j0 = S.length - 1; while (j0 > 0 && em.L - S[j0 - 1].L < 0.35) j0--;
      var y0 = yws[j0];
      for (var jq = j0; jq < yws.length; jq++) { var fq = Math.min(1, Math.max(0, (em.L - S[jq].L) / 0.35)); yws[jq] = Math.min(yws[jq], 0.0003 + fq * (y0 - 0.0003)); }
    }
    for (var jb = 0; jb < ybs.length; jb++) if (ybs[jb] > yws[jb] - 0.0008) ybs[jb] = yws[jb] - 0.0008;
    for (var i = 0; i < S.length; i++) {
      var s = S[i];
      var xl = s.x + s.nx * s.levre, zl = s.z + s.nz * s.levre, xr = s.x - s.nx * s.levre, zr = s.z - s.nz * s.levre;
      var yL = sol(xl, zl), yR = sol(xr, zr), yC = sol(s.x, s.z);
      var yb = ybs[i], yw = yws[i];
      niveaux.push(yw);
      var ev = s.levre - s.bas, jit = relief1(s.L, 1) * 0.7 * ev, jit2 = relief1(s.L, 4) * 0.7 * ev;
      var ml = (s.bas + s.levre) / 2 + jit, mr = (s.bas + s.levre) / 2 + jit2;
      var yml = yb + s.prof * 0.55 + relief1(s.L, 7) * s.prof * 0.55, ymr = yb + s.prof * 0.55 + relief1(s.L, 10) * s.prof * 0.55;
      var dl = relief1(s.L, 13) * 0.45 * ev, dr = relief1(s.L, 16) * 0.45 * ev;
      xl = s.x + s.nx * (s.levre + dl); zl = s.z + s.nz * (s.levre + dl); xr = s.x - s.nx * (s.levre + dr); zr = s.z - s.nz * (s.levre + dr);
      yL = sol(xl, zl); yR = sol(xr, zr);
      var tl = s.levre + s.tablier, xtl = s.x + s.nx * tl, ztl = s.z + s.nz * tl, xtr = s.x - s.nx * tl, ztr = s.z - s.nz * tl;
      var rows = [
        [xtl, sol(xtl, ztl) + 0.0008, ztl, .82, -1.0],
        [xl, Math.max(yL, yw + 0.002) + 0.0014 + relief1(s.L, 19) * 0.0016, zl, 1.0, -0.7],
        [s.x + s.nx * ml, yml, s.z + s.nz * ml, .62, -0.35],
        [s.x + s.nx * s.bas, yb, s.z + s.nz * s.bas, .30, -0.1],
        [s.x - s.nx * s.bas, yb, s.z - s.nz * s.bas, .30, 0.1],
        [s.x - s.nx * mr, ymr, s.z - s.nz * mr, .62, 0.35],
        [xr, Math.max(yR, yw + 0.002) + 0.0014 + relief1(s.L, 22) * 0.0016, zr, 1.0, 0.7],
        [xtr, sol(xtr, ztr) + 0.0008, ztr, .82, 1.0]
      ];
      rows.forEach(function (r) { pos.push(r[0], r[1], r[2]); var cv = r[3] * (0.82 + hash(i, pos.length, 5) * 0.36); col.push(cv * 1.04, cv, cv * .93); uv.push(r[4] * 0.5 + 0.5, s.L / 0.07); });
      if (i) { var b0 = (i - 1) * 8, b1 = i * 8; for (var k = 0; k < 7; k++) idx.push(b0 + k, b1 + k, b0 + k + 1, b0 + k + 1, b1 + k, b1 + k + 1); }
    }
    return { pos: pos, uv: uv, col: col, idx: idx, niveaux: niveaux, lignes: lignes };
  }

  /* Eau : ruban au niveau yw, qui rejoint exactement la paroi (largeur lue sur la paroi à 45 % de la hauteur). */
  function geometrieEau(S, niveaux) {
    var pos = [], uv = [], vit = [], ecu = [], idx = [];
    for (var i = 0; i < S.length; i++) {
      var s = S[i], t = 0.45, w = s.bas + t * (s.levre - s.bas) + 0.0006;
      pos.push(s.x + s.nx * w, niveaux[i], s.z + s.nz * w, s.x - s.nx * w, niveaux[i], s.z - s.nz * w);
      uv.push(0, s.L, 1, s.L); vit.push(s.vit, s.vit); ecu.push(s.ecume, s.ecume);
      if (i) { var a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    return { pos: pos, uv: uv, vit: vit, ecume: ecu, idx: idx };
  }

  /* Rochers (v1.2) : procéduraux, jamais les mêmes tailles ni formes. Quatre familles (bloc, galet, dalle, pic), taille en loi puissance
     (beaucoup de petits, quelques gros blocs), en amas, posés sur la lèvre, sur le tablier, au bord de l'eau et dans le courant. Déterministe. */
  function rochers(liste, o) {
    o = o || {}; var graine = o.graine || 7, max = o.max || 1500, out = [], tot = 0;
    liste.forEach(function (S) { tot += S.length; });
    var pas = o.pas || Math.max(1, Math.ceil(tot * 3.5 / max)); /* budget réparti sur toutes les rivières, pas seulement les premières */
    function taille(h, larg) { return (0.0045 + Math.pow(h, 3.2) * 0.03) * (0.7 + Math.min(1, larg / 0.03) * 0.6); }
    function famille(h) { return h < .38 ? 0 : h < .62 ? 1 : h < .85 ? 2 : 3; }
    for (var r = 0; r < liste.length && out.length < max; r++) {
      var S = liste[r], c, k;
      for (var i = 0; i < S.length && out.length < max; i += pas) {
        var s = S[i], ev = s.levre - s.bas;
        for (c = 0; c < 2; c++) {
          var cote = c ? 1 : -1, amas = bruit1(s.L * 55, c + 30 + r) > .45 ? 1 : 0.35;
          // lèvre et tablier
          var n = hash(r * 131 + i, c, graine) < 0.55 * amas ? 1 + (hash(i, c, graine + 20) > .7 ? 1 : 0) : 0;
          for (k = 0; k < n; k++) {
            var lat = s.levre - ev * 0.12 + hash(i, c + k * 3, graine + 3) * (s.tablier * 0.95 + ev * 0.12), hh = hash(i, c + k * 5, graine + 5);
            out.push({ x: s.x + s.nx * cote * lat, z: s.z + s.nz * cote * lat, taille: taille(hh, s.larg), rot: hash(i, c + k, graine + 9) * 6.283, v: famille(hash(i, c + k, graine + 6)), mode: 0, i: i, r: r, a: hash(i, c + k, graine + 12) });
          }
          // bord de l'eau : casse la ligne droite des berges
          if (hash(r * 131 + i, c + 7, graine + 40) < 0.5) {
            var w = s.bas + 0.45 * ev, hh2 = hash(i, c, graine + 41);
            out.push({ x: s.x + s.nx * cote * w * (0.8 + hash(i, c, graine + 42) * 0.3), z: s.z + s.nz * cote * w * (0.8 + hash(i, c, graine + 42) * 0.3), taille: taille(hh2, s.larg) * 0.8, rot: hash(i, c, graine + 43) * 6.283, v: famille(hash(i, c, graine + 44)), mode: 1, i: i, r: r, a: hash(i, c, graine + 45) });
          }
        }
        // paroi : des blocs posés sur la pente de la gorge, pour qu'elle ne ressemble jamais à un mur lisse
        if (o.lignes && o.lignes[r] && o.lignes[r][i]) {
          var R = o.lignes[r][i];
          for (c = 0; c < 2; c++) {
            var nw = hash(r * 131 + i, c + 60, graine) < 0.8 ? 1 + (hash(i, c, graine + 61) > .6 ? 1 : 0) : 0;
            for (k = 0; k < nw; k++) {
              var t = 0.12 + hash(i, c + k * 4, graine + 62) * 0.88, a0 = c ? R[4] : R[3], a1 = c ? R[5] : R[2], a2 = c ? R[6] : R[1], u = t < .5 ? t * 2 : (t - .5) * 2, P0 = t < .5 ? a0 : a1, P1 = t < .5 ? a1 : a2, hq = hash(i, c + k * 2, graine + 63);
              out.push({ x: P0[0] + (P1[0] - P0[0]) * u, z: P0[2] + (P1[2] - P0[2]) * u, y: P0[1] + (P1[1] - P0[1]) * u, taille: taille(hq, s.larg) * 1.1, rot: hash(i, c + k, graine + 64) * 6.283, v: famille(hash(i, c + k, graine + 65)), mode: 3, i: i, r: r, a: hash(i, c + k, graine + 66) });
            }
          }
        }
        if (hash(r * 131 + i, 99, graine) > 0.84) {
          var dec = (hash(i, 4, graine + 1) - .5) * s.bas * 1.3;
          out.push({ x: s.x + s.nx * dec, z: s.z + s.nz * dec, taille: 0.0025 + Math.pow(hash(i, 6, graine + 2), 2) * 0.012, rot: hash(i, 8, graine) * 6.283, v: famille(hash(i, 2, graine + 46)), mode: 2, i: i, r: r, a: hash(i, 3, graine + 47) });
        }
      }
    }
    return out;
  }

  /* Texture de roche stratifiée (canvas) : bandes brun-gris, fissures, grain. */
  function textureRoche(T) {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; var c = cv.getContext('2d');
    c.fillStyle = '#6d6259'; c.fillRect(0, 0, 128, 128);
    for (var y = 0; y < 128; y += 3) { var v = 70 + hash(y, 1, 1) * 55; c.fillStyle = 'rgb(' + (v + 18) + ',' + (v + 8) + ',' + v + ')'; c.fillRect(0, y, 128, 2 + hash(y, 2, 2) * 3); }
    for (var i = 0; i < 90; i++) { c.fillStyle = 'rgba(' + (hash(i, 3, 3) > .5 ? '30,24,20,' : '170,155,140,') + (0.12 + hash(i, 4, 4) * 0.25) + ')'; c.fillRect(hash(i, 5, 5) * 128, hash(i, 6, 6) * 128, 1 + hash(i, 7, 7) * 7, 1 + hash(i, 8, 8) * 2); }
    for (i = 0; i < 14; i++) { c.strokeStyle = 'rgba(25,20,16,.5)'; c.lineWidth = 1; c.beginPath(); var x0 = hash(i, 9, 9) * 128; c.moveTo(x0, 0); c.lineTo(x0 + (hash(i, 10, 10) - .5) * 30, 128); c.stroke(); }
    var tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }

  var VERT = 'attribute float aVit;attribute float aEcume;varying vec2 vUv;varying float vVit;varying float vEcume;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vVit=aVit;vEcume=aEcume;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FRAG = 'uniform float uTime;uniform float uNuit;varying vec2 vUv;varying float vVit;varying float vEcume;\n#include <fog_pars_fragment>\n'
    + 'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'
    + 'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n'
    + 'float coule(vec2 uv,float vit,float ph){float s=uv.y-ph*vit*1.1;float a=vn(vec2(uv.x*9.,s*26.))*.6+vn(vec2(uv.x*21.+4.,s*60.))*.4;return a;}\n'
    + 'void main(){float u=vUv.x*2.-1.;float bord=abs(u);\n'
    + ' float t=uTime*.55;float p0=fract(t),p1=fract(t+.5);float w=abs(2.*p0-1.);\n'
    + ' float n=mix(coule(vUv,vVit,p1),coule(vUv,vVit,p0),w);\n'
    + ' vec3 prof=vec3(.07,.30,.40),clair=vec3(.30,.66,.74);vec3 col=mix(prof,clair,smoothstep(.0,1.,bord*.8+n*.45));\n'
    + ' float strie=smoothstep(.62,.9,n);col=mix(col,vec3(.82,.95,.98),strie*(.25+.5*vVit/1.5));\n'
    + ' float ec=smoothstep(.55,1.,bord+ (n-.5)*.35)*(.35+.65*vEcume);col=mix(col,vec3(.96,.99,1.),clamp(ec+vEcume*smoothstep(.55,.85,n)*.7,0.,1.));\n'
    + ' col*=1.-.55*uNuit;float a=(1.-smoothstep(.9,1.,bord))*.96;gl_FragColor=vec4(col,a);\n#include <fog_fragment>\n}';

  /* Construit les objets THREE : gorge, eau, rochers. Renvoie { gorge, eau, rochers, maj(t,dt,nuit), liberer() }. */
  function construire(T, scene, liste, o) {
    o = o || {}; var sol = o.sol, objets = [], niveauxTous = [], lignesTous = [];
    var pos = [], uv = [], col = [], idx = [], base = 0;
    var wpos = [], wuv = [], wvit = [], wecu = [], widx = [], wbase = 0;
    liste.forEach(function (S) {
      if (S.length < 2) return;
      var g = geometrieGorge(S, sol), e = geometrieEau(S, g.niveaux);
      g.pos.forEach(function (v) { pos.push(v); }); g.uv.forEach(function (v) { uv.push(v); }); g.col.forEach(function (v) { col.push(v); });
      g.idx.forEach(function (v) { idx.push(v + base); }); base += g.pos.length / 3;
      e.pos.forEach(function (v) { wpos.push(v); }); e.uv.forEach(function (v) { wuv.push(v); }); e.vit.forEach(function (v) { wvit.push(v); }); e.ecume.forEach(function (v) { wecu.push(v); });
      e.idx.forEach(function (v) { widx.push(v + wbase); }); wbase += e.pos.length / 3;
      niveauxTous.push(g.niveaux); lignesTous.push(g.lignes);
    });
    var res = { gorge: null, eau: null, rochers: null, maj: function () {}, liberer: function () {} };
    if (!pos.length) return res;
    var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); gg.setIndex(idx); gg.computeVertexNormals(); gg.computeBoundingSphere();
    var tex = textureRoche(T);
    var gm = new T.Mesh(gg, new T.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, metalness: 0, flatShading: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    gm.frustumCulled = false; gm.name = 'gorges'; scene.add(gm); res.gorge = gm;

    var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wpos, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(wuv, 2));
    wg.setAttribute('aVit', new T.Float32BufferAttribute(wvit, 1)); wg.setAttribute('aEcume', new T.Float32BufferAttribute(wecu, 1)); wg.setIndex(widx); wg.computeBoundingSphere();
    var uni = T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uNuit: { value: 0 } }]);
    var wm = new T.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    var em = new T.Mesh(wg, wm); em.frustumCulled = false; em.renderOrder = 2; em.name = 'rivieres'; scene.add(em); res.eau = em;

    var lr = rochers(liste, { graine: o.graine, max: o.petit ? 9000 : 16000, lignes: lignesTous });
    res.rochersListe = [];
    if (lr.length) {
      var mat = new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), m4 = new T.Matrix4(), q = new T.Quaternion(), qa = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0), ax = new T.Vector3(), cc = new T.Color();
      function geoFamille(f) {
        var g = f === 3 ? new T.ConeGeometry(1, 1.6, 5 + (f & 1), 1) : new T.IcosahedronGeometry(1, f === 1 ? 1 : 0), p = g.attributes.position;
        for (var i = 0; i < p.count; i++) {
          var x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = hash(Math.round(x * 40) + f * 7, Math.round(y * 40), Math.round(z * 40) + f * 13), k = 0.7 + h * 0.6;
          if (f === 2) { p.setXYZ(i, x * k * 1.5, y * k * 0.38, z * k * 1.1); } else if (f === 1) { p.setXYZ(i, x * k, y * k * 0.62, z * k); } else if (f === 3) { p.setXYZ(i, x * k * 0.7, y * (0.8 + h * 0.5), z * k * 0.7); } else { p.setXYZ(i, x * k, y * k * 0.78, z * k); }
        }
        g.computeVertexNormals(); return g;
      }
      var groupes = [[], [], [], []]; lr.forEach(function (r) { groupes[r.v].push(r); });
      var R2 = o.petit ? 1.3 : 2.0, CAP = o.petit ? [260, 150, 120, 90] : [700, 380, 300, 220], fam = [];
      groupes.forEach(function (gr, f) {
        if (!gr.length) return;
        var n = gr.length, M = new Float32Array(16 * n), C = new Float32Array(3 * n), XZ = new Float32Array(2 * n);
        gr.forEach(function (r, k) {
          var y = r.mode === 3 ? r.y : r.mode ? niveauxTous[r.r][r.i] + (r.mode === 1 ? 0.0006 : 0) : sol(r.x, r.z);
          var e = r.taille, ex = 1 + hash(k, f, 1) * 0.9, ez = 1 + hash(k, f, 2) * 0.7, ey = f === 3 ? 1.1 + hash(k, f, 8) * 1.5 : 0.7 + hash(k, f, 9) * 0.9;
          ps.set(r.x, y + e * ey * (f === 3 ? 0.15 : 0.18), r.z); q.setFromAxisAngle(up, r.rot);
          ax.set(hash(k, f, 4) - .5, 0, hash(k, f, 5) - .5).normalize(); qa.setFromAxisAngle(ax, (hash(k, f, 6) - .5) * (f === 2 ? 0.35 : 0.8)); q.multiply(qa);
          sc.set(e * ex, e * ey, e * ez); m4.compose(ps, q, sc); m4.toArray(M, 16 * k);
          var g = 0.34 + hash(k, f, 3) * 0.34, mous = r.a > .8 ? 1 : 0; cc.setRGB(g * (1.05 - mous * .28), g * (0.97 + mous * .1), g * (0.86 - mous * .3)); C[3 * k] = cc.r; C[3 * k + 1] = cc.g; C[3 * k + 2] = cc.b;
          XZ[2 * k] = r.x; XZ[2 * k + 1] = r.z;
        });
        var cap = Math.min(n, CAP[f]), im = new T.InstancedMesh(geoFamille(f), mat, cap); im.setColorAt(0, cc); im.count = 0;
        im.frustumCulled = false; im.name = 'rochers-de-berge-' + f; scene.add(im); res.rochersListe.push(im); fam.push({ im: im, M: M, C: C, XZ: XZ, n: n, cap: cap });
      });
      /* Seuls les rochers autour de l'oiseau sont dessinés (les plus proches d'abord) : le coût ne dépend pas de la taille de l'île. */
      var dernier = [1e9, 1e9];
      res.rochersAutour = function (x, z, force) {
        if (!force && Math.abs(x - dernier[0]) + Math.abs(z - dernier[1]) < 0.18) return; dernier = [x, z];
        fam.forEach(function (F) {
          var sel = [], i, dx, dz, d;
          for (i = 0; i < F.n; i++) { dx = F.XZ[2 * i] - x; dz = F.XZ[2 * i + 1] - z; d = dx * dx + dz * dz; if (d < R2 * R2) sel.push([d, i]); }
          if (sel.length > F.cap) { sel.sort(function (a, b) { return a[0] - b[0]; }); sel.length = F.cap; }
          var am = F.im.instanceMatrix.array, ac = F.im.instanceColor.array;
          sel.forEach(function (e, j) { var k = e[1]; for (var u = 0; u < 16; u++) am[16 * j + u] = F.M[16 * k + u]; ac[3 * j] = F.C[3 * k]; ac[3 * j + 1] = F.C[3 * k + 1]; ac[3 * j + 2] = F.C[3 * k + 2]; });
          F.im.count = sel.length; F.im.instanceMatrix.needsUpdate = true; F.im.instanceColor.needsUpdate = true;
        });
      };
      if (o.camera) res.rochersAutour(o.camera.position.x, o.camera.position.z, true);
      res.rochers = res.rochersListe[0] || null; res.nbRochers = lr.length;
    }
    res.maj = function (t, dt, nuit) { uni.uTime.value = t; uni.uNuit.value = nuit || 0; if (o.camera && res.rochersAutour) res.rochersAutour(o.camera.position.x, o.camera.position.z); };
    res.liberer = function () { [gm, em].concat(res.rochersListe || []).forEach(function (m) { if (!m) return; scene.remove(m); m.geometry.dispose(); if (m.material.dispose) m.material.dispose(); }); tex.dispose(); };
    return res;
  }

  var SAVOIR = {
    sujet: 'riviere', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-riviere.js',
    resume: 'Faire des rivières qui ont creusé la roche : gorge à deux parois, lèvre et tablier de roche, trou découpé dans le terrain, rochers sur les berges, eau à écoulement en deux phases (vitesse selon la pente, écume sur les bords et dans les rapides).',
    regles: [
      'Une rivière a creusé : le terrain est percé le long du tracé (masque), la gorge se voit des deux côtés avec des parois de roche distinctes, jamais un simple ruban posé sur le sol.',
      'Plus le débit est fort, plus la gorge est large et profonde (profil(acc)).',
      'L\'eau coule sans dériver : deux phases décalées d\'une demi-période, fondues entre elles ; la vitesse suit la pente ; l\'écume apparaît sur les bords et dans les rapides.',
      'Garder les arbres et constructions hors de rayon(section) autour du tracé : aucun arbre dans l\'eau.',
      'Réseau plausible calculé par RELIEF.reseau, pas la carte réelle des rivières.'
    ],
    sources: [{ titre: 'Écoulement en deux phases (flow map) : technique publiée par Valve, « Water Flow in Portal 2 » (SIGGRAPH 2010)', url: 'https://advances.realtimerendering.com/s2010/Vlachos-Waterflow(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf', apport: 'deux phases décalées en fondu pour éviter la dérive de la texture' }]
  };
  var API = { version: '1.0', profil: profil, rayon: rayon, rayonTrou: rayonTrou, sections: sections, distanceAuTrace: distanceAuTrace, dessinerMasque: dessinerMasque, geometrieGorge: geometrieGorge, geometrieEau: geometrieEau, rochers: rochers, construire: construire, savoir: SAVOIR };
  global.KwFX_RIVIERE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
