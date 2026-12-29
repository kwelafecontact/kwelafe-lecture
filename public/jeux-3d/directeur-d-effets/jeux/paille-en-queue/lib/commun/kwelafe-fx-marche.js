/*! KwFX Marché 1.1 (28 décembre 2026), Kwélafé Production.
 * Le marché forain de La Réunion, à monter dans n'importe quel jeu : les étals, ce qu'on y vend, les vendeurs qui servent et les gens qui font leurs courses.
 * Demande de KWélafé : un labo pour créer des marchés, avec des vendeurs et des acheteurs qui ont affaire les uns aux autres, et l'aspect le plus authentique possible.
 *
 *   const plan = KwFX_MARCHE.tirer(42, { etals: 10, mois: 12 });                  // calcul pur : la même graine redonne le même marché
 *   const M = KwFX_MARCHE.creer({ plan, pnj: KwFX_PNJ });                         // le monde, les têtes ; testé sans image (tests/kwfx-marche.test.cjs)
 *   M.vendeur(0, corps); M.client(corps, { graine: 7 });                          // corps : fx.personnages.creer(...) ou tout objet qui sait position, diriger, geste, tourner
 *   M.maj(dt);  M.sur = (quoi, d) => {};                                          // prend, pese, paye, sac, reassort, dit : ce que l'image doit montrer
 *   const V = await KwFX_MARCHE.monter({ THREE, GLTFLoader, scene, marche: M, reserve, base: '../marche-labo/modeles/', tissus: '../commun/garde-robe/' }); V.maj(dt);
 *
 *   V.affiner({ base: '../marche-labo/objets/', qualite: 2 });  V.voir(camera);     // de près, les objets haute qualité ; voir : juste avant le dessin
 *
 * Une tête de client : une liste de courses, un budget, un caractère (économe ou pressé), et seulement ce qu'il a vu ou ce qu'on lui a dit. Il compare les prix, attend son tour, demande, paie, repart avec son sac.
 * Une tête de vendeur : il sert dans l'ordre d'arrivée, prend, pèse, encaisse, remet du stock, range, appelle les passants, parle au voisin.
 * Ce sont des règles écrites et des notes, pas une intelligence qui comprend. Prix : relevé officiel de la DAAF (voir PRIX), sauf ceux marqués « repere ». Mètres, y vers le haut ; un étal regarde vers +z, le client est devant. */
(function (racine, usine) { if (typeof module === 'object' && module.exports) module.exports = usine(); else racine.KwFX_MARCHE = usine(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = '1.1', PI = Math.PI, borne = (x, a, b) => x < a ? a : x > b ? b : x, angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  const des = g => { let a = (Math.floor(g) * 2654435761 + 974) >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r(); r(); return { r, entre: (x, y) => x + (y - x) * r(), dans: L => L[Math.min(L.length - 1, Math.floor(r() * L.length))], oui: p => r() < p }; };
  const euros = x => x.toFixed(2).replace('.', ',') + ' €';

  /* ===== 1. ce qu'on vend =====
   * p : [le moins cher, le prix moyen, le plus cher] ; u : unité ; kg : ce que pèse un morceau visible sur l'étal ; n : combien on en voit ; q : quantités demandées ; mois : saison (absent : toute l'année)
   * modele : pièce de la réserve ; objet : pièce de marche.glb. src : 'daaf' (relevé) ou 'repere' (à valider). */
  const PRIX = { titre: 'Mercuriale fruits et légumes, prix au détail sur les marchés forains, vendredi 9 janvier 2026', auteur: 'DAAF de La Réunion, Service de l’information statistique et économique', lien: 'https://daaf.reunion.agriculture.gouv.fr/IMG/pdf/mercuriale_legumesfruits_forain_09-01-2026.pdf' };
  const D = 'daaf', R = 'repere', PRODUITS = {
    tomate: { nom: 'Tomates', un: 'tomates', de: 'de ', p: [1.8, 2.63, 3], u: 'kg', kg: 0.09, n: 80, q: [0.5, 1, 2], modele: 'tomate', src: D },
    carotte: { nom: 'Carottes', un: 'carottes', de: 'de ', p: [2, 2.73, 3.5], u: 'kg', kg: 0.09, n: 60, q: [0.5, 1], modele: 'carotte', pose: 'couche', src: D },
    chouchou: { nom: 'Chouchou', un: 'chouchou', de: 'de ', p: [2.5, 3, 3], u: 'kg', kg: 0.33, n: 24, q: [1, 2], modele: 'chouchou', pose: 'couche', src: D },
    chou: { nom: 'Chou vert', un: 'chou', p: [1, 2.8, 3], u: 'pièce', n: 7, w: 1.5, q: [1], modele: 'chou', src: D },
    bringelle: { nom: 'Bringelles', un: 'bringelles', de: 'de ', p: [2, 2.67, 3], u: 'kg', kg: 0.22, n: 18, q: [0.5, 1], modele: 'bringelle', pose: 'couche', src: D },
    concombre: { nom: 'Concombre', un: 'concombre', p: [1, 1.43, 2.5], u: 'pièce', n: 12, w: 1.3, q: [1, 2], modele: 'concombre', pose: 'couche', src: D },
    oignon: { nom: 'Oignons', un: 'oignons', de: 'd’', p: [2.5, 4.3, 6], u: 'kg', kg: 0.1, n: 40, q: [0.5, 1], modele: 'oignon', src: D },
    citrouille: { nom: 'Citrouille', un: 'citrouille', de: 'de ', p: [1.5, 2.83, 3.5], u: 'kg', kg: 2.4, n: 3, w: 1.9, q: [2.4], modele: 'citrouille', src: D },
    poivron: { nom: 'Poivrons', un: 'poivrons', de: 'de ', p: [3.5, 4.33, 6], u: 'kg', kg: 0.16, n: 18, q: [0.5], modele: 'poivron', src: D },
    piment: { nom: 'Ti piment', un: 'ti piment', de: 'de ', p: [10, 13.83, 20], u: 'kg', kg: 0.004, n: 90, w: 0.8, q: [0.05, 0.1], modele: 'piment-vert', pose: 'couche', bol: true, src: D },
    haricot: { nom: 'Haricots verts', un: 'haricots verts', de: 'de ', p: [4.5, 5.88, 7], u: 'kg', kg: 0.02, n: 150, q: [0.5], modele: 'haricot', pose: 'couche', src: D },
    gingembre: { nom: 'Gingembre', un: 'gingembre', de: 'de ', p: [7, 8.67, 10], u: 'kg', kg: 0.1, n: 20, w: 0.9, q: [0.2], modele: 'gingembre', pose: 'couche', src: D },
    patate: { nom: 'Patates douces', un: 'patates douces', de: 'de ', p: [2.5, 2.82, 3.5], u: 'kg', kg: 0.4, n: 16, q: [1, 2], modele: 'patate', pose: 'couche', src: D },
    manioc: { nom: 'Manioc', un: 'manioc', de: 'de ', p: [2, 2.33, 2.8], u: 'kg', kg: 0.7, n: 9, w: 1.4, q: [1.4], modele: 'manioc', pose: 'couche', src: D },
    songe: { nom: 'Songe', un: 'songe', de: 'de ', p: [5, 7.23, 8], u: 'kg', kg: 1, n: 5, w: 1.4, q: [1], modele: 'songe', src: D },
    margoze: { nom: 'Margoze', un: 'margoze', de: 'de ', p: [4.5, 5.17, 6], u: 'kg', kg: 0.17, n: 16, q: [0.5], modele: 'margoze', pose: 'couche', src: D },
    thym: { nom: 'Thym', un: 'botte de thym', p: [1, 1, 1.5], u: 'botte', n: 26, w: 0.7, q: [1], modele: 'thym', pose: 'couche', fem: true, src: D },
    bredes: { nom: 'Brède chinois', un: 'botte de brède chinois', p: [1, 1.23, 1.5], u: 'botte', n: 9, w: 1.3, q: [1], objet: 'bouquet-bredes', fem: true, src: D },
    radis: { nom: 'Radis', un: 'botte de radis', p: [1.5, 1.83, 2], u: 'botte', n: 12, q: [1], modele: 'radis', pose: 'couche', fem: true, src: D },
    letchi: { nom: 'Letchis', un: 'letchis', de: 'de ', p: [2, 3.5, 4], u: 'kg', kg: 0.04, n: 260, q: [1, 2], modele: 'letchi', mois: [11, 12, 1], src: D },
    mangue: { nom: 'Mangue José', un: 'mangue José', de: 'de ', p: [3, 6.37, 9.9], u: 'kg', kg: 0.28, n: 30, q: [1], modele: 'mangue', pose: 'couche', mois: [10, 11, 12, 1, 2, 3], src: D },
    papaye: { nom: 'Papaye', un: 'papaye', de: 'de ', p: [1.99, 2.98, 3.5], u: 'kg', kg: 0.8, n: 9, w: 1.4, q: [0.8, 1.6], modele: 'papaye', pose: 'couche', src: D },
    banane: { nom: 'Banane figue', un: 'bananes figues', de: 'de ', p: [3, 3, 3.5], u: 'kg', kg: 1, n: 9, w: 1.5, q: [1], modele: 'bananes', pose: 'couche', src: D },
    ananas: { nom: 'Ananas Victoria', un: 'ananas Victoria', p: [1, 1.73, 2], u: 'pièce', n: 12, w: 1.4, q: [1, 2, 3], modele: 'ananas', src: D },
    pitaya: { nom: 'Pitaya', un: 'pitaya', de: 'de ', p: [7.5, 10.98, 13.5], u: 'kg', kg: 0.35, n: 12, q: [0.7], modele: 'pitaya', mois: [12, 1, 2, 3, 4, 5], src: D },
    grenadelle: { nom: 'Grenadelle', un: 'grenadelles', de: 'de ', p: [4, 6.62, 9.9], u: 'kg', kg: 0.06, n: 54, q: [0.5], modele: 'grenadelle', mois: [12, 1, 2, 3], src: D },
    citron: { nom: 'Citron galet', un: 'citron galet', p: [0.25, 0.38, 0.5], u: 'pièce', n: 50, q: [3, 4], modele: 'citron-galet', src: D, note: 'prix du citron vert à la pièce' },
    combava: { nom: 'Combava', un: 'combava', p: [1, 1.47, 2], u: 'pièce', n: 18, q: [1, 2], modele: 'combava', src: D },
    avocat: { nom: 'Avocat', un: 'avocat', p: [4, 5, 5], u: 'pièce', n: 12, q: [1], modele: 'avocat', mois: [4, 5, 6, 7, 8, 9], src: D },
    fraise: { nom: 'Fraises', un: 'barquette de fraises', p: [2, 3, 3.5], u: 'barquette', n: 10, q: [1], modele: 'fraise', barquette: 13, fem: true, mois: [10, 11, 12, 1], src: D },
    peche: { nom: 'Pêche péi', un: 'pêches', de: 'de ', p: [3, 3.5, 4], u: 'kg', kg: 0.1, n: 36, q: [0.5, 1], modele: 'peche', mois: [11, 12], src: D },
    coco: { nom: 'Coco sec', un: 'coco sec', p: [5, 5, 5], u: 'pièce', n: 10, q: [1], modele: 'coco', src: D },
    'coco-frais': { nom: 'Coco à boire', un: 'coco à boire', p: [2.5, 3, 4], u: 'pièce', n: 10, q: [1, 2], modele: 'coco-vert', src: R, coupe: true, boire: true },
    curcuma: { nom: 'Safran péi', un: 'cuillères de safran péi', p: [2, 3, 4], u: 'sachet', n: 1, q: [1], objet: 'bol', couleur: '#d98a0b', stock: 30, src: R, note: 'curcuma en poudre', un1: 'sachet de safran péi' },
    massale: { nom: 'Massalé', un: 'sachet de massalé', p: [2, 3, 4], u: 'sachet', n: 1, q: [1], objet: 'bol', couleur: '#8a5a22', stock: 30, src: R },
    'piment-poudre': { nom: 'Piment moulu', un: 'sachet de piment moulu', p: [2, 3, 4], u: 'sachet', n: 1, q: [1], objet: 'bol', couleur: '#a8280f', stock: 30, src: R },
    vanille: { nom: 'Vanille Bourbon', un: 'fagot de vanille', p: [5, 8, 12], u: 'fagot', n: 12, q: [1], modele: 'vanille', pose: 'couche', corbeille: true, src: R },
    'safran-frais': { nom: 'Safran vert', un: 'safran frais', de: 'de ', p: [5, 7, 9], u: 'kg', kg: 0.06, n: 26, q: [0.2], modele: 'safran', pose: 'couche', src: R, note: 'curcuma frais' },
    ail: { nom: 'Ail péi', un: 'ail péi', de: 'd’', p: [17, 26.67, 30], u: 'kg', kg: 0.05, n: 46, w: 0.8, q: [0.2], modele: 'ail', src: D },
    cabas: { nom: 'Cabas brodé', un: 'cabas', p: [12, 18, 25], u: 'pièce', n: 6, q: [1], objet: 'cabas', main: true, src: R },
    tente: { nom: 'Tente vacoa', un: 'tente en vacoa', p: [15, 22, 30], u: 'pièce', n: 5, q: [1], objet: 'tente', main: true, fem: true, src: R },
    chapeau: { nom: 'Chapeau', un: 'chapeau', p: [8, 12, 18], u: 'pièce', n: 7, q: [1], objet: 'chapeau', src: R },
    capeline: { nom: 'Capeline vacoa', un: 'capeline', p: [12, 18, 25], u: 'pièce', n: 5, q: [1], objet: 'capeline', fem: true, src: R },
    van: { nom: 'Van', un: 'van', p: [10, 14, 18], u: 'pièce', n: 6, q: [1], objet: 'van', src: R },
    natte: { nom: 'Natte', un: 'natte', p: [15, 20, 30], u: 'pièce', n: 4, w: 0.35, q: [1], objet: 'natte', fem: true, src: R },
    pilon: { nom: 'Pilon', un: 'pilon', p: [25, 35, 50], u: 'pièce', n: 5, q: [1], objet: 'pilon', src: R },
    samoussa: { nom: 'Samoussas', un: 'samoussas', p: [0.3, 0.4, 0.5], u: 'pièce', n: 90, q: [5, 6, 10], objet: 'samoussa', manger: true, src: R },
    bouchon: { nom: 'Bouchons', un: 'bouchons', p: [0.4, 0.5, 0.6], u: 'pièce', n: 80, q: [6, 10], objet: 'bouchon', manger: true, src: R },
    'bonbon-piment': { nom: 'Bonbons piment', un: 'bonbons piment', p: [0.2, 0.3, 0.4], u: 'pièce', n: 110, q: [6, 10], objet: 'bonbon-piment', manger: true, src: R },
    'bonbon-coco': { nom: 'Bonbons coco', un: 'bonbons coco', p: [0.4, 0.5, 0.7], u: 'pièce', n: 90, q: [4, 6], objet: 'bonbon-coco', couleurs: ['#e9a0b8', '#f4efe2', '#9fcf8e', '#8fc6df', '#f2d15c'], src: R },
    achards: { nom: 'Achards', un: 'pot d’achards', p: [4, 5, 7], u: 'pot', n: 14, q: [1], objet: 'bocal', couleur: '#d7a01c', capot: '#2f7d46', src: R },
    miel: { nom: 'Miel péi', un: 'pot de miel', p: [7, 10, 14], u: 'pot', n: 14, q: [1], objet: 'bocal', couleur: '#b8660f', capot: '#e3b52e', src: R },
    confiture: { nom: 'Confiture goyavier', un: 'pot de confiture de goyavier', p: [4, 5, 7], u: 'pot', n: 14, q: [1], objet: 'bocal', couleur: '#8e1526', capot: '#f0ece0', src: R },
    pareo: { nom: 'Paréo', un: 'paréo', p: [8, 12, 15], u: 'pièce', n: 8, q: [1], objet: 'pareo', src: R },
    hortensia: { nom: 'Hortensia', un: 'pied d’hortensia', p: [6, 9, 12], u: 'pied', n: 4, q: [1], plante: 'hortensia', src: R },
    rose: { nom: 'Rose Édouard', un: 'rosier', p: [8, 12, 15], u: 'pied', n: 4, q: [1], plante: 'rose-edouard', src: R },
    agapanthe: { nom: 'Agapanthe', un: 'agapanthe', p: [5, 8, 10], u: 'pied', n: 4, q: [1], plante: 'agapanthe', fem: true, src: R },
    geranium: { nom: 'Géranium rosat', un: 'géranium rosat', p: [4, 6, 8], u: 'pied', n: 4, q: [1], plante: 'geranium-rosat', src: R }
  };
  PRODUITS.curcuma.un = PRODUITS.curcuma.un1; delete PRODUITS.curcuma.un1;
  /* les métiers du marché ; base : sur quoi on pose. Le nom de l'étal dit ce qu'on y trouve, jamais une vraie enseigne. */
  const GENRES = {
    legumes: { nom: 'Légumes', table: 'etal', max: 8, appel: 'Tomates, chouchou, tout est frais de ce matin !', produits: ['tomate', 'carotte', 'chouchou', 'chou', 'bringelle', 'concombre', 'oignon', 'citrouille', 'poivron', 'piment', 'haricot', 'gingembre', 'patate', 'manioc', 'songe', 'margoze', 'bredes', 'thym', 'radis', 'ail'] },
    fruits: { nom: 'Fruits', table: 'etal', max: 7, appel: 'Venez goûter, les fruits sont bien mûrs !', produits: ['letchi', 'mangue', 'papaye', 'banane', 'ananas', 'pitaya', 'grenadelle', 'citron', 'combava', 'avocat', 'fraise', 'peche'] },
    ananas: { nom: 'Ananas Victoria', table: 'etal', max: 1, tas: 64, appel: 'Ananas Victoria, bien sucrés !', produits: ['ananas'] },
    coco: { nom: 'Cocos', table: 'etal', max: 2, tas: 14, appel: 'Un coco bien frais ?', produits: ['coco-frais', 'coco'] },
    epices: { nom: 'Épices et vanille', table: 'etal-nappe', max: 6, appel: 'Vanille Bourbon, safran péi, sentez-moi ça !', produits: ['vanille', 'curcuma', 'massale', 'piment-poudre', 'safran-frais', 'ail', 'gingembre'] },
    vannerie: { nom: 'Vannerie et pilons', table: 'etal-nappe', max: 6, appel: 'Chapeaux, tentes, tout est tressé à la main !', produits: ['cabas', 'tente', 'chapeau', 'capeline', 'van', 'natte', 'pilon'] },
    samoussas: { nom: 'Samoussas et bouchons', table: 'etal-nappe', max: 3, appel: 'Samoussas bien chauds !', produits: ['samoussa', 'bouchon', 'bonbon-piment'] },
    douceurs: { nom: 'Douceurs et bocaux', table: 'etal-nappe', max: 4, appel: 'Miel péi, achards, bonbons coco !', produits: ['bonbon-coco', 'achards', 'miel', 'confiture'] },
    tissus: { nom: 'Paréos', table: null, max: 1, appel: 'Regardez les couleurs, touchez le tissu !', produits: ['pareo'] },
    fleurs: { nom: 'Fleurs et plants', table: null, max: 4, appel: 'De belles plantes pour la kour !', produits: ['hortensia', 'rose', 'agapanthe', 'geranium'] }
  };
  /* couleurs vues sur les toiles de Saint-Paul : beaucoup de rouge, du rouge et bleu, du vert, du rose passé */
  const TOILES = [['#b3161c', '#b3161c'], ['#b3161c', '#17337a'], ['#c2261d', '#c2261d'], ['#14634b', '#14634b'], ['#c96f7c', '#e7ddd0'], ['#17337a', '#17337a'], ['#b3161c', '#e9e2d2'], ['#d2781c', '#b3161c']];
  const NAPPES = ['#efe9dc', '#c65a2e', '#2f6f86', '#d9b13a', '#8c2f45', '#5f8a58'];
  const PLASTIQUES = ['#8f1f22', '#23262a', '#b99a63', '#1f5fa8', '#1d7a4c', '#8f1f22'], VIFS = ['#8fd13a', '#efe7dc', '#2aa9a0', '#e2703a', '#d23b7a', '#2f6fc0'];

  const enSaison = (id, mois) => !PRODUITS[id].mois || PRODUITS[id].mois.includes(mois);
  /** de quoi garnir un étal : les produits, leur prix à cet étal, leur place sur la table */
  function garnir(e, d, mois, o) {
    const G = GENRES[e.genre], L = (o && o.produits || G.produits).filter(i => PRODUITS[i] && enSaison(i, mois)), choix = []; const reste = L.slice(); while (reste.length && choix.length < G.max) choix.push(o && o.produits ? reste.shift() : reste.splice(Math.floor(d.r() * reste.length), 1)[0]);
    const rangs = !G.table ? 1 : choix.length <= 3 ? 1 : 2, parRang = Math.ceil(choix.length / rangs), pese = !!G.table && choix.some(i => PRODUITS[i].u === 'kg'), LT = pese ? 1.98 : 2.3, dx = pese ? -0.18 : 0, PT = 0.98; e.pese = pese;
    e.produits = choix.map((id, i) => { const P = PRODUITS[id], rg = Math.floor(i / parRang), voisins = choix.slice(rg * parRang, (rg + 1) * parRang), W = voisins.map(v => PRODUITS[v].w || 1), somme = W.reduce((a, b) => a + b, 0), k = i - rg * parRang, l = LT * W[k] / somme, x0 = LT * W.slice(0, k).reduce((a, b) => a + b, 0) / somme, u = d.r(), [a, m, b] = P.p; let prix = u < 0.5 ? a + (m - a) * (0.35 + 1.3 * u) : m + (b - m) * (1.3 * (u - 0.5)); prix = Math.round(prix * (P.u === 'kg' || prix > 5 ? 10 : 20)) / (P.u === 'kg' || prix > 5 ? 10 : 20); const max = P.stock || (G.tas && i === 0 ? G.tas : P.n); return { id, prix: Math.max(a, prix), stock: max, max, x: dx - LT / 2 + x0 + l / 2, z: rangs === 1 ? 0 : (rg ? -1 : 1) * PT / 4, l: l * 0.94, p: PT / rangs * 0.94 }; });
    return e;
  }
  const L_ETAL = 3.3;                                                       // un parasol de 3 m et le passage du vendeur
  /** @param graine entier ; @param o { etals: 4 à 16, mois: 1 à 12, genres: ['fruits', ...], allee: 3.4 } */
  function tirer(graine, o) {
    o = o || {}; const g = Math.floor(Math.abs(+graine)) || 1, d = des(g), n = borne(Math.round(o.etals || 10), 2, 16), mois = borne(Math.round(o.mois || 12), 1, 12), allee = o.allee || 4.2, G = [], base = ['legumes', 'fruits', 'coco', 'samoussas', 'legumes', 'vannerie', 'ananas', 'epices', 'legumes', 'douceurs', 'tissus', 'fruits', 'fleurs', 'legumes', 'fruits', 'vannerie'];
    if (o.genres) for (let i = 0; i < n; i++) G.push(o.genres[i % o.genres.length]); else { for (let i = 0; i < n; i++) G.push(base[i]); for (let i = n - 1; i > 0; i--) { const j = Math.floor(d.r() * (i + 1)); [G[i], G[j]] = [G[j], G[i]]; } }
    const etals = G.map((genre, i) => { const f = [d.entre(-0.08, 0.08), d.entre(-0.06, 0.06)]; return { id: 'etal-' + i, n: i, genre: GENRES[genre] ? genre : 'legumes', x: 0, z: 0, cap: 0, ecart: f, toile: d.dans(TOILES), nappe: d.dans(NAPPES), plastique: d.dans(PLASTIQUES), vif: d.dans(VIFS), vendeur: Math.floor(d.r() * 9000) + 1, arrange: d.r(), bavard: d.r() }; });
    etals.forEach(e => garnir(e, d, mois)); return placer({ graine: g, mois, allee, etals });
  }
  /** deux rangées face à face ; à rappeler quand la liste des étals change */
  function placer(plan) { const n = plan.etals.length, cote = Math.ceil(n / 2); plan.etals.forEach((e, i) => { const r = i < cote ? 0 : 1, k = r ? i - cote : i, m = r ? n - cote : cote, f = e.ecart || [0, 0]; e.n = i; e.id = 'etal-' + i; e.x = (k - (m - 1) / 2) * L_ETAL + f[0]; e.z = (r ? 1 : -1) * (plan.allee / 2 + 0.55 + f[1]); e.cap = r ? PI : 0; }); plan.long = cote * L_ETAL / 2; plan.rayon = Math.min(17, plan.long + 3.2); return plan; }
  function nouvelEtal(genre, graine, mois) { const d = des(graine); return garnir({ genre: GENRES[genre] ? genre : 'legumes', ecart: [d.entre(-0.08, 0.08), d.entre(-0.06, 0.06)], toile: d.dans(TOILES), nappe: d.dans(NAPPES), plastique: d.dans(PLASTIQUES), vif: d.dans(VIFS), vendeur: Math.floor(d.r() * 9000) + 1, arrange: d.r(), bavard: d.r() }, d, mois); }
  const versMonde = (e, x, z) => { const c = Math.cos(e.cap), s = Math.sin(e.cap); return [e.x + x * c + z * s, e.z - x * s + z * c]; };

  /* ===== 2. la vie du marché ===== */
  function creer(cfg) {
    const plan = cfg.plan, PNJ = cfg.pnj || (typeof window !== 'undefined' ? window : globalThis).KwFX_PNJ; if (!PNJ) throw new Error('KwFX Marché : charger kwelafe-fx-pnj.js avant'); const sol = cfg.sol || (() => 0), D0 = des(plan.graine + 7000);
    const M = { plan, etals: [], vendeurs: [], clients: [], sur: cfg.sur || (() => {}), pluie: false, heure: 0, ventes: 0, recette: 0, journal: [], affluence: 1 }, monde = PNJ.monde({ sol, rayon: plan.rayon, haut: (x, z) => Math.abs(z) > plan.allee / 2 + 4.6 && Math.abs(x) > 99 ? 9 : 0, objets: [] }); M.monde = monde;
    /* chaque étal prend sa place au sol : la table, la réserve derrière, le mât. Trois places devant, réservées une par une. */
    function poserEtal(e) {
      const s = { ...e, e, file: [], vente: null, places: [-0.78, 0, 0.78].map((x, i) => { const [X, Z] = versMonde(e, x, 1.06); return { i, x: X, z: Z, pris: null }; }), libre: 0 }; const [mx, mz] = versMonde(e, 0, 0); monde.ajouter({ id: e.id, genre: 'etal', nom: GENRES[e.genre].nom, x: mx, z: mz, cap: e.cap, l: 2.5, p: 1.12, h: 0.9, muet: true });
      const [rx, rz] = versMonde(e, 0, -2.15); monde.ajouter({ id: e.id + '-fond', genre: 'fond', x: rx, z: rz, cap: e.cap, l: 2.9, p: 0.55, h: 0.95, muet: true }); s.local = (x, z) => versMonde(e, x, z); s.produit = id => e.produits.find(p => p.id === id); return s;
    }
    plan.etals.forEach(e => M.etals.push(poserEtal(e)));
    M.refaire = i => { const e = plan.etals[i], s = M.etals[i]; if (s.vente) finVente(s, true); s.file.slice().forEach(c => c.lacher && c.lacher()); s.file.length = 0; s.places.forEach(p => { p.pris = null; }); monde.retirer(e.id); monde.retirer(e.id + '-fond'); const n = poserEtal(e), v = s.vendeur; Object.assign(s, n); s.vendeur = v; if (v) { v.tache = null; v.etal = s; } M.clients.forEach(c => c.oublier(s.id)); return s; };
    const noter = t => { M.journal.push(t); if (M.journal.length > 40) M.journal.shift(); }, dist = (p, x, z) => Math.hypot(x - p.position.x, z - p.position.z);
    const dire = (q, t, duree) => { t = t[0].toUpperCase() + t.slice(1); q.dit = t; q.ditT = duree || 2.6; if (q.corps && q.corps.parler) q.corps.parler(t); M.sur('dit', { qui: q, texte: t }); };

    /* ---- marcher : le chemin et les égards viennent de KwFX PNJ ---- */
    function jambes(B) {
      let route = null, etape = 0, colle = 0, avant = [0, 0], essais = 0, ecart = 0, but = null; const p = B.corps;
      return { partir(x, z) { route = monde.chemin(p.position.x, p.position.z, x, z); but = [x, z]; etape = 1; colle = 0; avant = [p.position.x, p.position.z]; if (route && route.length < 2) route = [[p.position.x, p.position.z], [x, z]]; return !!route; }, arreter() { route = null; p.diriger(0, 0); }, enRoute: () => !!route, but: () => but,
        /** vrai : arrivé ; faux : en chemin ; null : impossible */
        marcher(dt, pres) {
          if (!route) return null; const q = p.position; let [bx, bz] = route[etape], d = Math.hypot(bx - q.x, bz - q.z), fin = etape >= route.length - 1; if (d < (fin ? pres || 0.14 : 0.32)) { if (fin) { p.diriger(0, 0); route = null; essais = 0; return true; } etape++; fin = etape >= route.length - 1; [bx, bz] = route[etape]; d = Math.hypot(bx - q.x, bz - q.z); }
          let ux = (bx - q.x) / (d || 1), uz = (bz - q.z) / (d || 1); const v = Math.max(0.6, p.vitesse || 0), A = []; for (const t of M.clients) if (t !== B && t.corps && t.la && Math.abs(t.corps.position.x - q.x) < 4.5) A.push({ id: t.id, x: t.corps.position.x, z: t.corps.position.z, vx: (t.corps.vitesse || 0) * Math.sin(t.corps.cap), vz: (t.corps.vitesse || 0) * Math.cos(t.corps.cap) });
          const e = PNJ.eviter({ x: q.x, z: q.z, vx: ux * v, vz: uz * v }, A); ecart += (e.cote - ecart) * Math.min(1, dt * 6); if (Math.abs(ecart) > 0.05) { const x = ux + uz * ecart, z = uz - ux * ecart, l = Math.hypot(x, z); if (monde.haut(q.x + x / l * 0.45, q.z + z / l * 0.45) <= 0.05) { ux = x / l; uz = z / l; } }
          const lent = Math.min(Math.max(0.35, e.frein), fin && d < 0.7 ? 0.5 : 1) * (B.pas || 1); p.diriger(ux * lent, uz * lent);
          colle += dt; if (colle > 1.8) { const fait = Math.hypot(q.x - avant[0], q.z - avant[1]); colle = 0; avant = [q.x, q.z]; if (fait < 0.16) { if (++essais > 4) { route = null; essais = 0; p.diriger(0, 0); return null; } const b = but, a = (p.cap || 0) + PI / 2 * (B.d.oui(0.5) ? 1 : -1), x = q.x + 0.55 * Math.sin(a), z = q.z + 0.55 * Math.cos(a); if (this.partir(b[0], b[1]) && monde.haut(x, z) <= 0.05) route.splice(1, 0, [x, z]); if (!route) return null; } else essais = 0; } return false;
        } };
    }
    /** quelques pas en ligne droite, pour le vendeur derrière sa table */
    function pas(p, x, z, pres) { const dx = x - p.position.x, dz = z - p.position.z, d = Math.hypot(dx, dz); if (d < (pres || 0.09)) { p.diriger(0, 0); return true; } const k = borne(d / 0.6, 0.32, 0.8) / d; p.diriger(dx * k, dz * k); return false; }
    const face = (p, x, z) => p.tourner(Math.atan2(x - p.position.x, z - p.position.z));

    /* ---- une vente : dans l'ordre, chacun son geste. Une seule à la fois par étal. ---- */
    const quantite = (P, q) => P.u === 'kg' ? (q === 0.5 ? 'une livre ' + (P.de || 'de ') + P.un : q < 1 ? Math.round(q * 1000) + ' g ' + (P.de || 'de ') + P.un : q === 1 ? 'un kilo ' + (P.de || 'de ') + P.un : String(q).replace('.', ',') + (q < 2 ? ' kilo ' : ' kilos ') + (P.de || 'de ') + P.un) : q === 1 ? (P.fem ? 'une ' : 'un ') + P.un : q + ' ' + P.un;
    /* « des tomates », « du manioc », « de l’ail », « un coco sec » */ const quelque = id => { const P = PRODUITS[id]; if (P.u !== 'kg') return (Math.min(...P.q) > 1 ? 'des ' : P.fem ? 'une ' : 'un ') + P.un; return (/^(chouchou|manioc|gingembre|songe|piment|safran-frais)$/.test(id) ? 'du ' : /^(citrouille|papaye|margoze|mangue|pitaya)$/.test(id) ? 'de la ' : id === 'ail' ? 'de l’' : 'des ') + P.un; }, sans = P => (/^[aeiouéèê]/.test(P.un) ? 'd’' : 'de ') + P.un;
    const tarif = (P, x) => euros(x) + (P.u === 'kg' ? ' le kilo' : P.u === 'pièce' ? ' pièce' : ' ' + (/botte|barquette/.test(P.u) ? 'la ' : 'le ') + P.u);
    function commencerVente(s, c) { s.vente = { c, e: 'bonjour', t: 0, panier: [], total: 0, i: 0, fait: false }; const v = s.vendeur; c.etat = 'servi'; dire(v, v.d.dans(['Bonjour !', 'Bonjour, je vous écoute', 'Bonjour, qu’est-ce qu’il vous faut ?'])); v.corps.geste(v.d.oui(0.5) ? 'saluer' : 'oui'); }
    function finVente(s, coupe) { const w = s.vente; if (!w) return; s.vente = null; s.vendeur && (s.vendeur.tache = null); if (w.c && !coupe) w.c.servi(s, w); else if (w.c) w.c.lacher(); M.sur('finVente', { etal: s, client: w.c, coupe: !!coupe }); }
    function vendre(s, dt) {
      const w = s.vente, c = w.c, v = s.vendeur, p = v.corps, q = c.corps; w.t += dt; const suite = e => { w.e = e; w.t = 0; w.fait = false; }, une = f => { if (!w.fait) { w.fait = true; f(); } };
      face(q, p.position.x, p.position.z); q.regarder(p.place ? p.place('head') : null); if (!/aller|prendre|peser/.test(w.e)) face(p, q.position.x, q.position.z); p.regarder(/prendre|aller/.test(w.e) ? null : q.place ? q.place('head') : null);
      if (w.e === 'bonjour') { const [x, z] = s.local(0.35, -0.98); pas(p, x, z, 0.35); if (w.t > 0.9) une(() => { dire(c, 'Bonjour !', 1.6); }); if (w.t > 1.9) suite('demande'); }
      else if (w.e === 'demande') { une(() => { w.a = c.demande(s, w); }); if (!w.a) { suite(w.panier.length ? 'payer' : 'rien'); return; } const P = PRODUITS[w.a.id], pr = s.produit(w.a.id); if (!w.a.dit) { w.a.dit = true; const cher = c.moinsCher(w.a.id, s, pr.prix); if (cher) { w.a.cher = cher; dire(c, 'C’est combien, ' + (P.un.length < 15 ? P.un : P.nom.toLowerCase()) + ' ?'); } else dire(c, (w.panier.length ? 'Et ' : '') + quantite(P, w.a.q) + ', s’il vous plaît'); q.geste('montrer'); } if (w.t > 2.1) suite(w.a.cher ? 'prix' : 'aller'); }
      else if (w.e === 'prix') { const pr = s.produit(w.a.id), P = PRODUITS[w.a.id]; une(() => { dire(v, tarif(P, pr.prix)); p.geste('parler'); }); if (w.t > 1.9) suite('marchande'); }
      else if (w.e === 'marchande') { const pr = s.produit(w.a.id), P = PRODUITS[w.a.id]; une(() => { dire(c, 'J’ai vu à ' + euros(w.a.cher.prix) + ' plus loin'); q.geste('non'); }); if (w.t > 2) { const mini = P.p[0], prix = Math.max(mini, Math.round(Math.max(w.a.cher.prix, pr.prix * 0.85) * 10) / 10); if (s.e.arrange > 0.35 && prix < pr.prix - 0.04) { w.a.prix = prix; dire(v, 'Allez, je vous le fais à ' + euros(prix)); p.geste('oui'); suite('accord'); } else { dire(v, 'Je ne peux pas descendre plus'); p.geste('non'); suite('refus'); } } }
      else if (w.e === 'accord') { if (w.t > 1.5) une(() => { dire(c, 'D’accord, ' + quantite(PRODUITS[w.a.id], w.a.q)); q.geste('oui'); }); if (w.t > 3) suite('aller'); }
      else if (w.e === 'refus') { if (w.t > 1.6) une(() => { dire(c, 'Tant pis, merci quand même'); c.refuser(s, w.a.id); }); if (w.t > 3) { w.a = null; suite('demande'); w.a = null; } }
      else if (w.e === 'aller') { const pr = s.produit(w.a.id), [x, z] = s.local(borne(pr.x, -1.0, 1.0), -0.98), [px, pz] = s.local(pr.x, pr.z); if (pas(p, x, z, 0.16) || w.t > 4) { p.diriger(0, 0); face(p, px, pz); if (!w.arr) w.arr = w.t; if (w.t - w.arr > 0.45) { w.arr = 0; suite('prendre'); } } }
      else if (w.e === 'prendre') { const pr = s.produit(w.a.id), P = PRODUITS[w.a.id]; une(() => { p.geste('prendre'); }); if (w.t > 0.95 && !w.a.pris) { const n = Math.min(pr.stock, P.u === 'kg' ? Math.max(1, Math.round(w.a.q / P.kg)) : w.a.q); w.a.pris = Math.max(1, n); const de = pr.stock; pr.stock = Math.max(0, pr.stock - w.a.pris); w.a.poids = P.u === 'kg' ? Math.max(0.02, w.a.q * (0.97 + 0.09 * v.d.r())) : null; M.sur('prend', { etal: s, produit: pr, id: w.a.id, n: w.a.pris, de, vers: P.u === 'kg' ? 'balance' : 'main' }); } if (w.t > 2.1) suite(P.u === 'kg' ? 'peser' : 'compter'); }
      else if (w.e === 'peser') { const P = PRODUITS[w.a.id], pr = s.produit(w.a.id), B = s.balance || (s.balance = [1.02, -0.36]), [x, z] = s.local(0.72, -0.98), [bx, bz] = s.local(...B); if (!w.arr) { if (pas(p, x, z, 0.16) || w.t > 3.4) { w.arr = w.t || 0.01; p.diriger(0, 0); face(p, bx, bz); } } else { const prix = Math.round(w.a.poids * (w.a.prix || pr.prix) * 100) / 100; une(() => { M.sur('pese', { etal: s, kg: w.a.poids, prix, id: w.a.id }); }); if (w.t - w.arr > 1.1 && !w.a.annonce) { w.a.annonce = true; dire(v, (w.a.poids < 1 ? Math.round(w.a.poids * 1000) + ' g' : w.a.poids.toFixed(2).replace('.', ',') + ' kg') + ', ' + euros(prix)); } if (w.t - w.arr > 2.3) { w.arr = 0; ajouter(prix, P); } } }
      else if (w.e === 'compter') { const P = PRODUITS[w.a.id], pr = s.produit(w.a.id), prix = Math.round(w.a.pris * (w.a.prix || pr.prix) * 100) / 100; une(() => { if (P.coupe) { p.geste('trancher'); dire(v, 'Je vous l’ouvre'); M.sur('tranche', { etal: s }); } }); if (w.t > (P.coupe ? 2.4 : 0.5)) ajouter(prix, P); }
      else if (w.e === 'autre') { une(() => { dire(v, 'Et avec ça ?', 1.8); }); if (w.t > 1.3) { suite('demande'); } }
      else if (w.e === 'payer') { une(() => { const seul = w.panier.length === 1; dire(v, seul && PRODUITS[w.panier[0].id].u === 'kg' ? 'Voilà !' : 'Ça fait ' + euros(w.total)); }); const [x, z] = s.local(borne(place(c), -0.8, 0.8) * 0.8, -0.98); pas(p, x, z, 0.2); if (w.t > 1.5 && !w.paie) { w.paie = true; q.geste('tendre'); dire(c, 'Tenez'); M.sur('paye', { etal: s, client: c, total: w.total }); } if (w.t > 3) suite('sac'); }
      else if (w.e === 'sac') { une(() => { p.geste('tendre'); M.sur('sac', { etal: s, client: c, panier: w.panier }); q.geste('tendre'); }); if (w.t > 1.25 && !w.remis) { w.remis = true; c.recoit(w); M.sur('remis', { etal: s, client: c, panier: w.panier }); } if (w.t > 2.1) { M.ventes++; M.recette += w.total; s.recette = (s.recette || 0) + w.total; noter(GENRES[s.genre].nom + ' : ' + w.panier.map(a => quantite(PRODUITS[a.id], a.q)).join(', ') + ', ' + euros(w.total)); suite('merci'); } }
      else if (w.e === 'merci') { une(() => { dire(v, v.d.dans(['Merci, bonne journée !', 'Merci, à la prochaine !', 'Merci bien !'])); p.geste('oui'); }); if (w.t > 0.9 && !w.fini) { w.fini = true; dire(c, c.d.dans(['Merci, au revoir', 'Merci, bonne journée', 'Merci bien !'])); q.geste('oui'); } if (w.t > 2.1) finVente(s); }
      else if (w.e === 'rien') { une(() => { dire(c, 'Je regarde seulement, merci', 2.2); q.geste('oui'); }); if (w.t > 2) finVente(s); }
      function ajouter(prix) { const a = w.a; w.panier.push({ id: a.id, q: a.q, n: a.pris, prix }); w.total = Math.round((w.total + prix) * 100) / 100; c.depense(prix); c.acheter(a.id); w.a = null; suite(c.demande(s, w, true) ? 'autre' : 'payer'); }
      function place(cl) { const i = s.places.findIndex(k => k.pris === cl.id); return i < 0 ? 0 : [-0.78, 0, 0.78][i]; }
    }

    /* ---- la tête d'un vendeur ---- */
    M.vendeur = (i, corps, o) => {
      const s = M.etals[i], d = des(s.e.vendeur + 31), V = { genre: 'vendeur', id: 'vendeur-' + i, nom: (o && o.nom) || 'Vendeur ' + (i + 1), etal: s, corps, d, tache: null, pensee: '', dit: '', ditT: 0, attente: d.entre(1, 5), appelT: d.entre(4, 14) }; s.vendeur = V; M.vendeurs[i] = V; const [x, z] = s.local(0.2, -0.98); corps.position.x = x; corps.position.z = z; corps.cap = s.cap;
      V.faire = () => V.tache ? V.tache.g : s.vente ? 'servir' : 'attendre';
      V.maj = dt => {
        if (V.ditT > 0) V.ditT -= dt; if (V.ditT <= 0) V.dit = ''; if (s.vente) { if (V.tache) { corps.lever && corps.assis && corps.assis() && corps.lever(); V.tache = null; } vendre(s, dt); return; }
        /* quelqu'un attend devant : on le sert, dans l'ordre d'arrivée */
        const c = s.file.find(k => k.etat === 'attend'); if (c && !(V.tache && V.tache.g === 'reassort' && V.tache.e > 0)) { if (corps.assis && corps.assis()) { corps.lever(); V.tache = { g: 'leve', t: 0 }; } if (!V.tache || V.tache.g !== 'leve' || V.tache.t > 1.2) { V.tache = null; commencerVente(s, c); return; } }
        const T = V.tache; V.appelT -= dt; if (T) { T.t += dt; travailler(T, dt); return; } corps.diriger(0, 0); V.attente -= dt; if (V.attente > 0) { const q = plusProche(s); if (q && corps.place) { corps.regarder(q.corps.place ? q.corps.place('head') : null); } corps.tourner(s.cap); return; }
        V.attente = d.entre(1.5, 4.5); const vide = s.e.produits.filter(k => k.stock < k.max * 0.45).sort((a, b) => a.stock / a.max - b.stock / b.max)[0], passant = plusProche(s, 4.2);
        if (vide) V.tache = { g: 'reassort', t: 0, e: 0, k: vide }; else if (V.appelT <= 0 && passant && !M.pluie) { V.appelT = d.entre(14, 30); V.tache = { g: 'appel', t: 0 }; dire(V, GENRES[s.genre].appel, 3.4); corps.geste('appeler'); passant.entend(s); } else if (d.oui(0.3) && voisin(i)) V.tache = { g: 'voisin', t: 0, q: voisin(i), e: 0 }; else V.tache = { g: 'range', t: 0, k: d.dans(s.e.produits), e: 0 };
      };
      function travailler(T, dt) {
        if (T.g === 'leve') { if (T.t > 1.4) V.tache = null; }
        else if (T.g === 'appel') { const q = plusProche(s); if (q) face(corps, q.corps.position.x, q.corps.position.z); if (T.t > 2.8) V.tache = null; }
        else if (T.g === 'range') { if (!T.k) { V.tache = null; return; } const [x, z] = s.local(borne(T.k.x, -1, 1), -0.98); if (T.e === 0) { if (pas(corps, x, z, 0.14) || T.t > 4) { T.e = 1; T.t = 0; face(corps, ...s.local(T.k.x, T.k.z)); V.pensee = 'Je range un peu'; } } else if (T.e === 1 && T.t > 0.5) { corps.geste('prendre'); T.e = 2; } else if (T.e === 2 && T.t > 2.8) V.tache = null; }
        else if (T.g === 'voisin') { const q = T.q; face(corps, q.corps.position.x, q.corps.position.z); corps.regarder(q.corps.place ? q.corps.place('head') : null); const tour = Math.floor(T.t / 2.8); if (tour !== T.tour) { T.tour = tour; if (tour === 0) dire(V, d.dans(['Il y a du monde ce matin', 'Ça marche, la vente ?', 'Il va faire chaud aujourd’hui'])), corps.geste('parler'); else if (tour === 1 && !q.tache && !q.etal.vente) { dire(q, q.d.dans(['Oui, ça va', 'Doucement, doucement', 'Comme d’habitude'])); q.corps.geste('oui'); } else if (tour >= 2) V.tache = null; } }
        else if (T.g === 'reassort') { /* se tourner, prendre dans les cagettes, revenir garnir */ const [cx, cz] = s.local(borne(T.k.x, -0.9, 0.9), -1.42), [x, z] = s.local(borne(T.k.x, -1, 1), -0.98); if (T.e === 0) { V.pensee = 'Je remets ' + quelque(T.k.id); if (pas(corps, cx, cz, 0.14) || T.t > 4) { face(corps, ...s.local(T.k.x, -2.2)); T.e = 1; T.t = 0; } } else if (T.e === 1) { if (T.t > 0.5 && !T.b) { T.b = true; corps.geste('ramasser'); } if (T.t > 3) { T.e = 2; T.t = 0; } } else if (T.e === 2) { if (pas(corps, x, z, 0.14) || T.t > 4) { face(corps, ...s.local(T.k.x, T.k.z)); T.e = 3; T.t = 0; corps.geste('prendre'); } } else if (T.t > 1.3) { T.k.stock = T.k.max; M.sur('reassort', { etal: s, produit: T.k, id: T.k.id }); V.tache = null; } }
      }
      return V;
    };
    const plusProche = (s, r) => { let m = r || 5, q = null; for (const c of M.clients) if (c.la) { const e = dist(c.corps, s.x, s.z); if (e < m) { m = e; q = c; } } return q; };
    const voisin = i => { const s = M.etals[i]; return M.vendeurs.find((v, k) => v && k !== i && !v.etal.vente && !v.tache && Math.abs(v.etal.x - s.x) < L_ETAL * 1.2 && Math.abs(v.etal.z - s.z) < 1); };

    /* ---- la tête d'un client ---- */
    const portes = () => [[-plan.long - 1.6, 0], [plan.long + 1.6, 0]];
    M.client = (corps, o) => {
      o = o || {}; const n = M.clients.length, C = { genre: 'client', id: 'client-' + n, nom: o.nom || 'Client ' + (n + 1), corps, d: des((o.graine || n + 1) * 13 + plan.graine), la: false, etat: 'dehors', pensee: '', dit: '', ditT: 0, pas: 1 }, d = C.d, J = jambes(C); let sait, vus, T, attendu, vueT = 0, parleT = 20, refus, passages = 0; M.clients.push(C); C.jambes = J;
      /** une nouvelle matinée : une liste, un budget, un caractère */
      C.renaitre = () => {
        const vente = [...new Set(plan.etals.flatMap(e => e.produits.map(p => p.id)))], L = [], nb = 2 + Math.floor(d.r() * 3); for (let i = 0; i < 30 && L.length < nb; i++) { const id = d.dans(vente); if (id && !L.some(a => a.id === id)) L.push({ id, q: d.dans(PRODUITS[id].q), fait: false, vain: false }); }
        C.courses = L; C.budget = Math.round(d.entre(14, 60)); C.depart = C.budget; C.econome = d.r(); C.presse = d.r(); C.pas = 0.72 + 0.28 * C.presse; C.achats = []; C.gourmand = d.oui(0.4); sait = new Map(); vus = new Set(); refus = new Set(); T = null; attendu = 0; C.sac = null;
        /* un habitué connaît déjà un étal */ if (d.oui(0.45)) { const s = d.dans(M.etals); apprendre(s); C.fidele = s.id; } else C.fidele = null;
      };
      const apprendre = s => { if (vus.has(s.id)) { s.e.produits.forEach(k => { const L = sait.get(k.id); const a = L && L.find(z => z.s === s); if (a) a.prix = k.prix; }); return; } vus.add(s.id); s.e.produits.forEach(k => { const L = sait.get(k.id) || []; L.push({ s, prix: k.prix }); sait.set(k.id, L); }); };
      C.oublier = id => { if (!vus) return; vus.delete(id); for (const [k, L] of sait) sait.set(k, L.filter(a => a.s.id !== id)); }; C.sait = () => sait; C.connait = () => [...(vus || [])];
      C.moinsCher = (id, s, prix) => { if (C.econome < 0.45) return null; const L = (sait.get(id) || []).filter(a => a.s !== s && a.prix < prix * 0.94).sort((a, b) => a.prix - b.prix); return L[0] || null; };
      C.demande = (s, w, voir) => { const a = C.courses.find(k => !k.fait && !k.vain && !refus.has(s.id + k.id) && s.produit(k.id) && s.produit(k.id).stock > 0 && s.produit(k.id).prix * k.q <= C.budget); return a ? voir ? true : { id: a.id, q: PRODUITS[a.id].u === 'kg' ? a.q : Math.min(a.q, s.produit(a.id).stock) } : null; };
      C.refuser = (s, id) => refus.add(s.id + id); C.depense = x => { C.budget = Math.round((C.budget - x) * 100) / 100; }; C.acheter = id => { const a = C.courses.find(k => k.id === id); if (a) a.fait = true; C.achats.push(id); };
      C.recoit = w => { const p = PRODUITS[w.panier[w.panier.length - 1].id]; C.sac = C.sac || (p.main ? w.panier[w.panier.length - 1].id : 'sac'); if (w.panier.some(a => PRODUITS[a.id].manger || PRODUITS[a.id].boire)) C.faim = w.panier.find(a => PRODUITS[a.id].manger || PRODUITS[a.id].boire).id; };
      C.lacher = () => { quitter(); J.arreter(); T = null; C.etat = 'flane'; }; C.servi = s => { quitter(); apprendre(s); C.etat = 'flane'; T = { g: 'souffle', t: 0, d: 0.6 }; };
      function quitter() { M.etals.forEach(s => { const i = s.file.indexOf(C); if (i >= 0) s.file.splice(i, 1); s.places.forEach(p => { if (p.pris === C.id) p.pris = null; }); }); }
      C.entend = s => { if (C.etat !== 'flane' || vus.has(s.id)) return; if (d.oui(0.5 - 0.35 * C.presse)) { T = { g: 'voir', s, t: 0 }; if (!J.partir(...s.local(d.entre(-0.7, 0.7), 1.5))) T = null; else C.pensee = 'On m’appelle, je vais voir'; } };
      C.disponible = () => C.la && C.etat === 'flane' && (!T || /voir|flane|souffle/.test(T.g)) && parleT <= 0;
      const libre = s => s.places.find(p => !p.pris);
      function choisir() {
        const reste = C.courses.filter(a => !a.fait && !a.vain); if (M.pluie && !C.abrite) { const s = M.etals.filter(libre).sort((a, b) => dist(corps, a.x, a.z) - dist(corps, b.x, b.z))[0]; if (s) { const p = libre(s); p.pris = C.id; C.pensee = 'Il pleut, je me mets sous le parasol'; const [ax, az] = s.local([-0.78, 0, 0.78][p.i], 0.88); T = { g: 'abri', t: 0, s, p, d: d.entre(6, 14) }; if (!J.partir(ax, az)) { p.pris = null; T = null; } return; } }
        const N = []; for (const a of reste) { const L = (sait.get(a.id) || []).filter(k => { const pr = k.s.produit(a.id); return pr && pr.stock > 0 && !refus.has(k.s.id + a.id) && pr.prix * Math.min(a.q, 1) <= C.budget; }); if (!L.length) { if (vus.size >= M.etals.length) { a.vain = true; C.pensee = 'Pas ' + sans(PRODUITS[a.id]) + ' pour moi aujourd’hui'; } continue; } const mini = Math.min(...L.map(k => k.prix)); for (const k of L) { const p = libre(k.s); if (!p) continue; N.push({ note: 1 - dist(corps, k.s.x, k.s.z) / 30 - 0.18 * k.s.file.length - (k.prix / mini - 1) * 1.4 * C.econome + (C.fidele === k.s.id ? 0.35 : 0) + 0.1 * d.r() - (L.length < 2 && C.econome > 0.6 && vus.size < M.etals.length * 0.6 ? 0.5 : 0), k, a, p }); } }
        N.sort((a, b) => b.note - a.note); const b = N[0], pasVus = M.etals.filter(s => !vus.has(s.id));
        if (b && (b.note > 0.35 || !pasVus.length)) { b.p.pris = C.id; T = { g: 'acheter', t: 0, s: b.k.s, p: b.p, e: 0 }; C.pensee = 'Je vais prendre ' + quelque(b.a.id); if (!J.partir(b.p.x, b.p.z)) { b.p.pris = null; refus.add(b.k.s.id + b.a.id); T = null; } return; }
        if (reste.length && pasVus.length) { const s = pasVus.sort((a, z) => dist(corps, a.x, a.z) * (0.8 + 0.4 * d.r()) - dist(corps, z.x, z.z))[0]; T = { g: 'voir', t: 0, s }; C.pensee = 'Je cherche ' + quelque(reste[0].id); if (!J.partir(...s.local(d.entre(-0.9, 0.9), 1.55 + 0.35 * d.r()))) { vus.add(s.id); T = null; } return; }
        if (reste.length && N.length === 0 && reste.some(a => (sait.get(a.id) || []).some(k => !libre(k.s))) && attendu < 25) { T = { g: 'souffle', t: 0, d: 2.5 }; attendu += 2.5; C.pensee = 'Il y a du monde, j’attends un peu'; return; }
        /* les courses sont faites : on goûte, puis on rentre */
        if (C.gourmand) { C.gourmand = false; const s = M.etals.find(k => k.genre === 'samoussas' && libre(k)); if (s && !C.achats.includes('samoussa') && C.budget > 4) { C.courses.push({ id: s.e.produits[0].id, q: PRODUITS[s.e.produits[0].id].q[0], fait: false, vain: false }); apprendre(s); C.pensee = 'Ça sent bon, je prends quelque chose à manger'; return; } }
        const P_ = portes().sort((a, z) => dist(corps, z[0], z[1]) - dist(corps, a[0], a[1]))[passages % 2]; T = { g: 'partir', t: 0 }; C.pensee = C.achats.length ? 'J’ai fini mes courses, je rentre' : 'Je n’ai rien trouvé, je reviendrai'; if (!J.partir(...P_)) sortir();
      }
      function sortir() { quitter(); J.arreter(); C.la = false; C.etat = 'dehors'; C.attente = d.entre(3, 12) / Math.max(0.2, M.affluence); passages++; T = null; C.dit = ''; M.sur('sort', { client: C }); }
      C.entrer = (x, z) => { C.renaitre(); if (x == null) { const P_ = portes()[(n + passages) % 2]; x = P_[0]; z = P_[1] + d.entre(-0.8, 0.8); } corps.position.x = x; corps.position.z = z; C.la = true; C.etat = 'flane'; T = null; M.sur('entre', { client: C }); return C; };
      C.sortir = sortir; C.faire = () => T ? T.g : C.etat;
      C.maj = dt => {
        if (C.ditT > 0) C.ditT -= dt; if (C.ditT <= 0) C.dit = ''; if (!C.la) { C.attente = (C.attente == null ? d.entre(0, 14) : C.attente) - dt; if (C.attente <= 0 && C.permis !== false) C.entrer(); return; }
        /* emporté par son élan au coin d'une table : on le ramène au bord, sans à-coup */ const q0 = corps.position; if (monde.haut(q0.x, q0.z) > 0.05) for (let r = 0.04; r < 0.7; r += 0.04) { let ok = false; for (let k = 0; k < 12 && !ok; k++) { const a = k * PI / 6, x = q0.x + r * Math.cos(a), z = q0.z + r * Math.sin(a); if (monde.haut(x, z) <= 0.05) { const m = Math.min(1, 0.05 / r); q0.x += (x - q0.x) * m; q0.z += (z - q0.z) * m; ok = true; } } if (ok) break; }
        parleT -= dt; vueT -= dt; if (vueT <= 0) { vueT = 0.4; for (const s of M.etals) { const [fx, fz] = s.local(0, 0.6), e = dist(corps, fx, fz); if (e < 2.1 || (e < 5.5 && Math.abs(angle(Math.atan2(fx - corps.position.x, fz - corps.position.z) - corps.cap)) < 1.3)) apprendre(s); } }
        if (C.etat === 'servi') { corps.diriger(0, 0); return; }
        if (C.etat === 'attend') { const s = T && T.s; if (!s) { C.lacher(); return; } corps.diriger(0, 0); T.t += dt; const devant = s.vente && s.vente.c.corps; if (T.t < 1.5 || !devant || T.t % 9 < 5) { const pr = s.e.produits[Math.floor(T.t / 3 + n) % s.e.produits.length], [x, z] = s.local(pr ? pr.x : 0, pr ? pr.z : 0); face(corps, x, z); corps.regarder({ x, y: sol(x, z) + 0.95, z }); } else corps.regarder(devant.place ? devant.place('head') : null); if (T.t > 5 && !T.dit) { T.dit = true; dire(C, d.dans(['J’attends mon tour', 'Il y a du monde aujourd’hui', 'Prenez votre temps'])); } if (T.t > 48 + 60 * (1 - C.presse)) { dire(C, 'C’est trop long, je repasserai'); refus.add(s.id); C.lacher(); } return; }
        if (!T) { /* rencontrer quelqu'un qu'on croise */ if (parleT <= 0 && d.oui(0.35)) { const q = M.clients.find(k => k !== C && k.disponible() && dist(corps, k.corps.position.x, k.corps.position.z) < 2.6); if (q) { bavarder(C, q); return; } } choisir(); return; }
        T.t += dt;
        if (T.g === 'acheter') { const r = J.marcher(dt, 0.13); if (r === null) { quitter(); refus.add(T.s.id); T = { g: 'souffle', t: 0, d: 1 }; } else if (r) { T.s.file.push(C); C.etat = 'attend'; T.t = 0; face(corps, ...T.s.local(0, 0)); } }
        else if (T.g === 'voir') { const s = T.s, r = T.a ? true : J.marcher(dt, 0.3); if (r === null) { vus.add(s.id); T = null; } else if (r) { if (!T.a) { T.a = true; T.t = 0; apprendre(s); face(corps, ...s.local(0, 0)); corps.regarder({ x: s.x, y: sol(s.x, s.z) + 0.95, z: s.z }); if (d.oui(0.25)) corps.geste(d.oui(0.5) ? 'hanches' : 'montrer'); } if (T.t > 1.2 + 2.2 * (1 - C.presse)) { corps.tourner(null); corps.regarder(null); T = null; } } }
        else if (T.g === 'souffle') { if (T.t > T.d) { corps.tourner(null); corps.regarder(null); if (C.faim) { T = { g: 'manger', t: 0 }; const p = PRODUITS[C.faim]; C.faim = null; C.pensee = p.boire ? 'Je bois mon coco' : 'Je goûte pendant que c’est chaud'; const a = Math.atan2(corps.position.x - 0, corps.position.z || 0.01), z = 0.35 * Math.sign(corps.position.z || 1); void a; if (!J.partir(corps.position.x + d.entre(-1.2, 1.2), z)) T.ici = true; } else T = null; } }
        else if (T.g === 'manger') { if (!T.ici) { const r = J.marcher(dt, 0.3); if (r !== false) { T.ici = true; T.t = 0; } } else { if (!T.b && T.t > 0.3) { T.b = true; corps.geste('manger'); } if (T.t > 3.4 && !T.c) { T.c = true; corps.geste('manger'); dire(C, d.dans(['Mmm, c’est bon', 'Bien frais, ça fait du bien', 'Un régal'])); } if (T.t > 6.6) T = null; } }
        else if (T.g === 'abri') { if (!T.a) { const r = J.marcher(dt, 0.15); if (r === null) { quitter(); T = null; } else if (r) { T.a = true; T.t = 0; C.abrite = true; face(corps, ...T.s.local(0, 3)); } } else if (!M.pluie && T.t > 1.5 || T.t > T.d) { quitter(); T = null; if (!M.pluie) C.abrite = false; } }
        else if (T.g === 'parler') bavarde(dt);
        else if (T.g === 'partir') { const r = J.marcher(dt, 0.5); if (r !== false || T.t > 60) sortir(); }
        if (!M.pluie) C.abrite = false;
      };
      /* deux clients se parlent, et se disent où ils ont vu ce que l'autre cherche */
      C.commence = (q, premier) => { J.arreter(); quitter(); T = { g: 'parler', t: 0, q, premier, tour: -1 }; C.etat = 'flane'; }; C.tache = () => T;
      function bavarde() { const q = T.q, w = q.tache(); if (!w || w.g !== 'parler' || w.q !== C || T.t > 20) { corps.tourner(null); corps.regarder(null); parleT = d.entre(25, 60); T = null; return; } face(corps, q.corps.position.x, q.corps.position.z); corps.regarder(q.corps.place ? q.corps.place('head') : null); corps.diriger(0, 0); const tour = Math.floor(T.t / 2.7); if (tour === T.tour) return; T.tour = tour; const moi = (tour % 2 === 0) === T.premier;
        if (tour === 0) { corps.geste(moi ? 'saluer' : 'oui'); if (moi) dire(C, 'Tiens, bonjour !'); } else if (tour >= 4) { if (moi) dire(C, 'Allez, bon marché !'); parleT = d.entre(30, 70); corps.tourner(null); corps.regarder(null); T = null; } else if (moi) { const b = q.courses.find(a => !a.fait && !a.vain && (sait.get(a.id) || []).length); if (b) { const k = sait.get(b.id).slice().sort((x, y) => x.prix - y.prix)[0]; q.apprend(k.s); C.partage = (C.partage || 0) + 1; corps.geste('montrer'); dire(C, PRODUITS[b.id].nom + ' à ' + euros(k.prix) + ', là-bas', 3); } else { corps.geste('parler'); dire(C, d.dans(['Et la famille, ça va ?', 'Il fait bon ce matin', 'J’ai presque fini mes courses'])); } } else { corps.geste('oui'); if (tour === 2 || tour === 3) dire(C, d.dans(['Ah, merci !', 'Oui, oui', 'D’accord'])); } }
      C.apprend = apprendre; C.renaitre(); C.la = false; return C;
    };
    const bavarder = (a, b) => { a.commence(b, true); b.commence(a, false); };
    /** deux corps trop proches s'écartent, jamais dans une table */
    function separer(dt) { const L = M.clients.filter(c => c.la); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].corps.position, b = L[j].corps.position, dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 0.52 || Math.abs(dz) > 0.52) continue; const n = Math.hypot(dx, dz) || 0.01; if (n > 0.52) continue; const fixe = c => /servi|attend/.test(c.etat), k = (0.52 - n) / n * Math.min(1, dt * (n < 0.36 ? 26 : 10)), va = fixe(L[i]) ? 0 : fixe(L[j]) ? 1 : 0.5, /* coincé contre une table, on glisse le long */ bouge = (q, x, z) => { for (const [u, v] of [[x, z], [x * 1.4, 0], [0, z * 1.4], [-z, x], [z, -x]]) if ((u || v) && monde.haut(q.x + u, q.z + v) <= 0.05) { q.x += u; q.z += v; return; } }; bouge(a, -dx * k * va, -dz * k * va); bouge(b, dx * k * (1 - va), dz * k * (1 - va)); } }
    M.maj = dt => { if (!(dt > 0)) return; dt = Math.min(dt, 0.1); M.heure += dt; M.vendeurs.forEach(v => v && v.maj(dt)); M.clients.forEach(c => c.maj(dt)); separer(dt); };
    M.etat = () => ({ etals: M.etals.length, dedans: M.clients.filter(c => c.la).length, enVente: M.etals.filter(s => s.vente).length, ventes: M.ventes, recette: Math.round(M.recette * 100) / 100, journal: M.journal.slice(-5) });
    void D0; return M;
  }

  /* ===== 3. le rendu (three.js, WebGLRenderer) =====
   * Tout ce qui se répète est dessiné en une fois : un lot par forme et par matière. Les produits viennent de KwFX Réserve (vraie taille), les objets du marché de marche.glb (faits dans Blender d'après des photos).
   * cfg : { THREE, GLTFLoader, scene, marche, reserve, base, tissus, sol, detail: 0 à 2 } ; rend { maj(dt), refaire(), prix(i), viser(rayon), liberer(), pret } */
  /* les objets haute qualité (jeux/marche-labo/objets/). taille, ey, leve : la forme de loin se cale sur celle de près, pour que rien ne saute ; pres : à combien de mètres on passe au détail ; max : combien à la fois, en qualité 1 puis 2 ; mat : quelle matière reçoit une couleur, un prix ou un poids */
  const CAISSE = 0.24, FINS = {
    parasol: { fichier: 'parasol-forain', pres: 8, max: [2, 4], mat: { 'km_toile-rouge': 'toile-b', 'km_toile-claire': 'toile-a' } },
    etal: { fichier: 'etal-forain', taille: [2.552, 0, 1.252], ey: 0.827 / 0.805, pres: 6, max: [2, 4], mat: {} },
    balance: { fichier: 'balance', taille: [0.42, 0, 0.415], ey: 1.6, pres: 4, max: [2, 4], mat: { km_ecran: 'ecran' } },
    cagette: { fichier: 'caisse-ajouree', taille: [0.6, CAISSE, 0.4], pres: 4.5, max: [4, 14], mat: { 'km_plastique-caisse': 'teinte' } },
    tente: { fichier: 'panier-vacoa', taille: [0.4, 0.455, 0.252], pres: 3.5, max: [3, 6], mat: {} },
    ardoise: { fichier: 'ardoise-prix', taille: [0.244, 0.168, 0.057], leve: 0.053, pres: 3.8, max: [8, 16], mat: { km_ecrit: 'prix' } },
    bassine: { fichier: 'bassine', taille: [0.486, 0.13, 0.416], pres: 3.8, max: [4, 10], mat: { 'km_plastique-corail': 'teinte' } },
    'bouquet-bredes': { fichier: 'bouquet-bredes', pres: 3.5, max: [5, 12], mat: {} }
  }, LUS = new Map(), IMAGES = new Map();
  async function monter(cfg) {
    const T = cfg.THREE, M = cfg.marche, sc = cfg.scene, RES = cfg.reserve, sol = cfg.sol || (() => 0), G = new T.Group(); G.name = 'marché'; sc.add(G); const Y = new T.Vector3(0, 1, 0), V3 = (x, y, z) => new T.Vector3(x, y, z), ZERO = new T.Matrix4().makeScale(0, 0, 0);
    /* --- les formes : positions remises en vraie grandeur (le fichier les range en nombres entiers) --- */
    const FORMES = {}, L = new cfg.GLTFLoader(), g0 = await L.loadAsync((cfg.base || '') + 'marche.glb'); g0.scene.updateMatrixWorld(true);
    const plein = (g, m) => { const q = new T.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k); q.setAttribute(n, new T.BufferAttribute(f, a.itemSize)); } q.setIndex(g.index); q.applyMatrix4(m); return q; };
    const MATS = new Map(), relief = { 'toile-a': 1, 'toile-b': 1 }; const grille = { ardoise: [10, 8, 204, 128], carton: [16, 6, 128, 170], ecran: [4, 4, 128, 32] }, CANVAS = {};
    for (const k in grille) { const [a, b, l, h] = grille[k], c = document.createElement('canvas'); c.width = a * l; c.height = b * h; const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; CANVAS[k] = { c, x: c.getContext('2d'), t, a, b, l, h }; }
    /* une même matière, mais chaque exemplaire montre sa case de l'ardoise (attribut kwCase) */
    function cases(m, k) { const C = CANVAS[k]; m.map = C.t; m.color.set('#ffffff'); if (k === 'ecran') { m.emissiveMap = C.t; m.emissive.set('#ffffff'); m.emissiveIntensity = 0.5; } m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kwCase;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (vMapUv + kwCase) / vec2(' + C.a + '., ' + C.b + '.);' + (k === 'ecran' ? '\nvEmissiveMapUv = vMapUv;' : '')); }; m.customProgramCacheKey = () => 'kw-marche-' + k; return m; }
    function matiere(m, objet) {
      const deb = objet === 'etal' && /^(plateau|fer|noir)$/.test(m.name), k = m.name === 'prix' ? 'prix-' + objet : deb ? m.name + '-etal' : m.name; if (MATS.has(k)) return MATS.get(k); const x = m.clone(); x.name = k; [x.map, x.normalMap].forEach(t => { if (t) t.anisotropy = 8; });
      /* le bois et les tréteaux bleus vus de loin ont la couleur de ceux de près */ if (deb) m.name === 'plateau' ? x.color.setRGB(0.8, 0.5, 0.36) : m.name === 'fer' && x.color.set('#3b4a62'); if (m.name === 'prix') cases(x, objet); else if (m.name === 'ecran') cases(x, 'ecran');
      /* sous la toile, la lumière prend sa couleur : ce rouge qu'on voit sur tout l'étal à Saint-Paul */
      if (relief[m.name] || m.name === 'tissu') { x.side = T.DoubleSide; x.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ' + (m.name === 'tissu' ? '.10' : '(gl_FrontFacing ? .04 : .42)') + ';'); }; x.customProgramCacheKey = () => 'kw-toile-' + (m.name === 'tissu'); }
      if (m.name === 'verre') { x.transparent = true; x.opacity = objet === 'bocal' ? 0.1 : 0.07; x.depthWrite = false; x.roughness = 0.06; } MATS.set(k, x); return x;
    }
    const TEINTES = /^(toile-a|toile-b|teinte|raphia|nappe|contenu|poudre|tissu|terreau)$/;
    g0.scene.children.forEach(o => { const P = []; o.traverse(m => { if (m.isMesh) P.push({ g: plein(m.geometry, m.matrixWorld), m: matiere(m.material, o.name), n: m.material.name }); }); /* l'écran des deux côtés de la balance : l'image se cale sur la face, à l'endroit pour chacun */ P.forEach(p => { if (p.n !== 'ecran') return; const a = p.g.attributes.position, u = p.g.attributes.uv; for (let i = 0; i < a.count; i++) { const x = a.getX(i), v = borne((0.0835 - a.getY(i)) / 0.0245, 0.02, 0.98); u.setXY(i, borne(a.getZ(i) > 0 ? (x + 0.132) / 0.1545 : (0.072 - x) / 0.144, 0.01, 0.99), v); } }); if (P.length) { const N = FINS[o.name]; if (N && N.taille) { const b = new T.Box3(); P.forEach(p => { p.g.computeBoundingBox(); b.union(p.g.boundingBox); }); const t = b.getSize(V3()), y = N.ey || N.taille[1] / t.y, m = new T.Matrix4().makeScale(N.taille[0] / t.x, y, N.taille[2] / t.z).setPosition(0, N.leve ? N.leve - b.min.y * y : 0, 0); P.forEach(p => p.g.applyMatrix4(m)); } const b = new T.Box3(); P.forEach(p => { p.g.computeBoundingBox(); b.union(p.g.boundingBox); }); FORMES['o:' + o.name] = { P, b, t: b.getSize(V3()), socle: true }; } });
    /* les paréos : vrais imprimés de la garde-robe, un par matière */
    const FLEURIS = ['00', '12', '14', '20', '25', '32', '43', '55'], TISSUS = []; if (cfg.tissus && M.plan.etals.some(e => e.genre === 'tissus') || cfg.tissus) { const TL = new T.TextureLoader(); await Promise.all(FLEURIS.map((n, i) => TL.loadAsync(cfg.tissus + 'fleuri-' + n + '.webp').then(t => { t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.4, 2.6); t.anisotropy = 4; const p = FORMES['o:pareo'].P[0], m = MATS.get('tissu').clone(); m.onBeforeCompile = MATS.get('tissu').onBeforeCompile; m.customProgramCacheKey = MATS.get('tissu').customProgramCacheKey; m.map = t; TISSUS[i] = m; FORMES['o:pareo-' + i] = { ...FORMES['o:pareo'], P: [{ g: p.g, m, n: 'imprime' }] }; }).catch(e => console.warn('tissu', e)))); }
    /* la botte de brèdes n'existe qu'en haute qualité : sa version légère sert de loin */
    async function bredes() { const k = 'o:bouquet-bredes'; if (FORMES[k] || !M.plan.etals.some(e => e.produits.some(p => p.id === 'bredes'))) return; try { const g = await L.loadAsync((cfg.objets || (cfg.base || '') + '../objets/') + 'bouquet-bredes/jeu.glb'), P = []; g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh) P.push({ g: plein(m.geometry, m.matrixWorld), m: m.material, n: 'bredes' }); }); const b = new T.Box3(); P.forEach(p => { p.g.computeBoundingBox(); b.union(p.g.boundingBox); }); FORMES[k] = { P, b, t: b.getSize(V3()) }; } catch (e) { console.warn('marché, brèdes absentes', e); } }
    /* les produits de la réserve et les plantes, seulement ceux de ce marché */
    async function vivres() { await bredes(); const ids = [...new Set(M.plan.etals.flatMap(e => e.produits.map(p => p.id)))]; await Promise.all(ids.map(async id => { const P = PRODUITS[id], k = P.modele ? 'r:' + P.modele : P.plante ? 'p:' + P.plante : null; if (!k || FORMES[k]) return; try { if (P.modele) { const q = await RES.piece(P.modele), g = q.geometrie({ leger: true }); g.computeBoundingBox(); FORMES[k] = { P: [{ g, m: q.matiere, n: 'vivre' }], b: g.boundingBox, t: g.boundingBox.getSize(V3()), milieu: true }; } else { const q = await RES.plante(P.plante), g = q.geometrie('b'), e = q.echelle; const h = plein(g, new T.Matrix4().makeScale(e, e, e)); for (const n in g.attributes) if (!h.attributes[n]) h.setAttribute(n, g.attributes[n]); h.computeBoundingBox(); FORMES[k] = { P: [{ g: h, m: q.matiere, n: 'plante' }], b: h.boundingBox, t: h.boundingBox.getSize(V3()), socle: true }; } } catch (e) { console.warn('marché, produit absent', id, e); } })); }

    /* --- les lots --- */
    let lots = new Map(), etats = [], ecrans = []; const PORTE = /^o:(parasol|etal|etal-nappe|cagette|chaise|portant|pareo|seau|glaciere|natte|cabas|tente|vitrine|bassine|bouquet-bredes|pilon|chapeau|capeline|van|corbeille)|^p:/;
    const ajout = (k, m, c, cs) => { if (!FORMES[k]) return null; let l = lots.get(k); if (!l) lots.set(k, l = { k, I: [] }); l.I.push({ m, c: c || {}, cs }); return { l, i: l.I.length - 1 }; };
    const M4 = (x, y, z, cap, e, rx, rz) => new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, cap || 0, rz || 0, 'YXZ')), typeof e === 'object' ? V3(...e) : V3(e || 1, e || 1, e || 1));
    function batir() {
      for (const l of lots.values()) { const n = l.I.length; l.M = FORMES[l.k].P.map(p => { const g = p.g.clone(), me = new T.InstancedMesh(g, p.m, n); me.name = 'marché ' + l.k + ' ' + p.n; if (/^(prix|ecran)$/.test(p.n)) { const a = new Float32Array(n * 2); l.I.forEach((q, i) => a.set(q.cs || [0, 0], i * 2)); g.setAttribute('kwCase', new T.InstancedBufferAttribute(a, 2)); } const teinter = TEINTES.test(p.n), c = new T.Color(); l.I.forEach((q, i) => { me.setMatrixAt(i, q.cache || q.fin ? ZERO : q.m); if (teinter) me.setColorAt(i, c.set(q.c[p.n] || q.c.tout || (p.n === 'terreau' ? '#4a3426' : '#ffffff'))); }); me.castShadow = PORTE.test(l.k) && p.n !== 'verre'; me.receiveShadow = p.n !== 'verre' && p.n !== 'ecran'; me.frustumCulled = false; if (/^(prix|ecran)$/.test(p.n)) me.userData.kwAllege = false; if (p.n === 'verre') me.renderOrder = 4; G.add(me); return me; }); }
    }
    const montrer = (h, b) => { if (!h) return; const q = h.l.I[h.i]; if (!!q.cache === !b) return; q.cache = !b; h.l.M && h.l.M.forEach(m => { m.setMatrixAt(h.i, b && !q.fin ? q.m : ZERO); m.instanceMatrix.needsUpdate = true; }); h.l.sale = h.l.refait = true; };
    function vider() { for (const l of lots.values()) [...l.M || [], ...l.F || []].forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.dispose(); }); lots = new Map(); etats.forEach(s => s.vol.forEach(v => v.o.removeFromParent())); etats = []; ecrans = []; }

    /* --- l'écriture à la main : craie sur l'ardoise, feutre sur le carton --- */
    const LETTRE = '"Chalkboard SE", "Segoe Print", "Marker Felt", "Bradley Hand", "Comic Sans MS", "Comic Neue", cursive';
    function ecrire(k, n, P, prix) { const C = CANVAS[k], cx = n % C.a, cy = Math.floor(n / C.a), x = C.x, [X, Y_, l, h] = [cx * C.l, cy * C.h, C.l, C.h], a = k === 'ardoise', d = des(n * 7 + 3); x.save(); x.beginPath(); x.rect(X, Y_, l, h); x.clip(); x.fillStyle = a ? '#1b2024' : '#e9dfc4'; x.fillRect(X, Y_, l, h); if (a) { x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 7; i++) x.fillRect(X + d.r() * l, Y_ + d.r() * h, 40 * d.r() + 12, 9); } x.translate(X + l / 2, Y_ + h / 2); x.rotate((d.r() - 0.5) * 0.06); x.textAlign = 'center'; x.textBaseline = 'middle'; const nom = P.nom, gros = prix.toFixed(2).replace('.', ','), u = P.u === 'kg' ? 'le kg' : P.u === 'pièce' ? 'pièce' : P.u; const pose = (t, y, s, c) => { let f = s; x.fillStyle = c; do { x.font = '700 ' + f + 'px ' + LETTRE; f -= 1; } while (x.measureText(t).width > l * 0.88 && f > 9); x.fillText(t, 0, y); };
      if (a) { pose(nom, -h * 0.29, 27, '#f4f1e6'); pose(gros + ' €', h * 0.07, 46, '#ffe27a'); pose(u, h * 0.36, 20, '#dfe6e2'); } else { const M_ = nom.split(' '), deux = nom.length > 9 && M_.length > 1; if (deux) { const q = Math.ceil(M_.length / 2); pose(M_.slice(0, q).join(' '), -h * 0.36, 25, '#1c2a55'); pose(M_.slice(q).join(' '), -h * 0.19, 25, '#1c2a55'); } else pose(nom, -h * 0.28, 28, '#1c2a55'); pose(gros, h * 0.08, 46, '#b3161c'); pose('€ ' + u, h * 0.34, 22, '#1c2a55'); } x.restore(); C.t.needsUpdate = true; return [cx, cy]; }
    function peser(n, kg, prix) { const C = CANVAS.ecran, cx = n % 4, cy = Math.floor(n / 4), x = C.x, X = cx * C.l, Y_ = cy * C.h; x.fillStyle = '#9fb48a'; x.fillRect(X, Y_, C.l, C.h); x.fillStyle = '#17231a'; x.font = '700 19px ui-monospace, Menlo, Consolas, monospace'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText((kg || 0).toFixed(3), X + 6, Y_ + C.h / 2 + 1); x.textAlign = 'right'; x.fillText((prix || 0).toFixed(2), X + C.l - 6, Y_ + C.h / 2 + 1); C.t.needsUpdate = true; return [cx, cy]; }

    /* --- garnir un étal --- */
    const DISP = typeof KwFX_RESERVE !== 'undefined' ? KwFX_RESERVE.disposer : null;
    function etal(s, n) {
      const e = s.e, d = des(e.vendeur * 3 + 5), GE = GENRES[e.genre], S = { s, slots: new Map(), vol: [], n }, y0 = sol(e.x, e.z), RY = new T.Matrix4().makeRotationY(e.cap).setPosition(e.x, y0, e.z), la = (k, m, c, cs) => ajout(k, RY.clone().multiply(m), c, cs), H = GE.table === 'etal' ? 0.827 : 0.822; S.RY = RY; S.monde = (x, y, z) => V3(x, y, z).applyMatrix4(RY); S.H = H;
      /* la toile : 2,80 m de large, 3,36 m de profondeur, pour abriter aussi le client */ la('o:parasol', M4(0, 0, -0.62, PI / 2 + d.entre(-0.03, 0.03), [1.095, 1, 0.94]), { 'toile-a': e.toile[0], 'toile-b': e.toile[1], teinte: '#8d8f8e' });
      if (GE.table) la('o:' + GE.table, M4(0, 0, 0), { nappe: e.nappe }); if (e.pese) { S.ecran = n; la('o:balance', M4(1.02, H, -0.36, PI), {}, peser(n, 0, 0)); s.balance = [1.02, -0.36]; }
      /* derrière : les cagettes empilées, une chaise, une glacière */ const bas = e.genre === 'tissus' || e.genre === 'fleurs' ? 2 : 4; const premiers = e.produits.filter(p => PRODUITS[p.id].modele && !PRODUITS[p.id].barquette); for (let i = 0; i < bas; i++) { const h = 1 + Math.floor(d.r() * 3), x = -1.12 + i * 0.75; for (let j = 0; j < h; j++) la('o:cagette', M4(x + d.entre(-0.02, 0.02), j * (CAISSE + 0.002), -2.15 + d.entre(-0.02, 0.02), d.entre(-0.05, 0.05)), { teinte: d.oui(0.7) ? e.plastique : d.dans(PLASTIQUES) }); const p = premiers[i % Math.max(1, premiers.length)]; if (p && DISP && i < 3) { const k = 'r:' + PRODUITS[p.id].modele, F = FORMES[k]; if (F) tas(26, 0.25, 0.165, F.t.toArray(), F.t.x > 0.15 ? 1 : 2).forEach(q => la(k, M4(x + q[0], h * (CAISSE + 0.002) - 0.1 + q[1], -2.15 + q[2], d.entre(-0.3, 0.3), 1, d.entre(-0.1, 0.1), d.entre(-0.1, 0.1)))); } }
      if (d.oui(0.7)) la('o:chaise', M4(1.42 * (d.oui(0.5) ? 1 : -1), 0, -1.62, d.entre(-0.5, 0.5)), { teinte: d.dans(VIFS) }); if (/coco|samoussas|ananas/.test(e.genre)) la('o:glaciere', M4(-1.42, 0, -1.55, 0.2), { teinte: '#1f5fa8' }); if (e.genre === 'coco') la('o:coutelas', M4(0.62, H + 0.02, -0.34, 0.5, 1, PI / 2));
      /* les produits, chacun dans sa case */
      e.produits.forEach((p, i) => S.slots.set(p.id, garniture(S, p, i, d, la, H)));
      if (e.genre === 'tissus') { la('o:portant', M4(0, 0, 0.18)); la('o:portant', M4(0, 0, -0.3)); for (let i = 0; i < 9; i++) la('o:pareo-' + (i * 3 + n) % 8, M4(-0.88 + i * 0.22, 1.61, -0.3, PI / 2 * 0.55)); }
      e.produits.forEach(p => { const L_ = S.slots.get(p.id); L_.forEach((x, i) => x.forEach(h => { if (i >= p.stock) h.l.I[h.i].cache = true; })); }); return S;
    }
    const ETAGE = 0.16;
    const tas = (n, rx, rz, t, etages) => { const L_ = [], dx = t[0] * 0.94, dz = t[2] * 0.9; for (let e = 0; e < etages && L_.length < n; e++) { const a = rx - e * dx * 0.5, b = rz - e * dz * 0.5; if (e && (a < dx * 0.32 && b < dz * 0.32)) break; const r = Math.max(1, Math.floor(2 * b / dz + 0.25)), c = Math.max(1, Math.floor(2 * a / dx + 0.25)), R0 = []; for (let j = 0; j < r; j++) { const m = j % 2 && c > 1 ? c - 1 : c; for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * dx, z = (j - (r - 1) / 2) * dz, u = Math.abs(x) / (rx + dx * 0.2), v = Math.abs(z) / (rz + dz * 0.2); if (r > 2 && c > 2 && u * u * u + v * v * v > 0.9) continue; R0.push([x, t[1] * (0.5 + 0.8 * e), z]); } } R0.sort((p, q) => Math.hypot(p[0], p[2]) - Math.hypot(q[0], q[2])); L_.push(...R0); } return L_.slice(0, n); };
    function garniture(S, p, i, d, la, H) {
      const P = PRODUITS[p.id], e = S.s.e, R_ = [], n = p.max, un = (...h) => R_.push(h.filter(Boolean)), recul = P.plante || p.id === 'pareo' ? 0 : 0.05, cz = p.z - recul, pp = p.p - 2 * recul, rx = p.l / 2 * 0.95, rz = pp / 2 * 0.95; let y = H;
      if (P.modele && P.barquette) { const k = 'r:' + P.modele, F = FORMES[k]; for (let j = 0; j < n; j++) { const c = Math.max(1, Math.floor(p.l / 0.215)), r = Math.max(1, Math.floor(pp / 0.15)), g = j % (c * r), et = Math.floor(j / (c * r)), x = p.x + (g % c - (c - 1) / 2) * 0.212, z = cz + (Math.floor(g / c) - (r - 1) / 2) * 0.15, h = [la('o:barquette', M4(x, y + et * 0.075, z), { teinte: '#dfe9df' })]; if (F && DISP) DISP(P.barquette, { x, y: y + et * 0.075 + 0.006, z, rx: 0.085, rz: 0.058, taille: F.t.toArray(), pose: 'couche', graine: j + 2 }).forEach(q => h.push(la(k, M4(...q.p, q.cap, q.s, q.penche + PI / 2 * 0.8, q.roule)))); un(...h); } }
      else if (P.modele) {
        const k = 'r:' + P.modele, F = FORMES[k]; if (!F) return R_; const t = F.t.toArray(), petit = Math.max(t[0], t[2]) < 0.075, bas = !P.bol && !P.corbeille && petit && p.l > 0.44 && p.p > 0.4 && d.oui(0.75), o = { x: p.x, z: cz, y, rx, rz, taille: t, pose: P.pose, graine: i * 3 + S.n + 1 };
        if (P.bol) { la('o:bassine', M4(p.x, y, cz, 0, 0.62), { teinte: e.vif }); o.rx = 0.1; o.rz = 0.09; o.y = y + 0.03; } else if (P.corbeille) { la('o:corbeille', M4(p.x, y, cz)); o.rx = 0.13; o.rz = 0.08; o.y = y + 0.03; } else if (bas) { la('o:bassine', M4(p.x, y, cz), { teinte: e.vif }); o.rx = 0.15; o.rz = 0.135; o.y = y + 0.055; }
        if (P.id === 'ananas' || P.modele === 'ananas') { /* en rangs serrés, étage par étage */ const c = Math.max(1, Math.floor(p.l / 0.175)), r = Math.max(1, Math.floor(pp / 0.175)); let j = 0; for (let et = 0; j < n && et < 6; et++) for (let a = 0; a < r - et && j < n; a++) for (let b = 0; b < c - et && j < n; b++, j++) un(la(k, M4(p.x + (b - (c - et - 1) / 2) * 0.172, y + 0.105 + et * 0.15, cz + (a - (r - et - 1) / 2) * 0.172, d.r() * 6.28, 0.92 + 0.1 * d.r(), d.entre(-0.1, 0.1), d.entre(-0.1, 0.1)))); while (j++ < n) un(); }
        else { /* un tas : des rangs en quinconce, chaque couche dans les creux de celle du dessous, jamais une tour. S'il y a plus de marchandise que de place, on en voit une partie, qui baisse à proportion. */ const lib = !bas && !P.bol && !P.corbeille, ex = lib ? 3 : 6; let f = 0.5, Z = []; if (lib) for (; f < 1; f += 0.06) { Z = tas(n, o.rx * f, o.rz * f, t, ex); if (Z.length >= n) break; } if (Z.length < n) Z = tas(n, o.rx, o.rz, t, ex); const V_ = Z.length, H_ = Z.map((q, a) => la(k, M4(p.x + q[0], o.y + q[1], cz + q[2], P.pose === 'couche' ? d.entre(-0.32, 0.32) + (a % 5 === 3 ? PI : 0) : d.r() * 6.28, d.entre(0.93, 1.07), d.entre(-0.13, 0.13), d.entre(-0.16, 0.16)))); for (let a = 0; a < n; a++) { const u = Math.floor(a * V_ / n), v = Math.floor((a + 1) * V_ / n); un(v > u ? H_[u] : null); } }
      }
      else if (P.plante) { const k = 'p:' + P.plante, F = FORMES[k]; if (!F) return R_; const h = Math.min(0.62, F.t.y) / F.t.y, c = Math.max(1, Math.floor(p.l / 0.36)); for (let j = 0; j < n; j++) { const x = p.x + (j % c - (c - 1) / 2) * 0.38, z = p.z + 0.12 - Math.floor(j / c) * 0.34; un(la('o:seau', M4(x, 0, z), { teinte: d.dans(['#23262a', '#7a3b22', '#23262a']) }), la(k, M4(x, 0.2, z, d.r() * 6.28, h * d.entre(0.88, 1.08)))); } }
      else if (p.id === 'pareo') { for (let j = 0; j < n; j++) un(la('o:pareo-' + (j + S.n * 3) % 8, M4(-0.86 + j * 0.245, 1.61, 0.18, PI / 2 * 0.6))); }
      else if (P.objet === 'bol') { const h = la('o:bol', M4(p.x, y, cz, 0, Math.min(1.5, p.l / 0.22)), { teinte: '#efe9dc', poudre: P.couleur }); for (let j = 0; j < n; j++) un(j ? null : h); }
      else if (/samoussa|bouchon|bonbon/.test(P.objet)) { const k = 'o:' + P.objet, F = FORMES[k], chaud = P.objet !== 'bonbon-coco'; if (chaud) { const s = Math.min(1, p.l / 0.94); la('o:vitrine', M4(p.x, y, p.z, 0, [s, 1, 1]), { teinte: '#c9ccca' }); y += 0.093; } const t = F.t.toArray(), Z = chaud ? tas(Math.ceil(n * 0.6), Math.min(rx * 0.86, 0.36), 0.15, t, 4).concat(tas(Math.floor(n * 0.4), Math.min(rx * 0.86, 0.34), 0.13, t, 2).map(q => [q[0], q[1] + ETAGE, q[2]])) : tas(n, Math.min(rx, 0.2), Math.min(rz, 0.13), t, 4), V_ = Z.length, H_ = Z.map((q, j) => la(k, M4(p.x + q[0], y + q[1] - t[1] / 2, (chaud ? p.z + 0.02 : cz) + q[2], d.r() * 6.28, d.entre(0.92, 1.08), d.entre(-0.2, 0.2), d.entre(-0.2, 0.2)), { teinte: P.couleurs ? P.couleurs[Math.floor(d.r() * P.couleurs.length)] : '#ffffff' })); for (let a = 0; a < n; a++) { const u = Math.floor(a * V_ / n), v = Math.floor((a + 1) * V_ / n); un(v > u ? H_[u] : null); } }
      else if (P.objet === 'natte') { for (let j = 0; j < n; j++) un(la('o:natte', M4(-1.4 + (j % 2) * 0.13, 0, 0.18 - Math.floor(j / 2) * 0.17 - (j % 2) * 0.06, j, 1, -0.05))); }
      else if (P.objet === 'bouquet-bredes') { /* couchées sur le côté, tête-bêche, en couches : le client voit la feuille et la côte */ const k = 'o:' + P.objet, c = Math.max(1, Math.floor(p.l / 0.3)), r = Math.max(1, Math.floor(p.p / 0.19)); for (let j = 0; j < n; j++) { const et = Math.floor(j / (c * r)), g = j % (c * r), x = p.x + (g % c - (c - 1) / 2) * 0.3, z = p.z - 0.07 + ((r - 1) / 2 - Math.floor(g / c)) * 0.17, v = (Math.floor(g / c) + et) % 2 ? 1 : -1; un(et > 2 ? null : la(k, M4(x + v * 0.15, y + 0.115 + et * 0.1, z, d.entre(-0.14, 0.14), d.entre(0.84, 0.94), 0, v * 1.45))); } }
      else { const k = 'o:' + P.objet, F = FORMES[k], w = F.t.x * (P.objet === 'bocal' ? 1.12 : 0.92), z0 = P.objet === 'van' ? 0.11 : /chapeau|capeline/.test(P.objet) ? 0.3 : F.t.z * 1.08, c = Math.max(1, Math.floor(p.l / w)), r = Math.max(1, Math.floor(pp / z0)); for (let j = 0; j < n; j++) { const g = j % (c * r), et = Math.floor(j / (c * r)), x = p.x + (g % c - (c - 1) / 2) * w, a = P.objet === 'van'; const col = P.objet === 'bocal' ? { teinte: P.capot, contenu: P.couleur } : { teinte: d.dans(['#7a2a1c', '#1d2f55', '#2c2622', '#8a5a22']), raphia: d.dans(['#e9d7a8', '#d8b878', '#c98f5a', '#e6dcc8']) }; if (et && !/bocal|chapeau|capeline|van/.test(P.objet)) { un(); continue; } const h = P.objet === 'bocal' ? F.t.y : /chapeau|capeline/.test(P.objet) ? 0.032 : P.objet === 'van' ? 0 : F.t.y; un(la(k, a ? M4(x, y + 0.215, cz + (Math.floor(g / c) - (r - 1) / 2) * z0 - et * 0.05, 0, 1, 1.12) : M4(x, y + et * h, cz + ((r - 1) / 2 - Math.floor(g / c)) * z0, P.objet === 'pilon' ? 0 : d.entre(-0.12, 0.12)), col)); } }
      /* le prix, écrit et planté devant */
      if (p.id !== 'pareo' && !P.plante && P.objet !== 'natte') { const k = S.n % 2 ? 'carton' : 'ardoise', c = Math.floor(S.n / 2) * 8 + i; S.prix = S.prix || {}; S.prix[p.id] = [k, c]; const chaud = /samoussa|bouchon|bonbon-piment/.test(P.objet || ''); la('o:' + k, M4(p.x + p.l * 0.22, chaud ? H + 0.44 : H + (k === 'carton' ? 0.022 : 0.004), chaud ? p.z : p.z + p.p / 2 - (p.id === 'bredes' ? -0.02 : 0.015), d.entre(-0.14, 0.14), k === 'carton' ? 0.72 : 0.82), {}, ecrire(k, c, P, p.prix)); }
      else { const k = S.n % 2 ? 'carton' : 'ardoise', c = Math.floor(S.n / 2) * 8 + i; S.prix = S.prix || {}; S.prix[p.id] = [k, c]; const x = p.id === 'pareo' ? 0 : P.objet === 'natte' ? -1.16 : p.x, z = p.id === 'pareo' ? 0.2 : P.objet === 'natte' ? 0.5 : p.z + 0.32, hy = p.id === 'pareo' ? 1.62 : P.objet === 'natte' ? H : 0.02; la('o:' + k, M4(x, hy, z, 0, p.id === 'pareo' ? 1 : 0.95), {}, ecrire(k, c, P, p.prix)); }
      return R_;
    }
    async function refaire() { await vivres(); vider(); for (const k of ['ardoise', 'carton']) { CANVAS[k].x.clearRect(0, 0, 4096, 4096); } etats = M.etals.map(etal); batir(); }
    await refaire();

    /* --- ce qui bouge pendant une vente --- */
    const objet = (id, sachet) => { const P = PRODUITS[id], k = sachet || P.objet === 'bol' ? 'o:sachet' : P.modele ? 'r:' + P.modele : P.plante ? 'p:' + P.plante : id === 'pareo' ? 'o:pareo-1' : 'o:' + P.objet, F = FORMES[k], g = new T.Group(); if (!F) return g; F.P.forEach(p => { let m = p.m; if (TEINTES.test(p.n)) { const c = p.n === 'teinte' ? P.capot || (P.couleurs ? P.couleurs[0] : k === 'o:sachet' ? '#e8dcc0' : '#2c2622') : p.n === 'raphia' ? '#e9d7a8' : P.couleur || '#ffffff', q = p.n + c; if (!MATS.has(q)) { const y = m.clone(); y.color.set(c); y.onBeforeCompile = m.onBeforeCompile; y.customProgramCacheKey = m.customProgramCacheKey; MATS.set(q, y); } m = MATS.get(q); } const x = new T.Mesh(p.g, m); x.castShadow = true; x.receiveShadow = true; g.add(x); }); return g; };
    const kraft = () => { const g = new T.Group(); FORMES['o:sac'].P.forEach(p => { const x = new T.Mesh(p.g, p.m); x.castShadow = x.receiveShadow = true; g.add(x); }); return g; }, etatDe = s => etats.find(S => S.s === s), sacs = new Map();
    const main = (B, x) => { const p = B.corps; const a = sacs.get(B); if (a) { p.tenir && p.tenir(null); a.o.removeFromParent(); sacs.delete(B); } if (x && p.tenir) { const o = new T.Group(); o.add(x.o); p.tenir(o); x.o.position.set(0, 0, 0); sacs.set(B, { o, x: x.o, droit: x.droit }); } };
    const V = { groupe: G, nettoyer() { for (const B of [...sacs.keys()]) main(B, null); } };
    /** ce que la vie du marché raconte, l'image le montre */
    V.recevoir = (quoi, q) => {
      const S = q.etal && etatDe(q.etal);
      if (quoi === 'prend' && S) { const L_ = S.slots.get(q.id) || [], P = PRODUITS[q.id], nb = Math.min(q.n, 14), rap = Math.max(1, Math.floor(q.n / nb)); for (let i = 0; i < q.n; i++) { const h = (L_[q.de - 1 - i] || []); if (i % rap === 0 && S.vol.length < 26 && i / rap < nb) { const o = objet(q.id), de = V3(); if (h[0]) de.setFromMatrixPosition(h[0].l.I[h[0].i].m); else de.copy(S.monde(q.produit.x, S.H + 0.1, q.produit.z)); if (h.length > 1 && P.plante && h[1]) { de.setFromMatrixPosition(h[1].l.I[h[1].i].m); o.scale.setScalar(0.5); } if (h[0] && !P.plante) o.quaternion.setFromRotationMatrix(h[0].l.I[h[0].i].m); G.add(o); o.position.copy(de); const F = FORMES[P.modele ? 'r:' + P.modele : 'o:' + (P.objet || 'bol')], k = i / rap, pl = q.vers === 'balance', t = F ? Math.max(F.t.x, F.t.z) : 0.1, a = k * 2.4, r = pl ? Math.min(0.11, 0.6 * t * Math.sqrt(k)) : 0; S.vol.push({ o, de, a: pl ? S.monde(1.02 + r * Math.cos(a), S.H + 0.125 + (F && F.milieu ? F.t.y / 2 : 0) + (k * t * t > 0.05 ? 0.05 : 0), -0.33 + r * Math.sin(a)) : S.monde(0.35 + 0.07 * k, S.H + 0.24, -0.3), t: -k * 0.13, d: 0.75 }); } h.forEach(x => montrer(x, false)); } }
      else if (quoi === 'pese' && S) peser(S.n, q.kg, q.prix); else if (quoi === 'finVente' && S) { if (S.ecran != null) peser(S.n, 0, 0); S.vol.forEach(v => v.o.removeFromParent()); S.vol = []; if (q.etal.vendeur) main(q.etal.vendeur, null); }
      else if (quoi === 'sac' && S) { S.vol.forEach(v => v.o.removeFromParent()); S.vol = []; const der = q.panier[q.panier.length - 1].id, P = PRODUITS[der], nu = q.panier.length === 1 && (P.main || P.boire || /chapeau|capeline|van|natte|pilon|pareo/.test(der) || P.plante); const o = nu ? objet(der) : kraft(); if (nu && P.objet && !/pareo/.test(der)) o.children.forEach(x => { x.position.y = P.main ? -0.42 : der === 'natte' ? -0.8 : -0.05; }); if (P.plante && nu) o.scale.setScalar(0.4); main(q.etal.vendeur, { o, droit: !P.boire }); }
      else if (quoi === 'remis') { const a = sacs.get(q.etal.vendeur); if (a) { const o = a.x, dr = a.droit; main(q.etal.vendeur, null); if (!sacs.get(q.client)) main(q.client, { o, droit: dr }); } }
      else if (quoi === 'reassort' && S) { const L_ = S.slots.get(q.id) || []; L_.forEach((h, i) => { if (i < q.produit.stock) h.forEach(x => montrer(x, true)); }); }
      else if (quoi === 'sort') main(q.client, null); else if (quoi === 'entre') main(q.client, null);
    };
    const Q1 = new T.Quaternion(), Q2 = new T.Quaternion();
    V.maj = dt => {
      for (const S of etats) for (const v of S.vol) { v.t += dt; const u = borne(v.t / v.d, 0, 1), k = u * u * (3 - 2 * u); v.o.position.lerpVectors(v.de, v.a, k); v.o.position.y += 0.22 * Math.sin(PI * k); }
      /* un sac pend : il garde ses anses en haut, quelle que soit la main */ for (const [B, a] of sacs) if (a.droit) { a.o.parent && a.o.parent.getWorldQuaternion(Q1); const cap = B.corps.cap || 0; a.o.quaternion.copy(Q1.invert()).multiply(Q2.setFromAxisAngle(Y, cap)); }
    };
    V.refaire = refaire; V.prix = i => { const S = etats[i], e = S.s.e; e.produits.forEach(p => { const q = S.prix[p.id]; if (q) ecrire(q[0], q[1], PRODUITS[p.id], p.prix); }); };
    /** quel étal est sous le doigt : une boîte autour de la table et de la toile */
    const boite = new T.Box3(), inv = new T.Matrix4(), ra = new T.Ray(), pt = V3(); V.viser = rayon => { let m = null, dd = 1e9; etats.forEach((S, i) => { inv.copy(S.RY).invert(); ra.copy(rayon.ray).applyMatrix4(inv); for (const [a, b] of [[V3(-1.3, 0, -0.6), V3(1.3, 1.25, 0.65)], [V3(-1.4, 2.05, -2.2), V3(1.4, 2.8, 1)]]) { boite.set(a, b); if (ra.intersectBox(boite, pt)) { const d = pt.distanceTo(ra.origin); if (d < dd) { dd = d; m = i; } } } }); return m == null ? null : { i: m, d: dd }; };
    V.etat = () => ({ lots: lots.size, exemplaires: [...lots.values()].reduce((a, l) => a + l.I.length, 0), triangles: Math.round([...lots.values()].reduce((a, l) => a + l.I.length * FORMES[l.k].P.reduce((b, p) => b + (p.g.index ? p.g.index.count : p.g.attributes.position.count) / 3, 0), 0)), sacs: sacs.size, pres: V.pres() });
    /* --- de près : les objets haute qualité ---
     * Chacun est relu une seule fois, même si on remonte le marché. Les exemplaires les plus proches de l'œil passent au détail, les autres gardent la forme légère, calée sur la même taille. */
    const FIN = {}; let N_ = 0, ici = null; const lire = u => { if (!LUS.has(u)) LUS.set(u, L.loadAsync(u).catch(e => { LUS.delete(u); throw e; })); return LUS.get(u); };
    /** charger le détail ; qualite : 0 rien, 1 tablette, 2 ordinateur. Rend la liste des objets prêts. */
    V.affiner = async o => {
      o = o || {}; N_ = borne(o.qualite == null ? 2 : o.qualite, 0, 2); if (!N_) return []; const b = o.base || cfg.objets || (cfg.base || '') + '../objets/', sur = k => [...lots.keys()].includes('o:' + k);
      await Promise.all(Object.keys(FINS).filter(n => !FIN[n] && sur(n)).map(async n => {
        const N = FINS[n]; try {
          const g = await lire(b + N.fichier + '/detail.glb'), P = []; g.scene.updateMatrixWorld(true);
          g.scene.traverse(m => {
            if (!m.isMesh) return; const nom = N.mat[m.material.name] || m.material.name, x = m.material.clone();
            /* le même grain sert à six objets : une seule image en mémoire */
            for (const q of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) { const t = x[q], c = t && t.name && [t.name, t.colorSpace, t.repeat.x, t.repeat.y, t.offset.x].join('|'); if (!t) continue; if (c && IMAGES.has(c)) x[q] = IMAGES.get(c); else { t.anisotropy = 8; if (c) IMAGES.set(c, t); } }
            if (nom === 'prix') cases(x, 'ardoise'); else if (nom === 'ecran') cases(x, 'ecran'); else if (TEINTES.test(nom)) x.color.set('#ffffff');
            if (relief[nom]) { const d = MATS.get(nom); x.side = T.DoubleSide; x.onBeforeCompile = d.onBeforeCompile; x.customProgramCacheKey = d.customProgramCacheKey; }
            P.push({ g: plein(m.geometry, m.matrixWorld), m: x, n: nom });
          });
          FIN[n] = { P, tri: P.reduce((a, p) => a + (p.g.index ? p.g.index.count : p.g.attributes.position.count) / 3, 0) };
        } catch (e) { console.warn('marché, détail absent : ' + n, e); }
      })); ici = null; return Object.keys(FIN);
    };
    /* les exemplaires choisis, rangés à la suite */
    function detailler(l, n, F, L_) {
      if (!l.F) l.F = F.P.map(p => { const g = new T.BufferGeometry(), nb = Math.min(l.I.length, FINS[n].max[1]); for (const a in p.g.attributes) g.setAttribute(a, p.g.attributes[a]); g.setIndex(p.g.index); if (/^(prix|ecran)$/.test(p.n)) g.setAttribute('kwCase', new T.InstancedBufferAttribute(new Float32Array(nb * 2), 2)); const me = new T.InstancedMesh(g, p.m, nb); me.name = 'marché de près ' + l.k + ' ' + p.n; if (TEINTES.test(p.n)) me.setColorAt(0, new T.Color('#ffffff')); me.castShadow = PORTE.test(l.k); me.receiveShadow = p.n !== 'ecran'; me.frustumCulled = false; me.userData.kwAllege = false; G.add(me); return me; });
      const c = new T.Color(); l.F.forEach((me, j) => { const nm = F.P[j].n, K = me.geometry.attributes.kwCase, C = me.instanceColor; me.count = L_.length; me.visible = L_.length > 0; L_.forEach((q, i) => { me.setMatrixAt(i, q.m); if (C) me.setColorAt(i, c.set(q.c[nm] || q.c.tout || '#ffffff')); if (K) K.array.set(q.cs || [0, 0], i * 2); }); me.instanceMatrix.needsUpdate = true; if (C) C.needsUpdate = true; if (K) K.needsUpdate = true; });
    }
    /** juste avant le dessin : qui est assez près pour montrer son détail ? Recompté seulement quand l'œil a bougé ou que l'étal a changé. */
    const OE = V3(), VUE = V3(), PP = V3();
    V.voir = cam => {
      if (!N_) return; cam.getWorldPosition(OE); cam.getWorldDirection(VUE); const bouge = !ici || ici.p.distanceTo(OE) > 0.04 || ici.d.dot(VUE) < 0.9995; if (bouge) ici = { p: OE.clone(), d: VUE.clone() };
      for (const l of lots.values()) {
        const n = l.k.slice(2), F = l.k[0] === 'o' && FIN[n]; if (!F || !l.M || !bouge && !l.sale && l.F) continue; l.sale = false; const N = FINS[n], gros = n === 'parasol' || n === 'etal', L_ = [];
        /* une marge évite de changer sans cesse au bord ; ce qui est dans le dos de l'œil attend */
        l.I.forEach((q, i) => { if (q.cache) return; PP.setFromMatrixPosition(q.m); PP.y += n === 'parasol' ? 1.9 : n === 'etal' ? 0.7 : 0; const e = PP.distanceTo(OE); if (e > N.pres * (q.fin ? 1.12 : 1) || PP.sub(OE).dot(VUE) < (gros ? -2.6 : -0.6)) return; L_.push([e - (q.fin ? 0.15 : 0), i]); });
        L_.sort((a, b) => a[0] - b[0]); const g = new Set(L_.slice(0, N.max[N_ - 1]).map(a => a[1])); let change = !l.F || l.refait; l.refait = false;
        l.I.forEach((q, i) => { const f = g.has(i); if (!!q.fin === f) return; q.fin = f; change = true; l.M.forEach(m => { m.setMatrixAt(i, q.cache || f ? ZERO : q.m); m.instanceMatrix.needsUpdate = true; }); });
        if (change) detailler(l, n, F, l.I.filter(q => q.fin));
      }
    };
    V.pres = () => { const r = {}; let t = 0; for (const l of lots.values()) { const n = l.k.slice(2), k = l.I.filter(q => q.fin).length; if (k) { r[n] = k; t += k * FIN[n].tri; } } return { objets: r, triangles: Math.round(t), prets: Object.keys(FIN) }; };
    V.liberer = () => { V.nettoyer(); vider(); G.removeFromParent(); }; return V;
  }

  const API = { VERSION, PRIX, PRODUITS, GENRES, TOILES, NAPPES, tirer, placer, nouvelEtal, garnir, creer, monter, euros, versMonde, des };
  const SAVOIR = { sujet: 'marché forain : étals, vendeurs et acheteurs qui ont affaire ensemble', version: VERSION, date: '2026-12-28', moduleNom: 'kwelafe-fx-marche.js', resume: 'Un marché de La Réunion à monter dans un jeu : tirer(graine) compose les étals, creer donne la vie (liste de courses, budget, comparaison des prix, file, marchandage, pesée, sac remis, réassort), monter dessine tout en lots. Prix de la DAAF, objets faits dans Blender d\'après photos.', quand: ['marché dans une ville', 'jeu de commerce ou de livraison', 'foule qui a quelque chose à faire'],
    regles: ['De près, le détail ; de loin, la même forme allégée à la même taille : rien ne saute quand on approche (V.affiner puis V.voir(camera)).', 'Une vente est une suite d\'étapes où chacun répond à l\'autre ; l\'image ne fait que montrer ce que le calcul raconte (M.sur).', 'Une place devant l\'étal se réserve avant de partir et se rend toujours.', 'Un client ne connaît que les étals qu\'il a vus ou dont on lui a parlé.', 'Un produit hors saison n\'est pas sur l\'étal ; un prix dit s\'il est relevé ou s\'il est un repère.', 'Ni marque ni vraie enseigne : le métier, écrit à la main.', 'Dire que ce sont des règles écrites, pas une intelligence qui comprend.', 'Tester la vie du marché sans image d\'abord : comptes justes, personne dans une table, personne coincé.'] };
  const K_ = typeof window !== 'undefined' ? window : null; if (K_ && K_.KwFX_SAVOIRS && K_.KwFX_SAVOIRS.ajouter) try { K_.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* registre absent : tant pis */ } API.SAVOIR = SAVOIR;
  return API;
});
