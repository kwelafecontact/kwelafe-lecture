/* Labos péi · la tisane lontan (refaite avec l'établi le 24 décembre 2026) · Kwélafé Production · kwelafeproduction.com
 * Atelier explicatif : ni score, ni récompense, ni voix. Il ne donne aucun conseil de santé. Modèles Blender : outils/labos-blender/tisane.py. */
import { nuee } from '../etabli-feu.js';

const PCI = 'Ministère de la Culture, fiche d’inventaire « Les savoir-faire et la pratique des simples à La Réunion »', APA = 'Aplamedom, fiche de l’ayapana', DAAF = 'DAAF Réunion, fiche filière plantes à parfum et médicinales, janvier 2026';
const FTV = 'France Télévisions, présentation d’un documentaire sur les tisaneurs, 2026', WK = 'Wikipédia, « Ayapana triplinervis »';
const S = (t, s) => ({ t, p: 'source', s }), Rp = t => ({ t, p: 'repère' });

export default {
  id: 'tisane', modele: 'tisane', decor: 'varangue', ouvre: 6, rayon: 13, loin: 70, vignette: 'ayapana', lumiere: { environnementForce: .3 },
  vues: {
    ensemble: { nom: 'La table', oeil: [-2.4, 17, 23], cible: [-3.6, 8.4, 0], large: 2.2 },
    ayapana: { nom: 'L’ayapana', oeil: [-8.8, 16.5, 24], cible: [-11.1, 9.2, .4], large: 1.45 },
    feuille: { cachee: true, oeil: [-4.1, 15.4, 6.8], cible: [-4.0, 7.1, .2], large: 1.3 },
    cueillir: { cachee: true, oeil: [-5.4, 16, 12], cible: [-5.6, 8.0, .6], large: 1.55 },
    van: { cachee: true, oeil: [.1, 15.6, 9.6], cible: [0, 7.1, .5], large: 1.35 },
    ranger: { cachee: true, oeil: [4.2, 13.4, 12], cible: [4.1, 7.9, -.3], large: 1.35 },
    tasse: { nom: 'La tasse', oeil: [1.9, 13.8, 11.4], cible: [1.6, 8.0, .4], large: 1.4 },
    marmite: { cachee: true, oeil: [6.6, 16, 11], cible: [6.8, 8.3, .7], large: 1.25 }
  },
  etapes: [
    { nom: 'La kour', titre: 'Les « simples » de la maison', vue: 'ayapana', texte: 'À La Réunion, on dit simples, zerbaz ou tizane pour les plantes qui soignent dans la tradition. Beaucoup de familles en gardent quelques-unes dans la kour. Voici l’ayapana, en pot, et la citronnelle à côté.',
      aide: 'Glisse pour tourner autour. Touche une pièce pour savoir ce que c’est.',
      faits: [S('Simples, zerbaz et tizane sont les mots employés à La Réunion pour les plantes médicinales.', PCI), S('L’ayapana est cultivée dans les cours des habitations.', PCI), Rp('Le pot de terre cuite et la place des plantes.')] },
    { nom: 'Reconnaître', titre: 'Regarder avant de toucher', vue: 'feuille', duree: 4, texte: 'La feuille de l’ayapana est longue et pointue, comme une lance. Son bord est lisse. Trois grandes nervures la parcourent. La tige est d’un rouge violacé. Le brin de citronnelle, à côté, est un ruban raide qui sent le citron.',
      faits: [S('Feuilles en forme de lance, à bord lisse, avec trois nervures principales. Tiges rouge violacé. Capitules rose pâle au bout des tiges.', APA), Rp('L’odeur de citron de la citronnelle est bien connue ; elle n’a pas été cherchée dans une source pour cet atelier.')] },
    { nom: 'Cueillir', titre: 'Juste ce qu’il faut', vue: 'cueillir', duree: 5, texte: 'On ne prend que les feuilles dont on a besoin. Pour une tasse d’ayapana, l’association Aplamedom indique de 3 à 6 feuilles. La plante reste en place et repousse.',
      reglages: [{ id: 'nf', nom: 'Feuilles pour une tasse', min: 3, max: 6, val: 4, dit: v => v + ' feuilles', aide: 'La fiche de l’ayapana dit : de 3 à 6 feuilles pour une tasse.' }],
      faits: [S('De 3 à 6 feuilles pour une tasse d’eau bouillante.', APA), S('Le tisaneur choisit son moment : la lune, la maturité de la plante et l’heure du jour comptent pour lui.', PCI), Rp('La petite assiette de bois.')] },
    { nom: 'Le van', titre: 'Trier et faire sécher', vue: 'van', texte: 'Pour garder les plantes, on les trie puis on les fait sécher. Le van, un grand plateau tressé, sert aux deux. On les laisse à l’ombre et à l’air, et les feuilles perdent leur eau.',
      reglages: [{ id: 'jours', nom: 'Jours de séchage', min: 0, max: 8, val: 0, dit: v => v === 0 ? 'fraîches' : v + (v > 1 ? ' jours' : ' jour'), aide: 'Fais passer les jours et regarde les feuilles.' }],
      faits: [S('Le van sert à trier et à faire sécher les plantes.', PCI), Rp('Le séchage à l’ombre et le nombre de jours. Aucune durée n’a été trouvée pour La Réunion.')] },
    { nom: 'Ranger', titre: 'Au sec, avec leur nom', vue: 'ranger', duree: 5, texte: 'Les plantes sèches se gardent au sec. Aujourd’hui, on en trouve au marché forain, en boutique et en pharmacie, souvent en sachets. Chaque sachet doit dire quelle plante il contient.',
      faits: [S('On trouve des plantes chez les tisaneurs, aux marchés forains comme à Saint-Pierre, en boutique et en pharmacie. Des sachets ont remplacé les anciens emballages.', PCI), S('Plus de trente plantes de La Réunion sont inscrites à la Pharmacopée française.', DAAF), Rp('Les sachets de papier, la ficelle et le bocal.')] },
    { nom: 'L’infusion', titre: 'L’eau chaude sur la feuille', vue: 'tasse', texte: 'Pour une feuille tendre, on verse l’eau bouillante dessus, on couvre et on attend. La soucoupe sert de couvercle. L’eau prend la couleur et le parfum. L’eau bouillante, c’est pour les grands.',
      reglages: [{ id: 'min', nom: 'Minutes d’attente', min: 0, max: 15, val: 10, dit: v => v + ' min', aide: 'La fiche de l’ayapana dit : 10 minutes.' }],
      essai: { bouton: 'Verser l’eau', geste: true, auto: true },
      faits: [S('Laisser infuser 10 minutes dans une tasse d’eau bouillante. La fiche propose de la boire après le repas.', APA), Rp('La couleur selon les minutes, et la soucoupe posée en couvercle.')] },
    { nom: 'La marmite', titre: 'La décoction, pour ce qui est dur', vue: 'marmite', duree: 5, texte: 'Les écorces et les racines ne se donnent pas aussi vite. On les coupe, on les met dans la marmite avec l’eau, et on fait bouillir : c’est la décoction. Cet atelier ne montre aucune recette précise.',
      reglages: [{ id: 'feu', nom: 'Le feu', min: 0, max: 2, val: 1, dit: v => ['éteint', 'doux', 'vif'][v], aide: 'Regarde les bulles et la vapeur.' }],
      faits: [S('Les tisaneurs coupent feuilles, racines et écorces au couteau, et utilisent une marmite pour les décoctions.', PCI), S('Certaines préparations réunissent plusieurs plantes.', PCI), Rp('Les trois briques, le feu, et la couleur du bouillon.')] },
    { nom: 'Prudence', titre: 'Une plante peut faire du mal', vue: 'ensemble', texte: 'Naturel ne veut pas dire sans danger. On ne boit jamais une plante que l’on n’a pas reconnue. Un enfant ne prépare pas de tisane seul et n’en boit pas sans un adulte. Choisis qui veut boire.',
      essai: { bouton: 'Servir la tasse', geste: true, auto: true },
      reglages: [{ id: 'qui', nom: 'Qui veut boire ?', min: 1, max: 4, val: 1, dit: v => ['un adulte en bonne santé', 'un enfant', 'une femme enceinte', 'quelqu’un qui prend des médicaments'][v - 1] }],
      faits: [S('Une partie d’une plante peut soigner et une autre empoisonner : la fiche cite le piment, dont les feuilles servent et les racines peuvent tuer.', PCI), Rp('Avant de boire une tisane pour se soigner, on demande à un médecin ou à un pharmacien, surtout pour un enfant, pendant une grossesse ou avec des médicaments.')] }
  ],
  pieces: {
    table: 'La table de la varangue.', ayapana: 'L’ayapana : feuilles en lance, tiges rouges, petites fleurs rose pâle.', citronnelle: 'La citronnelle, en touffe.', feuille: 'Une feuille d’ayapana : compte ses trois grandes nervures.',
    assiette: 'Une assiette de bois.', cueillies: 'Les feuilles cueillies.', van: 'Le van : on y trie et on y fait sécher.', sechage: 'Les feuilles qui sèchent.', sachets: 'Les sachets de plantes sèches.', bocal: 'Un bocal bien fermé.', sechees: 'Les feuilles sèches.',
    tasse: 'La tasse de tisane.', couvercle: 'La soucoupe, posée dessus.', bouilloire: 'La bouilloire. L’eau chaude, c’est pour les grands.', foyer: 'Trois briques portent la marmite.', feu: 'Le feu de bois.', marmite: 'La marmite des décoctions.', ecorces: 'Des écorces coupées.'
  },
  questions: [
    { q: 'Qu’est-ce qu’un tisaneur ?', r: 'En créole, le tizanèr est celui qui connaît les plantes et sait les préparer, depuis la cueillette. Beaucoup recevaient chez eux, sur rendez-vous ; aujourd’hui certains vendent aussi au marché ou en boutique.', src: PCI },
    { q: 'Comment ce savoir se transmet-il ?', r: 'Surtout à la voix, en regardant faire, et en étant soi-même soigné. Souvent d’une mère à sa fille, ou d’un ancien à un plus jeune. Des recettes et des lieux de cueillette restent secrets.', src: PCI },
    { q: 'Les Réunionnais boivent-ils encore des tisanes ?', r: 'La présentation d’un documentaire de 2026 dit qu’un Réunionnais sur deux boit encore des tisanes pour se soigner, et qu’il reste une centaine de tisaneurs.', src: FTV },
    { q: 'D’où vient l’ayapana ?', r: 'D’Amérique tropicale. Elle est venue avec les voyages, puis les familles l’ont adoptée.', src: WK },
    { q: 'Peut-on cueillir dans la forêt ?', r: 'Beaucoup de plantes de l’île sont rares ou protégées, comme l’orchidée faham. On ne cueille pas dans la forêt : on achète des plantes cultivées, ou on fait pousser chez soi.', src: 'Atelier, à faire valider' },
    { q: 'La tisane remplace-t-elle le médecin ?', r: 'Non. Elle fait partie de la culture de l’île, mais une maladie se montre à un médecin, et un pharmacien peut dire ce qui se mélange mal avec un médicament.', src: 'Atelier, à faire valider' }
  ],
  methode: 'Les gestes viennent surtout de la fiche d’inventaire du patrimoine culturel immatériel sur les simples à La Réunion. La dose et la durée de l’ayapana viennent de la fiche de l’association Aplamedom, lue dans une copie : son site ne s’ouvrait pas. L’ayapana est dessinée d’après cette description et une photo de Wikimedia Commons, regardée et non copiée. La citronnelle vient de la réserve péi. L’atelier ne dit pas ce qu’une plante soigne.',
  sources: [
    { t: PCI, u: 'https://www.culture.gouv.fr/Media/Thematiques/Patrimoine-culturel-immateriel/Files/Fiches-inventaire-du-PCI/Les-savoir-faire-et-la-pratique-des-simples-a-la-Reunion', d: 'Mots, tisaneurs, transmission, van, marmite, lieux de vente, prudence.' },
    { t: APA, u: 'https://aplamedom.org/ayapana/', d: 'Description, 3 à 6 feuilles, 10 minutes.' },
    { t: DAAF, u: 'https://daaf.reunion.agriculture.gouv.fr/IMG/pdf/202601_filiere_papam_2026.pdf', d: 'Plantes inscrites à la Pharmacopée française.' },
    { t: FTV, u: 'https://www.francetvpro.fr/contenu-de-presse/79452500', d: 'Usage des tisanes et nombre de tisaneurs.' },
    { t: WK, u: 'https://fr.wikipedia.org/wiki/Ayapana_triplinervis', d: 'Origine et photo observée.' }
  ],
  corrige: ['L’ancien atelier donnait 20 à 30 g de plantes pour un demi-litre, sans dire de quelle plante. Ce dosage est retiré.', 'Il donnait des étoiles et une note à la tisane. Un atelier explique, il ne note pas.', 'Il montrait une feuille qui n’était aucune plante de l’île. L’ayapana est maintenant modelée d’après sa description.'],
  valider: 'La forme du van, le séchage, les sachets, la couleur de l’infusion et du bouillon, et les conseils de prudence. Un tisaneur, un pharmacien ou l’Aplamedom pourra corriger. Les sons sont des bruitages.',
  valeurs: { nf: 4, jours: 0, min: 10, feu: 1, qui: 1 },
  monte(A) {
    const T = A.trois(), G = A.groupe(), V = (x, y, z) => new T.Vector3(x, y, z), p = A.pieces, borne = (x, a, b) => Math.max(a, Math.min(b, x));
    const noms = Object.keys(p), de = pre => noms.filter(n => n.startsWith(pre)), libre = n => p[n].libre || (p[n].libre = { pos: V(0, 0, 0), q: new T.Quaternion(), cache: false }), mat = n => A.maille(n).material, C = h => new T.Color(h);
    const teinte = (m, stops, t) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(t * n)); m.color.copy(C(stops[i])).lerp(C(stops[i + 1]), t * n - i); };
    G.add(new T.HemisphereLight('#f6eddc', '#7a5a3a', .8));
    const vf = de('vf-').map(n => ({ n, s: p[n].s.clone() })), ec = de('ec-'), M = { sec: mat('vf-00'), liq: mat('liqueur'), bou: mat('bouillon') };
    M.liq.transparent = M.bou.transparent = true;
    const bulles = nuee(T, { n: 40, couleur: '#d9b184', taille: .2, duree: .55, opacite: .7, grossit: .8, eclat: 1.2, naitre: (i, h) => { const a = h() * 6.283, r = Math.sqrt(h()) * 1.4; return { p: V(7.4 + Math.cos(a) * r, 9.66, .6 + Math.sin(a) * r), v: V(0, .18, 0) }; } });
    const braise = nuee(T, { n: 40, couleur: '#ff8a2a', taille: .42, duree: .8, opacite: .75, grossit: .1, eclat: 3.4, naitre: (i, h) => { const a = h() * 6.283, r = Math.sqrt(h()) * .8; return { p: V(7.4 + Math.cos(a) * r, 7.2, .6 + Math.sin(a) * r), v: V((h() - .5) * .2, .9 + h() * .7, (h() - .5) * .2) }; } });
    const vm = nuee(T, { n: 28, taille: .6, duree: 2.6, opacite: .14, eclat: 2, naitre: (i, h) => ({ p: V(7.4 + (h() - .5) * 1.8, 9.9, .6 + (h() - .5) * 1.8), v: V((h() - .5) * .2, .7 + h() * .4, (h() - .5) * .2) }) });
    const vap = nuee(T, { n: 24, taille: .36, duree: 2.6, opacite: .18, eclat: 2, naitre: (i, h) => ({ p: V(.2 + (h() - .5) * 1.2, 8.75, .9 + (h() - .5) * 1.2), v: V((h() - .5) * .14, .6 + h() * .3, (h() - .5) * .14) }) });
    G.add(bulles.points, braise.points, vm.points, vap.points);
    const eau = new T.Mesh(new T.CylinderGeometry(.07, .09, 1, 8, 1, true), new T.MeshStandardMaterial({ color: 0xbfd6dc, roughness: .05, transparent: true, opacity: .55, depthWrite: false })); eau.visible = false; G.add(eau);
    const X = { t: 0, verse: 0, pleine: 1 };
    const scene = () => {
      const k = A.E.k;
      /* la cueillette : autant de feuilles dans l'assiette que demandé */
      for (let i = 0; i < 6; i++) libre('fc-' + i).cache = i >= A.v.nf;
      /* le van : les feuilles pâlissent, brunissent un peu et rétrécissent */
      const j = k === 4 ? A.v.jours / 8 : k > 4 ? 1 : 0; teinte(M.sec, ['#ffffff', '#cfc98a', '#b49868'], j); vf.forEach((o, i) => p[o.n].s.set(o.s.x * (1 - .1 * j), o.s.y, o.s.z * (1 - .38 * j)));
      /* la tasse */
      const m = borne(A.v.min / 10, 0, 1.3) * X.pleine; teinte(M.liq, ['#dfe6e2', '#b9ae3e', '#8a7a14'], borne(m / 1.3, 0, 1)); M.liq.opacity = .24 + .66 * borne(m, 0, 1);
      const L = libre('liqueur'), n = X.pleine; L.cache = n < .04; L.pos.set(0, -1.0 * (1 - n), 0); p.liqueur.s.setScalar(.62 + .38 * n);
      libre('couvercle').cache = k === 6 && X.verse > 0;
      /* la marmite */
      const f = k === 7 ? A.v.feu : 0; bulles.regler(f === 2 ? 1 : f * .3); braise.regler(f * .5); vm.regler(f * .35); teinte(M.bou, ['#8a6a3a', '#4a2408'], k > 7 ? 1 : borne(f / 2 + (A.E.p - .5), 0, 1)); M.bou.opacity = .92;
      ec.forEach((n2, i) => { const Lb = libre(n2); const s = f * (f === 2 ? .09 : .035); Lb.pos.set(Math.cos(X.t * 1.3 + i) * s, Math.abs(Math.sin(X.t * (3 + f * 2) + i * 1.9)) * s, Math.sin(X.t * 1.1 + i * 2) * s); });
    };
    const DIT = ['Reconnais la plante, prépare avec soin, et demande conseil si c’est pour te soigner.', 'Un enfant ne boit pas de tisane sans l’accord d’un adulte, et l’on demande au médecin ou au pharmacien.', 'Pendant une grossesse, beaucoup de plantes sont à éviter. On demande d’abord au médecin ou à la sage-femme.', 'Une plante peut gêner un médicament. On en parle au pharmacien avant.'];
    const verser = () => { X.verse = 2.2; X.pleine = 0; A.son('labos/versement', { vol: .4 }); A.dire('L’eau chaude arrive. On couvre et on attend.', 3000); };
    const servir = () => { A.son(A.v.qui === 1 ? 'labos/versement' : 'labos/pliage', { vol: .3 }); A.dire(DIT[A.v.qui - 1], 5200); };
    A.surEssai = () => { if (A.E.k === 6) verser(); else if (A.E.k === 8) servir(); };
    A.surToucher = (e, t) => { if (e !== 'debut' || !t) return false; if (A.E.k === 8 && /^(tasse|couvercle)$/.test(t.geste)) { servir(); return true; } if (A.E.k === 6 && /^(tasse|bouilloire|couvercle)$/.test(t.geste)) { verser(); return true; } const s = { ayapana: 'cueillette', citronnelle: 'cueillette', feuille: 'cueillette', cueillies: 'cueillette', sechage: 'sechage', van: 'sechage', sachets: 'pliage', bocal: 'pliage', sechees: 'sechage', marmite: 'mijotage', ecorces: 'mijotage', tasse: 'versement' }[t.geste]; if (s) A.son('labos/' + s, { vol: .22 }); return false; };
    A.surEtape = () => { X.verse = 0; X.pleine = 1; scene(); }; A.arret = () => { X.verse = 0; X.pleine = 1; };
    A.surReglage = id => { if (id === 'qui') A.dire(DIT[A.v.qui - 1], 5200); scene(); A.placer(); };
    A.surMaj = dt => {
      X.t += dt; const k = A.E.k; if (X.verse > 0) X.verse -= dt; if (k === 6 && X.pleine < 1) X.pleine = Math.min(1, X.pleine + dt / 2);
      eau.visible = k === 6 && X.verse > .15; if (eau.visible) { const a = V(1.5, 10.6, .7), b = V(.35, 8.45 + .25 * X.pleine, .9), d = b.clone().sub(a); eau.position.copy(a).addScaledVector(d, .5); eau.scale.y = d.length(); eau.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
      vap.regler(k === 6 && X.verse <= 0 ? .4 * X.pleine : 0); scene(); bulles.maj(dt); braise.maj(dt); vm.maj(dt); vap.maj(dt); A.boucle('labos/mijotage', k === 7 && A.v.feu ? .1 + .08 * A.v.feu : 0); return true;
    };
    scene();
  }
};
