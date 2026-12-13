/*!
 * KwFX Pierre v1.0 « Casser, tailler, creuser, polir la roche » (12 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Compétence née du jeu « Le pilon de lave » : fabriquer un mortier (un « pilon ») dans un bloc de basalte, comme on le faisait
 * à la main. Gestes repris d'une expérience publiée : Squitieri et Eitam (2016), « An experimental approach to ground stone tool
 * manufacture », Journal of Lithic Studies 3(3) : choix d'un galet de basalte, piquetage grossier puis fin avec un outil de basalte,
 * creusement de la cuvette avec un outil à pointe de ciseau (il s'ébrèche), piquetage fin pour retirer les arêtes, polissage avec
 * de l'eau et de la poudre de basalte. Chiffres de cette expérience (un seul sculpteur, un basalte vésiculaire) : cuvette de 7,5 cm
 * de diamètre et 3 cm de profondeur, environ 1 h 45 de travail, environ 7 800 coups par heure. Ce sont des ordres de grandeur,
 * pas des règles pour La Réunion. Le geste « casser avec des coins » et le « culottage au riz » sont des savoir-faire courants
 * de la taille de pierre et de la cuisine, à faire relire par un tailleur de pierre réunionnais avant tout usage scolaire.
 *
 *   const P = KwFX_PIERRE;
 *   const b = P.bloc({ graine: 7, durete: .5 });      // roche à casser : contour, fissure (b.fissure.a, .d), dureté
 *   b.distanceFissure(x, y)                            // distance du coin à la fissure, dans le repère du bloc (rayon = 1)
 *   b.alignement(x, y, tol)                            // 0 à 1 : coin bien posé sur la fissure ?
 *   b.frapper(qualite, alignement)                     // un coup de masse : { energie, casse, bonne }  (qualite 0 à 1 : le rythme)
 *   b.coupsPrevus()                                    // nombre de coups d'un joueur régulier
 *   const p = P.piece({ graine, taille });             // la pierre à tailler : grille de matière, cible ronde, cuvette
 *   p.piqueter(x, y, rayon, force)                     // dégrossir : retire de la matière (repère du bloc, rayon 1)
 *   p.creuser(x, y, outil)                             // « pointe » ou « ciseau » : { retire, hors } ; le ciseau s'use (p.usure)
 *   p.affuter()                                        // retourner l'outil : l'usure revient à 0
 *   p.polir(x, y, eau)                                 // lisse et fait briller ; sans eau l'effet est faible et la poussière monte
 *   p.reste(), p.surcoupe(), p.profondeur(), p.lustre(), p.paroiOk()     // mesures de 0 à 1
 *   p.dessiner(ctx, cx, cy, R, { eau })                // vue de dessus éclairée, mise en cache tant que rien ne change
 *   const e = P.eclats(); e.jaillir(x, y, n, couleur); e.poussiere(x, y, n); e.maj(dt, solY); e.dessiner(ctx)   // éclats qui retombent, poussière
 *   P.regles(), P.savoir                               // ce que iakwfx doit respecter avant de tailler de la pierre
 *
 * Non Stable : calcul vérifié sous node (tests/kwfx-pierre.test.cjs), rendu vérifié dans Chromium (rendu logiciel). Rien n'est mesuré
 * sur iPhone ou iPad. Aucune image copiée : la roche est fabriquée par code (bruit, éclairage, pores).
 */
(function (global) {
  'use strict';
  if (global.KwFX_PIERRE) return;
  var VERSION = '1.0', N = 48, PI2 = Math.PI * 2, ECH = 2.2;   /* grille N x N sur le carré [-1,1]^2 (ECH sert au rendu) */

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

  var SAVOIR = {
    sujet: 'pierre : casser, tailler, creuser, polir', version: VERSION, date: '2026-12-12', moduleNom: 'kwelafe-fx-pierre.js',
    resume: 'Fabriquer un mortier dans un bloc de basalte : choisir la roche (on l\'écoute), la fendre avec un coin et une masse, dégrossir par piquetage, creuser la cuvette avec un outil à pointe de ciseau qui s\'use, polir avec de l\'eau et de la poudre de roche, culotter au riz. Grille de matière, éclairage par code, éclats qui retombent, poussière.',
    sources: ['Squitieri A., Eitam D. (2016), An experimental approach to ground stone tool manufacture, Journal of Lithic Studies 3(3), 553-564, doi:10.2218/jls.v3i3.1681', 'ONISEP, fiche métier tailleur de pierre (massette, gouge, poinçon ; patience et minutie)', 'Greenweez, conseil d\'entretien : culotter un mortier de pierre neuf en broyant quelques grains de riz'],
    types: [
      { id: 'bloc', nom: 'Bloc à casser', regle: 'Une fissure traverse le bloc ; le coin se pose sur la fissure, puis la masse frappe au rythme. Coin mal posé = cassure de biais, pierre plus petite.' },
      { id: 'piece', nom: 'Pierre à tailler', regle: 'Grille de matière : piquetage grossier et fin, creusement, polissage. Le ciseau creuse vite mais s\'ébrèche : retourner l\'outil. Ne pas percer la paroi.' },
      { id: 'eclats', nom: 'Éclats et poussière', regle: 'Les éclats retombent et rebondissent un peu ; la poussière monte et s\'efface. Plus de poussière à sec : l\'eau la retient.' }
    ],
    regles: [
      'Une pierre se choisit à l\'oreille : un son clair est une roche saine, un son mat annonce une fissure ou trop de pores.',
      'Pas de minuteur, pas de punition dure : un coup raté rebondit, la pierre ne « meurt » pas devant le joueur.',
      'Le ciseau creuse vite et s\'use : le joueur doit retourner l\'outil, ce qui rend le geste réel et laisse le choix.',
      'Poncer à sec lève de la poussière et ne polit presque pas : l\'eau (et la poudre de roche) est le geste juste.',
      'Les durées et les chiffres de l\'expérience sont des ordres de grandeur d\'un seul sculpteur ; ne pas les présenter comme une règle pour La Réunion.',
      'Le rendu est mis en cache : ne le recalculer que si la pierre a changé.'
    ],
    pieges: [
      'Le basalte de l\'expérience est vésiculaire (poreux) ; la pierre de La Réunion varie : faire relire par un tailleur de pierre réunionnais.',
      'Ne pas promettre qu\'un mortier de jeu « marche » : aucune mesure sur iPhone ou iPad, rendu vérifié dans Chromium seulement.',
      'Les grains de riz du culottage sont un conseil d\'entretien courant, pas une étape de fabrication de l\'expérience citée.'
    ]
  };

  var API = { version: VERSION, bloc: bloc, piece: piece, eclats: eclats, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR, bruit: bruit };
  global.KwFX_PIERRE = API;
  if (global.KwFX) global.KwFX.pierre = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
