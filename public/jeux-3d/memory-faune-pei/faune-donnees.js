/* Memory faune péi : les 37 bêtes du jeu (Kwélafé Production, 9 décembre 2026).
 * Noms créoles, noms français, statuts et faits vérifiés sur le web (DEAL Réunion, faune-reunion.fr, INPN, ONF, eaureunion.fr,
 * Liste rouge de La Réunion). Les images sont celles fournies par KWélafé (illustrations naturalistes, fond détouré).
 * Aucune image n'est une photo : voir documentation/MEMORY-FAUNE-PEI.md pour les limites.
 * Chaque fait tient en une ou deux phrases courtes, ton doux, sans mot compliqué. */
(function (g) {
  'use strict';
  var STATUTS = {
    endemique: { label: 'Endémique', couleur: '#058A45', def: 'Il vit seulement à La Réunion, ou presque : nulle part ailleurs, ou seulement dans les îles voisines des Mascareignes.' },
    indigene: { label: 'Indigène', couleur: '#0B49B0', def: 'Il est arrivé tout seul, porté par les airs ou la mer, et il vit aussi ailleurs dans le monde.' },
    introduit: { label: 'Introduit', couleur: '#D51B28', def: 'Il a été amené sur l\'île par les humains.' }
  };
  var MILIEUX = {
    foret: 'Dans la forêt',
    ciel: 'En mer et sur les falaises',
    eau: 'Dans les rivières et les étangs',
    mer: 'Dans la mer et le lagon'
  };
  /* id, image, nom créole, nom français, nom savant, statut, milieu (null si pas assez net pour une question), fait */
  var L = [
    ['tuit-tuit', 'Tuit-tuit', 'Échenilleur de La Réunion', 'Lalage newtoni', 'endemique', 'foret',
      'Son nom vient de son cri. Le mâle est gris cendré dessus et blanc crème dessous. Les rats et les chats le menacent.'],
    ['tec-tec', 'Tec-tec', 'Tarier de La Réunion', 'Saxicola tectes', 'endemique', 'foret',
      'Curieux, il accompagne souvent les randonneurs sur les sentiers de montagne. C\'est un symbole des bêtes de l\'île.'],
    ['zoizo-vert', 'Zoizo vert', 'Oiseau-lunettes vert', 'Zosterops olivaceus', 'endemique', 'foret',
      'Un petit cercle blanc entoure son œil, comme des lunettes. C\'est une espèce protégée.'],
    ['zoizo-blan', 'Zoizo blan', 'Oiseau-lunettes gris (oiseau blanc)', 'Zosterops borbonicus', 'endemique', null,
      'Cousin de l\'oiseau-lunettes vert, on l\'appelle aussi oiseau blanc. Il est protégé.'],
    ['merl-pei', 'Merl péi', 'Bulbul de La Réunion', 'Hypsipetes borbonicus', 'endemique', 'foret',
      'Il mange des fruits et des insectes, et son chant est très mélodieux. Il vit dans la forêt.'],
    ['zoizo-vierge', 'Zoizo la vierge', 'Tchitrec de Bourbon', 'Terpsiphone bourbonnensis', 'endemique', 'foret',
      'Le mâle a une longue queue et un anneau bleu autour de l\'œil. C\'est une espèce protégée.'],
    ['papangue-male', 'Papangue (mâle)', 'Busard de Maillard', 'Circus maillardi', 'endemique', null,
      'C\'est le seul rapace qui niche à La Réunion. Il chasse en volant très bas au-dessus de la végétation.'],
    ['papangue-femelle', 'Papangue (femelle)', 'Busard de Maillard', 'Circus maillardi', 'endemique', null,
      'Chez le papangue, la femelle est plus brune que le mâle, qui est plus gris.'],
    ['paille-en-queue', 'Paille-en-queue', 'Phaéton à brins blancs', 'Phaethon lepturus', 'indigene', 'ciel',
      'Deux longs brins blancs prolongent sa queue. C\'est la mascotte de Kwélafé !'],
    ['taille-vent', 'Taille-vent', 'Pétrel de Barau', 'Pterodroma baraui', 'endemique', 'ciel',
      'Oiseau de mer protégé, il niche dans les montagnes de l\'île. Les lumières de la ville peuvent le perdre.'],
    ['timize', 'Timize', 'Pétrel noir de Bourbon', 'Pseudobulweria aterrima', 'endemique', 'ciel',
      'C\'est l\'un des oiseaux de mer les plus rares du monde, et on le connaît encore très peu.'],
    ['hirondelle', 'Hirondelle', 'Hirondelle de Bourbon', 'Phedina borbonica', 'indigene', null,
      'Elle attrape des insectes en plein vol. Elle est protégée à La Réunion.'],
    ['puffin', 'Ti fouquet', 'Puffin tropical (de Baillon)', 'Puffinus bailloni', 'indigene', 'ciel',
      'Oiseau de mer protégé, aussi appelé petit fouquet ou fouquet blanc.'],
    ['bulbul-orphee', 'Merl Moris', 'Bulbul orphée', 'Pycnonotus jocosus', 'introduit', null,
      'Venu d\'Asie, il a été introduit à La Réunion en 1972. Il devient envahissant et fait de la concurrence au merl péi.'],
    ['martin', 'Martin', 'Martin triste', 'Acridotheres tristis', 'introduit', null,
      'Il a été amené à La Réunion en 1755, depuis la côte de Coromandel, en Inde.'],
    ['cardinal', 'Cardinal', 'Foudi de Madagascar', 'Foudia madagascariensis', 'introduit', null,
      'Venu de Madagascar, le mâle devient rouge vif à la saison des amours.'],
    ['moineau', 'Moineau', 'Moineau domestique', 'Passer domesticus', 'introduit', null,
      'Il vit près des maisons et mange surtout des graines.'],
    ['tisserin', 'Bellier', 'Tisserin gendarme', 'Ploceus cucullatus', 'introduit', null,
      'Le mâle tisse un nid en forme de boule, suspendu à une branche.'],
    ['geopelie', 'Tourterel péi', 'Géopélie zébrée', 'Geopelia striata', 'introduit', null,
      'Son plumage est zébré. On l\'appelle tourterelle péi, mais elle est venue d\'Asie.'],
    ['tourterelle', 'Tourterelle malgache', 'Tourterelle malgache', 'Nesoenas picturatus', 'indigene', null,
      'On la trouve aussi à Madagascar, à Maurice et aux Comores. Elle est protégée.'],
    ['poule-eau', 'Pul d\'o', 'Gallinule poule-d\'eau', 'Gallinula chloropus', 'indigene', 'eau',
      'Au bord des étangs et des rivières, on la reconnaît à son bec rouge et jaune. Elle est protégée.'],
    ['butor', 'Butor', 'Héron strié', 'Butorides striata', 'indigene', 'eau',
      'Petit héron discret qui guette les poissons au bord de l\'eau. On l\'appelle butor à La Réunion.'],
    ['chevrette', 'Chevrette', 'Crevette d\'eau douce', 'Macrobrachium australe', 'indigene', 'eau',
      'Les rivières de La Réunion abritent onze espèces de crustacés d\'eau douce.'],
    ['anguille', 'Z\'anguille', 'Anguille marbrée', 'Anguilla marmorata', 'indigene', 'eau',
      'Elle n\'est pas un serpent, c\'est un poisson ! Elle peut ramper sur la terre pour rejoindre une autre mare.'],
    ['cabot', 'Cabot bouche ronde', 'Cabot bouche ronde', 'Sicyopterus lagocephalus', 'indigene', 'eau',
      'Grâce à sa ventouse, il remonte des cascades de plus de 20 mètres. Ses petits sont les bichiques.'],
    ['dauphin', 'Dauphin tacheté', 'Dauphin tacheté pantropical', 'Stenella attenuata', 'indigene', 'mer',
      'Il fréquente plutôt le large. Les dauphins sont protégés par la loi.'],
    ['tortue-imbriquee', 'Tortue imbriquée', 'Tortue imbriquée', 'Eretmochelys imbricata', 'indigene', 'mer',
      'Avec la tortue verte, c\'est l\'une des deux tortues de mer qui visitent régulièrement nos côtes. Elle est protégée.'],
    ['tortue-franche', 'Tortue franche', 'Tortue verte', 'Chelonia mydas', 'indigene', 'mer',
      'Elle mange des algues rouges qu\'elle broute sur les fonds, jusqu\'à 30 mètres de profondeur.'],
    ['requin', 'Requin bouledogue', 'Requin bouledogue', 'Carcharhinus leucas', 'indigene', null,
      'Il peut vivre en eau salée comme en eau douce. On se baigne dans le lagon ou dans les zones surveillées.'],
    ['poulpe', 'Poulpe', 'Poulpe', null, 'indigene', 'mer',
      'Il change de couleur pour se cacher dans les trous de la roche.'],
    ['murene', 'Murène', 'Murène', null, 'indigene', 'mer',
      'Elle se cache dans les trous du récif. Si elle ouvre la bouche, c\'est pour respirer.'],
    ['perroquet', 'Poisson-perroquet', 'Poisson-perroquet', null, 'indigene', 'mer',
      'Il croque le corail avec son bec et fabrique du sable fin.'],
    ['oursin', 'Oursin crayon', 'Oursin crayon', 'Heterocentrotus mamillatus', 'indigene', 'mer',
      'Ses gros piquants ressemblent à des crayons.'],
    ['tangue', 'Tang', 'Tangue (tenrec)', 'Tenrec ecaudatus', 'introduit', null,
      'Venu de Madagascar, c\'est un petit mammifère couvert de piquants.'],
    ['lezard-vert', 'Lézard vert', 'Gecko vert de Bourbon', 'Phelsuma borbonica', 'endemique', 'foret',
      'Ce gecko du jour vit seulement à La Réunion. Il est en danger, il faut protéger les forêts.'],
    ['cameleon', 'Caméléon', 'Caméléon panthère', 'Furcifer pardalis', 'introduit', null,
      'Venu de Madagascar, il change de couleur et ses deux yeux bougent chacun de leur côté.'],
    ['cerf', 'Cerf rusa', 'Cerf de Java', 'Rusa timorensis', 'introduit', null,
      'Il a été introduit à La Réunion. Son nom de famille est cerf rusa.']
  ];
  var FAUNE = L.map(function (r) { return { id: r[0], img: 'img/' + r[0] + '.webp', cr: r[1], fr: r[2], lat: r[3], st: r[4], mi: r[5], fait: r[6] }; });
  /* les cinq saisons de 30 niveaux : une bande de bêtes par saison, les autres arrivent en renfort */
  var SAISONS = [
    { nom: 'La forêt des Hauts', court: 'Forêt', fond: ['#1f7a4d', '#0b3b2a'], bete: ['tuit-tuit', 'tec-tec', 'zoizo-vert', 'zoizo-blan', 'merl-pei', 'zoizo-vierge', 'lezard-vert', 'papangue-male', 'papangue-femelle'] },
    { nom: 'Le ciel et les falaises', court: 'Ciel', fond: ['#3b8fd0', '#12406e'], bete: ['paille-en-queue', 'taille-vent', 'timize', 'hirondelle', 'puffin', 'tourterelle', 'papangue-male', 'papangue-femelle'] },
    { nom: 'Rivières et étangs', court: 'Eau douce', fond: ['#1d9a8e', '#0b4549'], bete: ['poule-eau', 'butor', 'chevrette', 'anguille', 'cabot', 'requin', 'tourterelle'] },
    { nom: 'Le lagon et le large', court: 'Lagon', fond: ['#1778c9', '#082c63'], bete: ['dauphin', 'tortue-imbriquee', 'tortue-franche', 'requin', 'poulpe', 'murene', 'perroquet', 'oursin'] },
    { nom: 'Les venus d\'ailleurs', court: 'Venus d\'ailleurs', fond: ['#c2762a', '#4a2a10'], bete: ['bulbul-orphee', 'martin', 'cardinal', 'moineau', 'tisserin', 'geopelie', 'tangue', 'cameleon', 'cerf'] }
  ];
  g.FAUNE = FAUNE;
  g.FAUNE_STATUTS = STATUTS;
  g.FAUNE_MILIEUX = MILIEUX;
  g.FAUNE_SAISONS = SAISONS;
  if (typeof module === 'object' && module.exports) module.exports = { FAUNE: FAUNE, STATUTS: STATUTS, MILIEUX: MILIEUX, SAISONS: SAISONS };
})(typeof window !== 'undefined' ? window : globalThis);
