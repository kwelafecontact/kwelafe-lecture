/* KwReunion 1.0 — base de connaissances de La Réunion pour créer une île complète (flore, faune, relief, climat).
   Chaque bloc indique sa source. « Connaissance générale » = fait largement publié mais non relu page par page
   dans cette session : à faire valider par un naturaliste avant usage pédagogique. */
(function (g, f) { const m = f(); if (typeof module === 'object' && module.exports) module.exports = m; else g.KwReunion = m; })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const SOURCES = {
    arbres: { titre: 'Liste des arbres et arbustes indigènes de La Réunion (Wikipédia FR, CC-BY-SA 3.0)', url: 'https://www.techno-science.net/fr/definitions/liste-des-arbres-et-arbustes-indigenes-de-la-reunion' },
    floreEnd: { titre: 'Flore endémique de La Réunion (Wikipédia FR, CC-BY-SA 3.0)', url: 'https://www.techno-science.net/fr/definitions/flore-endemique-de-la-reunion' },
    faune: { titre: 'Faune endémique de La Réunion (Wikipédia FR, CC-BY-SA 3.0)', url: 'https://www.techno-science.net/fr/definitions/faune-endemique-de-la-reunion' },
    oiseaux: { titre: "Liste des espèces d'oiseaux de La Réunion (Wikipédia FR, CC-BY-SA 3.0)", url: 'https://www.techno-science.net/fr/definitions/liste-des-especes-d-oiseaux-de-la-reunion' },
    climat: { titre: 'Climat de La Réunion (Wikipédia FR, CC-BY-SA 3.0)', url: 'https://www.techno-science.net/fr/definitions/climat-de-la-reunion' },
    geo: { titre: 'Géographie de La Réunion (Wikipédia FR, CC-BY-SA 3.0)', url: 'https://www.techno-science.net/fr/definitions/geographie-de-la-reunion' },
    listeRouge: { titre: 'Liste rouge de la flore vasculaire de La Réunion (UICN France, MNHN, CBNM)', url: 'https://www.reunion.developpement-durable.gouv.fr/IMG/pdf/liste-rouge-flore-vasculaire-de-la-reunion.pdf' },
    parc: { titre: 'Parc national de La Réunion, palettes végétales', url: 'https://www.reunion-parcnational.fr/' },
    general: { titre: 'Connaissance générale (à valider par un naturaliste)', url: '' }
  };

  /* 1. Arbres et arbustes indigènes : liste intégrale de la source « arbres » (153 espèces).
     [nom vernaculaire, nom scientifique, famille]. Statut fin (endémique / Mascareignes) non repris : la source l'affiche en logos. */
  const INDIGENES = [
    ['Tamarin des hauts', 'Acacia heterophylla', 'Fabaceae'], ['Bois de Charles', 'Acalypha integrifolia', 'Euphorbiaceae'], ['', 'Acalypha reticulata', 'Euphorbiaceae'],
    ['Palmiste rouge', 'Acanthophoenix rubra', 'Arecaceae'], ['Petit bois de rempart', 'Agauria buxifolia', 'Ericaceae'], ['Bois de rempart', 'Agauria salicifolia', 'Ericaceae'],
    ['Bois de merle', 'Allophylus borbonicus', 'Sapindaceae'], ['Bois de cabri blanc', 'Antidesma madagascariense', 'Euphorbiaceae'], ["Bois d'osto", 'Antirhea borbonica', 'Rubiaceae'],
    ['Change-écorce', 'Aphloia theiformis', 'Aphloiaceae'], ['Peau gris', 'Apodytes dimidiata', 'Icacinaceae'], ['Ananas marron', 'Astelia hemichrysa', 'Liliaceae'],
    ['Bois de savon', 'Badula barthesia', 'Myrsinaceae'], ['', 'Badula crassa', 'Myrsinaceae'], ['', 'Badula fragilis', 'Myrsinaceae'], ['', 'Badula grammisticta', 'Myrsinaceae'],
    ['', 'Badula nitida', 'Myrsinaceae'], ['', 'Badula ovalifolia', 'Myrsinaceae'], ['', 'Bertiera borbonica', 'Rubiaceae'], ['Bois de raisin', 'Bertiera rufa', 'Rubiaceae'],
    ['Bois de source blanc', 'Boehmeria stipularis', 'Urticaceae'], ['Takamaka', 'Calophyllum tacamahaca', 'Clusiaceae'], ['Bois de cabri', 'Casearia coriacea', 'Salicaceae'],
    ['Bois rouge', 'Cassine orientalis', 'Celastraceae'], ['Bois de cœur bleu', 'Chionanthus broomeana', 'Oleaceae'], ['', 'Claoxylon dolichostachyum', 'Euphorbiaceae'],
    ["Gros bois d'oiseaux", 'Claoxylon glandulosum', 'Euphorbiaceae'], ['Grand bois cassant', 'Claoxylon racemiflorum', 'Euphorbiaceae'], ['', 'Claoxylon setosum', 'Euphorbiaceae'],
    ['Bois de chenilles', 'Clerodendron heterophyllum', 'Lamiaceae'], ['Café marron', 'Coffea mauritiana', 'Rubiaceae'], ['Bois de perroquet', 'Cordemoya integrifolia', 'Euphorbiaceae'],
    ['Bois de Judas', 'Cossinia pinnata', 'Sapindaceae'], ['Ti bois de senteur', 'Croton mauritianus', 'Euphorbiaceae'], ['Fanjan mâle', 'Cyathea borbonica', 'Cyatheaceae'],
    ['Fanjan femelle', 'Cyathea excelsa', 'Cyatheaceae'], ['Fanjan femelle', 'Cyathea glauca', 'Cyatheaceae'], ['Palmiste blanc', 'Dictyosperma album', 'Arecaceae'],
    ['Bois noir des hauts', 'Diospyros borbonica', 'Ebenaceae'], ["Bois d'arnette", 'Dodonaea viscosa', 'Sapindaceae'], ['Mahot tantan', 'Dombeya acutangula', 'Malvaceae'],
    ['Mahot', 'Dombeya blattiolens', 'Malvaceae'], ['Mahot', 'Dombeya ciliata', 'Malvaceae'], ['Mahot', 'Dombeya delislei', 'Malvaceae'], ['Mahot rose', 'Dombeya elegans', 'Malvaceae'],
    ['Mahot', 'Dombeya ferruginea', 'Malvaceae'], ['Petit mahot', 'Dombeya ficulnea', 'Malvaceae'], ['Mahot', 'Dombeya pilosa', 'Malvaceae'], ['Bois de senteur bleu', 'Dombeya populnea', 'Malvaceae'],
    ['Mahot', 'Dombeya punctata', 'Malvaceae'], ['Mahot', 'Dombeya reclinata', 'Malvaceae'], ['Mahot', 'Dombeya umbellata', 'Malvaceae'], ['Bois de gaulette', 'Doratoxylon apetalum', 'Sapindaceae'],
    ['', 'Dracaena fontanesiana', 'Asparagaceae'], ['Bois de chandelle', 'Dracaena reflexa', 'Asparagaceae'], ['Bois de prune blanc', 'Drypetes caustica', 'Euphorbiaceae'],
    ['Bois de nèfles à petites feuilles', 'Eugenia buxifolia', 'Myrtaceae'], ['Branle filao', 'Erica arborescens', 'Ericaceae'], ['Branle vert', 'Erica reunionensis', 'Ericaceae'],
    ["Bois d'huile", 'Erythroxylum hypericifolium', 'Erythroxylaceae'], ['Bois de nèfles à grandes feuilles', 'Eugenia bosseri', 'Myrtaceae'], ['Bois de nèfles à grandes feuilles', 'Eugenia mespiloides', 'Myrtaceae'],
    ['Catafaye', 'Euodia borbonica', 'Rutaceae'], ['', 'Euodia irifica', 'Rutaceae'], ['Gros patte poule', 'Euodia obtusifolia', 'Rutaceae'], ['Bois de catafaye', 'Euodia segregis', 'Rutaceae'],
    ['Bois de balai', 'Fernelia buxifolia', 'Rubiaceae'], ['Affouche', 'Ficus densifolia', 'Moraceae'], ['Figuier blanc', 'Ficus lateriflora', 'Moraceae'],
    ['Figuier de Maurice, figue marron', 'Ficus mauritiana', 'Moraceae'], ["Ti l'affouche", 'Ficus reflexa', 'Moraceae'], ['Affouche rouge', 'Ficus rubra', 'Moraceae'],
    ['Bois puant', 'Foetidia mauritiana', 'Lecythidaceae'], ['Bois de Laurent Martin', 'Forgesia racemosa', 'Escalloniaceae'], ['Losto café', 'Gaertnera vaginata', 'Rubiaceae'],
    ["Bois d'éponge", 'Gastonia cutispongia', 'Araliaceae'], ['Bois de piment', 'Geniostoma borbonicum', 'Loganiaceae'], ['Bois de punaise', 'Grangeria borbonica', 'Chrysobalanaceae'],
    ['Bois blanc', 'Hernandia mascarenensis', 'Hernandiaceae'], ['Foulsapate marron', 'Hibiscus boryanus', 'Malvaceae'], ['Mahot rempart', 'Hibiscus columnaris', 'Malvaceae'],
    ['Corce blanc', 'Homalium paniculatum', 'Salicaceae'], ['Ambaville', 'Hubertia ambavilla', 'Asteraceae'], ['Ambaville blanc', 'Hubertia tomentosa', 'Asteraceae'],
    ['Palmiste poison', 'Hyophorbe indica', 'Arecaceae'], ['Fleur jaune', 'Hypericum lanceolatum', 'Hypericaceae'], ['Bois de sable', 'Indigofera ammoxylum', 'Fabaceae'],
    ['Petit natte', 'Labourdonnaisia calophylloides', 'Sapotaceae'], ['Latanier rouge', 'Latania lontaroides', 'Arecaceae'], ['Bois de maman', 'Maillardia borbonica', 'Moraceae'],
    ['Grand natte', 'Mimusops maxima', 'Sapotaceae'], ['Tan Georges', 'Molinaea alternifolia', 'Sapindaceae'], ['Mapou des hauts', 'Monimia amplexicaulis', 'Monimiaceae'],
    ['Mapou', 'Monimia ovalifolia', 'Monimiaceae'], ['Mapou à grandes feuilles', 'Monimia rotundifolia', 'Monimiaceae'], ['Lingue en arbre', 'Mussaenda landia', 'Rubiaceae'],
    ['Calumet', 'Nastus borbonicus', 'Poaceae'], ['Bois maigre', 'Nuxia verticillata', 'Scrophulariaceae'], ["Bois d'ortie", 'Obetia ficifolia', 'Urticaceae'],
    ['Bois jaune', 'Ochrosia borbonica', 'Apocynaceae'], ['Cannelle marron', 'Ocotea obtusata', 'Lauraceae'], ["Bois d'effort", 'Olax psittacorum', 'Olacaceae'],
    ["Bois d'olive noir", 'Olea europaea ssp africana', 'Oleaceae'], ["Bois d'olive blanc", 'Olea lancea', 'Oleaceae'], ['Vacoa des montagnes, pimpin', 'Pandanus montanus', 'Pandanaceae'],
    ['Vacoa des Hauts', 'Pandanus purpurascens', 'Pandanaceae'], ['Petit vacoa', 'Pandanus sylvestris', 'Pandanaceae'], ['Vacoa', 'Pandanus utilis', 'Pandanaceae'],
    ['Bois matelot', 'Pemphis acidula', 'Lythraceae'], ['Ambaville bâtard', 'Phylica nitida', 'Rhamnaceae'], ['Bois de demoiselle', 'Phyllanthus casticum', 'Euphorbiaceae'],
    ['Bois mapou', 'Pisonia lanceolata', 'Nyctaginaceae'], ['Bois de joli cœur', 'Pittosporum senacia', 'Pittosporaceae'], ["Bois d'olive grosse peau", 'Pleurostylia pachyphloea', 'Celastraceae'],
    ['', 'Polyscias aemiliguineae', 'Araliaceae'], ['', 'Polyscias bernieri', 'Araliaceae'], ['', 'Polyscias borbonica', 'Araliaceae'], ['Bois de banane', 'Polyscias repanda', 'Araliaceae'],
    ['Bois de papaye', 'Polyscias rivalsii', 'Araliaceae'], ['', 'Polyscias sessiliflora', 'Araliaceae'], ['Arbre de la Félicité', 'Polyscias scutellaria', 'Araliaceae'],
    ['Bois blanc rouge', 'Poupartia borbonica', 'Anacardiaceae'], ['Bois cassant', 'Psathura borbonica', 'Rubiaceae'], ['', 'Psiadia amygdalina', 'Asteraceae'],
    ['Ti mangue', 'Psiadia dentata', 'Asteraceae'], ['Sauge', 'Psiadia insignis', 'Asteraceae'], ['Bois de tabac', 'Psiadia laurifolia', 'Asteraceae'],
    ['Bois de gouyave marron', 'Psiloxylon mauritianum', 'Myrtaceae'], ['Bois de senteur blanc', 'Ruizia cordata', 'Malvaceae'], ['Bois de balai', 'Scolopia heterophylla', 'Salicaceae'],
    ['Branle blanc', 'Stoebe passerinoides', 'Asteraceae'], ['Bois dur', 'Securinega durissima', 'Euphorbiaceae'], ['Bois de fer bâtard', 'Sideroxylon borbonicum', 'Sapotaceae'],
    ['Bois de fer', 'Sideroxylon majus', 'Sapotaceae'], ['Petit tamarin des hauts', 'Sophora denudata', 'Fabaceae'], ['Tanguin pays', 'Stillingia lineata', 'Euphorbiaceae'],
    ['Bois de pomme', 'Syzygium cordemoyi', 'Myrtaceae'], ['Bois de pomme rouge', 'Syzygium cymosum', 'Myrtaceae'], ['Bois de lait', 'Tabernaemontana persicariaefolia', 'Apocynaceae'],
    ['Bois de bombarde à grandes feuilles', 'Tambourissa crassa', 'Monimiaceae'], ['Bois de bombarde', 'Tambourissa elliptica', 'Monimiaceae'], ['Bois de pintade', 'Tarenna borbonica', 'Rubiaceae'],
    ['Benjoin', 'Terminalia bentzoë', 'Combretaceae'], ['Porcher', 'Thespesia populnea', 'Malvaceae'], ['Porcher', 'Thespesia populneoides', 'Malvaceae'],
    ['', 'Tournefortia acuminata', 'Boraginaceae'], ['', 'Tournefortia arborescens', 'Boraginaceae'], ['', 'Trochetia granulata', 'Malvaceae'],
    ['Patte poule', 'Vepris lanceolata', 'Rutaceae'], ['Bois de source', 'Vernonia fimbrillifera', 'Asteraceae'], ['Tan rouge', 'Weinmannia tinctoria', 'Cunoniaceae'],
    ['Bois de banane', 'Xylopia richardii', 'Annonaceae'], ['Bois de poivre', 'Zanthoxylum heterophyllum', 'Rutaceae']
  ];

  /* Silhouette procédurale déduite de la famille ou du genre (choix graphique, pas une donnée botanique). */
  function archetypeOf(sci, fam) {
    const genus = sci.split(' ')[0];
    if (fam === 'Arecaceae') return 'palmier';
    if (fam === 'Cyatheaceae') return 'fougereArbo';
    if (fam === 'Pandanaceae') return 'vacoa';
    if (genus === 'Acacia' || genus === 'Sophora') return 'tamarin';
    if (genus === 'Erica' || genus === 'Stoebe' || genus === 'Phylica' || genus === 'Agauria') return 'branle';
    if (genus === 'Dracaena') return 'dracaena';
    if (genus === 'Nastus') return 'bambou';
    if (genus === 'Astelia') return 'touffe';
    if (genus === 'Ficus' || genus === 'Calophyllum' || genus === 'Terminalia' || genus === 'Mimusops' || genus === 'Labourdonnaisia') return 'grandArbre';
    if (genus === 'Dombeya' || genus === 'Hibiscus' || genus === 'Mussaenda' || genus === 'Hypericum') return 'arbusteFleuri';
    if (fam === 'Asteraceae' || fam === 'Rubiaceae' || fam === 'Myrsinaceae' || genus === 'Pemphis') return 'arbuste';
    return 'arbre';
  }
  /* Couleur de fleur seulement quand elle est notoire (connaissance générale). */
  const FLEUR = { Dombeya: '#f7d6e0', Hibiscus: '#f2c14e', Hypericum: '#f6d23a', Mussaenda: '#ffffff', 'Dombeya elegans': '#f2a7c3', 'Hubertia': '#f1e38a' };

  /* Étages de végétation : connaissance générale (classification de Th. Cadet, reprise par le Parc national). Altitudes indicatives. */
  const ETAGES = [
    { id: 'littoral', nom: 'Végétation littorale', alt: [0, 50], cote: 'les deux', note: 'Sable, galets, falaises ; vacoa, porcher, bois matelot, veloutier.', source: 'general' },
    { id: 'semiSeche', nom: 'Forêt semi-sèche', alt: [0, 750], cote: 'sous le vent', note: 'Côte ouest, la plus détruite ; reliques à La Grande Chaloupe.', source: 'general' },
    { id: 'basseHumide', nom: 'Forêt humide de basse altitude (bois de couleurs des bas)', alt: [0, 900], cote: 'au vent', note: 'Grands arbres : grand natte, petit natte, takamaka, bois de pomme ; Mare-Longue.', source: 'general' },
    { id: 'montagne', nom: 'Forêt humide de montagne (bois de couleurs des hauts)', alt: [800, 1900], cote: 'les deux', note: 'Mahots, mapous, fanjans, palmistes, tan rouge ; épiphytes et mousses.', source: 'general' },
    { id: 'tamarinaie', nom: 'Forêt de tamarins des hauts', alt: [1200, 2000], cote: 'les deux', note: 'Acacia heterophylla, endémique, sous-bois de calumets.', source: 'general' },
    { id: 'altimontain', nom: 'Fourrés et landes altimontains', alt: [1900, 3070], cote: 'sommets', note: 'Branles, ambavilles, gel nocturne en hiver austral.', source: 'general' }
  ];
  const ETAGE_GENRE = { Pandanus: ['littoral', 'basseHumide', 'montagne'], Pemphis: ['littoral'], Thespesia: ['littoral'], Acacia: ['tamarinaie'], Sophora: ['altimontain'], Erica: ['altimontain'], Stoebe: ['altimontain'], Phylica: ['altimontain'], Hubertia: ['altimontain', 'tamarinaie'], Nastus: ['tamarinaie', 'montagne'], Cyathea: ['montagne'], Dombeya: ['montagne'], Monimia: ['montagne'], Weinmannia: ['montagne'], Acanthophoenix: ['basseHumide', 'montagne'], Mimusops: ['basseHumide'], Labourdonnaisia: ['basseHumide'], Calophyllum: ['basseHumide'], Latania: ['semiSeche'], Dictyosperma: ['semiSeche', 'basseHumide'], Hyophorbe: ['basseHumide'], Terminalia: ['semiSeche'], Foetidia: ['semiSeche'], Securinega: ['semiSeche'], Dodonaea: ['semiSeche', 'altimontain'] };

  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const vegetation = INDIGENES.map(([nom, sci, fam]) => {
    const genus = sci.split(' ')[0];
    return { id: slug(sci), nom: nom || sci, sci, famille: fam, type: archetypeOf(sci, fam) === 'arbuste' || archetypeOf(sci, fam) === 'arbusteFleuri' ? 'arbuste' : 'arbre', statut: 'indigène', archetype: archetypeOf(sci, fam), fleur: FLEUR[sci] || FLEUR[genus] || null, etages: ETAGE_GENRE[genus] || null, source: 'arbres' };
  });

  /* 2. Fleurs, fruitiers, cultures et plantes introduites emblématiques (connaissance générale).
     statut : endémique, indigène, introduit, envahissant (= introduit et classé envahissant). */
  const EXTRA = [
    ['Orchidée Angraecum de Bourbon', 'Angraecum borbonicum', 'Orchidaceae', 'fleur', 'endémique', 'orchidee', '#fbf6e8', ['montagne'], 'floreEnd', 'Citée dans la liste des plantes endémiques.'],
    ['Faham', 'Jumellea fragrans', 'Orchidaceae', 'fleur', 'indigène', 'orchidee', '#fffdf2', ['montagne'], 'general', 'Orchidée parfumée des Mascareignes, infusion traditionnelle.'],
    ['Papyrus', 'Cyperus expansus', 'Cyperaceae', 'herbe', 'endémique', 'herbe', null, null, 'floreEnd', 'Nom vernaculaire non vérifié dans la source.'],
    ['Fougère', 'Asplenium nidus', 'Aspleniaceae', 'fougère', 'indigène', 'fougere', null, ['basseHumide', 'montagne'], 'general', 'Fougère nid d’oiseau, épiphyte.'],
    ['Lichen barbe', 'Usnea barbata', 'Parmeliaceae', 'lichen', 'indigène', 'touffe', null, ['montagne', 'tamarinaie'], 'general', 'Pend aux branches des forêts de brouillard.'],
    ['Veloutier', 'Heliotropium foertherianum', 'Boraginaceae', 'arbuste', 'indigène', 'arbuste', '#f5f2e6', ['littoral'], 'general', 'Arbuste argenté des hauts de plage.'],
    ['Patate à Durand', 'Ipomoea pes-caprae', 'Convolvulaceae', 'liane', 'indigène', 'liane', '#d462a6', ['littoral'], 'general', 'Liane rampante qui fixe le sable.'],
    ['Flamboyant', 'Delonix regia', 'Fabaceae', 'arbre', 'introduit', 'parasol', '#e2362b', null, 'general', 'Floraison rouge en été austral (novembre à janvier).'],
    ['Frangipanier', 'Plumeria rubra', 'Apocynaceae', 'arbre', 'introduit', 'frangipanier', '#fff4d6', null, 'general', 'Fleurs parfumées blanches à cœur jaune.'],
    ['Bougainvillier', 'Bougainvillea spectabilis', 'Nyctaginaceae', 'liane', 'introduit', 'liane', '#c2187a', null, 'general', 'Bractées magenta toute l’année sur la côte.'],
    ['Hibiscus (choublak)', 'Hibiscus rosa-sinensis', 'Malvaceae', 'arbuste', 'introduit', 'arbusteFleuri', '#e8303f', null, 'general', 'Haies fleuries des cours créoles.'],
    ['Anthurium', 'Anthurium andraeanum', 'Araceae', 'fleur', 'introduit', 'anthurium', '#d11f2f', null, 'general', 'Culture florale de l’Est humide.'],
    ['Oiseau de paradis', 'Strelitzia reginae', 'Strelitziaceae', 'fleur', 'introduit', 'strelitzia', '#f39a1f', null, 'general', 'Jardins créoles.'],
    ['Alpinia (gingembre rouge)', 'Alpinia purpurata', 'Zingiberaceae', 'fleur', 'introduit', 'fleur', '#d0204a', null, 'general', 'Hampes rouges des jardins humides.'],
    ['Agapanthe', 'Agapanthus praecox', 'Amaryllidaceae', 'fleur', 'introduit', 'fleur', '#7d8fe0', null, 'general', 'Bords de route des Hauts.'],
    ['Hortensia', 'Hydrangea macrophylla', 'Hydrangeaceae', 'arbuste', 'introduit', 'arbusteFleuri', '#8ea6f0', null, 'general', 'Jardins des cirques (Cilaos, Salazie).'],
    ['Arum', 'Zantedeschia aethiopica', 'Araceae', 'fleur', 'introduit', 'fleur', '#ffffff', null, 'general', 'Bords de ravines des Hauts.'],
    ['Vanille Bourbon', 'Vanilla planifolia', 'Orchidaceae', 'liane', 'introduit', 'liane', '#f3efc2', ['basseHumide'], 'general', 'Pollinisation manuelle découverte par Edmond Albius (1841).'],
    ['Canne à sucre', 'Saccharum officinarum', 'Poaceae', 'culture', 'introduit', 'canne', '#efe6cf', null, 'general', 'Principale culture ; coupe de juillet à décembre.'],
    ['Géranium rosat', 'Pelargonium graveolens', 'Geraniaceae', 'culture', 'introduit', 'arbusteFleuri', '#e7a1c4', null, 'general', 'Huile essentielle des Hauts de l’Ouest.'],
    ['Vétiver', 'Chrysopogon zizanioides', 'Poaceae', 'culture', 'introduit', 'herbe', null, null, 'general', 'Racines parfumées, fixation des talus.'],
    ['Letchi', 'Litchi chinensis', 'Sapindaceae', 'fruitier', 'introduit', 'fruitier', '#d2313b', null, 'general', 'Fruits rouges à Noël (décembre).'],
    ['Manguier', 'Mangifera indica', 'Anacardiaceae', 'fruitier', 'introduit', 'fruitier', '#f2b33d', null, 'general', 'Fruits en été austral.'],
    ['Bananier', 'Musa × paradisiaca', 'Musaceae', 'fruitier', 'introduit', 'bananier', null, null, 'general', 'Larges feuilles déchirées par le vent.'],
    ['Cocotier', 'Cocos nucifera', 'Arecaceae', 'palmier', 'introduit', 'cocotier', null, ['littoral'], 'general', 'Littoral ; résiste aux embruns.'],
    ['Papayer', 'Carica papaya', 'Caricaceae', 'fruitier', 'introduit', 'papayer', null, null, 'general', 'Cours créoles.'],
    ['Ananas Victoria', 'Ananas comosus', 'Bromeliaceae', 'culture', 'introduit', 'touffe', null, null, 'general', 'Petit ananas sucré de l’île.'],
    ['Combava', 'Citrus hystrix', 'Rutaceae', 'fruitier', 'introduit', 'arbuste', null, null, 'general', 'Zeste et feuilles pour les rougails et achards.'],
    ['Tamarinier des bas', 'Tamarindus indica', 'Fabaceae', 'arbre', 'introduit', 'grandArbre', null, null, 'general', 'À ne pas confondre avec le tamarin des hauts endémique.'],
    ['Badamier', 'Terminalia catappa', 'Combretaceae', 'arbre', 'introduit', 'parasol', null, ['littoral'], 'general', 'Ombre des places et du front de mer, feuilles rouges avant de tomber.'],
    ['Filao', 'Casuarina equisetifolia', 'Casuarinaceae', 'arbre', 'introduit', 'filao', null, ['littoral'], 'general', 'Chante dans le vent au bord des plages.'],
    ['Choca', 'Furcraea foetida', 'Asparagaceae', 'arbuste', 'envahissant', 'touffe', null, ['semiSeche'], 'general', 'Hampe florale géante, savanes de l’Ouest.'],
    ['Goyavier', 'Psidium cattleianum', 'Myrtaceae', 'arbuste', 'envahissant', 'arbuste', '#c4213a', ['montagne', 'basseHumide'], 'general', 'Fruit apprécié, mais l’une des pires plantes envahissantes de l’île.'],
    ['Longose', 'Hedychium gardnerianum', 'Zingiberaceae', 'fleur', 'envahissant', 'fleur', '#f6c23a', ['montagne'], 'general', 'Envahissante, étouffe le sous-bois des forêts de montagne.'],
    ['Raisin marron', 'Rubus alceifolius', 'Rosaceae', 'liane', 'envahissant', 'liane', null, ['basseHumide', 'montagne'], 'general', 'Ronce envahissante majeure.'],
    ['Ajonc d’Europe', 'Ulex europaeus', 'Fabaceae', 'arbuste', 'envahissant', 'branle', '#f2d03a', ['altimontain'], 'general', 'Envahit les landes des Hauts, inflammable.'],
    ['Jamrosa', 'Syzygium jambos', 'Myrtaceae', 'arbre', 'envahissant', 'arbre', '#f7f1b6', ['basseHumide'], 'general', 'Fruit parfumé, colonise les ravines.'],
    ['Cryptomeria', 'Cryptomeria japonica', 'Cupressaceae', 'arbre', 'introduit', 'conifere', null, ['montagne'], 'general', 'Plantations forestières de Bébour-Bélouve.']
  ].map(([nom, sci, fam, type, statut, archetype, fleur, etages, source, note]) => ({ id: slug(sci), nom, sci, famille: fam, type, statut, archetype, fleur, etages, source, note }));

  const ALL_VEG = vegetation.concat(EXTRA.filter(e => !vegetation.some(v => v.id === e.id)));

  /* 3. Faune. comportement : profil utilisé par le moteur d'agents (KwVie). Données issues des sources « faune » et « oiseaux »,
     sauf mention « general ». Les espèces éteintes sont gardées pour la culture mais non animées. */
  const F = (id, nom, creole, sci, groupe, statut, source, comportement, note) => ({ id, nom, creole, sci, groupe, statut, source, comportement, note });
  const faune = [
    F('papangue', 'Busard de La Réunion (papangue)', 'papang', 'Circus maillardi', 'oiseau', 'endémique, en danger', 'oiseaux', { role: 'predateur', vol: true, diurne: true, vitesse: 70, perception: 220, proies: ['tangue', 'rat', 'oiseau-blanc'], etages: ['montagne', 'tamarinaie', 'basseHumide'], couleur: '#6b5a44', taille: 1.4 }, 'Seul rapace nicheur de l’île.'),
    F('tuit-tuit', 'Échenilleur de La Réunion (tuit-tuit)', '', 'Coracina newtoni', 'oiseau', 'endémique, en danger', 'oiseaux', { role: 'insectivore', vol: true, diurne: true, vitesse: 40, perception: 90, timide: 0.9, etages: ['montagne'], couleur: '#7d8a8f', taille: 0.6 }, 'Réfugié dans la Roche Écrite.'),
    F('tec-tec', 'Tarier de La Réunion (tec-tec)', 'tek tek', 'Saxicola tectes', 'oiseau', 'endémique, protégé', 'oiseaux', { role: 'insectivore', vol: true, diurne: true, vitesse: 45, perception: 80, curieux: 0.8, etages: ['montagne', 'tamarinaie', 'altimontain'], couleur: '#3b2f2a', taille: 0.45 }, 'Curieux, s’approche des randonneurs.'),
    F('merle-pei', 'Bulbul de Bourbon', 'merl péi', 'Hypsipetes borbonicus', 'oiseau', 'endémique, protégé', 'oiseaux', { role: 'frugivore', vol: true, diurne: true, vitesse: 45, perception: 100, etages: ['montagne', 'basseHumide'], couleur: '#6f7a72', taille: 0.6 }, ''),
    F('oiseau-la-vierge', 'Tchitrec des Mascareignes (oiseau la Vierge)', 'zwaso la vierj', 'Terpsiphone bourbonnensis', 'oiseau', 'endémique, protégé', 'oiseaux', { role: 'insectivore', vol: true, diurne: true, vitesse: 50, perception: 80, etages: ['basseHumide', 'montagne'], couleur: '#8a4a2e', taille: 0.5 }, ''),
    F('oiseau-blanc', 'Zostérops des Mascareignes (oiseau blanc)', 'zwaso blan', 'Zosterops borbonicus', 'oiseau', 'protégé', 'oiseaux', { role: 'nectarivore', vol: true, diurne: true, groupe: true, vitesse: 55, perception: 90, etages: ['littoral', 'semiSeche', 'basseHumide', 'montagne', 'tamarinaie', 'altimontain'], couleur: '#a7a28e', taille: 0.35 }, 'Vit en petites bandes.'),
    F('oiseau-vert', 'Zostérops de La Réunion (oiseau vert)', 'zwaso ver', 'Zosterops olivaceus', 'oiseau', 'endémique, protégé', 'oiseaux', { role: 'nectarivore', vol: true, diurne: true, groupe: true, vitesse: 55, perception: 90, etages: ['basseHumide', 'montagne'], couleur: '#7f9a3b', taille: 0.35 }, ''),
    F('paille-en-queue', 'Phaéton à bec jaune (paille-en-queue)', 'payanké', 'Phaethon lepturus', 'oiseau', 'indigène, protégé', 'oiseaux', { role: 'marin', vol: true, diurne: true, planeur: true, vitesse: 65, perception: 160, etages: ['littoral', 'basseHumide'], couleur: '#ffffff', taille: 1.0 }, 'Longues plumes caudales, niche dans les falaises des ravines.'),
    F('petrel-barau', 'Pétrel de Barau', 'tayvan', 'Pterodroma baraui', 'oiseau', 'endémique nicheur, en danger', 'oiseaux', { role: 'marin', vol: true, diurne: false, planeur: true, vitesse: 70, perception: 160, attireParLumiere: true, etages: ['altimontain', 'littoral'], couleur: '#5c6670', taille: 1.0 }, 'Niche près des sommets, les jeunes sont désorientés par l’éclairage public.'),
    F('salangane', 'Salangane des Mascareignes', 'zirondel', 'Aerodramus francicus', 'oiseau', 'quasi menacée', 'oiseaux', { role: 'insectivore', vol: true, diurne: true, groupe: true, vitesse: 75, perception: 80, etages: ['littoral', 'basseHumide', 'montagne'], couleur: '#3a3a3a', taille: 0.35 }, ''),
    F('cardinal', 'Foudi rouge', 'kardinal', 'Foudia madagascariensis', 'oiseau', 'introduit', 'oiseaux', { role: 'granivore', vol: true, diurne: true, groupe: true, vitesse: 50, perception: 80, etages: ['littoral', 'semiSeche'], couleur: '#d8262c', taille: 0.35 }, ''),
    F('martin', 'Martin triste', 'martin', 'Acridotheres tristis', 'oiseau', 'introduit', 'oiseaux', { role: 'omnivore', vol: true, diurne: true, groupe: true, audacieux: 0.9, vitesse: 50, perception: 110, etages: ['littoral', 'semiSeche', 'basseHumide'], couleur: '#5a3b25', taille: 0.6 }, 'Très familier des villes.'),
    F('bellier', 'Tisserin gendarme', 'bélié', 'Ploceus cucullatus', 'oiseau', 'introduit', 'oiseaux', { role: 'granivore', vol: true, diurne: true, groupe: true, vitesse: 50, perception: 80, etages: ['littoral', 'semiSeche'], couleur: '#f0c419', taille: 0.45 }, 'Nids suspendus en colonies.'),
    F('gecko-manapany', 'Lézard vert de Manapany', '', 'Phelsuma inexpectata', 'reptile', 'endémique, protégé', 'faune', { role: 'insectivore', diurne: true, grimpeur: true, vitesse: 25, perception: 60, aimeSoleil: true, etages: ['littoral'], couleur: '#27c46b', taille: 0.3 }, 'Vit sur une bande littorale du Sud sauvage.'),
    F('gecko-hauts', 'Gecko vert des Hauts', '', 'Phelsuma borbonica', 'reptile', 'endémique, protégé', 'faune', { role: 'insectivore', diurne: true, grimpeur: true, vitesse: 25, perception: 60, aimeSoleil: true, etages: ['basseHumide', 'montagne'], couleur: '#1fa35a', taille: 0.3 }, ''),
    F('endormi', 'Caméléon panthère (endormi)', 'andormi', 'Furcifer pardalis', 'reptile', 'introduit', 'general', { role: 'insectivore', diurne: true, grimpeur: true, lent: true, vitesse: 6, perception: 70, change: true, etages: ['littoral', 'semiSeche', 'basseHumide'], couleur: '#36a85c', taille: 0.4 }, 'Lent, change de couleur selon l’humeur.'),
    F('tangue', 'Tangue (tenrec)', 'tang', 'Tenrec ecaudatus', 'mammifère', 'introduit', 'general', { role: 'omnivore', diurne: false, fouisseur: true, vitesse: 22, perception: 70, hiberne: true, etages: ['basseHumide', 'montagne', 'semiSeche'], couleur: '#5b4a3a', taille: 0.6 }, 'Nocturne, hiberne pendant l’hiver austral.'),
    F('petit-molosse', 'Petit molosse de La Réunion', 'ti sousouri', 'Mormopterus francoismoutoui', 'mammifère', 'endémique', 'general', { role: 'insectivore', vol: true, diurne: false, groupe: true, vitesse: 60, perception: 120, etages: ['littoral', 'semiSeche', 'basseHumide'], couleur: '#3a2e2a', taille: 0.3 }, 'Chauve-souris insectivore, sort au crépuscule.'),
    F('la-pature', 'Papillon La Pâture', '', 'Papilio phorbanta', 'insecte', 'endémique', 'faune', { role: 'nectarivore', vol: true, diurne: true, papillon: true, vitesse: 20, perception: 60, etages: ['basseHumide', 'montagne'], couleur: '#2f6fb8', taille: 0.3 }, ''),
    F('salamide', "Salamide d'Augustine", '', 'Salamis augustina', 'insecte', 'endémique', 'faune', { role: 'nectarivore', vol: true, diurne: true, papillon: true, vitesse: 18, perception: 60, etages: ['basseHumide', 'montagne'], couleur: '#e9e3d6', taille: 0.28 }, ''),
    F('phasme', 'Phasme du palmiste', '', 'Apterograeffea reunionensis', 'insecte', 'endémique', 'faune', { role: 'herbivore', diurne: false, grimpeur: true, lent: true, vitesse: 3, perception: 30, etages: ['basseHumide'], couleur: '#6e7d3a', taille: 0.3 }, ''),
    F('bichique', 'Bichique (alevin de cabot bouche-ronde)', 'bishik', 'Sicyopterus lagocephalus', 'poisson', 'indigène', 'general', { role: 'migrateur', aquatique: true, groupe: true, vitesse: 18, perception: 50, etages: ['littoral'], couleur: '#cfd7d4', taille: 0.15 }, 'Remonte les rivières en bancs, surtout en été austral ; pêche réglementée.'),
    F('camaron', 'Camaron', 'kamaron', 'Macrobrachium lar', 'crustacé', 'indigène', 'general', { role: 'omnivore', aquatique: true, diurne: false, vitesse: 10, perception: 40, etages: ['basseHumide', 'littoral'], couleur: '#5a6b74', taille: 0.3 }, 'Grande crevette des rivières.'),
    F('poisson-clown', 'Poisson-clown des Mascareignes', '', 'Amphiprion chrysogaster', 'poisson', 'endémique des Mascareignes', 'general', { role: 'omnivore', aquatique: true, territorial: true, vitesse: 12, perception: 40, etages: ['littoral'], couleur: '#e9762b', taille: 0.15 }, 'Reste près de son anémone.'),
    F('tortue-verte', 'Tortue verte', 'torti', 'Chelonia mydas', 'reptile marin', 'protégée', 'general', { role: 'herbivore', aquatique: true, vitesse: 14, perception: 90, etages: ['littoral'], couleur: '#5d7a4a', taille: 1.2 }, 'Broute les herbiers du lagon, suivie par Kélonia.'),
    F('baleine', 'Baleine à bosse', 'balèn', 'Megaptera novaeangliae', 'mammifère marin', 'protégée', 'general', { role: 'migrateur', aquatique: true, saisonMois: [6, 7, 8, 9, 10], vitesse: 20, perception: 300, etages: ['littoral'], couleur: '#2f3b45', taille: 6 }, 'Vient se reproduire de juin à octobre.'),
    F('grand-dauphin', 'Grand dauphin de l’Indo-Pacifique', '', 'Tursiops aduncus', 'mammifère marin', 'protégé', 'general', { role: 'predateur', aquatique: true, groupe: true, vitesse: 45, perception: 200, etages: ['littoral'], couleur: '#6b7a85', taille: 2 }, ''),
    F('zourite', 'Poulpe', 'zourit', 'Octopus cyanea', 'mollusque', 'indigène', 'general', { role: 'predateur', aquatique: true, cache: true, vitesse: 10, perception: 60, etages: ['littoral'], couleur: '#a7744b', taille: 0.5 }, 'Platier du lagon, pêche réglementée.'),
    F('rhinoceros', 'Rhinocéros de Bourbon (scarabée)', '', 'Oryctes borbonicus', 'insecte', 'endémique', 'faune', { role: 'herbivore', diurne: false, vitesse: 5, perception: 20, etages: ['basseHumide', 'montagne'], couleur: '#3a2416', taille: 0.2 }, '')
  ];
  const ETEINTS = [
    ['Solitaire de La Réunion', 'Threskiornis solitarius (ou Raphus solitarius selon les sources)'], ['Étourneau de Bourbon', 'Fregilupus varius'], ['Pigeon rose de La Réunion', 'Nesoenas duboisi'],
    ['Perroquet rouge et vert', 'Necropsittacus borbonicus'], ['Perruche verte de La Réunion', 'Psittacula eques'], ['Mascarin de La Réunion', 'Mascarinus mascarinus'],
    ['Tortue terrestre de Bourbon', 'Cylindraspis indica'], ['Talève de La Réunion', 'Porphyrio coerulescens'], ['Hibou de Gruchet', 'Mascarenotus grucheti'], ['Ibis sacré (extirpé)', 'Threskiornis aethiopicus']
  ].map(([nom, sci]) => ({ nom, sci, source: 'faune' }));

  /* Habitants : métiers et routines pour les humains autonomes (culture réunionnaise générale, sans caricature). */
  const habitants = [
    { id: 'planteur', nom: 'Planteur de canne', routine: [[5, 'travail', 'champ'], [11, 'repas', 'kaz'], [13, 'travail', 'champ'], [17, 'repos', 'kaz'], [21, 'dormir', 'kaz']], abriPluie: true },
    { id: 'pecheur', nom: 'Pêcheur du lagon', routine: [[4, 'travail', 'lagon'], [10, 'vente', 'boutik'], [12, 'repas', 'kaz'], [15, 'repos', 'plage'], [20, 'dormir', 'kaz']], abriPluie: true, evitesHoule: true },
    { id: 'jardiniere', nom: 'Jardinière du jardin créole', routine: [[6, 'travail', 'jardin'], [12, 'repas', 'kaz'], [14, 'travail', 'jardin'], [18, 'repos', 'kaz'], [21, 'dormir', 'kaz']], arrosePlantes: true },
    { id: 'randonneur', nom: 'Randonneuse', routine: [[6, 'marche', 'sentier'], [12, 'repas', 'sentier'], [13, 'marche', 'sentier'], [17, 'repos', 'gite'], [20, 'dormir', 'gite']], abriPluie: true },
    { id: 'marmaille', nom: 'Marmaille (enfant)', routine: [[7, 'ecole', 'ecole'], [12, 'repas', 'kaz'], [14, 'jeu', 'plage'], [18, 'repos', 'kaz'], [20, 'dormir', 'kaz']], abriPluie: true, joueur: true }
  ];

  /* 4. Relief (sources « geo » et générale). alt en m. */
  const relief = [
    { id: 'piton-neiges', nom: 'Piton des Neiges', type: 'sommet', alt: 3070, note: 'Point culminant de l’océan Indien ; volcan éteint, dernière éruption il y a environ 12 000 ans. 3 069 à 3 071 m selon les mesures.', source: 'geo' },
    { id: 'fournaise', nom: 'Piton de la Fournaise', type: 'volcan actif', alt: 2632, note: 'L’un des volcans les plus actifs du monde ; émergé il y a environ 500 000 ans.', source: 'geo' },
    { id: 'grand-benare', nom: 'Grand Bénare', type: 'sommet', alt: 2898, note: 'Domine Mafate et Cilaos.', source: 'general' },
    { id: 'maido', nom: 'Maïdo', type: 'belvédère', alt: 2205, note: 'Vue sur le cirque de Mafate.', source: 'general' },
    { id: 'mafate', nom: 'Cirque de Mafate', type: 'cirque', alt: [400, 1600], note: 'Sans route : à pied ou en hélicoptère, îlets habités.', source: 'geo' },
    { id: 'cilaos', nom: 'Cirque de Cilaos', type: 'cirque', alt: [400, 1300], note: 'Sources thermales, lentilles, vin ; route aux 400 virages.', source: 'geo' },
    { id: 'salazie', nom: 'Cirque de Salazie', type: 'cirque', alt: [300, 1300], note: 'Le plus humide, cascades (Voile de la Mariée), Hell-Bourg.', source: 'geo' },
    { id: 'plaine-cafres', nom: 'Plaine des Cafres', type: 'plaine', alt: [1200, 1800], note: 'Élevage, Maison du Volcan à Bourg-Murat.', source: 'geo' },
    { id: 'plaine-palmistes', nom: 'Plaine des Palmistes', type: 'plaine', alt: [1000, 1200], note: 'Entre les deux massifs, forêt de Bébour-Bélouve.', source: 'geo' },
    { id: 'plaine-sables', nom: 'Plaine des Sables', type: 'plaine', alt: 2300, note: 'Paysage minéral avant l’Enclos.', source: 'general' },
    { id: 'enclos', nom: 'Enclos Fouqué', type: 'caldeira', alt: [1900, 2632], note: 'Contient le cône actif (Dolomieu).', source: 'general' },
    { id: 'grand-brule', nom: 'Grand Brûlé', type: 'coulées', alt: [0, 1800], note: 'Coulées récentes jusqu’à la mer à l’est.', source: 'geo' },
    { id: 'lagon', nom: 'Lagon de l’Ouest', type: 'lagon', alt: 0, note: 'Récifs coralliens frangeants entre Saint-Gilles et Saint-Pierre.', source: 'geo' },
    { id: 'etang-sale', nom: 'Plage de sable noir de l’Étang-Salé', type: 'plage', alt: 0, note: 'Sable basaltique.', source: 'geo' },
    { id: 'remparts', nom: 'Remparts', type: 'falaise', alt: [200, 1000], note: 'Parois verticales qui ceinturent cirques et rivières.', source: 'general' },
    { id: 'ravines', nom: 'Ravines', type: 'ravine', alt: [0, 2000], note: 'Sèches la plupart du temps, en crue lors des cyclones.', source: 'general' },
    { id: 'riv-pluies', nom: 'Rivière des Pluies', type: 'rivière', note: 'Crues cycloniques, nord.', source: 'climat' },
    { id: 'riv-st-etienne', nom: 'Rivière Saint-Étienne', type: 'rivière', note: 'Pont emporté par le cyclone Gamède (2007).', source: 'general' },
    { id: 'riv-galets', nom: 'Rivière des Galets', type: 'rivière', note: 'Sort de Mafate vers Le Port.', source: 'general' },
    { id: 'riv-marsouins', nom: 'Rivière des Marsouins', type: 'rivière', note: 'Est, Saint-Benoît.', source: 'general' }
  ];
  const ile = { superficie: 2512, diagonales: [75, 55], lat: -21.1, lon: 55.5, distances: { maurice: 210, madagascar: 800, paris: 9200 }, chefLieu: 'Saint-Denis', unesco: 'Pitons, cirques et remparts, patrimoine mondial depuis 2010', parcNational: 'créé le 5 mars 2007', note: 'Superficie et UNESCO : connaissance générale ; le reste : source « geo ».' };

  /* 5. Climat. */
  const climat = {
    type: 'Tropical humide, alizés d’est-sud-est (source « climat »).',
    saisons: [
      { id: 'ete', nom: 'Été austral, saison des pluies', mois: [12, 1, 2, 3, 4], note: 'Chaud et humide, dépressions et cyclones (saison cyclonique de novembre à avril, pic de janvier à mars).' },
      { id: 'hiver', nom: 'Hiver austral, saison sèche', mois: [5, 6, 7, 8, 9, 10, 11], note: 'Plus frais et sec ; gel possible au-dessus de 2 000 m, neige exceptionnelle au Piton des Neiges.' }
    ],
    /* Moyennes mensuelles côtières min/max en °C (source « climat », station non précisée). */
    cote: [[25, 33], [25, 33], [25, 33], [24, 32], [22, 30], [20, 29], [20, 28], [19, 28], [20, 28], [21, 29], [22, 31], [24, 32]],
    gradient: 0.6, /* °C perdus par 100 m (gradient moyen de l'atmosphère, connaissance générale). */
    pluie: { ouest: [500, 900], est: [2000, 4000], hautsAuVent: [4000, 8000], note: 'Côte de 900 mm à l’ouest à près de 2 m à l’est, plus de 4 m dans les Hauts, environ 7 m à Takamaka (source « climat »). Saint-Gilles : 500 à 600 mm.' },
    brises: 'Brise de mer le jour, brise de terre la nuit (des Hauts vers le littoral).',
    records: [
      { quoi: '1 825 mm en 24 h', ou: 'Foc-Foc (Cilaos)', quand: 'janvier 1966, cyclone Denise', source: 'general', note: 'Record mondial homologué par l’OMM.' },
      { quoi: '1,17 m en 12 h', ou: 'Grand Îlet', quand: 'janvier 1980, cyclone Hyacinthe', source: 'climat' },
      { quoi: '6,08 m en 15 jours', ou: 'Commerson', quand: '14 au 28 janvier 1980, Hyacinthe', source: 'climat' }
    ],
    cyclones: [['1948', 'cyclone de 1948', '165 morts'], ['1962', 'Jenny', '36 morts'], ['1966', 'Denise', 'record mondial de pluie'], ['1980', 'Hyacinthe', 'records de pluie'], ['1989', 'Firinga', '4 morts'], ['2002', 'Dina', 'dégâts très importants'], ['2007', 'Gamède', '2 morts, pont de la Rivière Saint-Étienne détruit']].map(([an, nom, bilan]) => ({ an, nom, bilan })),
    alertes: [
      { id: 'vigilance', nom: 'Vigilance cyclonique', conseil: 'Se tenir informé, préparer le kit.' },
      { id: 'orange', nom: 'Alerte orange', conseil: 'Écoles fermées, rentrer les objets.' },
      { id: 'rouge', nom: 'Alerte rouge', conseil: 'Interdiction de circuler, rester à l’abri.' },
      { id: 'violette', nom: 'Alerte violette', conseil: 'Confinement strict, secours seuls autorisés.' }
    ],
    alertesSource: 'general'
  };

  function etageAt(alt, cote) {
    if (alt < 50) return 'littoral';
    if (alt >= 1900) return 'altimontain';
    if (alt >= 1400 && cote !== 'est') return 'tamarinaie';
    if (alt >= 800) return 'montagne';
    return cote === 'ouest' ? 'semiSeche' : 'basseHumide';
  }
  function plantesPour(etage) { return ALL_VEG.filter(v => !v.etages || v.etages.includes(etage)); }
  function chercher(q, liste = ALL_VEG) { const s = slug(q || ''); return s ? liste.filter(v => slug(v.nom + ' ' + v.sci + ' ' + (v.creole || '') + ' ' + (v.famille || '')).includes(s)) : liste.slice(); }

  return { VERSION: '1.0.0', SOURCES, vegetation: ALL_VEG, indigenes: vegetation, etages: ETAGES, faune, eteints: ETEINTS, habitants, relief, ile, climat, etageAt, plantesPour, chercher, slug };
});
