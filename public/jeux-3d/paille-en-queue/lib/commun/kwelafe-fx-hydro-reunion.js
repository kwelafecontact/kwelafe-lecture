/* KwFX_HYDRO : l'hydrographie réelle de La Réunion (embouchures, chutes, bassins) et les outils pour caler un réseau calculé dessus.
   v1.1 - 2026-12-07 (v1.1 : COURS et tracer()). Les coordonnées viennent de sources publiées (voir `src`) ; `~` dans une note = valeur à confirmer.
   Le réseau de RELIEF.reseau est plausible mais pas la carte réelle : ce module dit où sont les vrais points, mesure l'écart et ancre les lieux nommés sur le tracé le plus proche. */
(function (global) {
  'use strict';
  var WIKI = 'https://en.wikipedia.org/wiki/';
  // embouchures (point où la rivière atteint l'océan)
  var RIVIERES = [
    { id: 'galets', nom: 'Rivière des Galets', lat: -20.95417, lon: 55.27806, longueurKm: 36.2, src: WIKI + 'Rivi%C3%A8re_des_Galets_(R%C3%A9union)' },
    { id: 'mat', nom: 'Rivière du Mât', lat: -20.98056, lon: 55.70000, longueurKm: 34.8, src: WIKI + 'Rivi%C3%A8re_du_M%C3%A2t' },
    { id: 'remparts', nom: 'Rivière des Remparts', lat: -21.38556, lon: 55.61861, longueurKm: 27.1, src: WIKI + 'Rivi%C3%A8re_des_Remparts' },
    { id: 'marsouins', nom: 'Rivière des Marsouins', lat: -21.03083, lon: 55.71583, longueurKm: 32.3, src: WIKI + 'Rivi%C3%A8re_des_Marsouins' },
    { id: 'pluies', nom: 'Rivière des Pluies', lat: -20.88278, lon: 55.50222, longueurKm: 18.5, src: WIKI + 'Rivi%C3%A8re_des_Pluies' },
    { id: 'saint-denis', nom: 'Rivière Saint-Denis', lat: -20.87528, lon: 55.44361, longueurKm: 15.5, src: WIKI + 'Rivi%C3%A8re_Saint-Denis' },
    { id: 'est', nom: 'Rivière de l\'Est', lat: -21.10611, lon: 55.77028, longueurKm: 21.2, src: WIKI + 'Rivi%C3%A8re_de_l%27Est' },
    { id: 'roches', nom: 'Rivière des Roches', lat: -21.00528, lon: 55.70083, longueurKm: 17.9, src: WIKI + 'Rivi%C3%A8re_des_Roches_(R%C3%A9union)' },
    // Langevin : embouchure non trouvée ; point du cours en bas de vallée (repère de crue de la DEAL, code hydro 40010100)
    { id: 'langevin-cours', nom: 'Rivière Langevin (bas de vallée, repère de crue)', lat: -21.379452, lon: 55.6463235, type: 'cours', src: 'https://www.reperesdecrues.developpement-durable.gouv.fr/export/1178045/site' }
  ];
  // chutes nommées (haut en m : null = non établi, le jeu garde la marche du relief)
  var CHUTES = [
    { id: 'grand-galet', nom: 'Cascade Langevin (Grand Galet)', lat: -21.31083, lon: 55.6416, haut: 45, large: 28, riviere: 'langevin', src: 'https://www.wikipedia.com/wiki/Grand_Galet_Falls',
      texte: 'La cascade Langevin, ou Grand Galet, est formée de plusieurs filets sur une même paroi, à Saint-Joseph. Elle tombe d\'environ 45 m dans un grand bassin d\'eau claire.' },
    { id: 'niagara', nom: 'Cascade Niagara', lat: -20.91949, lon: 55.60395, haut: 25, large: 22, riviere: 'sainte-suzanne', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/',
      texte: 'La cascade Niagara se trouve à Sainte-Suzanne, sur la côte au vent où il pleut le plus. Elle tombe d\'environ 25 m (Wikipédia, Routard, Cascades de France).' },
    { id: 'takamaka', nom: 'Cascade de Takamaka', lat: -21.09094, lon: 55.62027, haut: null, large: 24, riviere: 'marsouins', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/',
      texte: 'Takamaka, sur la rivière des Marsouins, alimente une usine hydroélectrique : l\'eau de l\'est arrosé fait tourner des turbines.' },
    { id: 'anse-cascades', nom: 'Anse des Cascades', lat: -21.18337, lon: 55.82690, haut: null, large: 14, riviere: 'cote-est', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/',
      texte: 'À l\'Anse des Cascades, de petits ruisseaux se jettent directement dans l\'océan, au bord des coulées de lave.' },
    // Trou Noir : UTM 40S 359169 ; 7640499 (Sitytrail), converti en WGS84 ; hauteur non établie
    { id: 'trou-noir', nom: 'Cascade du Trou Noir', lat: -21.33202, lon: 55.642, haut: null, large: 12, riviere: 'langevin', src: 'https://sitytrail.com/fr/trails/1114697-saintxjoseph--cascade-trou-noir',
      texte: 'La cascade du Trou Noir est en amont de Grand Galet, sur la rivière Langevin : l\'eau y est d\'un bleu azur et on peut s\'y baigner.' },
    // Biberon : Around Us (-21.11802, 55.62422, hauteur 250 m) ; Decathlon Outdoor parle de « plus de 200 m » : les deux concordent
    { id: 'biberon', nom: 'Cascade Biberon', lat: -21.11802, lon: 55.62422, haut: 250, large: 20, riviere: 'ravine-seche', src: 'https://aroundus.com/p/5352020-cascade-biberon',
      texte: 'La cascade Biberon, à la Plaine-des-Palmistes, tombe d\'environ 250 m dans un bassin encaissé. Un belvédère permet de l\'admirer en sécurité : le pied est interdit à cause des chutes de pierres.' },
    // Grand Bassin : topographic-map.com (-21.18422, 55.52983) ; hauteur non établie
    { id: 'grand-bassin', nom: 'Cascade de Grand Bassin', lat: -21.18422, lon: 55.52983, haut: null, large: 16, riviere: 'bras-de-sainte-suzanne', src: 'https://fr-fr.topographic-map.com/map-h234tp/Cascade-Grand-Bassin/',
      texte: 'À Grand Bassin, village sans route du Tampon, une cascade se jette dans le bras de rivière qui a donné son nom à l\'îlet.' }
  ];
  // bassins (vasques au pied des chutes)
  var BASSINS = [
    { id: 'aigrettes', nom: 'Bassin des Aigrettes', lat: -21.04519, lon: 55.24703, rayonM: 25, riviere: 'ravine-saint-gilles', src: 'https://www.openstreetmap.org' },
    { id: 'malheur', nom: 'Bassin Malheur', lat: -21.04449, lon: 55.24873, rayonM: 25, riviere: 'ravine-saint-gilles', src: 'https://www.openstreetmap.org' },
    { id: 'la-paix', nom: 'Bassin La Paix', lat: -21.02268, lon: 55.66931, rayonM: 30, riviere: 'roches', src: 'https://www.openstreetmap.org' },
    { id: 'la-mer', nom: 'Bassin La Mer', lat: -21.03351, lon: 55.66397, rayonM: 30, riviere: 'roches', src: 'https://www.openstreetmap.org' },
    { id: 'boeuf', nom: 'Bassin Bœuf', lat: -20.9474, lon: 55.5837, rayonM: 30, riviere: 'sainte-suzanne', src: 'https://aroundus.com/p/5352212-bassin-boeuf' },
    { id: 'cormoran', nom: 'Bassin Cormoran', lat: -21.0457, lon: 55.243, rayonM: 20, riviere: 'ravine-saint-gilles', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'bleu-eperon', nom: "Bassin Bleu (L'Éperon)", lat: -21.0477, lon: 55.2568, rayonM: 25, riviere: 'saint-gilles', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'bleu-cilaos', nom: 'Bassin Bleu (Cilaos)', lat: -21.1248, lon: 55.4702, rayonM: 20, riviere: 'saint-etienne', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'salazes', nom: 'Bassin des Salazes', lat: -21.1149, lon: 55.4567, rayonM: 20, src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'bleu-sainte-anne', nom: 'Bassin Bleu (Sainte-Anne)', lat: -21.0829, lon: 55.748, rayonM: 25, src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'nicole', nom: 'Bassin Nicole', lat: -20.9492, lon: 55.5835, rayonM: 18, riviere: 'sainte-suzanne', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'grondin', nom: 'Bassin Grondin', lat: -20.9514, lon: 55.5824, rayonM: 20, riviere: 'sainte-suzanne', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'pilon', nom: 'Bassin Pilon', lat: -20.9666, lon: 55.5756, rayonM: 20, riviere: 'sainte-suzanne', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'cadet', nom: 'Bassin Cadet', lat: -21.1325, lon: 55.6216, rayonM: 20, src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'marie-louise', nom: 'Bassin Marie-Louise', lat: -20.9324, lon: 55.5213, rayonM: 20, riviere: 'pluies', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'orage', nom: "Bassin l'Orage", lat: -20.9409, lon: 55.5206, rayonM: 18, riviere: 'pluies', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'maniquet', nom: 'Bassin de la Cascade Maniquet', lat: -20.9442, lon: 55.4255, rayonM: 20, riviere: 'saint-denis', src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'caverne', nom: 'Bassin Caverne', lat: -21.2033, lon: 55.2812, rayonM: 25, src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'pirogue', nom: 'Bassin Pirogue', lat: -21.2685, lon: 55.3318, rayonM: 35, src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    { id: 'bassin-18', nom: 'Bassin 18', lat: -21.353311, lon: 55.50688, rayonM: 25, src: 'https://mapcarta.com/fr/W372941757 (OpenStreetMap way 372941757, natural=water, water=basin)' },
    { id: 'puits-des-anglais', nom: 'Piscine du Baril (Puits des Anglais)', lat: -21.3686, lon: 55.732, rayonM: 30, src: 'https://nominatim.openstreetmap.org (OpenStreetMap)' },
    // bassins au pied de chutes déjà référencées (même coordonnées, mêmes sources) : vasques réelles décrites par les guides (10 déc. 2026)
    { id: 'pied-grand-galet', nom: 'Bassin de la cascade Grand Galet', lat: -21.31083, lon: 55.6416, rayonM: 28, riviere: 'langevin', src: 'https://www.wikipedia.com/wiki/Grand_Galet_Falls ; https://www.cartedelareunion.fr/les-plus-beaux-bassins-et-piscines-naturelles-de-la-reunion/' },
    { id: 'pied-niagara', nom: 'Bassin de la cascade Niagara', lat: -20.91949, lon: 55.60395, rayonM: 22, riviere: 'sainte-suzanne', src: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/' },
    { id: 'pied-trou-noir', nom: 'Bassin du Trou Noir', lat: -21.33202, lon: 55.642, rayonM: 18, riviere: 'langevin', src: 'https://sitytrail.com/fr/trails/1114697-saintxjoseph--cascade-trou-noir' },
    { id: 'pied-biberon', nom: 'Bassin de la cascade Biberon', lat: -21.11802, lon: 55.62422, rayonM: 20, src: 'https://aroundus.com/p/5352020-cascade-biberon' },
    // coordonnées exactes relevées le 10 déc. 2026
    { id: 'vital', nom: 'Bassin Vital', lat: -20.994685, lon: 55.317194, rayonM: 28, src: 'https://mapcarta.com/fr/W736934485 (OpenStreetMap way 736934485, natural=water, water=lake, environ 140 m d\'altitude, ravine Bassin)' },
    { id: 'diable', nom: 'Bassin du Diable', lat: -20.92361, lon: 55.42556, rayonM: 30, src: 'https://en.wikipedia.org/wiki/Bassin_du_Diable (20°55\'25\"S 55°25\'32\"E, 500 m, Grand Bras, affluent de la rivière Saint-Denis)' },
    { id: 'grand-etang', nom: 'Grand Étang', lat: -21.09611, lon: 55.64028, rayonM: 100, riviere: 'bras-d-annette', src: WIKI + 'Grand_%C3%89tang_(R%C3%A9union)' }
  ];

  // cours réels : points de passage publiés, de l'amont vers l'embouchure. `~` dans `note` = point approximatif (à confirmer sur carte IGN).
  // Entre deux points, tracer() suit le fond de vallée du relief du jeu. Débit relatif `q` : 1 = grande rivière de cirque.
  var COURS = [
    { id: 'mat', nom: 'Rivière du Mât', q: 1, pts: [[-21.0700, 55.4950], [-21.0646, 55.5229], [-21.0276, 55.5390], [-21.0190, 55.5617], [-20.9990, 55.6500], [-20.98056, 55.70000]], note: 'Hell-Bourg (relevé GPS d\'un hébergeur), sortie du canyon du Bras de Caverne (OpenCanyon), embouchure (Wikipédia) ; source et Salazie ~' },
    { id: 'caverne', nom: 'Bras de Caverne', q: .5, pts: [[-21.0417, 55.5457], [-21.0190, 55.5617]], note: 'début et fin du canyon (OpenCanyon), jusqu\'à la rivière du Mât' },
    { id: 'galets', nom: 'Rivière des Galets', q: 1, pts: [[-21.1050, 55.4313], [-21.0880, 55.4276], [-20.95417, 55.27806]], note: 'Marla et La Nouvelle (relevés GPX), embouchure (Wikipédia)' },
    { id: 'saint-etienne', nom: 'Bras de Cilaos / rivière Saint-Étienne', q: 1, pts: [[-21.1346, 55.4717], [-21.3025, 55.4125]], note: 'Cilaos ~, embouchure ~ (pointe de la rivière Saint-Étienne)' },
    { id: 'bras-plaine', nom: 'Bras de la Plaine', q: .6, pts: [[-21.18422, 55.52983], [-21.28512, 55.45636], [-21.3025, 55.4125]], note: 'Grand Bassin (carte topographique), Bras de la Plaine (Mapcarta), rejoint la Saint-Étienne' },
    { id: 'remparts', nom: 'Rivière des Remparts', q: .8, pts: [[-21.2200, 55.5800], [-21.38556, 55.61861]], note: 'source ~ (Piton des Songes), embouchure (Wikipédia)' },
    { id: 'langevin', nom: 'Rivière Langevin', q: .7, pts: [[-21.2750, 55.6300], [-21.31083, 55.6416], [-21.379452, 55.6463235]], note: 'source ~, Grand Galet (Wikipédia), bas de vallée (repère de crue DEAL)' },
    { id: 'marsouins', nom: 'Rivière des Marsouins', q: .9, pts: [[-21.1000, 55.5700], [-21.09094, 55.62027], [-21.03083, 55.71583]], note: 'source ~, Takamaka, embouchure (Wikipédia)' },
    { id: 'roches', nom: 'Rivière des Roches', q: .6, pts: [[-21.0450, 55.6500], [-21.03351, 55.66397], [-21.02268, 55.66931], [-21.00528, 55.70083]], note: 'Bassin La Mer, Bassin La Paix (OpenStreetMap), embouchure (Wikipédia)' },
    { id: 'est', nom: "Rivière de l'Est", q: .6, pts: [[-21.1450, 55.7300], [-21.10611, 55.77028]], note: 'source ~ (720 m d\'altitude, Wikipédia), embouchure (Wikipédia)' },
    { id: 'pluies', nom: 'Rivière des Pluies', q: .55, pts: [[-20.9850, 55.5000], [-20.88278, 55.50222]], note: 'source ~, embouchure (Wikipédia)' },
    { id: 'saint-denis', nom: 'Rivière Saint-Denis', q: .5, pts: [[-20.9950, 55.4300], [-20.87528, 55.44361]], note: 'source ~, embouchure (Wikipédia)' },
    { id: 'sainte-suzanne', nom: 'Rivière Sainte-Suzanne', q: .5, pts: [[-20.9800, 55.5600], [-20.9492, 55.5836], [-20.91949, 55.60395], [-20.9035, 55.6150]], note: 'source ~, Bassin Bœuf, Niagara, embouchure ~' },
    { id: 'saint-gilles', nom: 'Ravine Saint-Gilles', q: .3, pts: [[-21.0300, 55.2800], [-21.04449, 55.24873], [-21.04519, 55.24703], [-21.0583, 55.2208]], note: 'amont ~, Bassin Malheur, Bassin des Aigrettes (OpenStreetMap), embouchure ~' }
  ];
  // Trace chaque cours réel sur le relief : plus court chemin qui reste au fond de vallée et ne remonte pas.
  // land(px,py) = altitude en m ; geoLL(lat,lon) -> [px,py] ; renvoie [{id,nom,pts:[[px,py,alt,débit],...],debit}] comme RELIEF.reseau.
  function tracer(land, W, H, geoLL, cours, o) {
    o = o || {}; var g = o.maille || 4, base = o.debit || 700, nx = Math.floor(W / g) + 1, ny = Math.floor(H / g) + 1, N = nx * ny;
    var e = new Float32Array(N), lm = new Float32Array(N), i, j, a, b;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) e[j * nx + i] = land(i * g, j * g);
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var m = 1e9; for (a = -3; a <= 3; a++) for (b = -3; b <= 3; b++) { var x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < nx && y < ny) { var v = e[y * nx + x]; if (v < m) m = v; } } lm[j * nx + i] = m; }
    function cellule(lat, lon, dernier) {
      var q = geoLL(lat, lon), ci = Math.max(0, Math.min(nx - 1, Math.round(q[0] / g))), cj = Math.max(0, Math.min(ny - 1, Math.round(q[1] / g))), best = cj * nx + ci;
      if (e[best] > 3 || dernier || true) { var bv = e[best] > 0 ? e[best] : 1e9; for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var x = ci + a, y = cj + b; if (x < 0 || y < 0 || x >= nx || y >= ny) continue; var v = e[y * nx + x]; if (v > 0 && v < bv) { bv = v; best = y * nx + x; } } }
      if (e[best] <= 0) { var br = 1e9; for (a = -6; a <= 6; a++) for (b = -6; b <= 6; b++) { var x2 = ci + a, y2 = cj + b; if (x2 < 0 || y2 < 0 || x2 >= nx || y2 >= ny || e[y2 * nx + x2] <= 0) continue; var dd = a * a + b * b; if (dd < br) { br = dd; best = y2 * nx + x2; } } }
      return best;
    }
    var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
    function chemin(s, t) {
      var sx = s % nx, sy = (s - sx) / nx, tx = t % nx, ty = (t - tx) / nx, mar = 28, x0 = Math.max(0, Math.min(sx, tx) - mar), x1 = Math.min(nx - 1, Math.max(sx, tx) + mar), y0 = Math.max(0, Math.min(sy, ty) - mar), y1 = Math.min(ny - 1, Math.max(sy, ty) + mar);
      var dist = new Map(), prev = new Map(), hk = [], hv = [];
      function push(k, v) { var q = hk.length; hk.push(k); hv.push(v); while (q > 0) { var p = (q - 1) >> 1; if (hk[p] <= hk[q]) break; var tk = hk[q]; hk[q] = hk[p]; hk[p] = tk; var tv = hv[q]; hv[q] = hv[p]; hv[p] = tv; q = p; } }
      function pop() { var v = hv[0], lk = hk.pop(), lv = hv.pop(); if (hk.length) { hk[0] = lk; hv[0] = lv; var q = 0, n = hk.length; for (;;) { var l = 2 * q + 1, r = l + 1, mm = q; if (l < n && hk[l] < hk[mm]) mm = l; if (r < n && hk[r] < hk[mm]) mm = r; if (mm === q) break; var tk = hk[q]; hk[q] = hk[mm]; hk[mm] = tk; var tv = hv[q]; hv[q] = hv[mm]; hv[mm] = tv; q = mm; } } return v; }
      dist.set(s, 0); push(0, s);
      while (hk.length) {
        var c = pop(), dc = dist.get(c); if (c === t) break;
        var cx = c % nx, cy = (c - cx) / nx;
        for (var d = 0; d < 8; d++) {
          var ax = cx + DX[d], ay = cy + DY[d]; if (ax < x0 || ax > x1 || ay < y0 || ay > y1) continue;
          var n2 = ay * nx + ax, en = e[n2]; if (en <= 0 && n2 !== t) continue;
          var len = d < 4 ? 1 : 1.414, fond = Math.max(0, en - lm[n2]), mont = Math.max(0, en - e[c]);
          var cout = len * (1 + 0.08 * fond) + 0.6 * mont;
          var nd = dc + cout; if (!dist.has(n2) || nd < dist.get(n2)) { dist.set(n2, nd); prev.set(n2, c); push(nd, n2); }
        }
      }
      if (!prev.has(t) && s !== t) return null;
      var out = [], cur = t; while (cur !== undefined) { out.push(cur); cur = prev.get(cur); } return out.reverse();
    }
    var res = [];
    cours.forEach(function (c) {
      var cells = [];
      for (var k = 0; k + 1 < c.pts.length; k++) {
        var s0 = cellule(c.pts[k][0], c.pts[k][1], false), t0 = cellule(c.pts[k + 1][0], c.pts[k + 1][1], k + 2 === c.pts.length);
        var ch = chemin(s0, t0); if (!ch) { if (o.rapport) o.rapport.push({ id: c.id, segment: k, de: [s0 % nx, Math.floor(s0 / nx), Math.round(e[s0])], a: [t0 % nx, Math.floor(t0 / nx), Math.round(e[t0])] }); cells = null; break; }
        cells = cells.concat(cells.length ? ch.slice(1) : ch);
      }
      if (!cells || cells.length < 4) { if (o.rapport) o.rapport.push({ id: c.id, court: cells ? cells.length : 0 }); return; }
      var n = cells.length, pts = cells.map(function (cc, idx) { var px = (cc % nx) * g, py = Math.floor(cc / nx) * g, t = idx / (n - 1); return [px, py, Math.max(0, e[cc]), Math.round(Math.max(130, base * (c.q || .5) * (.25 + .75 * t)))]; });
      res.push({ id: c.id, nom: c.nom, pts: pts, debit: pts[n - 1][3] });
    });
    return res;
  }

  function dist2(a, b) { var dx = a[0] - b[0], dz = a[1] - b[1]; return Math.sqrt(dx * dx + dz * dz); }
  // point du tracé le plus proche de (x,z) ; pts = [[x,z,...],...] ; renvoie { i, d } (d dans l'unité des points)
  function plusProche(pts, x, z) {
    var best = Infinity, bi = -1;
    for (var i = 0; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - x, pts[i][1] - z); if (d < best) { best = d; bi = i; } }
    return { i: bi, d: bi < 0 ? Infinity : best };
  }
  // écart de chaque lieu réel au tracé calculé : conv(lat,lon) -> [x,z] en km ; pts = tous les points de tous les tracés
  function ecarts(lieux, pts, conv) {
    return lieux.map(function (l) { var q = conv(l.lat, l.lon), p = plusProche(pts, q[0], q[1]); return { id: l.id, nom: l.nom, distKm: p.d, i: p.i }; });
  }
  // bilan : quels lieux sont plus loin que tolKm d'un tracé
  function bilan(liste, tolKm) {
    var hors = liste.filter(function (e) { return !(e.distKm <= tolKm); });
    var max = liste.reduce(function (m, e) { return Math.max(m, e.distKm); }, 0);
    return { total: liste.length, conformes: liste.length - hors.length, hors: hors, maxKm: max, tolKm: tolKm };
  }
  // ancrage : si un tracé passe à moins de rayonKm du lieu réel, on le pose sur ce tracé ; sinon on garde la position réelle
  function ancrer(lieu, pts, conv, rayonKm) {
    var q = conv(lieu.lat, lieu.lon), p = plusProche(pts, q[0], q[1]);
    if (p.i >= 0 && p.d <= rayonKm) return { x: pts[p.i][0], z: pts[p.i][1], i: p.i, ancre: true, distKm: p.d };
    return { x: q[0], z: q[1], i: -1, ancre: false, distKm: p.d };
  }

  var SAVOIR = {
    sujet: 'hydrographie-reelle', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-hydro-reunion.js',
    resume: 'Les rivières, chutes et bassins nommés de La Réunion ont une position réelle. Le réseau calculé par le relief est plausible mais pas la carte : on mesure l\'écart à la réalité et on ancre les lieux nommés sur le tracé le plus proche.',
    regles: [
      'Un lieu nommé (chute, bassin, embouchure) est posé à ses coordonnées publiées, jamais « à peu près ».',
      'Mesurer d\'abord : ecarts() puis bilan() ; ne jamais dire « conforme » sans chiffre.',
      'Si un tracé calculé passe à moins de rayonKm, ancrer() pose le lieu dessus ; sinon on garde la position réelle et on le dit.',
      'Quand deux sources donnent deux valeurs (hauteur du Voile de la Mariée : filets de 1 000 m d\'altitude, chute visible d\'environ 20 m), garder les deux dans le texte et ne pas inventer.',
      'Retirer les chutes calculées qui doublent une chute nommée proche.'
    ],
    sources: [{ titre: 'Rivières et chutes de La Réunion (Wikipedia, fiches Sandre)', url: 'https://en.wikipedia.org/wiki/Rivi%C3%A8re_des_Remparts' }, { titre: 'Piscines et cascades de La Réunion (Île de La Réunion Tourisme)', url: 'https://en.reunion.fr/discover/pools-and-waterfalls-on-reunion-island/' }]
  };
  var API = { version: '1.1', COURS: COURS, tracer: tracer, RIVIERES: RIVIERES, CHUTES: CHUTES, BASSINS: BASSINS, plusProche: plusProche, ecarts: ecarts, bilan: bilan, ancrer: ancrer, dist2: dist2 };
  global.KwFX_HYDRO = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
