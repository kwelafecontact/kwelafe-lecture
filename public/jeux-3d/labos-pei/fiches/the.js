/* Labos péi · le thé de Grand-Coude (refait avec l'établi le 24 décembre 2026) · Kwélafé Production · kwelafeproduction.com
 * Atelier explicatif : ni score, ni récompense, ni voix. Modèles Blender : outils/labos-blender/the.py et champthe.py. */
import { nuee } from '../etabli-feu.js';

const L1 = 'Linfo.re, « L’or vert de Grand Coude » (lu en extrait)', EC = 'Le Labyrinthe En-Champ-Thé, à Grand-Coude', ECV = 'En-Champ-Thé, fiche du thé vert', ECB = 'En-Champ-Thé, fiche du thé blanc';
const GR = 'Guide Réunion, « Le thé blanc de La Réunion »', RR = 'Randoreunion, visite à Grand-Coude', TT = 'Teaandty, « Le thé du bout du monde »';
const S = (t, s) => ({ t, p: 'source', s }), Rp = t => ({ t, p: 'repère' });

export default {
  id: 'the', modele: 'the', decor: 'champthe', ouvre: 8, vignette: 'tamis', rayon: 16, loin: 90, mer: -90, lumiere: { environnementForce: .3 },
  vues: {
    ensemble: { nom: 'L’atelier', oeil: [-4, 20, 33], cible: [-3.6, 6.8, 0], large: 2.0 },
    champ: { nom: 'Le champ', oeil: [-8, 30, 52], cible: [6, 14, -70], large: 1.3 },
    theier: { nom: 'Le théier', oeil: [-9, 19, 30], cible: [-16.2, 6.4, 0], large: 1.25 },
    cueillir: { cachee: true, oeil: [-10.5, 19, 21], cible: [-12.6, 8, .8], large: 1.55 },
    tamis: { cachee: true, oeil: [-3.2, 16.4, 9.6], cible: [-3.4, 7.1, .5], large: 1.2 },
    wok: { cachee: true, oeil: [3.1, 15.6, 11], cible: [2.9, 7.9, .2], large: 1.15 },
    planche: { cachee: true, oeil: [7.6, 14.6, 9.4], cible: [7.6, 7.2, 1], large: 1.3 },
    bocaux: { cachee: true, oeil: [-8, 13.6, 11.8], cible: [-8.4, 7.9, 0], large: 1.3 },
    tasse: { nom: 'La tasse', oeil: [3.9, 13.8, 12.6], cible: [3.4, 8.1, .1], large: 1.4 }
  },
  etapes: [
    { nom: 'Le théier', titre: 'Un arbuste des Hauts', vue: 'theier', texte: 'Le thé vient d’un arbuste, le théier. À Grand-Coude, sur un plateau de Saint-Joseph, il pousse vers 1 100 mètres d’altitude, au frais. On le taille pour que les jeunes pousses restent à portée de main.',
      aide: 'Glisse pour tourner autour. Touche une pièce pour savoir ce que c’est.',
      faits: [S('Le domaine est à 1 100 mètres d’altitude. La production de thé y a repris en 2005, avec Johny Guichard.', EC), S('Les théiers viennent de plantations des années 1950. La culture avait été abandonnée en 1972.', EC), Rp('La hauteur de la taille change d’une parcelle à l’autre. L’atelier montre une haie à hauteur de taille.')] },
    { nom: 'La cueillette', titre: 'Le matin, à la main', vue: 'cueillir', duree: 6, texte: 'La cueillette se fait tôt. On prend le bout de la pousse : le bourgeon, encore roulé, seul ou avec les deux jeunes feuilles qui le suivent.',
      reglages: [{ id: 'quoi', nom: 'Ce que tu cueilles', min: 1, max: 2, val: 2, dit: v => v === 1 ? 'le bourgeon seul' : 'bourgeon et deux feuilles', aide: 'Le bourgeon seul demande beaucoup plus de temps pour remplir le panier.' }],
      faits: [S('La récolte se fait très tôt le matin, et on peut ramasser jusqu’à midi.', L1), S('Les bourgeons du bout de la tige se cueillent à la main, entre 6 h et 9 h, pour le thé blanc.', GR), Rp('Le panier de vacoa est un choix de l’atelier.')] },
    { nom: 'Les tamis', titre: 'La récolte s’étale', vue: 'tamis', duree: 5, texte: 'La récolte est posée sur des tamis, en couche mince. L’air passe autour des feuilles. Elles commencent à perdre leur eau et à devenir molles : on dit qu’elles flétrissent.',
      faits: [S('La récolte est placée sur des tamis, et le séchage commence là.', L1), Rp('La forme ronde du tamis et l’épaisseur de la couche.')] },
    { nom: 'Le thé blanc', titre: 'Presque rien à faire, sauf attendre', vue: 'tamis', texte: 'Pour le thé blanc, on ne chauffe pas et on ne roule pas. Les bourgeons sèchent doucement sur le tamis pendant des semaines, jusqu’à craquer sous les doigts.',
      reglages: [{ id: 'jours', nom: 'Jours sur le tamis', min: 0, max: 21, val: 0, dit: v => v === 0 ? 'le premier jour' : v + (v > 1 ? ' jours' : ' jour'), aide: 'Fais passer les jours et regarde les feuilles.' }],
      faits: [S('Le séchage sur tamis dure entre deux et trois semaines.', L1), S('Le thé blanc est fait des bourgeons et de jeunes feuilles, avec très peu de transformation après la cueillette.', ECB), Rp('La vitesse à laquelle la couleur change est dessinée par l’atelier.')] },
    { nom: 'Le wok', titre: 'Pour le thé vert, on chauffe', vue: 'wok', duree: 5, texte: 'Pour le thé vert, les feuilles fraîches passent dans un wok chaud. La chaleur arrête le brunissement de la feuille : elle reste verte et prend un léger goût grillé. On remue pour que rien ne brûle.',
      essai: { bouton: 'Remuer les feuilles', geste: true, auto: true }, aide: 'Touche le wok ou les feuilles pour les remuer.',
      faits: [S('La chaleur du wok arrête l’oxydation des feuilles et donne une note grillée.', ECV), S('Un wok sur un foyer de briques a été construit à Grand-Coude lors d’une rencontre, d’après un savoir-faire de Corée.', TT), Rp('Le foyer, le feu et la durée dans le wok. Nous n’avons trouvé aucune durée publiée.')] },
    { nom: 'Rouler', titre: 'Les feuilles roulées à la main', vue: 'planche', duree: 5, texte: 'Encore souples, les feuilles sont roulées à la main. Elles se tordent sur elles-mêmes, sans se couper. Plus tard, dans l’eau chaude, elles se rouvrent.',
      faits: [S('Le thé vert du domaine est fait de feuilles entières, roulées à la main.', ECV), Rp('La planche de bois et la forme exacte des feuilles roulées.')] },
    { nom: 'Ranger', titre: 'Au sec, dans des bocaux', vue: 'bocaux', duree: 5, texte: 'Bien sec, le thé se range à l’abri de l’humidité. Le domaine fait aussi des thés parfumés. Le géranium rosat, l’autre culture de Grand-Coude, peut parfumer le thé blanc.',
      reglages: [{ id: 'ger', nom: 'Le thé blanc', min: 0, max: 1, val: 0, dit: v => v ? 'avec du géranium rosat' : 'nature' }],
      faits: [S('Le domaine produit des thés blancs, verts, noirs et parfumés.', EC), S('Le géranium rosat est cultivé et distillé sur le domaine.', EC), Rp('Les bocaux de verre et les bouchons de liège.')] },
    { nom: 'La tasse', titre: 'Dans l’eau, la feuille se rouvre', vue: 'tasse', texte: 'Choisis ton thé et regarde l’eau se colorer. Le thé blanc donne une liqueur dorée et claire. Le thé vert, une liqueur vert doré. Demande toujours à un adulte pour l’eau chaude.',
      reglages: [{ id: 'sorte', nom: 'Le thé', min: 1, max: 2, val: 1, dit: v => v === 1 ? 'blanc' : 'vert' }, { id: 'min', nom: 'Minutes d’infusion', min: 0, max: 8, val: 4, dit: v => v + ' min', aide: 'Pour le thé blanc, le domaine conseille 3 à 5 minutes par tasse.' }],
      essai: { bouton: 'Verser l’eau', geste: true, auto: true },
      faits: [S('Thé blanc : 3 à 5 minutes à la tasse, 7 à 10 minutes au litre.', ECB), S('La liqueur du thé blanc est dorée et transparente. Celle du thé vert est vert doré et limpide.', ECB + ' et fiche du thé vert'), Rp('La force de la couleur selon les minutes.')] }
  ],
  pieces: {
    theier: 'Le théier, taillé en haie. Ses feuilles sont finement dentées.', pousse: 'Une pousse : le bourgeon roulé et couvert de duvet, avec deux jeunes feuilles.', table: 'La table de l’atelier.', panier: 'Le panier de cueillette.',
    tamis: 'Un tamis : l’air passe aussi par-dessous.', bourgeons: 'Les bourgeons. Leur duvet les fait paraître argentés.', feuilles: 'Les jeunes feuilles de la cueillette.',
    foyer: 'Le foyer de briques.', feu: 'Le feu de bois.', wok: 'Le wok, une grande poêle ronde.', 'feuilles-wok': 'Les feuilles dans le wok : on les remue sans arrêt.',
    planche: 'La planche à rouler.', roules: 'Les feuilles roulées.', bocaux: 'Les bocaux, bien fermés.', 'sec-blanc': 'Le thé blanc sec.', 'sec-vert': 'Le thé vert sec.', geranium: 'Des feuilles de géranium rosat.',
    tasse: 'La tasse.', liqueur: 'La liqueur : c’est le nom du thé infusé.', bouilloire: 'La bouilloire. L’eau chaude, c’est pour les grands.'
  },
  questions: [
    { q: 'Blanc, vert, noir : est-ce la même plante ?', r: 'Oui, c’est le même arbuste. Ce qui change, c’est ce que l’on fait après la cueillette. Le blanc sèche doucement. Le vert est chauffé vite. Le noir, qui n’est pas montré ici, brunit avant d’être séché.', src: EC + ' ; ' + ECV },
    { q: 'Depuis quand y a-t-il du thé à La Réunion ?', r: 'Les sources ne donnent pas la même date. L’une dit que la culture est testée en 1955 et lancée en 1957, à la Plaine-des-Palmistes et à Grand-Coude. Une autre dit que le thé est introduit en 1965 pour varier les cultures. Toutes disent qu’elle s’arrête au début des années 1970.', src: 'Écho de l’île de La Réunion, n° 158, 2012 ; ' + RR },
    { q: 'Et combien en faisait-on ?', r: 'D’après une de ces sources, environ 29 tonnes en 1967 et 40 tonnes en 1969, surtout à la Plaine-des-Palmistes.', src: RR },
    { q: 'Qui a relancé le thé ?', r: 'À Grand-Coude, Johny Guichard, en 2005. La famille a ensuite ouvert un labyrinthe au milieu des théiers. Johny Guichard explique aussi que des familles du village font du thé pour elles.', src: EC + ' ; Palm.re' },
    { q: 'Pourquoi cueillir le matin ?', r: 'Johny Guichard explique que le matin, le petit cœur de la pousse est bien frais et se voit bien.', src: L1 }
  ],
  methode: 'Les gestes et les chiffres viennent de pages sur le thé de Grand-Coude, surtout celles du domaine En-Champ-Thé. L’article de Linfo.re n’a pu être lu que par son extrait. Les photos du domaine ont été regardées pour l’allure des théiers, des feuilles et du champ : aucune n’est copiée.',
  sources: [
    { t: 'Le Labyrinthe En-Champ-Thé, « Thé et géranium de La Réunion »', u: 'http://enchampthe.com/decouvrir/la-culture-du-the-et-du-geranium/', d: 'Altitude, reprise de 2005, théiers des années 1950, abandon de 1972, sortes de thé, géranium.' },
    { t: ECB, u: 'http://enchampthe.com/produit/the-blanc/', d: 'Bourgeons et jeunes feuilles, transformation minimale, temps d’infusion.' },
    { t: ECV, u: 'http://enchampthe.com/english/product/grand-cru-the-vert/', d: 'Wok et feuilles roulées à la main.' },
    { t: 'Linfo.re, « L’or vert de Grand Coude »', u: 'https://www.linfo.re/la-reunion/societe/l-or-vert-de-grand-coude', d: 'Cueillette du matin, tamis, deux à trois semaines de séchage.' },
    { t: GR, u: 'https://www.guide-reunion.com/the-blanc-reunion/', d: 'Les bourgeons cueillis entre 6 h et 9 h.' },
    { t: TT, u: 'https://teaandty.com/la-reunion-le-the-du-bout-du-monde/', d: 'Le wok de briques construit à Grand-Coude.' },
    { t: RR, u: 'http://www.randoreunion.fr/p060512.html', d: 'Date de 1965, tonnages de 1967 et 1969.' },
    { t: 'Palm.re, « Le labyrinthe En-Champ-Thé »', u: 'https://palm.re/blog/gastronomie/labyrinthe-en-champ-the/', d: 'Le thé des familles de Grand-Coude.' }
  ],
  corrige: ['L’ancien atelier donnait des températures (80 ou 90 °C) et des heures de flétrissage venues d’ailleurs. Elles sont retirées.', 'Il séchait le thé en quelques instants au four. À Grand-Coude, le séchage sur tamis dure des semaines.', 'Il donnait des étoiles et une note de qualité. Un atelier explique, il ne note pas.', 'Il disait que le domaine était le seul endroit où l’on fait du thé. Des familles du village en font aussi pour elles.'],
  valider: 'La durée dans le wok, le foyer, le panier, les bocaux, la forme des feuilles roulées, les couleurs au fil des jours et de l’infusion. La famille Guichard ou un producteur de thé de l’île pourra corriger. Les sons sont des bruitages.',
  valeurs: { quoi: 2, jours: 0, ger: 0, sorte: 1, min: 4 },
  monte(A) {
    const T = A.trois(), G = A.groupe(), V = (x, y, z) => new T.Vector3(x, y, z), p = A.pieces, borne = (x, a, b) => Math.max(a, Math.min(b, x)), pas = (x, a, b) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const noms = Object.keys(p), tous = g => noms.filter(n => p[n].u.geste === g), libre = n => p[n].libre || (p[n].libre = { pos: V(0, 0, 0), q: new T.Quaternion(), cache: false });
    const de = pre => noms.filter(n => n.startsWith(pre)), mat = n => A.maille(n).material;
    G.add(new T.HemisphereLight('#eef4ee', '#66603a', .7));
    const PANIER = p.panier.pos, rang = i => i * .618034 % 1;
    const pousses = de('po-').map(n => ({ n, i: p[n].u.rang, bourgeon: /-b$/.test(n) }));
    const tamis = [...de('ab-'), ...de('af-')].map((n, i) => ({ n, s: p[n].s.clone(), q: p[n].q.clone(), feuille: n.startsWith('af-') })), wf = de('wf-'), ger = de('ger-'), cb = de('cb-');
    const M = { bou: mat('ab-000'), feu: mat('af-000'), wok: mat('wf-000'), liq: mat('liqueur') };
    const C = h => new T.Color(h), teinte = (m, stops, t) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(t * n)); m.color.copy(C(stops[i])).lerp(C(stops[i + 1]), t * n - i); };
    M.liq.transparent = true; M.liq.roughness = .05;
    /* le feu sous le wok et la vapeur de la tasse */
    const feu = nuee(T, { n: 44, couleur: '#ff8a2a', taille: .42, duree: .8, opacite: .75, grossit: .1, eclat: 3.4, naitre: (i, h) => { const a = h() * 6.283, r = Math.sqrt(h()) * 1.05; return { p: V(2.9 + Math.cos(a) * r, 7.2, .2 + Math.sin(a) * r), v: V((h() - .5) * .2, 1.1 + h() * .8, (h() - .5) * .2) }; } });
    const fumee = nuee(T, { n: 24, taille: .7, duree: 2.6, opacite: .13, eclat: 2, naitre: (i, h) => ({ p: V(2.9 + (h() - .5) * 1.8, 8.9, .2 + (h() - .5) * 1.8), v: V((h() - .5) * .2, .7 + h() * .4, (h() - .5) * .2) }) });
    const vap = nuee(T, { n: 26, taille: .4, duree: 2.6, opacite: .18, eclat: 2, naitre: (i, h) => ({ p: V(1.8 + (h() - .5) * 1.2, 8.35, .9 + (h() - .5) * 1.2), v: V((h() - .5) * .14, .6 + h() * .3, (h() - .5) * .14) }) });
    G.add(feu.points, fumee.points, vap.points);
    const eau = new T.Mesh(new T.CylinderGeometry(.07, .09, 1, 8, 1, true), new T.MeshStandardMaterial({ color: 0xbfd6dc, roughness: .05, transparent: true, opacity: .55, depthWrite: false })); eau.visible = false; G.add(eau);
    const X = { t: 0, remue: 0, verse: 0, pleine: 1 };

    const scene = () => {
      const k = A.E.k, u = A.E.p, quoi = A.v.quoi;
      /* les pousses : du théier au panier, puis du panier au tamis */
      pousses.forEach(o => {
        const L = libre(o.n), parti = quoi === 2 || o.bourgeon; L.pos.set(0, 0, 0); L.cache = false; if (!parti || k < 2) return;
        const t = k > 2 ? 1 : pas(u, o.i / 16 * .72, o.i / 16 * .72 + .28), a = o.i * 2.39996, r = Math.sqrt((o.i + .5) / 16) * 1.15, but = V(PANIER.x + Math.cos(a) * r, PANIER.y + .7 + rang(o.i) * .8, PANIER.z + Math.sin(a) * r);
        L.pos.copy(but).sub(p[o.n].pos).multiplyScalar(t); L.pos.y += 4 * Math.sin(Math.PI * t); if (k > 3 || k === 3 && u > o.i / 16 * .5 + .2) L.cache = true;
      });
      /* les tamis : la couleur et la taille suivent les jours */
      const j = k >= 4 ? (k === 4 ? A.v.jours / 21 : 1) : k === 3 ? 0 : 0;
      teinte(M.bou, ['#ffffff', '#e4e0d0', '#c9bea2'], j); teinte(M.feu, ['#ffffff', '#e2b878', '#a2705a'], j);
      tamis.forEach(o => { libre(o.n).cache = o.feuille && quoi === 1; p[o.n].s.set(o.s.x * (1 - .14 * j), o.s.y, o.s.z * (1 - .42 * j)); });
      /* le wok : on remue, puis les feuilles partent à la planche */
      const chaud = k === 5 ? pas(u, 0, .6) : 0; teinte(M.wok, ['#ffffff', '#93a548', '#748238'], k > 5 ? 1 : chaud);
      wf.forEach((n, i) => { const L = libre(n); L.cache = k > 5; const dx = p[n].pos.x - 2.9, dz = p[n].pos.z - .2, a0 = Math.atan2(dz, dx), r = Math.hypot(dx, dz), a = a0 + X.tour * (1.2 - r * .35), s = X.remue > 0 ? Math.abs(Math.sin(X.t * 5 + i * 1.7)) * .75 * Math.min(1, X.remue) * (rang(i) > .5 ? 1 : .25) : 0; L.pos.set(Math.cos(a) * r - dx, s, Math.sin(a) * r - dz); L.q.setFromAxisAngle(V(0, 1, 0), -(a - a0) + s * 3); });
      feu.regler(k === 5 ? 1 : 0); fumee.regler(k === 5 ? .35 + .5 * chaud : 0);
      /* les bocaux : le géranium rejoint le thé blanc */
      ger.forEach((n, i) => { const L = libre(n); if (k >= 7 && A.v.ger) { const a = i * 2.39996, but = V(-9.9 + Math.cos(a) * .42, 7.45 + i * .14, -1.1 + Math.sin(a) * .42); L.pos.copy(but).sub(p[n].pos); } else L.pos.set(0, 0, 0); });
      /* la tasse */
      const m = borne(A.v.min / 6, 0, 1.25) * X.pleine; if (A.v.sorte === 1) teinte(M.liq, ['#dfe6e2', '#e2b634', '#b47a08'], borne(m / 1.25, 0, 1)); else teinte(M.liq, ['#dfe6e2', '#aebc22', '#6a8008'], borne(m / 1.25, 0, 1)); M.liq.opacity = .22 + .68 * borne(m, 0, 1);
      if (p.liqueur.libre == null) libre('liqueur'); const n = k === 8 ? X.pleine : 0; libre('liqueur').cache = n < .04; libre('liqueur').pos.set(0, -.8 * (1 - n), 0); p.liqueur.s.setScalar(.56 + .44 * n);
    };
    X.tour = 0;
    const remuer = () => { X.remue = 2.6; A.son('labos/friture', { vol: .3 }); A.dire('On retourne les feuilles sans s’arrêter.', 2600); };
    const verser = () => { X.verse = 2.2; X.pleine = 0; A.son('labos/versement', { vol: .4 }); A.dire('L’eau chaude arrive. La couleur vient avec le temps.', 3000); };
    A.surEssai = () => { if (A.E.k === 5) remuer(); else if (A.E.k === 8) verser(); };
    A.surToucher = (e, t) => { if (e !== 'debut' || !t) return false; if (A.E.k === 5 && /^(wok|feuilles-wok)$/.test(t.geste)) { remuer(); return true; } if (A.E.k === 8 && /^(tasse|bouilloire|liqueur)$/.test(t.geste)) { verser(); return true; } const s = { pousse: 'cueillette', theier: 'cueillette', panier: 'pliage', tamis: 'sechage', bourgeons: 'sechage', feuilles: 'sechage', roules: 'pliage', planche: 'pliage', bocaux: 'pliage', tasse: 'versement' }[t.geste]; if (s) A.son('labos/' + s, { vol: .22 }); return false; };
    A.surPlace = () => {}; A.surEtape = () => { X.remue = X.verse = X.tour = 0; X.pleine = 1; scene(); }; A.arret = () => { X.remue = X.verse = 0; X.pleine = 1; };
    A.surReglage = () => { scene(); A.placer(); };
    A.surMaj = dt => {
      X.t += dt; const k = A.E.k; if (X.remue > 0) { X.remue -= dt; X.tour += dt * 2.6; }
      if (X.verse > 0) X.verse -= dt; if (k === 8 && X.pleine < 1) X.pleine = Math.min(1, X.pleine + dt / 2);
      eau.visible = k === 8 && X.verse > .15; if (eau.visible) { const a = V(3.1, 10.4, .6), b = V(1.95, 8.3 + .2 * X.pleine, .9), d = b.clone().sub(a); eau.position.copy(a).addScaledVector(d, .5); eau.scale.y = d.length(); eau.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
      vap.regler(k === 8 ? .8 * X.pleine : 0); scene(); feu.maj(dt); fumee.maj(dt); vap.maj(dt); A.boucle('labos/friture', k === 5 ? .1 : 0); return true;
    };
    scene();
  }
};
