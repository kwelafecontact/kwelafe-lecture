/* Labos péi · le vin de Cilaos (refait avec l'établi le 24 décembre 2026) · Kwélafé Production · kwelafeproduction.com
 * Atelier explicatif : ni score, ni récompense, ni voix. Le vin est une boisson d'adulte. Modèles Blender : outils/labos-blender/vin.py. */
import { nuee } from '../etabli-feu.js';
import { volume, verre } from '../etabli-verre.js';

const IRT = 'reunion.fr, « Le vin de Cilaos »', LP = 'Lonely Planet, « Le cirque de Cilaos »', HR = 'L’Hôtellerie Restauration, demande d’IGP du vin de Cilaos, 2012', DB = 'The Drinks Business, visite du Chai de Cilaos, 2014';
const S = (t, s) => ({ t, p: 'source', s }), Rp = t => ({ t, p: 'repère' });

export default {
  id: 'vin', modele: 'vin', decor: 'ilet', ouvre: 8, rayon: 110, loin: 340, proche: 7, vignette: 'vigne',
  lumiere: { soleil: { direction: [-.5, .62, .6] }, soleilForce: 12, vouteForce: .6, environnementForce: .34, biaisNormal: .03, brume: [420, 2600] },
  vues: {
    ensemble: { nom: 'L’îlet', oeil: [30, 105, 250], cible: [-4, 40, -40], large: 2.1 },
    vigne: { nom: 'La treille', oeil: [34, 74, 140], cible: [-6, 44, -46], large: 1.6 },
    grappes: { cachee: true, oeil: [-20, 50, 18], cible: [-30, 43, -42], large: 1.4 },
    panier: { cachee: true, oeil: [-18, 72, 66], cible: [-26, 28, 0], large: 1.35 },
    bac: { cachee: true, oeil: [-18, 110, 56], cible: [-22, 29, 0], large: 1.35 },
    pressoir: { cachee: true, oeil: [14, 80, 104], cible: [3, 37, 0], large: 1.45 },
    jeanne: { cachee: true, oeil: [-2, 66, 108], cible: [-6, 39, 0], large: 1.3 },
    cave: { nom: 'La cave', oeil: [8, 72, 124], cible: [2, 36, 0], large: 1.6 },
    verre: { cachee: true, oeil: [-14, 70, 90], cible: [-27, 31, 0], large: 1.4 }
  },
  etapes: [
    { nom: 'La vigne', titre: 'De la treille au cirque', vue: 'vigne', texte: 'La vigne est arrivée à La Réunion avec les premiers colons. Longtemps, elle a poussé dans l’Ouest, entre Saint-Paul et Saint-Denis. Elle est montée à Cilaos vers 1860, d’abord pour manger le raisin.',
      aide: 'Glisse pour tourner autour. Touche une pièce pour savoir ce que c’est.',
      faits: [S('La vigne est arrivée dans l’île en 1665.', DB), S('Jusqu’en 1850, elle ne poussait qu’entre Saint-Paul et Saint-Denis. À Cilaos, on l’a plantée vers 1860, d’abord pour son fruit ; les essais de vin datent de 1915.', IRT), Rp('La forme de la treille et sa place dans l’îlet. Aucun îlet précis n’est copié.')] },
    { nom: 'L’Isabelle', titre: 'Une grappe solide', vue: 'grappes', texte: 'Le raisin des familles de Cilaos, c’est l’Isabelle. Il vient d’une vigne d’Amérique. Il aime le climat doux du cirque, résiste bien aux maladies et donne beaucoup de grappes. Fais mûrir les grappes du devant.',
      reglages: [{ id: 'mur', nom: 'La grappe mûrit', min: 0, max: 4, val: 3, dit: v => ['toute verte', 'encore verte', 'elle change', 'presque noire', 'mûre'][v], aide: 'Les couleurs sont dessinées, pas mesurées.' }],
      faits: [S('L’Isabelle (Vitis labrusca) convient au climat sec et tempéré de Cilaos, résiste aux maladies et produit beaucoup.', IRT), Rp('Les couleurs de la grappe à chaque moment.')] },
    { nom: 'Vendanges', titre: 'Au cœur de l’été', vue: 'panier', texte: 'Dans l’hémisphère Sud, on vendange en janvier et en février, en pleine saison des cyclones. Les grappes se coupent à la main et se posent dans un panier sans les écraser. Un fort cyclone peut emporter presque toute la récolte.',
      faits: [S('Les vendanges ont lieu en janvier et février.', LP), S('Les vignes du cirque se travaillent à la main, entre 600 et 1 300 mètres d’altitude.', HR), S('En 2014, le responsable technique du chai disait avoir perdu 80 % de la récolte à cause d’un cyclone.', DB), Rp('Le panier tressé et la serpette.')] },
    { nom: 'Fouler', titre: 'Écraser le raisin', vue: 'bac', texte: 'Il faut d’abord ouvrir les grains pour libérer le jus. Ici, on les écrase dans un bac de bois avec un fouloir. La peau noire colore le jus. Touche le bac ou appuie sur le bouton.',
      reglages: [{ id: 'coups', nom: 'Coups de fouloir', min: 0, max: 10, val: 0, dit: v => v === 0 ? 'grains entiers' : v + (v > 1 ? ' coups' : ' coup'), aide: 'Plus on foule, plus le jus monte.' }],
      essai: { bouton: 'Fouler', geste: true, auto: true },
      faits: [S('Les familles du cirque cultivaient un peu de vigne et faisaient elles-mêmes un vin apéritif pour la maison et les amis.', LP), Rp('Le bac, le fouloir et cette façon d’écraser : aucune description précise de Cilaos n’a été trouvée.')] },
    { nom: 'Presser', titre: 'La vis descend', vue: 'pressoir', texte: 'Le raisin écrasé passe au pressoir. On tourne la vis, le plateau descend et le jus coule entre les lattes. Ce qui reste, les peaux et les pépins, s’appelle le marc.',
      reglages: [{ id: 'vis', nom: 'Serrer la vis', min: 0, max: 10, val: 2, dit: v => v === 0 ? 'ouverte' : v === 10 ? 'au bout' : v + ' tours', aide: 'Regarde le plateau et le seau.' }],
      faits: [Rp('Le pressoir à vis et ses lattes : une forme courante, à faire valider pour Cilaos.')] },
    { nom: 'Fermenter', titre: 'Le jus se met à buller', vue: 'jeanne', texte: 'Le jus va dans une dame-jeanne. De minuscules êtres vivants, les levures, mangent son sucre. Ils le changent en alcool et en gaz. Le gaz s’échappe par un tuyau qui trempe dans l’eau : l’air ne rentre pas.',
      reglages: [{ id: 'jour', nom: 'Jours qui passent', min: 0, max: 15, val: 3, dit: v => v === 0 ? 'le jour même' : 'jour ' + v, aide: 'Les bulles montent puis se calment.' }],
      faits: [Rp('La fermentation est expliquée de façon générale : les levures changent le sucre en alcool et en gaz.'), Rp('La dame-jeanne, le tuyau et le nombre de jours. Dans une pièce fermée, ce gaz est dangereux.')] },
    { nom: 'La cave', titre: 'Attendre au frais', vue: 'cave', texte: 'Le vin se repose au frais, puis il est mis en bouteille. Le vin de maison de Cilaos est souvent doux. La coopérative du Chai de Cilaos, née en 1992, a planté d’autres raisins : chenin, malbec, pinot noir et d’autres.',
      faits: [S('Les premiers cépages nobles, chenin et malbec, ont été plantés en 1992 avec la naissance de la coopérative du Chai de Cilaos.', LP), S('Les vins du chai portent la mention « vin de pays » depuis 2004.', IRT), S('Malbec, pinot noir, syrah, chenin, verdelho et gros manseng sont parmi les cépages du cirque.', HR), Rp('Le fût, le robinet et les bouteilles sans étiquette.')] },
    { nom: 'Pour qui ?', titre: 'Une boisson d’adulte', vue: 'verre', texte: 'Le vin contient de l’alcool. Il abîme la santé quand on en boit trop, et il n’est pas pour les enfants ni pendant une grossesse. Les enfants gardent le raisin et son jus frais. Choisis qui est à table.',
      reglages: [{ id: 'qui', nom: 'Qui est à table ?', min: 1, max: 4, val: 2, dit: v => ['un adulte', 'un enfant', 'une femme enceinte', 'quelqu’un qui va conduire'][v - 1] }],
      essai: { bouton: 'Servir', geste: true, auto: true },
      faits: [S('L’abus d’alcool est dangereux pour la santé : à consommer avec modération.', IRT), Rp('Pas d’alcool pour les enfants, pendant la grossesse ni avant de conduire.')] }
  ],
  pieces: {
    vigne: 'Les pieds de vigne.', treille: 'La treille : des piquets et des lisses qui portent la vigne.', grappes: 'Les grappes d’Isabelle.', table: 'La table de travail.', panier: 'Le panier de vendange.', cueillies: 'Les grappes coupées.', serpette: 'La serpette, pour couper. C’est un outil de grand.',
    bac: 'Le bac où l’on écrase le raisin.', fouloir: 'Le fouloir de bois.', grains: 'Les grains de raisin.', pressoir: 'La cage du pressoir : le jus passe entre les lattes.', plateau: 'Le plateau qui écrase.', vis: 'La vis et sa barre.', marc: 'Le marc : les peaux et les pépins.', jus: 'Le jus recueilli.',
    damejeanne: 'La dame-jeanne, un gros bocal de verre dans son panier.', bonde: 'Le tuyau laisse sortir le gaz dans l’eau.', fut: 'Le fût de bois.', robinet: 'Le robinet du fût.', bouteilles: 'Les bouteilles, sans marque.', pichet: 'Un pichet de terre.', raisins: 'Du raisin frais, pour tout le monde.'
  },
  questions: [
    { q: 'Pourquoi l’Isabelle a-t-elle été interdite ?', r: 'En France, ce cépage a été interdit de 1935 à 2003. On disait même qu’il rendait fou. À La Réunion, on a toujours continué à le cultiver.', src: LP + ' ; reunion.fr, « Les boissons »' },
    { q: 'Quelle est la différence entre le vin de maison et celui du chai ?', r: 'Le vin des familles est fait avec l’Isabelle, souvent doux, parfois avec des fruits qui macèrent. Le chai travaille surtout d’autres cépages, et un hybride ancien de l’île, le couderc.', src: LP },
    { q: 'Où pousse la vigne aujourd’hui ?', r: 'Surtout dans le cirque de Cilaos, sur des sols volcaniques, entre 600 et 1 300 mètres.', src: HR },
    { q: 'Pourquoi le jus devient-il rouge ?', r: 'La couleur est surtout dans la peau du raisin noir. Quand la peau reste avec le jus, elle le colore.', src: 'Atelier, à faire valider' },
    { q: 'Peut-on faire ce vin chez soi ?', r: 'Cet atelier explique, il ne donne pas de recette. La fermentation dégage un gaz dangereux dans une pièce fermée, et le vin contient de l’alcool : c’est une affaire d’adultes.', src: 'Atelier, à faire valider' }
  ],
  methode: 'L’histoire, les cépages, l’altitude et les vendanges viennent des sources citées. Les outils de la maison (bac, fouloir, pressoir, dame-jeanne) sont des formes courantes : aucune description précise de ceux de Cilaos n’a été trouvée. La vigne et les raisins viennent de la réserve péi. L’atelier ne montre aucune marque et ne donne ni dose ni recette.',
  sources: [
    { t: IRT, u: 'https://en.reunion.fr/discover/gastronomy/drinks/the-main-local-drinks/cilaos-wine/', d: 'Histoire, Isabelle, altitude, vin de pays (page en anglais).' },
    { t: LP, u: 'https://www.lonelyplanet.fr/destinations/france/reunion/cirque-de-cilaos', d: 'Vin des familles, interdiction de l’Isabelle, coopérative, vendanges.' },
    { t: HR, u: 'https://www.lhotellerie-restauration.fr/sos-experts/question-reponse/vins-de-la-reunion-demande-de-reconnaissance-en-igp-25133', d: 'Vignoble travaillé à la main, altitude, cépages.' },
    { t: DB, u: 'https://www.thedrinksbusiness.com/2014/04/reunion-island-a-french-wine-discovery/', d: 'Arrivée de la vigne en 1665, cyclones.' }
  ],
  corrige: ['L’ancien atelier notait un « millésime » avec des étoiles et des courbes inventées (sucre en grammes, risque en pour cent). Elles sont retirées.', 'Il ne disait rien de l’Isabelle, le raisin des familles.'],
  valider: 'La treille, les outils de la maison, la fermentation expliquée simplement, les couleurs et les conseils de prudence. Un vigneron de Cilaos pourra corriger. Les sons sont des bruitages.',
  valeurs: { mur: 3, coups: 0, vis: 2, jour: 3, qui: 2 },
  monte(A) {
    const T = A.trois(), G = A.groupe(), V = (x, y, z) => new T.Vector3(x, y, z), p = A.pieces, borne = (x, a, b) => Math.max(a, Math.min(b, x));
    const noms = Object.keys(p), de = pre => noms.filter(n => n.startsWith(pre)), libre = n => p[n].libre || (p[n].libre = { pos: V(0, 0, 0), q: new T.Quaternion(), cache: false }), mat = n => A.maille(n).material, C = h => new T.Color(h);
    const teinte = (m, stops, t) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(t * n)); m.color.copy(C(stops[i])).lerp(C(stops[i + 1]), t * n - i); };
    const M = { grappe: mat('gr-00'), grain: mat('gn-000'), mout: mat('mout'), jus: mat('jus') };
    const gn = de('gn-').map(n => ({ n, s: p[n].s.clone() })), vin = volume(T, { l: 22, h: 30, rond: true, absorbe: [.05, .4, .28], lueur: .3 }); G.add(vin.groupe);
    const VR = verre(T), bocal = new T.Mesh(new T.LatheGeometry([[0, 0], [10.6, 0], [12, 2], [12, 25], [10.4, 30], [4.4, 34], [3, 36], [3, 42], [3.6, 43]].map(a => new T.Vector2(a[0], a[1])), 48), VR); bocal.position.set(-14, 25, 0); bocal.renderOrder = 8; G.add(bocal);
    const bulles = nuee(T, { n: 46, couleur: '#f6c9d2', taille: 1.1, duree: 1.1, opacite: .75, grossit: .5, eclat: 1.1, naitre: (i, h) => { const a = h() * 6.283, r = Math.sqrt(h()) * 9.5; return { p: V(-14 + Math.cos(a) * r, 29 + h() * 6, Math.sin(a) * r), v: V(0, 14 + h() * 8, 0) }; } });
    const gaz = nuee(T, { n: 10, couleur: '#eef6ff', taille: 1.6, duree: .7, opacite: .8, grossit: .6, eclat: 1.2, naitre: (i, h) => ({ p: V(3 + h() * 1.4, 28, (h() - .5) * 1.4), v: V(0, 4 + h() * 3, 0) }) });
    G.add(bulles.points, gaz.points);
    const X = { t: 0, coup: 0 };
    const jeanne = () => { const vu = A.E.k === 6; bocal.visible = vin.groupe.visible = vu; if (vu) vin.poser(new T.Matrix4().makeTranslation(-14, 25, 0), .5, 25 + 27 + G.position.y); return vu; };
    const scene = () => {
      jeanne();
      const k = A.E.k, m = k === 2 ? A.v.mur / 4 : 1;
      const vert = k === 2 && m < .75; if (M.grappe.vertexColors === vert) { M.grappe.vertexColors = !vert; M.grappe.needsUpdate = true; }
      if (vert) teinte(M.grappe, ['#7fa326', '#86a32a', '#8c5a3a', '#4a1f4e'], m / .75); else teinte(M.grappe, ['#f0ffb0', '#e2f59a', '#ffc0b0', '#c590d0', '#9a70a8'], m); if (M.grain !== M.grappe) M.grain.color.set('#d0a8e8');
      const c = k === 4 ? A.v.coups / 10 : 1, up = k === 4 ? c : 1;
      gn.forEach((o, i) => { const e = borne(c * 1.6 - (i * .618034) % 1 * .6, 0, 1); p[o.n].s.set(o.s.x * (1 + .25 * e), o.s.y * (1 - .65 * e), o.s.z * (1 + .25 * e)); const L = libre(o.n); L.pos.set(0, -4.2 * e * (i / 230), 0); });
      const Lm = libre('mout'); Lm.cache = up < .05; Lm.pos.set(0, 6.2 * up, 0);
      const v = k === 5 ? A.v.vis / 10 : 1, Lp = libre('pressoir-plateau'), Ls = libre('pressoir-vis'), Lb = libre('pressoir-barre'); [Lp, Ls, Lb].forEach(L => L.pos.set(0, -9 * v, 0)); Lb.q.setFromAxisAngle(V(0, 1, 0), v * 7);
      p.marc.s.y = 1 - .62 * v; const Lj = libre('jus'); Lj.cache = v < .04; Lj.pos.set(0, 7.6 * v, 0); libre('filet').cache = !(k === 5 && v > .04 && v < .98);
    };
    const DIT = ['Un adulte peut goûter, sans en boire trop, et jamais avant de conduire.', 'Pour un enfant : du raisin ou du jus frais, jamais de vin.', 'Pendant une grossesse : pas d’alcool.', 'Celui qui conduit ne boit pas.'];
    const fouler = () => { X.coup = .45; A.son('labos/presse', { vol: .28 }); const el = document.getElementById('rg_coups'); if (el) { el.value = Math.min(10, A.v.coups + 1); el.dispatchEvent(new Event('input', { bubbles: true })); } };
    const servir = () => { A.son(A.v.qui === 1 ? 'labos/versement' : 'labos/pliage', { vol: .3 }); A.dire(DIT[A.v.qui - 1], 5200); };
    A.surEssai = () => { if (A.E.k === 4) fouler(); else if (A.E.k === 8) servir(); };
    A.surToucher = (e, t) => { if (e !== 'debut' || !t) return false; if (A.E.k === 4 && /^(bac|grains|fouloir)$/.test(t.geste)) { fouler(); return true; } if (A.E.k === 8 && /^(pichet|raisins)$/.test(t.geste)) { servir(); return true; } const s = { vigne: 'cueillette', grappes: 'cueillette', cueillies: 'cueillette', panier: 'cueillette', pressoir: 'presse', vis: 'presse', plateau: 'presse', damejeanne: 'fermentation', bonde: 'fermentation', jus: 'versement', fut: 'versement', robinet: 'versement', bouteilles: 'versement' }[t.geste]; if (s) A.son('labos/' + s, { vol: .25 }); return false; };
    A.surEtape = () => { X.coup = 0; scene(); }; A.arret = () => { X.coup = 0; };
    A.surReglage = id => { if (id === 'qui') A.dire(DIT[A.v.qui - 1], 5200); scene(); A.placer(); };
    A.surMaj = dt => {
      X.t += dt; const k = A.E.k; if (X.coup > 0) X.coup -= dt;
      const Lf = libre('fouloir'); Lf.pos.set(0, k === 4 && X.coup > 0 ? -6 * Math.sin(Math.PI * (1 - X.coup / .45)) : 0, 0);
      const vu = jeanne(); if (vu) vin.maj(X.t);
      const force = vu ? (A.v.jour === 0 ? 0 : A.v.jour <= 6 ? .4 + A.v.jour / 10 : Math.max(.08, 1 - (A.v.jour - 6) / 9)) : 0; bulles.regler(force); gaz.regler(force); bulles.maj(dt); gaz.maj(dt); A.boucle('labos/fermentation', force * .22);
      scene(); return true;
    };
    scene();
  }
};
