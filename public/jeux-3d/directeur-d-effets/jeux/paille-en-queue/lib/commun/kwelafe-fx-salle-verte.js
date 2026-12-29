/*! KwFX Salle verte 1.0 (29 décembre 2026), Kwélafé Production.
 * La sal vert de La Réunion, montée pièce par pièce : poteaux, liens sans clou, charpente, bâche, palmes, murs tressés, arche, fleurs en papier, tables.
 * Demande de KWélafé : plusieurs salles vertes très détaillées, voir leur construction avec tous les éléments, et pouvoir les construire plus tard dans un jeu.
 *
 *   const P = KwFX_SALLE_VERTE.plan('bapteme', { travees: 4, couleur: 'bleu' });   // calcul pur, testé sans image : P.pieces, P.bilan, P.etapes
 *   const V = await KwFX_SALLE_VERTE.monter({ THREE, GLTFLoader, scene, base: '../salle-verte-labo/modeles/', qualite: 2 });
 *   V.poser(P);  V.montrer(t);          // t : 0 rien, 1 après la première étape ... ETAPES.length tout est là
 *   V.eclater(0..1);  V.maj(temps);     // vue éclatée ; le vent
 *
 * Pour construire dans un jeu : chaque pièce a son numéro (n), sa sorte (k), son étape (e), sa place (p, q, s) et ce qui doit être posé avant (P.peut(n, posees)).
 * Forme et matières : photos d'Aure-dzil et de Réunion Saveurs ; textes : voir SOURCES. Les dimensions sont des repères. Mètres, y vers le haut, l'entrée regarde vers +z. */
(function (racine, usine) { if (typeof module === 'object' && module.exports) module.exports = usine(); else racine.KwFX_SALLE_VERTE = usine(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = '1.0', PI = Math.PI, borne = (x, a, b) => x < a ? a : x > b ? b : x, OR = 2.39996;
  /* petits vecteurs, sans three.js */
  const v = (x, y, z) => [x, y, z], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = a => Math.hypot(a[0], a[1], a[2]), unit = a => fois(a, 1 / (long(a) || 1));
  /** quaternion d'un repère orthonormé direct (colonnes X, Y, Z) */
  function quat(X, Y, Z) { const [a, d, g] = X, [b, e, h] = Y, [c, f, i] = Z, t = a + e + i; let s; if (t > 0) { s = 0.5 / Math.sqrt(t + 1); return [(h - f) * s, (c - g) * s, (d - b) * s, 0.25 / s]; } if (a > e && a > i) { s = 2 * Math.sqrt(1 + a - e - i); return [0.25 * s, (b + d) / s, (c + g) / s, (h - f) / s]; } if (e > i) { s = 2 * Math.sqrt(1 + e - a - i); return [(b + d) / s, 0.25 * s, (f + h) / s, (c - g) / s]; } s = 2 * Math.sqrt(1 + i - a - e); return [(c + g) / s, (f + h) / s, 0.25 * s, (d - b) / s]; }
  /** repère : X demandé, Y redressé */
  function rep(X, Y) { X = unit(X); const Z = unit(croix(X, Y)); return quat(X, croix(Z, X), Z); }
  const tourY = a => rep([Math.cos(a), 0, -Math.sin(a)], [0, 1, 0]);

  const ETAPES = [
    { id: 'terrain', nom: 'Préparer la cour', quand: 'Plusieurs jours avant', dit: 'On choisit la place dans la cour, on aplanit et on dame la terre. Les piquets et le cordeau donnent la forme.' },
    { id: 'poteaux', nom: 'Planter les poteaux', quand: 'Plusieurs jours avant', dit: 'On creuse, on enfonce chaque poteau, on le cale avec des pierres et de la terre tassée. Tout le reste s’appuie dessus.' },
    { id: 'traverses', nom: 'Attacher les traverses', quand: 'Plusieurs jours avant', dit: 'De longs bambous relient les têtes des poteaux. Aucun clou : chaque croisement est serré par un lien végétal.' },
    { id: 'charpente', nom: 'Monter la charpente', quand: 'Plusieurs jours avant', dit: 'Le choka, léger et droit, et le bambou forment le toit. Les perches fines posées dessus porteront la couverture.' },
    { id: 'bache', nom: 'Lancer la bâche', quand: 'La veille', dit: 'Une grande bâche passe par-dessus la charpente, contre la pluie. Autrefois, au sec, on s’en passait.' },
    { id: 'palmes', nom: 'Couvrir de palmes', quand: 'La veille au soir', dit: 'Les palmes de cocotier se posent en rangs qui se recouvrent, la pointe vers le bas, pour que l’eau glisse.' },
    { id: 'murs', nom: 'Tresser les murs', quand: 'La veille au soir', dit: 'Une palme fendue en deux, ses folioles croisées : voilà un panneau. On les monte de bas en haut, le suivant cache la côte du précédent.' },
    { id: 'entree', nom: 'Dresser l’entrée', quand: 'La veille au soir', dit: 'Un bambou fendu se courbe en arche. On l’habille d’une tresse et d’une couronne de folioles.' },
    { id: 'verdure', nom: 'Mettre la verdure', quand: 'La veille au soir', dit: 'Sagou, fougères, tresses de jeune palme : tout arrive au dernier moment pour rester frais.' },
    { id: 'decor', nom: 'Papier, fleurs et lumière', quand: 'Le matin même', dit: 'Papier découpé, fleurs en papier, ballons. La lampe à pétrole d’hier est devenue une guirlande d’ampoules.' },
    { id: 'tables', nom: 'Dresser les tables', quand: 'Le matin même', dit: 'Des planches sur des tréteaux, une nappe en papier, des bancs de bois. Les fleurs coupées attendaient dans l’eau.' }
  ];
  const N = {}; ETAPES.forEach((e, i) => { N[e.id] = i; });
  /* L : longueur du modèle le long de son axe ; u : unité du compte ; preuve : photo, texte ou repère */
  const PIECES = {
    'bambou-gros': { nom: 'Poteau de bambou', L: 3, r: 0.05, u: 'm', dit: 'Un gros bambou sec, coupé juste au-dessus d’un nœud. Les rameaux sont rasés au sabre.', preuve: 'photo et texte' },
    'bambou-moyen': { nom: 'Traverse de bambou', L: 4, r: 0.04, u: 'm', dit: 'Un bambou encore vert, plus souple, pour relier les poteaux et porter le toit.', preuve: 'photo et texte' },
    'bambou-fin': { nom: 'Perche fine de bambou', L: 3, r: 0.021, u: 'm', dit: 'Elle croise les autres perches et retient les palmes, la bâche ou les panneaux tressés.', preuve: 'photo' },
    choka: { nom: 'Mât de choka', L: 4.4, r: 0.045, u: 'm', dit: 'La hampe florale du choka, longue, droite et très légère une fois sèche. Les petites écailles marquent la place des bractées.', preuve: 'texte' },
    filao: { nom: 'Poteau de filao', L: 3, r: 0.055, u: 'm', dit: 'Un tronc de bois ordinaire, avec son écorce. On prenait ce qui poussait près de la maison.', preuve: 'texte' },
    lien: { nom: 'Gros lien', dit: 'Des tours croisés, puis deux tours de serrage entre les perches. Ficelle de choka : pas un clou dans la salle.', preuve: 'texte ; le nœud est un repère' },
    'lien-fin': { nom: 'Petit lien', dit: 'Le même nœud, en plus petit, pour les perches fines.', preuve: 'texte ; le nœud est un repère' },
    'lien-mur': { nom: 'Lien de mur', dit: 'Il serre une perche fine contre un gros poteau, à trois hauteurs.', preuve: 'texte ; le nœud est un repère' },
    calage: { nom: 'Pierres de calage', dit: 'Des galets de basalte et de la terre tassée au pied du poteau.', preuve: 'repère' },
    piquet: { nom: 'Piquet', dit: 'Il marque un angle de la salle avant de creuser.', preuve: 'repère' },
    cordeau: { nom: 'Cordeau', L: 1, u: 'm', dit: 'La ficelle tendue entre deux piquets donne une ligne droite.', preuve: 'repère' },
    echelle: { nom: 'Échelle de bambou', dit: 'Pour attacher là-haut. Elle s’en va quand le toit est fini.', preuve: 'repère', outil: true },
    sabre: { nom: 'Sabre', dit: 'Le sabre à canne coupe les bambous et fend les palmes.', preuve: 'repère', outil: true },
    bache: { nom: 'Bâche', u: 'm²', dit: 'Tendue sur la charpente, sous les palmes. On la voit bleue sur les photos de baptême.', preuve: 'photo et texte' },
    oeillet: { nom: 'Œillet et ficelle', dit: 'Il attache le bord de la bâche à la perche.', preuve: 'repère' },
    palme: { nom: 'Palme de cocotier', dit: 'Une palme entière, plus de cent quatre-vingts folioles pliées le long de la côte. Il en faut beaucoup.', preuve: 'photo et texte' },
    'palme-seche': { nom: 'Palme sèche', de: 'palme', dit: 'La même palme, dorée par le soleil. Elle tient bien sur un abri de fête.', preuve: 'photo' },
    tresse: { nom: 'Panneau tressé', dit: 'Une demi-palme : chaque foliole passe deux fois dessus, deux fois dessous. Les petits trous laissent entrer le jour.', preuve: 'photo ; le pas du tressage est un repère' },
    arche: { nom: 'Arche d’entrée', dit: 'Un bambou fendu et cintré, sa tresse serrée et sa couronne de folioles.', preuve: 'photo' },
    sagou: { nom: 'Feuille de sagou', dit: 'Le sagou de La Réunion est un cycas : une feuille raide, vert sombre et brillante, qui tient longtemps.', preuve: 'texte' },
    fanjan: { nom: 'Fronde de fougère arborescente', dit: 'Une grande fronde de fanjan, deux fois découpée.', preuve: 'texte' },
    habillage: { nom: 'Poteau habillé de vert', dit: 'Des folioles fraîches serrées autour du poteau par des liens.', preuve: 'photo' },
    'tresse-pendante': { nom: 'Tresse pendante', dit: 'Trois brins de jeune palme tressés, avec un pompon.', preuve: 'texte' },
    lambrequin: { nom: 'Papier découpé', dit: 'Une frise de papier ajouré, comme les lambrequins des kaz. Le motif est dessiné par nous.', preuve: 'photo' },
    'fleur-papier': { nom: 'Fleur en papier', dit: 'Du papier crépon froncé, blanc au cœur et en couleur autour, piquée dans le tressage.', preuve: 'photo et texte' },
    ballon: { nom: 'Ballon', dit: 'Gonflé à la bouche et pendu par son nœud.', preuve: 'photo et texte' },
    guirlande: { nom: 'Guirlande d’ampoules', dit: 'Elle a remplacé la lampe à pétrole.', preuve: 'photo et texte' },
    lampe: { nom: 'Lampe à pétrole', dit: 'Avant l’électricité, on la pendait aux traverses.', preuve: 'texte' },
    treteau: { nom: 'Tréteau', dit: 'Deux pieds en V et une barre : la table se monte et se range vite.', preuve: 'texte' },
    plateau: { nom: 'Plateau de table', dit: 'Quatre planches sur deux traverses.', preuve: 'repère' },
    banc: { nom: 'Banc', dit: 'Une grosse planche brute posée sur deux billots.', preuve: 'photo ; les billots sont un repère' },
    nappe: { nom: 'Nappe en papier', dit: 'Une longue nappe blanche en papier.', preuve: 'photo et texte' },
    chemin: { nom: 'Chemin de table', dit: 'Un papier de couleur posé en travers.', preuve: 'photo' },
    couvert: { nom: 'Couvert', dit: 'Une assiette bordée, un gobelet et sa serviette en éventail.', preuve: 'photo' },
    bouquet: { nom: 'Bouquet de roses et de lys', dit: 'Des fleurs blanches, gardées dans l’eau jusqu’au matin.', preuve: 'photo et texte' },
    'bouquet-arums': { nom: 'Bouquet d’arums', dit: 'Arums, lys et roses blanches pour la table des mariés.', preuve: 'texte' },
    plancher: { nom: 'Plancher', dit: 'Une estrade en planches sur des dés de bois.', preuve: 'texte' },
    rideau: { nom: 'Rideau de fond', dit: 'Une toile tendue derrière la scène.', preuve: 'repère' },
    natte: { nom: 'Natte', dit: 'Une natte tressée, posée sur la terre.', preuve: 'repère' }
  };
  const COULEURS = { bleu: { nom: 'Bleu et blanc', c: '#3f86d6', b: '#2f7fc4' }, rose: { nom: 'Rose et blanc', c: '#e2799b', b: '#2f7fc4' }, rouge: { nom: 'Rouge et blanc', c: '#c62f3b', b: '#2f7fc4' }, jaune: { nom: 'Jaune et blanc', c: '#e8b429', b: '#2c8a57' }, vert: { nom: 'Vert et blanc', c: '#4f9d52', b: '#2c8a57' } };
  const TYPES = {
    bapteme: { nom: 'La salle du baptême', phrase: 'Murs tressés, bâche bleue sous les palmes, longue table sur tréteaux. La plus proche des photos.', l: 5, tr: 2.4, travees: [2, 4, 6], h: 2.5, pente: 24, toit: 'pignon', poteau: 'bambou-gros', chevron: 'choka', bache: true, murs: 'tresse', arche: true, verdure: ['sagou'], decor: ['lambrequin', 'fleur-papier', 'ballon', 'guirlande'], tables: 'longue', couleur: 'bleu', sol: 'herbe' },
    mariage: { nom: 'La salle du mariage', phrase: 'La plus grande : table en U, arums et lys, sagou en croix sur chaque poteau.', l: 7.2, tr: 2.5, travees: [3, 5, 7], h: 2.75, pente: 25, toit: 'pignon', poteau: 'bambou-gros', chevron: 'bambou-moyen', bache: true, murs: 'mixte', arche: true, verdure: ['sagou', 'fanjan', 'tresse-pendante'], decor: ['lambrequin', 'fleur-papier', 'guirlande'], tables: 'u', couleur: 'rose', sol: 'terre' },
    lontan: { nom: 'La salle lontan', phrase: 'Terre battue, poteaux de filao, toit de palmes sans bâche, fougères et lampes à pétrole.', l: 4.4, tr: 2.3, travees: [2, 3, 5], h: 2.35, pente: 30, toit: 'pignon', poteau: 'filao', chevron: 'choka', bache: false, murs: 'tresse', arche: true, verdure: ['fanjan', 'sagou'], decor: ['fleur-papier', 'lampe'], tables: 'longue', couleur: 'rouge', sol: 'terre' },
    kabar: { nom: 'La salle du kabar', phrase: 'Un abri ouvert, poteaux habillés de vert, palmes sèches sur un treillis de perches, et une estrade.', l: 5.6, tr: 2.6, travees: [2, 2, 4], h: 2.9, toit: 'plat', poteau: 'bambou-gros', chevron: 'bambou-moyen', bache: false, seche: true, murs: 'fond', arche: false, verdure: ['habillage', 'sagou'], decor: ['guirlande'], tables: 'estrade', couleur: 'jaune', sol: 'terre' },
    tamoul: { nom: 'La salle du bal tamoul', phrase: 'Quatre grands piliers, seulement des feuilles fraîches, des tresses pendues tout autour et un rideau de fond.', l: 4.8, tr: 4.8, travees: [1, 1, 2], h: 2.8, toit: 'plat', poteau: 'bambou-gros', chevron: 'bambou-moyen', bache: false, murs: 'fond', arche: false, verdure: ['sagou', 'tresse-pendante', 'habillage'], decor: ['fleur-papier', 'lampe'], tables: 'nattes', couleur: 'jaune', sol: 'terre' }
  };
  const SOURCES = [
    { titre: 'Salle verte, cinq photos (2011)', ou: 'Aure-dzil, Wikimedia Commons, CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/Category:Salle_verte', pour: 'Murs tressés, arche, toit de choka et de bambou avec bâche, papier découpé, table et bancs' },
    { titre: 'Salle verte', ou: 'Wikipédia', url: 'https://fr.wikipedia.org/wiki/Salle_verte', pour: 'Bois, bâche épaisse, tréteaux, nappes en papier, ballons' },
    { titre: 'La salle verte', ou: 'Réunion Saveurs', url: 'https://www.reunionsaveurs.com/la-salle-verte-est-un-edifice-ephemere-compose-de-bambous-de-ramures-de-cocotier-de-feuilles-de-sagou-de-fougere/', pour: 'Ordre et jours du travail, terre battue, éclairage, poteaux habillés' },
    { titre: 'La sal vert', ou: 'Gilbert Guichard', url: 'http://gilbert.guichard.pagesperso-orange.fr/jardins/salvert.htm', pour: 'Quatre piliers, aucun clou, premier poteau au nord-est (extraits lus, page inaccessible)' },
    { titre: 'La Réunion lontan : salle verte', ou: 'Le Kissa-Kossa de La Réunion', url: 'https://kissa-kossa.over-blog.com/tout-le-tra-la-la', pour: 'Mât de choka, liens végétaux' },
    { titre: 'Mi aim a ou', ou: 'nanafigue, Flickr', url: 'https://www.flickr.com/photos/nanafigue/165351988/', pour: 'Poteaux de filao, terre battue, fougères arborescentes, arums, lys et roses' },
    { titre: 'Le bal tamoul', ou: 'Inventaire du patrimoine culturel immatériel, et texte de Mondes francophones', url: 'https://pci-lab.fr/en/fiche-d-inventaire/fiche/521', pour: 'Salle du bal tamoul, sagou, tresses pendues' },
    { titre: 'Cycas thouarsii, sagou', ou: 'Mi-aime-a-ou', url: 'http://www.mi-aime-a-ou.com/photo_flore.php?id_img=7420', pour: 'Ce qu’on appelle sagou à La Réunion' }
  ];

  /* ===== le plan : chaque pièce à sa place ===== */
  function plan(type, o = {}) {
    if (!TYPES[type]) throw new Error('salle inconnue : ' + type); const T = TYPES[type], n = Math.round(borne(o.travees || T.travees[1], T.travees[0], T.travees[2])), coul = COULEURS[o.couleur] ? o.couleur : T.couleur, W = T.l, L = n * T.tr, H = T.h, z0 = -L / 2, A = [], rP = PIECES[T.poteau].r, rM = 0.04, rF = 0.021;
    let g = 7; const al = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, al2 = k => (al() - 0.5) * 2 * k;
    /** une pièce ; x : où elle part dans la vue éclatée ; t : teinte (0 couleur, 1 blanc, 2 bâche) */
    const met = (k, e, p, q, s, x, plus_) => { const o = { n: A.length, k, e: N[e], p, q, s: typeof s === 'number' ? [s, s, s] : s || [1, 1, 1], x: x || [0, 0, 0], ...(plus_ || {}) }; A.push(o); return o; };
    /** une perche d'un point à l'autre ; trop longue, elle se fait en plusieurs bouts qui se recouvrent, côte à côte, liés */
    const perche = (k, e, a, b, x, cote) => { const D = PIECES[k], d = moins(b, a), l = long(d), u = fois(d, 1 / l), m = l <= D.L * 1.19 ? 1 : Math.max(2, Math.ceil((l - 0.42) / (D.L * 1.19 - 0.42))), rec = m > 1 ? 0.42 : 0, pas = (l + rec * (m - 1)) / m; for (let i = 0; i < m; i++) { const s = i * (pas - rec), dec = m > 1 && cote ? fois(cote, i % 2 ? D.r * 1.9 : 0) : [0, 0, 0], p = plus(plus(a, u, s), dec); let X = Math.abs(u[1]) < 0.9 ? croix(u, [0, 1, 0]) : [Math.cos(i + A.length), 0, Math.sin(i + A.length)]; X = unit(moins(X, fois(u, dot(X, u)))); const tour = Math.abs(u[1]) < 0.9 ? A.length * OR : 0, Z = croix(X, u), X2 = plus(fois(X, Math.cos(tour)), Z, Math.sin(tour)); met(k, e, p, quat(X2, u, croix(X2, u)), [1, pas / D.L, 1], x, { l: pas }); if (i) { const q = plus(plus(a, u, s + rec / 2), fois(cote, 0)); [-0.12, 0.12].forEach(w => lien(plus(q, u, w), u, u, cote, e, x, D.r < 0.03 ? 0.62 : 0.9, D.r < 0.03)); } } return m; };
    /** un lien au croisement : p sur l'axe de la perche a, b la perche posée du côté w */
    const lien = (p, a, b, w, e, x, s = 1, fin) => { const Z = unit(moins(w, fois(a, dot(w, a)))); met(fin === 'mur' ? 'lien-mur' : fin ? 'lien-fin' : 'lien', e, p, quat(croix(a, Z), a, Z), s, x); };
    const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1), zs = Array.from({ length: n + 1 }, (_, i) => z0 + i * T.tr), haut = T.toit === 'pignon' ? H + Math.tan(T.pente * PI / 180) * W / 2 : H;
    const EP = [0, 0, 0], ET = [0, 0.55, 0], EC = [0, 1.25, 0], EB = [0, 2.2, 0], EV = [0, 3.1, 0];

    /* 0. le terrain : piquets, cordeau, outils */
    const aire = 0.55, coins = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => v(a * (W / 2 + aire), 0, b * (L / 2 + aire))); coins.forEach((c, i) => { met('piquet', 'terrain', c, tourY(i), 1, EP, { fin: N.palmes }); const d = coins[(i + 1) % 4], l = long(moins(d, c)); met('cordeau', 'terrain', c, rep(moins(d, c), Y), [l, 1, 1], EP, { fin: N.palmes, l }); });
    { const a = Math.atan2(0.75, 2.6), p = v(W / 2 + rP + 0.95, 0, zs[Math.min(1, n)] - T.tr / 2 + 0.2), d = v(-Math.sin(a), Math.cos(a), 0), z_ = v(0, 0, -1); met('echelle', 'terrain', p, quat(croix(d, croix(z_, d)), d, unit(croix(croix(d, croix(z_, d)), d))), 1, [0.9, 0, 0], { fin: N.palmes }); met('sabre', 'terrain', v(W / 2 + 1.5, 0.012, z0 + T.tr * 0.4), tourY(0.7), 1, [0.9, 0, 0], { fin: N.murs }); }

    /* 1. les poteaux ; le premier est au nord-est (l'entrée regarde le sud : le nord-est est à droite au fond) */
    const PO = []; zs.forEach(z => [-1, 1].forEach(c => PO.push({ x: c * W / 2, z, h: H + 0.06, c }))); const fond = z0, av = z0 + L, arc = 0.98;
    if (T.toit === 'pignon') { const m = W > 6 ? [-W / 6, W / 6] : [0]; m.forEach(x => PO.push({ x, z: fond, h: H - 0.02, m: 1 })); if (T.arche) [-1, 1].forEach(c => PO.push({ x: c * arc, z: av, h: H - 0.02, m: 1 })); }
    PO.sort((a, b) => (b.x - b.z) - (a.x - a.z)).forEach(P => { const h = P.h + 0.45; met(T.poteau, 'poteaux', v(P.x, -0.45, P.z), tourY(al() * 6), [1, h / PIECES[T.poteau].L, 1], EP, { l: h }); met('calage', 'poteaux', v(P.x, 0, P.z), tourY(al() * 6), 1, EP); });

    /* 2. les traverses : une sablière dehors de chaque côté, un entrait à chaque rang */
    const ys = H - 0.07, xs = W / 2 + rP + rM; [-1, 1].forEach(c => { perche('bambou-moyen', 'traverses', v(c * xs, ys, z0 - 0.42), v(c * xs, ys, z0 + L + 0.42), ET, v(0, -1, 0)); zs.forEach(z => lien(v(c * W / 2, ys, z), Y, Z, v(c, 0, 0), 'traverses', ET)); });
    const ye = H - 0.20, ze = z => z + (z > 0 ? -1 : 1) * (rP + rM); zs.forEach(z => { perche('bambou-moyen', 'traverses', v(-W / 2 - 0.32, ye, ze(z)), v(W / 2 + 0.32, ye, ze(z)), ET, Y); PO.filter(P => P.z === z).forEach(P => lien(v(P.x, ye, z), Y, X, v(0, 0, ze(z) - z), 'traverses', ET)); });

    /* 3. la charpente et les pans du toit : o en haut du pan, dv vers le bas, du le long, n vers le ciel */
    const PANS = [], us = []; for (let i = 0; i <= n * 2; i++) us.push(z0 + i * T.tr / 2);
    if (T.toit === 'pignon') {
      const S = v(xs, ys + rM + rM, 0), F = v(0, haut, 0), dir = unit(moins(S, F)); zs.forEach(z => { const b = v(0, ye + rM, ze(z)); perche('bambou-moyen', 'charpente', b, v(0, haut - rM * 2.2, ze(z)), EC); lien(v(0, ye, ze(z)), X, Y, Z, 'charpente', EC, 0.8); });
      perche('bambou-moyen', 'charpente', v(0, haut - rM * 2.1, z0 - 0.5), v(0, haut - rM * 2.1, z0 + L + 0.5), EC, v(0, -1, 0)); zs.forEach(z => lien(v(0, haut - rM * 2.1, ze(z)), Z, Y, v(0.2, 0, 1), 'charpente', EC, 0.8));
      [-1, 1].forEach(c => { const dv = v(dir[0] * c, dir[1], 0), nn = v(-dir[1] * c, dir[0], 0), Lv = long(moins(S, F)) + 0.5, o = v(F[0], F[1], 0); PANS.push({ o, dv, n: nn[1] < 0 ? fois(nn, -1) : nn, Lv, c });
        us.forEach(u => { const zc = u + c * 0.047, a = plus(plus(o, dv, -0.09), Z, zc), b = plus(plus(o, dv, Lv), Z, zc); perche(T.chevron, 'charpente', T.chevron === 'choka' ? b : a, T.chevron === 'choka' ? a : b, EC, Z); lien(v(c * xs, ys, zc), Z, dv, PANS[PANS.length - 1].n, 'charpente', EC); if (c > 0) lien(v(0, haut, u), dv, v(-dv[0], dv[1], 0), Z, 'charpente', EC, 0.95); }); });
    } else {
      const o = v(-W / 2 - 0.62, ys + rM * 2 + 0.03, 0), dv = unit(v(W, -0.10, 0)), nn = v(-dv[1], dv[0], 0); PANS.push({ o, dv, n: nn, Lv: W + 1.24, c: 0 }); us.forEach(u => { perche(T.chevron, 'charpente', plus(plus(o, dv, 0), Z, u), plus(plus(o, dv, W + 1.24), Z, u), EC, Y); [-1, 1].forEach(c => lien(v(c * xs, ys, u), Z, dv, Y, 'charpente', EC)); });
    }
    /* les perches fines, en travers des chevrons */
    PANS.forEach(P => { const m = Math.max(4, Math.round(P.Lv / 0.62)); for (let i = 0; i < m; i++) { const w = 0.10 + (P.Lv - 0.24) * i / (m - 1), q = plus(plus(P.o, P.dv, w), P.n, rM + rF); perche('bambou-fin', 'charpente', plus(q, Z, z0 - 0.5), plus(q, Z, z0 + L + 0.5), EC, P.dv); us.forEach(u => lien(plus(plus(P.o, P.dv, w), Z, u + P.c * 0.047), P.dv, Z, P.n, 'charpente', EC, 1, true)); } });

    /* 4. la bâche : une par pan, tendue par des œillets */
    if (T.bache) PANS.forEach(P => { const X1 = unit(croix(P.n, P.dv)), deb = X1[2] > 0 ? z0 - 0.52 : z0 + L + 0.52, l = L + 1.04, h = P.Lv + 0.06; met('bache', 'bache', plus(plus(plus(P.o, P.dv, -0.05), P.n, 0.128), Z, deb), quat(X1, P.n, P.dv), [l, 1, h], EB, { t: 2, m2: l * h }); for (let i = 0; i <= Math.round(l); i++) met('oeillet', 'bache', plus(plus(plus(P.o, P.dv, P.Lv - 0.02), P.n, 0.108), Z, z0 - 0.49 + (l - 0.06) * i / Math.round(l)), quat(X1, P.n, P.dv), 1, EB); });

    /* 5. les palmes du toit, par rangs, du bas vers le haut */
    const kp = T.seche ? 'palme-seche' : 'palme', cp = T.bache ? 0.19 : 0.10;
    PANS.forEach(P => {
      const bandes = []; if (P.c) { const rg = Math.max(1, Math.ceil((P.Lv - 2.9) / 1.25) + 1), der = P.Lv - 2.95; for (let r = 0; r < rg; r++) bandes.push({ w: rg === 1 ? -0.1 : der - (der + 0.12) * r / (rg - 1), d: P.dv, r }); } else { const der = P.Lv - 2.95; [[der, 1], [P.Lv - der, -1], [P.Lv / 2 - 0.3, 1], [P.Lv / 2 + 0.3, -1]].forEach(([w, s], r) => bandes.push({ w, d: fois(P.dv, s), r })); }
      bandes.forEach(B => { const pas = P.c ? 0.36 : 0.42, m = Math.round((L + 0.9) / pas); for (let i = 0; i <= m; i++) { const z = z0 - 0.42 + (L + 0.84) * i / m + al2(0.05), tl = al2(0.07), D = unit(plus(plus(B.d, P.n, 0.055), Z, tl)), p = plus(plus(plus(P.o, P.dv, B.w + al2(0.06)), P.n, cp + B.r * 0.045 + al() * 0.03), Z, z); met(kp, 'palmes', p, rep(D, P.n), [1, 0.5, 0.92 + al() * 0.12], plus(EV, [P.c * 0.7, 0, 0]), { ton: al() }); } }); });

    /* le faîtage : des palmes couchées le long de la crête, à cheval sur les deux pans */
    if (T.toit === 'pignon') { const m = Math.ceil((L + 0.6) / 1.05); for (let i = 0; i < m; i++) [1, -1].forEach(s => { const z = s > 0 ? z0 - 0.75 + i * (L + 0.1 - 1.9) / (m - 1) : z0 + L + 0.75 - i * (L + 0.1 - 1.9) / (m - 1); PANS.forEach(P => met(kp, 'palmes', plus(plus(plus(P.o, P.dv, 0.26), P.n, cp + 0.13 + (s > 0 ? 0.03 : 0)), Z, z + s * 0.4), rep(v(P.dv[0] * 0.03, P.dv[1] * 0.03 + 0.05, s), P.n), [0.86, 0.45, 0.72], plus(EV, [P.c * 0.7, 0, 0]), { ton: al() })); met(kp, 'palmes', v(s * 0.05, haut + (T.bache ? 0.22 : 0.16) + rM + (s > 0 ? 0.03 : 0), z), rep(v(al2(0.03), 0.06, s), Y), [0.86, 0.75, 0.80], EV, { ton: al() }); }); }

    /* 6. les murs */
    const lisse = (a, b, dedans, x) => { const ys_ = [0.28, 1.02, 1.76]; ys_.forEach(y => { perche('bambou-fin', 'murs', plus(plus(a, Y, y), dedans, rP + rF), plus(plus(b, Y, y), dedans, rP + rF), x, Y); }); const u = unit(moins(b, a)); PO.forEach(P => { const d = moins(v(P.x, 0, P.z), a), s = dot(d, u), e = long(moins(d, fois(u, s))); if (e < 0.02 && s > -0.02 && s < long(moins(b, a)) + 0.02) ys_.forEach(y => lien(v(P.x, y, P.z), Y, u, dedans, 'murs', x, rP / 0.05 * 0.98, 'mur')); }); };
    const R = [0.50, 0.90, 1.30, 1.70, 2.10].filter(y => y < H - 0.02); if (H - 0.14 - R[R.length - 1] > 0.12) R.push(H - 0.14);
    /** panneaux tressés de a à b, dedans : du côté de la fête */
    const tresses = (a, b, dedans, x, rangs = R) => { const l = long(moins(b, a)), m = Math.max(1, Math.round(l / 2.3)); rangs.forEach((y, r) => { for (let i = 0; i < m; i++) { let A0 = plus(a, moins(b, a), i / m), B0 = plus(a, moins(b, a), (i + 1) / m), d = unit(moins(b, a)); if (dot(croix(d, Y), dedans) < 0) { [A0, B0] = [B0, A0]; d = fois(d, -1); } met('tresse', 'murs', plus(plus(plus(A0, d, 0.008), Y, y + al2(0.012)), dedans, rP + rF * 2 + 0.014 + r * 0.004 + (i % 2) * 0.002), quat(d, Y, croix(d, Y)), [(l / m - 0.016) / 2.4, 1, 1], x, { ton: al() }); } }); };
    /** palmes entières dressées contre le mur */
    const dressees = (a, b, dedans, x, h) => { const l = long(moins(b, a)), d = unit(moins(b, a)), m = Math.round(l / 0.34); for (let i = 0; i < m; i++) { const inc = (i % 2 ? 1 : -1) * 0.16 + al2(0.05), D = unit(plus(plus(Y, d, inc), dedans, 0.02)); met('palme', 'murs', plus(plus(plus(a, d, (i + 0.5) * l / m), Y, 0.02), dedans, rP + rF * 2 + 0.03 + (i % 3) * 0.02), rep(D, dedans), [h / 3.4, 0.55, 0.62], x, { ton: al() }); } };
    const cG = [v(-W / 2, 0, z0), v(-W / 2, 0, z0 + L)], cD = [v(W / 2, 0, z0), v(W / 2, 0, z0 + L)], cF = [v(-W / 2, 0, z0), v(W / 2, 0, z0)], xm = 1.35, MURS = [];
    const mur = (a, b, dedans, x, dress) => { lisse(a, b, dedans, x); if (dress) dressees(a, b, dedans, x, H + 0.25); else tresses(a, b, dedans, x); MURS.push({ a, b, dedans, x, dress }); };
    if (T.murs === 'fond') mur(cF[0], cF[1], Z, [0, 0, -xm], type === 'tamoul');
    else {
      if (T.murs === 'mixte') for (let i = 0; i < n; i++) { const a = z0 + i * T.tr, b = a + T.tr; mur(v(-W / 2, 0, a), v(-W / 2, 0, b), X, [-xm, 0, 0], i % 2 === 1); mur(v(W / 2, 0, a), v(W / 2, 0, b), v(-1, 0, 0), [xm, 0, 0], i % 2 === 1); } else { mur(cG[0], cG[1], X, [-xm, 0, 0]); mur(cD[0], cD[1], v(-1, 0, 0), [xm, 0, 0]); }
      mur(cF[0], cF[1], Z, [0, 0, -xm], T.murs === 'mixte'); [-1, 1].forEach(c => mur(v(c * W / 2, 0, av), v(c * arc, 0, av), v(0, 0, -1), [0, 0, xm]));
      tresses(v(-arc, 0, av), v(arc, 0, av), v(0, 0, -1), [0, 0.3, xm], [H - 0.02]);
      /* les pignons */ [[z0, 1], [av, -1]].forEach(([z, s]) => { for (let y = H + 0.24; y < haut - 0.12; y += 0.36) { const w = W * (1 - (y - H) / (haut - H)) * 0.97; if (w > 0.5) tresses(v(-w / 2, 0, z), v(w / 2, 0, z), v(0, 0, s), [0, 0.7, -s * xm], [y]); } });
    }

    /* 7. l'arche */
    if (T.arche) { met('arche', 'entree', v(0, 0, av + 0.03), [0, 0, 0, 1], [(arc - 0.07) / 0.8, 1.02, 1], [0, 0, xm + 0.9]); [-1, 1].forEach(c => [0.4, 1.05].forEach(y => lien(v(c * arc, y, av), Y, Y, v(-c, 0, 0.35), 'entree', [0, 0, xm + 0.9], 0.8))); }

    /* 8. la verdure */
    const VE = T.verdure, IN = PO.filter(P => !P.m); if (VE.includes('habillage')) IN.forEach(P => met('habillage', 'verdure', v(P.x, 0.06, P.z), tourY(al() * 6), [1.02, (H - 0.32) / 2.17, 1.02], [Math.sign(P.x) * 0.7, 0, 0], { ton: al() }));
    if (VE.includes('sagou')) IN.forEach(P => { const de = Math.sign(-P.x); [-1, 1].forEach(s => { met('sagou', 'verdure', v(P.x + de * 0.13, H - 0.92, P.z + s * 0.05), rep(v(de * 0.16, 1, s * (T.toit === 'plat' ? 0.95 : 0.52)), v(de, 0.1, 0)), T.toit === 'plat' ? 0.72 : 0.9, [de * -0.5, 0.3, 0], { ton: al() }); if (T.toit === 'plat') met('sagou', 'verdure', v(P.x * 1.05, H - 0.30, P.z + s * 0.08), rep(v(-de * 0.85, 0.12, s * 0.8), Y), 0.85, [de * -0.6, 0.6, 0], { ton: al() }); }); });
    if (T.arche) [-1, 1].forEach(c => { for (let i = 0; i < 4; i++) met(VE.includes('fanjan') ? 'fanjan' : 'sagou', 'verdure', v(c * (arc + 0.12), 0.05 + i * 0.52, av + 0.16), rep(v(c * (0.55 + 0.1 * i), 1, 0.42), v(c * -0.5, 0.35, 0.8)), VE.includes('fanjan') ? 0.72 : 0.95, [c * 0.4, 0, xm + 1.1], { ton: al() }); });
    if (VE.includes('fanjan')) IN.forEach((P, i) => { if (Math.abs(P.z) < L / 2 - 0.1 && i % 2 && type === 'mariage') return; const de = Math.sign(-P.x), dz = P.z > 0.1 ? -1 : 1; for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.42; met('fanjan', 'verdure', v(P.x + de * 0.26, 0.02, P.z + dz * (Math.abs(P.z) > L / 2 - 0.1 ? 0.3 : 0)), rep(v(de * (0.52 + 0.1 * Math.cos(a)), 1.25, Math.sin(a) * 0.9 + dz * 0.2), v(-de, 0.7, -Math.sin(a))), 0.82 + 0.1 * al(), [de * 0.2, 0, 0], { ton: al() }); } });
    if (VE.includes('tresse-pendante')) { const m = Math.round(W / 0.4), rangs = type === 'tamoul' ? [zs[0], zs[n]] : zs.slice(1, -1); rangs.forEach(z => { for (let i = 0; i < m; i++) met('tresse-pendante', 'verdure', v(-W / 2 + (i + 0.5) * W / m, ye - rM + 0.01, ze(z)), tourY(al2(0.5)), [1, 0.62 + 0.36 * Math.abs(2 * (i + 0.5) / m - 1), 1], [0, 0.35, 0], { ton: al() }); }); if (type === 'tamoul') [-1, 1].forEach(c => { const m = Math.round(L / 0.4); for (let i = 0; i < m; i++) met('tresse-pendante', 'verdure', v(c * xs, ys - rM + 0.01, z0 + (i + 0.5) * L / m), tourY(PI / 2 + al2(0.4)), [1, 0.62 + 0.36 * Math.abs(2 * (((i + 0.5) / m * n) % 1) - 1), 1], [c * 0.4, 0.35, 0], { ton: al() }); }); }

    /* 9. papier, fleurs, lumière */
    const DE = T.decor, HA = [0, 0.4, 0]; if (DE.includes('lambrequin')) zs.slice(1, n > 2 ? -1 : undefined).concat(n > 2 ? [] : []).forEach((z, r) => { const m = Math.max(2, Math.round((W - 0.2) / 1.5)), s = (W - 0.16) / m; for (let i = 0; i < m; i++) met('lambrequin', 'decor', v(-W / 2 + 0.08 + i * s, ye + 0.02, ze(z) + (z > 0 ? -1 : 1) * 0.052 + (z > 0 ? 0.1 : 0)), [0, 0, 0, 1], [s / 1.5, 1, 1], HA, { t: (i + r) % 2 }); });
    if (DE.includes('fleur-papier')) MURS.forEach(M => { const l = long(moins(M.b, M.a)), d = unit(moins(M.b, M.a)), m = Math.max(1, Math.round(l / 0.82)); if (M.dress && type !== 'tamoul') return; for (let i = 0; i < m; i++) [1.12, 1.62].forEach((y, r) => { const s = (i + (r ? 0.75 : 0.25)) * l / m; met('fleur-papier', 'decor', plus(plus(plus(M.a, d, s), Y, y + al2(0.05)), M.dedans, rP + rF * 2 + 0.05 + (M.dress ? 0.1 : 0)), rep(croix(Y, M.dedans), Y), 1.05 + al2(0.15), plus(fois(M.x, 0.55), [0, 0.1, 0]), { t: (i + r) % 3 === 2 ? 1 : 0 }); }); });
    if (DE.includes('ballon')) zs.slice(1, -1).forEach((z, r) => { [-0.3, 0.3].forEach((f, i) => { const m = 2 + (i + r) % 2; for (let j = 0; j < m; j++) met('ballon', 'decor', v(f * W + (j - (m - 1) / 2) * 0.2, ye - rM - 0.14 - (j % 2) * 0.13, ze(z) + (z > 0 ? 1 : -1) * 0.12 + (j - 1) * 0.05), rep(v(Math.cos(j * 2), 0, Math.sin(j * 2)), v(al2(0.12), 1, al2(0.12))), 0.86 + al() * 0.22, HA, { t: (j + i) % 2 }); }); });
    if (DE.includes('guirlande')) (T.toit === 'pignon' ? [-0.24, 0.24] : [-0.42, 0, 0.42]).forEach(f => { for (let i = 0; i < n; i++) { const m = Math.max(1, Math.round(T.tr / 2.2)); for (let j = 0; j < m; j++) met('guirlande', 'decor', v(f * W, ye - rM - 0.005, z0 + i * T.tr + (j + 1) * T.tr / m), rep(Z, Y).map((x, k) => k < 3 ? -x : x), [T.tr / m / 2, 0.9, 1], HA, { l: T.tr / m, feu: 1 }); } });
    if (DE.includes('lampe')) (type === 'tamoul' ? [[-0.3, zs[0]], [0.3, zs[0]], [-0.3, zs[n]], [0.3, zs[n]]] : zs.map((z, i) => [i % 2 ? 0.24 : -0.24, z])).forEach(([f, z]) => met('lampe', 'decor', v(f * W, ye - rM, ze(z)), tourY(al() * 6), 1, HA, { feu: 1 }));

    /* 10. les tables */
    const yt = 0.722, tb = (x, z, a, o = {}) => { const C = Math.cos(a), S = Math.sin(a), pt = (dx, y, dz) => v(x + dx * C + dz * S, y, z - dx * S + dz * C), q = tourY(a), q2 = tourY(a + PI), E0 = [0, 0, 0]; [-0.86, 0.86].forEach(d => met('treteau', 'tables', pt(d, 0, 0), q, 1, E0)); met('plateau', 'tables', pt(0, yt + 0.025, 0), q, 1, [0, 0.35, 0]); met('nappe', 'tables', pt(0, yt + 0.0525, 0), q, [0.985, 1, 1], [0, 0.7, 0]); met('chemin', 'tables', pt(0, yt + 0.054, 0), q, 1, [0, 0.9, 0], { t: 0 }); (o.un ? [1] : [1, -1]).forEach(s => { for (let i = 0; i < 4; i++) met('couvert', 'tables', pt((i - 1.5) * 0.6, yt + 0.059, s * 0.235), s > 0 ? q : q2, 1, [0, 1.15, 0], { t: 0 }); met('banc', 'tables', pt(0, 0, s * 0.72), q, 1, [s * S * 0.4, 0, s * C * 0.4]); }); met(o.fleur || 'bouquet', 'tables', pt(0, yt + 0.058, o.un ? -0.2 : 0), q, o.fleur ? 1 : 0.86, [0, 1.35, 0]); };
    const jt = 2.45; if (T.tables === 'longue') { const m = Math.max(1, Math.floor((L - 1.5) / jt)); for (let i = 0; i < m; i++) tb(0, (i - (m - 1) / 2) * jt - 0.25, PI / 2, { fleur: type === 'lontan' ? 'bouquet-arums' : 0 }); }
    if (T.tables === 'u') { const zt = z0 + 1.25; [-1, 1].forEach(c => tb(c * jt / 2, zt, 0, { un: 0, fleur: 'bouquet-arums' })); const m = Math.max(1, Math.floor((L - 3.6) / jt)); [-1, 1].forEach(c => { for (let i = 0; i < m; i++) tb(c * (W / 2 - 1.42), zt + 2.45 + i * jt, PI / 2); }); }
    if (T.tables === 'estrade') { const mx = Math.floor((W - 0.3) / 2), mz = Math.floor(L * 0.62 / 1.1); for (let i = 0; i < mx; i++) for (let j = 0; j < mz; j++) met('plancher', 'tables', v((i - (mx - 1) / 2) * 2.004, 0, z0 + 0.72 + j * 1.102), [0, 0, 0, 1], 1, [0, -0.0, 0]); [-1, 1].forEach(c => [0, 1].forEach(j => met('banc', 'tables', v(c * 1.4, 0, av + 1.5 + j * 1.05), [0, 0, 0, 1], 1, [0, 0, 0.6]))); }
    if (T.tables === 'nattes') { const m = Math.floor((W - 0.5) / 1.5); for (let i = 0; i < m; i++) met('rideau', 'tables', v((i - m / 2) * 1.52, ye - 0.16, z0 + 0.42), [0, 0, 0, 1], [1.52 / 1.6, 1, 1], [0, 0, -0.5], { t: i % 2 }); perche('bambou-fin', 'tables', v(-W / 2 + 0.15, ye - 0.15, z0 + 0.42), v(W / 2 - 0.15, ye - 0.15, z0 + 0.42), [0, 0, -0.5], Y); [-1, 1].forEach(c => [0, 1].forEach(j => met('natte', 'tables', v(c * 1.05, 0.004, 0.2 + j * 1.35), tourY(al2(0.06)), 1, [0, 0, 0]))); }

    /* le bilan : combien de chaque, et les longueurs */
    const bilan = {}; A.forEach(p => { const b = bilan[p.k] || (bilan[p.k] = { k: p.k, nom: PIECES[p.k].nom, nb: 0, e: p.e, m: 0, m2: 0 }); b.nb++; b.e = Math.min(b.e, p.e); if (p.l) b.m += p.l; if (p.m2) b.m2 += p.m2; });
    const P = { type, travees: n, couleur: coul, largeur: W, longueur: L, hauteur: haut, eaves: H, fiche: T, pieces: A, bilan: Object.values(bilan).sort((a, b) => a.e - b.e || b.nb - a.nb), etapes: ETAPES.map((e, i) => ({ ...e, nb: A.filter(p => p.e === i).length })), poteaux: PO };
    /** pour construire dans un jeu : une pièce se pose quand toutes les pièces des étapes d'avant sont là (posees : Set des numéros) */
    P.peut = (n_, posees) => { const e = A[n_].e; for (const p of A) if (p.e < e && !posees.has(p.n)) return false; return true; }; return P;
  }

  /* ===== l'image ===== */
  async function monter({ THREE: T, GLTFLoader, scene, base = '../salle-verte-labo/modeles/', qualite = 2, vent = true, ombres = true }) {
    const url = base + 'salle-verte.glb', G = (await new GLTFLoader().loadAsync(url)).scene, groupe = new T.Group(), KIT = {}, MA = {}, U = { value: 0 }, F = { value: 1 }; groupe.name = 'salle verte'; scene.add(groupe);
    G.updateMatrixWorld(true); [...G.children].forEach(o => { const L = []; o.traverse(m => { if (m.isMesh) { L.push({ g: m.geometry, m: m.material }); MA[m.material.name] = m.material; } }); KIT[o.name] = L; });
    const secs = { 'palme-verte': 'palme-seche', rachis: 'rachis-sec' }, change = (de, table) => KIT[de].map(x => ({ g: x.g, m: MA[table[x.m.name]] || x.m })); KIT['palme-seche'] = change('palme', secs); KIT['palme-seche-l'] = change('palme-l', secs); KIT['palme-seche-m'] = change('palme-m', secs);
    const souple = { 'palme-verte': 'palme', 'palme-seche': 'palme', rachis: 'palme', 'rachis-sec': 'palme', sagou: 'palme', fanjan: 'palme', 'palme-jeune': 'pend', 'teint-papier-decoupe': 'pend', 'teint-ballon': 'pend', 'fil-coton': 'pend', 'teint-toile': 'pend' };
    Object.values(MA).forEach(m => { m.name === 'verre' && Object.assign(m, { transparent: true, opacity: 0.28, depthWrite: false }); if (/^teint-ballon/.test(m.name)) Object.assign(m, { transparent: false }); if (m.map) m.map.anisotropy = [2, 4, 8][qualite]; if (m.name === 'ampoule' || m.name === 'flamme') { m.emissive.set(m.name === 'ampoule' ? '#ffcf87' : '#ffa53a'); m.emissiveIntensity = 1; } if (m.side === T.DoubleSide) m.shadowSide = T.DoubleSide;
      const s = souple[m.name], feuille = /palme|sagou|fanjan/.test(m.name); if (!s && !feuille) return;
      m.onBeforeCompile = h => { h.uniforms.svT = U; h.uniforms.svF = F; if (s && vent) { h.vertexShader = 'uniform float svT, svF;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3; ' + (s === 'palme' ? 'float b = max(position.x, 0.); transformed.y += svF * .010 * b * sin(svT * 1.5 + ph + b); transformed.z += svF * .006 * b * sin(svT * 1.1 + ph * 1.3 + position.z * 5.);' : 'float b = min(-position.y, 1.); if (b > 0.) { transformed.z += svF * .05 * b * sin(svT * 1.3 + ph + position.x * 3.); transformed.x += svF * .03 * b * sin(svT * .9 + ph * 1.7); }') + ' }\n#endif'); } if (feuille) /* la lumière traverse un peu la feuille */ h.fragmentShader = h.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(.022,.03,.006);'); }; m.customProgramCacheKey = () => 'sv' + (s || '') + feuille + vent; });
    const fin = k => { const l = k + ['-l', '-m', ''][qualite]; return KIT[l] || KIT[k]; }, blanc = new T.Color('#f7f5ef'), _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), _q2 = new T.Quaternion(), _e = new T.Euler(), zero = new T.Matrix4().makeScale(0, 0, 0);
    let P = null, LOTS = [], t = ETAPES.length, ecl = 0, cache = {}, seul = null; const DUREE = 0.16, fant = new T.MeshBasicMaterial({ color: '#cfe6d6', transparent: true, opacity: 0.045, depthWrite: false });
    function vider() { LOTS.forEach(l => l.meshes.forEach(m => { m.removeFromParent(); m.dispose(); })); LOTS = []; }
    function poser(plan_) {
      vider(); P = plan_; const parEtape = {}; P.pieces.forEach(p => { (parEtape[p.e] = parEtape[p.e] || []).push(p); }); Object.values(parEtape).forEach(L => L.forEach((p, i) => { p.deb = p.e + (1 - DUREE) * i / Math.max(1, L.length - 1); }));
      const par = {}; P.pieces.forEach(p => { (par[p.k] = par[p.k] || []).push(p); }); const C = COULEURS[P.couleur];
      for (const k in par) { const L = par[k].sort((a, b) => a.deb - b.deb), im = new T.InstancedBufferAttribute(new Float32Array(L.length * 16), 16), meshes = fin(k).map(({ g, m }) => { const x = new T.InstancedMesh(g, m, L.length); x.instanceMatrix = im; x.frustumCulled = false; const petit = /lien|oeillet|couvert|fleur-papier|cordeau|guirlande/.test(k); x.castShadow = ombres && !petit && m.name !== 'verre' && !/ampoule|flamme/.test(m.name); x.receiveShadow = ombres; if (/^teint-/.test(m.name) || /palme|sagou|fanjan/.test(m.name)) L.forEach((p, i) => { const c = new T.Color(); if (/^teint-/.test(m.name)) c.set(m.name === 'teint-bache' ? C.b : p.t === 1 ? '#f7f5ef' : C.c); else { const a = p.ton == null ? 0.5 : p.ton; { const b = (a * 7.13) % 1; c.setRGB(0.66 + 0.30 * a + 0.14 * b, 0.70 + 0.28 * a, 0.62 + 0.24 * a - 0.12 * b); }; } x.setColorAt(i, c); }); x.userData = { k, L }; x.userData.vrai = m; groupe.add(x); return x; }); LOTS.push({ k, L, im, meshes, etat: new Float32Array(L.length).fill(-1), ecl: -1 }); }
      montrer(t, true); void blanc;
    }
    /** mettre la salle à l'instant t (en étapes) ; seules les pièces qui changent sont recalculées */
    function montrer(x, force) {
      t = borne(x, 0, ETAPES.length); for (const l of LOTS) { let nb = 0, ch = false; for (let i = 0; i < l.L.length; i++) { const p = l.L[i]; let a = borne((t - p.deb) / DUREE, 0, 1); if (a > 0) nb = i + 1; if (p.fin != null && t > p.fin) a = -borne(1 - (t - p.fin) * 2, 0, 1); if (!force && l.etat[i] === a && l.ecl === ecl) continue; l.etat[i] = a; ch = true; const w = Math.abs(a); if (w === 0) { zero.toArray(l.im.array, i * 16); continue; } const e = 1 - Math.pow(1 - w, 3); _p.set(p.p[0] + p.x[0] * ecl, p.p[1] + p.x[1] * ecl, p.p[2] + p.x[2] * ecl); _q.set(p.q[0], p.q[1], p.q[2], p.q[3]); if (e < 1) { _p.y += (1 - e) * (p.e === 1 ? 1.1 : 0.85); _p.x += (1 - e) * p.x[0] * 0.5; _p.z += (1 - e) * p.x[2] * 0.5; _q.premultiply(_q2.setFromEuler(_e.set((1 - e) * 0.25, 0, (1 - e) * 0.18))); } const s = 0.55 + 0.45 * e; _s.set(p.s[0] * s, p.s[1] * s, p.s[2] * s); _m.compose(_p, _q, _s).toArray(l.im.array, i * 16); } l.ecl = ecl; if (ch) l.im.needsUpdate = true; l.meshes.forEach(m => { m.count = nb; if (ch) { m.boundingSphere = null; m.boundingBox = null; } m.visible = nb > 0 && !cache[l.L[0].k + ''] && voir(l); }); }
    }
    const COUCHES = { toit: [N.bache, N.palmes], murs: [N.murs, N.entree], decor: [N.verdure, N.decor, N.tables] }; let couches = { toit: true, murs: true, decor: true };
    /* une sorte peut servir à deux étapes (la palme est au toit et au mur) : on coupe par pièce */
    function voir() { return true; }
    function couche(n, oui) { couches[n] = oui; const hors = new Set(); Object.keys(COUCHES).forEach(c => { if (!couches[c]) COUCHES[c].forEach(e => hors.add(e)); }); P.pieces.forEach(p => { p.hors = hors.has(p.e); }); LOTS.forEach(l => { l.L.forEach((p, i) => { if (p.hors) { zero.toArray(l.im.array, i * 16); l.etat[i] = -2; } else if (l.etat[i] === -2) l.etat[i] = -1; }); }); reposer(); }
    function reposer() { const avant = montrer; avant(t); LOTS.forEach(l => { let c = false; l.L.forEach((p, i) => { if (p.hors) { zero.toArray(l.im.array, i * 16); l.etat[i] = -2; c = true; } }); if (c) { l.im.needsUpdate = true; l.meshes.forEach(m => { m.boundingSphere = null; }); } }); }
    /** ne garder nette qu'une sorte de pièce ; null : tout revient */
    function isoler(k) { seul = k; LOTS.forEach(l => l.meshes.forEach(m => { m.material = !k || l.k === k ? m.userData.vrai : fant; m.castShadow = !k && ombres && m.castShadow || (l.k === k && ombres); m.renderOrder = !k || l.k === k ? 0 : 3; })); if (!k) LOTS.forEach(l => l.meshes.forEach(m => { const petit = /lien|oeillet|couvert|fleur-papier|cordeau|guirlande/.test(l.k); m.castShadow = ombres && !petit && !/verre|ampoule|flamme/.test(m.material.name); })); }
    /** une pièce seule, à regarder de près */
    function piece(k) { const g = new T.Group(), D = PIECES[k], C = COULEURS[P ? P.couleur : 'bleu']; (KIT[k] || []).forEach(({ g: ge, m }) => { let mm = m; if (/^teint-/.test(m.name)) { mm = m.clone(); mm.onBeforeCompile = () => {}; mm.color.set(m.name === 'teint-bache' ? C.b : C.c); } const x = new T.Mesh(ge, mm); x.castShadow = x.receiveShadow = true; g.add(x); }); void D; return g; }
    /** quelle pièce est sous le doigt */
    function toucher(rayon) { let mieux = null; for (const l of LOTS) for (const m of l.meshes) { if (!m.visible || !m.count) continue; const r = rayon.intersectObject(m, false).find(r => l.etat[r.instanceId] > 0 && !l.L[r.instanceId].hors); if (r && (!mieux || r.distance < mieux.distance)) mieux = { distance: r.distance, point: r.point, piece: l.L[r.instanceId], k: l.k }; } return mieux; }
    /** où sont les lumières allumées : ampoules et lampes posées */
    function feux() { const R = []; LOTS.forEach(l => { if (l.k !== 'guirlande' && l.k !== 'lampe') return; l.L.forEach((p, i) => { if (l.etat[i] < 0.99 || p.hors) return; _m.fromArray(l.im.array, i * 16); if (l.k === 'lampe') R.push({ p: new T.Vector3(0, -0.24, 0).applyMatrix4(_m), lampe: true }); else for (let j = 0; j < 8; j++) { const x = (j + 0.5) * 0.25; R.push({ p: new T.Vector3(x, -0.20 * (1 - (x - 1) ** 2) - 0.075, 0).applyMatrix4(_m), lampe: false }); } }); }); return R; }
    function eclairer(b) { if (MA.ampoule) MA.ampoule.emissiveIntensity = b ? 5 : 0.5; if (MA.flamme) MA.flamme.emissiveIntensity = b ? 4 : 1.2; }
    return { groupe, poser: p => { poser(p); couche('toit', couches.toit); if (seul) isoler(seul); }, montrer: x => { montrer(x); if (Object.values(couches).includes(false)) reposer(); }, eclater: x => { ecl = borne(x, 0, 1); montrer(t); if (Object.values(couches).includes(false)) reposer(); }, couche, isoler, piece, toucher, feux, eclairer, maj: s => { U.value = s; }, vent: x => { F.value = x; }, matieres: MA, etat: () => ({ t, ecl, seul, lots: LOTS.length, pieces: P ? P.pieces.length : 0, triangles: LOTS.reduce((a, l) => a + l.meshes.reduce((b, m) => b + m.count * (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), 0) }), liberer: () => { vider(); groupe.removeFromParent(); Object.values(KIT).flat().forEach(x => x.g.dispose()); Object.values(MA).forEach(m => { ['map', 'normalMap'].forEach(c => m[c] && m[c].dispose()); m.dispose(); }); } };
  }
  const API = { VERSION, TYPES, ETAPES, PIECES, COULEURS, SOURCES, plan, monter };
  const SAVOIR = { sujet: 'salle verte (sal vert) : fête dans la kour, charpente de bambou et de choka, palmes tressées', version: VERSION, date: '2026-12-29', moduleNom: 'kwelafe-fx-salle-verte.js', resume: 'Cinq salles vertes de La Réunion (baptême, mariage, lontan, kabar, bal tamoul) montées pièce par pièce : plan calculé sans image, onze étapes, vue éclatée, bilan des pièces, ordre de pose prêt pour un jeu de construction. KwFX_SALLE_VERTE.plan, monter.', quand: ['mariage, baptême ou communion à la maison', 'fête dans la kour', 'construire un abri végétal', 'tressage de palmes de cocotier'],
    regles: ['Aucun clou dans une salle verte : chaque croisement de perches a son lien végétal.', 'La charpente se monte plusieurs jours avant, la verdure la veille au soir, les fleurs le matin même.', 'Une perche posée sur une autre se décale de la somme des deux rayons : sans cela, les bambous se traversent.', 'Un lien se modèle pour les deux rayons qu\'il serre ; un seul modèle mis à l\'échelle flotte autour des perches fines.', 'Sagou veut dire cycas à La Réunion, pas le palmier du même nom.', 'Ne montrer aucun objet de prière dans la salle du bal tamoul, et faire relire les dimensions par quelqu\'un qui en a monté.'] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  return API;
});
