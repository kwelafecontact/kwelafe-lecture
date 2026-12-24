/* Les animaux créés pour les autres îles (règle de KWélafé, 24 déc. 2026 : tout animal créé entre dans le Bestiaire).
 * Chaque valeur dit d'où elle vient : « source » (publiée) ou « repere » (à confirmer). Les modèles sont des copies de ceux des cartes et des lagons. */
(function (g) {
  'use strict';
  const M = 'Mayotte Hebdo, entretien avec l\'animatrice du plan national d\'actions pour le dugong', TA = 'TAAF, poster et livrets des îles Éparses', s = (n, v, src) => ({ n, v, p: 'source', src }), r = (n, v, src) => ({ n, v, p: 'repere', src });
  g.KwBestiaireIles = {
    iles: [
      { id: 'mayotte', nom: 'Mayotte', note: 'Le dugong et les poissons du lagon. Pour nager parmi eux : « Dans la peau d\'un poisson ».' },
      { id: 'madagascar', nom: 'Madagascar', note: 'La baleine à bosse de Sainte-Marie est la même que celle de La Réunion : elle est dans son Bestiaire.' },
      { id: 'eparses', nom: 'Îles Éparses', note: 'La tortue verte de la plongée est la même que celle de La Réunion : elle est dans son Bestiaire.' },
      { id: 'maurice', nom: 'Maurice', note: 'Aucun animal n\'a encore été modelé pour Maurice.' }],
    animaux: [
      { id: 'dugong', ile: 'mayotte', nom: 'Dugong', sci: 'Dugong dugon', fichier: 'dugong-adulte', gestes: [['nage', 'Nager'], ['broute', 'Brouter'], ['souffle', 'Respirer'], ['plane', 'Se laisser glisser']],
        texte: 'Il broute les herbiers du lagon, le museau au sol, et remonte respirer. Il est devenu très rare à Mayotte : si tu en croises un, reste loin et préviens le Parc naturel marin.',
        mesures: [s('Longueur', 'environ 3 m', M), s('Poids', 'environ 450 kg', M), s('Repas', '30 à 40 kg d\'herbes marines par jour', M), s('À Mayotte', 'moins de dix', 'Mayotte Hebdo, Parc naturel marin'), s('Statut', 'vulnérable ; en danger dans le sud-ouest de l\'océan Indien', 'RTBF, 31 mai 2026, d\'après l\'UICN')],
        modele: 'Modelé dans Blender d\'après des photos libres.' },
      { id: 'zebu', ile: 'madagascar', nom: 'Zébu malgache', sci: 'Bos taurus indicus', fichier: 'zebu-malgache', gestes: [['repos', 'Se tenir au pré']],
        texte: 'Sa bosse et ses cornes en lyre le font reconnaître de loin. Arrivé avec les hommes il y a très longtemps, il accompagne la vie des villages.',
        mesures: [s('Hauteur des vaches', 'environ 1,30 m', 'Guillermot, « Le zébu de Madagascar », revue du Cirad'), s('Poids', 'taureaux 350 à 400 kg, vaches 250 à 300 kg', 'Dandoy, IRD, sud-ouest malgache'), r('Couleur de la robe', 'variable ; une seule est modelée', 'à faire relire')],
        modele: 'Tiré du bœuf moka de la basse-cour, avec la bosse et les cornes en lyre.' },
      { id: 'sterne', ile: 'eparses', nom: 'Sterne fuligineuse', sci: 'Onychoprion fuscatus', fichier: 'sterne-adulte', gestes: [['pose', 'Se tenir posé'], ['marche', 'Marcher'], ['battement', 'Voler'], ['plane', 'Planer'], ['cri', 'Crier'], ['lissage', 'Lisser ses plumes']],
        texte: 'Elle niche en immenses colonies et peut voler des mois sans revenir à terre.',
        mesures: [s('Colonies', 'près de 2 millions de couples à Europa et Juan de Nova réunies', TA), r('Envergure', '0,88 m', 'guides d\'oiseaux marins')],
        modele: 'Modelé dans Blender d\'après des photos libres. Les mouvements sont calculés : repères.' },
      { id: 'fou', ile: 'eparses', nom: 'Fou à pieds rouges', sci: 'Sula sula', fichier: 'fou-adulte', gestes: [['pose', 'Se tenir posé'], ['marche', 'Marcher'], ['battement', 'Voler'], ['plane', 'Planer'], ['cri', 'Crier'], ['lissage', 'Lisser ses plumes']],
        texte: 'Il niche sur les veloutiers et plonge depuis le ciel pour attraper ses proies.',
        mesures: [s('Où', 'Europa et Tromelin', TA), s('Longueur', '71 cm (mesurée à Europa en 1964)', 'étude des oiseaux d\'Europa, 1964'), r('Envergure', '1,42 m', 'guides d\'oiseaux marins')],
        modele: 'Modelé dans Blender d\'après des photos libres. Les mouvements sont calculés : repères.' }]
  };
  if (typeof module !== 'undefined') module.exports = g.KwBestiaireIles;
})(typeof window !== 'undefined' ? window : globalThis);
