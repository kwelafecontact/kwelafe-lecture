/* Frise de l’île : schémas premium en SVG (Kwélafé Production, 14 décembre 2026).
   Chaque schéma rend { vb:[l,h], base:'<svg…>', items:[{id,label,x,y,w,h}] } : le jeu pose des cases à remplir (ou le texte donné) sur chaque item.
   La carte utilise la vraie côte de La Réunion (OpenStreetMap, archive KwWorld, coordonnées en km). Aucun moteur modifié. */
(function (g) {
  'use strict';
  var COAST = [[-34,-9.6],[-34,-5.2],[-33.2,-5.2],[-27.6,1.2],[-27.2,3.2],[-26,4.4],[-26,10],[-25.2,12],[-21.2,15.6],[-21.2,16.4],[-19.6,18],[-16.4,18.4],[-14.8,19.2],[-11.2,22.8],[-8.8,23.6],[-7.6,24.8],[-3.2,25.6],[2.8,28.4],[6,28.4],[8.4,29.6],[10.4,29.2],[12,30],[16,28.4],[19.2,28.4],[20.8,27.6],[24.8,27.2],[26.8,26.4],[28.8,24],[28.4,15.2],[29.2,11.6],[31.6,7.2],[31.6,3.6],[28,0],[26.4,-0.4],[21.2,-6.4],[20.4,-9.2],[18,-11.6],[18,-16],[16.8,-18.8],[12.4,-23.2],[9.6,-23.6],[4.8,-25.6],[0.8,-25.6],[-2.4,-26.8],[-6.4,-26.8],[-8.8,-28],[-9.2,-27.6],[-11.6,-28],[-14.8,-26.8],[-20,-22.4],[-25.2,-21.2],[-26.4,-20],[-26.8,-13.6],[-28,-12.4],[-31.6,-11.2],[-33.2,-9.6]];
  var PINS = (g.KFDATA && g.KFDATA.PINS) || {};
  function f(n) { return Math.round(n * 10) / 10; }
  function X(x) { return (x + 37) * 10; }
  function Y(y) { return (y + 31) * 10; }
  /* courbe lisse (Catmull-Rom) à travers des points */
  function lisse(pts, ferme) {
    var n = pts.length, d = 'M' + f(pts[0][0]) + ',' + f(pts[0][1]);
    for (var i = 0; i < (ferme ? n : n - 1); i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (!ferme) { p0 = pts[Math.max(0, i - 1)]; p3 = pts[Math.min(n - 1, i + 2)]; }
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += 'C' + f(c1x) + ',' + f(c1y) + ' ' + f(c2x) + ',' + f(c2y) + ' ' + f(p2[0]) + ',' + f(p2[1]);
    }
    return d + (ferme ? 'Z' : '');
  }
  function T(x, y, txt, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.an || 'middle') + '" font-size="' + Math.round((o.s || 20) * 1.15) + '" font-weight="' + (o.w || 700) + '" fill="' + (o.c || '#16315f') + '"' + (o.halo ? ' class="halo"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + x + ' ' + y + ')"' : '') + '>' + txt + '</text>';
  }
  function SVG(w, h, inner, defs) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid meet"><defs>' + (defs || '') + '</defs>' + inner + '</svg>'; }
  var SEA = '<linearGradient id="gSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe8ff"/><stop offset="1" stop-color="#5fb4f0"/></linearGradient>';

  /* ---------- carte de l’île ---------- */
  function carteBase(pins) {
    var cp = COAST.map(function (p) { return [X(p[0]), Y(p[1])]; }), d = lisse(cp, true);
    var defs = SEA + '<radialGradient id="gLand" cx="55%" cy="45%" r="75%"><stop offset="0" stop-color="#9fd48a"/><stop offset="1" stop-color="#4f9a55"/></radialGradient>'
      + '<radialGradient id="gPN" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7a5a3a" stop-opacity=".78"/><stop offset=".55" stop-color="#8a7a45" stop-opacity=".4"/><stop offset="1" stop-color="#8a7a45" stop-opacity="0"/></radialGradient>'
      + '<radialGradient id="gPF" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5b3a2a" stop-opacity=".85"/><stop offset=".6" stop-color="#7c5a33" stop-opacity=".4"/><stop offset="1" stop-color="#7c5a33" stop-opacity="0"/></radialGradient>'
      + '<radialGradient id="gCir" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#d9f0b8" stop-opacity=".95"/><stop offset="1" stop-color="#9fd48a" stop-opacity=".2"/></radialGradient>'
      + '<clipPath id="cLand"><path d="' + d + '"/></clipPath>';
    var s = '<rect width="720" height="650" rx="22" fill="url(#gSea)"/>'
      + '<g opacity=".55" fill="none" stroke="#fff" stroke-width="1.5"><path d="M0,70 Q90,52 180,70 T360,70 T540,70 T720,70"/><path d="M0,590 Q90,572 180,590 T360,590 T540,590 T720,590"/></g>'
      + '<path d="' + d + '" fill="none" stroke="#8fdcf0" stroke-opacity=".5" stroke-width="42" stroke-linejoin="round"/>'
      + '<path d="' + d + '" fill="none" stroke="#c9f3ff" stroke-opacity=".75" stroke-width="20" stroke-linejoin="round"/>'
      + '<path d="' + d + '" fill="url(#gLand)" stroke="#2d6a3e" stroke-width="3"/>'
      + '<g clip-path="url(#cLand)">'
      + '<circle cx="' + X(-5.7) + '" cy="' + Y(-2.3) + '" r="150" fill="url(#gPN)"/>'
      + '<circle cx="' + X(18.5) + '" cy="' + Y(13.7) + '" r="125" fill="url(#gPF)"/>'
      + '<circle cx="' + X(-11.7) + '" cy="' + Y(-5.9) + '" r="40" fill="url(#gCir)"/>'
      + '<circle cx="' + X(0.5) + '" cy="' + Y(-7.5) + '" r="42" fill="url(#gCir)"/>'
      + '<circle cx="' + X(-6.2) + '" cy="' + Y(3.4) + '" r="38" fill="url(#gCir)"/>'
      + '<path d="M' + X(12) + ',' + Y(8) + ' Q' + X(15) + ',' + Y(19) + ' ' + X(26) + ',' + Y(18.5) + '" fill="none" stroke="#3b2a1e" stroke-opacity=".5" stroke-width="3" stroke-dasharray="7 5"/>'
      + '</g>'
      + '<g stroke="#fff" stroke-width="2" fill="#16315f" transform="translate(655 70)"><circle r="30" fill="#fff" fill-opacity=".7" stroke="none"/><path d="M0,-26 L6,0 L0,26 L-6,0Z" fill="#d6283a" stroke="none"/><path d="M-26,0 L0,-6 L26,0 L0,6Z" fill="#16315f" stroke="none" opacity=".8"/>' + T(0, -34, 'N', { s: 18, c: '#16315f' }) + '</g>'
      + '<g transform="translate(40 612)"><rect x="0" y="-8" width="100" height="8" fill="#fff" stroke="#16315f" stroke-width="2"/><rect x="0" y="-8" width="50" height="8" fill="#16315f"/>' + T(50, -14, '10 km', { s: 16 }) + '</g>';
    return { vb: [720, 650], defs: defs, base: s };
  }
  function carteSvg(inner) { var b = carteBase(); return SVG(720, 650, b.base + inner, b.defs); }
  function carte(blanks) { /* blanks : ids de repères à légender */
    var items = [], ids = blanks || [];
    ids.forEach(function (id) {
      var p = PINS[id]; if (!p) return;
      var bx = X(p.x) + p.dx, by = Y(p.y) + p.dy, w = 150, h = 34;
      var cx = p.an === 'start' ? bx + w / 2 : p.an === 'end' ? bx - w / 2 : bx, cy = by - 6;
      items.push({ id: id, label: p.n, x: cx, y: cy, w: w, h: h, px: X(p.x), py: Y(p.y) });
    });
    return items;
  }
  function pinsSvg(ids, opt) {
    opt = opt || {}; var s = '';
    (ids || Object.keys(PINS)).forEach(function (id) {
      var p = PINS[id], x = X(p.x), y = Y(p.y), cls = (opt.cls && opt.cls[id]) || '';
      s += '<g class="pin ' + cls + '" data-p="' + id + '" transform="translate(' + x + ' ' + y + ')">'
        + '<circle r="26" fill="transparent"/>'
        + (p.pic ? '<path class="pd" d="M0,-13 L12,9 L-12,9Z" fill="#b8502e" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>' : '<circle class="pd" r="' + (p.cirque ? 10 : 9) + '" fill="' + (p.cirque ? '#fff' : '#ffc53d') + '" stroke="#16315f" stroke-width="3.5"/>')
        + (opt.noms === false ? '' : T(p.dx, p.dy, p.n, { an: p.an, s: 21, w: 800, halo: 1 })) + '</g>';
    });
    return s;
  }

  /* ---------- coupe de l’île ---------- */
  function coupe() {
    var prof = [[0,365],[70,358],[125,332],[150,296],[175,262],[205,190],[230,140],[250,170],[272,222],[298,170],[335,76],[372,150],[400,227],[420,190],[440,150],[480,143],[520,124],[560,108],[575,108],[582,126],[600,126],[607,108],[640,128],[672,200],[698,262],[712,296],[720,320]];
    var d = lisse(prof, false) + 'L720,380 L0,380Z';
    var defs = '<linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#e6f6ff"/></linearGradient>'
      + '<linearGradient id="gRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fae5e"/><stop offset=".35" stop-color="#8a7a4a"/><stop offset="1" stop-color="#5a4330"/></linearGradient>'
      + '<linearGradient id="gSeaC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb0ee"/><stop offset="1" stop-color="#1f5fa8"/></linearGradient>';
    var s = '<rect width="720" height="380" rx="22" fill="url(#gSky)"/>'
      + '<rect x="0" y="290" width="720" height="90" fill="url(#gSeaC)"/>'
      + '<path d="' + d + '" fill="url(#gRock)" stroke="#3b2a1e" stroke-width="3"/>'
      + '<path d="M0,290 L720,290" stroke="#fff" stroke-width="2" stroke-dasharray="8 6" opacity=".8"/>' + T(715, 284, 'niveau de la mer', { an: 'end', s: 15, c: '#fff' })
      + T(12, 372, 'OUEST', { an: 'start', s: 15, c: '#fff' }) + T(708, 372, 'EST', { an: 'end', s: 15, c: '#fff' })
      + '<g fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"><path d="M335,58 L335,74"/><path d="M160,78 L272,216"/><path d="M440,113 L400,221"/><path d="M600,54 L592,104"/><path d="M630,102 L592,122"/><path d="M60,296 L60,330"/></g>'
      + '<g fill="#fff" stroke="#16315f" stroke-width="2"><circle cx="335" cy="76" r="5"/><circle cx="272" cy="222" r="5"/><circle cx="400" cy="227" r="5"/><circle cx="595" cy="108" r="5"/><circle cx="592" cy="126" r="5"/></g>'
      + T(352, 70, '3 071 m', { an: 'start', s: 19, c: '#fff', w: 800 }) + T(548, 100, '2 632 m', { an: 'end', s: 19, c: '#fff', w: 800 })
      + T(360, 372, 'Coupe simplifiée', { s: 15, c: '#fff' });
    var items = [
      { id: 'oc', label: 'Océan Indien', x: 62, y: 314, w: 118, h: 36 },
      { id: 'pn', label: 'Piton des Neiges', x: 335, y: 36, w: 190, h: 38 },
      { id: 'mafate', label: 'Cirque de Mafate', x: 130, y: 60, w: 190, h: 38 },
      { id: 'salazie', label: 'Cirque de Salazie', x: 440, y: 94, w: 190, h: 38 },
      { id: 'pf', label: 'Piton de la Fournaise', x: 600, y: 34, w: 190, h: 38 },
      { id: 'dolomieu', label: 'Cratère Dolomieu', x: 640, y: 82, w: 160, h: 36 }
    ];
    return { vb: [720, 380], base: SVG(720, 380, s, defs), items: items };
  }

  /* ---------- échelle du temps (resserrée) ---------- */
  function ages() {
    var s = '<rect width="720" height="300" rx="22" fill="#fff4dc"/>'
      + '<path d="M20,215 L700,215" stroke="#16315f" stroke-width="5" stroke-linecap="round"/><path d="M700,205 L716,215 L700,225Z" fill="#16315f"/>'
      + T(704, 190, 'aujourd’hui', { an: 'end', s: 15, c: '#c7442b' })
      + '<g stroke="#16315f" stroke-width="3" fill="#ffc53d">';
    [45, 200, 360, 470, 600].forEach(function (x) { s += '<circle cx="' + x + '" cy="215" r="9"/>'; });
    s += '</g><g stroke="#16315f" stroke-width="2" stroke-dasharray="4 4"><path d="M45,206 L45,86"/><path d="M200,206 L200,160"/><path d="M360,206 L360,86"/><path d="M470,206 L470,160"/><path d="M600,206 L600,86"/></g>'
      + T(10, 246, '2 à 3 millions d’années', { an: 'start', s: 17 }) + T(200, 278, '530 000 ans', { s: 17 }) + T(360, 246, 'plus de 10 000 ans', { s: 17 })
      + T(470, 278, 'environ 4 700 ans', { s: 17 }) + T(600, 246, '1663', { s: 17 }) + T(360, 22, 'Échelle resserrée : les durées ne sont pas proportionnelles', { s: 15, c: '#7a6a4a', w: 600 });
    var items = [
      { id: 'pn', label: 'Le Piton des Neiges naît', x: 125, y: 62, w: 230, h: 36 },
      { id: 'pf', label: 'Le Piton de la Fournaise naît', x: 250, y: 132, w: 290, h: 36 },
      { id: 'pnstop', label: 'Le Piton des Neiges s’endort', x: 385, y: 62, w: 260, h: 36 },
      { id: 'enclos', label: 'L’Enclos Fouqué se forme', x: 545, y: 132, w: 240, h: 36 },
      { id: 'hab', label: 'Premiers habitants', x: 612, y: 62, w: 170, h: 36 }
    ];
    return { vb: [720, 300], base: SVG(720, 300, s), items: items };
  }

  /* ---------- origines : France, Madagascar, Afrique, Inde, Chine ---------- */
  function origines(variante) {
    var col = variante === 'colons'
      ? [['france', 'France', 85, 52, [110, 92, 318, 286], [214, 168, ['Les colons de 1665', '(Étienne Régnault)']]],
         ['mada', 'Madagascar', 232, 108, [240, 215, 322, 294], [292, 140, ['Premiers habitants', 'dès 1663']]],
         ['afrique', 'Afrique de l’Est', 78, 262, [150, 285, 320, 300], [214, 338, ['Des captifs amenés', 'de force pour travailler']]],
         ['inde', 'Inde', 520, 128, [530, 205, 352, 288], [455, 232, ['Des artisans sous', 'contrat dès les années 1730']]]]
      : [['inde', 'Inde', 520, 128, [530, 205, 352, 288], [470, 232, ['Premiers engagés :', 'Yanaon, en 1828']]],
         ['afrique', 'Afrique de l’Est', 78, 262, [150, 285, 320, 300], [214, 338, ['Plus de 34 000 Africains', 'après 1848']]],
         ['chine', 'Chine', 672, 90, [660, 150, 366, 290], [590, 250, ['Des engagés chinois', 'dès les années 1840']]]];
    var defs = SEA;
    var s = '<rect width="720" height="420" rx="22" fill="url(#gSea)"/>'
      + '<path d="M25,14 L140,10 L160,60 L120,92 L50,86 L22,50Z" fill="#8bc084" stroke="#2d6a3e" stroke-width="2.5"/>'
      + '<path d="M20,110 L120,100 L152,160 L142,250 L112,350 L72,402 L30,332 L10,200Z" fill="#d9b27c" stroke="#8a6a3a" stroke-width="2.5"/>'
      + '<ellipse cx="232" cy="215" rx="22" ry="64" transform="rotate(14 232 215)" fill="#c9a064" stroke="#8a6a3a" stroke-width="2.5"/>'
      + '<path d="M450,40 L610,30 L590,120 L535,205 L490,110Z" fill="#e0a65c" stroke="#9a6a2a" stroke-width="2.5"/>'
      + '<path d="M630,20 L720,20 L720,170 L650,150Z" fill="#e8c27a" stroke="#9a6a2a" stroke-width="2.5"/>'
      + '<ellipse cx="338" cy="300" rx="22" ry="16" fill="#6fae5e" stroke="#2d6a3e" stroke-width="3"/>'
      + T(338, 340, 'La Réunion', { s: 19, w: 800 });
    var items = [], i;
    for (i = 0; i < col.length; i++) {
      var c = col[i], a = c[4], h = c[5];
      s += '<path d="M' + a[0] + ',' + a[1] + ' Q' + Math.round((a[0] + a[2]) / 2 + 20) + ',' + Math.round((a[1] + a[3]) / 2 - 30) + ' ' + a[2] + ',' + a[3] + '" fill="none" stroke="#c7442b" stroke-width="4" stroke-dasharray="9 6" stroke-linecap="round"/>'
        + '<circle cx="' + a[2] + '" cy="' + a[3] + '" r="6" fill="#c7442b"/>'
        + '<rect x="' + (h[0] - 108) + '" y="' + (h[1] - 20) + '" width="216" height="46" rx="12" fill="#fff4dc" fill-opacity=".92" stroke="#16315f" stroke-width="2"/>'
        + T(h[0], h[1] - 2, h[2][0], { s: 15 }) + T(h[0], h[1] + 17, h[2][1], { s: 15 });
      items.push({ id: c[0], label: c[1], x: c[2], y: c[3], w: c[0] === 'afrique' ? 168 : 128, h: 36 });
    }
    return { vb: [720, 420], base: SVG(720, 420, s, defs), items: items };
  }

  /* ---------- ruban : une ligne du temps avec cases à légender ---------- */
  function ruban(noeuds, o) {
    o = o || {};
    var n = noeuds.length, W = 720, gap = (W - 80) / (n - 1), items = [], s = '<rect width="720" height="300" rx="22" fill="#fff4dc"/>'
      + '<path d="M40,150 L680,150" stroke="#16315f" stroke-width="6" stroke-linecap="round"/>';
    noeuds.forEach(function (nd, i) {
      var x = Math.round(40 + gap * i);
      s += '<circle cx="' + x + '" cy="150" r="11" fill="#ffc53d" stroke="#16315f" stroke-width="4"/>';
      var l = nd.lines || [];
      l.forEach(function (t, k) { s += T(x, 100 - (l.length - 1 - k) * 22, t, { s: o.fs || 17, w: k === 0 ? 800 : 700 }); });
      items.push({ id: nd.id, label: nd.label, x: x, y: 205, w: nd.w || Math.min(gap - 8, 128), h: 38 });
    });
    if (o.titre) s += T(360, 34, o.titre, { s: 16, c: '#7a6a4a', w: 600 });
    return { vb: [720, 300], base: SVG(720, 300, s), items: items };
  }

  /* ---------- cultures : trois bandes dans le temps ---------- */
  function cultures() {
    function x(a) { return Math.round(40 + (a - 1700) * 3.2); }
    var defs = '<linearGradient id="gCaf" x1="0" x2="1"><stop offset="0" stop-color="#8a5a3a"/><stop offset=".7" stop-color="#8a5a3a"/><stop offset="1" stop-color="#8a5a3a" stop-opacity=".15"/></linearGradient>'
      + '<linearGradient id="gCan" x1="0" x2="1"><stop offset="0" stop-color="#6fae5e" stop-opacity=".4"/><stop offset=".25" stop-color="#4f9a55"/><stop offset="1" stop-color="#4f9a55"/></linearGradient>'
      + '<linearGradient id="gVan" x1="0" x2="1"><stop offset="0" stop-color="#e8c27a" stop-opacity=".5"/><stop offset=".25" stop-color="#c98a1c"/><stop offset="1" stop-color="#c98a1c"/></linearGradient>';
    var s = '<rect width="720" height="330" rx="22" fill="#fff4dc"/>'
      + '<rect x="' + x(1715) + '" y="30" width="' + (x(1830) - x(1715)) + '" height="62" rx="14" fill="url(#gCaf)"/>'
      + '<rect x="' + x(1783) + '" y="106" width="' + (x(1900) - x(1783)) + '" height="62" rx="14" fill="url(#gCan)"/>'
      + '<rect x="' + x(1841) + '" y="182" width="' + (x(1900) - x(1841)) + '" height="62" rx="14" fill="url(#gVan)"/>'
      + T(x(1715) + 10, 84, '1715 : plants de Moka', { an: 'start', s: 15, c: '#fff' }) + T(x(1783) + 10, 160, '1783 : premier moulin', { an: 'start', s: 15, c: '#fff' }) + T(x(1841) + 10, 236, '1841 : Edmond Albius', { an: 'start', s: 15, c: '#fff' })
      + '<path d="M40,270 L680,270" stroke="#16315f" stroke-width="4"/>';
    [1700, 1750, 1800, 1850, 1900].forEach(function (a) { s += '<path d="M' + x(a) + ',262 L' + x(a) + ',278" stroke="#16315f" stroke-width="3"/>' + T(x(a), 302, a, { s: 17 }); });
    s += T(360, 22, 'Bandes indicatives : les cultures se chevauchent', { s: 15, c: '#7a6a4a', w: 600 });
    var items = [
      { id: 'cafe', label: 'Le café', x: 300, y: 56, w: 150, h: 34 },
      { id: 'canne', label: 'La canne à sucre', x: 520, y: 132, w: 190, h: 34 },
      { id: 'vanille', label: 'La vanille', x: 590, y: 208, w: 140, h: 34 }
    ];
    return { vb: [720, 330], base: SVG(720, 330, s, defs), items: items };
  }

  /* ---------- population en 1848 ---------- */
  function pop1848() {
    var s = '<rect width="720" height="320" rx="22" fill="#fff4dc"/>'
      + '<rect x="40" y="170" width="409" height="84" rx="14" fill="#7b4fa6"/><rect x="449" y="170" width="231" height="84" rx="14" fill="#2f9e44"/>'
      + T(244, 206, 'Personnes réduites', { s: 20, c: '#fff', w: 800 }) + T(244, 233, 'en esclavage', { s: 20, c: '#fff', w: 800 })
      + T(564, 206, 'Personnes', { s: 20, c: '#fff', w: 800 }) + T(564, 233, 'libres', { s: 20, c: '#fff', w: 800 })
      + '<path d="M40,158 L40,140 L680,140 L680,158" fill="none" stroke="#16315f" stroke-width="3"/>'
      + T(360, 290, 'La Réunion en 1848 (chiffres de l’INSEE, arrondis)', { s: 16, c: '#7a6a4a', w: 600 });
    var items = [
      { id: 'total', label: '97 000 habitants', x: 360, y: 96, w: 220, h: 38 },
      { id: 'esc', label: '62 000', x: 244, y: 112, w: 130, h: 38 },
      { id: 'lib', label: '35 000', x: 564, y: 112, w: 130, h: 38 }
    ];
    items[0].y = 70;
    return { vb: [720, 320], base: SVG(720, 320, s), items: items };
  }

  /* ---------- population : histogramme ---------- */
  function popBarres(variante) {
    var D = [['1848', 97000, '97 000'], ['1950', 250000, '250 000'], ['1960', 342700, '342 700'], ['2008', 802000, '802 000'], ['2023', 889700, '889 700']];
    var s = '<rect width="720" height="390" rx="22" fill="#fff4dc"/><path d="M30,330 L700,330" stroke="#16315f" stroke-width="4"/>', items = [];
    D.forEach(function (d, i) {
      var cx = 100 + i * 130, h = Math.round(d[1] / 900000 * 220) + 8, y = 330 - h;
      s += '<rect x="' + (cx - 40) + '" y="' + y + '" width="80" height="' + h + '" rx="10" fill="#2a79c4"/>';
      if (variante === 'annees') {
        s += T(cx, y - 12, (i < 2 ? '≈ ' : '') + d[2], { s: 18, w: 800 });
        items.push({ id: 'a' + d[0], label: d[0], x: cx, y: 360, w: 100, h: 34 });
      } else {
        s += T(cx, 358, d[0], { s: 20, w: 800 });
        items.push({ id: 'v' + d[0], label: (i < 2 ? '≈ ' : '') + d[2], x: cx, y: y - 30, w: 120, h: 34 });
      }
    });
    s += T(360, 26, 'Nombre d’habitants à La Réunion (INSEE, arrondis)', { s: 16, c: '#7a6a4a', w: 600 });
    return { vb: [720, 390], base: SVG(720, 390, s), items: items };
  }

  /* ---------- catalogue ---------- */
  var S = {
    coupe: { titre: 'Coupe de l’île', consigne: 'Légende la coupe : glisse chaque nom sur sa case, ou touche le nom puis la case.', fn: coupe, leurres: ['Mont Blanc', 'Océan Atlantique'], expl: 'Le Piton des Neiges (3 071 m) est plus haut que le Piton de la Fournaise (2 632 m), mais seul le second est actif. Le cratère Dolomieu est à son sommet.' },
    ages: { titre: 'Les grandes dates géologiques', consigne: 'Place chaque événement sur la ligne du temps : du plus ancien (à gauche) au plus récent.', fn: ages, leurres: ['Le Piton des Neiges naît à nouveau'], expl: 'L’île a plusieurs millions d’années, mais les humains n’y vivent que depuis environ 360 ans. Attention : les âges des volcans varient un peu selon les sources.' },
    carte: { titre: 'La carte de l’île', consigne: 'Légende la carte : glisse chaque nom sur le bon repère.', fn: function () { var ids = ['pn', 'pf', 'mafate', 'salazie', 'cilaos']; var it = carte(ids); return { vb: [720, 650], base: carteSvg(pinsSvg(ids, { noms: false })), items: it }; }, leurres: ['Saint-Denis'], expl: 'Les trois cirques entourent le Piton des Neiges : Mafate à l’ouest, Salazie au nord-est et Cilaos au sud. Le volcan actif est au sud-est.' },
    colons: { titre: 'D’où viennent les premiers habitants ?', consigne: 'Retrouve d’où viennent les habitants de l’île : lis chaque indice, puis légende le lieu.', fn: function () { return origines('colons'); }, leurres: ['Chine', 'Canada'], expl: 'Dès le début, l’île est peuplée de gens de plusieurs origines : Europe, Madagascar, Afrique, puis Inde.' },
    compagnie: { titre: 'Du début de la Compagnie au roi', consigne: 'Place la bonne date sous chaque événement.', fn: function () { return ruban([
      { id: 'a1664', label: '1664', lines: ['La Compagnie', 'des Indes créée'] }, { id: 'a1665', label: '1665', lines: ['Vingt colons', 'à Saint-Paul'] }, { id: 'a1715', label: '1715', lines: ['Le café', 'de Moka'] },
      { id: 'a1738', label: '1738', lines: ['Saint-Denis', 'chef-lieu'] }, { id: 'a1767', label: '1767', lines: ['Le roi reprend', 'l’île'] }], { titre: 'De 1664 à 1767' }); }, leurres: ['1704', '1723'], expl: 'La Compagnie des Indes orientales gouverne l’île de 1664 à 1767, puis le roi la reprend.' },
    noms: { titre: 'Les noms de l’île', consigne: 'Quand l’île a-t-elle changé de nom ? Place la bonne date sous chaque nom.', fn: function () { return ruban([
      { id: 'n1642', label: '1642', lines: ['Mascarin'] }, { id: 'n1649', label: '1649', lines: ['Bourbon'] }, { id: 'n1793', label: '1793', lines: ['La Réunion'] },
      { id: 'n1806', label: '1806', lines: ['Bonaparte'] }, { id: 'n1810', label: '1810', lines: ['Bourbon'] }, { id: 'n1848', label: '1848', lines: ['La Réunion'] }], { titre: 'Un nom, une date', fs: 20 }); }, leurres: ['1664', '1715'], expl: 'L’île a changé de nom six fois : Mascarin, Bourbon, La Réunion, Bonaparte, de nouveau Bourbon, puis définitivement La Réunion en 1848. Pour 1793, certaines sources donnent 1794.' },
    cultures: { titre: 'Café, canne et vanille', consigne: 'Retrouve chaque culture : lis l’indice dans la bande, puis légende-la.', fn: cultures, leurres: ['Le blé', 'Le pétrole'], expl: 'Le café domine d’abord, puis la canne à sucre devient la grande culture. La vanille arrive en 1841 grâce à Edmond Albius.' },
    pop1848: { titre: 'La population en 1848', consigne: 'Complète le schéma avec les bons chiffres.', fn: pop1848, leurres: ['120 000', '20 000'], expl: 'En 1848, plus de la moitié des habitants sont réduits en esclavage : environ 62 000 sur 97 000.' },
    engagisme: { titre: 'Les routes de l’engagisme', consigne: 'D’où venaient les engagés ? Lis chaque indice, puis légende le lieu.', fn: function () { return origines('engagisme'); }, leurres: ['Canada', 'Islande'], expl: 'Après 1848, les engagés viennent surtout d’Inde, mais aussi d’Afrique de l’Est et de Chine. Ils ont beaucoup contribué à la société réunionnaise.' },
    ruban4: { titre: 'Après l’abolition', consigne: 'Place la bonne date sous chaque événement.', fn: function () { return ruban([
      { id: 'b1848', label: '1848', lines: ['L’esclavage', 'est aboli'] }, { id: 'b1869', label: '1869', lines: ['Le canal de', 'Suez ouvre'] }, { id: 'b1882', label: '1882', lines: ['Le chemin', 'de fer'] },
      { id: 'b1886', label: '1886', lines: ['Le port de la', 'Pointe des Galets'] }, { id: 'b1942', label: '1942', lines: ['La France', 'libre'] }], { titre: 'De 1848 à 1942', fs: 16 }); }, leurres: ['1860', '1935'], expl: 'Entre 1848 et 1942, l’île change de visage : fin de l’esclavage, arrivée du chemin de fer et du port.' },
    'pop-annees': { titre: 'La population de l’île', consigne: 'Place chaque année sous la bonne colonne : la population augmente avec le temps.', fn: function () { return popBarres('annees'); }, leurres: ['1900'], expl: 'La population a plus que doublé depuis 1960, passant de 342 700 à plus de 880 000 habitants.' },
    'pop-valeurs': { titre: 'La population de l’île', consigne: 'Place le bon nombre d’habitants au-dessus de chaque colonne.', fn: function () { return popBarres('valeurs'); }, leurres: ['1 500 000'], expl: 'La population a plus que doublé depuis 1960, passant de 342 700 à plus de 880 000 habitants.' },
    ruban5: { titre: 'Un patrimoine protégé', consigne: 'Place la bonne date sous chaque événement.', fn: function () { return ruban([
      { id: 'c1946', label: '1946', lines: ['La Réunion devient', 'un département'] }, { id: 'c2007', label: '2007', lines: ['Le Parc national', 'est créé'] }, { id: 'c2009', label: '2009', lines: ['Le maloya entre', 'à l’UNESCO'] },
      { id: 'c2010', label: '2010', lines: ['Cirques et remparts', 'à l’UNESCO'] }, { id: 'c2022', label: '2022', lines: ['La Nouvelle route', 'du littoral'] }], { titre: 'De 1946 à 2022', fs: 15 }); }, leurres: ['1990', '2015'], expl: 'En quelques années, l’île a protégé ses paysages (2007, 2010) et sa musique, le maloya (2009).' }
  };
  var PAR_EPOQUE = { 1: ['coupe', 'ages', 'carte'], 2: ['colons', 'compagnie'], 3: ['noms', 'cultures'], 4: ['pop1848', 'engagisme', 'ruban4'], 5: ['pop-annees', 'ruban5', 'pop-valeurs'] };
  g.KFSCHEMAS = { S: S, PAR_EPOQUE: PAR_EPOQUE, carteSvg: carteSvg, pinsSvg: pinsSvg, carteBase: carteBase, X: X, Y: Y };
})(typeof window !== 'undefined' ? window : globalThis);
