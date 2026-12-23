/* KwFX Envahissantes 1.0 : le goyavier, le longose et la vigne marronne gagnent la forêt de La Réunion, année après année, et ce que change l'arrachage.
   Calcul pur (testé sous Node) sur le carré de 32 m de KwFX_SOUSBOIS (à charger avant) : la lumière vient des vraies feuilles de la forêt, un cyclone ouvre une trouée,
   chaque pied de goyavier, chaque demi-mètre de longose et de vigne pousse, s'étend, fait de l'ombre ; les jeunes arbres de l'île lèvent ou non ; on coupe, on arrache, on revient, on replante.
   Chaque nombre est « source » (mesuré, lieu dit), « calcul » ou « repère » (à faire relire). Ce n'est ni une prévision ni un mode d'emploi de chantier. */
(function (global) {
  'use strict';
  var VERSION = '1.0', X = global.KwFX_SOUSBOIS || (typeof require !== 'undefined' ? require('./kwelafe-fx-sousbois.js') : null), C = 32, N = 64, PAS = C / N, HA = 10000 / (C * C), PI = Math.PI;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; } function mel(a, b, t) { return a + (b - a) * t; } function mod(a, n) { return ((a % n) + n) % n; }
  function alea(g) { var s = g | 0; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function ecart(a, b) { var d = Math.abs(a - b) % C; return d > C / 2 ? C - d : d; } function loin(x, z, p) { return Math.hypot(ecart(x, p.x), ecart(z, p.z)); }
  function sat(l, m) { return l / (l + m); }

  var LIEUX = {
    bas: { nom: 'La forêt des Bas', lieu: 'Vers 150 m, dans le Sud', foret: 'bas', alt: 150, goyavier: 1, longose: 0, vigne: 1, mouche: true, dit: 'Ici, le goyavier attend à l\'ombre et la vigne marronne guette les trouées.' },
    nuages: { nom: 'La forêt de nuages', lieu: 'Entre 1 300 et 1 500 m', foret: 'nuages', alt: 1400, goyavier: .55, longose: 1, vigne: .25, mouche: false, dit: 'Ici, le longose couvre le sol et le goyavier monte entre les fanjans. La vigne marronne ne fait plus de fruits à cette altitude.' }
  };
  /* k : ombre faite par mètre carré de feuilles */
  var ESPECES = {
    goyavier: { nom: 'Goyavier', latin: 'Psidium cattleianum', couleur: '#d8574a', d_ou: 'Venu du Brésil, vu à La Réunion en 1818.', dit: 'Ses fruits rouges sont bons et les oiseaux sèment ses graines. Il supporte l\'ombre, puis repart de la souche dès qu\'on le coupe.', geste: 'Un petit pied s\'arrache à la main. Un grand se coupe, puis il faut sortir la souche : sinon elle refait plusieurs tiges.' },
    longose: { nom: 'Longose', latin: 'Hedychium gardnerianum', couleur: '#f0b83c', d_ou: 'Venu de l\'Himalaya, planté pour ses fleurs.', dit: 'Ses tiges de rhizome se touchent et ferment le sol. Sous ses feuilles, il reste un dixième de la lumière.', geste: 'On sort le rhizome entier et on ne le laisse jamais à terre : un morceau oublié repart.' },
    vigne: { nom: 'Vigne marronne', latin: 'Rubus alceifolius', couleur: '#8f6bd1', d_ou: 'Venue d\'Asie du Sud-Est, aussi appelée raisin marron.', dit: 'Ses graines dorment dans le sol. Un arbre tombe, la lumière entre, et la ronce remplit la trouée.', geste: 'On coupe au pied et on sort la souche. Une petite trouée se referme mieux qu\'une grande.' }
  };
  var ACTIONS = {
    rien: { nom: 'Ne rien faire', dit: 'On regarde ce qui arrive.' },
    couper: { nom: 'Couper une seule fois', dit: 'On coupe tout au ras du sol, puis on s\'en va.' },
    arracher: { nom: 'Arracher une seule fois', dit: 'On sort les souches et les rhizomes, puis on s\'en va.' },
    suivre: { nom: 'Arracher et revenir', dit: 'On arrache, puis on repasse chaque année pendant cinq ans et tous les trois ans après.' },
    replanter: { nom: 'Arracher, replanter, revenir', dit: 'On fait de même et on plante un jeune arbre de l\'île par mètre carré.' }
  };
  var SOURCES = {
    makes: ['Zones humides infos 46, 2004, réserve des Makes (La Réunion)', ''], onf: ['ONF, bilan des opérations de lutte à La Réunion', 'https://especes-envahissantes-outremer.fr/wp-content/uploads/2017/03/rapport_bilan_lutte_eee_onf_reunion.pdf'],
    baret: ['Baret et al., 2008, Mare Longue (La Réunion)', 'https://univ-reunion.hal.science/hal-01199363'], mouche: ['Suivi de la mouche bleue à La Réunion, 2010 à 2015, Biological Control, 2021', 'https://www.sciencedirect.com/science/article/pii/S1049964421001407'],
    hawai: ['Denslow, 2024, forêts d\'Hawaï', 'https://zenodo.org/records/10893694'], guide: ['Guide pour la restauration écologique, La Réunion', 'https://especes-envahissantes-outremer.fr/wp-content/uploads/2017/03/guide_restauration_ecologique_reunion.pdf']
  };
  /* les réglages : [valeur, preuve, d'où] */
  var R = {
    plein: [22, 'calcul', 'tiges de longose par m² d\'un tapis fermé : 70 t/ha arrachées aux Makes, 320 g par tige avec son rhizome (repère)'], tige: [.32, 'repère', 'kg par tige de longose, rhizome compris'],
    ombreL: [2.30, 'source', 'les feuilles du longose prennent 90 % de la lumière (Makes)'], jourL: [70 / 230, 'source', 'tonnes de longose arrachées par personne et par jour (70 t/ha, 230 jours, Makes)'],
    euro: [21315 / 230, 'source', 'euros par jour de travail (21 315 €/ha, Makes, 2004)'],
    pousseL: [.55, 'repère', 'multiplication du longose sur place, par an'], bordL: [.10, 'repère', 'avancée du tapis par les rhizomes, en m par an (Açores : 3 à 6 cm par article, un à quatre articles par an)'], graineL: [.009, 'repère', 'jeunes longoses semés par les oiseaux, par m² et par an'],
    pousseG: [.42, 'repère', 'hauteur gagnée par le goyavier en pleine lumière, m par an'], graineG: [.020, 'repère', 'jeunes goyaviers venus d\'ailleurs, par m² et par an'], semisG: [.030, 'repère', 'jeunes levés sous les fruits, par tige adulte et par an'], maxG: [3.2, 'source', 'tiges par m² dans un fourré : 3 à 9 (Hawaï)'], rejets: [2.4, 'repère', 'tiges refaites par une souche coupée'],
    litV: [.10, 'source', 'la vigne ne lève que dans une trouée d\'au moins 5 m² (Mare Longue) ; seuil de lumière en repère'], pousseV: [.95, 'repère', 'multiplication de la vigne en pleine lumière'], bordV: [.9, 'repère', 'avancée de la vigne par ses tiges qui se marcottent, m par an'], mangeV: [.155, 'calcul', 'part de vigne mangée chaque année par la mouche bleue : 52 % de couvert puis 22 % en cinq ans'],
    mort: [.011, 'repère', 'part des grands arbres qui meurent chaque année'], trouee: [.056, 'source', 'part de la forêt en trouée à Mare Longue'], leve: [.85, 'repère', 'jeunes arbres de l\'île qui lèvent, par m² et par an, en bonne lumière'], serre: [.9, 'source', 'jusqu\'à 90 % de plantules en moins sous le longose (Nouvelle-Zélande)'],
    coupeG: [500, 'repère', 'tiges de goyavier coupées par personne et par jour'], arracheG: [150, 'repère', 'tiges arrachées avec leur souche par personne et par jour'], jourV: [90, 'repère', 'jours par hectare de vigne fermée, souches comprises'], passage: [6, 'repère', 'jours par hectare pour parcourir et surveiller'], oubli: [.07, 'repère', 'part oubliée à chaque passage']
  };
  function v(k) { return R[k][0]; }
  var ADULTE = { bas: ['maigre', 'natte-2', 'pomme'], nuages: ['mapou', 'mahot', 'tan'] };

  function vivre(o) {
    var id = LIEUX[o.lieu] ? o.lieu : 'nuages', L = LIEUX[id], F = X.FORETS[L.foret], M = o.modeles, S0 = X.simuler({ foret: L.foret, modeles: M, graine: o.graine }), rd = alea((o.graine || 1) * 6151 + L.alt), rl = alea((o.graine || 1) * 977 + 3), duree = o.duree || 60, action = ACTIONS[o.action] ? o.action : 'rien', quand = o.quand == null ? 30 : o.quand, cyclone = o.cyclone === false ? 0 : (o.anCyclone || 6), mouche = L.mouche && o.mouche !== false;
    var T = S0.arbres.map(function (a) { return Object.assign({}, a); }), G = [], lo = new Float32Array(N * N), vi = new Float32Array(N * N), hv = new Float32Array(N * N), pl = new Float32Array(N * N), LU = null, H = { lieu: id, action: action, quand: quand, cyclone: cyclone, mouche: mouche, duree: duree, depart: S0, annees: [], jours: 0, tonnes: 0 }, S = S0, no = T.length, i, j, an;
    var trou = o.trouee || { x: -4.5, z: -5.5 }, X0 = function (q) { return (q + .5) * PAS - C / 2; }, cel = function (x, z) { return mod(Math.floor((z + C / 2) / PAS), N) * N + mod(Math.floor((x + C / 2) / PAS), N); };
    /* la lumière donnée par la forêt, à quatre hauteurs, par demi-mètre */
    var NIV = [0, 1, 2.5, 4.5], seuilV = L.vigne < 1 ? .085 : .055;
    function lumiere() { /* un cyclone arrache aussi des feuilles partout : la forêt laisse passer plus de lumière pendant deux ans (Mare Longue, 2002) */
      var pl2 = cyclone && an >= cyclone && an < cyclone + 2 ? 1.9 : 1; LU = NIV.map(function (h) { var A = new Float32Array(N * N); for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) A[j * N + i] = Math.min(1, S.lire(S.ciel, X0(i), h, X0(j)) * pl2); return A; }); }
    function ciel(c, h) { var k = 0; while (k < 2 && h > NIV[k + 1]) k++; return mel(LU[k][c], LU[k + 1][c], borne((h - NIV[k]) / (NIV[k + 1] - NIV[k]), 0, 1)); }
    function refaire() { S = X.simuler({ foret: L.foret, modeles: M, graine: o.graine, arbres: T, reglage: S0.feuilles, perchees: [], tapis: [] }); lumiere(); }
    lumiere();
    /* l'invasion a déjà commencé : quelques pieds */
    function semerG(x, z, h, t) { G.push({ x: mod(x + C / 2, C) - C / 2, z: mod(z + C / 2, C) - C / 2, h: h, t: t || 1, a: 0, r: rl(), no: no++ }); }
    var debut = { bas: 60, nuages: 40 }[id]; for (i = 0; i < debut; i++) semerG((rl() - .5) * C, (rl() - .5) * C, .2 + 1.6 * rl(), 1); if (L.longose) for (i = 0; i < 9; i++) lo[cel((rl() - .5) * C, (rl() - .5) * C)] = 3 + 5 * rl(); for (i = 0; i < N * N; i++) pl[i] = 1.6 + 1.6 * rl();
    /* ce que les envahissantes laissent passer, au ras du sol et sous leurs têtes */
    var ombG = new Float32Array(N * N), dens = new Float32Array(N * N);
    function ombres() { ombG.fill(0); dens.fill(0); G.forEach(function (g) { var ra = .35 + .26 * g.h, n = Math.ceil(ra / PAS), a = Math.floor((g.x + C / 2) / PAS), b = Math.floor((g.z + C / 2) / PAS), k = 0, W = []; for (var q = -n; q <= n; q++) for (var p = -n; p <= n; p++) if (Math.hypot(p, q) * PAS <= ra + .2) W.push(mod(b + q, N) * N + mod(a + p, N)); k = feuilG(g) / (W.length * PAS * PAS); W.forEach(function (c) { ombG[c] += k; dens[c] += g.t / (W.length * PAS * PAS); }); }); }
    function feuilG(g) { return .115 * g.t * Math.pow(g.h, 1.35); }                       /* m² de feuilles d'un pied (repère) */
    function sous(c) { return Math.exp(-.62 * ombG[c] - v('ombreL') * Math.min(1, lo[c] / v('plein')) - 2.6 * vi[c]); }
    function bilan(jours, geste) {
      ombres(); var s = 0, sv = 0, jeunes = 0, cou = 0, ls = 0, lf = 0, vg = 0, tg = 0, pr = 0, c; for (c = 0; c < N * N; c++) { var e = sous(c); lf += LU[0][c]; ls += LU[0][c] * e; var gz = 1 - Math.exp(-.62 * ombG[c]), lz = Math.min(1, lo[c] / 9), k = 1 - (1 - gz) * (1 - lz) * (1 - vi[c]); cou += k; vg += vi[c]; tg += lo[c]; pr += pl[c]; } var n2 = N * N, tiges = G.reduce(function (a, g) { return a + g.t; }, 0);
      T.forEach(function (a) { if (a.jeune) jeunes++; else s++; }); return { an: an, couvert: cou / n2, tiges: tiges * HA, longose: tg / n2 * v('tige') * 10, vigne: vg / n2, foret: lf / n2, sol: ls / n2, plantules: pr / n2, grands: s * HA, jeunes: jeunes * HA, jours: H.jours, jourAn: jours * HA, geste: geste, tonnes: H.tonnes };
    }
    function photo(jours, geste) { var b = bilan(jours || 0, geste || null); H.annees.push({ bilan: b, arbres: T.slice(), goyaviers: G.map(function (g) { return Object.assign({}, g); }), longose: Uint8Array.from(lo, function (q) { return Math.round(Math.min(25, q) * 10); }), vigne: Uint8Array.from(vi, function (q) { return Math.round(q * 250); }), hv: Uint8Array.from(hv, function (q) { return Math.round(q * 40); }), plantules: Uint8Array.from(pl, function (q) { return Math.round(Math.min(12, q) * 20); }) }); return b; }
    /* le travail : ce qu'on enlève, en jours par hectare */
    function travailler(gestes, suivi) {
      var j = 0, n = 0, t = 0, vg = 0, ou = suivi ? v('oubli') * 1.6 : v('oubli'), c; G.forEach(function (g) { n += g.t; }); for (c = 0; c < N * N; c++) { t += lo[c] * PAS * PAS * v('tige') / 1000; vg += vi[c] * PAS * PAS / 10000; }
      if (gestes === 'couper') { G.forEach(function (g) { g.t = Math.max(1, Math.round(g.t * (g.h > .6 ? 1 + (v('rejets') - 1) * rd() : 1))); g.h = .12; g.coupe = 1; }); for (c = 0; c < N * N; c++) { lo[c] *= .30; vi[c] *= .18; hv[c] *= .2; } j = n / v('coupeG') + t / v('jourL') * .35 + vg * v('jourV') * .4; }
      else { G = G.filter(function (g) { return rd() < ou * (g.h < .5 ? 2.2 : 1); }); G.forEach(function (g) { g.t = 1; g.h = Math.min(g.h, .3); }); for (c = 0; c < N * N; c++) { lo[c] = rd() < ou * 1.3 ? Math.min(lo[c], 1.2) : 0; vi[c] *= rd() < ou ? .25 : 0; hv[c] *= .2; } j = n / v('arracheG') + t / v('jourL') + vg * v('jourV'); H.tonnes += t * HA; }
      j += v('passage') / HA; H.jours += j * HA; return j;
    }
    an = 0; photo();
    for (an = 1; an <= duree; an++) {
      var change = false, jours = 0, geste = null, jmp = false;
      /* le cyclone couche un groupe d'arbres ; ailleurs, un arbre meurt de temps en temps */
      if (an === cyclone) { var grands = T.filter(function (a) { return !a.jeune; }).sort(function (a, b) { return loin(a.x, a.z, trou) - loin(b.x, b.z, trou); }), tombe = {}; grands.forEach(function (a) { if (loin(a.x, a.z, trou) < 5) tombe[a.no] = 1; }); T = T.filter(function (a) { return !tombe[a.no] && !(a.jeune && loin(a.x, a.z, trou) < 4.4 && rd() < .75); }); H.tombes = grands.filter(function (a) { return tombe[a.no]; }).map(function (a) { return { x: a.x, z: a.z, h: a.h, r0: a.r0, tour: a.tour, an: an }; }); change = jmp = true; }
      T = T.filter(function (a) { if (a.jeune || rd() > v('mort')) return true; change = true; return false; });
      ombres(); var dV = new Float32Array(N * N), dL = new Float32Array(N * N), c, h, e, l;
      /* le goyavier : il pousse à l'ombre, fait des rejets, sème */
      G.forEach(function (g) { g.a++; c = cel(g.x, g.z); l = ciel(c, g.h) * Math.exp(-.45 * Math.max(0, ombG[c] - .115 * g.t) - (g.h < 1.4 ? v('ombreL') * Math.min(1, lo[c] / v('plein')) : 0) - (g.h < hv[c] ? 2.4 * vi[c] : 0)); g.l = l; g.h += v('pousseG') * L.goyavier * (.35 + .65 * g.r) * sat(l, .022) * (1 - g.h / 6.5) * (g.coupe ? 2.4 : 1); if (g.h > 1.2) g.coupe = 0; if (g.t < 6 && g.h > 1 && dens[c] < v('maxG') && rd() < .16 * sat(l, .02)) g.t++; });
      G = G.filter(function (g) { return !(g.l < .0035 && rd() < .35) && !(dens[cel(g.x, g.z)] > v('maxG') * 1.3 && g.h < 1.5 && rd() < .4); });
      var meres = G.filter(function (g) { return g.h > 1.8; }), nb = v('graineG') * C * C * L.goyavier; meres.forEach(function (g) { nb += v('semisG') * g.t * L.goyavier; }); for (i = 0; i < nb; i++) { var m = meres.length && rd() < .7 ? meres[Math.floor(rd() * meres.length)] : null, x = m ? m.x + (rd() + rd() - 1) * 5 : (rd() - .5) * C, z = m ? m.z + (rd() + rd() - 1) * 5 : (rd() - .5) * C; c = cel(x, z); l = LU[0][c] * sous(c); if (rd() < sat(l, .010) && dens[c] < v('maxG')) semerG(x, z, .12, 1); }
      /* le longose : le tapis s'épaissit, avance par ses rhizomes, saute avec les oiseaux */
      if (L.longose) for (j = 0; j < N; j++) for (i = 0; i < N; i++) { c = j * N + i; l = LU[1][c] * Math.exp(-.62 * ombG[c] - 1.6 * vi[c]); var mx = v('plein') * sat(l, .012), q = lo[c]; if (q > .05) { dL[c] += q * v('pousseL') * (1 - q / Math.max(.5, mx)); if (q > 5) { var f = v('bordL') / PAS * q * .30; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var k = mod(j + d[1], N) * N + mod(i + d[0], N); if (lo[k] < q * .7) dL[k] += f * .5; }); } } else if (rd() < v('graineL') * PAS * PAS * sat(l, .03) * 1.4) dL[c] += 1; }
      /* la vigne : elle lève dans la lumière, recouvre, puis cède quand la forêt se referme ; la mouche bleue la mange */
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { c = j * N + i; l = LU[1][c] * Math.exp(-.5 * ombG[c]); q = vi[c]; if (q > .004) { dV[c] += l > seuilV ? q * v('pousseV') * mel(.22, 1, L.vigne) * borne((l - seuilV) * 14, 0, 1) * (1 - q) : -q * .22; if (q > .25 && l > seuilV) { var w = v('bordV') / PAS * .055 * q; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var k = mod(j + d[1], N) * N + mod(i + d[0], N); if (LU[1][k] > seuilV) dV[k] += w * (1 - vi[k]); }); } if (mouche) dV[c] -= q * v('mangeV') * 1.6; hv[c] += ((.5 + 2.1 * q) * (q > .1 ? 1 : .3) - hv[c]) * .4; } else if (l > v('litV') && rd() < .10 * L.vigne * PAS * PAS * 4) dV[c] += .06; }
      for (c = 0; c < N * N; c++) { lo[c] = borne(lo[c] + dL[c], 0, 25); vi[c] = borne(vi[c] + dV[c], 0, 1); if (vi[c] < .003) vi[c] = hv[c] = 0; }
      /* les gestes */
      if (action !== 'rien' && an >= quand) { var d = an - quand; if (d === 0) { jours = travailler(action === 'couper' ? 'couper' : 'arracher'); geste = action === 'couper' ? 'Tout est coupé' : 'Tout est arraché'; if (action === 'replanter') { for (i = 0; i < Math.round(C * C * .5); i++) planter(true); jours += C * C / 120; H.jours += C * C / 120 * HA; geste = 'Arraché et replanté'; } jmp = true; } else if ((action === 'suivre' || action === 'replanter') && (d <= 5 || d % 3 === 0)) { jours = travailler('arracher', true); geste = 'On repasse'; } }
      /* les plantes de l'île : les plantules lèvent, attendent, puis quelques-unes montent */
      ombres(); for (c = 0; c < N * N; c++) { e = sous(c); l = LU[0][c] * e; var ser = v('serre') * Math.min(1, lo[c] / v('plein')); pl[c] = borne(pl[c] * .80 + v('leve') * sat(l, .012) * (1 - ser) * (.6 + .8 * rd()), 0, 12); }
      function planter(main) { var x = (rd() - .5) * C, z = (rd() - .5) * C, m = F.jeunes[0], B = M.arbres[m], h = main ? .7 : .75; if (T.some(function (a) { return Math.hypot(ecart(a.x, x), ecart(a.z, z)) < (a.jeune ? .45 : a.r0 + .35); })) return; T.push({ no: no++, e: m, x: x, z: z, y: X.sol(x, z) - .03, h: h, s: h / B.h, tour: rd() * 6.2832, forme: rd(), r: B.r * h / B.h, r0: B.r0 * h / B.h, jeune: true, plante: null, main: !!main }); }
      var jn = T.filter(function (a) { return a.jeune; }).length, but = F.jeunes[1] / HA; for (i = 0; i < 26; i++) { var xx = (rd() - .5) * C, zz = (rd() - .5) * C; c = cel(xx, zz); if (jn < but * 1.5 && rd() < pl[c] / 26 * sat(LU[1][c] * sous(c), .02)) { planter(false); jn++; } }
      T = T.map(function (a) { if (!a.jeune) return a; c = cel(a.x, a.z); l = ciel(c, a.h) * Math.exp(-(a.h < 3 ? .5 * ombG[c] : .15 * ombG[c]) - (a.h < 1.5 ? 2.3 * Math.min(1, lo[c] / v('plein')) : 0) - (a.h < hv[c] + .3 ? 2.6 * vi[c] : 0)); if (l < .004 && rd() < .10 || a.h > hv[c] * .5 && vi[c] > .7 && rd() < .06) { return null; } var h = a.h + .36 * sat(l, id === 'bas' ? .30 : .50) * (a.main ? 1.15 : 1), q = Object.assign({}, a), e = a.e, B = M.arbres[e]; if (h > (id === 'bas' ? 5.2 : 4.2)) { e = ADULTE[id][Math.floor(a.forme * 3)]; B = M.arbres[e]; q.jeune = false; change = true; } q.e = e; q.h = h; q.s = h / B.h; q.r = B.r * q.s; q.r0 = B.r0 * q.s; return q; }).filter(Boolean);
      /* un arbre devenu grand continue de monter */
      T = T.map(function (a) { if (a.jeune || a.no < S0.arbres.length && !S0.arbres[a.no].jeune) return a; c = cel(a.x, a.z); var h = Math.min(F.toit * 1.0, a.h + .34 * sat(ciel(c, Math.min(4.4, a.h)), .15)), B = M.arbres[a.e]; return Object.assign({}, a, { h: h, s: h / B.h, r: B.r * h / B.h, r0: B.r0 * h / B.h }); });
      if (jmp || an % 4 === 0 || an === cyclone + 2) refaire(); photo(jours, geste);
    }
    H.reglage = S0.feuilles; return H;
  }

  /* ---------- d'une année à la scène : les arbres, et chaque plante posée ---------- */
  function scene(H, an, modeles) {
    var A = H.annees[borne(Math.round(an), 0, H.duree)], L = LIEUX[H.lieu], P = [], plus = [], i, j, viv = {}; A.arbres.forEach(function (a) { viv[a.no] = 1; }); var X0 = function (q) { return (q + .5) * PAS - C / 2; }, rh = function (c, k) { return ((Math.imul(c + 1, 374761393) ^ Math.imul(k + 7, 668265263)) >>> 0) % 9973 / 9973; };
    A.goyaviers.forEach(function (g) { var f = g.h < .75 ? 'goyavier-0' : g.h < 2.4 ? 'goyavier-1' : 'goyavier-2', h0 = { 'goyavier-0': .55, 'goyavier-1': 1.7, 'goyavier-2': 4.2 }[f], s = g.h / h0, l = Math.min(1.35, s * mel(.75, 1.18, Math.min(1, (g.t - 1) / 4))); P.push({ e: f, x: g.x, y: X.sol(g.x, g.z) - .03, z: g.z, sy: s, sx: l, tour: g.r * 6.2832, qui: 'goyavier', h: g.h, tiges: g.t }); plus.push([g.x, g.h * .75, g.z, .115 * g.t * Math.pow(g.h, 1.35)]); });
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var c = j * N + i, q = A.longose[c] / 10, x = X0(i) + (rh(c, 1) - .5) * .42, z = X0(j) + (rh(c, 2) - .5) * .42, w = A.vigne[c] / 250;
      if (q > .6 && rh(c, 3) < Math.min(1, .16 + q / 19)) { var t = mel(.55, 1.12, Math.min(1, q / 16)) * mel(.85, 1.15, rh(c, 4)); P.push({ e: q > 9 && rh(c, 10) < .07 ? 'longose-fleur' : 'longose', x: x, y: X.sol(x, z) - .04, z: z, sy: t, sx: mel(.8, 1.1, rh(c, 5)), tour: rh(c, 6) * 6.2832, qui: 'longose', h: 1.6 * t, tiges: q }); } if (q > .5) plus.push([x, .9, z, 4.6 * Math.min(1, q / 22) * PAS * PAS]);
      if (w > .06) { if (rh(c, 7) < .10 + .34 * w) { var hh = A.hv[c] / 40, u = mel(.6, 1.15, w) * mel(.85, 1.2, rh(c, 8)); P.push({ e: 'vigne', x: x, y: X.sol(x, z) - .05, z: z, sy: borne(hh / 1.35, .35, 1.9), sx: u, tour: rh(c, 9) * 6.2832, qui: 'vigne', h: hh, tiges: w }); } plus.push([x, 1.1, z, 5.2 * w * PAS * PAS]); }
      var p = A.plantules[c] / 20 * PAS * PAS; if (rh(c, 11) < p * .55 && w < .5) { var tt = mel(.6, 1.5, rh(c, 12)); P.push({ e: 'plantule', x: x, y: X.sol(x, z) - .01, z: z, sy: tt, sx: tt, tour: rh(c, 13) * 6.2832, qui: 'plantule', h: .28 * tt }); } }
    (H.tombes || []).forEach(function (t) { var age = A.bilan.an - t.an; if (age < 0 || age > 26 || t.r0 < .06) return; var k = 1 - age / 34; P.push({ e: 'tronc', x: t.x, y: X.sol(t.x, t.z) + t.r0 * .4 * k, z: t.z, sy: t.r0 / .16 * k, sx: t.r0 / .16 * k, sz: Math.min(8.5, t.h * .62) / 6, tour: t.tour, qui: 'tronc', h: t.h }); });
    var S0 = H.depart; return X.simuler({ foret: L.foret, modeles: modeles, arbres: A.arbres, reglage: H.reglage, plus: plus, semis: P, perchees: S0.perchees.filter(function (p) { return viv[S0.arbres[p.arbre].no]; }), tapis: S0.tapis.filter(function (p) { var c = mod(Math.floor((p.z + 16) / PAS), N) * N + mod(Math.floor((p.x + 16) / PAS), N); return A.longose[c] < 60 && A.vigne[c] < 100; }) });
  }
  /* la carte vue du ciel : pour chaque demi-mètre, ce qui domine (0 rien, 1 goyavier, 2 longose, 3 vigne) et combien */
  function carte(H, an) { var A = H.annees[borne(Math.round(an), 0, H.duree)], K = new Uint8Array(N * N), Q = new Float32Array(N * N), G = new Float32Array(N * N); A.goyaviers.forEach(function (g) { var ra = .3 + .24 * g.h, n = Math.ceil(ra / PAS), a = Math.floor((g.x + 16) / PAS), b = Math.floor((g.z + 16) / PAS); for (var q = -n; q <= n; q++) for (var p = -n; p <= n; p++) if (Math.hypot(p, q) * PAS <= ra) { var c = mod(b + q, N) * N + mod(a + p, N); G[c] = Math.min(1, G[c] + .25 + .12 * g.t); } }); for (var c = 0; c < N * N; c++) { var l = Math.min(1, A.longose[c] / 90), w = A.vigne[c] / 250, m = Math.max(G[c], l, w); if (m < .1) continue; K[c] = m === w ? 3 : m === l ? 2 : 1; Q[c] = m; } return { n: N, quoi: K, force: Q }; }

  /* ---------- ce qui est comparé au terrain ---------- */
  function lambda(H, a, b) { var x = H.annees[a].bilan.tiges, y = H.annees[b].bilan.tiges; return Math.pow(y / Math.max(1, x), 1 / (b - a)); }
  function controle(H) {
    var A = H.annees, L = [], f = A[H.duree].bilan, fin = H.action === 'rien' ? H.duree : Math.max(1, H.quand - 1), av = A[fin].bilan; function met(q, u, a, b, c, d, usage) { L.push({ quoi: q, unite: u, min: a, max: b, calcul: c, de: d, usage: usage, dedans: c >= a && c <= b }); }
    /* le goyavier entre 9 500 et 26 600 tiges : la vitesse mesurée */
    var a = -1, b = -1; for (var i = 0; i <= fin; i++) { if (a < 0 && A[i].bilan.tiges >= 5000) a = i; if (b < 0 && A[i].bilan.tiges >= 15000) b = i; } if (a >= 0 && fin - a >= 6) { if (b < 0) b = fin; if (b - a > 3) met('Goyavier : multiplication par an quand le fourré se forme', '', 1.03, 1.17, lambda(H, a, b), 'Hawaï, Denslow 2024', 'contrôle'); }
    if (H.lieu === 'nuages') { var mx = 0, k = 0, S = A[fin]; S.longose.forEach(function (q) { if (q > 120) { mx += q / 10; k++; } }); if (k > 60) met('Longose : tonnes par hectare là où le tapis est fermé', 't', 45, 75, mx / k * v('tige') * 10, 'réserve des Makes, 2004', 'réglage'); }
    if (H.cyclone) { var ap = A[Math.min(H.duree, H.cyclone)].bilan, t = 0, S1 = H.annees[H.cyclone]; met('Part du carré ouverte par le cyclone', '%', .03, .09, PI * 25 / (C * C), 'Mare Longue : 5,6 % de trouées', 'réglage'); }
    return L;
  }
  /* la mouche bleue seule, sur une tache de vigne en pleine lumière : le contrôle du recul mesuré */
  function moucheSeule(annees) { var q = .52, L = [q]; for (var i = 0; i < annees; i++) { q -= q * v('mangeV'); L.push(q); } return L; }

  var SAVOIR = {
    sujet: 'les plantes envahissantes dans la forêt de La Réunion', version: '1.0', date: '2026-12-23', moduleNom: 'kwelafe-fx-envahissantes.js',
    resume: 'Goyavier, longose et vigne marronne gagnent un carré de forêt pendant soixante ans : lumière de KwFX_SOUSBOIS, trouée de cyclone, rejets, rhizomes, graines dormantes, mouche bleue ; puis cinq façons d\'agir, avec les jours de travail et les jeunes arbres de l\'île qui reviennent ou non.',
    quand: ['plantes envahissantes', 'goyavier en forêt', 'longose', 'vigne marronne', 'raisin marron', 'arrachage', 'restauration de forêt', 'trouée de cyclone'],
    regles: ['Couper sans revenir ne suffit pas : le goyavier refait plusieurs tiges, le longose repart de son rhizome.', 'Le longose et le goyavier supportent l\'ombre, la vigne marronne demande une trouée : ne pas les montrer au même endroit sans raison.', 'La mouche bleue n\'agit que dans les Bas, sous 1 000 m environ.', 'La vigne marronne ne fait plus de fruits au-dessus de 1 100 m.', 'Ne pas faire du goyavier un méchant : ses fruits se mangent, il se garde dans la kour, pas en forêt.', 'On n\'arrache jamais seul en forêt protégée : c\'est le travail de l\'ONF, du Parc national et des associations.', 'Dire à l\'écran quels nombres sont mesurés à La Réunion, ailleurs, ou seulement des repères.'],
    pieges: ['La lumière du sol se refait quand un arbre tombe : relancer KwFX_SOUSBOIS avec arbres et reglage, sinon le feuillage se recale tout seul et la trouée disparaît.', 'Des milliers de pieds en 3D : trois finesses et un plafond par finesse, sinon la tablette s\'arrête.']
  };
  /* charger({ THREE, base, foret }) : ajoute les plantes de Blender (outils/envahissantes-blender/) aux modèles de KwFX_SOUSBOIS */
  var RENDU = { 'goyavier-0': [[3.5, 9], { a: [70, 140, 260], b: [260, 500, 900], c: [900, 1800, 3200] }], 'goyavier-1': [[4.5, 11], { a: [26, 55, 100], b: [240, 480, 900], c: [1600, 3200, 5200] }], 'goyavier-2': [[5, 14], { a: [10, 22, 40], b: [200, 420, 800], c: [1400, 3000, 5000] }], longose: [[3.6, 9], { a: [40, 90, 170], b: [300, 620, 1100], c: [5000, 10000, 16000] }], 'longose-fleur': [[4, 11], { a: [8, 16, 30], b: [60, 110, 180], c: [500, 1000, 1600] }], vigne: [[4, 10], { a: [18, 40, 80], b: [160, 320, 600], c: [1600, 3200, 5200] }], plantule: [[3, 6], { a: [120, 260, 480], b: [400, 800, 1400], c: [900, 1800, 3000] }], tronc: [[9, 20], { a: [10, 20, 30], b: [30, 50, 70] }] };
  function charger(o) { return X.chargerPlantes({ THREE: o.THREE, base: o.base }).then(function (L) { Object.keys(L).forEach(function (k) { if (RENDU[k]) { L[k].portee = RENDU[k][0]; L[k].plafond = RENDU[k][1]; } L[k].libre = { 'goyavier-0': .6, 'goyavier-1': 1.15, 'goyavier-2': 1.45, longose: 1.25, 'longose-fleur': 1.6, vigne: 1.5 }[k] || .3; o.foret.plantes[k] = L[k]; }); return L; }); }
  var API = { version: VERSION, charger: charger, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); }, LIEUX: LIEUX, ESPECES: ESPECES, ACTIONS: ACTIONS, SOURCES: SOURCES, REGLAGES: R, COTE: C, vivre: vivre, scene: scene, carte: carte, controle: controle, lambda: lambda, moucheSeule: moucheSeule };
  global.KwFX_ENVAHISSANTES = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
