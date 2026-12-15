/*!
 * KwFX Bibliothèque de flore  v1.1 « Herbier péi » : les plantes de La Réunion, leurs milieux et ce qu'il faut respecter pour les reproduire fidèlement
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Marcher sur l'île » (6 décembre 2026). C'est la MÉMOIRE botanique du moteur : pour chaque plante, une fiche
 * (statut, milieu, altitude, traits visibles, sources, détails encore à vérifier) et, quand elle existe, la recette 3D de kwelafe-fx-flore3d.js.
 * Elle choisit les espèces qui poussent à une altitude donnée et dit honnêtement ce que le moteur sait déjà fabriquer et ce qui manque.
 *
 *   <script src="../commun/kwelafe-fx-flore-biblio.js"></script>          (seul : ne dépend de rien ; flore3d est facultatif)
 *   KwFX_FLORE_BIBLIO.fiche('tamarin-des-hauts')                         // la fiche complète
 *   KwFX_FLORE_BIBLIO.liste({ statut: 'endemique', avantColonisation: true })
 *   KwFX_FLORE_BIBLIO.formationA(1500, { sousLeVent: false })            // quelle formation végétale à cette altitude
 *   KwFX_FLORE_BIBLIO.especesPour({ alt: 1500, sousLeVent: false })      // [{ id, poids, recette, fidelite }] : qui pousse ici, avec quelle probabilité
 *   KwFX_FLORE_BIBLIO.couverture()                                       // recettes 3D existantes, approchées, manquantes (la liste de travail)
 *   KwFX_FLORE_BIBLIO.instancier(flore, THREE, ['palmiste','latanier'], { variantes: 2, echelle: 0.001 })
 *        // fabrique avec flore3d des morceaux prêts pour des InstancedMesh : { palmiste: [ [ {geometry, material}, ... ], ... ] }
 *   KwFX_FLORE_BIBLIO.avantDeCreer('boiscouleurs')                       // photos à chercher et détails à vérifier AVANT de fabriquer
 *
 * Honnêteté : chaque fiche porte `certitude` ('source' = lu dans une source citée, 'general' = connaissance botanique courante, à confirmer par photo)
 * et `aVerifier`. `fidelite` (0 à 1) dit à quel point la recette 3D ressemble à la vraie plante ; 0 = aucune recette, on ne triche pas.
 * Les noms créoles suivent l'usage courant ; la graphie de l'Académie de La Réunion reste à confirmer pour chaque nom avant publication dans un livre.
 */
(function (global) {
  'use strict';

  var SOURCES = [
    { id: 'dep-hauts', titre: 'Département de La Réunion, ENS : forêt de bois de couleurs des Hauts et végétations de haute altitude', url: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_foret_hauts.pdf' },
    { id: 'dep-tamarinaie', titre: 'Département de La Réunion, ENS : la tamarinaie (tamarin des Hauts)', url: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/Parution-presse_ENS_tamarinaie.pdf' },
    { id: 'dep-semi-seche', titre: 'Département de La Réunion, ENS : la forêt semi-sèche (200 à 750 m)', url: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_foret_semi-seche.pdf' },
    { id: 'dep-bas', titre: 'Département de La Réunion, ENS : la forêt de bois de couleurs des bas', url: 'https://www.departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_bois_couleur_bas.pdf' },
    { id: 'dep-altitude', titre: 'Département de La Réunion, ENS : la végétation de haute altitude (dès 1700 m)', url: 'https://departement974.fr/nature/wp-content/uploads/2016/06/parution-presse_ENS_veg-hte-altitude.pdf' },
    { id: 'pn-passeport', titre: 'Parc national de La Réunion : passeport des milieux naturels', url: 'https://reunion-parcnational.fr/sites/reunion-parcnational.fr/files/2025-03/SENTIE%20FAH%27AME%20-%20Passeport-numerique-scolaire.pdf' },
    { id: 'pn-palettes', titre: 'Parc national : palettes végétales indigènes selon les zones bioclimatiques (d\'après DAUPI, CBNM)', url: 'https://www.reunion-parcnational.fr/sites/reunion-parcnational.fr/files/2024-02/LIVRAISON_PN_PALETTES_VEGETALES_A4_200224-VF-avec%20compression.pdf' },
    { id: 'pui-natives', titre: 'Plantes natives de La Réunion (PUI), extrait : étagement des milieux et formations', url: 'https://pui.univ-reunion.fr/fileadmin/Fichiers/PUI/Ouvrages/Plantes_natives/Plantes-natives-Extrait.pdf' },
    { id: 'cirad-bft', titre: 'Bois et Forêts des Tropiques n° 229 (1991) : les principales formations végétales de La Réunion', url: 'https://revues.cirad.fr/index.php/BFT/article/view/19690/38179' },
    { id: 'techno-tamarin', titre: 'Tamarin des Hauts (Acacia heterophylla) : fiche', url: 'https://www.techno-science.net/fr/definitions/tamarin-des-hauts' },
    { id: 'techno-endemique', titre: 'Flore endémique de La Réunion : liste', url: 'https://www.techno-science.net/fr/definitions/flore-endemique-de-la-reunion' },
    { id: 'inpn-humide', titre: 'INPN, ZNIEFF Béloni : forêt indigène humide (grands arbres)', url: 'https://inpn.mnhn.fr/docs/ZNIEFF/znieffpdf/040030162.pdf' },
    { id: 'inpn-habitats', titre: 'INPN, ZNIEFF : habitats (forêt hygrophile 0-400 m, 400-900 m au vent ; fourrés à Pandanus montanus ; Erica reunionensis)', url: 'https://inpn.mnhn.fr/docs/ZNIEFF/znieffpdf/040030063.pdf' },
    { id: 'cbnm-littoral', titre: 'CBNM : végétations des plages (sable corallien, basaltique, mixte ; fourré à Scaevola taccada)', url: 'https://inpn.mnhn.fr/docs-web/docs/download/394700' },
    { id: 'ofb-nez-de-boeuf', titre: 'OFB : renaissance de la forêt de nuages du Nez de Bœuf (petit tamarin des Hauts)', url: 'https://ofb.gouv.fr/renaissance-de-la-foret-de-nuages-du-nez-de-boeuf' },
    { id: 'cirad-arbo-run', titre: 'CIRAD, Arbo-Run : arbres et arbustes indigènes de la forêt réunionnaise (183 espèces)', url: 'https://agritrop.cirad.fr/538605/1/Arbo-Run%20V1.pdf' }
  ];

  /* ============================================================ les formations végétales (étages) */
  // alt : [min, max] en mètres. composition : espèces et poids (la somme n'a pas besoin de faire 1).
  var FORMATIONS = {
    littoral: { nom: 'Végétation littorale', alt: [0, 30], composition: [['scaevola', 3], ['latanier-rouge', 2], ['benjoin', 1]], sol: ['sable-noir', 'sable-corallien'], sources: ['cbnm-littoral', 'pui-natives'], note: 'Fourrés à Scaevola taccada sur sable corallien ou mixte ; arbres sur sable basaltique.' },
    'semi-seche': { nom: 'Forêt semi-sèche et savane à lataniers et benjoins', alt: [30, 750], sousLeVent: true, composition: [['latanier-rouge', 3], ['benjoin', 2], ['bois-de-nefles', 2], ['bois-de-pintade', 1], ['bois-de-rongue', 1], ['bois-de-quivi', 1], ['bois-de-prune-rat', 1]], sol: ['sol-rouge', 'herbe'], sources: ['dep-semi-seche', 'pn-palettes', 'pui-natives'], note: 'S\'étale de 200 à 750 m sous le vent (ouest), une des forêts d\'origine les plus menacées ; savane xérophile à lataniers et benjoins plus bas.' },
    'hygrophile-basse': { nom: 'Forêt hygrophile de basse altitude (au vent)', alt: [0, 400], sousLeVent: false, composition: [['grand-natte', 3], ['bois-blanc', 1], ['bois-de-rempart', 1], ['palmiste-rouge', 2], ['fanjan', 1]], sol: ['humus', 'sol-rouge'], sources: ['dep-bas', 'inpn-habitats', 'pui-natives'], note: 'Forêt de bois de couleurs des bas : plus de 40 espèces d\'arbres (grand natte, bois de rempart, bois de fer bâtard, bois blanc).' },
    'hygrophile-moyenne': { nom: 'Forêt hygrophile de moyenne altitude (au vent)', alt: [400, 900], sousLeVent: false, composition: [['grand-natte', 2], ['agarista', 2], ['labourdonnaisia', 2], ['palmiste-rouge', 3], ['fanjan', 2], ['fanjan-male', 1]], sol: ['humus'], sources: ['inpn-habitats', 'inpn-humide', 'pui-natives'], note: 'Grands arbres (Agarista salicifolia, Labourdonnaisia calophylloides, grand natte) dans les secteurs humides.' },
    'bois-de-couleurs': { nom: 'Forêt de bois de couleurs des Hauts', alt: [900, 1900], composition: [['bois-de-couleurs-des-hauts', 4], ['mahot', 2], ['palmiste-des-hauts', 2], ['fanjan', 2], ['fanjan-male', 1], ['tamarin-des-hauts', 1], ['calumet', 1]], sol: ['humus'], sources: ['dep-hauts', 'pn-passeport'], note: 'Forêt primaire la mieux conservée et la plus étendue ; climat frais et pluvieux ; épiphytes comme les barbes de Saint-Antoine.', certitude: 'approx' },
    tamarinaie: { nom: 'Forêt de tamarins des Hauts', alt: [1200, 2200], sousLeVent: true, composition: [['tamarin-des-hauts', 6], ['bois-de-couleurs-des-hauts', 1], ['petit-tamarin-des-hauts', 1]], sol: ['herbe', 'humus'], sources: ['techno-tamarin', 'dep-tamarinaie', 'pn-passeport'], note: 'Côté abrité de l\'alizé ; très défrichée par le passé pour le bois et le charbon.' },
    'fourre-pandanus': { nom: 'Fourrés hyperhumides à vacoas des Hauts', alt: [900, 1700], sousLeVent: false, composition: [['vacoa-des-hauts', 4], ['palmiste-des-hauts', 2], ['fanjan', 2], ['bois-de-couleurs-des-hauts', 1]], sol: ['humus'], sources: ['inpn-habitats', 'cirad-bft', 'dep-hauts'], note: 'Formations basses dominées par les Pandanus et les palmistes (Plaine des Palmistes).', certitude: 'approx' },
    altimontain: { nom: 'Végétation altimontaine (landes éricoïdes)', alt: [1700, 3100], composition: [['branle-vert', 4], ['branle-filao', 2], ['branle-blanc', 2], ['ambaville-blanc', 2], ['petit-tamarin-des-hauts', 2]], sol: ['lapilli', 'basalte'], sources: ['dep-altitude', 'pn-passeport', 'dep-hauts'], note: 'Landes rabougries dominées par les brandes et les ambavilles ; plantes près du sol aux feuilles adaptées à l\'humidité de l\'air ; pelouses altimontaines très menacées.' }
  };

  /* ============================================================ les fiches */
  // statut : endemique (La Réunion), endemique-mascareignes, indigene, introduit. recette : id de kwelafe-fx-flore3d.js ou null. fidelite : 0 à 1.
  function F(o) { o.avantColonisation = o.statut !== 'introduit'; o.certitude = o.certitude || 'source'; o.aVerifier = o.aVerifier || []; o.recette = o.recette || null; o.fidelite = o.recette ? (o.fidelite == null ? .6 : o.fidelite) : 0; return o; }
  var FICHES = [
    F({ id: 'tamarin-des-hauts', nom: 'Tamarin des Hauts', latin: 'Acacia heterophylla', famille: 'Fabaceae', statut: 'endemique', formation: 'tamarinaie', alt: [1200, 2200], recette: 'tamarin', fidelite: .65,
      traits: ['arbre emblématique de l\'île', 'deux types de feuilles : jeunes feuilles découpées, feuilles adultes fines et longues (phyllodes)', 'feuillage bleuté', 'tronc noueux, court, à écorce épaisse', 'bois dur et foncé, aubier très clair', 'ne pas le confondre avec le tamarin pays (fruits) ni le tamarin de l\'Inde (exotique envahissant)'],
      sources: ['techno-tamarin', 'dep-tamarinaie'], aVerifier: ['couleur exacte du feuillage selon la saison', 'forme du houppier d\'un arbre isolé en pâturage', 'écorce (photos de rhytidome adulte)'] }),
    F({ id: 'petit-tamarin-des-hauts', nom: 'Petit tamarin des Hauts', latin: 'Sophora denudata', famille: 'Fabaceae', statut: 'endemique', formation: 'altimontain', alt: [1700, 2800], hauteur: null,
      traits: ['endémique, unique en son genre', 'arbre de petite taille adapté aux conditions rigoureuses des hautes altitudes'], sources: ['ofb-nez-de-boeuf', 'pn-passeport', 'techno-tamarin'], aVerifier: ['port exact', 'feuilles', 'fleurs', 'photos de référence à chercher'] }),
    F({ id: 'bois-de-couleurs-des-hauts', nom: 'Bois de couleurs des Hauts (tan rouge)', latin: 'Weinmannia tinctoria', famille: 'Cunoniaceae', statut: 'endemique-mascareignes', formation: 'bois-de-couleurs', alt: [900, 1900], recette: 'boiscouleurs', fidelite: .55,
      traits: ['arbre de la forêt primaire de bois de couleurs des Hauts', 'espèce citée sous le nom de tan rouge dans la flore des Hauts'], certitude: 'general', sources: ['dep-hauts', 'techno-endemique'], aVerifier: ['la forêt « bois de couleurs » regroupe plusieurs espèces : ne pas la réduire à un seul arbre', 'feuilles et écorce', 'photos de référence'] }),
    F({ id: 'mahot', recette: 'mahot', fidelite: 0.4, nom: 'Mahots (blanc et rouge)', latin: 'Dombeya spp.', famille: 'Malvaceae', statut: 'endemique', formation: 'bois-de-couleurs', alt: [900, 1900],
      traits: ['arbres présents uniquement dans ces forêts pour certains mahots (le blanc et le rouge)'], sources: ['pn-passeport', 'dep-hauts', 'cirad-bft'], aVerifier: ['espèces exactes', 'fleurs', 'photos'] }),
    F({ id: 'calumet', recette: 'calumet', fidelite: 0.45, nom: 'Calumet', latin: 'Nastus borbonicus', famille: 'Poaceae', statut: 'endemique', formation: 'bois-de-couleurs', alt: [1000, 1900],
      traits: ['bambou endémique de la forêt de montagne'], certitude: 'general', sources: ['pn-passeport'], aVerifier: ['port', 'hauteur', 'photos'] }),
    F({ id: 'fanjan', nom: 'Fanjan', latin: 'Cyathea glauca', famille: 'Cyatheaceae', statut: 'endemique', formation: 'hygrophile-moyenne', alt: [300, 1900], recette: 'fanjan', fidelite: .6,
      traits: ['fougère arborescente du sous-bois humide'], certitude: 'general', sources: ['dep-hauts'], aVerifier: ['teinte des frondes', 'fût et écailles', 'photos'] }),
    F({ id: 'fanjan-male', nom: 'Fanjan mâle', latin: 'Alsophila borbonica', famille: 'Cyatheaceae', statut: 'endemique-mascareignes', formation: 'hygrophile-moyenne', alt: [300, 1900], recette: 'fanjanmale', fidelite: .55,
      traits: ['fougère arborescente plus petite'], certitude: 'general', sources: ['dep-hauts'], aVerifier: ['différences visibles avec le fanjan', 'photos'] }),
    F({ id: 'palmiste-rouge', nom: 'Palmiste rouge', latin: 'Acanthophoenix rubra', famille: 'Arecaceae', statut: 'endemique-mascareignes', formation: 'hygrophile-moyenne', alt: [200, 1100], recette: 'palmiste', fidelite: .65,
      traits: ['palmier endémique des Mascareignes', 'son cœur (chou) se mange mais le couper tue l\'arbre : espèce menacée'], certitude: 'general', sources: ['pn-passeport', 'inpn-habitats'], aVerifier: ['couleur de la gaine foliaire', 'épines du jeune palmier', 'photos'] }),
    F({ id: 'palmiste-des-hauts', nom: 'Palmiste des Hauts', latin: null, famille: 'Arecaceae', statut: 'endemique', formation: 'bois-de-couleurs', alt: [900, 1900], recette: 'palmiste', fidelite: .35,
      traits: ['palmier de la forêt de bois de couleurs des Hauts'], sources: ['dep-hauts'], aVerifier: ['espèce exacte', 'taille', 'photos'] }),
    F({ id: 'latanier-rouge', nom: 'Latanier rouge', latin: 'Latania lontaroides', famille: 'Arecaceae', statut: 'endemique', formation: 'semi-seche', alt: [0, 650], recette: 'latanier', fidelite: .65,
      traits: ['palmier en éventail endémique de La Réunion', 'caractéristique de la savane xérophile à lataniers et benjoins', 'ses grandes feuilles couvrent un abri'], certitude: 'general', sources: ['pui-natives', 'pn-palettes'], aVerifier: ['teinte rouge du pétiole', 'taille du feuillage', 'photos'] }),
    F({ id: 'benjoin', recette: 'benjoin', fidelite: 0.45, nom: 'Benjoin', latin: 'Terminalia bentzoë', famille: 'Combretaceae', statut: 'endemique-mascareignes', formation: 'semi-seche', alt: [0, 700],
      traits: ['arbre de la savane xérophile, associé aux lataniers'], certitude: 'general', sources: ['pui-natives'], aVerifier: ['port', 'feuillage', 'photos'] }),
    F({ id: 'vacoa-des-hauts', nom: 'Vacoa des Hauts', latin: 'Pandanus montanus', famille: 'Pandanaceae', statut: 'endemique', formation: 'fourre-pandanus', alt: [900, 1700], recette: 'vacoa', fidelite: .4,
      traits: ['dominant des fourrés hyperhumides bas, avec les palmistes', 'la recette 3D actuelle est celle de Pandanus utilis (origine incertaine) : elle ne reproduit pas exactement le vacoa des Hauts'], sources: ['inpn-habitats', 'cirad-bft'], aVerifier: ['port du Pandanus montanus', 'racines aériennes', 'photos de la Plaine des Palmistes'] }),
    F({ id: 'branle-vert', recette: 'branle', fidelite: 0.45, nom: 'Branle vert', latin: 'Erica reunionensis', famille: 'Ericaceae', statut: 'endemique', formation: 'altimontain', alt: [1500, 3000],
      traits: ['bruyère endémique, plante de la lande éricoïde d\'altitude', 'forme des fourrés de montagne, parfois sur crête (avoune)'], sources: ['techno-endemique', 'pn-passeport', 'inpn-habitats'], aVerifier: ['hauteur', 'couleur des fleurs', 'photos'] }),
    F({ id: 'branle-filao', recette: 'branle', fidelite: 0.35, note3d: 'recette partagée avec le branle vert', nom: 'Branle filao', latin: 'Erica arborescens', famille: 'Ericaceae', statut: 'indigene', formation: 'altimontain', alt: [1500, 3000],
      traits: ['bruyère arborescente de la lande d\'altitude'], sources: ['techno-endemique', 'dep-altitude'], aVerifier: ['statut exact (endémique ou indigène)', 'photos'] }),
    F({ id: 'branle-blanc', recette: 'branle', fidelite: 0.3, note3d: 'recette partagée avec le branle vert', nom: 'Branle blanc', latin: null, famille: null, statut: 'endemique', formation: 'altimontain', alt: [1700, 3000],
      traits: ['arbuste de la végétation altimontaine'], sources: ['dep-altitude'], aVerifier: ['espèce exacte', 'photos'] }),
    F({ id: 'ambaville-blanc', recette: 'ambaville', fidelite: 0.35, nom: 'Ambaville blanc', latin: null, famille: 'Asteraceae', statut: 'endemique', formation: 'altimontain', alt: [1700, 3000],
      traits: ['arbuste de la lande rabougrie d\'altitude, avec les brandes'], sources: ['dep-altitude', 'dep-hauts'], certitude: 'general', aVerifier: ['espèce exacte', 'feuilles', 'photos'] }),
    F({ id: 'grand-natte', recette: 'grandnatte', fidelite: 0.35, nom: 'Grand natte', latin: 'Mimusops balata', famille: 'Sapotaceae', statut: 'endemique-mascareignes', formation: 'hygrophile-basse', alt: [0, 900],
      traits: ['grand arbre des forêts humides de basse et moyenne altitude'], sources: ['dep-bas', 'inpn-humide', 'pui-natives'], aVerifier: ['port', 'écorce', 'fruits', 'photos'] }),
    F({ id: 'bois-blanc', recette: 'boisblanc', fidelite: 0.3, note3d: 'forme claire générique : espèce exacte inconnue', nom: 'Bois blanc', latin: null, famille: null, statut: 'endemique', formation: 'hygrophile-basse', alt: [0, 600],
      traits: ['arbre de la forêt de bois de couleurs des bas'], sources: ['dep-bas'], aVerifier: ['espèce exacte', 'photos'] }),
    F({ id: 'bois-de-rempart', recette: 'boisblanc', fidelite: 0.25, note3d: 'recette partagée avec le bois blanc', nom: 'Bois de rempart', latin: null, famille: null, statut: 'endemique', formation: 'hygrophile-basse', alt: [0, 600],
      traits: ['arbre de la forêt de bois de couleurs des bas'], sources: ['dep-bas'], aVerifier: ['espèce exacte', 'photos'] }),
    F({ id: 'agarista', recette: 'agarista', fidelite: 0.4, nom: 'Agarista', latin: 'Agarista salicifolia', famille: 'Ericaceae', statut: 'indigene', formation: 'hygrophile-moyenne', alt: [400, 1900],
      traits: ['grand arbre des forêts indigènes humides'], sources: ['inpn-humide'], aVerifier: ['nom créole', 'feuilles', 'photos'] }),
    F({ id: 'labourdonnaisia', recette: 'grandnatte', fidelite: 0.25, note3d: 'recette partagée avec le grand natte (autre sapotacée de grande taille)', nom: 'Labourdonnaisia', latin: 'Labourdonnaisia calophylloides', famille: 'Sapotaceae', statut: 'endemique-mascareignes', formation: 'hygrophile-moyenne', alt: [0, 900],
      traits: ['grand arbre des forêts indigènes humides'], sources: ['inpn-humide'], aVerifier: ['nom créole', 'feuilles', 'photos'] }),
    F({ id: 'bois-de-nefles', recette: 'boisdenefles', fidelite: 0.45, nom: 'Bois de nèfles', latin: 'Eugenia buxifolia', famille: 'Myrtaceae', statut: 'endemique', formation: 'semi-seche', alt: [30, 750],
      traits: ['espèce de la forêt semi-sèche (dryade)'], sources: ['pn-palettes'], aVerifier: ['feuilles', 'écorce', 'photos'] }),
    F({ id: 'bois-de-pintade', recette: 'boisdenefles', fidelite: 0.25, note3d: 'recette partagée avec le bois de nèfles', nom: 'Bois de pintade', latin: 'Coptosperma borbonica', famille: 'Rubiaceae', statut: 'endemique', formation: 'semi-seche', alt: [30, 750],
      traits: ['espèce pionnière de la forêt semi-sèche'], sources: ['pn-palettes'], aVerifier: ['port', 'photos'] }),
    F({ id: 'bois-de-prune-rat', recette: 'boisdenefles', fidelite: 0.25, note3d: 'recette partagée avec le bois de nèfles', nom: 'Bois de prune rat', latin: 'Myonima obovata', famille: 'Rubiaceae', statut: 'endemique', formation: 'semi-seche', alt: [30, 750],
      traits: ['espèce post-pionnière de la forêt semi-sèche'], sources: ['pn-palettes'], aVerifier: ['port', 'photos'] }),
    F({ id: 'bois-de-quivi', recette: 'boisdenefles', fidelite: 0.25, note3d: 'recette partagée avec le bois de nèfles', nom: 'Bois de quivi', latin: 'Turraea thouarsiana', famille: 'Meliaceae', statut: 'indigene', formation: 'semi-seche', alt: [30, 750],
      traits: ['espèce nomade pionnière de la forêt semi-sèche'], sources: ['pn-palettes'], aVerifier: ['statut exact', 'port', 'photos'] }),
    F({ id: 'bois-de-rongue', recette: 'boisdenefles', fidelite: 0.25, note3d: 'recette partagée avec le bois de nèfles', nom: 'Bois de rongue', latin: 'Erythroxylum laurifolium', famille: 'Erythroxylaceae', statut: 'endemique-mascareignes', formation: 'semi-seche', alt: [30, 750],
      traits: ['espèce forestière de la forêt semi-sèche'], sources: ['pn-palettes'], aVerifier: ['statut exact', 'port', 'photos'] }),
    F({ id: 'scaevola', recette: 'scaevola', fidelite: 0.5, nom: 'Veloutier (Scaevola)', latin: 'Scaevola taccada', famille: 'Goodeniaceae', statut: 'indigene', formation: 'littoral', alt: [0, 20],
      traits: ['fourré subhalophile des plages de sable corallien'], certitude: 'general', sources: ['cbnm-littoral'], aVerifier: ['nom créole usuel', 'feuilles charnues', 'photos'] }),
    F({ id: 'nid-d-oiseau', nom: 'Fougère nid d\'oiseau', latin: 'Asplenium nidus', famille: 'Aspleniaceae', statut: 'indigene', formation: 'hygrophile-moyenne', alt: [0, 1200], recette: 'nidoiseau', fidelite: .6,
      traits: ['fougère épiphyte en rosette', 'les épiphytes poussent sur d\'autres arbres sans les parasiter'], certitude: 'general', sources: ['dep-hauts'], aVerifier: ['photos'] }),
    F({ id: 'faham', nom: 'Faham', latin: 'Jumellea fragrans', famille: 'Orchidaceae', statut: 'endemique-mascareignes', formation: 'bois-de-couleurs', alt: [400, 1600], recette: 'faham', fidelite: .5,
      traits: ['orchidée épiphyte'], certitude: 'general', sources: ['dep-hauts'], aVerifier: ['photos'] }),
    F({ id: 'petite-comete', nom: 'Petite comète', latin: 'Angraecum eburneum', famille: 'Orchidaceae', statut: 'indigene', formation: 'hygrophile-basse', alt: [0, 800], recette: 'angraecum', fidelite: .5,
      traits: ['orchidée épiphyte à grandes fleurs blanc ivoire'], certitude: 'general', sources: ['dep-hauts'], aVerifier: ['photos'] }),
    // introduits : à ne JAMAIS poser dans un monde d'avant la colonisation (1646-1663)
    F({ id: 'letchi', nom: 'Letchi', latin: 'Litchi chinensis', famille: 'Sapindaceae', statut: 'introduit', formation: null, alt: [0, 700], recette: 'letchi', fidelite: .85, traits: ['introduit : absent de l\'île avant la colonisation'], sources: [] }),
    F({ id: 'manguier', nom: 'Manguier', latin: 'Mangifera indica', famille: 'Anacardiaceae', statut: 'introduit', formation: null, alt: [0, 600], recette: 'manguier', fidelite: .8, traits: ['introduit'], sources: [] }),
    F({ id: 'filao', nom: 'Filao', latin: 'Casuarina equisetifolia', famille: 'Casuarinaceae', statut: 'introduit', formation: null, alt: [0, 900], recette: 'filao', fidelite: .7, traits: ['introduit en 1738'], sources: [] }),
    F({ id: 'cocotier', nom: 'Cocotier', latin: 'Cocos nucifera', famille: 'Arecaceae', statut: 'introduit', formation: null, alt: [0, 50], recette: 'cocotier', fidelite: .7, traits: ['introduit'], sources: [] }),
    F({ id: 'canne-a-sucre', nom: 'Canne à sucre', latin: 'Saccharum officinarum', famille: 'Poaceae', statut: 'introduit', formation: null, alt: [0, 800], recette: 'canne', fidelite: .7, traits: ['introduite'], sources: [] })
  ];
  var PAR_ID = {}; FICHES.forEach(function (f) { PAR_ID[f.id] = f; });

  /* ============================================================ les questions qu'on peut poser */
  function fiche(id) { return PAR_ID[id] || null; }
  function liste(f) {
    f = f || {};
    return FICHES.filter(function (x) {
      return (f.statut == null || x.statut === f.statut || (f.statut === 'endemique' && /^endemique/.test(x.statut))) &&
        (f.formation == null || x.formation === f.formation) &&
        (f.avantColonisation == null || x.avantColonisation === f.avantColonisation) &&
        (f.avecRecette == null || !!x.recette === f.avecRecette);
    });
  }
  function formationA(alt, o) {
    o = o || {}; var res = [], k;
    for (k in FORMATIONS) {
      var F2 = FORMATIONS[k];
      if (alt < F2.alt[0] || alt > F2.alt[1]) continue;
      var s = 1;
      if (F2.sousLeVent != null && o.sousLeVent != null) s = F2.sousLeVent === !!o.sousLeVent ? 1.4 : .35;
      // plus on est au milieu de la plage d'altitude, plus la formation est probable
      var mid = (F2.alt[0] + F2.alt[1]) / 2, half = (F2.alt[1] - F2.alt[0]) / 2 || 1, c = 1 - Math.min(1, Math.abs(alt - mid) / half) * .6;
      res.push({ id: k, poids: s * c, formation: F2 });
    }
    res.sort(function (a, b) { return b.poids - a.poids; });
    return res.length ? res[0] : null;
  }
  function especesPour(o) {
    o = o || {}; var alt = o.alt == null ? 300 : o.alt, avant = o.avantColonisation !== false, out = {}, tot = 0;
    var cand = []; var k;
    for (k in FORMATIONS) {
      var F2 = FORMATIONS[k]; if (alt < F2.alt[0] - 60 || alt > F2.alt[1] + 60) continue;
      var s = 1;
      if (F2.sousLeVent != null && o.sousLeVent != null) s = F2.sousLeVent === !!o.sousLeVent ? 1.4 : .35;
      var mid = (F2.alt[0] + F2.alt[1]) / 2, half = (F2.alt[1] - F2.alt[0]) / 2 || 1, c = Math.max(.05, 1 - Math.min(1.3, Math.abs(alt - mid) / half) * .75);
      cand.push([F2, s * c]);
    }
    cand.forEach(function (p) { p[0].composition.forEach(function (e) { var f = PAR_ID[e[0]]; if (!f || (avant && !f.avantColonisation)) return; out[e[0]] = (out[e[0]] || 0) + e[1] * p[1]; tot += e[1] * p[1]; }); });
    return Object.keys(out).map(function (id) { var f = PAR_ID[id]; return { id: id, poids: out[id] / (tot || 1), recette: f.recette, fidelite: f.fidelite, nom: f.nom }; }).sort(function (a, b) { return b.poids - a.poids; });
  }
  // tirage déterministe : r entre 0 et 1
  function choisir(o, r) {
    var l = especesPour(o), s = 0, i; for (i = 0; i < l.length; i++) { s += l[i].poids; if (r <= s) return l[i]; } return l[l.length - 1] || null;
  }
  function couverture(recettesConnues) {
    var rec = recettesConnues || (global.KwFX_FLORE3D ? global.KwFX_FLORE3D.especes().map(function (e) { return e.id; }) : null);
    var res = { avecRecette: [], approchee: [], manquante: [], recettesInutilisees: [] }, used = {};
    FICHES.forEach(function (f) {
      if (!f.avantColonisation) return;
      if (f.recette && (!rec || rec.indexOf(f.recette) >= 0)) { used[f.recette] = 1; (f.fidelite >= .6 ? res.avecRecette : res.approchee).push({ id: f.id, recette: f.recette, fidelite: f.fidelite }); }
      else res.manquante.push({ id: f.id, nom: f.nom });
    });
    if (rec) rec.forEach(function (r) { if (!used[r]) res.recettesInutilisees.push(r); });
    res.resume = res.avecRecette.length + ' plantes d\'avant la colonisation ont une recette 3D fidèle, ' + res.approchee.length + ' une recette approchée, ' + res.manquante.length + ' restent à fabriquer.';
    return res;
  }
  function avantDeCreer(id) {
    var f = PAR_ID[id]; if (!f) return null;
    var src = f.sources.map(function (s) { return SOURCES.filter(function (x) { return x.id === s; })[0]; }).filter(Boolean);
    return {
      id: id, nom: f.nom, latin: f.latin,
      cherche: 'Chercher des photos et fiches de référence réelles de « ' + f.nom + (f.latin ? ' (' + f.latin + ')' : '') + ' » à La Réunion AVANT de fabriquer : ' + f.aVerifier.join(' ; ') + '.',
      aRespecter: f.traits, sources: src, certitude: f.certitude, recette: f.recette, fidelite: f.fidelite,
      preuves: ['Captures de la plante seule et dans son milieu, paysage et portrait.', 'Comparaison côte à côte avec une photo de référence.', 'Triangles et temps mesurés (téléphone d\'abord).']
    };
  }

  /* fabrique, avec flore3d, des morceaux prêts pour des InstancedMesh (le moteur dessine déjà ces plantes une par une) */
  function instancier(flore, THREE, ids, o) {
    o = o || {}; var vars = o.variantes || 2, out = {};
    ids.forEach(function (id) {
      var f = PAR_ID[id], rec = f ? f.recette : id; out[id] = [];
      if (!rec) return;
      for (var v = 0; v < vars; v++) {
        var p = flore.creer(rec, { graine: (o.graine || 11) + v * 17, fleurs: false, fruits: false });
        var parts = [];
        p._groupe.children.forEach(function (m) { parts.push({ geometry: m.geometry, material: m.material }); });
        // on garde la géométrie et les matériaux ; la plante unique n'est plus nécessaire
        p._groupe.parent && p._groupe.parent.remove(p._groupe);
        var i = flore.plantes.indexOf(p); if (i >= 0) flore.plantes.splice(i, 1);
        out[id].push({ parts: parts, hauteur: p.hauteur });
      }
    });
    return out;
  }

  var API = { version: '1.1', sources: SOURCES, formations: FORMATIONS, fiches: FICHES, fiche: fiche, liste: liste, formationA: formationA, especesPour: especesPour, choisir: choisir, couverture: couverture, avantDeCreer: avantDeCreer, instancier: instancier };
  // le savoir rangé dans la mémoire d'iakwfx (même forme que le savoir « sol »)
  var SAVOIR = {
    sujet: 'flore', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-flore-biblio.js',
    resume: 'Herbier péi : fiches des plantes de La Réunion (statut, milieu, altitude, traits, sources, détails à vérifier), formations végétales par étage, recettes 3D associées et honnêteté sur ce qui manque.',
    sources: SOURCES.map(function (s) { return { titre: s.titre, url: s.url }; }),
    types: FICHES.map(function (f) { return { id: f.id, nom: f.nom, ou: f.formation || 'introduit', altitude: f.alt[0] + ' à ' + f.alt[1] + ' m', regle: f.statut }; }),
    regles: [
      'Une plante = une fiche : statut, milieu, altitude, traits visibles, sources, détails à vérifier. On ne fabrique rien sans avoir lu la fiche.',
      'Avant de fabriquer une plante : chercher des photos de référence réelles et viser les détails (c\'est la règle d\'iakwfx).',
      'Un monde d\'avant la colonisation ne contient AUCUNE plante introduite (letchi, manguier, filao, canne, cocotier…) : filtre avantColonisation.',
      'Les plantes se choisissent par formation végétale (étage d\'altitude, côté du vent) : tamarins sous le vent, forêts humides au vent, landes éricoïdes dès 1700 m.',
      'Dire la fidélité : une recette approchée est marquée comme telle (fidelite < 0,6) ; une plante sans recette n\'est jamais remplacée en silence par une autre.',
      'Ne pas réduire une forêt à un arbre : la forêt de bois de couleurs des Hauts rassemble plusieurs espèces.',
      'Graphie créole : celle de l\'Académie de La Réunion, à confirmer pour chaque nom avant de l\'écrire dans un livre.'
    ],
    pieges: [
      'Le vacoa de la recette 3D est Pandanus utilis ; le vacoa des Hauts est Pandanus montanus : la fidélité est notée 0,4.',
      'Les altitudes des formations viennent de plusieurs sources aux découpages différents ; celles marquées « approx » sont à affiner.',
      'Plusieurs noms créoles (branle blanc, ambaville, bois blanc…) recouvrent plusieurs espèces : l\'espèce exacte reste à vérifier.',
      'Cette bibliothèque n\'est pas une carte de la flore : placer les plantes par formation, pas à l\'endroit exact où elles poussent.'
    ]
  };
  API.savoir = SAVOIR;
  global.KwFX_FLORE_BIBLIO = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
