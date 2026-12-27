/* KwFX Vitre 1.1 : l'écran devient une vitre entre le joueur et l'île.
 *
 * Un calque WebGL2 posé sur l'image du jeu. Ce qui touche la vitre s'y dépose, y coule, s'y accumule et déforme
 * ce qu'on voit derrière : gouttes de pluie qui font loupe, coulées qui serpentent et ramassent les perles,
 * buée que les coulées et le doigt percent, cendre qui se dépose et que la pluie lave, fêlures du verre,
 * fissure de lave qui rougeoie puis refroidit en basalte, air qui tremble de chaleur, voile de fumée.
 *
 *   const V = KwFX_VITRE.creer({ dans: conteneur, source: canvasDuJeu });   // le calque se pose juste au-dessus du canvas, sous l'interface
 *   V.pluie(0.7, { vent: 0.4 });          // 0..1 ; le vent couche les coulées (-1 gauche, 1 droite)
 *   V.buee(0.6);                          // brouillard des Hauts : la vitre s'embue, les coulées et le doigt la percent
 *   V.cendre(0.8);                        // pluie de cendres : des flocons passent, certains se collent, le dépôt s'épaissit
 *   V.fissurer({ x: 0.5, y: 0.6, type: 'lave', force: 0.8 });   // 'verre' : fêlure en toile ; 'lave' : fissure qui rougeoie
 *   V.refroidir(6);                       // la lave fige en basalte ; V.reparer(1.5) efface la fêlure
 *   V.chaleur(0.5); V.fumee(0.4);         // air qui tremble, voile de fumée
 *   V.meteo(M);                           // suit une simulation KwFX_METEO : pluie, vent et brume règlent la vitre toutes seules
 *   V.rendre();                           // à appeler juste après le dessin du jeu (voir plus bas) ; sinon le calque tourne seul
 *   V.sur('essuie', e => ...);            // le doigt essuie la vitre (glisser) ; V.mesurer() rend la part d'eau, de buée et de cendre
 *                                         // (une mesure toutes les 250 ms au plus ; V.mesurer(true) mesure tout de suite)
 *   V.boue(0.8);                          // v1.1 : des paquets de boue s'écrasent, coulent et s'effacent (cause dans le jeu : une roue dans la boue)
 *   V.liberer();
 *
 * Image du jeu : un canvas 2D se lit à tout moment. Un canvas WebGL (three.js) ne garde son image que jusqu'à l'affichage :
 * appeler V.rendre() juste après renderer.render(), dans la même image, ou créer le rendu avec preserveDrawingBuffer: true.
 * Sans image source (jeu fait d'éléments de page), il reste le dépôt, les reflets et les fissures, sans déformation.
 *
 * Coupe-circuit : ?vitre=0 ; profil forcé : ?vitre=bas, moyen ou haut. Sans WebGL2, creer() rend un objet inerte : le jeu continue.
 * Le calque ne prend jamais les touchers (pointer-events: none) et ne lit pas le réglage « Réduire les animations ».
 * Rien ne tourne quand la vitre est propre et que rien n'est demandé.
 *
 * Sources des principes (aucun code repris) : une goutte est une lentille qui montre une image retournée et plus large de ce qui est
 * derrière elle ; une coulée ramasse les gouttes qu'elle croise, grossit, accélère, s'arrête et repart ; les coulées percent la buée,
 * qui se reforme lentement (démonstrations publiques d'effets « pluie sur vitre », effets de lentille des moteurs de jeu).
 * Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.2';
  var PROFILS = {
    bas:   { nom: 'Léger', ratio: 1,   sim: 0.6,  coureurs: 46,  flocons: 36,  dispersion: 0, ombre: 0 },
    moyen: { nom: 'Moyen', ratio: 1.5, sim: 0.8, coureurs: 90,  flocons: 70,  dispersion: 0, ombre: 1 },
    haut:  { nom: 'Beau',  ratio: 2,   sim: 1,    coureurs: 140, flocons: 110, dispersion: 1, ombre: 1 }
  };
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function param(n) { try { var m = new RegExp('[?&]' + n + '=([^&#]*)').exec(global.location ? global.location.search : ''); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function voulu() { return param('vitre') !== '0'; }
  /* même règle que la chaîne de rendu : deux cœurs = léger, téléphone ou quatre cœurs = moyen, sinon beau */
  function choisir(e) {
    e = e || {};
    var l = +e.largeur || 0, h = +e.hauteur || 0, petit = Math.min(l, h) > 0 && Math.min(l, h) < 500, coeurs = +e.coeurs || 4;
    if (coeurs <= 2) return 'bas';
    if (petit || coeurs <= 4) return 'moyen';
    return 'haut';
  }
  function ecran() { var n = global.navigator || {}; return { largeur: global.innerWidth || 0, hauteur: global.innerHeight || 0, coeurs: (/iPad|iPhone|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1)) ? 8 : n.hardwareConcurrency || 4   /* Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone : voir KwFX_NETTETE */ }; }
  function nomProfil(p) { var q = param('vitre'); if (q && PROFILS[q]) return q; if (p && PROFILS[p]) return p; return choisir(ecran()); }
  function alea(g) { var a = (g >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ------------------------------------------------------------------------------------------------------------------
     Géométrie d'une fissure (calcul pur, rejouable avec la même graine).
     'verre' : toile d'araignée autour de l'impact. Des rayons partent du point touché, des anneaux les relient près du
               centre, et chaque morceau de verre (éclat) décale un peu l'image.
     'lave'  : fissure qui serpente et se ramifie, comme une croûte de lave qui se fend.
     Chaque segment porte la distance parcourue depuis l'impact : c'est elle qui fait avancer la fêlure.
     ------------------------------------------------------------------------------------------------------------------ */
  function geometrie(o) {
    o = o || {};
    var L = +o.largeur || 1000, H = +o.hauteur || 700, type = o.type === 'lave' ? 'lave' : 'verre', force = borne(o.force == null ? 0.7 : +o.force, 0.1, 1),
        cx = (o.x == null ? 0.5 : +o.x) * L, cy = (o.y == null ? 0.5 : +o.y) * H, rnd = alea(o.graine == null ? 7 : o.graine),
        D = Math.sqrt(L * L + H * H), e = Math.max(1, Math.min(L, H) / 700), segs = [], eclats = [], i, j;
    function seg(x1, y1, x2, y2, w, d1, d2) { segs.push([x1, y1, x2, y2, w, d1, d2]); }
    function brisee(ax, ay, bx, by, w, d1, d2, n, k) {
      if (n <= 0) { seg(ax, ay, bx, by, w, d1, d2); return; }
      var mx = (ax + bx) / 2, my = (ay + by) / 2, lx = bx - ax, ly = by - ay, q = (rnd() - 0.5) * k, dm = (d1 + d2) / 2;
      mx += -ly * q; my += lx * q; brisee(ax, ay, mx, my, w, d1, dm, n - 1, k); brisee(mx, my, bx, by, w, dm, d2, n - 1, k);
    }
    if (type === 'lave') {
      /* une croûte de lave qui se fend : des plaques à cinq ou six côtés, comme les orgues basaltiques vues de dessus.
         Les fentes partent de l'impact et gagnent de proche en proche ; loin de l'impact elles se raréfient et s'affinent. */
      var pasR = D * 0.082, hau = pasR * 0.866, portee2 = D * (0.24 + 0.6 * force), nn = Math.ceil(portee2 / hau) + 3, rot = rnd() * 3.1416, cr = Math.cos(rot), sr = Math.sin(rot), pts = {}, noeuds = {}, aretes = [];
      var pt = function (a, b) { var k = a + ',' + b; if (!pts[k]) { var x = (a + b * 0.5) * pasR + (rnd() - 0.5) * pasR * 0.84, y = b * hau + (rnd() - 0.5) * pasR * 0.84; pts[k] = [cx + x * cr - y * sr, cy + x * sr + y * cr]; } return pts[k]; };
      var noeud = function (t, a, b) { var k = t + a + ',' + b; if (!noeuds[k]) { var A = pt(a + (t === 'd' ? 1 : 0), b), B = t === 'd' ? pt(a + 1, b + 1) : pt(a + 1, b), C2 = pt(a, b + 1); noeuds[k] = { x: (A[0] + B[0] + C2[0]) / 3, y: (A[1] + B[1] + C2[1]) / 3, v: [], d: Infinity }; } return noeuds[k]; };
      for (i = -nn; i <= nn; i++) for (j = -nn; j <= nn; j++) { var U = noeud('u', i, j), Dn = noeud('d', i, j); [[U, Dn], [Dn, noeud('u', i + 1, j)], [Dn, noeud('u', i, j + 1)]].forEach(function (ar) { var l = Math.hypot(ar[0].x - ar[1].x, ar[0].y - ar[1].y), a = { a: ar[0], b: ar[1], l: l, pris: false }; ar[0].v.push(a); ar[1].v.push(a); aretes.push(a); }); }
      var dep = null, best = Infinity, cle; for (cle in noeuds) { var q0 = noeuds[cle], dd0 = Math.hypot(q0.x - cx, q0.y - cy); if (dd0 < best) { best = dd0; dep = q0; } }
      var file = [dep], ecart = rnd() * 6.2832; dep.d = 0;
      var prendre = function (ar, d1, d2) { ar.pris = true; var w = e * (1.5 + 3.6 * force) * Math.max(0.28, 1 - 0.7 * d1 / portee2) * (0.75 + 0.5 * rnd()); brisee(ar.a.x, ar.a.y, ar.b.x, ar.b.y, w, d1, d2, 2, 0.2); };
      while (file.length) {       /* de proche en proche, la plus proche d'abord */
        file.sort(function (m, n) { return n.d - m.d; }); var N = file.pop();
        N.v.forEach(function (ar) { if (ar.pris) return; var M = ar.a === N ? ar.b : ar.a, ang0 = Math.atan2(M.y - cy, M.x - cx), lim = portee2 * (0.62 + 0.38 * Math.sin(ang0 * 3 + ecart) * Math.sin(ang0 * 2 - ecart)), nd = N.d + ar.l;
          if (nd > lim || rnd() > 1 - 0.72 * Math.pow(N.d / lim, 1.4)) return;
          if (M.d === Infinity) { M.d = nd; file.push(M); if (ar.a === N) prendre(ar, N.d, nd); else { ar.pris = true; var w2 = e * (1.5 + 3.6 * force) * Math.max(0.28, 1 - 0.7 * N.d / portee2) * (0.75 + 0.5 * rnd()); brisee(N.x, N.y, M.x, M.y, w2, N.d, nd, 2, 0.2); } }
          else if (N.d < lim * 0.6 && rnd() < 0.6) { ar.pris = true; var w3 = e * (1.2 + 2.6 * force) * Math.max(0.28, 1 - 0.7 * N.d / portee2); brisee(N.x, N.y, M.x, M.y, w3, N.d, Math.max(N.d, M.d) + ar.l * 0.2, 2, 0.2); } });
      }
    } else {
      var nr = Math.round(9 + force * 8), portee = D * (0.2 + 0.62 * force), ang = [], rayons = [], r = D * 0.016 * (0.8 + rnd() * 0.5), a1 = rnd() * 6.2832;
      for (i = 0; i < nr; i++) ang.push(a1 + (i + (rnd() - 0.5) * 0.6) / nr * 6.2832);
      while (r < portee * 1.05 && rayons.length < 9) { rayons.push(r); r = r * (1.5 + rnd() * 0.4) + D * 0.008; }
      var nc = rayons.length, lon = [], niv = [], P = [], anneau = [];
      for (i = 0; i < nr; i++) { lon.push(portee * (0.42 + rnd() * 0.62)); niv.push(-1); for (j = 0; j < nc; j++) if (rayons[j] <= lon[i]) niv[i] = j; }
      for (i = 0; i < nr; i++) { P.push([]); for (j = 0; j < nc; j++) { var aa = ang[i] + (rnd() - 0.5) * 0.1, r2 = rayons[j] * (1 + (rnd() - 0.5) * 0.2); P[i].push([cx + Math.cos(aa) * r2, cy + Math.sin(aa) * r2, r2]); } }
      for (i = 0; i < 26; i++) { var am = rnd() * 6.2832, l0 = rayons[0] * (0.15 + rnd() * 0.3), l1 = rayons[0] * (0.5 + rnd() * 1.1); seg(cx + Math.cos(am) * l0, cy + Math.sin(am) * l0, cx + Math.cos(am + (rnd() - 0.5) * 0.3) * l1, cy + Math.sin(am + (rnd() - 0.5) * 0.3) * l1, e * 0.55, l0, l1); }       /* verre broyé au point d'impact */
      for (i = 0; i < nr; i++) {       /* les rayons, de proche en proche, puis une pointe libre */
        var px = cx, py = cy, d = 0;
        for (j = 0; j <= niv[i]; j++) { var q = P[i][j], l = Math.hypot(q[0] - px, q[1] - py); brisee(px, py, q[0], q[1], e * (2.1 - 1.1 * j / nc), d, d + l, 1, 0.05); d += l; px = q[0]; py = q[1]; }
        var reste = lon[i] - (niv[i] >= 0 ? rayons[niv[i]] : 0);
        if (reste > D * 0.01) { var ab = ang[i] + (rnd() - 0.5) * 0.25; brisee(px, py, px + Math.cos(ab) * reste, py + Math.sin(ab) * reste, e * 0.9, d, d + reste, 1, 0.08); }
      }
      for (i = 0; i < nr; i++) { anneau.push([]); for (j = 0; j < nc; j++) {       /* les anneaux, serrés près de l'impact, rares au loin */
        var i2 = (i + 1) % nr, ok = j <= niv[i] && j <= niv[i2] && rnd() < 0.92 * Math.pow(0.7, j); anneau[i].push(ok);
        if (ok) { var A = P[i][j], B = P[i2][j], la = Math.hypot(B[0] - A[0], B[1] - A[1]); brisee(A[0], A[1], B[0], B[1], e * 1.05, rayons[j], rayons[j] + la * 0.25, 1, 0.07); }
      } }
      /* les éclats : cellules entre deux rayons et deux anneaux ; deux cellules que rien ne sépare bougent ensemble */
      var parent = [], id = function (a, b) { return ((a + nr) % nr) * nc + b; }, trouve = function (x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
      for (i = 0; i < nr * nc; i++) parent.push(i);
      for (i = 0; i < nr; i++) for (j = 0; j < nc; j++) {
        if (j + 1 < nc && !anneau[i][j]) parent[trouve(id(i, j))] = trouve(id(i, j + 1));
        if (niv[(i + 1) % nr] < j) parent[trouve(id(i, j))] = trouve(id(i + 1, j));
      }
      var dec = {};
      for (i = 0; i < nr; i++) for (j = 0; j < nc; j++) {
        var g = trouve(id(i, j)); if (!dec[g]) dec[g] = [rnd() * 2 - 1, rnd() * 2 - 1, rnd()];
        var loin = rayons[j] / portee, k = 1 - borne((loin - 0.7) / 0.3, 0, 1), n2 = (i + 1) % nr,
            pts = j === 0 ? [[cx, cy], P[i][0], P[n2][0]] : [P[i][j - 1], P[i][j], P[n2][j], P[n2][j - 1]];
        if (k > 0) eclats.push({ pts: pts.map(function (p) { return [p[0], p[1]]; }), dx: dec[g][0], dy: dec[g][1], t: dec[g][2], k: k, groupe: g });
      }
    }
    var dmax = 0; for (i = 0; i < segs.length; i++) dmax = Math.max(dmax, segs[i][6]);
    return { type: type, x: cx, y: cy, force: force, segments: segs, eclats: eclats, portee: dmax, largeur: L, hauteur: H };
  }

  /* ------------------------------------------------------------------------------------------------------------------
     Simulation (calcul pur, sans écran) : ce qui se passe sur la vitre. Elle rend, à chaque pas, des lots de « tampons »
     que la carte graphique pose dans l'état de la vitre. Un tampon : [x, y, demi-longueur, rayon, angle, force, taille].
     ------------------------------------------------------------------------------------------------------------------ */
  function simulation(o) {
    o = o || {};
    var L = +o.largeur || 1000, H = +o.hauteur || 700, P = PROFILS[o.profil] || PROFILS.moyen, rnd = alea(o.graine == null ? 11 : o.graine), ech, rMin, rMax, rArret, aire,
        S = { coureurs: [], flocons: [], braises: [], perles: 0, cendre: 0, accP: 0, accC: 0, accB: 0, accR: 0, t: 0, impacts: 0, sources: null }, T;
    function mesure() { ech = Math.max(0.55, Math.sqrt(L * H) / 900); rMin = 5.6 * ech; rMax = 20 * ech; rArret = 3.1 * ech; aire = L * H / (900 * 700); }
    function vider() { T = { coulee: [], perle: [], gomme: [], cendre: [], efface: [], corps: [], points: [] }; return T; }
    function perle(x, y, r, f) { T.perle.push([x, y, 0, Math.max(1.6 * ech, r) * 1.3, 0, f == null ? 0.78 + rnd() * 0.22 : f, 0]); }
    function coureur(x, y, r) { S.coureurs.push({ x: x, y: y, r: r, v: 0, m: rnd(), h: rnd() * 0.6, o: rnd() * 9, p: rnd() * 6.2832, s: 0, b: 0, bc: (rnd() - 0.5) * 0.8 }); }
    function impact(R) {
      var x = rnd() * L, y = rnd() * H * 1.03 - H * 0.03, u = rnd(), fort = 0.6 + 0.8 * R.pluie, r, n, k;
      if (u < 0.7) r = (2.2 + rnd() * 3.2) * ech; else if (u < 0.93) r = (4.5 + rnd() * 4) * ech * fort; else r = (8 + rnd() * 7) * ech * fort;
      if (r > 3.5 * ech) { n = Math.floor(2 + rnd() * 4); for (k = 0; k < n; k++) perle(x + (rnd() - 0.5) * r * 5, y + (rnd() - 0.5) * r * 5, r * (0.2 + rnd() * 0.22)); }   /* éclaboussure */
      if (r >= rMin && S.coureurs.length < P.coureurs) coureur(x, y, r);
      else { r = Math.min(r, rMin * 0.98); T.perle.push([x, y, r * Math.abs(R.vent) * 0.9, r * 1.3, Math.atan2(1, R.vent * 1.4), 0.8 + rnd() * 0.2, 0]); }    /* le vent étire la goutte */
      S.perles = Math.min(1, S.perles + 0.0016 / aire); S.impacts++;
    }
    function pas(dt, R) {
      vider(); R = R || {};
      var pluie = borne(+R.pluie || 0, 0, 1), vent = borne(+R.vent || 0, -1, 1), cendre = borne(+R.cendre || 0, 0, 1), buee = borne(+R.buee || 0, 0, 1), seche = R.seche == null ? 1 : +R.seche,
          C = S.coureurs, i, j, g, RR = { pluie: pluie, vent: vent };
      S.t += dt;
      S.accP += dt * (pluie * pluie * 70 + pluie * 8) * aire; while (S.accP >= 1) { S.accP--; impact(RR); }
      /* la buée perle : quand la vitre est très embuée, une goutte se forme et part de temps en temps */
      S.accR += dt * buee * buee * 0.55 * aire; while (S.accR >= 1) { S.accR--; if (C.length < P.coureurs) coureur(rnd() * L, rnd() * H * 0.7, rMin * (1 + rnd() * 0.35)); }
      S.perles *= Math.exp(-dt * 0.03 * seche);
      for (i = C.length - 1; i >= 0; i--) {
        g = C[i];
        g.h -= dt; if (g.h <= 0) { g.h = 0.25 + rnd() * 0.9; g.m = rnd(); g.bc = (rnd() - 0.5) * 1.1; if (rnd() < 0.12) g.m = 0; }        /* à-coups : la goutte accroche, puis repart */
        var k = borne((g.r - rMin) / (rMax - rMin), 0, 1), cible = (30 + 620 * Math.pow(k, 1.6)) * ech * (0.12 + 1.5 * g.m * g.m) * (1 + 0.6 * Math.abs(vent));
        g.v += (cible - g.v) * Math.min(1, dt * 4); g.o += dt * (0.8 + g.m);
        g.b += (g.bc - g.b) * Math.min(1, dt * 7); var dir = vent * 0.9 + g.b + Math.sin(g.o * 2.3 + g.p) * 0.12, n = Math.sqrt(1 + dir * dir), ux = dir / n, uy = 1 / n,
            dx = ux * g.v * dt, dy = uy * g.v * dt, x0 = g.x, y0 = g.y, d = g.v * dt;
        g.x += dx; g.y += dy;
        g.r = Math.sqrt(Math.max(0, g.r * g.r + (S.perles * 0.03 - 0.01) * 2 * g.r * d));        /* ramasse les perles croisées, en laisse dans sa coulée */
        if (g.r > rMax * 1.25) g.r = rMax * 1.25;
        if (d > 0.05) {
          var a = Math.atan2(dy, dx), mx = (x0 + g.x) / 2, my = (y0 + g.y) / 2;
          T.coulee.push([mx, my, d / 2, g.r * 0.5, a, 0.9, 0]); T.gomme.push([mx, my, d / 2, g.r * 0.95, a, 1, 0]);
          g.s += d; if (g.s > g.r * (1.6 + rnd() * 2.6)) { g.s = 0; perle(x0 + (rnd() - 0.5) * g.r * 0.5, y0 - g.r * 0.5, g.r * (0.2 + rnd() * 0.24)); }
        }
        if (g.y > H + g.r * 2 || g.x < -g.r * 3 || g.x > L + g.r * 3) { C.splice(i, 1); continue; }
        if (g.r < rArret) { perle(g.x, g.y, g.r, 0.9); C.splice(i, 1); continue; }
      }
      for (i = 0; i < C.length; i++) for (j = C.length - 1; j > i; j--) {        /* deux gouttes qui se touchent n'en font qu'une */
        var p = C[i], q = C[j], ddx = p.x - q.x, ddy = p.y - q.y, rr = (p.r + q.r) * 0.8;
        if (ddx * ddx + ddy * ddy < rr * rr) { var s2 = p.r * p.r + q.r * q.r; p.x = (p.x * p.r * p.r + q.x * q.r * q.r) / s2; p.y = (p.y * p.r * p.r + q.y * q.r * q.r) / s2; p.r = Math.min(rMax * 1.25, Math.sqrt(s2)); p.v = Math.max(p.v, q.v); C.splice(j, 1); }
      }
      for (i = 0; i < C.length; i++) {        /* le corps : la goutte et sa queue, dans le champ où les gouttes voisines se fondent */
        g = C[i]; var dir2 = vent * 0.9, n3 = Math.sqrt(1 + dir2 * dir2), tr = borne(g.v / (240 * ech), 0, 1);
        T.corps.push([g.x, g.y, 0, g.r * 1.4, 0, 1, g.r]);
        if (tr > 0.05) T.corps.push([g.x - dir2 / n3 * g.r * 0.9 * tr, g.y - g.r * 0.9 * tr / n3, 0, g.r * (1.05 - 0.2 * tr), 0, 0.7, g.r * 0.8]);
      }
      /* cendre : des flocons passent devant la vitre, certains s'y collent */
      var F = S.flocons, f;
      S.accC += dt * cendre * 26 * aire; while (S.accC >= 1) { S.accC--; if (F.length < P.flocons) { var z = rnd(); F.push({ x: rnd() * L * 1.3 - L * 0.15, y: -12 * ech, z: z, r: (1.4 + 5.5 * z * z + rnd() * 1.4) * ech, vy: (26 + 64 * z) * ech, ph: rnd() * 6.2832, rot: rnd() * 6.2832, vr: (rnd() - 0.5) * 3, colle: rnd() < 0.55 ? rnd() * H : -1, g: 0.42 + rnd() * 0.3, gr: rnd() }); } }
      for (i = F.length - 1; i >= 0; i--) {
        f = F[i]; f.x += (vent * 130 * ech * (0.4 + f.z) + Math.sin(S.t * 1.3 + f.ph) * 18 * ech) * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
        if (f.colle >= 0 && f.y >= f.colle) { T.cendre.push([f.x, f.y, f.r * rnd() * 0.5, f.r * (0.7 + rnd() * 0.6), rnd() * 3.14, 0.3 + rnd() * 0.45, 0]); F.splice(i, 1); continue; }
        if (f.y > H + 24 * ech) { F.splice(i, 1); continue; }
        T.points.push([f.x, f.y, f.r * (1 + f.z * 1.6), f.rot, f.g, 0.62 - 0.3 * f.z, f.gr, 0.18 + 0.6 * f.z, 0]);
      }
      S.cendre = Math.max(0, S.cendre + cendre * 0.035 * dt) * Math.exp(-dt * pluie * 0.2);
      /* braises : elles montent des fissures de lave encore chaudes */
      var B = S.braises, b, chaud = borne(+R.braises || 0, 0, 1);
      if (chaud > 0 && S.sources && S.sources.length) { S.accB += dt * chaud * 24; while (S.accB >= 1) { S.accB--; if (B.length < 90) { var so = S.sources[Math.floor(rnd() * S.sources.length)]; B.push({ x: so[0], y: so[1], vx: (rnd() - 0.5) * 40 * ech, vy: -(30 + 90 * rnd()) * ech, vie: 0, duree: 0.8 + rnd() * 1.6, r: (0.9 + rnd() * 1.9) * ech }); } } }
      for (i = B.length - 1; i >= 0; i--) {
        b = B[i]; b.vie += dt; if (b.vie >= b.duree) { B.splice(i, 1); continue; }
        b.vx += ((rnd() - 0.5) * 140 + vent * 60) * dt * ech; b.vy -= 22 * dt * ech; b.x += b.vx * dt; b.y += b.vy * dt;
        var q2 = 1 - b.vie / b.duree; T.points.push([b.x, b.y, b.r * (2.2 + 1.5 * q2), 0, 1, 0.55 + 0.45 * q2, 0.25 * q2, q2, 1]);
      }
      return T;
    }
    /* le doigt : il emporte l'eau, la buée et la cendre, laisse quelques perles et un bourrelet de cendre sur les bords */
    function essuyer(x0, y0, x1, y1, r) {
      if (!T) vider();
      var dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -Math.sin(a), ny = Math.cos(a), C = S.coureurs, i;
      T.efface.push([mx, my, d / 2, r, a, 0.94, 0]);
      for (i = C.length - 1; i >= 0; i--) { var px = C[i].x - x0, py = C[i].y - y0, t = d > 0 ? borne((px * dx + py * dy) / (d * d), 0, 1) : 0; if (Math.hypot(px - dx * t, py - dy * t) < r + C[i].r * 0.5) C.splice(i, 1); }
      if (S.perles > 0.02 && rnd() < 0.6) { var c = rnd() < 0.5 ? 1 : -1; perle(mx + nx * r * 0.96 * c + (rnd() - 0.5) * d, my + ny * r * 0.96 * c, (0.8 + rnd() * 1.4) * ech); }
      if (S.cendre > 0.02) { var f = 0.14 * Math.min(1, S.cendre * 3); T.cendre.push([mx + nx * r * 0.97, my + ny * r * 0.97, d / 2, r * 0.13, a, f, 0], [mx - nx * r * 0.97, my - ny * r * 0.97, d / 2, r * 0.13, a, f, 0]); }
      S.perles *= 0.985; S.cendre *= 0.985;
    }
    function arroser(n, R) { if (!T) vider(); for (var i = 0; i < n; i++) impact({ pluie: R && R.pluie != null ? R.pluie : 0.6, vent: R && R.vent || 0 }); }
    function taille(l, h) { L = l; H = h; mesure(); }
    mesure(); vider();
    return { S: S, pas: pas, essuyer: essuyer, arroser: arroser, taille: taille, lots: function () { return T; }, vider: vider, echelle: function () { return ech; }, seuils: function () { return { depart: rMin, max: rMax, arret: rArret }; } };
  }

  /* ---------------------------------------------- les programmes de la carte graphique ---------------------------------------------- */
  var VS_PLEIN = '#version 300 es\nlayout(location=0) in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p, 0., 1.); }';
  var VS_TAMPON = '#version 300 es\nlayout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec3 b; uniform vec2 uTaille; out vec2 l; out float hl; out float r; out float f; out float t;\n' +
    'void main(){ vec2 d = vec2(cos(b.x), sin(b.x)); vec2 q = p * vec2(a.z + a.w, a.w); l = q; hl = a.z; r = a.w; f = b.y; t = b.z;\n' +
    '  vec2 pos = a.xy + d*q.x + vec2(-d.y, d.x)*q.y; vec2 n = pos / uTaille * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.); }';
  var FS_TAMPON = '#version 300 es\nprecision highp float; in vec2 l; in float hl; in float r; in float f; in float t; uniform vec4 uCanal; uniform float uMode; uniform float uRef; out vec4 o;\n' +
    'void main(){ float d = length(vec2(max(abs(l.x) - hl, 0.), l.y)) / r; float b = 1. - d*d; if (b <= 0.) discard; b = b*sqrt(b)*f;\n' +
    '  if (uMode < .5) o = uCanal * b; else if (uMode < 1.5) o = vec4(0., 0., 0., b); else o = vec4(b, b*t/uRef, 0., 1.); }';
  /* l'état de la vitre : R coulées, V perles, B buée, A cendre. Les coulées sèchent en se brisant en perles, la buée revient, l'eau lave la cendre. */
  var FS_MAJ = '#version 300 es\nprecision highp float; in vec2 v; uniform sampler2D uEtat, uGouttes, uBruit; uniform float uDt, uBuee, uCendre, uSeche, uT, uPoudre, uEmbue; uniform vec2 uEch; out vec4 o;\n' +
    'void main(){ vec4 e = texture(uEtat, v); float d = texture(uGouttes, v).r; vec4 nz = texture(uBruit, v*uEch + vec2(0., uT*.004)); vec4 n2 = texture(uBruit, v*uEch*3.1 + .37);\n' +
    '  float q = nz.r*n2.g; float tr = e.r * (1. - min(1., uDt*(.8 + 9.*q*q)*uSeche)) - uDt*.02*uSeche;\n' +
    '  float be = e.g * (1. - uDt*.03*uSeche) - uDt*.0035*uSeche;\n' +
    '  float eau = max(smoothstep(.18, .27, max(tr, be)), smoothstep(.28, .38, d));\n' +
    '  float cible = uBuee * (.82 + .36*(nz.g - .5));\n' +
    '  float bu = max(e.b + (cible - e.b) * min(1., uDt*.055), uEmbue * (.85 + .3*(nz.g - .5)));\n' +
    '  bu = min(bu, 1. - eau);\n' +
    '  float ce = e.a + (uCendre*uDt + uPoudre) * (.86 + .28*texture(uBruit, v*uEch*.5 + .11).b);\n' +
    '  ce *= 1. - min(1., eau*uDt*3.2);\n' +
    '  o = vec4(max(tr, 0.), max(be, 0.), clamp(bu, 0., 1.), clamp(ce, 0., 2.)); }';
  /* l'eau prête à dessiner : pente (R, V), taille de la goutte (B), présence (A) */
  var FS_EAU = '#version 300 es\nprecision highp float; in vec2 v; uniform sampler2D uEtat, uGouttes; uniform float uPerle, uGoutte; out vec4 o;\n' +
    'void main(){ vec4 e = texture(uEtat, v); vec2 g = texture(uGouttes, v).rg; float a = max(e.r, e.g), F1 = min(a*2.2, 1.5), F2 = min(g.r*1.5, 2.), r2 = g.r > .05 ? g.g / g.r * uGoutte : 0.;\n' +
    '  o = vec4(F1*.5, F2*.5, (F2 > F1 ? max(r2, uPerle) : uPerle*(.75 + .5*a)) * 12., max(F1, F2)*.5); }';
  var FS_FIS_V = '#version 300 es\nlayout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec3 b; uniform vec2 uTaille; uniform float uLarge; out vec2 q; out float len; out float w; out vec2 dd;\n' +
    'void main(){ vec2 d = a.zw - a.xy; float L = max(length(d), .001); vec2 t = d/L, n = vec2(-t.y, t.x); float pad = uLarge*3. + b.x*4.;\n' +
    '  vec2 loc = vec2((p.x*.5 + .5)*(L + 2.*pad) - pad, p.y*pad); q = loc; len = L; w = b.x; dd = b.yz;\n' +
    '  vec2 pos = a.xy + t*loc.x + n*loc.y; vec2 c = pos / uTaille * 2. - 1.; gl_Position = vec4(c.x, -c.y, 0., 1.); }';
  var FS_FIS = '#version 300 es\nprecision highp float; in vec2 q; in float len; in float w; in vec2 dd; uniform float uFront, uLarge; out vec4 o;\n' +
    'void main(){ float s = clamp(q.x / len, 0., 1.); float vis = smoothstep(uFront, uFront - 8., mix(dd.x, dd.y, s)); if (vis <= 0.) discard;\n' +
    '  float d = length(vec2(q.x - clamp(q.x, 0., len), q.y));\n' +
    '  o = vec4(smoothstep(w, w*.3, d), exp(-d / (w*3.5)), exp(-d / uLarge) * min(1., w / 2.2), 1.) * vis; }';
  var VS_ECL = '#version 300 es\nlayout(location=0) in vec2 p; layout(location=1) in vec4 c; uniform vec2 uTaille; out vec4 k; void main(){ k = c; vec2 n = p / uTaille * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.); }';
  var FS_ECL = '#version 300 es\nprecision highp float; in vec4 k; out vec4 o; void main(){ o = k; }';
  var VS_PTS = '#version 300 es\nlayout(location=0) in vec2 p; layout(location=1) in vec4 a; layout(location=2) in vec4 c; layout(location=3) in float ty; uniform vec2 uTaille; out vec2 q; out vec4 k; out float t;\n' +
    'void main(){ q = p; k = c; t = ty; float co = cos(a.w), si = sin(a.w); vec2 r = vec2(p.x*co - p.y*si, p.x*si + p.y*co) * a.z; vec2 n = (a.xy + r) / uTaille * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.); }';
  /* flocon de cendre : forme irrégulière, floue quand il passe près ; braise : point chaud qui s'ajoute à l'image */
  var FS_PTS = '#version 300 es\nprecision highp float; in vec2 q; in vec4 k; in float t; uniform sampler2D uBruit; out vec4 o;\n' +
    'void main(){ float d = length(q);\n' +
    '  if (t > .5) { float g = smoothstep(1., 0., d); o = vec4(vec3(1., .42, .1) * g*g * 1.5 * k.g + vec3(1., .85, .5) * smoothstep(.4, 0., d) * k.g, 0.); return; }\n' +
    '  float n = texture(uBruit, q*.11 + vec2(k.b, k.b*1.7)).r, lim = .58 + .42*n, a = smoothstep(lim, lim - k.a, d) * k.g;\n' +
    '  o = vec4(vec3(k.r) * (.82 + .36*texture(uBruit, q*.23 + k.b).g) * a, a); }';
  var FS_MESURE = '#version 300 es\nprecision highp float; in vec2 v; uniform sampler2D uEtat, uEau; out vec4 o;\n' +
    'void main(){ vec3 s = vec3(0.); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec2 u = v + (vec2(float(i), float(j)) - 1.5) / 64.; vec4 e = texture(uEtat, u); s += vec3(smoothstep(.22, .28, texture(uEau, u).a), e.b, 1. - exp(-e.a*2.4)); } o = vec4(s / 16., 1.); }';
  /* l'image finale : la vitre devant le jeu */
  var FS_VITRE = '#version 300 es\nprecision highp float; in vec2 v; out vec4 o;\n' +
    'uniform sampler2D uSrc, uEau, uEtat, uBruit, uFis, uEcl; uniform vec2 uRes, uTaille, uFisC, uPx;\n' +
    'uniform float uT, uSrcOk, uRefr, uFisOn, uFisType, uTemp, uFront, uChaleur, uFumee, uDisp, uOmbre, uFlou; uniform vec3 uTeinte;\n' +
    'vec3 src(vec2 u, float lod){ return textureLod(uSrc, clamp(u, .002, .998), lod).rgb; }\n' +
    'vec4 bruit(vec2 p){ p *= 256.; vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return texture(uBruit, (i + f + .5) / 256.); }\n' +
    'float hau(float F){ return sqrt(clamp((F - .5) / .9, 0., 1.)); }\n' +
    'float eauF(vec2 u){ return texture(uEau, u).a * 2.; }\n' +
    'vec3 lave(float x){ return vec3(smoothstep(0., .38, x), smoothstep(.26, 1.05, x)*.88, smoothstep(.78, 1.5, x)*.55) * (.35 + 1.5*x); }\n' +
    'void main(){ vec2 asp = vec2(uRes.y / uRes.x, 1.), u = v; vec2 g = v * vec2(uRes.x / uRes.y, 1.);\n' +
    '  vec4 nz = bruit(g*.045 + vec2(0., -uT*.012)); vec4 fi = uFisOn > 0. ? texture(uFis, v) * uFisOn : vec4(0.);\n' +
    '  float chaud = uFisType > .5 ? fi.b * uTemp : 0., haze = uChaleur * (.35 + .65*smoothstep(1., 0., v.y)) + chaud * 1.3;\n' +
    '  u += (nz.rg - .5) * asp * haze * .02 + (bruit(g*.13 + vec2(uT*.02, -uT*.05)).ba - .5) * asp * haze * .008;\n' +
    '  vec3 lum = vec3(1.); float ecl = 0.;\n' +
    '  if (uFisOn > 0. && uFisType < .5) { vec4 ec = texture(uEcl, v); ecl = ec.a * uFisOn * smoothstep(uFront, uFront*.86 - 4., length((v - uFisC) * uTaille));\n' +
    '    u += (ec.rg - .5) * .012 * ecl * asp; lum *= 1. + (ec.b - .5) * .1 * ecl; u += vec2(dFdx(fi.g), dFdy(fi.g)) * .7; }\n' +
    '  vec4 w = texture(uEau, v); float Fe = w.a * 2., fw = max(fwidth(Fe), .014), a = smoothstep(.5 - fw, .5 + fw, Fe), ray = w.b / 12.; vec2 n = vec2(0.);\n' +
    '  if (Fe > .3) { n = vec2(hau(eauF(v + vec2(uPx.x, 0.))) - hau(eauF(v - vec2(uPx.x, 0.))), hau(eauF(v + vec2(0., uPx.y))) - hau(eauF(v - vec2(0., uPx.y)))) * (ray / (2. * uPx.y)); float ln = length(n); if (ln > 1.9) n *= 1.9 / ln; }\n' +
    '  vec2 ro = n * asp * ray * uRefr * a;\n' +
    '  vec4 e = texture(uEtat, v);\n' +
    '  float bu = e.b * (1. - a), ce = (1. - exp(-e.a*2.4)) * (1. - a*.55);\n' +
    '  float gr = texture(uBruit, v*uRes/190.).b, gr2 = texture(uBruit, v*uRes/53.).r;\n' +
    '  vec3 L = normalize(vec3(-.42, .62, .66)), N = normalize(vec3(-n*1.1, 1.)); float sp = (pow(max(dot(N, L), 0.), 150.) * 1.3 + pow(max(dot(N, L), 0.), 18.) * .1) * a, bord = a * (1. - smoothstep(.5, .5 + .16, Fe)) * (.75 - .25*clamp(n.y, -1., 1.));\n' +
    '  float om = uOmbre > 0. ? smoothstep(.44, .56, eauF(v + vec2(-.003, .005)*asp)) * (1. - a) * .2 : 0.;\n' +
    '  float fum = 0.; vec3 cf = vec3(0.);\n' +
    '  if (uFumee > 0.) { float f1 = bruit(g*.011 + vec2(uT*.003, -uT*.0045)).r, f2 = bruit(g*.027 + vec2(-uT*.004, -uT*.009)).g, f3 = bruit(g*.065 + vec2(uT*.007, -uT*.014)).b;\n' +
    '    float f = f1*.55 + f2*.3 + f3*.15; fum = smoothstep(.6 - .3*uFumee, .82 - .16*uFumee, f) * min(1., uFumee*1.7) * .88; cf = vec3(.36, .345, .335) * (.6 + .65*f2) + vec3(.1, .09, .08) * f3; }\n' +
    '  vec3 c; float alpha;\n' +
    '  if (uSrcOk > .5) {\n' +
    '    if (uDisp > 0. && a > .01) { c.r = src(u + ro*1.07, 0.).r; c.g = src(u + ro, 0.).g; c.b = src(u + ro*.93, 0.).b; } else c = src(u + ro, 0.);\n' +
    '    c *= lum;\n' +
    '    if (bu > .004 && uFlou > .5) { vec3 fl = (src(u, 3.6) + src(u + vec2(.006, .004)*asp, 4.6) + src(u - vec2(.005, .006)*asp, 4.6)) / 3.; float pe = texture(uBruit, v*uRes/41.).a - .5; c = mix(c, mix(fl, uTeinte, .2)*(.97 + pe*.05), bu*.96); }\n' +
    '    else if (bu > .004) c = mix(c, c*.6 + uTeinte*.36, bu*.9);\n' +
    '    c *= 1. - bord*.5; c *= 1. + a*(.1 + .26*clamp(n.y, -1., 1.)); c += sp; c *= 1. - om;\n' +
    '    c = mix(c, vec3(.6, .585, .565) * (.95 + .07*gr) * (.97 + .05*gr2), ce);\n' +
    '    c = mix(c, cf, fum);\n' +
    '    alpha = clamp(max(max(a, om*4.), max(bu*1.4, ce*1.6)) + fum*1.2 + smoothstep(0., .2, haze) + ecl, 0., 1.);\n' +
    '  } else {       /* pas d\'image du jeu : dépôt, reflets et ombres seulement */\n' +
    '    c = mix(vec3(.78, .86, .94), vec3(.08, .1, .12), bord) + sp; alpha = a*(.16 + bord*.3) + sp*.7 + om;\n' +
    '    c = mix(c, uTeinte, bu > 0. ? bu / max(bu + alpha, .001) : 0.); alpha = max(alpha, bu*.55);\n' +
    '    vec3 cc = vec3(.6, .585, .565) * (.95 + .07*gr) * (.97 + .05*gr2); c = mix(c, cc, ce > 0. ? ce / max(ce + alpha*.4, .001) : 0.); alpha = max(alpha, ce*.92);\n' +
    '    c = mix(c, cf, fum > 0. ? fum / max(fum + alpha*.3, .001) : 0.); alpha = max(alpha, fum*.8);\n' +
    '  }\n' +
    '  if (uFisOn > 0.) {\n' +
    '    if (uFisType < .5) { float gl = texture(uBruit, v*uRes/23.).g; gl = gl*gl*gl; c = mix(c, c*.74 + .05, fi.g*.55); c = mix(c, vec3(.93, .97, 1.), fi.r*(.5 + .5*gl)); alpha = max(alpha, max(fi.r, max(fi.g*.75, ecl))); }\n' +
    '    else { float veine = bruit(g*.17 + vec2(0., uT*.004)).r, pouls = .9 + .1*sin(uT*2.1 + veine*14.), ch = clamp(fi.r*(.62 + .62*veine) + fi.g*.3, 0., 1.5) * uTemp * pouls, suie = clamp(fi.g*1.15 + fi.b*.55*(.2 + .8*uTemp), 0., 1.);\n' +
    '      /* en refroidissant, la suie large s\'éclaircit et il reste un cordon de basalte net, avec un peu de relief */\n' +
    '      float roche = smoothstep(.5, .66, fi.g) * (1. - uTemp), relief = clamp(dot(vec2(dFdx(fi.g), dFdy(fi.g)), vec2(-.7, .7)) * 9., -1., 1.) * smoothstep(.4, .6, fi.g);\n' +
    '      c *= 1. - suie*.8*(.16 + .84*uTemp); c = mix(c, vec3(.115, .105, .11) * (.65 + .7*gr2) + .04*gr + relief*.09, max(roche*.96, fi.r*(1. - uTemp*.9)));\n' +
    '      c += lave(ch) + vec3(1., .3, .05) * fi.b * uTemp * .5 * pouls; alpha = max(alpha, clamp(fi.r + suie + fi.b*uTemp, 0., 1.)); }\n' +
    '  }\n' +
    '  alpha = clamp(alpha, 0., 1.); o = vec4(c * alpha, alpha); }';

  var SAVOIR = {
    sujet: 'vitre : gouttes, buée, cendre et fissures sur l\'écran', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-vitre.js',
    resume: 'L\'écran est une vitre entre le joueur et l\'île : gouttes de pluie qui font loupe et coulent, buée, cendre qui se dépose, fêlures du verre, fissure de lave qui rougeoie puis fige, chaleur, fumée. Le doigt essuie la vitre.',
    quand: ['pluie, cyclone, embruns', 'brouillard des Hauts', 'éruption : cendres, chaleur, lave', 'un moment fort du jeu qui touche le joueur de près'],
    regles: [
      'Un effet d\'écran a toujours une cause dans le monde du jeu (la météo, le volcan, un choc). Jamais en récompense gratuite : ce serait un confetti de plus.',
      'Le calque se pose juste au-dessus de l\'image du jeu et sous l\'interface : aucun bouton, aucun texte ne doit être couvert. Vérifier par captures, en paysage et en portrait.',
      'Jeu three.js : appeler V.rendre() juste après renderer.render(), dans la même image, sinon l\'image lue est vide. Ou créer le rendu avec preserveDrawingBuffer: true.',
      'Une seule météo par jeu : V.meteo(M) suit la simulation KwFX_METEO ; ne pas régler la pluie de la vitre à la main en plus.',
      'Petits de 3 à 6 ans : pas de fêlure ni de fissure (ils peuvent croire l\'écran cassé), buée et pluie douces seulement.',
      'L\'essuyage au doigt est une mécanique : essuyer la cendre pour voir, percer la buée pour trouver un oiseau. Le couper (essuyer: false) si le glisser sert déjà à autre chose.',
      'Sans image source (jeu fait d\'éléments de page), il n\'y a ni loupe ni flou : seulement le dépôt, les reflets et les fissures.',
      'La vitre propre ne coûte rien : le calque s\'arrête seul. Le coût sur tablette n\'est pas mesuré ; garder le profil automatique.',
      'Pas de son dans le module : le jeu joue ses bruitages (sonothèque du Directeur ou ElevenLabs) sur les événements essuie et fissure.'
    ],
    sources: ['Principe de la goutte-lentille et des coulées qui percent la buée : démonstrations publiques d\'effets de pluie sur vitre (aucun code repris).', 'Effets de lentille des moteurs de jeu (gouttes statiques, coulées, couche mouillée) : principes seulement.'],
    limites: ['Mesuré dans Chromium (rendu logiciel) seulement.', 'Non testé sur iPhone ni iPad.', 'Une seule fissure à la fois.', 'Les éclats de verre ne tombent pas encore.']
  };

  function factice(raison) {
    var rien = function () { return V; }, V = { actif: false, raison: raison, profil: null, canvas: null };
    ['pluie', 'vent', 'buee', 'cendre', 'fumee', 'chaleur', 'fissurer', 'refroidir', 'reparer', 'essuyer', 'nettoyer', 'source', 'meteo', 'suivre', 'rendre', 'pause', 'taille', 'regler', 'depot', 'embuer', 'arroser', 'avancer', 'liberer'].forEach(function (n) { V[n] = rien; });
    V.sur = function () { return function () {}; }; V.mesurer = function () { return { eau: 0, buee: 0, cendre: 0 }; }; V.etat = function () { return { actif: false, raison: raison, version: VERSION }; };
    return V;
  }

  function creer(o) {
    o = o || {};
    var doc = global.document, srcEl = o.source || null, hote = o.dans || (srcEl && srcEl.parentNode);
    if (!voulu()) return factice('coupé par ?vitre=0');
    if (!doc || !hote) return factice('pas de conteneur');
    var cv = doc.createElement('canvas'), gl = null;
    try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: !!o.garder, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) return factice('WebGL2 absent');
    var nomP = nomProfil(o.profil), P = PROFILS[nomP], W = 2, Hh = 2, pw = 2, ph = 2, sw = 2, sh = 2, flottant = false,
        R = { pluie: 0, vent: 0, buee: 0, cendre: 0, fumee: 0, chaleur: 0, refraction: o.refraction == null ? 1 : +o.refraction, seche: o.secher == null ? 1 : +o.secher, teinte: o.teinte || [0.86, 0.9, 0.94] },
        sim = simulation({ largeur: 1000, hauteur: 700, profil: nomP, graine: o.graine }), ecoutes = {}, suivi = null, F = null, vivant = true, enPause = false, raf = 0, der = 0, manuel = -1e9,
        poudre = 0, embue = 0, flouT = 0, images = 0, msMoy = 0, repos = 0, mesureT = -1e9, derMesure = { eau: 0, buee: 0, cendre: 0 }, propreSur = false, doigt = null, perdu = false, G = null, ctl = 0;
    cv.className = 'kwfx-vitre'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:block;' + (o.zIndex != null ? 'z-index:' + o.zIndex + ';' : '');
    try { if (global.getComputedStyle && global.getComputedStyle(hote).position === 'static') hote.style.position = 'relative'; } catch (e) { /* hors page */ }
    if (srcEl && srcEl.parentNode === hote && srcEl.nextSibling) hote.insertBefore(cv, srcEl.nextSibling); else hote.appendChild(cv);

    function emettre(n, d) { (ecoutes[n] || []).slice().forEach(function (f) { try { f(d); } catch (e) { /* l'écoute d'un jeu ne casse pas la vitre */ } }); }
    function prog(vs, fs) {
      function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('KwFX Vitre, shader : ' + gl.getShaderInfoLog(x)); return x; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('KwFX Vitre, programme : ' + gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i; for (i = 0; i < n; i++) { var inf = gl.getActiveUniform(p, i); u[inf.name] = gl.getUniformLocation(p, inf.name); }
      return { p: p, u: u };
    }
    function tex(w, h, interne, format, type, filtre, repete, donnees) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, interne, w, h, 0, format, type, donnees || null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtre); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t;
    }
    function cible(w, h, f) {
      var t = f ? tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t: t, fb: fb, w: w, h: h };
    }
    function lier(i, t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }
    function vers(c) { gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.fb : null); gl.viewport(0, 0, c ? c.w : pw, c ? c.h : ph); }
    function instances(nFloats, attrs) {       /* un carré dessiné autant de fois qu'il y a d'éléments */
      var vao = gl.createVertexArray(), buf = gl.createBuffer(), dec = 0; gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, G.carre); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      attrs.forEach(function (n, i) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, nFloats * 4, dec * 4); gl.vertexAttribDivisor(i + 1, 1); dec += n; });
      gl.bindVertexArray(null); return { vao: vao, buf: buf, n: nFloats, cap: 0, data: null };
    }
    function charger(I, lot, usage) {
      var n = lot.length, i, j, k = I.n; if (!n) return 0;
      if (!I.data || I.data.length < n * k) I.data = new Float32Array(Math.max(256, n * 2) * k);
      for (i = 0; i < n; i++) for (j = 0; j < k; j++) I.data[i * k + j] = lot[i][j] || 0;
      gl.bindBuffer(gl.ARRAY_BUFFER, I.buf); gl.bufferData(gl.ARRAY_BUFFER, I.data.subarray(0, n * k), usage || gl.DYNAMIC_DRAW); return n;
    }
    function init() {
      flottant = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
      G = { carre: gl.createBuffer(), plein: gl.createVertexArray() };
      gl.bindBuffer(gl.ARRAY_BUFFER, G.carre); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.bindVertexArray(G.plein); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
      G.pTampon = prog(VS_TAMPON, FS_TAMPON); G.pMaj = prog(VS_PLEIN, FS_MAJ); G.pEau = prog(VS_PLEIN, FS_EAU); G.pVitre = prog(VS_PLEIN, FS_VITRE);
      G.pFis = prog(FS_FIS_V, FS_FIS); G.pEcl = prog(VS_ECL, FS_ECL); G.pPts = prog(VS_PTS, FS_PTS); G.pMes = prog(VS_PLEIN, FS_MESURE);
      G.iTampon = instances(7, [4, 3]); G.iFis = instances(7, [4, 3]); G.iPts = instances(9, [4, 4, 1]);
      G.eclVao = gl.createVertexArray(); G.eclBuf = gl.createBuffer(); gl.bindVertexArray(G.eclVao); gl.bindBuffer(gl.ARRAY_BUFFER, G.eclBuf);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8); gl.bindVertexArray(null); G.eclN = 0;
      var rnd = alea(20261221), b = new Uint8Array(256 * 256 * 4), i; for (i = 0; i < b.length; i++) b[i] = Math.floor(rnd() * 256);
      G.bruit = tex(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, true, b);
      G.src = tex(2, 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); G.srcOk = false; G.mes = cible(16, 16, false);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      G.etat = null; taille(true);
    }
    function taille(force) {
      var w = Math.max(2, hote.clientWidth || 2), h = Math.max(2, hote.clientHeight || 2), ratio = Math.min(global.devicePixelRatio || 1, P.ratio);
      var npw = Math.max(2, Math.round(w * ratio)), nph = Math.max(2, Math.round(h * ratio));
      if (!force && w === W && h === Hh && npw === pw && nph === ph) return V;
      W = w; Hh = h; pw = npw; ph = nph; cv.width = pw; cv.height = ph;
      var k = P.sim * Math.min(1, 1280 / Math.max(w, h)); sw = Math.max(8, Math.round(w * k)); sh = Math.max(8, Math.round(h * k));
      if (G.etat) [G.etat[0], G.etat[1], G.gouttes, G.eau, G.fis, G.ecl].forEach(function (c) { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.fb); });
      G.etat = [cible(sw, sh, flottant), cible(sw, sh, flottant)]; G.gouttes = cible(sw, sh, flottant); G.eau = cible(sw, sh, flottant);
      var fk = Math.min(1, 1600 / Math.max(pw, ph)); G.fis = cible(Math.max(2, Math.round(pw * fk)), Math.max(2, Math.round(ph * fk)), false); G.ecl = cible(G.fis.w, G.fis.h, false);
      sim.taille(W, Hh); sim.S.coureurs.length = 0; sim.S.flocons.length = 0; sim.S.braises.length = 0;
      if (F) poserFissure(F.options);
      return V;
    }
    /* poser un lot de tampons dans une cible : mode 0 dépôt, 1 gomme, 2 corps des gouttes */
    function tamponner(lot, dest, canal, mode, eq, masque) {
      var n = charger(G.iTampon, lot); if (!n) return;
      vers(dest); gl.useProgram(G.pTampon.p); gl.uniform2f(G.pTampon.u.uTaille, W, Hh); gl.uniform4fv(G.pTampon.u.uCanal, canal); gl.uniform1f(G.pTampon.u.uMode, mode); gl.uniform1f(G.pTampon.u.uRef, 32 * sim.echelle());
      gl.enable(gl.BLEND); gl.colorMask(masque[0], masque[1], masque[2], masque[3]);
      if (eq === 'max') { gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); } else if (eq === 'gomme') { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); } else { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); }
      gl.bindVertexArray(G.iTampon.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null);
      gl.colorMask(true, true, true, true); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    }
    function plein(p) { gl.useProgram(p.p); gl.bindVertexArray(G.plein); }
    function trace() { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); }
    /* un pas de la vitre : la simulation avance, puis l'état est mis à jour sur la carte graphique */
    function pas(dt) {
      var chaud = F && F.type === 'lave' ? F.temp * Math.min(1, F.prog * 1.2) : 0, av = sim.lots(), T = sim.pas(dt, { pluie: R.pluie, vent: R.vent, cendre: R.cendre, buee: R.buee, seche: R.seche, braises: chaud });
      ['perle', 'cendre', 'efface'].forEach(function (k) { if (av && av[k] && av[k].length) T[k] = av[k].concat(T[k]); });       /* ce que le doigt ou le jeu a posé entre deux images */
      var A = G.etat[0], B = G.etat[1];
      vers(B); plein(G.pMaj); lier(0, A.t); lier(1, G.gouttes.t); lier(2, G.bruit);
      gl.uniform1i(G.pMaj.u.uEtat, 0); gl.uniform1i(G.pMaj.u.uGouttes, 1); gl.uniform1i(G.pMaj.u.uBruit, 2);
      gl.uniform1f(G.pMaj.u.uDt, dt); gl.uniform1f(G.pMaj.u.uBuee, R.buee); gl.uniform1f(G.pMaj.u.uCendre, R.cendre * 0.035); gl.uniform1f(G.pMaj.u.uSeche, R.seche); gl.uniform1f(G.pMaj.u.uT, sim.S.t);
      gl.uniform1f(G.pMaj.u.uPoudre, poudre); gl.uniform1f(G.pMaj.u.uEmbue, embue); gl.uniform2f(G.pMaj.u.uEch, W / 2048, Hh / 2048); trace(); poudre = 0; embue = 0;
      G.etat[0] = B; G.etat[1] = A;
      tamponner(T.efface, B, [0, 0, 0, 0], 1, 'gomme', [true, true, true, true]);
      tamponner(T.gomme, B, [0, 0, 0, 0], 1, 'gomme', [false, true, false, false]);
      tamponner(T.coulee, B, [1, 0, 0, 0], 0, 'max', [true, false, false, false]);
      tamponner(T.perle, B, [0, 1, 0, 0], 0, 'max', [false, true, false, false]);
      tamponner(T.cendre, B, [0, 0, 0, 1], 0, 'plus', [false, false, false, true]);
      vers(G.gouttes); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      tamponner(T.corps, G.gouttes, [0, 0, 0, 0], 2, 'plus', [true, true, false, true]);
      G.points = T.points; sim.vider();
      if (F) {
        F.age += dt; var p0 = F.prog; F.prog = Math.min(1, F.age / F.duree);
        if (F.froid) { F.froid.t += dt; F.temp = Math.max(0, 1 - F.froid.t / F.froid.duree); F.temp = F.temp * F.temp * (3 - 2 * F.temp); if (F.temp <= 0 && !F.froid.dit) { F.froid.dit = true; emettre('fissure', { etape: 'froide', type: F.type }); } }
        if (F.efface) { F.efface.t += dt; F.op = Math.max(0, 1 - F.efface.t / F.efface.duree); if (F.op <= 0) { F = null; sim.S.sources = null; emettre('fissure', { etape: 'reparee' }); return; } }
        if (p0 < 1 || F.sale) { dessinerFissure(); F.sale = false; if (F.prog >= 1 && p0 < 1) emettre('fissure', { etape: 'fin', type: F.type }); }
        if (F.type === 'lave') { var front = F.prog * F.geo.portee; sim.S.sources = F.pts.filter(function (s) { return s[2] <= front; }); }
      }
    }
    function dessinerFissure() {
      vers(G.fis); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!F.n) return;
      gl.useProgram(G.pFis.p); gl.uniform2f(G.pFis.u.uTaille, W, Hh); gl.uniform1f(G.pFis.u.uLarge, F.large); gl.uniform1f(G.pFis.u.uFront, F.prog * (F.geo.portee + 10));
      gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(G.iFis.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.n); gl.bindVertexArray(null); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    }
    function poserFissure(q) {
      q = q || {};
      var graine = q.graine == null ? Math.floor(Math.random() * 1e6) : q.graine, geo = geometrie({ largeur: W, hauteur: Hh, type: q.type, force: q.force, x: q.x, y: q.y, graine: graine }), ancien = F;
      F = { options: { type: geo.type, force: geo.force, x: geo.x / W, y: geo.y / Hh, graine: graine, duree: q.duree }, geo: geo, type: geo.type, age: ancien && q === ancien.options ? ancien.age : 0, prog: 0,
            duree: q.duree || (geo.type === 'lave' ? 2.6 : 0.38), temp: ancien && q === ancien.options ? ancien.temp : 1, froid: ancien && q === ancien.options ? ancien.froid : null, efface: null, op: 1, sale: true,
            large: (geo.type === 'lave' ? 20 : 4.5) * Math.max(1, Math.min(W, Hh) / 700), n: 0, pts: [] };
      F.n = charger(G.iFis, geo.segments, gl.STATIC_DRAW);
      geo.segments.forEach(function (s, i) { if (i % 2 === 0) F.pts.push([(s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s[6]]); });
      var d = [], k; geo.eclats.forEach(function (e) { for (k = 1; k + 1 < e.pts.length; k++) [e.pts[0], e.pts[k], e.pts[k + 1]].forEach(function (p) { d.push(p[0], p[1], e.dx * 0.5 + 0.5, e.dy * 0.5 + 0.5, e.t, e.k); }); });
      G.eclN = d.length / 6; gl.bindBuffer(gl.ARRAY_BUFFER, G.eclBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
      vers(G.ecl); gl.clearColor(0.5, 0.5, 0.5, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (G.eclN) { gl.useProgram(G.pEcl.p); gl.uniform2f(G.pEcl.u.uTaille, W, Hh); gl.bindVertexArray(G.eclVao); gl.drawArrays(gl.TRIANGLES, 0, G.eclN); gl.bindVertexArray(null); }
    }
    function lireSource() {
      var s = typeof srcEl === 'function' ? srcEl() : srcEl; G.srcOk = false; if (!s || !s.width || !s.height) return;
      var flou = R.buee > 0 || flouT > 0;
      try { lier(0, G.src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flou ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (flou) gl.generateMipmap(gl.TEXTURE_2D); G.srcOk = true; G.flou = flou;
      } catch (e) { G.srcOk = false; }       /* image d'un autre site : le navigateur refuse de la lire */
    }
    function lireSuivi() { if (!suivi) return; try { var q = suivi(); if (q) { if (q.pluie != null) R.pluie = borne(+q.pluie, 0, 1); if (q.vent != null) R.vent = borne(+q.vent, -1, 1); if (q.buee != null) R.buee = borne(+q.buee, 0, 1); if (q.cendre != null) R.cendre = borne(+q.cendre, 0, 1); } } catch (e) { /* la météo du jeu a un souci : la vitre garde ses réglages */ } }
    function actifMaintenant() { return R.pluie > 0 || R.buee > 0 || R.cendre > 0 || R.fumee > 0 || R.chaleur > 0 || !!F || sim.S.coureurs.length > 0 || sim.S.flocons.length > 0 || sim.S.braises.length > 0; }
    function composer() {
      /* l'eau prête à dessiner */
      vers(G.eau); plein(G.pEau); lier(0, G.etat[0].t); lier(1, G.gouttes.t); gl.uniform1i(G.pEau.u.uEtat, 0); gl.uniform1i(G.pEau.u.uGouttes, 1); gl.uniform1f(G.pEau.u.uPerle, 4.2 * sim.echelle() / Hh); gl.uniform1f(G.pEau.u.uGoutte, 32 * sim.echelle() / Hh); trace();
      lireSource();
      vers(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); plein(G.pVitre); var u = G.pVitre.u;
      lier(0, G.src); lier(1, G.eau.t); lier(2, G.etat[0].t); lier(3, G.bruit); lier(4, G.fis.t); lier(5, G.ecl.t);
      gl.uniform1i(u.uSrc, 0); gl.uniform1i(u.uEau, 1); gl.uniform1i(u.uEtat, 2); gl.uniform1i(u.uBruit, 3); gl.uniform1i(u.uFis, 4); gl.uniform1i(u.uEcl, 5);
      gl.uniform2f(u.uRes, pw, ph); gl.uniform2f(u.uPx, 1.3 / sw, 1.3 / sh); gl.uniform2f(u.uTaille, W, Hh); gl.uniform1f(u.uT, sim.S.t); gl.uniform1f(u.uSrcOk, G.srcOk ? 1 : 0); gl.uniform1f(u.uRefr, 6.5 * R.refraction);
      gl.uniform1f(u.uFisOn, F ? F.op : 0); gl.uniform1f(u.uFisType, F && F.type === 'lave' ? 1 : 0); gl.uniform1f(u.uTemp, F ? F.temp : 0); gl.uniform1f(u.uFront, F ? F.prog * (F.geo.portee + 10) : 0);
      gl.uniform2f(u.uFisC, F ? F.geo.x / W : 0.5, F ? 1 - F.geo.y / Hh : 0.5); gl.uniform1f(u.uChaleur, R.chaleur); gl.uniform1f(u.uFumee, R.fumee); gl.uniform1f(u.uDisp, P.dispersion); gl.uniform1f(u.uOmbre, P.ombre);
      gl.uniform1f(u.uFlou, G.flou ? 1 : 0); gl.uniform3fv(u.uTeinte, R.teinte); trace();
      var n = charger(G.iPts, G.points || []);
      if (n) { gl.useProgram(G.pPts.p); gl.uniform2f(G.pPts.u.uTaille, W, Hh); lier(3, G.bruit); gl.uniform1i(G.pPts.u.uBruit, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(G.iPts.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); gl.disable(gl.BLEND); }
    }
    function mesurer(force) {
      var t = global.performance ? global.performance.now() : Date.now(); if (!force && t - mesureT < 250) return derMesure; mesureT = t; if (perdu || !vivant) return derMesure;
      vers(G.mes); plein(G.pMes); lier(0, G.etat[0].t); lier(1, G.eau.t); gl.uniform1i(G.pMes.u.uEtat, 0); gl.uniform1i(G.pMes.u.uEau, 1); trace();
      var b = new Uint8Array(16 * 16 * 4), s = [0, 0, 0], i; gl.readPixels(0, 0, 16, 16, gl.RGBA, gl.UNSIGNED_BYTE, b); for (i = 0; i < 256; i++) { s[0] += b[i * 4]; s[1] += b[i * 4 + 1]; s[2] += b[i * 4 + 2]; }
      derMesure = { eau: s[0] / 65280, buee: s[1] / 65280, cendre: s[2] / 65280 }; return derMesure;
    }
    function image(dt) {
      if (!vivant || perdu || enPause) return;
      var t0 = global.performance ? global.performance.now() : Date.now(); taille();
      if (R.buee > 0) flouT = 30; else if (flouT > 0) flouT -= dt;
      lireSuivi(); var occupe = actifMaintenant();
      if (occupe) { repos = 0; propreSur = false; ctl = 0; } else { repos += dt; ctl += dt; }
      /* plus rien n'est demandé : on laisse la vitre sécher, puis on vérifie qu'elle est propre avant de s'arrêter */
      if (!occupe && repos > 3 && ctl > 1 && !propreSur) { ctl = 0; var m = mesurer(true); if (m.eau < 0.004 && m.buee < 0.004 && m.cendre < 0.004) { propreSur = true; vers(null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); cv.style.visibility = 'hidden'; emettre('propre', m); } }
      if (propreSur) return;
      if (cv.style.visibility === 'hidden') cv.style.visibility = '';
      pas(dt); composer(); images++;
      var ms = (global.performance ? global.performance.now() : Date.now()) - t0; msMoy = msMoy ? msMoy * 0.92 + ms * 0.08 : ms;
    }
    function boucle(t) {
      raf = global.requestAnimationFrame(boucle); var dt = der ? Math.min(0.05, (t - der) / 1000) : 0.016; der = t;
      if (t - manuel < 300) return;       /* le jeu appelle V.rendre() lui-même */
      image(dt);
    }
    function reveiller() { propreSur = false; repos = 0; return V; }
    /* le doigt */
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / Math.max(1, r.width)), (e.clientY - r.top) * (Hh / Math.max(1, r.height))]; }
    function bas(e) { if (propreSur || enPause) return; doigt = pos(e); }
    function bouge(e) { if (!doigt || propreSur) return; var p = pos(e), d = Math.hypot(p[0] - doigt[0], p[1] - doigt[1]); if (d < 3) return; var r = (o.doigt || 30) * sim.echelle(); sim.essuyer(doigt[0], doigt[1], p[0], p[1], r); emettre('essuie', { x: p[0] / W, y: p[1] / Hh, rayon: r }); doigt = p; }
    function haut() { doigt = null; }
    var zone = o.toucher || hote, ecoute = o.essuyer !== false && zone && zone.addEventListener;
    if (ecoute) { zone.addEventListener('pointerdown', bas, { passive: true }); zone.addEventListener('pointermove', bouge, { passive: true }); global.addEventListener('pointerup', haut, { passive: true }); global.addEventListener('pointercancel', haut, { passive: true }); }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); perdu = true; }, false);
    cv.addEventListener('webglcontextrestored', function () { try { init(); perdu = false; reveiller(); } catch (e) { perdu = true; } }, false);

    var V = {
      actif: true, version: VERSION, profil: nomP, canvas: cv,
      pluie: function (k, q) { R.pluie = borne(+k || 0, 0, 1); if (q && q.vent != null) R.vent = borne(+q.vent, -1, 1); return reveiller(); },
      vent: function (k) { R.vent = borne(+k || 0, -1, 1); return V; },
      buee: function (k) { R.buee = borne(+k || 0, 0, 1); return reveiller(); },
      cendre: function (k) { R.cendre = borne(+k || 0, 0, 1); return reveiller(); },
      fumee: function (k) { R.fumee = borne(+k || 0, 0, 1); return reveiller(); },
      chaleur: function (k) { R.chaleur = borne(+k || 0, 0, 1); return reveiller(); },
      regler: function (q) { q = q || {}; if (q.refraction != null) R.refraction = +q.refraction; if (q.secher != null) R.seche = +q.secher; if (q.teinte) R.teinte = q.teinte; return V; },
      depot: function (k) { poudre = Math.max(poudre, borne(+k || 0, 0, 2) * 0.5); sim.S.cendre = Math.max(sim.S.cendre, +k || 0); return reveiller(); },       /* une couche de cendre d'un coup */
      embuer: function (k) { embue = Math.max(embue, borne(+k || 0, 0, 1)); flouT = 30; return reveiller(); },       /* la vitre embuée d'un coup */
      arroser: function (n, q) { sim.arroser(n == null ? 40 : n, q || { pluie: Math.max(0.5, R.pluie), vent: R.vent }); return reveiller(); },
      fissurer: function (q) { poserFissure(q || {}); emettre('fissure', { etape: 'debut', type: F.type, x: F.geo.x / W, y: F.geo.y / Hh }); return reveiller(); },
      refroidir: function (d) { if (F) F.froid = { t: 0, duree: Math.max(0.05, d == null ? 6 : +d), dit: false }; return V; },
      reparer: function (d) { if (F) F.efface = { t: 0, duree: Math.max(0.05, d == null ? 1.2 : +d) }; return V; },
      essuyer: function (x, y, r, x0, y0) { sim.essuyer((x0 == null ? x : x0) * W, (y0 == null ? y : y0) * Hh, x * W, y * Hh, (r || 0.05) * Math.min(W, Hh)); essuyerBoue(x, y, r || 0.05); return reveiller(); },       /* en parts de l'écran */
      nettoyer: function () { G.etat.forEach(function (c) { vers(c); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }); sim.S.coureurs.length = 0; sim.S.flocons.length = 0; sim.S.braises.length = 0; sim.S.perles = 0; sim.S.cendre = 0; F = null; sim.S.sources = null; return reveiller(); },
      source: function (c) { srcEl = c || null; return V; },
      suivre: function (f) { suivi = typeof f === 'function' ? f : null; return reveiller(); },
      meteo: function (M) { if (!M || !M.etat) { suivi = null; return V; } suivi = function () { var e = M.etat(), n = e.n || {}, sens = Math.cos(((e.ventDir || 0) - 90) * Math.PI / 180) >= 0 ? 1 : -1; return { pluie: borne(n.pluie || 0, 0, 1), vent: sens * borne(n.vent || 0, 0, 1), buee: borne((e.brume || 0) * 0.9, 0, 1) }; }; return reveiller(); },
      /* v1.1 : la boue. Des paquets s'écrasent sur la vitre, coulent doucement puis s'effacent. Calque 2D à part, au-dessus des gouttes ; il ne tourne que tant qu'il reste de la boue.
         force 0..1 ; q : { x, y } (parts de l'écran) pour viser, sinon les côtés et le bas, là où les roues projettent. */
      boue: function (force, q) { poserBoue(borne(force == null ? 0.6 : +force, 0, 1), q || {}); return V; },
      boueRestante: function () { return taches.length; },
      rendre: function (dt) { manuel = global.performance ? global.performance.now() : Date.now(); var t = manuel; if (dt == null) { dt = V._t ? Math.min(0.05, (t - V._t) / 1000) : 0.016; } V._t = t; image(dt); return V; },
      avancer: function (s, dt) { dt = dt || 1 / 30; lireSuivi(); var n = Math.max(1, Math.round((+s || 1) / dt)), i; propreSur = false; repos = 0; if (!perdu && vivant) for (i = 0; i < n; i++) pas(dt); return V; },       /* la vitre telle qu'elle sera dans s secondes */
      pause: function (b) { enPause = b !== false; return V; },
      taille: function () { return taille(true); },
      mesurer: function (force) { return mesurer(force === true); },       /* une mesure toutes les 250 ms au plus ; mesurer(true) mesure tout de suite */
      sur: function (n, f) { (ecoutes[n] = ecoutes[n] || []).push(f); return function () { ecoutes[n] = (ecoutes[n] || []).filter(function (x) { return x !== f; }); }; },
      etat: function () { return { actif: vivant && !perdu, version: VERSION, profil: nomP, largeur: W, hauteur: Hh, points: [pw, ph], simulation: [sw, sh], flottant: flottant, source: !!G.srcOk, flou: !!G.flou, pluie: R.pluie, vent: R.vent, buee: R.buee, cendre: R.cendre, fumee: R.fumee, chaleur: R.chaleur,
        coureurs: sim.S.coureurs.length, flocons: sim.S.flocons.length, braises: sim.S.braises.length, impacts: sim.S.impacts, perles: sim.S.perles, images: images, ms: Math.round(msMoy * 10) / 10, endormie: propreSur, pause: enPause,
        fissure: F ? { type: F.type, avance: F.prog, temperature: F.temp, segments: F.n, eclats: F.geo.eclats.length, opacite: F.op } : null, mesure: derMesure }; },
      liberer: function () { vivant = false; if (raf) global.cancelAnimationFrame(raf); if (ecoute) { zone.removeEventListener('pointerdown', bas); zone.removeEventListener('pointermove', bouge); global.removeEventListener('pointerup', haut); global.removeEventListener('pointercancel', haut); }
        taches.length = 0; if (cvb && cvb.parentNode) cvb.parentNode.removeChild(cvb);
        if (cv.parentNode) cv.parentNode.removeChild(cv); try { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { /* déjà perdu */ } return V; }
    };
    /* ---- la boue sur la vitre ---- */
    var taches = [], cvb = null, gb = null, tb = 0, tirage = 0, enRoute = false;
    function sorts() { tirage = (tirage + 0.6180339887498949) % 1; var x = Math.sin(tirage * 9123.7) * 43758.5453; return x - Math.floor(x); }
    function poserBoue(k, q) {
      if (!vivant || k <= 0) return;
      if (!cvb) { cvb = doc.createElement('canvas'); cvb.style.cssText = cv.style.cssText; cv.parentNode.insertBefore(cvb, cv.nextSibling); gb = cvb.getContext('2d'); }
      var l = cvb.clientWidth || 800, h = cvb.clientHeight || 600; if (cvb.width !== l || cvb.height !== h) { cvb.width = l; cvb.height = h; }
      var n = 1 + Math.round(k * 3), c = Math.min(l, h), i, j;
      for (i = 0; i < n && taches.length < 26; i++) {
        var cote = sorts() < 0.5 ? -1 : 1, x = q.x != null ? q.x * l : (0.5 + cote * (0.22 + sorts() * 0.28)) * l, y = q.y != null ? q.y * h : (0.42 + sorts() * 0.5) * h, r = c * (0.018 + sorts() * sorts() * 0.06) * (0.6 + k);
        var P = [], G = []; for (j = 0; j < 11; j++) P.push(0.62 + sorts() * 0.7); for (j = 0; j < 14; j++) { var a = sorts() * 6.283, d = r * (1.2 + sorts() * 2.4); G.push([Math.cos(a) * d, Math.sin(a) * d, r * (0.06 + sorts() * 0.16)]); }
        taches.push({ x: x, y: y, r: r, P: P, G: G, age: 0, duree: 2.6 + sorts() * 2.4, coule: 0, v: r * (0.15 + sorts() * 0.6), ton: sorts() });
      }
      if (!enRoute && global.requestAnimationFrame) { enRoute = true; tb = 0; global.requestAnimationFrame(tourBoue); }
    }
    /* v1.2 : ce qui essuie l'eau emporte aussi la boue */
    function essuyerBoue(x, y, r) {
      if (!cvb || !taches.length) return; var l = cvb.width, h = cvb.height, k = r * Math.min(l, h);
      for (var i = 0; i < taches.length; i++) { var m = taches[i]; if (Math.hypot(m.x - x * l, m.y - y * h) < k + m.r * 0.8 || Math.hypot(m.x - x * l, m.y + m.coule - y * h) < k) m.duree = Math.min(m.duree, m.age + 0.12); }
    }
    function tourBoue(t) {
      if (!vivant || !gb) { enRoute = false; return; }
      var dt = tb ? Math.min(0.05, (t - tb) / 1000) : 0.016; tb = t; gb.clearRect(0, 0, cvb.width, cvb.height);
      for (var i = taches.length - 1; i >= 0; i--) {
        var m = taches[i]; m.age += dt; if (m.age > m.duree) { taches.splice(i, 1); continue; }
        m.coule += m.v * dt * Math.max(0, 1 - m.age / m.duree); var op = Math.min(1, (m.duree - m.age) / 1.4) * 0.93, j, a, rr;
        var coul = m.ton < 0.5 ? '92,52,28' : '70,40,22';
        /* la coulure */
        gb.strokeStyle = 'rgba(' + coul + ',' + (op * 0.6) + ')'; gb.lineCap = 'round'; gb.lineWidth = m.r * 0.42; gb.beginPath(); gb.moveTo(m.x, m.y); gb.lineTo(m.x + Math.sin(m.ton * 20) * m.r * 0.2, m.y + m.r * 0.6 + m.coule); gb.stroke();
        gb.fillStyle = 'rgba(' + coul + ',' + op + ')'; gb.beginPath(); for (j = 0; j <= 11; j++) { a = j / 11 * 6.283; rr = m.r * m.P[j % 11]; var px = m.x + Math.cos(a) * rr, py = m.y + Math.sin(a) * rr; if (!j) gb.moveTo(px, py); else gb.quadraticCurveTo(m.x + Math.cos(a - 0.286) * rr * 1.16, m.y + Math.sin(a - 0.286) * rr * 1.16, px, py); } gb.fill();
        for (j = 0; j < m.G.length; j++) { gb.beginPath(); gb.arc(m.x + m.G[j][0], m.y + m.G[j][1], m.G[j][2], 0, 6.283); gb.fill(); }
        /* le reflet de l'eau dans la boue */
        gb.fillStyle = 'rgba(255,226,196,' + (op * 0.2) + ')'; gb.beginPath(); gb.ellipse(m.x - m.r * 0.28, m.y - m.r * 0.32, m.r * 0.34, m.r * 0.2, -0.6, 0, 6.283); gb.fill();
      }
      if (taches.length) global.requestAnimationFrame(tourBoue); else enRoute = false;
    }
    try { init(); } catch (e) { if (cv.parentNode) cv.parentNode.removeChild(cv); if (global.console) global.console.warn('[KwFX Vitre]', e); return factice(String(e && e.message || e)); }
    if (o.auto !== false && global.requestAnimationFrame) raf = global.requestAnimationFrame(boucle);
    return V;
  }

  var API = { version: VERSION, voulu: voulu, creer: creer, profils: function () { return JSON.parse(JSON.stringify(PROFILS)); }, choisir: choisir, geometrie: geometrie, simulation: simulation,
    etat: function () { return { version: VERSION, voulu: voulu() }; }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_VITRE = API;
  if (global.KwFX) global.KwFX.vitre = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
