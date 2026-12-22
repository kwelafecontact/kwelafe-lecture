/* Fiche de l'atelier « Le roulèr » · Labos péi · Kwélafé Production */
const V = 'musée de Villèle', NOTICE = 'https://www.musee-villele.re/fr/notice/2021-5-1-rouler-944a4a8f-f712-4eca-8856-c17311c764a3';
export default {
  id: 'rouler', modele: 'rouler', ouvre: 6, rayon: 10,
  vues: {
    ensemble: { nom: 'Ensemble', oeil: [-13.5, 8.2, 17], cible: [-.1, 2.6, 0], large: 1.25 },
    peau: { nom: 'La peau', oeil: [-15, 4.6, 6.6], cible: [-2.6, 2.95, 0], large: 1.05 },
    clous: { nom: 'Les clous', oeil: [-6.2, 6.6, 8.6], cible: [-2.8, 3.7, 1.2], large: 1.05 }
  },
  etapes: [
    { nom: 'La barrique', titre: 'Partir d’une barrique', duree: 5.5, texte: 'Le roulèr naît d’un tonneau. Les douelles de chêne sont bombées, serrées l’une contre l’autre, et tenues par des cercles de fer. On voit encore la bonde, le trou par où on remplissait.',
      faits: [{ t: 'Celui de Stéphane Grondin : bois de chêne, peau de bœuf et métal, 70 cm de long pour 50 cm de large.', p: 'source', s: V }, { t: 'Les barriques n’arrivent presque plus sur l’île. Les facteurs travaillent maintenant des bois locaux, comme le champac.', p: 'source', s: V }, { t: 'Le nombre de douelles (24) est un choix du modèle.', p: 'repère' }] },
    { nom: 'Ouvrir les deux bouts', titre: 'Ouvrir le tonneau', duree: 3.4, texte: 'On enlève les deux fonds. Un bout portera la peau, l’autre reste ouvert pour laisser sortir le son.',
      faits: [{ t: 'Le tonneau est tronqué à ses deux extrémités.', p: 'source', s: V }] },
    { nom: 'La peau de bœuf', titre: 'Poser la peau', vue: 'peau', duree: 3.4, texte: 'La peau de bœuf est tendue sur une ouverture et rabattue sur le bois. Ici elle a gardé son poil, avec la ligne claire du dos et quelques taches blanches.',
      faits: [{ t: 'Une seule ouverture est couverte, d’une peau de bœuf tannée.', p: 'source', s: V }, { t: 'Avant le montage, les peaux sont trempées puis grattées.', p: 'source', s: 'Philippe Morel, facteur d’instruments (Indes réunionnaises)' }, { t: 'Le rabat fait environ 9 cm ici : relevé à l’œil sur la photo.', p: 'repère' }] },
    { nom: 'Clouer', titre: 'Clouer sur deux rangs', vue: 'clous', duree: 5, texte: 'Les clous font le tour du fût sur deux rangs. Ce sont eux qui gardent la peau tendue.',
      faits: [{ t: 'La peau est cloutée sur le bois.', p: 'source', s: V }, { t: 'Deux rangs serrés : c’est ce que montre la photo du musée. Leur nombre exact n’est pas donné.', p: 'source', s: 'photo de la notice, Jacques Kuyten' }, { t: 'D’autres roulèrs ont une peau tendue par des cordes, qu’on resserre pour les accorder sans feu.', p: 'source', s: V }] },
    { nom: 'Le santyé', titre: 'Le coucher sur son santyé', duree: 3, texte: 'Le roulèr ne se tient pas debout. Il se couche sur une cale de bois, le santyé, qui l’empêche de rouler.',
      faits: [{ t: 'C’est le seul tambour de la région qui repose à l’horizontale, sur une cale nommée santyé.', p: 'source', s: V }, { t: 'La forme de cette cale est inventée pour le modèle.', p: 'repère' }] },
    { nom: 'Jouer', titre: 'Faire rouler les mains', vue: 'peau', texte: 'On s’assoit à cheval sur le fût et on frappe à mains nues. Au milieu, le son est grave. Vers le bord, il est plus clair. La jambe posée contre la peau la tend, et le son monte.', aide: 'Touche la peau : au milieu, puis vers le bord.', essai: { bouton: 'Écouter un roulement', auto: true }, reglages: [{ id: 'jambe', nom: 'Jambe contre la peau', min: 0, max: 100, val: 0, dit: v => v < 5 ? 'écartée' : v + ' %', aide: 'La peau se tend et le son devient plus aigu.' }],
      faits: [{ t: 'Il se joue à mains nues. Le musicien le chevauche et peut coller une jambe contre la peau pour changer le timbre et la hauteur.', p: 'source', s: V }, { t: 'Au 19ᵉ siècle, il pouvait être frappé avec une mailloche. Le musicien n’était alors pas assis dessus.', p: 'source', s: V }, { t: 'Le roulement proposé est un exemple simple, pas la transcription d’un maloya.', p: 'repère' }] }
  ],
  pieces: { fut: 'Le fût : des douelles de chêne et des cercles de fer.', peau: 'La peau de bœuf, avec son poil, clouée sur deux rangs.', santye: 'Le santyé : la cale qui porte le tambour couché.' },
  questions: [
    { q: 'Pourquoi « roulèr » ?', r: 'Le nom vient soit du mouvement des mains sur la peau, soit du déhanchement de la danse. Les deux explications existent.', src: 'musée de Villèle' },
    { q: 'Chauffe-t-on la peau ?', r: 'Oui, on peut la chauffer pour la tendre. C’est justement pour éviter cela que des facteurs préfèrent aujourd’hui un système de cordes.', src: 'musée de Villèle' },
    { q: 'Quel est son rôle ?', r: 'Il donne la base rythmique du maloya. Le kayamb, le pikèr et le sati jouent avec lui.', src: 'musée de Villèle ; Portail de l’esclavage' },
    { q: 'A-t-il un ancêtre ?', r: 'Il pourrait venir d’un tambour conique, le tambour vouve, aujourd’hui disparu de l’île. En Guadeloupe, le ka lui ressemble beaucoup.', src: 'musée de Villèle' }
  ],
  methode: 'Le modèle a été refait dans Blender d’après un vrai roulèr conservé à La Réunion. Les matières et les mesures viennent de sa notice. Les cercles, la bonde, le dessin de la peau et les deux rangs de clous ont été relevés sur sa photo, qui n’est pas reproduite ici.',
  sources: [{ t: 'Musée de Villèle, notice 2021.5.1', u: NOTICE, d: 'Roulèr de Stéphane Grondin : matières, mesures, fabrication, jeu (texte de Fanie Précourt).' }, { t: 'Portail de l’esclavage, héritages musicaux', u: 'https://www.portail-esclavage-reunion.fr/documentaires/memoire-de-l-esclavage/expressions-artistiques/sega-maloya-heritages-musicaux-issus-de-l-esclavage/', d: 'Le roulèr et les instruments qui l’accompagnent.' }, { t: 'Indes réunionnaises, entretien avec Philippe Morel', u: 'https://www.indereunion.net/actu/moph/intermoph.htm', d: 'Préparation des peaux : trempage, puis grattage.' }],
  corrige: ['L’ancien tambour était debout, tout droit, sans ventre : un roulèr est un tonneau bombé, couché sur une cale.', 'La peau était une galette lisse. C’est une vraie peau de bœuf, rabattue et clouée sur deux rangs.', 'L’ancien texte disait que la chauffe ne concernait que le tambour malbar. La notice du musée parle bien de chauffer la peau du roulèr.', 'Le santyé manquait. Les réglages en pourcentage, le défi et les étoiles sont retirés.'],
  valider: 'La forme du santyé, le nombre de clous et de douelles, la place exacte des mains. Un facteur ou un joueur de roulèr pourra les corriger. Les sons sont des bruitages, pas l’enregistrement de cet instrument.',
  monte(A) {
    const R0 = 2.1, X = { t: 0, auto: false, i: 0 }, M = A.membrane('peau', 0, R0); let der = 0;
    const frappe = (y, z, f) => { const d = Math.min(1, Math.hypot(y, z) / R0), h = 1 + A.v.jambe / 100 * .32, bord = d > .62; A.son(bord ? 'maloya/rouler-bord' : 'maloya/rouler-grave', { vol: (bord ? .6 : .85) * f, hauteur: h * (.96 + d * .1) }); M.frapper((bord ? .035 : .075) * f * (1 - A.v.jambe / 250), y, z); if (!X.auto) A.dire(bord ? 'Vers le bord : un son plus clair.' : 'Au milieu : le son grave du roulèr.', 1500); };
    A.surToucher = (e, t) => { if (e !== 'debut' || t.geste !== 'peau') return false; X.auto && A.surEssai(); frappe(t.local.y - 2.92, t.local.z, 1); return true; };
    A.surReglage = () => {};
    A.surEssai = () => { X.auto = !X.auto; X.t = 0; X.i = 0; document.getElementById('eJ').textContent = X.auto ? 'Arrêter' : 'Écouter un roulement'; }; A.arret = () => { X.auto = false; };
    const S = [[0, 0, 1], [2, .8, .55], [3, 0, .75], [4, -.85, .5], [5, .8, .45]];
    A.surMaj = dt => { M.maj(dt); if (X.auto) { const u = .165; der = X.t; X.t += dt; const tour = 6 * u; for (const [k, z, f] of S) { const a = Math.floor((der - k * u) / tour), b = Math.floor((X.t - k * u) / tour); if (b > a) frappe(z ? .9 : 0, z * 1.9, f); } } return false; };
  }
};
