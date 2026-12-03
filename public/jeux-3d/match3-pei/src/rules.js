/* Règles du Match-3 Péi : plateau, matchs, pouvoirs, obstacles, gravité, objectifs.
   Module pur (aucun accès au navigateur) : il se teste en Node et sert au rendu.
   La logique ne dépend ni de l'audio ni de l'affichage. Elle produit une liste d'étapes
   (steps) que l'affichage rejoue ensuite avec ses animations.

   Modèle :
   - board.p[i] = pièce { id, t, s } ou null.  t = type de fruit (null pour le prisme),
     s = pouvoir (fusee_h, fusee_v, volcan, eclair, prisme) ou null.
   - board.o[i] = obstacle { k, hp } ou null.
   - i = ligne * colonnes + colonne (l'ordre des indices est l'ordre ligne puis colonne). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var Rng = M.Rng || (typeof require !== 'undefined' ? require('./rng.js').Rng : null);

  var BLOQUEURS = { roche: 1, cagette: 1 };   // occupent la case, pas de pièce, pas d'échange
  var COUVRANTS = { liane: 1, caisse_lagon: 1 }; // recouvrent une pièce fixe
  var POUVOIRS = ['fusee_h', 'fusee_v', 'volcan', 'eclair', 'prisme'];
  var VERSION_REGLES = 1;

  /* ---------- plateau ---------- */
  function makeBoard(rows, cols) {
    var n = rows * cols;
    return { rows: rows, cols: cols, p: new Array(n).fill(null), o: new Array(n).fill(null) };
  }
  function cloneBoard(b) {
    var n = b.p.length, p = new Array(n), o = new Array(n);
    for (var i = 0; i < n; i++) {
      var q = b.p[i], k = b.o[i];
      p[i] = q ? { id: q.id, t: q.t, s: q.s } : null;
      o[i] = k ? { k: k.k, hp: k.hp } : null;
    }
    return { rows: b.rows, cols: b.cols, p: p, o: o };
  }
  function rowOf(b, i) { return Math.floor(i / b.cols); }
  function colOf(b, i) { return i % b.cols; }
  function voisins(b, i) {
    var r = rowOf(b, i), c = colOf(b, i), a = [];
    if (r > 0) a.push(i - b.cols);
    if (c > 0) a.push(i - 1);
    if (c < b.cols - 1) a.push(i + 1);
    if (r < b.rows - 1) a.push(i + b.cols);
    return a;
  }
  function estBloqueur(b, i) { var o = b.o[i]; return !!(o && BLOQUEURS[o.k]); }
  function estCouvert(b, i) { var o = b.o[i]; return !!(o && COUVRANTS[o.k]); }
  // Case fixe pour la gravité : bloqueur ou pièce recouverte.
  function estFixe(b, i) { return estBloqueur(b, i) || estCouvert(b, i); }
  function normale(p) { return !!(p && p.t != null && !p.s); }
  // Une case peut être échangée si elle porte une pièce, sans roche/cagette, liane ni cadenas.
  function echangeable(b, i) {
    if (!b.p[i]) return false;
    var o = b.o[i];
    return !(o && (BLOQUEURS[o.k] || o.k === 'liane' || o.k === 'cadenas'));
  }
  function adjacentes(b, a, c) {
    if (a === c || a < 0 || c < 0 || a >= b.p.length || c >= b.p.length) return false;
    return Math.abs(rowOf(b, a) - rowOf(b, c)) + Math.abs(colOf(b, a) - colOf(b, c)) === 1;
  }

  /* ---------- détection des matchs ---------- */
  // Motifs : lignes de 3+ et carrés 2x2 de pièces normales identiques.
  function motifs(b) {
    var R = b.rows, C = b.cols, out = [], r, c, l, i;
    for (r = 0; r < R; r++) {
      c = 0;
      while (c < C) {
        var p = b.p[r * C + c], t = normale(p) ? p.t : null; l = 1;
        if (t != null) while (c + l < C && normale(b.p[r * C + c + l]) && b.p[r * C + c + l].t === t) l++;
        if (t != null && l >= 3) { var cells = []; for (i = 0; i < l; i++) cells.push(r * C + c + i); out.push({ dir: 'h', t: t, cells: cells }); }
        c += l;
      }
    }
    for (c = 0; c < C; c++) {
      r = 0;
      while (r < R) {
        var q = b.p[r * C + c], tt = normale(q) ? q.t : null; l = 1;
        if (tt != null) while (r + l < R && normale(b.p[(r + l) * C + c]) && b.p[(r + l) * C + c].t === tt) l++;
        if (tt != null && l >= 3) { var cv = []; for (i = 0; i < l; i++) cv.push((r + i) * C + c); out.push({ dir: 'v', t: tt, cells: cv }); }
        r += l;
      }
    }
    for (r = 0; r < R - 1; r++) for (c = 0; c < C - 1; c++) {
      var a = b.p[r * C + c];
      if (!normale(a)) continue;
      var d = b.p[r * C + c + 1], e = b.p[(r + 1) * C + c], f = b.p[(r + 1) * C + c + 1];
      if (normale(d) && normale(e) && normale(f) && d.t === a.t && e.t === a.t && f.t === a.t)
        out.push({ dir: 'sq', t: a.t, cells: [r * C + c, r * C + c + 1, (r + 1) * C + c, (r + 1) * C + c + 1] });
    }
    return out;
  }

  // Un match implique-t-il la case i ? (test local, rapide : sert aux coups légaux)
  function matchEn(b, i) {
    var R = b.rows, C = b.cols, p = b.p[i];
    if (!normale(p)) return false;
    var r = rowOf(b, i), c = colOf(b, i), t = p.t, n, k, q;
    n = 1; k = c - 1; while (k >= 0 && (q = b.p[r * C + k]) && normale(q) && q.t === t) { n++; k--; }
    k = c + 1; while (k < C && (q = b.p[r * C + k]) && normale(q) && q.t === t) { n++; k++; }
    if (n >= 3) return true;
    n = 1; k = r - 1; while (k >= 0 && (q = b.p[k * C + c]) && normale(q) && q.t === t) { n++; k--; }
    k = r + 1; while (k < R && (q = b.p[k * C + c]) && normale(q) && q.t === t) { n++; k++; }
    if (n >= 3) return true;
    for (var dr = -1; dr <= 0; dr++) for (var dc = -1; dc <= 0; dc++) {
      var r0 = r + dr, c0 = c + dc;
      if (r0 < 0 || c0 < 0 || r0 + 1 >= R || c0 + 1 >= C) continue;
      var a = b.p[r0 * C + c0], d = b.p[r0 * C + c0 + 1], e = b.p[(r0 + 1) * C + c0], f = b.p[(r0 + 1) * C + c0 + 1];
      if (normale(a) && normale(d) && normale(e) && normale(f) && a.t === t && d.t === t && e.t === t && f.t === t) return true;
    }
    return false;
  }

  // Regroupe les motifs qui partagent au moins une case ; les zones indépendantes restent séparées.
  // hint = { dest, autre } : cases du mouvement pour ancrer le pouvoir.
  function trouverGroupes(b, hint) {
    var pats = motifs(b);
    if (!pats.length) return [];
    var parent = pats.map(function (_, i) { return i; });
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(x, y) { x = find(x); y = find(y); if (x !== y) parent[Math.max(x, y)] = Math.min(x, y); }
    var owner = {};
    pats.forEach(function (pt, i) { pt.cells.forEach(function (cell) { if (owner[cell] == null) owner[cell] = i; else union(owner[cell], i); }); });
    var map = {};
    pats.forEach(function (pt, i) { var g = find(i); (map[g] = map[g] || []).push(pt); });
    var groupes = Object.keys(map).map(function (k) {
      var list = map[k], seen = {}, cells = [];
      list.forEach(function (pt) { pt.cells.forEach(function (cell) { if (!seen[cell]) { seen[cell] = 1; cells.push(cell); } }); });
      cells.sort(function (x, y) { return x - y; });
      var t = list[0].t, has5 = false, has4h = false, has4v = false, hasSq = false, tl = false, hs = [], vs = [];
      list.forEach(function (pt) {
        if (pt.dir === 'sq') hasSq = true;
        else {
          if (pt.cells.length >= 5) has5 = true;
          if (pt.cells.length === 4) { if (pt.dir === 'h') has4h = true; else has4v = true; }
          (pt.dir === 'h' ? hs : vs).push(pt);
        }
      });
      hs.forEach(function (h) { vs.forEach(function (v) { if (h.cells.some(function (x) { return v.cells.indexOf(x) >= 0; })) tl = true; }); });
      // Priorité locale : prisme > bombe volcan > fusée > éclair > match de 3
      var kind = has5 ? 'prisme' : tl ? 'volcan' : (has4h || has4v) ? (has4h ? 'fusee_h' : 'fusee_v') : hasSq ? 'eclair' : 'match3';
      return { type: t, cells: cells, kind: kind, anchor: null };
    });
    groupes.sort(function (a, c) { return a.cells[0] - c.cells[0]; });
    groupes.forEach(function (g) {
      if (g.kind === 'match3') return;
      var cand = g.cells.filter(function (i) { return !estCouvert(b, i); });
      if (!cand.length) { g.kind = 'match3'; return; } // aucun point d'ancrage libre : pas de pouvoir
      var a = null;
      if (hint) {
        if (hint.dest != null && cand.indexOf(hint.dest) >= 0) a = hint.dest;
        else if (hint.autre != null && cand.indexOf(hint.autre) >= 0) a = hint.autre;
      }
      g.anchor = a != null ? a : cand[0]; // ordre ligne-colonne
    });
    return groupes;
  }

  /* ---------- coups légaux ---------- */
  function coupsLegaux(b) {
    var out = [], R = b.rows, C = b.cols, r, c;
    function essai(a, d) {
      if (!echangeable(b, a) || !echangeable(b, d)) return;
      var pa = b.p[a], pd = b.p[d];
      if (pa.s || pd.s) { out.push({ a: a, b: d, kind: 'pouvoir' }); return; }
      b.p[a] = pd; b.p[d] = pa;
      var ok = matchEn(b, a) || matchEn(b, d);
      b.p[a] = pa; b.p[d] = pd;
      if (ok) out.push({ a: a, b: d, kind: 'match' });
    }
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      var i = r * C + c;
      if (c + 1 < C) essai(i, i + 1);
      if (r + 1 < R) essai(i, i + C);
    }
    return out;
  }

  /* ---------- état de partie ---------- */
  function tirer(state) { return state.pool[state.rng.int(state.pool.length)]; }

  // Remplit les cases libres sans créer de match (ligne de 3 ni carré 2x2) ; renvoie false si impossible.
  function remplirSansMatch(state, cases) {
    var b = state.board, C = b.cols;
    for (var n = 0; n < cases.length; n++) {
      var i = cases[n], ok = false;
      var ordre = state.pool.slice(); state.rng.shuffle(ordre);
      for (var k = 0; k < ordre.length && !ok; k++) {
        b.p[i] = { id: b.p[i] ? b.p[i].id : state.nextId++, t: ordre[k], s: null };
        if (!matchEn(b, i)) ok = true;
      }
      if (!ok) return false;
    }
    return true;
  }

  function objectifsVides(level) {
    var prog = { collected: {}, obstaclesCleared: 0 };
    (level.pool || []).forEach(function (t) { prog.collected[t] = 0; });
    return prog;
  }

  // Crée une partie. Grille initiale sans match, avec au moins un coup légal, déterministe par graine.
  function creerPartie(level, opts) {
    opts = opts || {};
    var seed = opts.seed != null ? opts.seed : level.seed;
    var rng = new Rng(seed);
    var prog = objectifsVides(level);
    var state = {
      version: VERSION_REGLES, levelId: level.id, seed: seed, pool: level.pool.slice(), objectives: level.objectives.map(function (o) { return { type: o.type, piece: o.piece || null, count: o.count }; }),
      rng: rng, nextId: 1, movesLeft: level.moves, movesTotal: level.moves, score: 0,
      collected: prog.collected, obstaclesCleared: 0, obstaclesTotal: level.obstacles.length,
      board: null, status: 'playing', shuffles: 0, flags: {}
    };
    var tentative = 0, ok = false;
    while (!ok && tentative < 200) {
      tentative++;
      var b = makeBoard(level.rows, level.cols);
      level.obstacles.forEach(function (o) { b.o[o.row * level.cols + o.col] = { k: o.type, hp: o.hp }; });
      state.board = b; state.nextId = 1;
      var cases = [];
      for (var i = 0; i < b.p.length; i++) if (!estBloqueur(b, i)) cases.push(i);
      if (!remplirSansMatch(state, cases)) continue;
      if (motifs(b).length) continue;
      if (!coupsLegaux(b).length) continue;
      ok = true;
    }
    if (!ok) { state.status = 'insoluble'; state.flags.insoluble = true; }
    state.initialAttempts = tentative;
    return state;
  }

  function cloneState(s) {
    return {
      version: s.version, levelId: s.levelId, seed: s.seed, pool: s.pool.slice(), objectives: s.objectives.map(function (o) { return { type: o.type, piece: o.piece, count: o.count }; }),
      rng: s.rng.clone(), nextId: s.nextId, movesLeft: s.movesLeft, movesTotal: s.movesTotal, score: s.score,
      collected: Object.assign({}, s.collected), obstaclesCleared: s.obstaclesCleared, obstaclesTotal: s.obstaclesTotal,
      board: cloneBoard(s.board), status: s.status, shuffles: s.shuffles, flags: Object.assign({}, s.flags)
    };
  }

  /* ---------- objectifs ---------- */
  function progression(state) {
    return state.objectives.map(function (o) {
      var v = o.type === 'collect' ? (state.collected[o.piece] || 0) : state.obstaclesCleared;
      return { type: o.type, piece: o.piece, count: o.count, value: Math.min(o.count, v), done: v >= o.count };
    });
  }
  function victoire(state) { return progression(state).every(function (p) { return p.done; }); }
  function objectifNonAtteint(state, t) {
    return state.objectives.some(function (o) { return o.type === 'collect' && o.piece === t && (state.collected[t] || 0) < o.count; });
  }

  /* ---------- zones des pouvoirs ---------- */
  function zoneLigne(b, r) { var a = []; for (var c = 0; c < b.cols; c++) a.push(r * b.cols + c); return a; }
  function zoneColonne(b, c) { var a = []; for (var r = 0; r < b.rows; r++) a.push(r * b.cols + c); return a; }
  function zoneRayon(b, i, k) {
    var r0 = rowOf(b, i), c0 = colOf(b, i), a = [];
    for (var r = r0 - k; r <= r0 + k; r++) for (var c = c0 - k; c <= c0 + k; c++)
      if (r >= 0 && c >= 0 && r < b.rows && c < b.cols) a.push(r * b.cols + c);
    return a;
  }
  function typeLePlusFrequent(state) {
    var cnt = {};
    state.board.p.forEach(function (p) { if (normale(p)) cnt[p.t] = (cnt[p.t] || 0) + 1; });
    var best = null, bn = 0;
    state.pool.forEach(function (t) { if ((cnt[t] || 0) > bn) { bn = cnt[t]; best = t; } }); // égalité : ordre du pool
    return best;
  }
  // Choisit n cibles distinctes pour l'éclair : obstacles d'abord, puis pièces d'objectif, départage par la graine.
  function ciblesEclair(state, n, exclure) {
    var b = state.board, cands = [];
    for (var i = 0; i < b.p.length; i++) {
      if (exclure[i]) continue;
      var p = b.p[i], o = b.o[i];
      if (!p && !o) continue;
      var sc = 0;
      if (o) sc += state.objectives.some(function (x) { return x.type === 'clear_obstacles'; }) ? 120 : 60;
      if (p && p.t != null && objectifNonAtteint(state, p.t) && !(o && COUVRANTS[o.k])) sc += 50;
      cands.push({ i: i, sc: sc, tie: state.rng.next() });
    }
    cands.sort(function (x, y) { return y.sc - x.sc || x.tie - y.tie || x.i - y.i; });
    return cands.slice(0, n).map(function (x) { return x.i; }).sort(function (x, y) { return x - y; });
  }

  function zoneSimple(state, idx, p, partnerType, exclure) {
    var b = state.board;
    switch (p.s) {
      case 'fusee_h': return zoneLigne(b, rowOf(b, idx));
      case 'fusee_v': return zoneColonne(b, colOf(b, idx));
      case 'volcan': return zoneRayon(b, idx, 1);
      case 'eclair': return ciblesEclair(state, 3, exclure);
      case 'prisme': {
        var t = partnerType != null ? partnerType : typeLePlusFrequent(state), a = [];
        if (t == null) return a;
        b.p.forEach(function (q, i) { if (normale(q) && q.t === t) a.push(i); });
        return a;
      }
    }
    return [];
  }

  /* ---------- une vague de résolution ---------- */
  // spec : { groups, activate:[{idx, partner}], fusion:{a,b,dest}, direct:[idx] }
  function appliquerVague(state, spec, index) {
    var b = state.board, hit = {}, clear = {}, protege = {}, activated = {}, queue = [], activations = [], creations = [];
    var groupesRec = [];

    function frapper(i) { // une case est touchée par un match ou un pouvoir
      if (hit[i]) return;
      if (!b.p[i] && !b.o[i]) return;
      hit[i] = 1;
      if (estBloqueur(b, i)) return;
      if (estCouvert(b, i)) { protege[i] = 1; return; }
      if (b.p[i]) { clear[i] = 1; queue.push(i); }
    }
    function marquerActif(p) { activated[p.id] = 1; }
    function activer(i, partnerType) {
      var p = b.p[i]; if (!p || !p.s || activated[p.id]) return;
      marquerActif(p);
      var excl = {}; Object.keys(hit).forEach(function (k) { excl[k] = 1; }); excl[i] = 1;
      var zone = zoneSimple(state, i, p, partnerType, excl);
      var z = zone.filter(function (k) { return b.p[k] || b.o[k]; });
      activations.push({ idx: i, power: p.s, zone: z.slice(), id: p.id });
      frapper(i);
      z.forEach(frapper);
    }

    // 1. matchs
    (spec.groups || []).forEach(function (g) {
      groupesRec.push({ kind: g.kind, type: g.type, cells: g.cells.slice(), anchor: g.anchor });
      g.cells.forEach(function (i) {
        hit[i] = 1;
        if (estCouvert(b, i)) { protege[i] = 1; return; }
        if (g.anchor === i && g.kind !== 'match3') return; // devient pouvoir
        if (b.p[i]) { clear[i] = 1; }
      });
      if (g.kind !== 'match3') creations.push({ idx: g.anchor, special: g.kind, type: g.type });
    });
    // 2. fusion de deux pouvoirs (échange)
    if (spec.fusion) {
      var fa = spec.fusion.a, fb = spec.fusion.b, dest = spec.fusion.dest;
      var pa = b.p[fa], pb = b.p[fb], sa = pa.s, sb = pb.s;
      var fam = function (s) { return s === 'fusee_h' || s === 'fusee_v' ? 'fusee' : s; };
      var A = fam(sa), B = fam(sb), paire = [A, B].sort().join('+');
      marquerActif(pa); marquerActif(pb);
      var zone = [], excl2 = {}; excl2[fa] = 1; excl2[fb] = 1;
      if (paire === 'prisme+prisme') {
        for (var q = 0; q < b.p.length; q++) if (b.p[q] || b.o[q]) zone.push(q);
      } else if (A === 'prisme' || B === 'prisme') {
        var autre = A === 'prisme' ? sb : sa, tp = typeLePlusFrequent(state);
        var nouveau = fam(autre) === 'fusee' ? 'fusee' : autre;
        if (tp != null) b.p.forEach(function (x, i) {
          if (!normale(x) || x.t !== tp || estCouvert(b, i)) return;
          x.s = nouveau === 'fusee' ? (i % 2 === 0 ? 'fusee_h' : 'fusee_v') : nouveau;
          zone.push(i);
        });
      } else if (paire === 'fusee+fusee') {
        zone = zoneLigne(b, rowOf(b, dest)).concat(zoneColonne(b, colOf(b, dest)));
      } else if (paire === 'fusee+volcan') {
        var rr = rowOf(b, dest), cc = colOf(b, dest);
        for (var d = -1; d <= 1; d++) {
          if (rr + d >= 0 && rr + d < b.rows) zone = zone.concat(zoneLigne(b, rr + d));
          if (cc + d >= 0 && cc + d < b.cols) zone = zone.concat(zoneColonne(b, cc + d));
        }
      } else if (paire === 'volcan+volcan') {
        zone = zoneRayon(b, dest, 2);
      } else if (paire === 'eclair+eclair') {
        zone = ciblesEclair(state, 6, excl2);
      } else if (A === 'eclair' || B === 'eclair') { // éclair + fusée ou volcan
        var autrePouv = A === 'eclair' ? pb : pa, cible = ciblesEclair(state, 1, excl2);
        if (cible.length) {
          var ci = cible[0];
          zone = [ci];
          if (autrePouv.s === 'volcan') zone = zone.concat(zoneRayon(b, ci, 1));
          else if (autrePouv.s === 'fusee_h') zone = zone.concat(zoneLigne(b, rowOf(b, ci)));
          else zone = zone.concat(zoneColonne(b, colOf(b, ci)));
        }
      }
      var zf = zone.filter(function (k, n, arr) { return arr.indexOf(k) === n && (b.p[k] || b.o[k]); });
      activations.push({ idx: dest, power: 'fusion:' + paire, zone: zf.slice(), id: pa.id, id2: pb.id, a: fa, b: fb, sa: sa, sb: sb });
      frapper(fa); frapper(fb);
      zf.forEach(frapper);
    }
    // 3. activation simple (échange pouvoir + pièce normale)
    (spec.activate || []).forEach(function (x) { activer(x.idx, x.partner); });
    // 4. cases visées directement (maillet)
    (spec.direct || []).forEach(frapper);
    // matchs : les pièces à effacer passent aussi par la file pour déclencher les pouvoirs pris dans la zone
    Object.keys(clear).forEach(function (k) { if (queue.indexOf(+k) < 0) queue.push(+k); });
    // 5. réaction en chaîne (chaque pouvoir une seule fois)
    for (var guard = 0; queue.length && guard < 5000; guard++) {
      var i = queue.shift(), p = b.p[i];
      if (p && p.s && !activated[p.id] && clear[i]) activer(i);
    }
    if (queue.length) state.flags.garde_chaine = true; // KwMatch3 V1.0 : limite de la réaction en chaîne atteinte (jamais silencieuse)

    // 6. dégâts aux obstacles (au plus 1 par vague et par obstacle)
    var endommages = [];
    for (var i2 = 0; i2 < b.o.length; i2++) {
      var o = b.o[i2]; if (!o) continue;
      var touche = false;
      if (BLOQUEURS[o.k] || o.k === 'cadenas') {
        if (hit[i2]) touche = true;
        else voisins(b, i2).forEach(function (v) { if (clear[v]) touche = true; });
      } else if (COUVRANTS[o.k]) touche = !!hit[i2];
      if (touche) endommages.push(i2);
    }
    var degats = endommages.map(function (i3) {
      var o3 = b.o[i3], av = o3.hp; o3.hp -= 1;
      var detruit = o3.hp <= 0, k = o3.k;
      if (detruit) { b.o[i3] = null; state.obstaclesCleared++; }
      return { idx: i3, k: k, hpAvant: av, hp: Math.max(0, o3.hp), detruit: detruit };
    });

    // 7. effacement, collecte, score
    var cleared = [], normales = 0, nbPouv = activations.reduce(function (n, a) { return n + (a.id2 != null ? 2 : 1); }, 0); // une fusion consomme deux pouvoirs
    var deltaCollecte = {};
    Object.keys(clear).map(Number).sort(function (x, y) { return x - y; }).forEach(function (i4) {
      var p4 = b.p[i4]; if (!p4) return;
      b.p[i4] = null;
      cleared.push({ idx: i4, id: p4.id, t: p4.t, s: p4.s });
      if (!p4.s) normales++;
      if (p4.t != null) { state.collected[p4.t] = (state.collected[p4.t] || 0) + 1; deltaCollecte[p4.t] = (deltaCollecte[p4.t] || 0) + 1; }
    });
    // un blocage détruit libère sa case (aucune pièce dessous)
    var creees = creations.map(function (cr) {
      var pc = b.p[cr.idx];
      if (!pc) return null;
      pc.s = cr.special; if (cr.special === 'prisme') pc.t = null;
      return { idx: cr.idx, id: pc.id, special: cr.special, t: pc.t };
    }).filter(Boolean);

    var mult = Math.min(3, 1 + 0.25 * (index - 1));
    var base = 100 * normales + 250 * nbPouv, delta = Math.round(base * mult);
    state.score += delta;

    return {
      type: 'vague', index: index, groupes: groupesRec, activations: activations, cleared: cleared,
      proteges: Object.keys(protege).map(Number).sort(function (x, y) { return x - y; }),
      degats: degats, crees: creees, multiplicateur: mult, scoreDelta: delta, score: state.score, collecte: deltaCollecte
    };
  }

  /* ---------- gravité et recharge ---------- */
  function gravite(state) {
    var b = state.board, R = b.rows, C = b.cols, moves = [], spawns = [];
    for (var c = 0; c < C; c++) {
      var r = R - 1;
      while (r >= 0) {
        if (estFixe(b, r * C + c)) { r--; continue; }
        // segment libre de haut en bas : [top .. r]
        var bas = r, top = r;
        while (top - 1 >= 0 && !estFixe(b, (top - 1) * C + c)) top--;
        var write = bas, k;
        for (k = bas; k >= top; k--) {
          var i = k * C + c, p = b.p[i];
          if (p) {
            if (k !== write) { b.p[write * C + c] = p; b.p[i] = null; moves.push({ id: p.id, from: i, to: write * C + c }); }
            write--;
          }
        }
        var nb = 0;
        for (k = write; k >= top; k--) {
          var np = { id: state.nextId++, t: tirer(state), s: null };
          b.p[k * C + c] = np; nb++;
          spawns.push({ id: np.id, t: np.t, idx: k * C + c, depart: top - nb, portail: top > 0 });
        }
        r = top - 1;
      }
    }
    return { moves: moves, spawns: spawns };
  }

  /* ---------- mélange sans perte de coup ---------- */
  function melanger(state) {
    var b = state.board, libres = [], i;
    for (i = 0; i < b.p.length; i++) if (b.p[i] && normale(b.p[i]) && !estFixe(b, i)) libres.push(i);
    var avant = libres.map(function (k) { return b.p[k]; });
    for (var essai = 0; essai < 60; essai++) {
      var perm = avant.slice(); state.rng.shuffle(perm);
      libres.forEach(function (k, n) { b.p[k] = perm[n]; });
      if (!motifs(b).length && coupsLegaux(b).length) {
        var mv = [];
        libres.forEach(function (k, n) { if (perm[n] !== avant[n]) mv.push({ id: perm[n].id, from: libres[avant.indexOf(perm[n])], to: k }); });
        return { type: 'melange', moves: mv, recolors: [], essais: essai + 1 };
      }
    }
    // repli : nouvelle génération déterministe des types sur les mêmes cases
    for (var rep = 0; rep < 80; rep++) {
      var sauve = libres.map(function (k) { return b.p[k]; });
      libres.forEach(function (k) { b.p[k] = { id: sauve[libres.indexOf(k)].id, t: null, s: null }; });
      var ok = true;
      for (var n2 = 0; n2 < libres.length && ok; n2++) {
        var k2 = libres[n2], ord = state.pool.slice(); state.rng.shuffle(ord); var pose = false;
        for (var q = 0; q < ord.length && !pose; q++) { b.p[k2].t = ord[q]; if (!matchEn(b, k2)) pose = true; }
        if (!pose) ok = false;
      }
      if (ok && !motifs(b).length && coupsLegaux(b).length) {
        return { type: 'melange', moves: [], recolors: libres.map(function (k) { return { id: b.p[k].id, t: b.p[k].t, idx: k }; }), essais: 60 + rep + 1 };
      }
    }
    // retour à l'état d'origine : cas structurellement insoluble
    return null;
  }

  // Après résolution : garantit au moins un coup légal (sinon mélange, sinon signale l'impasse).
  function assurerCoup(state, steps) {
    if (state.status !== 'playing') return;
    if (coupsLegaux(state.board).length) return;
    var sauve = cloneBoard(state.board);
    var m = melanger(state);
    if (m) { state.shuffles++; steps.push(m); return; }
    state.board = sauve; state.flags.insoluble = true;
    steps.push({ type: 'impasse' });
  }

  /* ---------- boucle de vagues ---------- */
  function resoudre(state, premiere, hint, steps) {
    var spec = premiere, index = 0, guard = 0;
    while (guard++ < 200) {
      if (!spec) {
        var gr = trouverGroupes(state.board, index === 0 ? hint : null);
        if (!gr.length) break;
        spec = { groups: gr };
      }
      index++;
      steps.push(appliquerVague(state, spec, index));
      var g = gravite(state);
      steps.push({ type: 'gravite', moves: g.moves, spawns: g.spawns });
      spec = null; hint = null;
    }
    // KwMatch3 V1.0 (M3-V1-025/026) : la limite de sécurité n'est jamais silencieuse, elle laisse un drapeau lisible par le diagnostic.
    if (guard > 200) state.flags.garde_resolution = true;
    return index;
  }

  function clore(state, steps) {
    if (victoire(state)) { state.status = 'win'; steps.push({ type: 'fin', resultat: 'win' }); return; }
    if (state.movesLeft <= 0) { state.status = 'lose'; steps.push({ type: 'fin', resultat: 'lose' }); return; }
    assurerCoup(state, steps);
  }

  /* ---------- actions du joueur ---------- */
  // Échange : joue la partie. Renvoie { ok:false, raison } sans modifier l'état si le coup n'est pas valide.
  function jouerEchange(state, a, c, opts) {
    opts = opts || {};
    var b = state.board;
    if (state.status !== 'playing') return { ok: false, raison: 'partie_terminee' };
    if (!adjacentes(b, a, c)) return { ok: false, raison: 'non_adjacentes' };
    if (!echangeable(b, a) || !echangeable(b, c)) return { ok: false, raison: 'case_bloquee' };
    var pa = b.p[a], pc = b.p[c], special = !!(pa.s || pc.s);
    // essai
    b.p[a] = pc; b.p[c] = pa;
    var valide = opts.libre || special || matchEn(b, a) || matchEn(b, c);
    if (!valide) { b.p[a] = pa; b.p[c] = pc; return { ok: false, raison: 'aucun_match' }; }
    var steps = [{ type: 'echange', a: a, b: c, idA: pa.id, idB: pc.id, libre: !!opts.libre }];
    if (!opts.libre) state.movesLeft--;
    var premiere = null;
    if (pa.s && pc.s) premiere = { fusion: { a: c, b: a, dest: c } };
    else if (pa.s) premiere = { activate: [{ idx: c, partner: pc.t }] };
    else if (pc.s) premiere = { activate: [{ idx: a, partner: pa.t }] };
    var vagues = resoudre(state, premiere, { dest: c, autre: a }, steps);
    clore(state, steps);
    return { ok: true, steps: steps, vagues: vagues };
  }

  // Maillet : un dégât à l'obstacle visé, sinon suppression de la pièce. Ne consomme pas de coup.
  function jouerMaillet(state, i) {
    var b = state.board;
    if (state.status !== 'playing') return { ok: false, raison: 'partie_terminee' };
    if (i < 0 || i >= b.p.length || (!b.p[i] && !b.o[i])) return { ok: false, raison: 'case_vide' };
    var steps = [{ type: 'maillet', idx: i }];
    var spec;
    if (b.o[i]) {
      // un seul dégât à l'obstacle (la pièce dessous n'est pas supprimée) : on évite la propagation
      var o = b.o[i], av = o.hp; o.hp -= 1; var detruit = o.hp <= 0, k = o.k;
      if (detruit) { b.o[i] = null; state.obstaclesCleared++; }
      steps.push({ type: 'vague', index: 1, groupes: [], activations: [], cleared: [], proteges: [], degats: [{ idx: i, k: k, hpAvant: av, hp: Math.max(0, o.hp), detruit: detruit }], crees: [], multiplicateur: 1, scoreDelta: 0, score: state.score, collecte: {} });
      var g = gravite(state);
      steps.push({ type: 'gravite', moves: g.moves, spawns: g.spawns });
      resoudre(state, null, null, steps);
    } else {
      spec = { direct: [i] };
      resoudre(state, spec, null, steps);
    }
    clore(state, steps);
    return { ok: true, steps: steps };
  }

  // Meilleur indice : préfère un coup qui crée un pouvoir, puis le plus gros match.
  function indice(state) {
    var b = state.board, coups = coupsLegaux(b), best = null, bs = -1;
    var vals = { match3: 3, eclair: 5, fusee_h: 6, fusee_v: 6, volcan: 8, prisme: 10 };
    coups.forEach(function (m) {
      var sc = 0;
      if (m.kind === 'pouvoir') sc = 9;
      else {
        var cb = cloneBoard(b), pa = cb.p[m.a]; cb.p[m.a] = cb.p[m.b]; cb.p[m.b] = pa;
        trouverGroupes(cb, { dest: m.b, autre: m.a }).forEach(function (g) { sc += vals[g.kind] + g.cells.length * 0.1; });
      }
      if (sc > bs) { bs = sc; best = m; }
    });
    return best;
  }

  /* ---------- validation des niveaux ---------- */
  function validerNiveau(level, assetIds) {
    var err = [];
    if (!(level.rows >= 4 && level.cols >= 4 && level.rows <= 12 && level.cols <= 12)) err.push('taille');
    if (!(level.moves > 0)) err.push('coups');
    if (!level.pool || level.pool.length < 3) err.push('pool trop petit');
    if (assetIds) level.pool.forEach(function (t) { if (assetIds.indexOf(t) < 0) err.push('pièce inconnue ' + t); });
    var seen = {};
    (level.obstacles || []).forEach(function (o) {
      var key = o.row + ',' + o.col;
      if (seen[key]) err.push('obstacle en double ' + key); seen[key] = 1;
      if (o.row < 0 || o.col < 0 || o.row >= level.rows || o.col >= level.cols) err.push('obstacle hors grille ' + key);
      if (['roche', 'cagette', 'liane', 'caisse_lagon', 'cadenas'].indexOf(o.type) < 0) err.push('obstacle inconnu ' + o.type);
      if (!(o.hp >= 1)) err.push('hp');
    });
    (level.objectives || []).forEach(function (o) {
      if (!(o.count > 0)) err.push('objectif vide');
      if (o.type === 'collect' && level.pool.indexOf(o.piece) < 0) err.push('objectif hors pool ' + o.piece);
      if (o.type === 'clear_obstacles' && o.count > (level.obstacles || []).length) err.push('obstacles insuffisants');
      if (o.type !== 'collect' && o.type !== 'clear_obstacles') err.push('objectif inconnu ' + o.type);
    });
    var libres = level.rows * level.cols - (level.obstacles || []).filter(function (o) { return BLOQUEURS[o.type]; }).length;
    if (libres < 12) err.push('trop peu de cases libres');
    return err;
  }

  M.Rules = {
    VERSION_REGLES: VERSION_REGLES, POUVOIRS: POUVOIRS, BLOQUEURS: BLOQUEURS, COUVRANTS: COUVRANTS,
    makeBoard: makeBoard, cloneBoard: cloneBoard, voisins: voisins, rowOf: rowOf, colOf: colOf,
    estBloqueur: estBloqueur, estCouvert: estCouvert, estFixe: estFixe, normale: normale, echangeable: echangeable, adjacentes: adjacentes,
    motifs: motifs, matchEn: matchEn, trouverGroupes: trouverGroupes, coupsLegaux: coupsLegaux,
    creerPartie: creerPartie, cloneState: cloneState, progression: progression, victoire: victoire,
    appliquerVague: appliquerVague, gravite: gravite, melanger: melanger, resoudre: resoudre, clore: clore,
    jouerEchange: jouerEchange, jouerMaillet: jouerMaillet, indice: indice, validerNiveau: validerNiveau,
    zoneLigne: zoneLigne, zoneColonne: zoneColonne, zoneRayon: zoneRayon, typeLePlusFrequent: typeLePlusFrequent
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
