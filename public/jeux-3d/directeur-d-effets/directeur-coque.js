/* Coque du Directeur d'effets Kwélafé (refonte du 20 déc. 2026) · Kwélafé Production · kwelafeproduction.com
 * Accueil en 9 familles, barre toujours visible, recherche, favoris, récemment ouvert, et un seul labo chargé à la fois.
 * La coque ne modifie aucun moteur ni aucun labo : elle montre ou cache les sections de la page et donne leur adresse aux cadres
 * seulement quand on les ouvre. API : window.KwDirecteur (ouvrir, accueil, famille, etat, labos, familles, chercher).
 * Adresses : #accueil, #f-<famille>, #<labo>, #<labo>-<onglet> ; les anciennes ancres (#tsl, #orage…) ouvrent le bon labo.
 * Non Stable. Mesuré dans Chromium seulement, non testé sur iPhone ni iPad. */
(function () {
  'use strict';
  var D = document, $ = function (id) { return D.getElementById(id); };
  var C = { bleu: '#0B4BB3', jaune: '#F0A30A', rouge: '#D61F2B', vert: '#0A8F47', nuit: '#1C2B48', lagon: '#0E8C9C', terre: '#9A5A2B', prune: '#8A2F6B', tuile: '#A8432A' };

  /* ---- les 9 familles ---- */
  var FAMILLES = [
    { id: 'effets', nom: 'Effets', phrase: 'Essaie un effet, règle-le et copie son code pour ton jeu.', c: C.rouge, labos: ['galerie', 'essai', 'vitre', 'lave', 'sonotheque', 'ambiance'] },
    { id: 'meteo', nom: 'Météo et eau', phrase: 'Une seule météo pour toute l’île : pluie, orage, cyclone, lagon et rivière.', c: C.bleu, labos: ['meteo', 'pluie', 'lagon', 'eau', 'houle', 'fontaine'] },
    { id: 'matieres', nom: 'Matières et lumière', phrase: 'Basalte, tôle, eau, lave : les matières de La Réunion et leurs ombres.', c: C.terre, labos: ['sols', 'matieres', 'film', 'ombres', 'pierre', 'kolam'] },
    { id: 'creer3d', nom: 'Créer en 3D', phrase: 'Les animaux de l’île qui vivent tout seuls, l’île en relief, les plantes, fruits, kaz et objets modelés pour tes jeux.', c: C.vert, labos: ['creer3d', 'personnages', 'objets', 'animauxPei', 'basseCour', 'vehicules', 'ile'] },
    { id: 'scenes', nom: 'Scènes de vie', phrase: 'La ronde de maloya, le bal, le marché, la plage : des gens qui vivent ensemble, à reprendre dans tes jeux.', c: C.prune, labos: ['marche', 'maloya', 'sega', 'piqueNique', 'moringue', 'batailles', 'salleVerte', 'plage'] },
    { id: 'villes', nom: 'Villes et bâtiments', phrase: 'Les vraies rues, monuments, stades et routes de l’île, relevés pour bâtir les villes de tes jeux.', c: C.tuile, labos: ['voirie', 'monuments', 'boutiks', 'rueParis', 'sports', 'telepherique', 'littoral', 'eoliennes', 'aeroport', 'aeronefs', 'horizon', 'gare'] },
    { id: 'jeu', nom: 'Construire un jeu', phrase: 'Compose une scène, retouche un jeu, choisis ses mécaniques.', c: C.jaune, labos: ['construire', 'mekanik', 'conseillers', 'analyse', 'camera', 'tournage', 'interface'] },
    { id: 'ateliers', nom: 'Ateliers péi', phrase: 'Cuisiner, conduire un feu de bois, planter et faire vivre une illustration.', c: C.lagon, labos: ['fabrication', 'potager', 'illustration'] },
    { id: 'perf', nom: 'Performance et cœur', phrase: 'Mesure ton appareil, règle la qualité et vois tous les modules du Cœur.', c: C.nuit, labos: ['performance', 'coeur'] }
  ];
  /* ---- les labos : un labo montre une ou plusieurs sections de la page, une seule (onglet) à la fois ---- */
  var LABOS = {
    galerie: { nom: 'Galerie des effets', phrase: 'Tous les effets au même endroit, classés par famille : touche, règle, copie. Volcan, cascade, laser et les effets KwFX Next y sont aussi.', onglets: [['galerie', 'Galerie']], mots: 'effets 2d kwfx next volcan cascade laser explosion particules feu eau fete fumee ecran transitions' },
    essai: { nom: 'Terrain d’essai', phrase: 'Le jeu dit ce qui se passe, le Directeur choisit l’effet. Le conseiller propose ensuite les effets de ton jeu.', onglets: [['essai', 'Terrain d’essai'], ['conseil', 'Le conseiller']], mots: 'conseiller evenements reglages lumyer' },
    vitre: { nom: 'Vitre de l’écran', phrase: 'L’écran devient une vitre où se posent la pluie, la buée, la cendre et la lave. Gouttes qui font loupe, buée à essuyer du doigt, vitre fêlée, fissure de lave qui rougeoie puis fige.', onglets: [['vitre', 'Vitre']], option: 'vitre', mots: 'vitre ecran gouttes pluie buee cendre fumee fissure lave felure verre essuyer immersion cyclone' },
    lave: { nom: 'Volcan et lave', phrase: 'La lave coule sur le vrai relief du Piton de la Fournaise. Le cône grandit à chaque projection, le vent emporte les cheveux de Pelé, la route est coupée, la mer gagne une plateforme. L’éruption de 2026 se parcourt jour par jour, le volcan s’ouvre en coupe et le Dolomieu s’effondre comme en 2007.', onglets: [['lave', 'Volcan']], option: 'lave', mots: 'coupe magma reservoir poche seisme station ovpf surveillance alerte prefecture orsec dolomieu 2007 effondrement roche scorie bombe oceanite olivine volcan cone cheveux pele larmes tremor sismographe gaz soufre 2026 plateforme lave coulee eruption fournaise fissure fontaine croute basalte gratons mer vapeur panache nuit enclos route relief simulation' },
    sonotheque: { nom: 'Sonothèque', phrase: 'Les bruitages et ambiances des jeux Kwélafé. Aucune voix.', onglets: [['sonotheque', 'Sons']], mots: 'sons bruitages elevenlabs ambiance musique' },
    ambiance: { nom: 'Table de mixage', phrase: 'Compose l’ambiance d’un lieu avec plusieurs pistes de la sonothèque. L’heure, la pluie et le vent montent et baissent chaque piste. Aucune voix.', onglets: [['ambiance', 'Mixage']], option: 'ambiance', mots: 'ambiance mixage table sons pistes fader lagon foret riviere veillee marche pluie tole cyclone vent oiseaux insectes nuit jour heure boucle fond sonore' },
    meteo: { nom: 'Météo', phrase: 'Le temps calculé sur le vrai relief de La Réunion, nuages et pluie en 3D. Paysage et orage suivent la même météo.', onglets: [['meteo', 'Toute l’île'], ['paysage', 'Paysage vivant'], ['orage', 'Orage sur l’eau']], option: 'meteo', mots: 'pluie averse cyclone alerte orage eclairs vent brume paysage vivant alize relief nuages arc-en-ciel stations' },
    lagon: { nom: 'Le lagon de La Réunion', phrase: 'De la plage à la barrière, sous l’eau : les 166 poissons recensés dans les lagons de l’île, les coraux, l’herbier, les oursins et tout ce qui vit au fond. Chaque poisson nage à sa façon. Touche-le pour savoir son nom, suis-le, reviens la nuit avec une lampe.', onglets: [['lagon', 'Lagon']], option: 'lagon', mots: 'lagon poisson poissons corail recif barriere herbier platier sable chirurgien papillon perroquet capucin baliste demoiselle labre merou murene pterois poisson pierre ballon oursin holothurie etoile benitier zourite nage plongee masque ermitage saline saint leu reserve marine clown anemone tortue tombant' },
    eau: { nom: 'Rivière, lagon et étangs', phrase: 'Un bassin de rivière, sa cascade et un coin de lagon, vus de dessus, de dessous et à fleur d’eau. Les bichiques remontent et grimpent, l’eau brunit en crue. Puis un étang de la côte : le cordon de galets s’ouvre, l’eau douce rencontre la mer.', onglets: [['eauVive', 'Rivière et lagon'], ['etang', 'Étangs et embouchures']], option: 'eau-vive', mots: 'etang embouchure cordon galets breche maree sel saumatre saint-paul gol lagon riviere refraction poissons alevins caustiques bichique cascade crue courant corail demoiselle capucin nain sous l eau fleur d eau galets bassin' },
    houle: { nom: 'La mer', phrase: 'La mer en trois vues : la houle qui arrive du large et déferle sur la barrière de corail, puis l’eau vue de dessous, avec ses rayons, son sable qui se soulève, les poissons volants et le paille-en-queue qui plonge pour pêcher, et enfin la pêche à la ligne depuis une barque, au large.', onglets: [['houle', 'Houle et rivage'], ['merFond', 'Surface et fond', 'fondmarin'], ['merPeche', 'La pêche péi']], option: 'houle', mots: 'mer houle vague ocean lagon recif barriere corail australe alize cyclone deferlement ecume moutons large surf rivage plage falaise sous marin eau surface fond sable depot rayon lumiere soleil caustique poisson volant paille en queue plongee capucin peche pecher ligne canne moulinet epuisette barque hamecon carangue ferrer' },
    pluie: { nom: 'Pluie', phrase: 'La pluie de l’île goutte par goutte : bruine des Hauts, alizé, averse, orage, cyclone, fin de pluie et arc-en-ciel. Chaque goutte a sa taille et sa vitesse, le toit abrite, les feuilles gouttent. Les flaques se forment dans les vrais creux, le seau et le fût se remplissent, un galet coule dans le bassin du lavoir, un coco flotte, une planche pousse l’eau. Quatre scènes complètes, avec le son de la tôle, des feuilles et du fût qui se remplit. Ralentis le temps deux cents fois pour voir les gouttes.', onglets: [['pluie', 'Pluie']], option: 'pluie', mots: 'pluie son scene goutte averse bruine orage cyclone alize arc en ciel toit varangue abri mouille ralenti vitesse taille vent rideau physique flaque seau fut recipient debordement bassin lavoir plouf galet coco flotte coule vague pousser archimede rigole boue' },
    fontaine: { nom: 'Fontaines', phrase: 'L’eau des fontaines de La Réunion : le jet qui monte et se casse en gouttes, la vasque qui déborde, le bassin qui fait des ronds, la pierre qui se mouille et sèche. Saint-Pierre, la Cathédrale de Saint-Denis et la fontaine Wallace. Touche l’eau, règle le débit et le vent, regarde la physique.', onglets: [['fontaine', 'Fontaines']], option: 'fontaine', mots: 'fontaine jet eau bassin vasque nappe cascade goutte eclaboussure pierre mouillee mousse calcaire place jardin wallace saint pierre cathedrale robinet arc en ciel physique debit' },
    personnages: { nom: 'Personnages', phrase: 'Les gens des jeux : l’héroïne, le porteur de Mafate, la marchande, le gramoun et la jeune d’aujourd’hui. Ils marchent, saluent, ramassent, sursautent, se protègent de la pluie et te suivent des yeux. Touche-les, conduis-les, règle leur caractère, regarde leurs os.', onglets: [['personnages', 'Les personnages']], option: 'personnages', mots: 'personnage gens heros heroine porteur mafate marchande gramoun jeune bertel panier marcher courir sauter geste saluer reaction regard yeux paupiere squelette os animation caractere pluie vent froid' },
    marche: { nom: 'Marché forain', phrase: 'Un marché comme au bord de mer le samedi matin : parasols rayés, étals de fruits, d’épices, de brèdes, de vannerie. Les vendeurs pèsent, servent et rendent la monnaie, les clients comparent, discutent et repartent avec leur sac. Compose ton marché, touche une personne pour savoir ce qu’elle cherche.', onglets: [['marche', 'Le marché']], option: 'marche', mots: 'marche forain etal vendeur client pnj acheter vendre parasol fruits legumes epices vannerie prix balance panier bertel saint paul saint pierre bazar' },
    moringue: { nom: 'Moringue', phrase: 'Un ron de moring dans une lakour, le soir au feu ou en plein jour. Deux lutteurs font le tour du rond, sautent pour le défi, puis chaque coup de pied a son esquive : toucher sans être touché. Choisis une figure, ralentis, regarde les appuis.', onglets: [['moringue', 'Le ron']], option: 'moringue', mots: 'moringue moring batay kreol combat danse lutte ron coup de pied bourrante talon zirondel sizo roue salto equilibre esquive tambour rouler fer blanc piker capoeira art martial' },
    sega: { nom: 'Bal la poussière', phrase: 'Un bal de séga dans une salle verte de palmes tressées, le soir à la lampe à pétrole ou en plein jour. Des couples dansent chaloupé, roulé, piqué, tèr à tèr ou dos à dos ; ralé-poussé, violon, banjo et triangle jouent ; chaque pied soulève la poussière, et on peut arroser la terre.', onglets: [['sega', 'Le bal']], option: 'sega', mots: 'sega bal poussiere danse couple accordeon rale-pousse violon banjo triangle salle verte palme tressee lampe petrole mariage noce lontan chaloupe roule pike' },
    piqueNique: { nom: 'Pique-nique du dimanche', phrase: 'Un groupe passe son dimanche au bord de la mer : le kiosque gardé tôt le matin, le cari et le riz au feu de bois dans la place à feu, le repas sur les nattes, les dominos, les boules et la sieste. À la fin, on noie les braises et on remporte tout.', onglets: [['piqueNique', 'Le pique-nique']], option: 'pique-nique', mots: 'pique-nique piknik dimanche plage kiosque natte vacoa feu de bois marmite cari riz rougail dominos boules petanque sieste famille littoral braises dechets' },
    maloya: { nom: 'Maloya', phrase: 'Une ronde de maloya dans une lakour, le soir autour du feu ou en plein jour. Les pieds nus restent à plat, le bassin mène, la jupe s’ouvre avec la vitesse du tour, et le roulèr, le kayamb, le pikèr, le sati et le bobre jouent sur la même battue. Choisis un pas, ralentis, regarde les appuis.', onglets: [['maloya', 'La ronde']], option: 'maloya', mots: 'maloya danse danseuse danseur jupe tourne kabar ronde musique tambour rouler kayamb piker sati bobre feu lakour pat ater fete unesco' },
    plage: { nom: 'Plage', phrase: 'Un dimanche au bord du lagon : serviettes, parasols, chiliennes et pique-nique sous les filaos. Chacun choisit seul de bronzer, lire, nager, jouer aux raquettes ou regarder les poissons, et le sauveteur change le drapeau quand la mer monte.', onglets: [['plage', 'La plage']], option: 'plage', mots: 'plage lagon mer sable blanc noir serviette parasol pareo chilienne transat natte glaciere pique-nique marmite filao baignade baigneur nageur nage crawl brasse masque tuba palmes paddle pagaie raquettes ballon bouee sauveteur poste de secours drapeau ermitage saline etang sale pnj vacances' },
    salleVerte: { nom: 'Salle verte', phrase: 'La sal vert des mariages et des baptêmes, montée pièce par pièce : poteaux de bambou ou de filao, liens sans un clou, choka, bâche, palmes, murs tressés, arche, fleurs en papier et tables. Cinq salles, onze étapes, une vue éclatée, et chaque élément à regarder de près.', onglets: [['salleVerte', 'La salle']], option: 'salle-verte', mots: 'salle verte sal vert mariage bapteme communion fete kour bambou choka filao palme cocotier tresse tressage coco sagou fougere fanjan arche bache lambrequin papier decoupe table banc kabar bal tamoul pandel construire construction lien noeud' },
    batailles: { nom: 'Batailles coq', phrase: 'Un rond de coqs au sable noir, ses gradins en bois, deux coqs de bataille, leurs jockeys et l’arbitre. On regarde moment par moment : ils se toisent, se tournent autour, sautent, font la pause au bord. Ni sang, ni blessure, ni argent, et jamais de lutte à mort.', onglets: [['batailles', 'Le rond']], option: 'batailles-coq', mots: 'bataille batay coq kok rond gallodrome combat jockey arbitre gradin ergot bouton saut sable noir tradition' },
    sols: { nom: 'Les sols de l’île', phrase: 'Seize sols de La Réunion et douze herbes de l’île, modelés dans Blender : galets, terre rouge, gratons, savane, lave cordée, sous-bois. Pose-les sur un vrai terrain, compare avec la photo aérienne, fais pleuvoir.', onglets: [['sols', 'Sols et herbes']], option: 'sols', mots: 'sol sols terre texture relief herbe gazon friche mauvaise herbe fataque kikuyu trainasse savane galets gravier gratons scories sable noir corail lave cordee pahoehoe basalte rocher mousse litiere beton enrobe canne satellite papang' },
    matieres: { nom: 'Atelier des matières', phrase: 'Les matériaux 3D (eau, lave, tôle, feuillage) et les 67 textures sans couture de l’île.', onglets: [['tsl', 'Matériaux 3D'], ['textures', 'Textures 2D']], option: 'tsl', mots: 'textures matieres materiaux tsl basalte tole lave sable hex tiling shader' },
    tournage: { nom: 'Mode Film', phrase: 'Choisis un lieu, une durée et un format : tout le décor se charge avant, chaque image est prise une par une, et la vidéo MP4 est fabriquée sur ton ordinateur. Vertical pour les réseaux, ou YouTube.', onglets: [['tournage', 'Filmer']], option: 'tournage', mots: 'mode film filmer tournage video mp4 reel tiktok instagram youtube vertical bande annonce capture enregistrer camera route littoral saint-denis lagon volcan aeroport bateaux' },
    film: { nom: 'Du carton au film', phrase: 'La même kaz, douze étapes : bruit, relief, brillance, creux ombrés, ciel, ombres, reflet dans l’eau, feuilles à contre-jour, poussière, rayons, flou de vitesse et couleurs. Enlève une étape, compare avant et après, copie les réglages.', onglets: [['film', 'Les douze étapes']], option: 'cinema', mots: 'film cinema rendu image realiste carton etapes bruit relief rugosite occlusion ambiante hdri ciel ombre reflet miroir translucide feuille particule poussiere rayon volumetrique flou mouvement vitesse etalonnage couleur avant apres' },
    ombres: { nom: 'Soleil et ombres', phrase: 'Le vrai soleil de La Réunion : l’ombre des remparts, la varangue, le pied de mangue.', onglets: [['ombresIle', 'L’île et la kour'], ['ombres', 'Régler un jeu']], option: 'ombres-ile', mots: 'soleil ombre portee contact carte d ombres rempart cilaos mafate varangue lambrequin manguier heure lever coucher zenith baton cadran' },
    pierre: { nom: 'Pierre', phrase: 'D’un galet de rivière au pilon péi : chaque coup enlève un éclat. Roche bleue, pintade ou piquée, quatre zorèy, creux lissé, huile et kalou.', onglets: [['pierre', 'Tailler un pilon']], option: 'pierre', mots: 'pilon kalou zorey lave tailler creuser polir basalte pintade galet mortier roche geste eclat' },
    kolam: { nom: 'Kolam', phrase: 'La poudre colorée : pétales, feuilles, pois blancs et petites lampes.', onglets: [['kolam', 'Kolam']], option: 'kolam', mots: 'rangoli poudre coloree lampes tamoul' },
    creer3d: { nom: 'Créer en 3D', phrase: 'Un seul espace pour tout ce qui se modèle. Les modèles passent par Blender, avec le nombre d’or.', onglets: [['plante3d', 'Plantes'], ['fruitsLegumes', 'Fruits et légumes'], ['kaz', 'Kaz créoles']], mots: 'plante 3d flore3d fruits legumes kaz maisons blender kaz vecue meubles mobilier pots plantes vivantes' },
    objets: { nom: 'Objets 3D', phrase: 'Huit objets du musée de Villèle, posés quelque part sur l’île : le sel, la pluie, la main et le feu les font vieillir. Marmite, karo, pilon, moulin mayi, trépied, bandège, jarre et chauffe-bain. Puis l’atelier où l’on contrôle chaque modèle.', onglets: [['villele', 'La matière et le temps'], ['objets3d', 'Atelier d’objets']], option: 'patine', mots: 'objets 3d lontan musee villele marmite karo fer a repasser pilon kalou moulin mais trepied bandege jarre chauffe-bain rouille patine vert-de-gris fonte cuivre zinc basalte sel pluie temps vieillir moustique atelier blender' },
    animauxPei: { nom: 'Bestiaire de La Réunion', phrase: 'Les animaux de l’île en 3D, avec leurs vrais gestes et leur comportement : papangue, endormi, tortue verte, treize oiseaux, cardinal, lézards verts, agame, grenouille, chauves-souris, tangue, rat, souris, chat haret, baleine, dauphins, requins, raies, araignées et animaux de la rivière. Et 57 insectes. Ils bâtissent leur nid, nourrissent leurs petits, tissent leur toile : on voit qui mange qui.', onglets: [['animaux', 'Animaux'], ['vie', 'La chaîne de la vie'], ['bestiaire', 'Insectes']], option: 'bestiaire', mots: 'cardinal foudi nid tisse agame cameleon calotes grenouille tetard mare requin bouledogue tigre marteau corail raie aigle pastenague manta babouk bibe rouge verte cerf-volant gobemouche nid oeuf petits couver nourrir toile araignee bibe chaine alimentaire predateur proie ecosysteme foret autonome baleine a bosse baleineau dauphin long bec caret tortue imbriquee bichique cabot anguille chevrette riviere bestiaire tec-tec tuit-tuit vierge merle zoizo hirondelle salangane paille-en-queue petrel barau timize butor poule d eau lezard vert bourbon manapany gecko chauve souris molosse taphien roussette tangue tenrec animaux faune papangue busard endormi cameleon tortue verte oiseaux insectes papillon libellule mante chipeque phasme sphinx rhinoceros bebete argent mouche charbon grillon sauterelle criquet cigale punaise cetoine chant vol nage marche comportement' },
    basseCour: { nom: 'La basse-cour', phrase: 'Les bêtes de la kour, modelées plume par plume : coq, poule et ses poussins, canard de Barbarie, oie, dindon, pintade, pigeon, lapin, cabri et cochon. Chaque pas, chaque coup de bec et chaque battement d’aile est calculé à partir du poids et de la hauteur de la bête.', onglets: [['basseCour', 'La kour']], option: 'basse-cour', mots: 'basse cour basse-cour kour volaille poule coq kok poussin canard kanar barbarie caneton oie zwa dindon dinde pintade pigeon lapin lapereau cabri kabri chevre bouc cochon koshon porc ferme animaux elevage poulailler perchoir nid oeuf grain mais plume marche calcul' },
    vehicules: { nom: 'Véhicules péi', phrase: 'Soixante-huit véhicules à toi : citadines, sportives, voitures de rallye, berlines, 4 × 4, motos, camions, police, pompiers, et ceux de l’île : car courant d’air, charrette à bœufs, Ti train, tracteur de cannes, barque, chaise à porteurs, fauteuil de sentier, hélicoptère, cabine de téléphérique, triporteur de sorbets. En mer : barque, vedette et palangrier où l’on pêche vraiment, voilier et catamaran poussés par le vent, kayaks. Les portières s’ouvrent, il y a du monde dedans. Prends celui que tu veux et conduis-le sur la route d’essai, ou fais rouler tout le monde sur le Barachois.', onglets: [['vehicules', 'Le parc']], option: 'vehicules', mots: 'bateau voilier catamaran kayak pêche palangrier vedette canne thon marlin ti train locomotive vapeur rail rails autorail wagon halte tracteur remorque cannes barque bateau kano peche bache charrette boeuf boeufs car courant d air lontan vehicule vehicules voiture auto citadine berline suv pick-up 4x4 taxi fourgon fourgonnette utilitaire camion poids lourd semi remorque cachalot canne benne car bus police ambulance pompiers secours samu medecin gyrophare trafic circulation route parking nombre d or moto trail sportive supercar coupe limousine tout terrain conduire conduite derapage portiere conducteur passager' },
    ile: { nom: 'L’île de La Réunion', phrase: 'Toute l’île de La Réunion en 3D telle qu’on la voit : remparts verts et gris, forêts des Hauts, volcan, rivières de galets et cascades, sous le vrai soleil de l’heure choisie. La simulation rejoue des jours qui ont vraiment eu lieu : quatre cyclones, deux éruptions, la grande houle de 2007, et met le calcul à côté des mesures.', onglets: [['ile3d', 'Carte 3D'], ['ileSimu', 'Simulation de l’île']], mots: 'ile reunion carte 3d relief routes rivieres cascades communes simulation cyclone volcan crues bassins versants garance belal gamede dina eruption lave tremblet houle australe vagues alize orage radier courant' },
    voirie: { nom: 'Voirie péi', phrase: 'Les vraies routes de l’île, mesurées au laser. Première zone : 500 m du boulevard du Barachois, à Saint-Denis, avec ses rues, ses parkings, ses trottoirs, sa voie partagée et le début de la piste cyclable. Bitume, bordures, pavés, marquages, lampadaires et arrêts de bus à leur place, et chaque objet dit d’où vient sa mesure.', onglets: [['voirie', 'Barachois']], option: 'voirie', mots: 'voirie route rue chaussee bitume trottoir bordure marquage passage pieton panneau lampadaire feu parking piste cyclable rond-point pont tunnel lidar ign saint-denis barachois' },
    monuments: { nom: 'Monuments péi', phrase: 'Églises, mairies, temples, phare et marchés de onze communes de l’île, chacun à sa vraie place et à sa vraie taille. Avec eux, soixante et une façades de rue et leur mobilier, à reprendre pour bâtir une ville.', onglets: [['monuments', 'Les monuments']], mots: 'monument eglise mairie temple chapelle phare marche clocher facade boutique vitrail ville saint-pierre saint-leu cilaos saint-andre hell-bourg salazie batiment' },
    boutiks: { nom: 'Boutiks sinwa', phrase: 'Les boutiks sinwa de l’île, dehors et dedans : volets de bois, long comptoir, bocaux de bonbons, balance, boulier, sacs de riz et marmites au plafond. Les volets s’ouvrent le matin et se ferment à la nuit. Seize façades relevées, vingt-sept autres en attente d’une photo.', onglets: [['boutiks', 'Les boutiks']], mots: 'boutik boutique chinois sinwa sinoi epicerie comptoir etagere balance roberval boulier carnet credit bonbon riz volet jour nuit ouverte fermee interieur buvette commerce' },
    rueParis: { nom: 'Rue de Paris', phrase: 'Cent mètres de la rue de Paris, à Saint-Denis, en qualité supérieure : grilles, portails, balcons, lampadaires et chaussée modelés un par un, du matin au soir.', onglets: [['rueParis', 'La rue']], mots: 'rue de paris saint-denis villa creole grille portail lampadaire facade musee leon dierx barachois soir ville batiment' },
    sports: { nom: 'Stades et terrains', phrase: 'Les 1 359 terrains, les tribunes, les gymnases et les skateparks de toute l’île, relevés sur les photos aériennes et au laser. Cherche ta commune, tourne autour, descends sur la pelouse.', onglets: [['sports', 'Terrains']], mots: 'stade terrain football basket tennis piscine gymnase skatepark boulodrome tribune sport commune pelouse' },
    telepherique: { nom: 'Téléphérique', phrase: 'Le téléphérique de Saint-Denis : cinq gares, vingt-six pylônes mesurés au laser et quarante-six cabines. Monte à bord, suis une cabine ou regarde toute la ligne.', onglets: [['telepherique', 'La ligne']], mots: 'telepherique cabine cable pylone gare chaudron campus moufia bancoul bois de nefles papang transport' },
    littoral: { nom: 'Route du Littoral', phrase: 'La Route du Littoral entre la falaise et la mer : le viaduc, les digues, les filets et les cascades. Conduis, survole ou regarde depuis la mer.', onglets: [['littoral', 'La route']], mots: 'route du littoral viaduc digue falaise mer cascade filet nouvelle route la possession saint-denis conduire' },
    eoliennes: { nom: 'Éoliennes', phrase: 'Les treize éoliennes de l’île, à leur vraie place : neuf à La Perrière, quatre à Piton Sainte-Rose. Change le vent, regarde les pales se mettre de profil pendant un cyclone, monte sur le toit et ouvre la nacelle.', onglets: [['eoliennes', 'Les éoliennes']], mots: 'eolienne vent alize cyclone pale rotor nacelle mat electricite energie renouvelable sainte-suzanne la perriere sainte-rose piton papang generatrice multiplicateur' },
    aeroport: { nom: 'Aéroport Roland-Garros', phrase: 'Les deux pistes, l’aérogare, la tour et le parking avions à leur vraie place. Les avions se posent face à l’alizé, roulent jusqu’au poste, on les décharge, puis ils repartent au-dessus de la mer. À bord, côté hublot, on atterrit en longeant la Route du Littoral.', onglets: [['aeroport', 'L’aéroport']], mots: 'hublot cabine siege interieur passager aeroport roland garros gillot sainte-marie avion piste aerogare tour de controle atterrissage decollage passerelle tracteur conteneur bagage parking avitaillement escale tarmac' },
    aeronefs: { nom: 'Aéronefs péi', phrase: 'L’hélicoptère de secours en montagne, à piloter sur la vraie île : on décolle de Sainte-Marie, on trouve la personne à Mafate, à Cilaos ou au volcan, on descend le secouriste au treuil et on se pose sur le toit de l’hôpital. L’hélicoptère du SAMU se pose près de la personne et l’emmène par les portes arrière. Avec eux, un Écureuil en vol libre.', onglets: [['aeronefs', 'Secours et SAMU']], option: 'aeronefs', mots: 'helicoptere helico secours montagne pghm gendarmerie treuil civiere mafate cilaos salazie volcan piton des neiges maido hopital chu helistation ecureuil rotor vol pilote aeronef ciel mission' },
    horizon: { nom: 'La ville vue du ciel', phrase: 'La méthode qui embellit le vol dans Papang : tous les bâtiments et tous les arbres relevés restent visibles de très loin, à leur vraie place, avec leurs ombres et celles des nuages, pour quelques mégaoctets. On enlève et on remet chaque partie pour comparer.', onglets: [['horizon', 'La ville vue du ciel']], option: 'horizon', mots: 'horizon vol ciel loin lointain batiment arbre foret ombre nuage papang ville saint-denis saint-pierre saint-leu memoire fluidite' },
    gare: { nom: 'La gare et le port', phrase: 'La gare de Saint-Denis qui se rebâtit pierre par pierre, puis telle qu’elle est aujourd’hui. Et l’île lontan : la gare de bois, le Barachois et ses chaloupes, l’entrepôt de la marine, le chemin d’un sac de sucre du wagon au navire, les usines en ruine remontées.', onglets: [['gare', 'La gare et le port']], mots: 'gare train ti train chemin de fer lontan 1882 1905 barachois port debarcadere chaloupe marine entrepot sucre charrette usine ruine cheminee saint-denis histoire' },
    construire: { nom: 'Labo moteur', phrase: 'La kour aux expériences : des objets de l’île avec leur vrai poids, à lancer, rouler, faire flotter et livrer au vent. Puis l’éditeur de scène, la retouche des jeux et les techniques Unreal.', onglets: [['moteurKour', 'La kour'], ['moteurLabo', 'Éditeur de scène'], ['retoucheLabo', 'Retoucher un jeu'], ['unrealLabo', 'Unreal'], ['integration', 'Intégration']], option: 'corps', mots: 'labo moteur physique poids gravite pesanteur objets letchi coco mok kanet goni galet ponce bois flotte coule pente roue vent cyclone tole rapier retouche unreal integration editeur de scene' },
    mekanik: { nom: 'Mékanik', phrase: 'Les mécaniques qui donnent envie de rejouer, à essayer et à garder.', onglets: [['mekanik', 'Mécaniques']], mots: 'mecaniques gameplay catalogue idee du jour' },
    conseillers: { nom: 'Agent et Profésèr Péi', phrase: 'L’agent du cœur dresse le plan du jeu, le professeur donne les faits sur l’île avec leurs sources.', onglets: [['agent', 'L’agent du cœur'], ['professeur', 'Profésèr Péi']], option: 'professeur', mots: 'agent professeur sources fiche plan garantir' },
    analyse: { nom: 'Améliorer un jeu', phrase: 'Colle le code d’un jeu : le Directeur dit où brancher les effets et contrôle les règles Kwélafé.', onglets: [['analyse', 'Analyse']], mots: 'analyse controle regles rapport' },
    camera: { nom: 'Caméra et mise en scène', phrase: 'Choisis un plan comme au cinéma : la caméra se place toute seule et le sujet tombe sur un tiers de l’image, en paysage comme en portrait. Coupe, fondu, travelling, grue, secousse. L’atelier de scène garde tes propres vues, en 3D ou en 2,5D, à la kaz, au lagon et au volcan.', onglets: [['camera', 'Plans'], ['cameraScene', 'Atelier de scène']], option: 'camera', mots: 'camera mise en scene plan cadrage cadre tiers gros plan ensemble moyen plongee contre-plongee suivi travelling grue orbite epaule focale zoom fondu coupe secousse tremblement cinema chef operateur portrait paysage atelier de scene 2.5d 2,5d 25d isometrique orthographique trajet position lagon volcan kaz pluie brume coucher de soleil' },
    interface: { nom: 'Contrôle d’interface', phrase: 'Ouvre une page à la taille d’un iPhone ou d’un iPad, en portrait et en paysage. Le Directeur montre les boutons qui se chevauchent, trop petits ou collés au bord, et le texte qui ne se lit pas.', onglets: [['interface', 'Contrôle']], option: 'interface', mots: 'interface controle ecran chevauchement chevauche bouton boutons cible tactile doigt 44 px bord bords portrait paysage iphone ipad contraste lisibilite texte petit epub apple books livre accessibilite audit rapport note' },
    fabrication: { nom: 'Cuisine et feu de bois', phrase: 'Couper, piler, faire roussir : un cari dans la marmite, au feu de bois. Conduire un vrai feu de bois et l’alambic à géranium.', onglets: [['cuisine', 'Cuisine'], ['boucan', 'Feu de bois et alambic']], option: 'cuisson', mots: 'cuisine recette decoupe pilon kalou marmite cari rougail achard feu de bois geranium boucan foyer flamme braise fumee alambic distiller trepied kalume essence' },
    potager: { nom: 'Potager péi', phrase: 'Soixante-quatorze fruits et légumes de La Réunion, de la graine à la récolte. Sème, arrose et regarde pousser : la plante lève, grimpe, fleurit, mûrit et finit sa vie. On regarde la feuille, la fleur, le fruit et ce qui se passe sous la terre.', onglets: [['potager', 'Potager']], option: 'potager', mots: 'potager kour jardin legumes fruits plante graine semer arroser pousser fleur recolte racine chouchou margoze pipangaille patole antaque voeme cambare igname conflore gingembre calebasse pois du cap grenadelle citrouille patate bringelle piment tomate lalo zambrovate mais brede mafane morelle parietaire chou de chine songe manioc safran oignon papaye ananas arbre citron galet combava goyavier goyave mouroungue moringa caloupile concombre haricot kilometre pois carre ail thym citronnelle tisane cari ecole' },
    illustration: { nom: 'Illustrations vivantes', phrase: 'La gravure de la Mare à Poule-d’Eau, dessinée à Salazie en 1851, qui se met à vivre : le soleil tourne sur le vrai Piton des Neiges, la brume monte, l’averse passe, la mare fait des ronds sous le doigt. Puis ton image à toi, et la page pour un livre sans JavaScript.', onglets: [['imaz', 'Gravure vivante'], ['illustration', 'Zones à toucher'], ['sansjs', 'Pour les livres']], option: 'imaz', mots: 'imaz vivan epub sans javascript image zones gravure lithographie roussin merme salazie mare a poule d eau piton des neiges album 1851 livre brume pluie nuit etoiles soleil parallaxe' },
    performance: { nom: 'Performance', phrase: 'Tout ce qui règle la fluidité au même endroit : mesure, économie, netteté et banc d’essai.', onglets: [['performance', 'Réglages et mesure'], ['nettete', 'Netteté'], ['perfLabo', 'Banc de mesure']], mots: 'perf echelle nettete gouverneur reglages fsr cadence diagnostic economie' },
    coeur: { nom: 'Cœur KwFX', phrase: 'Tous les modules du moteur, listés tout seuls, et quatre moteurs à essayer.', onglets: [['coeur', 'Tous les modules'], ['moteurs', 'Moteurs du cœur']], mots: 'coeur modules rapier pixi webgpu gardiens socle option' }
  };
  var ORDRE = []; FAMILLES.forEach(function (f) { f.labos.forEach(function (l) { LABOS[l].id = l; LABOS[l].famille = f; ORDRE.push(l); }); });
  /* sections retirées de la page : leurs anciennes adresses mènent au labo qui les remplace */
  var RETIRES = { next: 'galerie', effetsLabo: 'galerie', proDesk: 'accueil', carte: 'ile', ile: 'ile',
    /* tri du 24 déc. 2026 (documentation/DIRECTEUR-TRI.md) : ces labos ont leur page dans « Comprendre l'île » ou parmi les îles du site ; ici, l'ancienne adresse ouvre le labo le plus proche */
    studios: 'galerie', eauclaire: 'eau', alevins: 'eau', atelier: 'fabrication', ia3d: 'objets', nuit: 'meteo', sables: 'pierre', champ: 'potager', kann: 'potager', recif: 'lagon', lagonMayotte: 'lagon',
    naissance: 'ile', ileMaurice: 'ile', ileMayotte: 'ile', madagascar: 'ile', reverdir: 'creer3d', sousbois: 'creer3d', envahissantes: 'creer3d', voyages: 'creer3d', kazVecue: 'creer3d' /* réunie aux Kaz créoles (30 déc. 2026) */ };
  var SECTION = {}; ORDRE.forEach(function (l) { LABOS[l].onglets.forEach(function (o) { SECTION[o[0]] = l; }); });
  /* ce que fait « Recommencer » dans chaque section sans cadre : le bouton de la page qui remet la scène au début */
  var RECOMMENCER = { galerie: '#galRejouer', cuisine: '#cuRecom' };

  /* ---- mémoire de l'appareil (jamais indispensable) ---- */
  function lire(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function garder(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  var favoris = lire('kw_dir_favoris', null), recents = lire('kw_dir_recents', []), profil = lire('kw_dir_profil', null);
  if (!Array.isArray(favoris)) {   /* reprise des favoris de l'ancien « Atelier de production » */
    favoris = []; var anc = lire('kwfx.studio.workspace.v1', null);
    if (anc && Array.isArray(anc.favorites)) anc.favorites.forEach(function (s) { var l = SECTION[s] || RETIRES[s]; if (LABOS[l] && favoris.indexOf(l) < 0) favoris.push(l); });
  }
  /* un labo réuni à un autre (« La mer, surface et fond », 29 déc. 2026) garde son étoile : elle passe au labo qui l'a repris */
  function reprendre(t) { return (Array.isArray(t) ? t : []).map(function (l) { return LABOS[l] ? l : SECTION[l] || RETIRES[l]; }).filter(function (l, i, a) { return LABOS[l] && a.indexOf(l) === i; }); }
  favoris = reprendre(favoris); recents = reprendre(recents);
  /* un ordinateur puissant ne doit pas démarrer sur le réglage d'un téléphone ; dès qu'on choisit un appareil, c'est ce choix qui est gardé */
  function ordinateur() { var n = navigator, tactile = /Android|iPad|iPhone|iPod|Mobile/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1); return !tactile && (n.hardwareConcurrency || 0) >= 8; }
  if (['pc', 'recent', 'moyen', 'ancien'].indexOf(profil) < 0) profil = ordinateur() ? 'pc' : 'moyen';

  /* ---- matières de la coque : fabriquées par KwFX_TEXTURES (rien de vectoriel), une fois, puis posées en CSS ---- */
  function matieres() {
    var T = window.KwFX_TEXTURES; if (!T || !T.generer) return;
    [['basalte', '--kw-tex-basalte', 96, .62, 0], ['enduit-chaux', '--kw-tex-enduit', 128, 1, .72], ['bois-de-kaz', '--kw-tex-bois', 96, 1, 0]].forEach(function (m) {
      try {
        var g = T.generer(m[0], { taille: m[2], graine: 7 }), c = D.createElement('canvas'); c.width = g.w; c.height = g.h;
        var x = c.getContext('2d'), im = x.createImageData(g.w, g.h), d = g.data, k = m[3], v = m[4], u = 1 - v;   /* v : part de crème mêlée à la matière, pour garder le texte lisible */
        for (var i = 0; i < d.length; i += 4) { im.data[i] = d[i] * k * u + 246 * v; im.data[i + 1] = d[i + 1] * k * u + 239 * v; im.data[i + 2] = d[i + 2] * k * u + 223 * v; im.data[i + 3] = 255; }
        x.putImageData(im, 0, 0); D.documentElement.style.setProperty(m[1], 'url(' + c.toDataURL('image/jpeg', .82) + ')');
      } catch (e) { }
    });
  }

  /* ---- éléments fixes de la coque (posés dans la page) ---- */
  var barre = $('kwBarre'), nav = $('kwNav'), accueil = $('kwAccueil'), vueFam = $('kwFamille'), outils = $('kwOutils'), res = $('kwResultats'), rech = $('kwRecherche');
  if (!barre || !accueil) return;
  var etat = { vue: 'accueil', labo: null, onglet: null, famille: null };
  var sections = {}; D.querySelectorAll('section.band').forEach(function (s) { if (s.id) sections[s.id] = s; });

  D.documentElement.style.setProperty('--kw-nf', (FAMILLES.length * 100) + '%');   /* la planche des familles : une image par famille */
  function el(t, cls, txt) { var e = D.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function vignette(i, type, n) { var d = el('i', 'kw-img'); d.style.backgroundImage = 'url(' + (type === 'labo' ? 'directeur-vignettes-labos.jpg' : 'directeur-vignettes-familles.jpg') + ')'; d.style.backgroundPosition = '0 ' + (n > 1 ? (i * 100 / (n - 1)) : 0) + '%'; return d; }
  function tuileFamille(f, i) {
    var a = el('a', 'kw-tuile'); a.href = '#f-' + f.id; a.style.setProperty('--c', f.c); a.dataset.famille = f.id;
    a.appendChild(vignette(i, 'famille', FAMILLES.length));
    if (f.labos.length > 1) a.appendChild(el('span', 'kw-nb', f.labos.length + ' labos'));
    var t = el('span', 'kw-txt'); t.appendChild(el('b', '', f.nom)); t.appendChild(el('span', '', f.phrase)); a.appendChild(t); return a;
  }
  function tuileLabo(l, etoile) {
    var L = LABOS[l], w = el('div', 'kw-tuile kw-labo'); w.style.setProperty('--c', L.famille.c); w.style.setProperty('--n', (ORDRE.length * 100) + '%');
    var a = el('a', ''); a.href = '#' + l; a.style.cssText = 'position:absolute;inset:0;z-index:1;border-radius:22px'; a.setAttribute('aria-label', 'Ouvrir : ' + L.nom); a.dataset.labo = l;
    w.appendChild(vignette(ORDRE.indexOf(l), 'labo', ORDRE.length));
    var t = el('span', 'kw-txt'); t.appendChild(el('b', '', L.nom)); t.appendChild(el('span', '', L.phrase.split(/[.:]/)[0].trim() + '.')); w.appendChild(t); w.appendChild(a);
    if (etoile) { var b = el('button', 'kw-etoile'); b.type = 'button'; majEtoile(b, l); b.addEventListener('click', function () { basculeFavori(l); majEtoile(b, l); }); w.appendChild(b); }
    return w;
  }
  function majEtoile(b, l) { var on = favoris.indexOf(l) >= 0; b.textContent = on ? '★' : '☆'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', (on ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + LABOS[l].nom); }
  function basculeFavori(l) { var i = favoris.indexOf(l); if (i >= 0) favoris.splice(i, 1); else favoris.unshift(l); garder('kw_dir_favoris', favoris); dessinerPerso(); }

  /* ---- barre de navigation : accueil + 9 familles, toujours visible ---- */
  function dessinerNav() {
    nav.textContent = '';
    var h = el('a', 'kw-ong kw-maison', 'Accueil'); h.href = '#accueil'; h.dataset.nav = 'accueil'; nav.appendChild(h);
    FAMILLES.forEach(function (f, i) {
      var a = el('a', 'kw-ong'); a.href = '#f-' + f.id; a.dataset.nav = f.id;
      var r = el('i'); r.style.backgroundImage = 'url(directeur-vignettes-familles.jpg)'; r.style.backgroundPosition = '0 ' + (i * 100 / (FAMILLES.length - 1)) + '%'; a.appendChild(r);
      a.appendChild(D.createTextNode(f.nom)); nav.appendChild(a);
    });
  }
  function majNav() {
    var id = etat.vue === 'accueil' ? 'accueil' : (etat.famille && etat.famille.id);
    nav.querySelectorAll('.kw-ong').forEach(function (a) { var on = a.dataset.nav === id; a.setAttribute('aria-current', on ? 'true' : 'false'); if (on && a.scrollIntoViewIfNeeded) try { a.scrollIntoViewIfNeeded(); } catch (e) { } });
  }

  /* ---- accueil ---- */
  var zoneFav, zoneRec;
  function dessinerAccueil() {
    accueil.textContent = '';
    accueil.appendChild(el('h1', '', 'Directeur d’effets'));
    accueil.appendChild(el('p', 'kw-chapo', 'Le studio des effets de Kwélafé Production. Choisis une famille, ouvre un labo, copie le code pour ton jeu.'));
    /* les modèles 3D ont aussi leur page à eux (29 déc. 2026, outils/bibliotheque-objets.cjs) */
    var bi = el('a', 'kw-biblio', 'Bibliothèque d’objets'); bi.href = 'https://claude.ai/artifact/4UvyXrNxnvEsvo1vLAHCsj'; bi.target = '_blank'; bi.rel = 'noopener'; accueil.appendChild(bi);
    var g = el('div', 'kw-grille'); g.id = 'kwFamilles'; FAMILLES.forEach(function (f, i) { g.appendChild(tuileFamille(f, i)); }); accueil.appendChild(g);
    accueil.appendChild(el('h2', '', 'Mes favoris')); zoneFav = el('div', 'kw-bande'); zoneFav.id = 'kwFavoris'; accueil.appendChild(zoneFav);
    accueil.appendChild(el('h2', '', 'Récemment ouvert')); zoneRec = el('div', 'kw-bande'); zoneRec.id = 'kwRecents'; accueil.appendChild(zoneRec);
    dessinerPerso();
  }
  function dessinerPerso() {
    if (!zoneFav) return;
    zoneFav.textContent = ''; zoneRec.textContent = '';
    if (!favoris.length) zoneFav.appendChild(el('p', 'kw-vide', 'Touche l’étoile ☆ d’un labo pour le retrouver ici.'));
    favoris.forEach(function (l) { zoneFav.appendChild(tuileLabo(l, true)); });
    if (!recents.length) zoneRec.appendChild(el('p', 'kw-vide', 'Les derniers labos ouverts apparaîtront ici.'));
    recents.forEach(function (l) { zoneRec.appendChild(tuileLabo(l, false)); });
  }
  function dessinerFamille(f) {
    vueFam.textContent = '';
    var r = el('button', 'kw-retour', '‹ Accueil'); r.type = 'button'; r.addEventListener('click', function () { aller('accueil'); }); vueFam.appendChild(r);
    var h = el('h1', '', f.nom); h.style.marginTop = '12px'; vueFam.appendChild(h); vueFam.appendChild(el('p', 'kw-chapo', f.phrase));
    var g = el('div', 'kw-grille'); f.labos.forEach(function (l) { g.appendChild(tuileLabo(l, true)); }); vueFam.appendChild(g);
  }

  /* ---- ouverture et fermeture des sections : un seul labo chargé ---- */
  function fermerSection(s) {
    if (!s.classList.contains('kw-ouvert')) return;
    s.classList.remove('kw-ouvert');
    s.querySelectorAll('iframe[data-src]').forEach(function (fr) { if (fr.getAttribute('src')) { fr.removeAttribute('src'); try { fr.contentWindow.location.replace('about:blank'); } catch (e) { } } });
    s.querySelectorAll('audio,video').forEach(function (m) { try { m.pause(); } catch (e) { } });
  }
  function ouvrirSection(s) {
    s.classList.add('kw-ouvert');
    s.querySelectorAll('iframe[data-src]').forEach(function (fr) { if (!fr.getAttribute('src')) fr.setAttribute('src', fr.getAttribute('data-src')); });
    /* texte d'introduction replié (un toucher le déplie) : les commandes et la scène remontent sous le doigt */
    if (!s.dataset.kwIntro) { s.dataset.kwIntro = '1'; Array.prototype.slice.call(s.children, 0, 4).forEach(function (p) { if (p.tagName === 'P' && p.textContent.length > 230 && !p.id) { p.classList.add('kw-intro', 'kw-replie'); p.setAttribute('role', 'button'); p.tabIndex = 0; p.addEventListener('click', function () { p.classList.toggle('kw-replie'); }); p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.classList.toggle('kw-replie'); } }); } }); }
    /* les scènes de la page recalculent leur taille quand elles reviennent à l'écran */
    setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) { } }, 60);
  }
  function fermerTout(sauf) { Object.keys(sections).forEach(function (id) { if (id !== sauf) fermerSection(sections[id]); }); }

  /* ---- barre d'outils du labo ---- */
  var titre = $('kwTitre'), phrase = $('kwPhrase'), ongletsEl = $('kwOnglets'), fav = $('kwFav'), dit = $('kwDit'), codeVu = $('kwCodeVu'), selProfil = $('kwProfil'), retour = $('kwRetour');
  var ditT = 0;
  function dire(t) { dit.textContent = t; clearTimeout(ditT); if (t) ditT = setTimeout(function () { dit.textContent = ''; }, 6000); }
  function dessinerOutils() {
    var L = LABOS[etat.labo]; if (!L) return;
    titre.textContent = L.nom; phrase.textContent = L.phrase; retour.textContent = '‹ ' + L.famille.nom;
    outils.style.setProperty('--c', L.famille.c);
    majEtoile(fav, L.id); codeVu.hidden = true; dire('');
    ongletsEl.textContent = '';
    if (L.onglets.length > 1) L.onglets.forEach(function (o) {
      var b = el('button', 'kw-tab', o[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.onglet = o[0]; b.setAttribute('aria-selected', o[0] === etat.onglet ? 'true' : 'false');
      b.style.setProperty('--c', L.famille.c); b.addEventListener('click', function () { aller(L.id, o[0]); }); ongletsEl.appendChild(b);
    });
  }
  function sectionOuverte() { return sections[etat.onglet]; }
  function cadreOuvert() { var s = sectionOuverte(); return s ? s.querySelector('iframe[data-src]') : null; }

  /* « Recommencer » : toujours le même bouton. Un cadre est rechargé ; une scène de la page reçoit son propre bouton de remise au début ; sinon la page se recharge sur ce labo. */
  function recommencer() {
    var s = sectionOuverte(); if (!s) return;
    var fr = cadreOuvert();
    if (fr) { var u = fr.getAttribute('data-src'); fr.removeAttribute('src'); setTimeout(function () { fr.setAttribute('src', u); }, 30); dire('Le labo redémarre.'); return 'cadre'; }
    var b = RECOMMENCER[etat.onglet] && s.querySelector(RECOMMENCER[etat.onglet]);
    if (!b) b = Array.prototype.filter.call(s.querySelectorAll('button'), function (x) { return /^(recommencer|rejouer|relancer|remettre|réinitialiser|effacer)/i.test(x.textContent.trim()); })[0];
    if (b) { b.click(); dire('C’est reparti du début.'); return 'bouton'; }
    dire('Le labo se recharge…'); setTimeout(function () { location.reload(); }, 150); return 'page';
  }
  /* « Copier le code » : le code de la section ouverte (son bloc de code), sinon la ligne qui charge le module dans un jeu. */
  function codeDuLabo() {
    var s = sectionOuverte(), L = LABOS[etat.labo]; if (!s) return '';
    var pres = Array.prototype.filter.call(s.querySelectorAll('pre'), function (p) { var t = p.textContent; return t.length > 12 && /KwFX|fx\.|window\.|<script|const |var |\(\)/.test(t) && !/^(Appuie|Remplis|Choisis|Le |La |Aucun)/.test(t.trim()); });
    var choisi = pres.filter(function (p) { return /code/i.test(p.id) && p.offsetParent !== null; })[0] || pres.filter(function (p) { return p.offsetParent !== null; }).pop() || pres.pop();
    if (choisi) return choisi.textContent.trim();
    var opt = (L.onglets.filter(function (o) { return o[0] === etat.onglet; })[0] || [])[2] || L.option;   /* un onglet peut avoir son propre module */
    if (opt) return '<script src="kwelafe-fx-coeur.js" data-kw-socle data-kw-options="' + opt + '"></script>';
    return '<script src="kwelafe-fx-coeur.js" data-kw-socle></script>\n<script src="kwelafe-fx.js"></script>\n<script>const fx = KwFX.init({ support: \'web\' });</script>';
  }
  function copier() {
    var t = codeDuLabo(); if (!t) return;
    function montre(msg) { codeVu.textContent = t; codeVu.hidden = false; dire(msg); }
    try { navigator.clipboard.writeText(t).then(function () { codeVu.hidden = true; dire('Code copié : colle-le dans ton jeu.'); }, function () { montre('Copie refusée ici : le code est affiché dessous, sélectionne-le.'); }); }
    catch (e) { montre('Le code est affiché dessous, sélectionne-le.'); }
  }
  /* Profil d'appareil : le même choix partout. Il règle l'économie de la page et la qualité des labos qui savent la régler. */
  var PROFILS = { pc: { nom: 'Ordinateur', tsl: '4', eco: false }, recent: { nom: 'iPad récent', tsl: '4', eco: false }, moyen: { nom: 'iPhone moyen', tsl: '2', eco: false }, ancien: { nom: 'Appareil ancien', tsl: '1', eco: true } };
  function appliquerProfil(parGeste) {
    var P = PROFILS[profil]; D.documentElement.dataset.kwProfil = profil;
    /* l'état vrai du mode économie est celui des Réglages (la case n'est à jour que panneau ouvert) */
    var eco = $('kw62-eco'), R = null; try { R = window.KwDirecteurReglages.reglages(); } catch (e) { }
    if (eco && parGeste && R && !!R.eco !== P.eco) { eco.checked = P.eco; eco.dispatchEvent(new Event('change', { bubbles: true })); }
    var s = sectionOuverte(); if (!s) return;
    if (parGeste) s.querySelectorAll('iframe[src]').forEach(function (f) { try { var c = f.contentWindow.KwFX_CHAINE; if (c && c.ordinateur) c.ordinateur(profil === 'pc'); } catch (e) { } });   /* l'image plus fine que l'écran est réservée à l'ordinateur */
    if (etat.onglet === 'tsl') profilTsl(s, P.tsl, 0);   /* la qualité du labo des matériaux suit le profil, dès que le labo est prêt */
    if (etat.onglet === 'nettete' && parGeste) { var n = s.querySelector('[data-nt="' + (profil === 'pc' ? 'recent' : profil) + '"]'); if (n) n.click(); }
    if (parGeste) dire('Profil « ' + P.nom + ' » : ' + (P.eco ? 'mode économie de la page, qualité légère.' : profil === 'pc' ? 'image plus fine que l\'écran, la plus belle.' : profil === 'recent' ? 'qualité riche.' : 'qualité normale.'));
  }

  var tslT = 0;
  function profilTsl(s, q, essai) {
    clearTimeout(tslT); if (etat.onglet !== 'tsl') return;
    var b = s.querySelector('[data-tsl-q="' + q + '"]'), L = null; try { L = window.KwDirecteurTsl && window.KwDirecteurTsl.labo(); } catch (e) { }
    if (!b || b.classList.contains('ok')) return;
    if (L && L.etat && L.etat().pret) { b.click(); return; }
    if (essai < 80) tslT = setTimeout(function () { profilTsl(s, q, essai + 1); }, 500);
  }
  /* La Conscience mesure la cadence image par image : elle ne veille que là où quelque chose s'anime (une scène ou un cadre).
     À l'accueil et dans les labos de texte, plus aucun rappel d'animation ne tourne. Le module n'est pas modifié. */
  function conscience() {
    var C = window.KwFX_CONSCIENCE; if (!C || !C.veiller || !C.dormir) return;
    var s = etat.vue === 'labo' && sections[etat.onglet], vivant = !!(s && s.querySelector('canvas,iframe,.stage,[id$="Zone"]'));
    try { if (vivant) C.veiller(); else C.dormir(); } catch (e) { }
  }
  /* ---- navigation ---- */
  function resoudre(h) {
    h = (h || '').replace(/^#/, ''); try { h = decodeURIComponent(h); } catch (e) { }
    if (!h || h === 'accueil') return { vue: 'accueil' };
    if (h.indexOf('f-') === 0) { var f = FAMILLES.filter(function (x) { return x.id === h.slice(2); })[0]; if (f) return f.labos.length === 1 ? { vue: 'labo', labo: f.labos[0] } : { vue: 'famille', famille: f }; }
    if (RETIRES[h]) return RETIRES[h] === 'accueil' ? { vue: 'accueil' } : { vue: 'labo', labo: RETIRES[h] };
    if (LABOS[h] && !(sections[h] && SECTION[h] !== h)) return { vue: 'labo', labo: h };
    if (SECTION[h]) return { vue: 'labo', labo: SECTION[h], onglet: h };
    if (LABOS[h]) return { vue: 'labo', labo: h };
    var i = h.lastIndexOf('-'); if (i > 0 && LABOS[h.slice(0, i)] && SECTION[h.slice(i + 1)] === h.slice(0, i)) return { vue: 'labo', labo: h.slice(0, i), onglet: h.slice(i + 1) };
    var e = $(h), s = e && e.closest && e.closest('section.band'); if (s && SECTION[s.id]) return { vue: 'labo', labo: SECTION[s.id], onglet: s.id, cible: e };
    return null;
  }
  function adresse() { if (etat.vue === 'accueil') return '#accueil'; if (etat.vue === 'famille') return '#f-' + etat.famille.id; var L = LABOS[etat.labo]; return '#' + (etat.onglet === L.onglets[0][0] ? L.id : L.id + '-' + etat.onglet); }
  var silence = false;
  function montrer(r, sansDefiler) {
    if (!r) return false;
    res.hidden = true;
    if (r.vue === 'labo') {
      var L = LABOS[r.labo], o = r.onglet && SECTION[r.onglet] === L.id ? r.onglet : (etat.labo === L.id && !r.onglet && etat.onglet ? L.onglets[0][0] : L.onglets[0][0]);
      if (!sections[o]) return false;
      etat.vue = 'labo'; etat.labo = L.id; etat.onglet = o; etat.famille = L.famille;
      fermerTout(o); accueil.hidden = true; vueFam.hidden = true; outils.hidden = false; dessinerOutils(); ouvrirSection(sections[o]); appliquerProfil(false);
      if (o === 'performance') { var p = $('kw62-pan'), b = $('kw62-btn'); if (p && b && !p.classList.contains('on')) b.click(); }
      var i = recents.indexOf(L.id); if (i >= 0) recents.splice(i, 1); recents.unshift(L.id); recents = recents.slice(0, 6); garder('kw_dir_recents', recents);
    } else if (r.vue === 'famille') {
      etat.vue = 'famille'; etat.famille = r.famille; etat.labo = etat.onglet = null; fermerTout(); accueil.hidden = true; outils.hidden = true; vueFam.hidden = false; dessinerFamille(r.famille);
    } else {
      etat.vue = 'accueil'; etat.famille = etat.labo = etat.onglet = null; fermerTout(); vueFam.hidden = true; outils.hidden = true; accueil.hidden = false; dessinerPerso();
    }
    majNav(); conscience();
    var a = adresse(); if (location.hash !== a) { silence = true; try { history.replaceState(null, '', a); } catch (e) { location.hash = a; } setTimeout(function () { silence = false; }, 0); }
    if (!sansDefiler) { if (r.cible && r.cible.scrollIntoView) { defilerNatif.call(r.cible, { block: 'center' }); flash(r.cible); } else window.scrollTo(0, 0); }
    return true;
  }
  function aller(a, b) {
    if (a === 'accueil') return montrer({ vue: 'accueil' });
    if (LABOS[a] && b) return montrer({ vue: 'labo', labo: a, onglet: b });
    return montrer(resoudre(a));
  }
  function flash(e) { try { e.classList.add('kw-flash'); setTimeout(function () { e.classList.remove('kw-flash'); }, 1800); } catch (x) { } }
  window.addEventListener('hashchange', function () { if (silence) return; var r = resoudre(location.hash); if (r) montrer(r); });
  /* un lien de la page vers une autre section ouvre le bon labo */
  D.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    var r = resoudre(a.getAttribute('href')); if (r) { e.preventDefault(); try { history.pushState(null, '', a.getAttribute('href')); } catch (x) { } montrer(r); }
  });
  /* un script de la page qui fait défiler vers un élément d'un labo fermé ouvre d'abord ce labo */
  var defilerNatif = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function () {
    try {
      var s = this.closest && this.closest('section.band');
      if (s && SECTION[s.id] && !s.classList.contains('kw-ouvert')) montrer({ vue: 'labo', labo: SECTION[s.id], onglet: s.id }, true);
    } catch (e) { }
    return defilerNatif.apply(this, arguments);
  };

  /* ---- recherche : un effet, un labo ou un module ---- */
  function norm(s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  var index = null;
  function construireIndex() {
    var I = [], vus = {};
    function aj(type, nom, sous, cle, action) { var k = type + '|' + nom + '|' + sous; if (!nom || vus[k]) return; vus[k] = 1; I.push({ type: type, nom: nom, sous: sous, n: norm(nom + ' ' + (cle || '')), action: action }); }
    FAMILLES.forEach(function (f) { aj('f', f.nom, f.phrase, '', function () { montrer(resoudre('f-' + f.id)); }); });
    ORDRE.forEach(function (l) { var L = LABOS[l]; aj('l', L.nom, L.famille.nom + ' · ' + L.phrase, L.mots + ' ' + L.onglets.map(function (o) { return o[1]; }).join(' '), function () { aller(l); }); });
    /* modules du Cœur */
    try { (window.KwFX_COEUR.catalogue() || []).forEach(function (m) { var id = m.id || m.nom || m.cle; if (!id) return; aj('m', (m.titre || m.nom || id) + '', 'Module du Cœur' + (m.global ? ' · ' + m.global : '') + (m.fichier ? ' · ' + m.fichier : ''), id + ' ' + (m.global || '') + ' ' + (m.fichier || '') + ' ' + (m.role || m.description || ''), function () { aller('coeur', 'coeur'); setTimeout(function () { var c = Array.prototype.filter.call(sections.coeur.querySelectorAll('b,code,h3,summary,td'), function (x) { return norm(x.textContent).indexOf(norm(id)) >= 0; })[0]; if (c) { defilerNatif.call(c, { block: 'center' }); flash(c); } }, 250); }); }); } catch (e) { }
    /* effets de la galerie, puis commandes et titres de chaque section */
    Object.keys(sections).forEach(function (id) {
      var l = SECTION[id]; if (!l) return; var L = LABOS[l], o = L.onglets.filter(function (x) { return x[0] === id; })[0];
      var sel = id === 'galerie' ? '#gal b,h3' : id === 'sonotheque' ? 'h3' : 'h3,h4,button,summary,option';
      sections[id].querySelectorAll(sel).forEach(function (e) {
        var t = (e.getAttribute('data-nom') || e.textContent || '').replace(/\s+/g, ' ').trim(); if (t.length < 3 || t.length > 70 || /^[☆★▶]/.test(t)) return;
        aj(id === 'galerie' && e.closest('#gal') ? 'e' : 'c', t, L.nom + (L.onglets.length > 1 ? ' · ' + o[1] : ''), '', function () { aller(l, id); setTimeout(function () { var c = e.tagName === 'OPTION' ? e.parentElement : e; if (c.offsetParent !== null) { defilerNatif.call(c, { block: 'center' }); flash(c); } }, 200); });
      });
    });
    return I;
  }
  var ETIQ = { f: ['Famille', ''], l: ['Labo', 'c'], m: ['Module', 'm'], e: ['Effet', 'e'], c: ['Commande', ''] }, POIDS = { l: 0, f: 1, e: 2, m: 3, c: 4 };
  function chercher(q) {
    q = norm(q).trim(); if (!q) return [];
    if (!index) index = construireIndex();
    var mots = q.split(/\s+/);
    return index.filter(function (x) { return mots.every(function (m) { return x.n.indexOf(m) >= 0; }); })
      .sort(function (a, b) { return (POIDS[a.type] - POIDS[b.type]) || ((norm(a.nom).indexOf(q) === 0 ? 0 : 1) - (norm(b.nom).indexOf(q) === 0 ? 0 : 1)) || a.nom.length - b.nom.length; }).slice(0, 40);
  }
  function afficherResultats() {
    var q = rech.value, R = chercher(q); res.textContent = '';
    if (!q.trim()) { res.hidden = true; return; }
    res.hidden = false;
    if (!R.length) { res.appendChild(el('p', '', 'Rien trouvé pour « ' + q + ' ». Essaie un autre mot : feu, pluie, kaz, ombres…')); return; }
    res.appendChild(el('p', '', R.length + (R.length > 1 ? ' résultats' : ' résultat')));
    R.forEach(function (x) {
      var b = el('button', 'kw-res'); b.type = 'button'; var e = el('em', ETIQ[x.type][1], ETIQ[x.type][0]); b.appendChild(e);
      var t = el('span'); t.appendChild(D.createTextNode(x.nom)); t.appendChild(el('small', '', x.sous)); b.appendChild(t);
      b.addEventListener('click', function () { res.hidden = true; rech.value = ''; rech.blur(); x.action(); }); res.appendChild(b);
    });
  }
  rech.addEventListener('input', afficherResultats);
  rech.addEventListener('focus', function () { index = null; if (rech.value.trim()) afficherResultats(); });
  rech.addEventListener('keydown', function (e) { if (e.key === 'Escape') { rech.value = ''; res.hidden = true; rech.blur(); } if (e.key === 'Enter') { var b = res.querySelector('.kw-res'); if (b) b.click(); } });
  D.addEventListener('pointerdown', function (e) { if (!res.hidden && !res.contains(e.target) && e.target !== rech) res.hidden = true; });
  D.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); rech.focus(); } });

  /* ---- branchements ---- */
  $('kwRecommencer').addEventListener('click', recommencer);
  $('kwCopier').addEventListener('click', copier);
  fav.addEventListener('click', function () { if (etat.labo) { basculeFavori(etat.labo); majEtoile(fav, etat.labo); } });
  retour.addEventListener('click', function () { if (etat.famille) montrer(etat.famille.labos.length === 1 ? { vue: 'accueil' } : { vue: 'famille', famille: etat.famille }); });
  selProfil.value = profil;
  selProfil.addEventListener('change', function () { profil = selProfil.value; garder('kw_dir_profil', profil); appliquerProfil(true); });

  /* ---- état du gouverneur dans « Performance » ---- */
  function majPerf() {
    var z = $('kwPerfEtat'); if (!z) return;
    var g = window.KwDirecteurGouverneur ? window.KwDirecteurGouverneur.etat() : null, c = D.querySelectorAll('iframe[data-src][src]').length;
    z.textContent = (g ? g.suivies + ' scènes suivies, ' + g.enPause + ' en pause. ' : '') + c + ' cadre de labo chargé sur ' + D.querySelectorAll('iframe[data-src]').length + '.';
  }
  setInterval(function () { if (etat.onglet === 'performance') majPerf(); }, 1500);

  /* ---- démarrage ---- */
  dessinerNav(); dessinerAccueil();
  montrer(resoudre(location.hash) || { vue: 'accueil' });
  /* « prêt » : la page a fini de charger (repère pour les tests et le diagnostic) */
  /* les matières de la coque sont fabriquées après le premier affichage, pour ne pas retarder le démarrage */
  function pret() { setTimeout(matieres, 30); setTimeout(function () { D.documentElement.classList.add('kw-pret'); }, 900); }
  if (D.readyState === 'complete') pret(); else window.addEventListener('load', pret);

  window.KwDirecteur = {
    version: '2.0', ouvrir: aller, accueil: function () { return montrer({ vue: 'accueil' }); },
    famille: function (id) { return montrer(resoudre('f-' + id)); },
    etat: function () { return { vue: etat.vue, labo: etat.labo, onglet: etat.onglet, famille: etat.famille && etat.famille.id, favoris: favoris.slice(), recents: recents.slice(), profil: profil, cadresCharges: D.querySelectorAll('iframe[data-src][src]').length, sectionsOuvertes: D.querySelectorAll('section.band.kw-ouvert').length, pret: D.documentElement.classList.contains('kw-pret') }; },
    familles: function () { return FAMILLES.map(function (f) { return { id: f.id, nom: f.nom, phrase: f.phrase, labos: f.labos.slice() }; }); },
    labos: function () { return ORDRE.map(function (l) { return { id: l, nom: LABOS[l].nom, famille: LABOS[l].famille.id, onglets: LABOS[l].onglets.map(function (o) { return o[0]; }) }; }); },
    retires: function () { return Object.keys(RETIRES); },
    chercher: function (q) { index = null; return chercher(q).map(function (x) { return { type: x.type, nom: x.nom, sous: x.sous }; }); },
    /* ouvre le labo qui contient un élément (sélecteur CSS ou élément) : ce que fait la personne avant d'y toucher ; sert aussi aux tests */
    voir: function (q) { try { var e = typeof q === 'string' ? D.querySelector(q) : q, sec = e && e.closest && e.closest('section.band'); if (sec && SECTION[sec.id] && !sec.classList.contains('kw-ouvert')) return montrer({ vue: 'labo', labo: SECTION[sec.id], onglet: sec.id }, true); } catch (x) { } return false; },
    recommencer: recommencer, code: codeDuLabo, favori: basculeFavori
  };
})();
