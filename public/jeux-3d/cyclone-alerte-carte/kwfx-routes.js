/*!
 * KwRoutes : routes réelles pour les jeux Kwélafé (savoir à reprendre dans les prochains jeux)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Construit un graphe routier à partir des tracés OpenStreetMap de l'archive KwWorld (rd : [classe, [[x,y],...]], coordonnées en km),
 * cherche le plus court chemin (Dijkstra), et planifie des COUPURES réalistes à La Réunion :
 *   - « houle » : tronçons du littoral submergés quand la mer monte ;
 *   - « crue »  : radiers et ponts qui traversent une rivière, impraticables quand elle gonfle.
 * Une coupure est annoncée avant d'être active (avertissement), puis les équipes en route recalculent leur trajet.
 *
 *   const R = KwRoutes.creer({ rd, rv, coast }, { lieux: [[nom,x,y],...] });
 *   const arbre = R.arbre(xCible, yCible);              // plus courts chemins vers la cible (mis en cache)
 *   const it = R.itineraire(arbre, xDepart, yDepart);  // { pts, len, aretes, fin } ou null si aucune route
 *   R.planifier(rnd, { tMin, tMax, avance });          // choisit les zones de coupure
 *   R.maj(t) -> [{ type: 'avert' | 'ferme', zone }]    // à appeler à chaque pas de jeu
 *   R.version                                          // change quand une route est coupée (invalider les itinéraires)
 *   R.itineraireCoupe(it, dist)                        // vrai si la suite du trajet passe par une route coupée
 *   R.polylignes(zone)                                 // tracés à dessiner
 * Aucune dépendance. Toutes les distances sont en km du jeu.
 */
(function (global) {
  'use strict';

  function Tas() { this.a = []; }
  Tas.prototype.push = function (k, v) {
    var a = this.a, i = a.length; a.push([k, v]);
    while (i > 0) { var p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; }
  };
  Tas.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last; var i = 0, n = a.length;
      for (;;) { var l = 2 * i + 1, r = l + 1, m = i;
        if (l < n && a[l][0] < a[m][0]) m = l; if (r < n && a[r][0] < a[m][0]) m = r;
        if (m === i) break; var t = a[m]; a[m] = a[i]; a[i] = t; i = m; }
    }
    return top;
  };

  function dSeg(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function croise(ax, ay, bx, by, cx, cy, dx, dy) {
    var d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    var d3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), d4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    return (d1 * d2 < 0) && (d3 * d4 < 0);
  }

  function creer(data, opt) {
    opt = opt || {};
    var PAS = opt.pas || 0.05, KC = opt.kmCote || 1.6;
    var rd = data.rd || [], rv = data.rv || [], coast = data.coast || [];
    var nodes = [], idx = new Map(), adj = [], edges = [];
    function noeud(x, y) {
      var k = Math.round(x / PAS) + ',' + Math.round(y / PAS), i = idx.get(k);
      if (i === undefined) { i = nodes.length; nodes.push([Math.round(x / PAS) * PAS, Math.round(y / PAS) * PAS]); adj.push([]); idx.set(k, i); }
      return i;
    }
    /* grille des rivières pour repérer les radiers */
    var G = 2, rg = new Map();
    function kcell(x, y) { return Math.floor(x / G) + ',' + Math.floor(y / G); }
    rv.forEach(function (pl, ri) { for (var i = 0; i + 1 < pl.length; i++) {
      var a = pl[i], b = pl[i + 1], x0 = Math.floor(Math.min(a[0], b[0]) / G), x1 = Math.floor(Math.max(a[0], b[0]) / G), y0 = Math.floor(Math.min(a[1], b[1]) / G), y1 = Math.floor(Math.max(a[1], b[1]) / G);
      for (var cx = x0; cx <= x1; cx++) for (var cy = y0; cy <= y1; cy++) { var k = cx + ',' + cy; if (!rg.has(k)) rg.set(k, []); rg.get(k).push([a[0], a[1], b[0], b[1]]); } } });
    function traverseRiviere(a, b) {
      var x0 = Math.floor(Math.min(a[0], b[0]) / G), x1 = Math.floor(Math.max(a[0], b[0]) / G), y0 = Math.floor(Math.min(a[1], b[1]) / G), y1 = Math.floor(Math.max(a[1], b[1]) / G);
      for (var cx = x0; cx <= x1; cx++) for (var cy = y0; cy <= y1; cy++) { var l = rg.get(cx + ',' + cy); if (!l) continue;
        for (var j = 0; j < l.length; j++) if (croise(a[0], a[1], b[0], b[1], l[j][0], l[j][1], l[j][2], l[j][3])) return true; }
      return false;
    }
    function dCote(x, y) { var d = 1e9; for (var i = 0; i < coast.length; i++) { var a = coast[i], b = coast[(i + 1) % coast.length]; d = Math.min(d, dSeg(x, y, a[0], a[1], b[0], b[1])); } return d; }

    var emap = new Map();
    rd.forEach(function (r) { var cls = r[0], pl = r[1];
      for (var i = 0; i + 1 < pl.length; i++) {
        var a = pl[i], b = pl[i + 1], ia = noeud(a[0], a[1]), ib = noeud(b[0], b[1]); if (ia === ib) continue;
        var key = ia < ib ? ia + '-' + ib : ib + '-' + ia, e = emap.get(key);
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (!e) { e = { id: edges.length, a: ia, b: ib, w: Math.hypot(a[0] - b[0], a[1] - b[1]) || PAS, cls: cls, mx: mx, my: my, cote: dCote(mx, my) < KC, radier: false, cut: 0 }; edges.push(e); emap.set(key, e); adj[ia].push(e); adj[ib].push(e); }
        else if (cls > e.cls) e.cls = cls;
        if (traverseRiviere(a, b)) e.radier = true;
      } });

    /* plus grande composante connexe */
    var comp = new Int32Array(nodes.length).fill(-1), tailles = [];
    for (var s = 0; s < nodes.length; s++) { if (comp[s] >= 0) continue; var st = [s], n = 0; comp[s] = tailles.length;
      while (st.length) { var u = st.pop(); n++; var L = adj[u]; for (var q = 0; q < L.length; q++) { var v = L[q].a === u ? L[q].b : L[q].a; if (comp[v] < 0) { comp[v] = tailles.length; st.push(v); } } }
      tailles.push(n); }
    var grand = 0; tailles.forEach(function (t, i) { if (t > tailles[grand]) grand = i; });

    /* grille des nœuds de la grande composante, pour trouver le plus proche */
    var NG = 2, ng = new Map();
    nodes.forEach(function (p, i) { if (comp[i] !== grand) return; var k = Math.floor(p[0] / NG) + ',' + Math.floor(p[1] / NG); if (!ng.has(k)) ng.set(k, []); ng.get(k).push(i); });
    function proche(x, y) {
      var cx = Math.floor(x / NG), cy = Math.floor(y / NG), best = -1, bd = 1e9;
      for (var r = 0; r < 40; r++) {
        for (var gx = cx - r; gx <= cx + r; gx++) for (var gy = cy - r; gy <= cy + r; gy++) {
          if (Math.max(Math.abs(gx - cx), Math.abs(gy - cy)) !== r) continue; var l = ng.get(gx + ',' + gy); if (!l) continue;
          for (var i = 0; i < l.length; i++) { var p = nodes[l[i]], d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = l[i]; } } }
        if (best >= 0 && bd < r * NG) break;
      }
      return best;
    }

    var R = { version: 0, noeuds: nodes, aretes: edges, zones: [], proche: proche, nbNoeuds: nodes.length, nbAretes: edges.length, composante: tailles[grand] };
    var cache = new Map();
    R.arbre = function (x, y) {
      var ck = Math.round(x * 20) + ',' + Math.round(y * 20), c = cache.get(ck);
      if (c && c.v === R.version) return c;
      var src = proche(x, y), dist = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), pe = new Int32Array(nodes.length).fill(-1);
      var h = new Tas(); dist[src] = 0; h.push(0, src);
      while (h.a.length) { var it = h.pop(), d = it[0], u = it[1]; if (d > dist[u]) continue;
        var L = adj[u]; for (var i = 0; i < L.length; i++) { var e = L[i]; if (e.cut > 0) continue; var v = e.a === u ? e.b : e.a, nd = d + e.w; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pe[v] = e.id; h.push(nd, v); } } }
      c = { v: R.version, src: src, dist: dist, prev: prev, pe: pe, x: x, y: y }; cache.set(ck, c); return c;
    };
    /* chemin d'un point quelconque jusqu'à la cible de l'arbre : départ → route → cible (les bouts hors route sont en ligne droite) */
    R.itineraire = function (arbre, x, y) {
      var s = proche(x, y); if (s < 0 || arbre.dist[s] === Infinity) return null;
      var pts = [[x, y]], ar = [], u = s, cum = [0], len = 0;
      function ajoute(px, py, eid) { var l = pts[pts.length - 1]; len += Math.hypot(px - l[0], py - l[1]); pts.push([px, py]); cum.push(len); ar.push(eid); }
      ajoute(nodes[s][0], nodes[s][1], -1);
      while (u !== arbre.src) { var v = arbre.prev[u]; ajoute(nodes[v][0], nodes[v][1], arbre.pe[u]); u = v; }
      ajoute(arbre.x, arbre.y, -1);
      return { pts: pts, cum: cum, len: len, aretes: ar };
    };
    R.pointA = function (it, d) {
      if (d <= 0) return it.pts[0]; if (d >= it.len) return it.pts[it.pts.length - 1];
      var lo = 0, hi = it.cum.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (it.cum[m] <= d) lo = m; else hi = m; }
      var f = (d - it.cum[lo]) / ((it.cum[hi] - it.cum[lo]) || 1), a = it.pts[lo], b = it.pts[hi]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    R.itineraireCoupe = function (it, d) { for (var i = 0; i < it.aretes.length; i++) { var id = it.aretes[i]; if (id >= 0 && edges[id].cut > 0 && it.cum[i + 1] > d) return true; } return false; };

    /* ---------- coupures ---------- */
    function nomLieu(x, y) { var L = opt.lieux || [], b = '', bd = 1e9; L.forEach(function (l) { var d = Math.hypot(l[1] - x, l[2] - y); if (d < bd) { bd = d; b = l[0]; } }); return b; }
    R.planifier = function (rnd, o) {
      o = o || {}; var tMin = o.tMin || 50, tMax = o.tMax || 90, avance = o.avance || 10;
      R.zones.forEach(function (z) { z.edges.forEach(function (id) { if (z.actif) edges[id].cut = Math.max(0, edges[id].cut - 1); }); });
      R.zones = []; R.version++;
      function melange(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
      function connexe() { /* part des nœuds de la grande composante encore reliés quand les routes prévues sont coupées */
        var start = -1; for (var i = 0; i < nodes.length; i++) if (comp[i] === grand) { start = i; break; }
        var vu = new Uint8Array(nodes.length), st = [start], n = 0; vu[start] = 1;
        while (st.length) { var u = st.pop(); n++; var L = adj[u]; for (var q = 0; q < L.length; q++) { var e = L[q]; if (e.cut > 0) continue; var v = e.a === u ? e.b : e.a; if (!vu[v]) { vu[v] = 1; st.push(v); } } }
        return n / tailles[grand];
      }
      var essais = [];
      function choisir(cands, n, sep, rayon, filtre, type, etiquette, icone) {
        var pris = [], cible = R.zones.length + n;
        melange(cands.slice()).forEach(function (e) {
          if (pris.length >= n) return; if (comp[e.a] !== grand) return;
          for (var i = 0; i < pris.length; i++) if (Math.hypot(pris[i].mx - e.mx, pris[i].my - e.my) < sep) return;
          var ids = edges.filter(function (q) { return filtre(q) && Math.hypot(q.mx - e.mx, q.my - e.my) < rayon; }).map(function (q) { return q.id; });
          ids.forEach(function (id) { edges[id].cut++; });
          if (connexe() < (o.garde || 0.985)) { ids.forEach(function (id) { edges[id].cut--; }); return; }   /* ne jamais isoler une grande partie de l'île */
          essais.push(ids); pris.push(e);
          R.zones.push({ id: R.zones.length, type: type, label: etiquette + ' · ' + (nomLieu(e.mx, e.my) || 'île'), icone: icone, cx: e.mx, cy: e.my, edges: ids, t0: 0, tAvert: 0, actif: false, averti: false });
        });
      }
      var houleC = edges.filter(function (e) { return e.cote && e.cls === 1; }); if (houleC.length < 8) houleC = edges.filter(function (e) { return e.cote; });
      choisir(houleC, (o.nbHoule!==undefined?o.nbHoule:3), 24, 2.2, function (e) { return e.cote && e.cls === 1; }, 'houle', 'Littoral submergé', '🌊');
      choisir(edges.filter(function (e) { return e.radier; }), (o.nbCrue!==undefined?o.nbCrue:4), 12, 2, function (e) { return e.radier; }, 'crue', 'Radier en crue', '💧');
      essais.forEach(function (ids) { ids.forEach(function (id) { edges[id].cut--; }); });
      var ts = []; for (var i = 0; i < R.zones.length; i++) ts.push(tMin + (tMax - tMin) * (i + rnd() * .6) / Math.max(1, R.zones.length));
      melange(ts); R.zones.forEach(function (z, i) { z.t0 = ts[i]; z.tAvert = ts[i] - avance; });
      return R.zones;
    };
    R.maj = function (t) {
      var ev = [];
      R.zones.forEach(function (z) {
        if (!z.averti && t >= z.tAvert) { z.averti = true; ev.push({ type: 'avert', zone: z }); }
        if (!z.actif && t >= z.t0) { z.actif = true; z.edges.forEach(function (id) { edges[id].cut++; }); R.version++; ev.push({ type: 'ferme', zone: z }); }
      });
      return ev;
    };
    R.polylignes = function (z) { return z.edges.map(function (id) { var e = edges[id]; return [nodes[e.a], nodes[e.b]]; }); };
    return R;
  }

  global.KwRoutes = { creer: creer, version: '1.0' };
})(typeof window !== 'undefined' ? window : globalThis);
