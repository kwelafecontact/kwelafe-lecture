/*!
 * KwFX Professeur v1.0 : « Profésèr Péi », le professeur de La Réunion du cœur de KwFX (12 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Décision de KWélafé : un professeur qui connaît l'île, intégré au cœur de KwFX, pour aider à concevoir et réaliser les jeux sur le thème
 * de La Réunion. Il sert à CRÉER un jeu (iakwfx, Claude, le Directeur d'effets), pas à parler au joueur : aucune voix, aucun minuteur,
 * aucune récompense. Il a une règle d'or : il ne devine pas. Chaque fait porte son niveau de preuve.
 *   « source » : relevé dans une source publique consultée le 12 déc. 2026 (nommée dans le fait) ;
 *   « repère » : connaissance courante, à faire valider avant usage scolaire (le professeur le dit toujours).
 * Quand deux sources se contredisent, le fait garde les deux valeurs (champ `divergence`) : on ne tranche pas en silence.
 *
 *   KwFX_PROFESSEUR.presenter()                 // { nom, role, accueil, principes }
 *   KwFX_PROFESSEUR.domaines()                  // les domaines de savoir : géographie, histoire, faune, flore, volcan, risques, langue, culture, savoir-faire
 *   KwFX_PROFESSEUR.consulter('faune')          // les faits d'un domaine
 *   KwFX_PROFESSEUR.repondre('papangue')        // { trouve, faits, aChercher } : cherche dans les faits, sinon dit « je ne sais pas » et où chercher
 *   KwFX_PROFESSEUR.conseiller({ theme, public, mecaniques })  // la feuille de route avant de construire un jeu (faits, pièges, piliers, mots créoles, 5 mécaniques ou plus)
 *   KwFX_PROFESSEUR.relire(texte)               // { ok, remarques } : pièges de fond (dodo, volcan actif, dates), tirets longs, ton sec
 *   KwFX_PROFESSEUR.verifierJeu(fiche)          // { note, sur: 100, regles } : les règles permanentes de Kwélafé lues dans la fiche du jeu
 *   KwFX_PROFESSEUR.questions(domaine, n, graine) // questions de quiz sourcées (une bonne réponse, trois fausses, explication)
 *   KwFX_PROFESSEUR.mot(motCreole)              // un mot créole de la liste du professeur (graphie à faire valider : Lofis la lang kréol)
 *   KwFX_PROFESSEUR.inscrire()                  // range le savoir dans la mémoire d'iakwfx (appelé tout seul au chargement)
 *
 * Honnêteté : ce sont des fiches de connaissance, pas une mesure de jeu. Le professeur ne remplace ni l'AVE2M, ni le Parc national, ni la SEOR,
 * ni l'Observatoire volcanologique, ni Lofis la lang kréol : il dit où aller chercher. Non testé sur iPhone ni iPad (aucun rendu, que du texte).
 */
(function (global) {
  'use strict';
  if (global.KwFX_PROFESSEUR) return;
  var VERSION = '1.0', DATE = '2026-12-12', NOM = 'Profésèr Péi';
  var appels = { conseiller: 0, relire: 0, verifierJeu: 0, questions: 0, repondre: 0 };

  var DOMAINES = {
    geographie: { nom: 'Géographie', mots: /carte|g[ée]ograph|commune|cirque|mafate|salazie|cilaos|rempart|lagon|[îi]le|littoral|c[ôo]te|relief|altitude|route|ville|village/i, piliers: ['richesse', 'patrimoine'] },
    histoire: { nom: 'Histoire', mots: /histoire|esclav|abolition|engag|bourbon|mascarin|colon|marron|1848|1946|lontan|[ée]poque|autrefois|chemin de fer|train|port|pirate|trajectoire/i, piliers: ['histoire', 'gardien'] },
    faune: { nom: 'Faune', mots: /faune|animal|oiseau|p[ée]trel|papangue|tuit|tec-?tec|paille|gecko|l[ée]zard|poisson|baleine|insecte|gu[êe]pe|abeille|moustique|tangue|tortue|requin|bichique/i, piliers: ['nature', 'gardien'] },
    flore: { nom: 'Flore', mots: /flore|plante|arbre|fleur|for[êe]t|fruit|l[ée]gume|jardin|potager|champ|tamarin|vacoa|flamboyant|filao|letchi|mangue|vanille|envahissant|botani/i, piliers: ['nature', 'patrimoine'] },
    volcan: { nom: 'Volcan', mots: /volcan|lave|fournaise|piton|[ée]ruption|enclos|cratère|crat[ée]re|basalte/i, piliers: ['richesse', 'nature'] },
    risques: { nom: 'Risques et météo', mots: /cyclone|m[ée]t[ée]o|pluie|vent|alerte|crue|ravine|sécheresse|secheresse|risque|pr[ée]fecture|crise|tempête|tempete/i, piliers: ['gardien', 'richesse'] },
    langue: { nom: 'Langue créole', mots: /cr[ée]ole|kr[ée]ol|langue|mot|proverbe|sirandane|fonnk[èe]r|po[ée]sie|dictionnaire|expression/i, piliers: ['langue', 'patrimoine'] },
    culture: { nom: 'Culture et fêtes', mots: /culture|f[êe]te|maloya|s[ée]ga|kabar|dipavali|cavadee|marche sur le feu|musique|danse|croyance|conte|kaz|case|habitat|tradition/i, piliers: ['patrimoine', 'langue'] },
    savoirfaire: { nom: 'Savoir-faire et cuisine', mots: /cuisine|recette|cari|rougail|achard|atelier|artisan|m[ée]tier|canne|sucre|g[ée]ranium|caf[ée]|distill|vacoa|tressage|miel|pilon|moulin|ferme|march[ée]/i, piliers: ['patrimoine', 'richesse'] }
  };

  /* niveau : 'source' (relevé dans une source nommée) ou 'repère' (connaissance courante, à faire valider). */
  var FAITS = [
    { id: 'geo-situation', d: 'geographie', niveau: 'source', texte: 'La Réunion est une île volcanique de l\'océan Indien, à environ 200 km au sud-ouest de Maurice et à l\'est de Madagascar.',
      source: 'UNESCO, évaluation UICN 2010 (n° 1317)', divergence: 'Distance à Madagascar : 750 km selon l\'évaluation UICN, 560 km selon Larousse. Dire « environ 700 km » ou ne pas chiffrer.' },
    { id: 'geo-massifs', d: 'geographie', niveau: 'source', texte: 'L\'île est formée de deux massifs volcaniques : le Piton des Neiges au nord-ouest (endormi) et le Piton de la Fournaise au sud-est (actif).',
      source: 'UNESCO, évaluation UICN 2010' },
    { id: 'geo-altitudes', d: 'geographie', niveau: 'source', texte: 'Le Piton des Neiges culmine à environ 3 070 m et le Piton de la Fournaise à 2 632 m.',
      source: 'Parc national de La Réunion ; fiche UNESCO', divergence: 'Piton des Neiges : 3 069, 3 070 ou 3 071 m selon les documents ; Fournaise : 2 631 ou 2 632 m. Écrire « environ 3 070 m » et « 2 632 m ».' },
    { id: 'geo-cirques', d: 'geographie', niveau: 'repère', texte: 'Trois cirques entourent le Piton des Neiges : Mafate, Salazie et Cilaos.', source: 'Connaissance courante (la fiche UNESCO parle de trois cirques)' },
    { id: 'geo-superficie', d: 'geographie', niveau: 'repère', texte: 'La Réunion mesure environ 2 512 km² et compte 24 communes ; le chef-lieu est Saint-Denis.', source: 'Larousse (chef-lieu) ; superficie et communes à valider' },
    { id: 'geo-parc', d: 'geographie', niveau: 'source', texte: 'Le Parc national de La Réunion a été créé en 2007 ; le cœur du parc couvre environ 40 à 42 % de l\'île. Les « Pitons, cirques et remparts de l\'île de La Réunion » sont inscrits au patrimoine mondial de l\'UNESCO depuis le 1er août 2010.',
      source: 'INSEE Réunion ; UNESCO ; UICN', divergence: 'Part de l\'île : 40 % (UNESCO) ou 42 % (INSEE, UICN). Dire « environ 40 % ».' },
    { id: 'geo-capitale', d: 'geographie', niveau: 'source', texte: 'Saint-Denis remplace Saint-Paul comme capitale en 1738.', source: 'INSEE Réunion, fiche Histoire' },
    { id: 'his-noms', d: 'histoire', niveau: 'source', texte: 'Les noms de l\'île : Mascarin (1642), Bourbon (1649), La Réunion (1793), Bonaparte (1806), Bourbon à nouveau (1810), puis La Réunion pour de bon en 1848.',
      source: 'Université Laval (CEFAN) ; WorldStatesmen', divergence: 'Les dates de prise de possession varient selon les sources (1638, 1642, 1649). Pour un jeu, garder 1649 pour « Bourbon ».' },
    { id: 'his-peuplement', d: 'histoire', niveau: 'source', texte: 'Le peuplement durable de l\'île commence dans les années 1660.', source: 'INSEE Réunion (vers 1665)',
      divergence: 'Certains ouvrages donnent 1663, l\'INSEE parle d\'une vingtaine de personnes vers 1665. Ne pas écrire de date précise sans choisir une source.' },
    { id: 'his-abolition', d: 'histoire', niveau: 'source', texte: 'Sarda Garriga débarque à Saint-Denis le 13 octobre 1848 avec le décret d\'abolition ; l\'abolition de l\'esclavage est proclamée le 20 décembre 1848, soit environ 62 000 personnes libérées. Le 20 décembre est férié à La Réunion (Fèt Kaf).',
      source: 'INSEE Réunion ; ministère de la Culture (archéologie)', divergence: 'Parler de « personnes réduites en esclavage », jamais seulement d\'« esclaves ».' },
    { id: 'his-dpt', d: 'histoire', niveau: 'source', texte: 'La Réunion devient un département français en 1946.', source: 'Larousse ; ministère de la Culture' },
    { id: 'his-britannique', d: 'histoire', niveau: 'source', texte: 'L\'île est occupée par les Britanniques de 1810 à 1815.', source: 'WorldStatesmen' },
    { id: 'his-albius', d: 'histoire', niveau: 'repère', texte: 'En 1841, Edmond Albius, un garçon de 12 ans réduit en esclavage, trouve le geste de pollinisation manuelle de la vanille.', source: 'Connaissance courante, à sourcer (Musée de Villèle, Parc national)' },
    { id: 'his-engagisme', d: 'histoire', niveau: 'repère', texte: 'Après 1848, des travailleurs engagés venus d\'Inde, d\'Afrique et de Madagascar arrivent pour les plantations.', source: 'INSEE Réunion (début de phrase relevé) ; détail à valider' },
    { id: 'fau-barau', d: 'faune', niveau: 'source', texte: 'Le pétrel de Barau (Pterodroma baraui) niche seulement à La Réunion, dans des terriers à plus de 2 200 m ; espèce « en danger » (EN) sur la liste rouge. Les jeunes s\'envolent en avril et mai.',
      source: 'SEOR / Ornithologie ; ONF ; Parc national' },
    { id: 'fau-noir', d: 'faune', niveau: 'source', texte: 'Le pétrel noir de Bourbon (Pseudobulweria aterrima) est « en danger critique d\'extinction » (CR).', source: 'CNPN, avis du 22 avril 2021 ; Parc national' },
    { id: 'fau-tuittuit', d: 'faune', niveau: 'source', texte: 'Le tuit-tuit est l\'échenilleur de La Réunion (Coracina newtoni), « en danger critique » (CR) ; il se reproduit entre août et mars.', source: 'Parc national de La Réunion ; DEAL' },
    { id: 'fau-papangue', d: 'faune', niveau: 'source', texte: 'Le papangue est le busard de Maillard (Circus maillardi), espèce protégée.', source: 'DEAL Réunion, affiche des espèces protégées' },
    { id: 'fau-lezard', d: 'faune', niveau: 'source', texte: 'Le lézard vert des forêts (Phelsuma borbonica) et la vanesse de Bourbon (Antanartia borbonica) figurent parmi les espèces protégées de la faune réunionnaise.', source: 'DEAL Réunion, affiche des espèces protégées' },
    { id: 'fau-chats', d: 'faune', niveau: 'source', texte: 'Les chats errants sont une menace pour les oiseaux marins qui nichent dans le cœur du parc.', source: 'Parc national de La Réunion, stratégie de régulation des chats' },
    { id: 'fau-paille', d: 'faune', niveau: 'repère', texte: 'Le paille-en-queue (Phaethon lepturus) est un oiseau marin blanc à longues plumes caudales, emblème de l\'île.', source: 'Connaissance courante, à valider (SEOR)' },
    { id: 'fau-introduits', d: 'faune', niveau: 'repère', texte: 'Le tangue (tenrec) est un animal introduit de Madagascar ; le dodo, lui, vivait à Maurice et jamais à La Réunion.', source: 'Connaissance courante, à valider' },
    { id: 'flo-envahissantes', d: 'flore', niveau: 'source', texte: 'Les espèces exotiques envahissantes sont reconnues comme la plus grande menace pour le bien inscrit à l\'UNESCO.', source: 'UICN, World Heritage Outlook' },
    { id: 'flo-exemples', d: 'flore', niveau: 'repère', texte: 'Exemples d\'envahissantes : la vigne marronne (Rubus alceifolius) et le choka vert (Furcraea foetida) ; le tamarin des Hauts (Acacia heterophylla) est au contraire une plante d\'ici.', source: 'Connaissance courante, à valider (Parc national, CBNM)' },
    { id: 'flo-introduites', d: 'flore', niveau: 'repère', texte: 'Le flamboyant et le filao sont des arbres introduits qui font aujourd\'hui partie du paysage.', source: 'Connaissance courante, à valider' },
    { id: 'flo-letchi', d: 'flore', niveau: 'repère', texte: 'Le letchi mûr est rouge ; la récolte se fait autour de novembre à janvier.', source: 'Connaissance courante, à valider (Chambre d\'agriculture)' },
    { id: 'vol-neiges', d: 'volcan', niveau: 'source', texte: 'Le Piton des Neiges est endormi : ses dernières coulées datent d\'il y a environ 12 000 ans.', source: 'Parc national de La Réunion ; france.fr' },
    { id: 'vol-fournaise', d: 'volcan', niveau: 'source', texte: 'Le Piton de la Fournaise est un volcan très actif à 2 632 m ; les deux massifs viennent d\'un même point chaud.', source: 'UNESCO ; Parc national' },
    { id: 'vol-surveillance', d: 'volcan', niveau: 'repère', texte: 'L\'Observatoire volcanologique du Piton de la Fournaise surveille le volcan ; les éruptions ont lieu le plus souvent dans l\'Enclos Fouqué.', source: 'Connaissance courante, à valider (OVPF, IPGP)' },
    { id: 'ris-cyclones', d: 'risques', niveau: 'repère', texte: 'La saison cyclonique dure en gros de novembre à avril, avec un pic de janvier à mars.', source: 'Connaissance courante, à valider (Météo-France)' },
    { id: 'ris-alertes', d: 'risques', niveau: 'repère', texte: 'Les niveaux d\'alerte cyclonique de Météo-France à La Réunion : pré-alerte, alerte orange, alerte rouge, alerte violette, puis alerte grise après le passage.', source: 'Connaissance courante, à valider (préfecture, Météo-France)' },
    { id: 'lan-graphie', d: 'langue', niveau: 'repère', texte: 'Le créole réunionnais s\'écrit dans la graphie de l\'Académie de La Réunion (Lofis la lang kréol).', source: 'Règle de la maison, Lofis la lang kréol' },
    { id: 'lan-genres', d: 'langue', niveau: 'repère', texte: 'Une sirandane est une devinette ; le fonnkèr est la poésie orale.', source: 'Connaissance courante, à valider' },
    { id: 'cul-maloya', d: 'culture', niveau: 'repère', texte: 'Le maloya est inscrit au patrimoine culturel immatériel de l\'UNESCO depuis 2009.', source: 'Connaissance courante, à valider (UNESCO)' },
    { id: 'cul-fetes', d: 'culture', niveau: 'repère', texte: 'La Réunion fait vivre ensemble plusieurs traditions : Dipavali, Cavadee, marche sur le feu, Fèt Kaf.', source: 'Connaissance courante, à valider' },
    { id: 'cul-kaz', d: 'culture', niveau: 'repère', texte: 'La kaz créole se reconnaît à sa varangue, ses lambrequins découpés et, à l\'origine, ses bardeaux de bois.', source: 'Connaissance courante, à valider (Fondation pour le patrimoine)' },
    { id: 'sav-cultures', d: 'savoirfaire', niveau: 'repère', texte: 'Cultures et produits emblématiques : canne à sucre, vanille Bourbon, géranium rosat, vétiver, ylang-ylang, café Bourbon pointu, letchi.', source: 'Connaissance courante, à valider (Chambre d\'agriculture)' },
    { id: 'sav-cuisine', d: 'savoirfaire', niveau: 'repère', texte: 'Plats et accompagnements : cari, rougail saucisse, achards, bouchons, samoussas, bonbon piment.', source: 'Connaissance courante, à valider' }
  ];

  var PIEGES = [
    { d: 'faune', test: /dodo/i, remarque: 'Le dodo vivait à Maurice, pas à La Réunion. Citer le solitaire de La Réunion seulement avec une source.' },
    { d: 'volcan', test: /piton des neiges[^.]{0,60}(actif|[ée]ruption|en [ée]ruption)/i, remarque: 'Le Piton des Neiges est endormi ; le volcan actif est le Piton de la Fournaise.' },
    { d: 'volcan', test: /fournaise[^.]{0,60}([ée]teint|endormi)/i, remarque: 'Le Piton de la Fournaise est un volcan actif, pas éteint.' },
    { d: 'volcan', test: /fournaise[^.]{0,50}\b3\s?0\d\d\s?m/i, remarque: 'Le Piton de la Fournaise mesure 2 632 m ; c\'est le Piton des Neiges qui dépasse 3 000 m.' },
    { d: 'flore', test: /letchi[^.]{0,30}(dor[ée]|jaune)/i, remarque: 'Le letchi des jeux Kwélafé est le vrai letchi rouge, pas un letchi doré.' },
    { d: 'histoire', test: /(les|des) esclaves/i, remarque: 'Préférer « personnes réduites en esclavage » à « esclaves », et nommer les personnes réelles quand on le peut.' },
    { d: 'histoire', test: /abolition[^.]{0,40}1946|1946[^.]{0,40}abolition/i, remarque: 'L\'abolition date de 1848 ; 1946 est la départementalisation.' },
    { d: 'geographie', test: /\bDOM-TOM\b/, remarque: 'Écrire « outre-mer » ou « département d\'outre-mer » plutôt que DOM-TOM.' },
  ];

  var MECANIQUES = [
    { id: 'trier', nom: 'Trier et classer', d: ['faune', 'flore', 'savoirfaire'], idee: 'Ranger des espèces, des étapes ou des objets dans la bonne famille, avec une fiche à chaque bon rangement.' },
    { id: 'placer', nom: 'Placer sur la carte', d: ['geographie', 'histoire'], idee: 'Poser les communes, cirques ou lieux d\'un épisode sur la carte de l\'île, sans minuteur.' },
    { id: 'chronologie', nom: 'Remettre dans l\'ordre', d: ['histoire', 'savoirfaire'], idee: 'Ordonner des événements ou les étapes d\'un savoir-faire.' },
    { id: 'enquete', nom: 'Enquête à indices', d: ['histoire', 'culture', 'langue'], idee: 'Trouver un lieu, un personnage ou un mot grâce à des indices qui s\'ouvrent un par un.' },
    { id: 'observer', nom: 'Observer et recenser', d: ['faune', 'flore', 'volcan'], idee: 'Repérer au bon moment et au bon endroit (heure, altitude, saison) puis noter dans un carnet.' },
    { id: 'soigner', nom: 'Replanter et soigner', d: ['flore', 'faune'], idee: 'Arracher une envahissante, replanter une plante d\'ici, voir revenir un animal.' },
    { id: 'defendre', nom: 'Protéger un site', d: ['faune', 'risques', 'flore'], idee: 'Éteindre une lumière, poser une barrière, calmer une menace : le joueur a toujours le pouvoir d\'agir.' },
    { id: 'gerer', nom: 'Gérer des ressources', d: ['savoirfaire', 'risques', 'flore'], idee: 'Eau, récolte, stock : des choix qui ont des conséquences douces et visibles.' },
    { id: 'fabriquer', nom: 'Fabriquer étape par étape', d: ['savoirfaire', 'culture'], idee: 'Suivre un vrai procédé (distiller, tresser, moudre) avec réglages et pourquoi.' },
    { id: 'memory', nom: 'Paires et memory', d: ['langue', 'faune', 'flore'], idee: 'Associer un animal ou une plante à son nom créole et à sa fiche.' },
    { id: 'devinette', nom: 'Devinettes (sirandane)', d: ['langue', 'culture'], idee: 'Deviner, puis découvrir l\'explication et le mot créole.' },
    { id: 'rythme', nom: 'Rythme', d: ['culture'], idee: 'Suivre un rythme de percussion, sans note de ratage humiliante.' },
    { id: 'meteo', nom: 'Prévoir la météo', d: ['risques', 'geographie'], idee: 'Lire les niveaux d\'alerte et préparer la kaz, le jardin ou la route avant le cyclone.' },
    { id: 'transporter', nom: 'Transporter et livrer', d: ['geographie', 'savoirfaire'], idee: 'Livrer d\'une commune à l\'autre en respectant le relief et la météo.' },
    { id: 'tracer', nom: 'Tracer un chemin', d: ['geographie', 'volcan'], idee: 'Dessiner le chemin de la lave, d\'une randonnée ou d\'une ravine.' },
    { id: 'construire', nom: 'Assembler et construire', d: ['culture', 'savoirfaire'], idee: 'Reconstruire une kaz, un outil, un pilon, pièce par pièce.' },
    { id: 'photo', nom: 'Prendre en photo', d: ['faune', 'flore'], idee: 'Cadrer un oiseau ou une plante au bon moment, sans le déranger.' },
    { id: 'explorer', nom: 'Explorer librement', d: ['geographie', 'volcan', 'faune'], idee: 'Se déplacer sur une carte ou en vol et ouvrir des fiches en chemin.' }
  ];

  var MOTS = [
    { mot: 'lontan', sens: 'autrefois, dans le temps' }, { mot: 'kaz', sens: 'maison' }, { mot: 'zoizo', sens: 'oiseau' },
    { mot: 'fonnkèr', sens: 'poésie' }, { mot: 'sirandane', sens: 'devinette' }, { mot: 'kosa', sens: 'quoi, qu\'est-ce que' },
    { mot: 'oussa', sens: 'où' }, { mot: 'pou kwé', sens: 'pourquoi' }, { mot: 'péi', sens: 'd\'ici, du pays' },
    { mot: 'ti', sens: 'petit' }, { mot: 'bonzour', sens: 'bonjour' }, { mot: 'ansanm', sens: 'ensemble' }
  ];

  var QUESTIONS = [
    { d: 'geographie', q: 'Quel est le point culminant de La Réunion ?', b: 'Le Piton des Neiges', f: ['Le Piton de la Fournaise', 'Le Maïdo', 'Le Grand Bénare'], e: 'Le Piton des Neiges culmine à environ 3 070 m. Le Piton de la Fournaise mesure 2 632 m.', fait: 'geo-altitudes' },
    { d: 'volcan', q: 'Quel volcan de l\'île est actif ?', b: 'Le Piton de la Fournaise', f: ['Le Piton des Neiges', 'Le Grand Bénare', 'Le Maïdo'], e: 'Le Piton des Neiges est endormi, la Fournaise est très active.', fait: 'geo-massifs' },
    { d: 'volcan', q: 'Depuis combien de temps le Piton des Neiges n\'a-t-il plus de coulées ?', b: 'Environ 12 000 ans', f: ['Environ 120 ans', 'Environ 1 200 ans', 'Il est en éruption chaque année'], e: 'Ses dernières coulées datent d\'il y a environ 12 000 ans.', fait: 'vol-neiges' },
    { d: 'geographie', q: 'Combien de grands cirques entourent le Piton des Neiges ?', b: 'Trois : Mafate, Salazie et Cilaos', f: ['Deux', 'Cinq', 'Un seul'], e: 'Mafate, Salazie et Cilaos sont les trois grands cirques.', fait: 'geo-cirques' },
    { d: 'geographie', q: 'Quelle ville est le chef-lieu de La Réunion ?', b: 'Saint-Denis', f: ['Saint-Pierre', 'Saint-Paul', 'Le Port'], e: 'Saint-Denis est le chef-lieu.', fait: 'geo-superficie' },
    { d: 'geographie', q: 'En quelle année le Parc national de La Réunion a-t-il été créé ?', b: '2007', f: ['1946', '1981', '2019'], e: 'Le parc date de 2007 ; l\'UNESCO a inscrit les pitons, cirques et remparts en 2010.', fait: 'geo-parc' },
    { d: 'geographie', q: 'En quelle année l\'UNESCO a-t-elle inscrit les pitons, cirques et remparts ?', b: '2010', f: ['2007', '1848', '2020'], e: 'L\'inscription date du 1er août 2010.', fait: 'geo-parc' },
    { d: 'histoire', q: 'Quelle date rappelle l\'abolition de l\'esclavage à La Réunion ?', b: 'Le 20 décembre 1848', f: ['Le 14 juillet 1789', 'Le 19 mars 1946', 'Le 13 octobre 1848'], e: 'Sarda Garriga arrive le 13 octobre, l\'abolition est proclamée le 20 décembre 1848.', fait: 'his-abolition' },
    { d: 'histoire', q: 'Qui proclame l\'abolition de l\'esclavage à La Réunion ?', b: 'Sarda Garriga', f: ['Edmond Albius', 'Jacques de Pronis', 'Flacourt'], e: 'Joseph Napoléon Sébastien Sarda Garriga était commissaire général de la République.', fait: 'his-abolition' },
    { d: 'histoire', q: 'Quel nom l\'île reçoit-elle en 1649 ?', b: 'Bourbon', f: ['Bonaparte', 'Mascarin', 'Maurice'], e: 'Flacourt la nomme Bourbon en 1649. Elle portera aussi les noms Bonaparte (1806) et La Réunion.', fait: 'his-noms' },
    { d: 'histoire', q: 'Quel nom l\'île porte-t-elle de 1806 à 1810 ?', b: 'Île Bonaparte', f: ['Île Mascarin', 'Île de France', 'Île Maurice'], e: 'Elle est rebaptisée Bonaparte en 1806, puis redevient Bourbon en 1810.', fait: 'his-noms' },
    { d: 'histoire', q: 'En quelle année La Réunion devient-elle un département français ?', b: '1946', f: ['1848', '1793', '2007'], e: 'La départementalisation date de 1946.', fait: 'his-dpt' },
    { d: 'histoire', q: 'Quelle ville devient la capitale en 1738 ?', b: 'Saint-Denis', f: ['Saint-Paul', 'Saint-Pierre', 'Saint-Louis'], e: 'Saint-Denis remplace Saint-Paul.', fait: 'geo-capitale' },
    { d: 'faune', q: 'Le tuit-tuit est le nom courant de quel oiseau ?', b: 'L\'échenilleur de La Réunion', f: ['Le busard de Maillard', 'Le pétrel de Barau', 'Le paille-en-queue'], e: 'Le tuit-tuit, ou échenilleur de La Réunion, est en danger critique.', fait: 'fau-tuittuit' },
    { d: 'faune', q: 'Le papangue est le nom courant de quel oiseau ?', b: 'Le busard de Maillard', f: ['L\'échenilleur de La Réunion', 'Le pétrel noir de Bourbon', 'Le tec-tec'], e: 'Le papangue est le busard de Maillard.', fait: 'fau-papangue' },
    { d: 'faune', q: 'Où le pétrel de Barau niche-t-il ?', b: 'Dans des terriers en altitude, à plus de 2 200 m', f: ['Sur les plages du lagon', 'Dans les arbres du littoral', 'Sur les toits de Saint-Denis'], e: 'Il ne se reproduit qu\'à La Réunion, dans des terriers d\'altitude.', fait: 'fau-barau' },
    { d: 'faune', q: 'Quel oiseau disparu vivait à Maurice, et pas à La Réunion ?', b: 'Le dodo', f: ['Le papangue', 'Le tuit-tuit', 'Le paille-en-queue'], e: 'Le dodo vivait à Maurice.', fait: 'fau-introduits' },
    { d: 'faune', q: 'Quelle menace pèse sur les oiseaux marins qui nichent dans le cœur du parc ?', b: 'Les chats errants', f: ['Les vagues de chaleur seulement', 'Les touristes en bateau', 'Le sel de la mer'], e: 'Le Parc national régule les chats errants pour protéger les pétrels et le tuit-tuit.', fait: 'fau-chats' },
    { d: 'flore', q: 'Selon l\'UICN, quelle est la plus grande menace pour le bien classé à l\'UNESCO ?', b: 'Les espèces exotiques envahissantes', f: ['Les cyclones', 'Le tourisme à pied', 'Les cultures de letchi'], e: 'Les envahissantes (vigne marronne, choka vert...) étouffent les plantes d\'ici.', fait: 'flo-envahissantes' },
    { d: 'langue', q: 'Qu\'est-ce qu\'une sirandane ?', b: 'Une devinette', f: ['Une danse', 'Un plat', 'Un instrument'], e: 'Les sirandanes sont des devinettes du créole réunionnais.', fait: 'lan-genres' },
    { d: 'langue', q: 'Le fonnkèr, c\'est quoi ?', b: 'La poésie', f: ['Le marché', 'La musique des cirques', 'Un fruit'], e: 'Le fonnkèr désigne la poésie orale en créole.', fait: 'lan-genres' },
    { d: 'culture', q: 'Quelle musique réunionnaise est inscrite à l\'UNESCO ?', b: 'Le maloya', f: ['Le fado', 'Le flamenco', 'Le zouk'], e: 'Le maloya est inscrit depuis 2009 (à valider sur le site de l\'UNESCO).', fait: 'cul-maloya' },
    { d: 'risques', q: 'À quelle période se situe la saison cyclonique ?', b: 'De novembre à avril environ', f: ['De mai à juillet', 'De juillet à septembre', 'Toute l\'année sans pause'], e: 'Elle culmine de janvier à mars (à valider avec Météo-France).', fait: 'ris-cyclones' },
    { d: 'histoire', q: 'Quel geste Edmond Albius invente-t-il en 1841 ?', b: 'La pollinisation à la main de la vanille', f: ['La distillation du géranium', 'Le tressage du vacoa', 'La coupe de la canne'], e: 'Il avait 12 ans (à sourcer avant usage scolaire).', fait: 'his-albius' }
  ];

  var REGLES = [
    { id: 'niveaux', texte: '150 questions ou niveaux au minimum', ok: function (f) { return (f.niveaux || 0) >= 150; } },
    { id: 'mecaniques', texte: '5 mécaniques de gameplay différentes au minimum', ok: function (f) { return (f.mecaniques || []).length >= 5; } },
    { id: 'educatif', texte: 'Éducatif et amusant en même temps : au moins une vraie notion apprise par niveau', ok: function (f) { return f.educatif === true; } },
    { id: 'drapeau', texte: 'Drapeau Lo Mahavéli dans le menu', ok: function (f) { return f.drapeau === true; } },
    { id: 'letchi', texte: 'Letchi précieux toutes les 3 à 5 minutes de jeu (letchi rouge)', ok: function (f) { return f.letchiPrecieuxMin >= 3 && f.letchiPrecieuxMin <= 5; } },
    { id: 'gardiens', texte: 'Fiche Gardiens de l\'île déclarée (préservation et valorisation)', ok: function (f) { return f.gardiens === true; } },
    { id: 'perf', texte: 'Branché sur KwFX Perf', ok: function (f) { return f.perf === true; } },
    { id: 'coeur', texte: 'Cœur KwFX chargé', ok: function (f) { return f.coeur === true; } },
    { id: 'sansvoix', texte: 'Aucune voix, aucun minuteur culpabilisant, aucun achat caché', ok: function (f) { return !f.voix && !f.pression && !f.achatCache; } },
    { id: 'faits', texte: 'Faits vérifiés avec le professeur, repères signalés à valider', ok: function (f) { return f.faitsVerifies === true; } },
    { id: 'creole', texte: 'Créole écrit dans la graphie de l\'Académie de La Réunion', ok: function (f) { return f.creoleAcademie === true; } },
    { id: 'lien', texte: 'Lien kwelafeproduction.com visible', ok: function (f) { return f.lienSite === true; } },
    { id: 'animations', texte: 'Animations non coupées par « Réduire les animations »', ok: function (f) { return f.animationsToujours === true; } },
    { id: 'ecrans', texte: 'Aucun chevauchement en paysage et en portrait (captures)', ok: function (f) { return f.capturesSansChevauchement === true; } }
  ];

  function norm(s) { return String(s || '').toLowerCase().normalize ? String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : String(s || '').toLowerCase(); }
  function presenter() {
    return {
      nom: NOM, version: VERSION,
      role: 'Professeur de La Réunion du cœur de KwFX : il aide à concevoir et à réaliser les jeux sur le thème de l\'île.',
      accueil: 'Bonzour ! Je connais bien l\'île, ses cirques, son volcan, sa faune, sa langue et ses savoir-faire. Dis-moi le thème de ton jeu : je te donne les faits sûrs, les pièges et les idées.',
      principes: [
        'Je ne devine pas : chaque fait dit s\'il vient d\'une source ou d\'un simple repère à faire valider.',
        'Quand deux sources se contredisent, je garde les deux et je le dis.',
        'Je préfère protéger, transmettre et célébrer plutôt que détruire.',
        'Aucune voix, aucun minuteur qui met la pression, aucune récompense cachée.',
        'Le créole s\'écrit dans la graphie de l\'Académie de La Réunion.'
      ]
    };
  }
  function domaines() { return Object.keys(DOMAINES).map(function (k) { return { id: k, nom: DOMAINES[k].nom, faits: FAITS.filter(function (f) { return f.d === k; }).length }; }); }
  function consulter(d) { return FAITS.filter(function (f) { return f.d === d; }); }
  function domainesDe(texte) {
    var t = String(texte || ''), r = [];
    Object.keys(DOMAINES).forEach(function (k) { if (DOMAINES[k].mots.test(t)) r.push(k); });
    return r;
  }
  var SOURCES = {
    geographie: ['Parc national de La Réunion', 'INSEE Réunion', 'IGN'], histoire: ['Archives départementales de La Réunion', 'Musée de Villèle', 'INSEE Réunion, fiche Histoire'],
    faune: ['SEOR', 'AVE2M', 'Parc national de La Réunion', 'DEAL Réunion (espèces protégées)'], flore: ['Conservatoire botanique national de Mascarin', 'Parc national de La Réunion', 'ONF'],
    volcan: ['Observatoire volcanologique du Piton de la Fournaise (OVPF)', 'Parc national de La Réunion'], risques: ['Météo-France La Réunion', 'Préfecture de La Réunion'],
    langue: ['Lofis la lang kréol (Académie de La Réunion)', 'Dictionnaires et sites de référence du créole réunionnais'], culture: ['UNESCO (patrimoine immatériel)', 'Fondation pour le patrimoine'],
    savoirfaire: ['Chambre d\'agriculture de La Réunion', 'Artisans et associations du métier concerné']
  };
  function repondre(question) {
    appels.repondre++;
    var mots = norm(question).split(/[^a-z0-9]+/).filter(function (m) { return m.length > 3; }), notes = [];
    FAITS.forEach(function (f) {
      var t = norm(f.texte + ' ' + f.id), n = 0; mots.forEach(function (m) { if (t.indexOf(m) >= 0) n++; });
      if (n) notes.push({ f: f, n: n });
    });
    notes.sort(function (a, b) { return b.n - a.n; });
    var faits = notes.slice(0, 4).map(function (x) { return x.f; });
    var ds = domainesDe(question), aChercher = [];
    ds.forEach(function (d) { (SOURCES[d] || []).forEach(function (s) { if (aChercher.indexOf(s) < 0) aChercher.push(s); }); });
    return {
      trouve: faits.length > 0, faits: faits,
      aValider: faits.filter(function (f) { return f.niveau !== 'source'; }).map(function (f) { return f.id; }),
      message: faits.length ? 'Voici ce que je sais. Les faits marqués « repère » sont à faire valider.' : 'Je n\'ai pas cette fiche et je ne veux pas deviner. Voici où chercher.',
      aChercher: aChercher
    };
  }
  function brassage(n, graine) {
    var s = (graine || 1) >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function questions(d, n, graine) {
    appels.questions++;
    var alea = brassage(0, graine || 7), liste = QUESTIONS.filter(function (q) { return !d || q.d === d; }).slice();
    for (var i = liste.length - 1; i > 0; i--) { var j = Math.floor(alea() * (i + 1)), t = liste[i]; liste[i] = liste[j]; liste[j] = t; }
    return liste.slice(0, n || liste.length).map(function (q) {
      var opts = [q.b].concat(q.f);
      for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(alea() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
      var fait = FAITS.filter(function (x) { return x.id === q.fait; })[0];
      return { domaine: q.d, question: q.q, options: opts, bonne: q.b, explication: q.e, fait: q.fait, niveau: fait ? fait.niveau : 'repère', source: fait ? fait.source : '' };
    });
  }
  function conseiller(brief) {
    appels.conseiller++;
    brief = brief || {};
    var texte = [brief.theme, brief.titre, (brief.domaines || []).join(' ')].join(' ');
    var ds = (brief.domaines && brief.domaines.length ? brief.domaines : domainesDe(texte)).filter(function (d) { return DOMAINES[d]; });
    if (!ds.length) ds = ['geographie'];
    var faits = [], pieges = [], piliers = [], sources = [];
    ds.forEach(function (d) {
      consulter(d).forEach(function (f) { faits.push(f); });
      DOMAINES[d].piliers.forEach(function (p) { if (piliers.indexOf(p) < 0) piliers.push(p); });
      (SOURCES[d] || []).forEach(function (s) { if (sources.indexOf(s) < 0) sources.push(s); });
    });
    PIEGES.forEach(function (p) { if (ds.indexOf(p.d) >= 0 && pieges.indexOf(p.remarque) < 0) pieges.push(p.remarque); });
    var dejaChoisies = (brief.mecaniques || []).slice(), idees = MECANIQUES.filter(function (m) { return m.d.some(function (d) { return ds.indexOf(d) >= 0; }); });
    MECANIQUES.forEach(function (m) { if (idees.indexOf(m) < 0) idees.push(m); });
    var suggerees = idees.slice(0, Math.max(6, 5 + (brief.mecaniques || []).length)).map(function (m) { return { id: m.id, nom: m.nom, idee: m.idee }; });
    var motsCr = MOTS.slice(0, 12);
    var qs = []; ds.forEach(function (d) { qs = qs.concat(questions(d, 8, 11)); });
    var aValider = faits.filter(function (f) { return f.niveau !== 'source'; }).map(function (f) { return f.id; });
    var divergences = faits.filter(function (f) { return f.divergence; }).map(function (f) { return { id: f.id, divergence: f.divergence }; });
    return {
      professeur: NOM, domaines: ds, public: brief.public || 'tous',
      faits: faits, aValider: aValider, divergences: divergences, pieges: pieges,
      piliersGardiens: piliers, motsCreoles: motsCr, mecaniques: suggerees, mecaniquesChoisies: dejaChoisies,
      questionsPretes: qs, sourcesAChercher: sources,
      rappels: REGLES.map(function (r) { return r.texte; }),
      avantDeCommencer: [
        'Chercher sur le net des images et des fiches de référence réelles avant de produire, et copier fidèlement quand la licence le permet.',
        'Faire relire les textes avec KwFX_PROFESSEUR.relire() puis valider les repères auprès des spécialistes cités.',
        'Finir par KwFX_PROFESSEUR.verifierJeu(fiche) et par des captures en paysage et en portrait.'
      ]
    };
  }
  function relire(texte) {
    appels.relire++;
    var t = String(texte || ''), remarques = [];
    if (/[\u2014\u2013]/.test(t)) remarques.push('Tiret long ou demi-cadratin détecté : utiliser la ponctuation ordinaire (virgule, deux-points, point).');
    PIEGES.forEach(function (p) { if (p.test.test(t)) remarques.push(p.remarque); });
    if (/(d[ée]p[êe]che-toi|vite[ !]|sinon tu|tu dois absolument|dernière chance|plus que \d+ (minutes|secondes))/i.test(t)) remarques.push('Ton qui met la pression : adoucir la phrase, aucun minuteur culpabilisant dans les jeux Kwélafé.');
    var G = global.KwFX_GARDIENS;
    if (G && typeof G.verifierTexte === 'function') {
      try { var v = G.verifierTexte(t); if (v && v.remarques) v.remarques.forEach(function (r) { if (remarques.indexOf(r) < 0) remarques.push(r); }); } catch (e) { /* module absent ou différent : on garde nos propres contrôles */ }
    }
    return { ok: remarques.length === 0, remarques: remarques, domaines: domainesDe(t) };
  }
  function verifierJeu(fiche) {
    appels.verifierJeu++;
    fiche = fiche || {};
    var regles = REGLES.map(function (r) { var ok = !!r.ok(fiche); return { id: r.id, texte: r.texte, ok: ok }; });
    var bon = regles.filter(function (r) { return r.ok; }).length;
    return { note: Math.round(bon * 100 / regles.length), sur: 100, regles: regles, manques: regles.filter(function (r) { return !r.ok; }).map(function (r) { return r.texte; }),
      honnetete: 'Lecture de la fiche déclarée par le jeu : ce n\'est pas une mesure de jeu. La satisfaction 100/100 reste celle du Maître de jeu d\'iakwfx.' };
  }
  function mot(m) { var k = norm(m); for (var i = 0; i < MOTS.length; i++) if (norm(MOTS[i].mot) === k) return { mot: MOTS[i].mot, sens: MOTS[i].sens, a: 'à faire valider dans Lofis la lang kréol' }; return null; }

  function inscrire() {
    var S = global.KwFX_SAVOIRS;
    if (!S || typeof S.ajouter !== 'function' || (S.consulter && S.consulter('professeur-pei'))) return false;
    S.ajouter({
      sujet: 'professeur-pei', version: VERSION, date: DATE, moduleNom: 'kwelafe-fx-professeur.js', ou: 'module',
      resume: 'Profésèr Péi, le professeur de La Réunion du cœur de KwFX : faits sourcés ou signalés « repère », pièges de fond, pilier Gardiens, mots créoles, cinq mécaniques ou plus, relecture de texte et lecture de la fiche d\'un jeu. Sert à créer un jeu, pas à parler au joueur.',
      regles: ['Avant de construire un jeu sur l\'île : KwFX_PROFESSEUR.conseiller({ theme, public, mecaniques }) puis relire chaque texte avec relire().', 'Un fait « repère » n\'est jamais présenté comme sûr : le garder à valider auprès du spécialiste nommé.', 'Quand deux sources divergent, garder les deux valeurs et choisir en connaissance de cause.', 'Aucune voix, aucun minuteur, aucune récompense cachée.'],
      pieges: ['Base de faits volontairement courte : ce que le professeur ne connaît pas, il le dit et indique où chercher.', 'Les repères ne sont pas des sources : à valider (AVE2M, SEOR, Parc national, OVPF, Météo-France, Lofis la lang kréol).', 'Non testé sur iPhone ni iPad (texte seulement).'],
      sources: ['documentation/KWFX-PROFESSEUR.md', 'En-tête de kwelafe-fx-professeur.js']
    }, API);
    return true;
  }

  var API = {
    version: VERSION, nom: NOM, presenter: presenter, domaines: domaines, consulter: consulter, repondre: repondre, conseiller: conseiller, relire: relire,
    verifierJeu: verifierJeu, questions: questions, mot: mot, inscrire: inscrire,
    FAITS: FAITS, PIEGES: PIEGES, MECANIQUES: MECANIQUES, MOTS: MOTS, REGLES: REGLES.map(function (r) { return { id: r.id, texte: r.texte }; }),
    appels: function () { return JSON.parse(JSON.stringify(appels)); },
    utilise: function () { return appels.conseiller + appels.relire + appels.verifierJeu > 0; }
  };
  global.KwFX_PROFESSEUR = API;
  if (global.KwFX) global.KwFX.professeur = API;
  inscrire();
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
