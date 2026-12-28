/*!
 * KwFX Pierre v2.0 « Tailler dans la masse » (12 décembre 2026, v2.0 le 22 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * v2.0 : d'un galet de rivière au pilon péi. La pierre est un volume plein : chaque coup enlève un éclat creux et découvre ce qu'il y
 * avait dessous (cristaux de la roche pintade, trous de la roche piquée). Le calcul est pur et se teste sans image ; le rendu three.js le lit.
 *
 *   const S = KwFX_PIERRE.taille({ roche: 'pintade', forme: 'zorey' });   // roches : bleue, pintade, piquee ; formes : zorey, villele
 *        // Options : graine (un autre galet), maille (finesse, 0,032), protege (true : l'outil s'arrête à la forme visée)
 *   S.aller('creux')                         // galet, degrossi, zorey, creux, lisse, huile : le tailleur travaille d'un coup
 *   S.tailler(3)                             // trois gestes du tailleur ; rend [{ outil, p, n, retire (cm3) }], vide quand c'est fini
 *   const t = S.toucher(origine, direction)  // où un rayon (le doigt) touche la pierre : { p, n, t } ou null
 *   S.geste('creuser', t.p, t.n, { force: 1 })   // degrossir, tailler, creuser, lisser, huiler
 *   S.sur('etape', e => {}) ; S.sur('fin', () => {}) ; S.recommencer() ; S.proteger(false) ; S.contenance() ; S.volume() ; S.etat()
 *
 *   const V = KwFX_PIERRE.creer({ THREE, scene, taille: S, qualite: 1, outils: { marteau, sizo, kalou, galets } })   // null si ?pierre=0
 *   V.frapper(S.tailler(3))                  // éclats, poussière, outils sur le point frappé
 *   V.maj(dt, camera)                        // avant le dessin : refait seulement les blocs touchés
 *   V.poserKalou(true) ; V.actualiser() (après S.aller) ; V.changer(S2) ; V.regler({ mouille, rebond, poussiere, debris }) ; V.etat() ; V.liberer()
 *
 * À La Réunion le pilon est le bol, le kalou est ce qui écrase. Le kalou ne se taille pas : c'est un galet qu'on choisit.
 *
 * v1.0, gardée telle quelle pour le labo « Le pilon de lave » (vue de dessus, sans three.js) :
 *   const b = P.bloc({ graine: 7, durete: .5 }) ; b.alignement(x, y, tol) ; b.frapper(qualite, alignement) ; b.coupsPrevus()
 *   const p = P.piece({ graine, taille }) ; p.piqueter(x, y, rayon, force) ; p.creuser(x, y, outil) ; p.affuter() ; p.polir(x, y, eau)
 *   p.reste(), p.surcoupe(), p.profondeur(), p.lustre(), p.paroiOk() ; p.dessiner(ctx, cx, cy, R, { eau }) ; const e = P.eclats()
 *   Ses gestes viennent d'une expérience faite hors de l'île (Squitieri et Eitam, 2016, Journal of Lithic Studies 3(3)).
 *
 * Non Stable : calcul vérifié sous node (tests/kwfx-pierre.test.cjs), rendu vérifié dans Chromium (rendu logiciel). Rien n'est mesuré
 * sur iPhone ou iPad. Aucune image copiée : la roche est fabriquée par le calcul, les photos citées ont seulement été regardées.
 */
(function (global) {
  'use strict';
  if (global.KwFX_PIERRE) return;
  var VERSION = '2.0', N = 48, PI2 = Math.PI * 2, ECH = 2.2;   /* grille N x N sur le carré [-1,1]^2 (ECH sert au rendu) */

  function rng(s) { s = (s | 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  function bornes(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lisse(t) { return t * t * (3 - 2 * t); }
  /* bruit de valeur : 9 x 9 nœuds tirés une fois, interpolés doucement ; sert au grain, aux bosses et aux pores */
  function bruit(graine, n) {
    var r = rng(graine), k = n || 9, g = []; for (var i = 0; i < k * k; i++) g.push(r());
    return function (x, y) {   /* x, y de 0 à 1 */
      var fx = bornes(x, 0, .9999) * (k - 1), fy = bornes(y, 0, .9999) * (k - 1), ix = fx | 0, iy = fy | 0, tx = lisse(fx - ix), ty = lisse(fy - iy);
      var a = g[iy * k + ix], b = g[iy * k + ix + 1], c = g[(iy + 1) * k + ix], d = g[(iy + 1) * k + ix + 1];
      return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
    };
  }
  function dedans(pts, x, y) {   /* point dans un polygone */
    var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      if (((pts[i].y > y) !== (pts[j].y > y)) && (x < (pts[j].x - pts[i].x) * (y - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x)) c = !c;
    } return c;
  }

  /* ---------- le bloc à casser ---------- */
  function bloc(o) {
    o = o || {}; var r = rng(o.graine || 7), n = 12, pts = [], i;
    for (i = 0; i < n; i++) { var a = i / n * PI2, ray = 1 + (r() - .5) * .34; pts.push({ x: Math.cos(a) * ray, y: Math.sin(a) * ray }); }
    var ang = o.angle != null ? o.angle : r() * Math.PI, dec = (r() - .5) * .3, durete = bornes(o.durete == null ? .5 : o.durete, .1, 1);
    var B = { graine: o.graine || 7, pts: pts, fissure: { a: ang, d: dec }, durete: durete, energie: 0, coups: 0, casse: false };
    B.distanceFissure = function (x, y) { return Math.abs(-Math.sin(ang) * x + Math.cos(ang) * y - dec); };
    B.alignement = function (x, y, tol) { if (Math.hypot(x, y) > 1.12) return 0; return bornes(1 - B.distanceFissure(x, y) / (tol || .22), 0, 1); };
    B.coupsPrevus = function () { return Math.round(3 + durete * 4); };
    B.frapper = function (qualite, alignement) {
      if (B.casse) return { energie: B.energie, casse: true, bonne: true };
      var q = bornes(qualite, 0, 1), al = bornes(alignement, 0, 1);
      B.coups++; B.energie += (.22 + .78 * q) * (.35 + .65 * al) / (.45 + durete);   /* un coup raté ou un coin mal posé ne fend presque rien */
      if (B.energie >= 1) { B.casse = true; B.bonne = al > .55; }
      return { energie: Math.min(1, B.energie), casse: B.casse, bonne: B.bonne !== false };
    };
    return B;
  }

  /* ---------- la pierre à tailler : grille de matière ---------- */
  function piece(o) {
    o = o || {}; var graine = o.graine || 7, taille = bornes(o.taille == null ? 1 : o.taille, .6, 1.05), r = rng(graine);
    var pts = (o.pts || bloc({ graine: graine }).pts).map(function (p) { return { x: p.x * taille, y: p.y * taille }; });
    var bos = bruit(graine * 3 + 1), gra = bruit(graine * 5 + 2, 17), por = bruit(graine * 7 + 3, 13);
    var h = new Float32Array(N * N), cr = new Float32Array(N * N), lu = new Float32Array(N * N), gr = new Float32Array(N * N), T = new Float32Array(N * N);
    var rT = .72 * taille, rc = rT * .62, prof = .34, i, j, x, y;
    var P = { N: N, h: h, cr: cr, lu: lu, gr: gr, T: T, rT: rT, cuvette: { x: 0, y: 0, rc: rc, prof: prof }, usure: 0, outil: 'pointe', sale: true, graine: graine, poussiere: 0, version: 1 };
    var dep = 0, exc0 = 0, nC = 0;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      x = (i + .5) / N * 2 - 1; y = (j + .5) / N * 2 - 1; var k = j * N + i, rr = Math.hypot(x, y);
      var inside = dedans(pts, x, y);
      h[k] = inside ? .5 + .5 * bos((x + 1) / 2, (y + 1) / 2) : 0;
      T[k] = rr < rT ? .42 + .22 * (1 - Math.pow(rr / rT, 2)) : 0;
      gr[k] = (gra((x + 1) / 2, (y + 1) / 2) - .5) * .05;
      if (h[k] > T[k]) exc0 += h[k] - T[k];
      if (rr < rc * .8) nC++;
    }
    P.exc0 = Math.max(.001, exc0);
    function cell(x, y) { return { i: bornes(((x + 1) / 2 * N) | 0, 0, N - 1), j: bornes(((y + 1) / 2 * N) | 0, 0, N - 1) }; }
    function balayer(x, y, ray, f) { var c = cell(x, y), m = Math.ceil(ray / 2 * N) + 1; for (var jj = c.j - m; jj <= c.j + m; jj++) for (var ii = c.i - m; ii <= c.i + m; ii++) { if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; var cx = (ii + .5) / N * 2 - 1, cy = (jj + .5) / N * 2 - 1, d = Math.hypot(cx - x, cy - y); if (d < ray) f(jj * N + ii, 1 - d * d / (ray * ray), cx, cy); } }
    P.piqueter = function (x, y, ray, force) {
      var out = 0; balayer(x, y, ray, function (k, w) { var a = Math.min(h[k] - Math.max(0, T[k] - .06), force * w * (.5 + .5 * por(.5 + (k % N) / N * .5, .5 + ((k / N) | 0) / N * .5))); if (a > 0) { h[k] -= a; out += a; } });
      if (out > 0) P.sale = true; return out;
    };
    P.creuser = function (x, y, outil) {
      var cis = outil === 'ciseau', ray = cis ? .085 : .1, force = (cis ? .085 : .028) * (cis ? 1 - .7 * P.usure : 1), out = 0, hors = 0;
      balayer(x, y, ray, function (k, w, cx, cy) {
        var a = force * w, dr = Math.hypot(cx, cy); if (h[k] - cr[k] <= .04) return;
        if (dr > rc * 1.04) { hors += a; return; } /* la paroi n'est pas entamée : l'outil glisse, mais le geste est compté */
        cr[k] += a; out += a; gr[k] += (por(((k % N) + .3) / N, (((k / N) | 0) + .6) / N) - .5) * .01 * (cis ? 2 : 1);
      });
      if (cis) P.usure = Math.min(1, P.usure + .012); else P.usure = Math.max(0, P.usure - .004);
      if (out > 0) P.sale = true; return { retire: out, hors: hors };
    };
    P.affuter = function () { P.usure = 0; };
    P.polir = function (x, y, eau) {
      var f = eau ? 1 : .22, bon = 0; balayer(x, y, .14, function (k, w) {
        var ii = k % N, jj = (k / N) | 0; if (ii < 1 || jj < 1 || ii > N - 2 || jj > N - 2) return;
        var m = (cr[k - 1] + cr[k + 1] + cr[k - N] + cr[k + N]) / 4; cr[k] += (m - cr[k]) * .35 * w * f; gr[k] *= 1 - .18 * w * f; lu[k] = Math.min(1, lu[k] + .06 * w * f); bon += w * f;
      });
      if (!eau) P.poussiere = Math.min(1, P.poussiere + .2); else P.poussiere = Math.max(0, P.poussiere - .05);
      P.sale = true; return bon;
    };
    function dansCuvette(f) { for (var jj = 0; jj < N; jj++) for (var ii = 0; ii < N; ii++) { var cx = (ii + .5) / N * 2 - 1, cy = (jj + .5) / N * 2 - 1; if (Math.hypot(cx, cy) < rc * .8) f(jj * N + ii); } }
    P.reste = function () { var s = 0; for (var k = 0; k < N * N; k++) { var d = h[k] - T[k]; if (d > 0 && !(T[k] === 0 && h[k] < .03)) s += d; } return bornes(s / P.exc0, 0, 1); };
    P.surcoupe = function () { var s = 0, n = 0; for (var k = 0; k < N * N; k++) if (T[k] > 0) { n++; if (h[k] < T[k] - .12) s++; } return n ? s / n : 0; };
    P.profondeur = function () { var s = 0; dansCuvette(function (k) { s += cr[k]; }); return bornes(s / nC / prof, 0, 1.4); };
    P.lustre = function () { var s = 0; dansCuvette(function (k) { s += lu[k]; }); return bornes(s / nC, 0, 1); };
    P.rugosite = function () { var s = 0; dansCuvette(function (k) { s += Math.abs(gr[k]); }); return bornes(s / nC / .03, 0, 1); };
    P.paroiOk = function () { var m = 1; for (var jj = 0; jj < N; jj++) for (var ii = 0; ii < N; ii++) { var cx = (ii + .5) / N * 2 - 1, cy = (jj + .5) / N * 2 - 1, d = Math.hypot(cx, cy); if (d > rc * 1.06 && d < rc * 1.3) m = Math.min(m, h[jj * N + ii] - cr[jj * N + ii]); } return m > .12; };
    /* rendu : une petite image éclairée, remise à l'échelle ; recalculée seulement quand la pierre a changé */
    var cv = null, cx2 = null, S = 160, img = null;
    P.dessiner = function (c, cx, cy, R, op) {
      op = op || {}; if (typeof document === 'undefined') return;
      if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = S; cx2 = cv.getContext('2d'); img = cx2.createImageData(S, S); P.sale = true; }
      if (P.sale || op.eau !== P._eau) {
        P._eau = op.eau; P.sale = false; var d = img.data, eau = op.eau || 0;
        var z = function (ii, jj) { ii = bornes(ii, 0, N - 1); jj = bornes(jj, 0, N - 1); var k = jj * N + ii; return (h[k] - cr[k]) + gr[k] * (1 - lu[k]); };
        var zb = function (fx, fy) { var i0 = Math.floor(fx), j0 = Math.floor(fy), tx = fx - i0, ty = fy - j0; return (z(i0, j0) * (1 - tx) + z(i0 + 1, j0) * tx) * (1 - ty) + (z(i0, j0 + 1) * (1 - tx) + z(i0 + 1, j0 + 1) * tx) * ty; };
        for (var py = 0; py < S; py++) for (var px = 0; px < S; px++) {
          var fx = (px + .5) / S * N - .5, fy = (py + .5) / S * N - .5, ii = Math.floor(fx), jj = Math.floor(fy), k = bornes(jj, 0, N - 1) * N + bornes(ii, 0, N - 1), o4 = (py * S + px) * 4;
          var tx = fx - ii, ty = fy - jj, i1 = bornes(ii + 1, 0, N - 1), j1 = bornes(jj + 1, 0, N - 1), i0 = bornes(ii, 0, N - 1), j0 = bornes(jj, 0, N - 1),
            hb = (h[j0 * N + i0] * (1 - tx) + h[j0 * N + i1] * tx) * (1 - ty) + (h[j1 * N + i0] * (1 - tx) + h[j1 * N + i1] * tx) * ty, al = bornes((hb - .01) / .05, 0, 1);
          if (al <= 0) { d[o4 + 3] = 0; continue; }
          var zx = zb(fx + .8, fy) - zb(fx - .8, fy), zy = zb(fx, fy + .8) - zb(fx, fy - .8), nz = .22, l = Math.sqrt(zx * zx + zy * zy + nz * nz), lum = bornes((-zx * .5 - zy * .6 + nz * .62) / l, 0, 1);
          var vx = (px + .5) / S * 2 - 1, vy = (py + .5) / S * 2 - 1, rr = Math.hypot(vx, vy), enC = cr[k] > .01, p = por((px + .5) / S, (py + .5) / S), pore = p > .83 && !lu[k] ? .55 : 1;
          var base = (enC ? 52 : 88) * (.55 + .6 * lum) * pore, br = lu[k] * (enC ? 1 : .3) * Math.pow(lum, 6) * 90;
          d[o4] = bornes(base * 1.02 + br + (eau && enC ? -10 : 0), 0, 255); d[o4 + 1] = bornes(base * 1.04 + br + (eau && enC ? 8 : 0), 0, 255); d[o4 + 2] = bornes(base * 1.14 + br + (eau && enC ? 28 : 0), 0, 255); d[o4 + 3] = (al * 255) | 0;
        }
        cx2.putImageData(img, 0, 0);
      }
      c.save(); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(cx + R * .06, cy + R * 1.02, R * 1.0, R * .16, 0, 0, PI2); c.fill();
      c.imageSmoothingEnabled = true; c.drawImage(cv, cx - R, cy - R, R * 2, R * 2); c.restore();
    };
    return P;
  }

  /* ---------- éclats qui retombent et poussière ---------- */
  function eclats() {
    var L = [], E = {};
    E.jaillir = function (x, y, n, couleur) { for (var i = 0; i < n; i++) { var a = -Math.PI * (.15 + .7 * Math.random()), v = 90 + Math.random() * 190; L.push({ k: 0, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6 + Math.random() * 3, t: 0, vie: .7 + Math.random() * .6, c: couleur || '#8b8f99', rot: Math.random() * 6 }); } if (L.length > 160) L.splice(0, L.length - 160); };
    E.poussiere = function (x, y, n) { for (var i = 0; i < n; i++) L.push({ k: 1, x: x + (Math.random() - .5) * 18, y: y, vx: (Math.random() - .5) * 26, vy: -14 - Math.random() * 26, r: 6 + Math.random() * 9, t: 0, vie: 1.1 + Math.random() * .9 }); if (L.length > 160) L.splice(0, L.length - 160); };
    E.maj = function (dt, solY) { for (var i = L.length - 1; i >= 0; i--) { var p = L[i]; p.t += dt; if (p.t >= p.vie) { L.splice(i, 1); continue; } if (p.k === 0) { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 9; if (solY != null && p.y > solY) { p.y = solY; p.vy *= -.35; p.vx *= .6; } } else { p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 8; } } };
    E.dessiner = function (c) { for (var i = 0; i < L.length; i++) { var p = L[i], a = 1 - p.t / p.vie; if (p.k === 0) { c.globalAlpha = Math.min(1, a * 1.6); c.fillStyle = p.c; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); c.restore(); } else { c.globalAlpha = a * .32; c.fillStyle = '#cfc8b8'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, PI2); c.fill(); } } c.globalAlpha = 1; };
    E.nombre = function () { return L.length; };
    return E;
  }

  /*<v2*/
  /* ====================================================================================================================
   * v2.0 : LA TAILLE DANS LA MASSE (22 décembre 2026). La pierre est un volume plein. Chaque coup y enlève un éclat, et ce qu'on
   * découvre dessous était déjà dedans : cristaux de la roche pintade, trous de la roche piquée. Calcul pur, sans image.
   * ==================================================================================================================== */
  var PHI = (1 + Math.sqrt(5)) / 2;
  function sdBoite2(x, z, w, r) { var qx = Math.abs(x) - (w - r), qz = Math.abs(z) - (w - r), ax = Math.max(qx, 0), az = Math.max(qz, 0); return Math.sqrt(ax * ax + az * az) + Math.min(Math.max(qx, qz), 0) - r; }
  function maxDoux(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; }
  function minDoux(a, b, k) { return -maxDoux(-a, -b, k); }
  function sdEllipse(x, y, z, a, b) { var k0 = Math.sqrt((x * x + z * z) / (a * a) + y * y / (b * b)), k1 = Math.sqrt((x * x + z * z) / (a * a * a * a) + y * y / (b * b * b * b)); return k1 < 1e-6 ? -Math.min(a, b) : k0 * (k0 - 1) / k1; }
  function marche(a, b, x) { var t = bornes((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function table(T, y) { if (y <= T[0][0]) return T[0][1]; for (var i = 1; i < T.length; i++) if (y <= T[i][0]) { var a = T[i - 1], b = T[i], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return T[T.length - 1][1]; }

  /* Les trois roches des tailleurs de pilon de l'île. Aspect : lithothèque de l'ENS de Lyon (échantillons REU2, REU4 et REU5), BRGM, tailleurs de Saint-André.
     « tendre » (ce que le même coup enlève) et « densite » sont des repères : aucune mesure réunionnaise n'a été trouvée. */
  var ROCHES = {
    bleue: { nom: 'Roche bleue', tendre: .78, rugueux: .55, densite: 2.9, cristaux: 0, trous: .012, trouMax: .035, preuve: 'source',
      texte: 'Basalte presque sans cristaux, gris-bleu à noir, gris clair quand on vient de le casser. Le plus dur : c\'est lui qu\'on conseille pour la cuisine de tous les jours.' },
    pintade: { nom: 'Roche pintade', tendre: 1, rugueux: .85, densite: 2.8, cristaux: .36, trous: .004, trouMax: .03, preuve: 'source',
      texte: 'Une lave du Piton des Neiges pleine de cristaux clairs de feldspath, d\'où son nom : on dirait le plumage de la pintade. On la trouve au bord des rivières.' },
    piquee: { nom: 'Roche piquée', tendre: 1.3, rugueux: 1.1, densite: 2.4, cristaux: .02, trous: .11, trouMax: .06, preuve: 'source',
      texte: 'Un basalte plein de petits trous. Il s\'abîme plus vite : on le garde pour la décoration et pour les moulins à maïs.' }
  };

  /* Les deux pilons. « cm » : combien de centimètres vaut une unité du calcul. */
  var FORMES = {
    zorey: { nom: 'Pilon à quatre zorèy', cm: 6, h: PHI * PHI / 2, demi: 1, boite: [-1.56, -.09, -1.5, 1.56, 1.62, 1.5], rC: .64, pC: .86,
      texte: 'Le pilon de cuisine : dessus carré de 12 cm de côté, corps qui se resserre vers le pied, quatre zorèy aux coins, creux rond.',
      preuve: 'Dessus de 10 à 13 cm de côté chez les tailleurs de Saint-André ; forme relevée à l\'œil sur photos ; hauteur et profondeur du creux : repères.' },
    villele: { nom: 'Grand pilon à deux zorèy', cm: 19.25, h: 40.5 / 19.25, demi: .8, boite: [-1.3, -.1, -1.16, 1.3, 2.36, 1.16], rC: .63, pC: 1.5,
      texte: 'Le grand pilon de basalte du musée de Villèle : 40,5 cm de haut, 38,5 cm de large, rond, avec un pied et deux zorèy en haut.',
      preuve: 'Mesures et description du musée de Villèle (inventaire 1989.104.1) ; profil relevé à l\'œil sur la photo du musée ; profondeur du creux : repère.' }
  };
  var PROFIL_VILLELE = [[0, .615], [.02, .63], [.17, .63], [.2, .6], [.36, .515], [.42, .51], [.9, .635], [1.4, .725], [1.8, .782], [2.11, .8]];

  /* le corps du pilon sans son creux ; « brut » : l'ébauche, sans zorèy ni entailles */
  function corps(f, x, y, z, brut) {
    var F = FORMES[f], H = F.h, t = bornes(y / H, 0, 1), d;
    if (f === 'zorey') {
      var w = .55 + .45 * Math.pow(t, .82), r = .34 - .13 * t;
      if (!brut) {
        var fx = Math.abs(x), fz = Math.abs(z), s = Math.min(fx, fz) / w, bas = marche(.3 * H, .93 * H, y), a = .37;
        var e = (s - a) / .072, ent = Math.exp(-e * e) * .2 * bas;                       /* deux entailles par face : elles détachent les zorèy */
        var plat = marche(a + .02, a - .1, s) * .035 * bas, pied = Math.exp(-Math.pow((y - .15) / .026, 2)) * .03;
        w -= ent + plat + pied;
      } else w += .03;
      d = sdBoite2(x, z, w, Math.min(r, w * .8)) * .9;
      return maxDoux(maxDoux(d, y - H - (brut ? .03 : 0), brut ? .1 : .085), -y, .03);
    }
    var R = table(PROFIL_VILLELE, y) + (brut ? .03 : 0); d = (Math.sqrt(x * x + z * z) - R) * .95; d = maxDoux(d, y - H - (brut ? .03 : 0), .05);
    var ox = Math.abs(x) - .86, oy = Math.abs(y - (H - .15)) - .15, oz = Math.abs(z) - .19, r0 = .045;       /* un bloc de chaque côté, arasé au bord */
    var o = Math.max(ox - .14 + (z * z) * .5, oy, oz); o = (o > -r0 ? Math.sqrt(Math.pow(Math.max(ox - .14 + (z * z) * .5 + r0, 0), 2) + Math.pow(Math.max(oy + r0, 0), 2) + Math.pow(Math.max(oz + r0, 0), 2)) - r0 : o);
    if (brut) o -= .05;
    return maxDoux(minDoux(d, o, .05), -y, .03);
  }
  function creux(f, x, y, z) { var F = FORMES[f], H = F.h; return sdEllipse(x, y - H - .02, z, F.rC, F.pC); }
  function cible(f, etape, x, y, z) { if (etape < 1) return corps(f, x, y, z, true); var d = corps(f, x, y, z, false); return etape < 2 ? d : maxDoux(d, -creux(f, x, y, z), .075); }

  /* bruit de valeur en volume, rapide et rejouable */
  function bruit3(graine) {
    var P = new Uint8Array(512), G = new Float32Array(256), r = rng(graine * 7919 + 13), i, j, t; for (i = 0; i < 256; i++) { P[i] = i; G[i] = r() * 2 - 1; } for (i = 255; i > 0; i--) { j = (r() * (i + 1)) | 0; t = P[i]; P[i] = P[j]; P[j] = t; } for (i = 0; i < 256; i++) P[i + 256] = P[i];
    return function (x, y, z) {
      var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z; X &= 255; Y &= 255; Z &= 255; fx = lisse(fx); fy = lisse(fy); fz = lisse(fz);
      var A = P[X] + Y, B = P[X + 1] + Y, a0 = P[A & 255] + Z, a1 = P[(A + 1) & 255] + Z, b0 = P[B & 255] + Z, b1 = P[(B + 1) & 255] + Z;
      function g(k) { return G[P[k & 255]]; }
      var x00 = g(a0) + (g(b0) - g(a0)) * fx, x10 = g(a1) + (g(b1) - g(a1)) * fx, x01 = g(a0 + 1) + (g(b0 + 1) - g(a0 + 1)) * fx, x11 = g(a1 + 1) + (g(b1 + 1) - g(a1 + 1)) * fx;
      var y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy; return y0 + (y1 - y0) * fz;
    };
  }

  /* Les outils : rayon de l'éclat (courbure de la cassure) et profondeur du coup, en unités du calcul. Repères réglés à l'œil. */
  var OUTILS = {
    degrossir: { nom: 'Dégrossir', rayon: .85, fond: .115, texte: 'Marteau et sizo à froid : de grands éclats.' },
    tailler: { nom: 'Tailler', rayon: .3, fond: .06, texte: 'Le sizo pose la forme et détache les zorèy.' },
    creuser: { nom: 'Creuser', rayon: .19, fond: .05, texte: 'Petits coups serrés : c\'est le moment le plus délicat.' },
    lisser: { nom: 'Lisser', rayon: .24, texte: 'Le grain disparaît, la pierre fonce, les cristaux ressortent.' },
    huiler: { nom: 'Huiler', rayon: .34, texte: 'Un peu d\'huile noircit le pilon.' }
  };
  var ETAPES = [
    { id: 'galet', nom: 'Le galet' }, { id: 'degrossi', nom: 'Dégrossi', outil: 'degrossir', forme: 0 }, { id: 'zorey', nom: 'Les zorèy', outil: 'tailler', forme: 1 },
    { id: 'creux', nom: 'Le creux', outil: 'creuser', forme: 2 }, { id: 'lisse', nom: 'Lissé', outil: 'lisser', forme: 2 }, { id: 'huile', nom: 'Noirci à l\'huile', outil: 'huiler', forme: 2 }
  ];

  function taille(o) {
    o = o || {}; var forme = FORMES[o.forme] ? o.forme : 'zorey', roche = ROCHES[o.roche] ? o.roche : 'pintade', F = FORMES[forme], graine = o.graine || 974;
    var c = o.maille || .032, bx = F.boite, nx = Math.ceil((bx[3] - bx[0]) / c) + 1, ny = Math.ceil((bx[4] - bx[1]) / c) + 1, nz = Math.ceil((bx[5] - bx[2]) / c) + 1, nn = nx * ny * nz, sy = nx, sz = nx * ny;
    var D = new Float32Array(nn), E = new Uint8Array(nn * 4), cibles = [], bn = bruit3(graine), r = rng(graine), protege = o.protege !== false;
    var S = { version: '2.0', nx: nx, ny: ny, nz: nz, maille: c, origine: [bx[0], bx[1], bx[2]], D: D, E: E, forme: forme, roche: roche, cm: F.cm, blocs: 16 };
    var cx = Math.ceil((nx - 1) / 16), cy = Math.ceil((ny - 1) / 16), cz = Math.ceil((nz - 1) / 16), sale = new Uint8Array(cx * cy * cz); S.cx = cx; S.cy = cy; S.cz = cz; S.sale = sale;
    var coups = 0, enleve = 0, volume0 = 0, etape = 0, fini = false, cand = null, candN = 0, depuis = 0, passe = 0, ecoute = {};
    function X(i) { return bx[0] + i * c; } function Y(j) { return bx[1] + j * c; } function Z(k) { return bx[2] + k * c; }
    function occ(d) { return d < -.5 * c ? 1 : d > .5 * c ? 0 : .5 - d / c; }

    /* le galet de rivière : une boule aplatie, usée par l'eau, assez grosse pour contenir le pilon */
    function galet() {
      var h = F.h, mx = (bx[0] + bx[3]) / 2, ax = (bx[3] - bx[0]) / 2 - .09, az = (bx[5] - bx[2]) / 2 - .08, ay = h * .5 + .17, y0 = h * .5 + .045, i, j, k, n = 0, v = 0, p = 3.1;
      for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++, n++) {
        var x = X(i) - mx, y = Y(j) - y0, z = Z(k), q = Math.pow(Math.pow(Math.abs(x) / ax, p) + Math.pow(Math.abs(y) / ay, p) + Math.pow(Math.abs(z) / az, p), 1 / p), l = Math.sqrt(x * x + y * y + z * z), d = q > 1e-4 ? l * (1 - 1 / q) : -ay;
        d += bn(x * 1.3 + 7, y * 1.3, z * 1.3) * .045 + bn(x * 3.1, y * 3.1 + 5, z * 3.1) * .014;
        d = minDoux(d, corps(forme, X(i), Y(j), z, true) - .035, .16); d = Math.max(d, -Y(j));
        D[n] = d; v += occ(d);
      }
      E.fill(0); volume0 = v; enleve = 0; coups = 0; etape = 0; fini = false; cand = null; passe = 0; r = rng(graine); sale.fill(1);
    }
    /* la forme visée, calculée une fois par étape */
    function vise(f) { if (cibles[f]) return cibles[f]; var T = new Float32Array(nn), n = 0; for (var k = 0; k < nz; k++) for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++, n++) T[n] = cible(forme, f, X(i), Y(j), Z(k)); cibles[f] = T; return T; }
    function salir(i0, i1, j0, j1, k0, k1) { for (var k = Math.max(0, (k0 - 2) >> 4); k <= Math.min(cz - 1, (k1 + 1) >> 4); k++) for (var j = Math.max(0, (j0 - 2) >> 4); j <= Math.min(cy - 1, (j1 + 1) >> 4); j++) for (var i = Math.max(0, (i0 - 2) >> 4); i <= Math.min(cx - 1, (i1 + 1) >> 4); i++) sale[(k * cy + j) * cx + i] = 1; }
    function zone(p, ray) { return [Math.max(1, Math.floor((p[0] - ray - bx[0]) / c)), Math.min(nx - 2, Math.ceil((p[0] + ray - bx[0]) / c)), Math.max(1, Math.floor((p[1] - ray - bx[1]) / c)), Math.min(ny - 2, Math.ceil((p[1] + ray - bx[1]) / c)), Math.max(1, Math.floor((p[2] - ray - bx[2]) / c)), Math.min(nz - 2, Math.ceil((p[2] + ray - bx[2]) / c))]; }

    /* Un coup. La cassure d'une roche fine est creuse et arrondie, comme une coquille : on enlève la part du bloc prise dans une grande boule posée
       juste sous la surface. Deux cassures voisines laissent entre elles une arête : c'est le dessin d'une pierre taillée. */
    function coup(p, n, R, h, T, trace) {
      var ro = ROCHES[roche], a = Math.sqrt(Math.max(0, 2 * R * h - h * h)) + 2 * c, b = zone(p, Math.min(a, R)), sX = p[0] + n[0] * (R - h), sY = p[1] + n[1] * (R - h), sZ = p[2] + n[2] * (R - h), v = 0, am = h * .34 * ro.rugueux, f1 = 1.7 / Math.max(a, .12), f2 = 11, dec = coups * 3.7;
      for (var k = b[4]; k <= b[5]; k++) { var z = Z(k), dz = z - sZ; for (var j = b[2]; j <= b[3]; j++) { var y = Y(j), dy = y - sY, m = (k * ny + j) * nx + b[0]; for (var i = b[0]; i <= b[1]; i++, m++) {
        var d0 = D[m]; if (d0 > 3 * c) continue; var x = X(i), dx = x - sX, cut = R - Math.sqrt(dx * dx + dy * dy + dz * dz); if (cut + am * 1.6 <= d0) continue;
        cut += bn(x * f1 + dec, y * f1, z * f1) * am + bn(x * f2, y * f2 + dec, z * f2) * am * .4;
        if (T && cut > T[m]) cut = T[m]; if (cut <= d0) continue;
        D[m] = cut; v += occ(d0) - occ(cut); if (cut > -2.6 * c) { var e = m * 4; E[e] = trace; E[e + 1] = 0; E[e + 2] = 0; E[e + 3] = Math.min(255, E[e + 3] + 90); }
      } } }
      if (v > 0) salir(b[0], b[1], b[2], b[3], b[4], b[5]); return v;
    }
    /* lisser : la pierre frottée perd ses arêtes (diffusion), sans jamais passer sous la forme visée */
    function frotter(p, ray, force, T, brillant) {
      var b = zone(p, ray), v = 0, L = []; for (var k = b[4]; k <= b[5]; k++) for (var j = b[2]; j <= b[3]; j++) { var m = (k * ny + j) * nx + b[0]; for (var i = b[0]; i <= b[1]; i++, m++) {
        if (Math.abs(D[m]) > 3 * c) continue; var x = X(i) - p[0], y = Y(j) - p[1], z = Z(k) - p[2], w = 1 - (x * x + y * y + z * z) / (ray * ray); if (w <= 0) continue; w *= force;
        var me = (D[m - 1] + D[m + 1] + D[m - sy] + D[m + sy] + D[m - sz] + D[m + sz]) / 6, d = D[m] + (me - D[m]) * w * .8; if (T) d += (Math.max(T[m], D[m] - .4 * c) - d) * w * .55; if (T && d > T[m] && T[m] > D[m]) d = T[m];
        L.push(m, d, w); } }
      for (var q = 0; q < L.length; q += 3) { var n = L[q]; v += occ(D[n]) - occ(L[q + 1]); D[n] = L[q + 1]; var e = n * 4; E[e + 1] = Math.max(E[e + 1], Math.min(brillant, E[e + 1] + L[q + 2] * 150)); E[e + 3] = E[e + 3] * (1 - .6 * L[q + 2]); }
      salir(b[0], b[1], b[2], b[3], b[4], b[5]); return Math.max(0, v);
    }
    function graisser(p, ray, force) { var b = zone(p, ray); for (var k = b[4]; k <= b[5]; k++) for (var j = b[2]; j <= b[3]; j++) { var m = (k * ny + j) * nx + b[0]; for (var i = b[0]; i <= b[1]; i++, m++) { if (Math.abs(D[m]) > 3 * c) continue; var x = X(i) - p[0], y = Y(j) - p[1], z = Z(k) - p[2], w = 1 - (x * x + y * y + z * z) / (ray * ray); if (w > 0) { E[m * 4 + 2] = Math.min(255, E[m * 4 + 2] + w * force * 255); E[m * 4 + 3] *= 1 - .7 * w; } } } salir(b[0], b[1], b[2], b[3], b[4], b[5]); return 0; }

    function lire(x, y, z) {   /* distance à la surface, interpolée ; négative dans la pierre */
      var fx = bornes((x - bx[0]) / c, 0, nx - 1.001), fy = bornes((y - bx[1]) / c, 0, ny - 1.001), fz = bornes((z - bx[2]) / c, 0, nz - 1.001), i = fx | 0, j = fy | 0, k = fz | 0, m = (k * ny + j) * nx + i; fx -= i; fy -= j; fz -= k;
      var a = D[m] + (D[m + 1] - D[m]) * fx, b = D[m + sy] + (D[m + sy + 1] - D[m + sy]) * fx, d = D[m + sz] + (D[m + sz + 1] - D[m + sz]) * fx, e = D[m + sz + sy] + (D[m + sz + sy + 1] - D[m + sz + sy]) * fx; a += (b - a) * fy; d += (e - d) * fy; return a + (d - a) * fz;
    }
    function normale(x, y, z, h) { h = h || c * 1.5; var a = lire(x + h, y, z) - lire(x - h, y, z), b = lire(x, y + h, z) - lire(x, y - h, z), d = lire(x, y, z + h) - lire(x, y, z - h), l = Math.sqrt(a * a + b * b + d * d) || 1; return [a / l, b / l, d / l]; }

    /* un geste, à la main ou par le tailleur : point sur la pierre, direction qui sort de la pierre */
    function geste(outil, p, n, opt) {
      opt = opt || {}; var O = OUTILS[outil]; if (!O) return null; n = n || normale(p[0], p[1], p[2], c * 3); var ro = ROCHES[roche], fo = opt.force == null ? 1 : opt.force, v = 0, f = opt.forme != null ? opt.forme : (outil === 'degrossir' ? 0 : outil === 'tailler' ? 1 : 2), T = protege ? vise(f) : null, ech = F.cm > 10 ? .8 : 1;
      if (outil === 'lisser') v = frotter(p, O.rayon * ech * (opt.large || 1), .9 * fo, protege ? T : null, opt.brillant == null ? 255 : opt.brillant); else if (outil === 'huiler') graisser(p, O.rayon * ech * 1.1, .55 * fo);
      else v = coup(p, n, (opt.rayon || O.rayon) * ech, (opt.fond || O.fond) * ech * fo * ro.tendre, T, opt.trace || (150 + (r() * 105) | 0));
      coups++; enleve += v; return { outil: outil, p: p, n: n, retire: v * c * c * c * F.cm * F.cm * F.cm };
    }

    /* Le tailleur : il cherche ce qui dépasse le plus de la forme visée et frappe là. Étape après étape. */
    function chercher(T, seuil) {   /* les points de la surface qui dépassent encore */
      cand = cand || new Int32Array(60000); candN = 0; var pas = 1; for (var k = 1; k < nz - 1; k++) for (var j = 1; j < ny - 1; j++) { var m = (k * ny + j) * nx + 1; for (var i = 1; i < nx - 1; i++, m += pas) { if (D[m] <= 0 && T[m] > seuil && (D[m - 1] > 0 || D[m + 1] > 0 || D[m - sy] > 0 || D[m + sy] > 0 || D[m - sz] > 0 || D[m + sz] > 0)) { if (candN < 60000) cand[candN++] = m; } } } depuis = 0; return candN;
    }
    function pt(m) { var k = (m / sz) | 0, q = m - k * sz, j = (q / nx) | 0; return [X(q - j * nx), Y(j), Z(k)]; }
    var pileL = null;
    function suivant() {   /* un geste du tailleur ; null quand le pilon est fini */
      if (fini) return null; var et = ETAPES[etape + 1]; if (!et) { fini = true; dire('fin'); return null; }
      if (et.outil === 'lisser' || et.outil === 'huiler') {
        if (!pileL) { pileL = []; var h = et.outil === 'huiler', a = 0, n = h ? 420 : 520, i, t, nE = h ? 0 : F.cm > 10 ? 640 : 300; for (i = 0; i < nE; i++) { a = i * PI2 / (PHI * PHI); pileL.push([Math.sin(a), 1.35 - 1.45 * (i + .5) / nE, Math.cos(a), .45 + .55 * (i + .5) / nE, 1]); } for (i = 0; i < n; i++) { a = i * PI2 / (PHI * PHI); t = (i + .5) / n; pileL.push(h ? [Math.sin(a), 1.35 - 1.45 * t, Math.cos(a), t] : [Math.sin(a), 1, Math.cos(a), Math.sqrt(t)]); } }
        var q; while ((q = pileL.shift())) {
          var P = null, Rm = F.demi * (F.cm > 10 ? 1.05 : 1.28); if (!q[4] && (et.outil === 'lisser' || q[3] < .45)) { var ra = (et.outil === 'lisser' ? q[3] : Math.sqrt(q[3] / .45)) * Rm; P = toucher([q[0] * ra, F.h + .5, q[2] * ra], [0, -1, 0]); if (P && et.outil === 'lisser' && P.p[1] < F.h - .06 && creux(forme, P.p[0], P.p[1], P.p[2]) > .12) P = null; } else { var yy = F.h * (1 - (q[3] - .45) / .55 * .97); P = toucher([q[0] * 1.6, yy, q[2] * 1.6], [-q[0], 0, -q[2]]); }
          if (P) return geste(et.outil, P.p, P.n, q[4] ? { forme: et.forme, force: F.cm > 10 ? .8 : .26, large: F.cm > 10 ? 1.35 : 1, brillant: F.cm > 10 ? 120 : 30 } : { forme: et.forme });   /* d'abord l'extérieur qu'on arrondit, puis le bord et le fond */
        }
        pileL = null; etape++; dire('etape', ETAPES[etape]); return etape >= jusque && etape < 5 ? null : suivant();
      }
      var T = vise(et.forme), O = OUTILS[et.outil], tol = et.outil === 'degrossir' ? .042 : .02;
      if (!cand || depuis > 46 || !candN) { if (chercher(T, tol) < (et.outil === 'degrossir' ? 60 : 24) || passe > 9000) { cand = null; passe = 0; etape++; dire('etape', ETAPES[etape]); return etape >= jusque && etape < 5 ? null : suivant(); } }
      depuis++; passe++; var m = -1, best = -1; for (var e = 0; e < 14; e++) { var g = cand[(r() * candN) | 0], s = T[g] + D[g]; if (D[g] <= 0 && s > best) { best = s; m = g; } } if (m < 0) { depuis = 99; return suivant(); }
      var p = pt(m), nn1 = normale(p[0], p[1], p[2], c * 3), nT = [0, 0, 0], q2 = 2; nT[0] = T[m + q2] - T[m - q2]; nT[1] = T[Math.min(nn - 1, m + sy * q2)] - T[Math.max(0, m - sy * q2)]; nT[2] = T[Math.min(nn - 1, m + sz * q2)] - T[Math.max(0, m - sz * q2)]; var l = Math.sqrt(nT[0] * nT[0] + nT[1] * nT[1] + nT[2] * nT[2]) || 1;
      var no = [nn1[0] * .55 + nT[0] / l * .45, nn1[1] * .55 + nT[1] / l * .45, nn1[2] * .55 + nT[2] / l * .45]; l = Math.sqrt(no[0] * no[0] + no[1] * no[1] + no[2] * no[2]) || 1; no = [no[0] / l, no[1] / l, no[2] / l];
      return geste(et.outil, p, no, { forme: et.forme, fond: Math.min(O.fond, Math.max(.022, best * 1.02)) });
    }
    /* où un rayon (le doigt) touche la pierre */
    function toucher(o3, d3, loin) {
      var l = Math.sqrt(d3[0] * d3[0] + d3[1] * d3[1] + d3[2] * d3[2]) || 1, dx = d3[0] / l, dy = d3[1] / l, dz = d3[2] / l, t0 = 0, t1 = loin || 1e4, a, b, q; var O3 = [o3[0], o3[1], o3[2]], V3 = [dx, dy, dz];
      for (q = 0; q < 3; q++) { var mi = bx[q] + c, ma = bx[q + 3] - c; if (Math.abs(V3[q]) < 1e-9) { if (O3[q] < mi || O3[q] > ma) return null; continue; } a = (mi - O3[q]) / V3[q]; b = (ma - O3[q]) / V3[q]; if (a > b) { var w = a; a = b; b = w; } if (a > t0) t0 = a; if (b < t1) t1 = b; } if (t0 > t1) return null;
      var pas = c * .7, av = 1; for (var t = t0; t <= t1; t += pas) { var v = lire(O3[0] + dx * t, O3[1] + dy * t, O3[2] + dz * t); if (v <= 0) { if (t > t0) t -= pas * v / (v - av); var p = [O3[0] + dx * t, O3[1] + dy * t, O3[2] + dz * t]; return { p: p, n: normale(p[0], p[1], p[2], c * 2.5), t: t }; } av = v; } return null;
    }
    function dire(nom, x) { (ecoute[nom] || []).forEach(function (f) { try { f(x); } catch (e) { /* un écouteur ne casse pas le calcul */ } }); }

    S.sur = function (nom, f) { (ecoute[nom] = ecoute[nom] || []).push(f); return S; };
    S.recommencer = function () { pileL = null; galet(); return S; };
    S.geste = geste; S.lire = lire; S.normale = normale; S.toucher = toucher; S.vise = vise;
    S.proteger = function (v) { protege = !!v; return S; };
    S.tailler = function (n) { var L = []; for (var i = 0; i < (n || 1); i++) { var g = suivant(); if (!g) break; L.push(g); } return L; };
    var jusque = 9;   // l'étape demandée par aller() : on s'arrête au bord, sans commencer la suivante
    S.aller = function (id) { var but = 0; ETAPES.forEach(function (e, i) { if (e.id === id) but = i; }); if (but < etape || fini && but < 5) S.recommencer(); var g = 0; jusque = but; while (etape < but && g++ < 40000) if (!suivant()) break; jusque = 9; return S; };
    S.volume = function () { var v = 0; for (var i = 0; i < nn; i++) v += occ(D[i]); return v * c * c * c * F.cm * F.cm * F.cm; };
    S.vol0 = function () { return volume0 * c * c * c * F.cm * F.cm * F.cm; };
    S.contenance = function () {   /* ce que le creux peut recevoir, à ras bord, en cm³ */
      var v = 0, jb = Math.round((F.h - .05 - bx[1]) / c), i, j, k; for (k = 0; k < nz; k++) for (i = 0; i < nx; i++) { if (Math.sqrt(X(i) * X(i) + Z(k) * Z(k)) > F.rC * 1.08) continue; for (j = jb; j > 0; j--) { var o1 = 1 - occ(D[(k * ny + j) * nx + i]); if (o1 <= 0) break; v += o1; } } return v * c * c * c * F.cm * F.cm * F.cm;
    };
    S.etat = function () { var en = enleve * c * c * c * F.cm * F.cm * F.cm, v0 = S.vol0(), de = ROCHES[roche].densite; return { etape: ETAPES[etape].id, vers: etape < 5 ? ETAPES[etape + 1].nom : null, nomEtape: ETAPES[etape].nom, rang: etape, fini: fini || etape === 5, coups: coups, enleve: en, volume: v0 - en, depart: v0, masse: (v0 - en) * de / 1000, masseDepart: v0 * de / 1000, roche: roche, forme: forme, protege: protege, points: nn }; };
    galet(); return S;
  }

  /* Un bloc de la pierre en triangles (surface nets) : un sommet par case traversée par la surface, posé au milieu des arêtes coupées.
     Les cases du bord sont calculées des deux côtés : deux blocs voisins ont les mêmes sommets, il n'y a pas de couture. */
  var _id = new Int32Array(18 * 18 * 18), COINS = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1], ARETES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], _v = new Float32Array(8), RAYONS = null;
  function mailler(S, bi, bj, bk) {
    var B = 16, nx = S.nx, ny = S.ny, nz = S.nz, D = S.D, E = S.E, c = S.maille, o = S.origine, sy = nx, sz = nx * ny, P = [], N = [], T = [], A = [], I = [], n = 0, i, j, k, q;
    var i0 = bi * B, j0 = bj * B, k0 = bk * B, i1 = Math.min(i0 + B, nx - 1), j1 = Math.min(j0 + B, ny - 1), k1 = Math.min(k0 + B, nz - 1), O = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
    if (!RAYONS) { RAYONS = []; for (q = 0; q < 14; q++) { var yy = 1 - (q + .5) / 14, rr = Math.sqrt(1 - yy * yy), an = q * PI2 / (PHI * PHI); RAYONS.push([Math.cos(an) * rr, yy, Math.sin(an) * rr]); } }
    _id.fill(-1);
    for (k = Math.max(0, k0 - 1); k < k1; k++) for (j = Math.max(0, j0 - 1); j < j1; j++) for (i = Math.max(0, i0 - 1); i < i1; i++) {
      var m = (k * ny + j) * nx + i, s = 0; for (q = 0; q < 8; q++) { var d = D[m + O[q]]; _v[q] = d; if (d < 0) s++; } if (s === 0 || s === 8) continue;
      var px = 0, py = 0, pz = 0, w = 0; for (q = 0; q < 24; q += 2) { var a = ARETES[q], b = ARETES[q + 1], da = _v[a], db = _v[b]; if ((da < 0) === (db < 0)) continue; var t = da / (da - db); px += COINS[a * 3] + (COINS[b * 3] - COINS[a * 3]) * t; py += COINS[a * 3 + 1] + (COINS[b * 3 + 1] - COINS[a * 3 + 1]) * t; pz += COINS[a * 3 + 2] + (COINS[b * 3 + 2] - COINS[a * 3 + 2]) * t; w++; }
      px /= w; py /= w; pz /= w; var x = o[0] + (i + px) * c, y = o[1] + (j + py) * c, z = o[2] + (k + pz) * c;
      var gx = (_v[1] - _v[0]) * (1 - py) * (1 - pz) + (_v[3] - _v[2]) * py * (1 - pz) + (_v[5] - _v[4]) * (1 - py) * pz + (_v[7] - _v[6]) * py * pz, gy = (_v[2] - _v[0]) * (1 - px) * (1 - pz) + (_v[3] - _v[1]) * px * (1 - pz) + (_v[6] - _v[4]) * (1 - px) * pz + (_v[7] - _v[5]) * px * pz, gz = (_v[4] - _v[0]) * (1 - px) * (1 - py) + (_v[5] - _v[1]) * px * (1 - py) + (_v[6] - _v[2]) * (1 - px) * py + (_v[7] - _v[3]) * px * py, l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      gx /= l; gy /= l; gz /= l; P.push(x, y, z); N.push(gx, gy, gz);
      var e0 = 0, e1 = 0, e2 = 0, e3 = 0; for (q = 0; q < 8; q++) { var e = (m + O[q]) * 4; e0 += E[e]; e1 += E[e + 1]; e2 += E[e + 2]; e3 += E[e + 3]; } T.push(e0 >> 3, e1 >> 3, e2 >> 3, e3 >> 3);
      /* lumière du ciel qui arrive là : part des directions libres, au plus loin où la pierre peut cacher */
      var tx = Math.abs(gy) < .9 ? 0 : 1, ty = Math.abs(gy) < .9 ? 1 : 0, ux = ty * gz, uy = -tx * gz, uz = tx * gy - ty * gx, ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul; var vx = gy * uz - gz * uy, vy = gz * ux - gx * uz, vz = gx * uy - gy * ux, libre = 0, tot = 0;
      for (q = 0; q < 14; q++) { var R = RAYONS[q], rx = ux * R[0] + gx * R[1] + vx * R[2], ry = uy * R[0] + gy * R[1] + vy * R[2], rz = uz * R[0] + gz * R[1] + vz * R[2], poids = R[1], ouv = 1; tot += poids; for (var h = 0; h < 5; h++) { var di = .055 + h * h * .055 + h * .04, ii = Math.round((x + gx * c * 1.2 + rx * di - o[0]) / c), jj = Math.round((y + gy * c * 1.2 + ry * di - o[1]) / c), kk = Math.round((z + gz * c * 1.2 + rz * di - o[2]) / c); if (y + ry * di < 0) { ouv = Math.min(ouv, .45); break; } if (ii < 0 || jj < 0 || kk < 0 || ii >= nx || jj >= ny || kk >= nz) break; if (D[(kk * ny + jj) * nx + ii] < 0) { ouv = h * .12; break; } } libre += ouv * poids; }
      A.push(libre / tot); _id[((k - k0 + 1) * 18 + (j - j0 + 1)) * 18 + (i - i0 + 1)] = n++;
    }
    function id(i, j, k) { return _id[((k - k0 + 1) * 18 + (j - j0 + 1)) * 18 + (i - i0 + 1)]; }
    function face(a, b, d, e, inv) { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (inv) I.push(a, d, b, a, e, d); else I.push(a, b, d, a, d, e); }
    for (k = k0; k < k1; k++) for (j = j0; j < j1; j++) for (i = i0; i < i1; i++) {
      var g = (k * ny + j) * nx + i, u = D[g] < 0; if (j && k && u !== (D[g + 1] < 0)) face(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), !u); if (i && k && u !== (D[g + sy] < 0)) face(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), !u); if (i && j && u !== (D[g + sz] < 0)) face(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), !u);
    }
    return { n: n, position: P, normale: N, etat: T, ciel: A, index: I };
  }

  /* L'intérieur de la roche : un cube qui se répète, avec ses cristaux et ses bulles à leur place. R cristal, V sa teinte, B bulle, A grain. */
  function matiere(roche, n, graine) {
    var R = ROCHES[roche] || ROCHES.pintade, N3 = n || 96, M = N3 - 1, V = new Uint8Array(N3 * N3 * N3 * 4), r = rng((graine || 974) * 31 + roche.length), i, bn = bruit3((graine || 974) + 5), q = 0, x, y, z, puis2 = (N3 & M) === 0;
    function rep(a) { return puis2 ? a & M : ((a % N3) + N3) % N3; }
    for (i = 0; i < N3 * N3 * N3; i++) { q = (r() * 256) | 0; V[i * 4 + 3] = 96 + (q >> 2); }
    /* grain : deux échelles de bruit qui se raccordent, en plus du poivre et sel */
    var g = [7, 15].map(function (k) { var G = new Float32Array(k * k * k); for (var a = 0; a < G.length; a++) G[a] = r(); return { k: k, G: G }; });
    function gr(o, x, y, z) { var k = o.k, fx = x / N3 * k, fy = y / N3 * k, fz = z / N3 * k, a = fx | 0, b = fy | 0, d = fz | 0; fx = lisse(fx - a); fy = lisse(fy - b); fz = lisse(fz - d); var a1 = (a + 1) % k, b1 = (b + 1) % k, d1 = (d + 1) % k, G = o.G; function l(p, s, t) { return p + (s - p) * t; } return l(l(l(G[(d * k + b) * k + a], G[(d * k + b) * k + a1], fx), l(G[(d * k + b1) * k + a], G[(d * k + b1) * k + a1], fx), fy), l(l(G[(d1 * k + b) * k + a], G[(d1 * k + b) * k + a1], fx), l(G[(d1 * k + b1) * k + a], G[(d1 * k + b1) * k + a1], fx), fy), fz); }
    for (z = 0, i = 3; z < N3; z++) for (y = 0; y < N3; y++) for (x = 0; x < N3; x++, i += 4) V[i] = bornes(V[i] + (gr(g[0], x, y, z) - .5) * 70 + (gr(g[1], x, y, z) - .5) * 80, 0, 255);
    /* un cristal : un bloc à facettes, orienté au hasard, plus long que large */
    function cristal(cx, cy, cz, ra, lo, teinte) {
      var F = [], k, a, b, u = [r() - .5, r() - .5, r() - .5], l = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / l, u[1] / l, u[2] / l]; for (k = 0; k < 7; k++) { a = r() * PI2; b = r() * 2 - 1; var s = Math.sqrt(1 - b * b); F.push([Math.cos(a) * s, b, Math.sin(a) * s, .78 + r() * .3]); }
      var e = Math.ceil(ra * lo) + 1; for (var dz = -e; dz <= e; dz++) for (var dy = -e; dy <= e; dy++) for (var dx = -e; dx <= e; dx++) { var h = dx * u[0] + dy * u[1] + dz * u[2], qx = dx - u[0] * h, qy = dy - u[1] * h, qz = dz - u[2] * h, hh = h / lo, d = Math.sqrt(qx * qx + qy * qy + qz * qz + hh * hh); if (d > ra * 1.05) continue; var px = qx + u[0] * hh, py = qy + u[1] * hh, pz = qz + u[2] * hh, m = d - ra; for (k = 0; k < 7; k++) m = Math.max(m, px * F[k][0] + py * F[k][1] + pz * F[k][2] - ra * F[k][3]); var c1 = bornes(.5 - m, 0, 1) * 255; if (c1 <= 0) continue; var I4 = ((rep(cz + dz) * N3 + rep(cy + dy)) * N3 + rep(cx + dx)) * 4; if (c1 > V[I4]) { V[I4] = c1; V[I4 + 1] = teinte; } }
    }
    function bulle(cx, cy, cz, ra, ap) { var e = Math.ceil(ra * 1.5) + 1, a = r() * PI2, ux = Math.cos(a), uz = Math.sin(a); for (var dz = -e; dz <= e; dz++) for (var dy = -e; dy <= e; dy++) for (var dx = -e; dx <= e; dx++) { var h = dx * ux + dz * uz, d = Math.sqrt(dx * dx + dy * dy + dz * dz - h * h + h * h / (ap * ap)) / ra, v = bornes((1.12 - d) * 2.4, 0, 1) * 255; if (v <= 0) continue; var I4 = ((rep(cz + dz) * N3 + rep(cy + dy)) * N3 + rep(cx + dx)) * 4; if (v > V[I4 + 2]) V[I4 + 2] = v; } }
    var U1 = .86, u = N3 / U1, but, fait = 0, ga = 0;                /* le cube fait 0,86 unité de côté, soit un peu plus de 5 cm de roche */
    but = R.cristaux * N3 * N3 * N3; while (fait < but && ga++ < 40000) { var t = Math.pow(r(), 3), ra = (.0085 + .04 * t) * u, lo = 1.1 + r() * 1.2; cristal((r() * N3) | 0, (r() * N3) | 0, (r() * N3) | 0, ra, lo, 20 + Math.pow(r(), .8) * 235); fait += 3.1 * ra * ra * ra * lo; }
    but = R.trous * N3 * N3 * N3; fait = 0; ga = 0; while (fait < but && ga++ < 9000) { var t2 = Math.pow(r(), 3), rb = (.009 + (R.trouMax - .009) * t2) * u; bulle((r() * N3) | 0, (r() * N3) | 0, (r() * N3) | 0, rb, 1 + r() * .7); fait += 4.2 * rb * rb * rb * 1.35; }
    return { donnees: V, cote: N3, unite: U1 };
  }

  /* ====================================================================================================================
   * v2.0, LE RENDU (three.js, WebGLRenderer). Il lit le calcul et n'y touche jamais.
   *   const V = KwFX_PIERRE.creer({ THREE, scene, taille: S, qualite: 1, outils: { marteau, sizo, kalou, galets } });   // null si ?pierre=0
   *   V.frapper(gestes) ; V.maj(dt, camera) ; V.changer(S) ; V.regler({ mouille, poussiere, debris }) ; V.poserKalou(true) ; V.etat() ; V.liberer()
   * ==================================================================================================================== */
  var TEINTES = {   /* couleurs en lumière linéaire, relevées à l'œil sur les échantillons cités dans ROCHES */
    bleue: { fond: [.046, .052, .062], cassure: [.17, .178, .19], croute: [.062, .056, .05], clair: [.2, .2, .2], fonce: [.09, .1, .1], vue: 0 },
    pintade: { fond: [.044, .045, .043], cassure: [.125, .127, .122], croute: [.085, .078, .066], clair: [.5, .49, .43], fonce: [.13, .137, .125], vue: 1 },
    piquee: { fond: [.062, .052, .048], cassure: [.17, .15, .138], croute: [.074, .056, .045], clair: [.34, .36, .2], fonce: [.13, .15, .07], vue: .8 }
  };
  var GLSL_TETE = [
    'precision highp sampler3D;', 'uniform sampler3D uTex; uniform vec3 uFond, uCassure, uCroute, uClair, uFonce; uniform float uInv, uMouille, uVue, uPas, uRel; uniform vec3 uRebond;',
    'varying vec3 vKwP; varying vec4 vKwE; varying float vKwC; varying mat3 vKwM; varying vec3 vKwN;',
    'const mat3 kwT = mat3(.782, .496, -.377, -.236, .806, .543, .573, -.336, .748);',        /* le cube est tourné : sa répétition ne s'aligne avec aucune face */
    'vec4 kwL(vec3 p) { return texture(uTex, kwT * p * uInv); }',
    'float kwH(vec3 p, vec4 e) { vec4 m = kwL(p); vec4 k = kwL(p * 3.17 + .37); float rude = mix(mix(.3, 1., e.x), .05, e.y);',
    '  return (m.a * .55 + k.a * .45) * rude + m.r * (.1 + .32 * e.x * (1. - e.y)) * uVue - smoothstep(.12, .8, m.b) * 1.7; }'
  ].join('\n');
  function materiau(THREE, tex, unite, roche, opt) {
    opt = opt || {}; var t = TEINTES[roche], u = { uTex: { value: tex }, uInv: { value: 1 / unite }, uFond: { value: new THREE.Vector3() }, uCassure: { value: new THREE.Vector3() }, uCroute: { value: new THREE.Vector3() }, uClair: { value: new THREE.Vector3() }, uFonce: { value: new THREE.Vector3() }, uMouille: opt.mouille || { value: 0 }, uVue: { value: 1 }, uPas: { value: .008 }, uRel: { value: .62 }, uRebond: opt.rebond || { value: new THREE.Vector3(.1, .055, .035) }, uEtat: { value: new THREE.Vector4(opt.etat ? opt.etat[0] : 0, opt.etat ? opt.etat[1] : 0, opt.etat ? opt.etat[2] : 0, opt.etat ? opt.etat[3] : 0) } };
    var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, metalness: 0, flatShading: !!opt.facettes });
    m.teindre = function (r) { t = TEINTES[r]; u.uFond.value.fromArray(t.fond); u.uCassure.value.fromArray(t.cassure); u.uCroute.value.fromArray(t.croute); u.uClair.value.fromArray(t.clair); u.uFonce.value.fromArray(t.fonce); u.uVue.value = t.vue; }; m.teindre(roche); m.uniformes = u;
    m.onBeforeCompile = function (s) {
      Object.keys(u).forEach(function (k) { s.uniforms[k] = u[k]; });
      s.vertexShader = (opt.fixe ? 'uniform vec4 uEtat;\n' : 'attribute vec4 etat; attribute float ciel;\n') + 'varying vec3 vKwP; varying vec4 vKwE; varying float vKwC; varying mat3 vKwM; varying vec3 vKwN;\n' + s.vertexShader;
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKwP = position' + (opt.ech ? ' * ' + opt.ech.toFixed(4) : '') + '; vKwN = normal; vKwM = normalMatrix;\n' + (opt.fixe ? ' vKwE = uEtat; vKwC = 1.;\n #ifdef USE_INSTANCING\n vKwP = position * length(instanceMatrix[0].xyz) + float(gl_InstanceID) * .371; vKwM = normalMatrix * mat3(normalize(instanceMatrix[0].xyz), normalize(instanceMatrix[1].xyz), normalize(instanceMatrix[2].xyz));\n #endif' : ' vKwE = etat; vKwC = ciel;'));
      s.fragmentShader = GLSL_TETE + '\n' + s.fragmentShader;
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', [
        '#include <color_fragment>', ' vec4 kE = vKwE; vec4 kF = kwL(vKwP * 3.17 + .37), kG = kwL(vKwP * .43 + .71), kP = kwL(vKwP * 7.3 + .19); vec4 kM = kwL(vKwP + (vec3(kF.a, kG.a, kP.a) - .5) * uPas * 1.6);',
        ' float neuf = kE.x * (1. - kE.y), grain = (kM.a + kF.a * .8 + kP.a * .9 - 1.35);', ' vec3 kC = mix(uCroute * (.75 + .6 * kG.a), mix(uFond, uCassure, neuf), smoothstep(.0, .35, kE.x + kE.y));',
        ' kC *= 1. + grain * mix(.8, .62, kE.y);', ' float mic = smoothstep(.4, .75, kF.r) * uVue * .5; kC = mix(kC, uFonce * (.7 + kF.g * 1.3), mic * mix(.5, .9, smoothstep(0., .4, kE.x + kE.y)));', ' float cri = smoothstep(.26, .7, kM.r) * uVue * mix(mix(.34, .82, smoothstep(0., .4, kE.x)), 1., kE.y);',
        ' vec3 kX = mix(uFonce, uClair, kM.g) * (.62 + .5 * kF.a + .34 * kP.a) * (1. - .3 * smoothstep(.35, .8, kF.r)); kC = mix(kC, kX, cri * (.8 + .2 * kP.a));',
        ' float coupe = neuf * smoothstep(.42, .7, kF.a * .6 + kG.a * .5); kC = mix(kC, vec3(.36, .355, .34), coupe * .3 + kE.w * .16 * (1. - kE.y));',      /* le grain écrasé par l\'outil blanchit */
        ' float bul = smoothstep(.16, .7, kM.b); kC *= 1. - .78 * bul;', ' float eauL = uMouille * kE.y; kC *= mix(1., .62, eauL); kC *= mix(vec3(1.), vec3(.42, .4, .385), kE.z);', ' diffuseColor.rgb = kC;'].join('\n'));
      s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(mix(mix(.8, .97, kE.x), mix(.6, .2, uMouille), kE.y) + (kP.a - .5) * .35 - .12 * cri * kE.y, .1, 1.); roughnessFactor = mix(roughnessFactor, mix(.62, .4, kE.y) + (kP.a - .5) * .25, kE.z) + bul * .2;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', opt.leger ? '#include <normal_fragment_maps>' : [
        '#include <normal_fragment_maps>', ' { float e = uPas, h0 = kwH(vKwP, kE); vec3 g = vec3(kwH(vKwP + vec3(e, 0., 0.), kE) - h0, kwH(vKwP + vec3(0., e, 0.), kE) - h0, kwH(vKwP + vec3(0., 0., e), kE) - h0) * uRel; vec3 nO = normalize(vKwN); g -= nO * dot(g, nO); normal = normalize(normal - vKwM * g); }'].join('\n'));
      s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n { float kA = vKwC * (1. - .5 * bul); vec3 kI = reflectedLight.indirectDiffuse; kI = mix(vec3(dot(kI, vec3(.3, .5, .2))), kI, .5) + diffuseColor.rgb * uRebond * (.62 - .5 * normalize(vKwN).y); reflectedLight.indirectDiffuse = kI * kA; reflectedLight.indirectSpecular *= clamp(kA * 1.15 - .1, 0., 1.); reflectedLight.directDiffuse *= .72 + .28 * smoothstep(0., .5, kA); }');
    };
    m.customProgramCacheKey = function () { return 'kw-pierre-2-' + (opt.fixe ? 1 : 0) + (opt.leger ? 1 : 0) + (opt.facettes ? 1 : 0) + (opt.ech || 0); };
    return m;
  }

  function creer(o) {
    o = o || {}; var THREE = o.THREE, scene = o.scene, S = o.taille; try { if (/[?&]pierre=0(&|$)/.test(global.location && global.location.search || '')) return null; } catch (e) { /* hors navigateur */ }
    if (!THREE || !scene || !S || typeof document === 'undefined') return null;
    var q = o.qualite == null ? 1 : o.qualite, G = new THREE.Group(); G.name = 'kw-pierre'; scene.add(G); var ech = 6 / S.cm, mouille = { value: 0 }, rebond = { value: new THREE.Vector3(.1, .055, .035) }, coteTex = [64, 96, 128][q] || 96;
    var tex = null, mat = null, matF = null, matG = null, blocs = [], file = [], calme = 0, temps = 0, dernier = null, tris = 0, sommets = 0;
    function texture(roche) {
      var M = matiere(roche, coteTex, S.graine || 974), t = new THREE.Data3DTexture(M.donnees, M.cote, M.cote, M.cote); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return { t: t, unite: M.unite };
    }
    function monterMatiere() { if (tex) tex.t.dispose(); tex = texture(S.roche); if (!mat) { mat = materiau(THREE, tex.t, tex.unite, S.roche, { mouille: mouille, rebond: rebond, leger: q === 0 }); matF = materiau(THREE, tex.t, tex.unite, S.roche, { fixe: true, rebond: rebond, etat: [.9, 0, 0, .25], facettes: true, leger: true }); matG = materiau(THREE, tex.t, tex.unite, S.roche, { fixe: true, rebond: rebond, etat: [0, .3, 0, 0], leger: q === 0 }); } [mat, matF, matG].forEach(function (m) { m.uniformes.uTex.value = tex.t; m.uniformes.uInv.value = 1 / (tex.unite * ech); m.uniformes.uPas.value = .008 * ech; m.teindre(m === matG ? 'bleue' : S.roche); if (m === matG) m.uniformes.uVue.value = TEINTES[S.roche].vue * .3; }); }

    monterMatiere();

    /* la pierre, bloc par bloc : seuls les blocs touchés par un coup sont refaits */
    function vider() { blocs.forEach(function (b) { if (b) { G.remove(b); b.geometry.dispose(); } }); blocs = []; file = []; }
    function refaire(n) {
      var i = n % S.cx, j = ((n / S.cx) | 0) % S.cy, k = (n / (S.cx * S.cy)) | 0, M = mailler(S, i, j, k), b = blocs[n]; S.sale[n] = 0;
      if (!M.index.length) { if (b) { G.remove(b); b.geometry.dispose(); blocs[n] = null; } return; }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M.position), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(M.normale), 3)); g.setAttribute('etat', new THREE.BufferAttribute(new Uint8Array(M.etat), 4, true)); g.setAttribute('ciel', new THREE.BufferAttribute(new Float32Array(M.ciel), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(M.index), 1));
      if (b) { b.geometry.dispose(); b.geometry = g; } else { b = new THREE.Mesh(g, mat); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; G.add(b); blocs[n] = b; } b.kwN = M.n; b.kwT = M.index.length / 3;
    }
    function tout() { for (var n = 0; n < S.sale.length; n++) refaire(n); file = []; }

    /* éclats : autant de pierre au sol que de pierre enlevée (à la louche), poussière qui retombe */
    var NE = [160, 420, 700][q] || 420, geoE = new THREE.IcosahedronGeometry(1, 1), pe = geoE.attributes.position, rE = rng(77); for (var i = 0; i < pe.count; i++) { var ex = pe.getX(i), ey = pe.getY(i), ez = pe.getZ(i), cl = Math.sin(ex * 5.1 + ez * 3.3) * .16 + Math.sin(ez * 6.7 - ex * 2.1) * .12; pe.setXYZ(i, ex * (1.1 + cl), ey * .3 - .22 * (ex * ex + ez * ez) + .1, ez * (.8 - cl)); } geoE.computeVertexNormals();
    var eclatsM = new THREE.InstancedMesh(geoE, matF, NE); eclatsM.castShadow = eclatsM.receiveShadow = true; eclatsM.frustumCulled = false; eclatsM.userData.kwAllege = false;   /* le dessin de la pierre suit le numéro de l'éclat */
    G.add(eclatsM); var L = [], curseur = 0, M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), V3 = new THREE.Vector3(), E3 = new THREE.Vector3(), EU = new THREE.Euler(), debris = true;
    for (i = 0; i < NE; i++) { L.push({ vie: 0 }); eclatsM.setMatrixAt(i, M4.makeScale(0, 0, 0)); }
    function ecrire(n) { var e = L[n]; QT.setFromEuler(EU.set(e.a, e.b, e.c)); eclatsM.setMatrixAt(n, M4.compose(V3.set(e.x, e.y, e.z), QT, E3.set(e.s, e.s, e.s))); }
    function lancer(p, n, t, pose) { var k = curseur; curseur = (curseur + 1) % NE; var e = L[k], v = 2.2 + rE() * 3.4; e.s = t * (.6 + rE() * .8); e.x = p[0]; e.y = p[1]; e.z = p[2]; e.vx = n[0] * v + (rE() - .5) * 2.4; e.vy = Math.max(.4, n[1] * v + 1.2 + rE() * 2.2); e.vz = n[2] * v + (rE() - .5) * 2.4; e.a = rE() * 6; e.b = rE() * 6; e.c = rE() * 6; e.w = 5 + rE() * 12; e.vie = 1; if (pose) { var a = rE() * PI2, d = 1.05 + Math.pow(rE(), 1.7) * 2.6; e.x = Math.cos(a) * d * 1.25; e.z = Math.sin(a) * d; e.y = e.s * .16; e.a = (rE() - .5) * .5; e.c = (rE() - .5) * .5; e.vie = 0; } ecrire(k); }
    function bouger(dt) { var vu = 0; for (var k = 0; k < NE; k++) { var e = L[k]; if (!e.vie) continue; vu++; e.vy -= 16 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.a += e.w * dt; e.c += e.w * .7 * dt; var bas = e.s * .16; if (e.y < bas) { e.y = bas; if (Math.abs(e.vy) < 1.1) { e.vie = 0; e.a = (rE() - .5) * .5; e.c = (rE() - .5) * .5; } else { e.vy *= -.28; e.vx *= .5; e.vz *= .5; e.w *= .5; } } ecrire(k); } if (vu) eclatsM.instanceMatrix.needsUpdate = true; return vu; }
    /* poussière : des bouffées sans état, tout se calcule dans le shader à partir de l'heure de départ */
    var NP = [60, 140, 200][q] || 140, gp = new THREE.BufferGeometry(), aP = new Float32Array(NP * 3), aV = new Float32Array(NP * 4), cp = 0, gd = gp; for (i = 0; i < NP; i++) aV[i * 4 + 3] = -99; gp.setAttribute('position', new THREE.BufferAttribute(aP, 3)); gp.setAttribute('depart', new THREE.BufferAttribute(aV, 4));
    var matP = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, h: { value: 700 }, c: { value: new THREE.Vector3(1.1, 1.05, .98) }, e: { value: ech > .9 ? 1 : .8 } }, vertexShader: 'attribute vec4 depart; uniform float t, h, e; varying float vA; void main() { float a = (t - depart.w) / 1.5; vec3 p = position + depart.xyz * (1. - exp(-a * 2.6)) * .42; p.y += .1 * a - .1 * a * a; vA = a < 0. || a > 1. ? 0. : (1. - a) * (1. - a) * smoothstep(0., .06, a); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = vA <= 0. ? 0. : (.12 + .5 * sqrt(max(a, 0.))) * e * h / -q.z; }', fragmentShader: 'varying float vA; uniform vec3 c; void main() { vec2 p = gl_PointCoord - .5; float d = 1. - smoothstep(.05, .5, length(p)); gl_FragColor = vec4(c, d * d * vA * .2); }' });
    var nuage = new THREE.Points(gp, matP); nuage.frustumCulled = false; nuage.renderOrder = 5; G.add(nuage);
    function bouffee(p, n, f) { var k = cp; cp = (cp + 1) % NP; aP[k * 3] = p[0]; aP[k * 3 + 1] = p[1]; aP[k * 3 + 2] = p[2]; aV[k * 4] = n[0] + (rE() - .5) * .8; aV[k * 4 + 1] = Math.max(.1, n[1]) + rE() * .5; aV[k * 4 + 2] = n[2] + (rE() - .5) * .8; aV[k * 4 + 3] = temps - rE() * .05 * f; gp.attributes.position.needsUpdate = gp.attributes.depart.needsUpdate = true; }

    /* les outils modelés dans Blender : le sizo se pose sur le point frappé, le marteau tape sur sa tête */
    var OU = o.outils || {}, gO = new THREE.Group(), sizo = OU.sizo || null, marteau = OU.marteau || null, kalou = null, vus = 0, phase = 0, U = new THREE.Vector3(0, 1, 0), UV = new THREE.Vector3(0, 1, 0), PV = new THREE.Vector3(), CT = new THREE.Vector3(), QA = new THREE.Quaternion(), MB = new THREE.Matrix4(), LS = PHI * PHI * .8; gO.visible = false; G.add(gO);
    if (sizo) { sizo.traverse(function (x) { if (x.isMesh) x.castShadow = true; }); gO.add(sizo); } if (marteau) { marteau.traverse(function (x) { if (x.isMesh) x.castShadow = true; }); gO.add(marteau); }
    if (OU.kalou) { kalou = OU.kalou; kalou.traverse(function (x) { if (x.isMesh) { x.material = matG; x.castShadow = x.receiveShadow = true; } }); G.add(kalou); } var kalouPose = false;
    var galets = []; (OU.galets || []).forEach(function (g) { g.traverse(function (x) { if (x.isMesh) { x.material = matG; x.castShadow = x.receiveShadow = true; } }); G.add(g); galets.push(g); });
    function rangerKalou() { if (!kalou) return; kalou.scale.setScalar(ech); if (kalouPose && S.cm < 10) { var an = .62; kalou.rotation.set(0, 0, 0); kalou.quaternion.setFromAxisAngle(new THREE.Vector3(-.5, 0, -.866).normalize(), an); kalou.position.set(.02, S.h0 || 1.34, 0); var d = new THREE.Vector3(0, 1, 0).applyQuaternion(kalou.quaternion); kalou.position.set(d.x * .28, FORMES[S.forme].h - FORMES[S.forme].pC + .42 + .62 * d.y, d.z * .28); } else { kalou.rotation.set(Math.PI / 2, 0, .9); var lx = S.cm < 10 ? 2.3 : 1.75; kalou.position.set(lx, .36 * ech, -1.3); } }

    function frapper(gestes) {   /* ce que la taille vient de faire : éclats, poussière, outils */
      if (!gestes || !gestes.length) return; var g = null, k; for (k = 0; k < gestes.length; k++) { g = gestes[k]; if (g.retire > 0 && g.outil !== 'lisser' && g.outil !== 'huiler') { var v = g.retire / (S.cm * S.cm * S.cm), nb = Math.min(gestes.length > 6 ? 1 : 4, 1 + (v * 260 | 0)); if (debris && (gestes.length < 8 || k % 3 === 0)) for (var a = 0; a < nb; a++) lancer(g.p, g.n, Math.min(.17, .03 + Math.pow(v / nb, 1 / 3) * .55) * (S.cm > 10 ? .8 : 1)); if (k < 5) bouffee(g.p, g.n, 1); } }
      dernier = g; calme = 0; if (g.outil !== 'lisser' && g.outil !== 'huiler') { vus = 1.1; if (gestes.length < 4) phase = 0; } else vus = 0;
    }
    function outils(dt, camera) {
      vus -= dt; gO.visible = vus > 0 && !!dernier && !!sizo; if (!gO.visible) return; var g = dernier; phase += dt * 8.5; U.fromArray(g.n); CT.set(0, 1, 0); U.multiplyScalar(.75).addScaledVector(CT, .42); if (camera) { CT.setFromMatrixColumn(camera.matrixWorld, 0); U.addScaledVector(CT, .3); } U.normalize(); var f = 1 - Math.exp(-dt * 22); UV.lerp(U, f).normalize(); CT.fromArray(g.p); if (PV.distanceTo(CT) > 1.4) PV.copy(CT); else PV.lerp(CT, f);
      QA.setFromUnitVectors(CT.set(0, 1, 0), UV); sizo.scale.setScalar(ech); sizo.quaternion.copy(QA); sizo.position.copy(PV);
      if (marteau) { var lev = Math.abs(Math.sin(phase)) * .9 * ech; CT.set(1, 0, 0); if (camera) CT.setFromMatrixColumn(camera.matrixWorld, 0); CT.addScaledVector(UV, -CT.dot(UV)).normalize(); E3.crossVectors(CT, UV).normalize(); MB.makeBasis(CT, UV, E3); marteau.quaternion.setFromRotationMatrix(MB); marteau.scale.setScalar(ech); marteau.position.copy(PV).addScaledVector(UV, LS * ech + lev); QA.setFromAxisAngle(E3, lev * .32 / ech); marteau.quaternion.premultiply(QA); }
    }
    function semer() {   /* le tas d'éclats d'une étape déjà faite ; la poussière en l'air est effacée */
      for (var u = 0; u < NP; u++) aV[u * 4 + 3] = -99; gp.attributes.depart.needsUpdate = true;
      for (var k = 0; k < NE; k++) { L[k].vie = 0; eclatsM.setMatrixAt(k, M4.makeScale(0, 0, 0)); } curseur = 0; rE = rng(77); var e = S.etat(), n = debris ? Math.min(NE * .8, e.enleve / (S.cm * S.cm * S.cm) * 62) | 0 : 0; for (k = 0; k < n; k++) lancer([0, 0, 0], [0, 1, 0], .022 + Math.pow(rE(), 3.2) * .15, true); eclatsM.instanceMatrix.needsUpdate = true;
    }

    tout(); semer(); rangerKalou();
    var V = {
      version: '2.0', groupe: G, materiauGalet: function () { return matG; },
      frapper: frapper,
      maj: function (dt, camera) {
        dt = dt || 0; temps += dt; matP.uniforms.t.value = temps; var n, fait = 0, t0 = (global.performance || Date).now(), sales = 0; for (n = 0; n < S.sale.length; n++) if (S.sale[n]) { sales++; if (fait < 3 || (global.performance || Date).now() - t0 < 7) { refaire(n); fait++; } }
        /* la lumière du ciel dépend de la pierre d'à côté : une fois au calme, on refait le tour des blocs, un par image */
        if (sales) { calme = 0; file = []; } else { calme += dt; if (calme > .5 && !file.length && !file.faite) { for (n = 0; n < blocs.length; n++) if (blocs[n]) file.push(n); file.faite = true; } if (file.length) { var fa = file.faite; refaire(file.pop()); file.faite = fa; } }
        bouger(Math.min(dt, .04)); outils(dt, camera); return V;
      },
      actualiser: function () { vus = 0; dernier = null; gO.visible = false; tout(); semer(); rangerKalou(); return V; },
      changer: function (S2) { var autre = S2.roche !== S.roche || S2.cm !== S.cm; S = S2; ech = 6 / S.cm; vider(); if (autre) monterMatiere(); tout(); semer(); rangerKalou(); dernier = null; vus = 0; gO.visible = false; return V; },
      poserKalou: function (v) { kalouPose = !!v; rangerKalou(); return V; },
      regler: function (r) { r = r || {}; if (r.mouille != null) mouille.value = bornes(r.mouille, 0, 1); if (r.poussiere) matP.uniforms.c.value.fromArray(r.poussiere); if (r.rebond) rebond.value.fromArray(r.rebond); if (r.hauteurEcran) matP.uniforms.h.value = r.hauteurEcran; if (r.debris != null) { debris = !!r.debris; semer(); } return V; },
      outilsVus: function (v) { vus = v ? 1 : 0; return V; },
      etat: function () { tris = sommets = 0; var n = 0; blocs.forEach(function (b) { if (b) { n++; tris += b.kwT; sommets += b.kwN; } }); return { version: '2.0', actif: true, qualite: q, blocs: n, triangles: tris, sommets: sommets, texture: coteTex, eclats: L.filter(function (e) { return e.s; }).length, kalou: kalouPose, outils: gO.visible }; },
      liberer: function () { vider(); scene.remove(G); geoE.dispose(); eclatsM.dispose(); gp.dispose(); matP.dispose(); tex.t.dispose(); mat.dispose(); matF.dispose(); matG.dispose(); }
    };
    return V;
  }
  /*v2>*/

  var SAVOIR = {
    sujet: 'pierre : tailler un pilon péi dans un galet', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-pierre.js',
    resume: 'Tailler dans la masse : la pierre est un volume plein, chaque coup enlève un éclat creux comme une coquille et découvre l\'intérieur de la roche. Six étapes, du galet de rivière au pilon noirci à l\'huile : dégrossir, sortir les zorèy, creuser, lisser, huiler. Trois roches de l\'île (bleue, pintade, piquée), deux pilons (cuisine à quatre zorèy, grand pilon du musée de Villèle), éclats, poussière, outils faits dans Blender. La v1.0 (bloc, piece, eclats) reste pour les vues de dessus.',
    sources: ['Musée historique de Villèle, pilon de basalte, inventaire 1989.104.1 : 40,5 cm de haut, 38,5 cm de diamètre, parois épaisses, fond arrondi, deux oreilles', 'e-974.com, « Le tailleur de pilon » : ros blé de la rivière, marteau et sizo à froid, corps conique à sections carrées, zorèy aux quatre angles, creusement au centre, extérieur arrondi et fond lissé ; le kalou ne se travaille pas, on le cherche sur le rivage', 'Réunion La 1ère, Josian Robert, tailleur de pilon à la Plaine-des-Cafres : pierres de la rivière de l\'Entre-Deux, huile pour noircir', 'LINFO.re et France Télévisions, Julien et Emmanuel Banor, Ravine Creuse, Saint-André : galets choisis en rivière ou au bord de l\'océan, un bon galet se reconnaît au son', 'Réunion Saveurs, « Pilon Réunion et son kalou » : roche bleue (dure, tous les jours), pintade (taches blanches), piquée (petites cavités, s\'abîme) ; rincer, piler du riz et du gros sel', 'BRGM, rapport 14 MG 09, annexe 5 : basalte bleu gris clair en cassure, roche pintade à cristaux de feldspath', 'Lithothèque de l\'ENS de Lyon, échantillons REU2, REU4 et REU5 de La Réunion (aspect des roches)', 'Pour la v1.0 seulement : Squitieri A., Eitam D. (2016), Journal of Lithic Studies 3(3), doi:10.2218/jls.v3i3.1681, expérience faite hors de l\'île'],
    types: [
      { id: 'taille', nom: 'Pierre pleine', regle: 'Un volume plein, un coup à la fois. S.tailler(n) fait travailler le tailleur, S.geste() suit le doigt. Avec « protege », l\'outil s\'arrête à la forme du pilon.' },
      { id: 'creer', nom: 'Rendu 3D', regle: 'WebGLRenderer. Seuls les blocs touchés sont refaits. Les cristaux et les trous sont dans la masse : ils ne glissent pas quand on taille.' },
      { id: 'matiere', nom: 'Intérieur de la roche', regle: 'Un cube qui se répète, avec cristaux et bulles à leur vraie taille. Il est tourné pour que la répétition ne se voie pas sur une face plane.' },
      { id: 'bloc', nom: 'Bloc à fendre (v1)', regle: 'Une fissure traverse le bloc ; le coin se pose sur la fissure, puis la masse frappe au rythme.' },
      { id: 'piece', nom: 'Pierre vue de dessus (v1)', regle: 'Grille de matière : piquetage, creusement, polissage, sans three.js.' },
      { id: 'eclats', nom: 'Éclats et poussière (v1)', regle: 'Les éclats retombent et rebondissent un peu ; la poussière monte et s\'efface.' }
    ],
    regles: [
      'À La Réunion, le pilon est le bol et le kalou est ce qui écrase. Ne pas les inverser, et ne jamais montrer un mortier d\'un autre pays.',
      'Le kalou ne se taille pas : c\'est un galet plutôt cylindrique, choisi au bord de l\'eau.',
      'Une pierre se choisit à l\'oreille : un bon galet se reconnaît au son.',
      'L\'ordre des gestes : dégrossir, sortir les zorèy, creuser le centre à petits coups, arrondir l\'extérieur et lisser le fond, puis noircir à l\'huile.',
      'Ce qu\'on découvre en taillant était déjà dans la pierre : cristaux et trous se calculent en volume, jamais sur la surface.',
      'Pas de minuteur ni de punition : par défaut l\'outil s\'arrête à la forme visée, la pierre ne se rate pas.',
      'Le calcul se teste sous Node avant de toucher au rendu : la pierre enlevée plus la pierre qui reste redonne le galet de départ.',
      'Régler la lumière avec un soleil bien plus fort que le ciel : sinon une roche grise vire au bleu.',
      'Avec KwFX Chaîne : une petite scène de quelques unités demande biaisNormal d\'environ 0,012 et un rayon d\'ombre de 6 à 7.'
    ],
    pieges: [
      'Poids, force des coups, tendreté de chaque roche et profondeur du creux sont des repères : à faire relire par un tailleur de pilon de l\'île.',
      'Des pilons vendus à La Réunion viennent d\'ailleurs : vérifier l\'origine d\'une photo avant de la prendre pour modèle.',
      'La graine change le galet, pas le pilon : la forme visée est la même.',
      'Rien n\'est mesuré sur iPhone ou iPad ; rendu vérifié dans Chromium seulement.'
    ]
  };

  var API = { version: VERSION, bloc: bloc, piece: piece, eclats: eclats, taille: taille, creer: creer, mailler: mailler, matiere: matiere, roches: ROCHES, formes: FORMES, outils: OUTILS, etapes: ETAPES, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, bruit: bruit };
  global.KwFX_PIERRE = API;
  if (global.KwFX) global.KwFX.pierre = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
