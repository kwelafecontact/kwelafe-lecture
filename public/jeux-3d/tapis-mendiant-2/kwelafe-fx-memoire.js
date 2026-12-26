/*!
 * KwFX Mémoire v1.0 : ce que KwFX a appris et qui n'était inscrit nulle part dans son cœur (12 décembre 2026).
 * Kwélafé Production · kwelafeproduction.com
 *
 * Règle de la maison : un savoir appris dans un jeu ne reste jamais dans ce jeu. Il entre dans le cœur de KwFX et dans la mémoire d'iakwfx
 * (kwelafe-fx-iakwfx-savoirs.js). Ce fichier range, dans cette mémoire, les compétences dont le module ne s'inscrivait pas lui-même :
 * les extensions du moteur (v5.2 à v5.7), les modules de flore et d'insectes, le catalogue Mékanik, Studios, Gardiens, les évolutions
 * de fx.champ (v4.5 à v4.9), le Labo moteur, les labos 3D et les réglages de performance du Directeur d'effets.
 * Un module qui s'inscrit déjà lui-même n'est jamais écrasé.
 *
 *   KwFX_MEMOIRE.inscrire()        // range les savoirs manquants dans KwFX_SAVOIRS (appelé tout seul au chargement)
 *   KwFX_MEMOIRE.liste()           // [{ sujet, ou, moduleNom, resume }] : les savoirs que ce fichier porte
 *   KwFX_MEMOIRE.audit()           // { attendus, inscrits, manquants, horsCoeur } : ce qui manque dans la mémoire d'iakwfx
 *   KwFX_SAVOIRS.consulter('champs-de-force')       // la fiche complète d'un savoir
 *   KwFX_SAVOIRS.avantDeCreer('flore3d')            // la liste à suivre avant de créer
 *
 * Honnêteté : ce sont des fiches de connaissance, pas des mesures. Les limites de chaque module (non testé sur iPhone ou iPad, repères à
 * faire valider) restent écrites dans ses « pièges » : aucune ne disparaît en passant dans la mémoire.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0', DATE = '2026-12-12';

  var APPRIS = [
    { sujet: 'memory-lontan-savoirs', ou: 'labo', moduleNom: 'jeux/memory-lontan/index.html', version: '1.0',
      resume: "Ce que Memory lontan apprend au cœur : un memory de 90 niveaux en 5 pièces, 28 objets, rangement par glisser, veillée à la lampe, letchi précieux, images remplaçables sans toucher au code.",
      regles: ["Un jeu qui attend des illustrations de KWélafé joue avec des formes propres : la liste img/liste.js dit quelles images existent, le jeu ne cherche jamais les autres (aucune erreur 404).", "Ranger par glisser : l'objet suit le doigt, on peut aussi toucher l'objet puis la pièce, et passer sans pénalité.", "Veillée : un calque sombre au trou lumineux suit le doigt, les cartes retournées passent au-dessus du calque.", "Le plateau se recalcule quand la zone change de taille (ResizeObserver), et le bandeau d'information garde une hauteur fixe en portrait.", "Letchi précieux : un toutes les 3 à 5 minutes de jeu effectif, 45 secondes pour le toucher, aucune pénalité si on le laisse."],
      pieges: ["Mesuré dans Chromium seulement (rendu logiciel) : aucun chiffre réel sur iPhone ou iPad.", "Les noms créoles marqués repère sont à faire valider avec la graphie de l'Académie de La Réunion."],
      sources: ["documentation/MEMORY-LONTAN.md", "jeux/memory-lontan/lontan-donnees.js"] },
    { sujet: 'champs-de-force', ou: 'moteur', moduleNom: 'kwelafe-fx-champs.js', version: '5.3',
      resume: "Champs de force du décor : vortex, attracteur, répulseur, souffle, turbulence, trou, obstacle et doigt du joueur agissent sur toutes les particules, à la manière de Niagara ou de VFX Graph.",
      regles: ["Le décor agit sur les particules : fx.champs() rend une poignée par champ (deplacer, regler, retirer).", "Au plus 24 champs à la fois, les plus anciens s'effacent : un iPad ne doit jamais souffrir.", "Les champs ne coûtent rien tant qu'il n'y en a aucun.", "Un effet peut les ignorer avec sansChamps: true sur sa couche."],
      pieges: ["Mesurer avec ?banc=1 sur l'appareil avant de multiplier les champs : aucune mesure sur iPhone ou iPad n'est consignée ici."],
      sources: ["En-tête de kwelafe-fx-champs.js"] },
    { sujet: 'sensation-game-feel', ou: 'moteur', moduleNom: 'kwelafe-fx-sensation.js', version: '5.4',
      resume: "Game feel : secousse à traumatisme, coup de zoom à ressort, arrêt sur image, ralenti, écrasement et étirement, retour haptique, branchés tout seuls sur les événements de KwFX.",
      regles: ["Automatique sur bonne série longue, coupe, combo, pépite, erreur grave, niveau, victoire et record.", "Respecte secousses: false et reduireAnimations: true (tout coupé), et le public « petit » (moitié moins fort).", "Utilise les propriétés CSS translate, rotate et scale : le jeu garde son propre transform."],
      pieges: ["Le retour haptique d'iPhone passe par un interrupteur invisible : Apple Books peut l'ignorer, le jeu reste identique sans le tic."],
      sources: ["En-tête de kwelafe-fx-sensation.js"] },
    { sujet: 'mixage-sonore', ou: 'moteur', moduleNom: 'kwelafe-fx-mixage.js', version: '5.5',
      resume: "Table de mixage : tous les sons de KwFX passent par une chaîne unique (bus effets, ambiance, musique, interface, réverbération, compresseur, limiteur). Aucune voix.",
      regles: ["Acoustique du lieu : kaz, grotte, lagon, forêt, plein air, cratère.", "Ducking : les grands moments baissent l'ambiance et la musique un instant, puis les rendent en douceur.", "La pause étouffe le son ; le limiteur empêche toute saturation même avec dix bruitages à la fois.", "Uniquement bruitages, ambiances et musiques instrumentales (règle de la maison)."],
      pieges: ["Le son d'iPhone et d'iPad peut passer en « interrupted » : voir aussi le paysage sonore de vol pour la reprise du contexte audio."],
      sources: ["En-tête de kwelafe-fx-mixage.js"] },
    { sujet: 'gouverneur-qualite', ou: 'moteur', moduleNom: 'kwelafe-fx-gouverneur.js', version: '5.6',
      resume: "Gouverneur : mesure chaque image (moyenne, pire 5 %, saccades), repère l'appareil et règle six paliers de qualité, de tout au minimum.",
      regles: ["On descend vite (pire 5 % au-dessus de 24 ms pendant 1,2 s), on ne remonte que lentement (8 s calmes, rien dans les 15 s après une baisse).", "Trois baisses en une minute verrouillent le palier : l'appareil chauffe.", "Batterie sous 20 % et non branchée : palier 3 au plus.", "g.facteur() sert à adapter aussi le nombre d'objets du jeu."],
      pieges: ["Ne pas l'empiler avec KwFX Échelle, qui refuse le Gouverneur ; pour la super-résolution de fx.superRes3d, passer par g.superRes.", "Aucun chiffre réel sur iPhone ou iPad consigné ici."],
      sources: ["En-tête de kwelafe-fx-gouverneur.js"] },
    { sujet: 'marine', ou: 'moteur', moduleNom: 'kwelafe-fx-marine.js', version: '5.7',
      resume: "Mer vivante : houle de Gerstner, écume, météo, bateau (roulis, tangage), orage, pluie, pêche, caméra et audio, issue du pack KwFX Marine RC1.",
      regles: ["Chargement sur demande, jamais par défaut ; aucune ligne du cœur n'est remplacée.", "Modes de performance : auto, ultra, premium, balanced, battery, safe ; cadenceur 30 ou 60 images/s.", "Les dessins qui lisent des variables globales du jeu restent dans le HTML de référence."],
      pieges: ["WebGL2, Safari, Android, autonomie et endurance de 30 min non certifiés : ne pas passer en production sans test sur iPhone et iPad."],
      sources: ["En-tête de kwelafe-fx-marine.js"] },
    { sujet: 'rendu-etalonnage', ou: 'moteur', moduleNom: 'kwelafe-fx-rendu.js', version: '5.2',
      resume: "Post-traitement comme au cinéma : étalonnage (neutre, pei, soir, nuit, volcan, lagon, aquarelle, cyclone), vignette, grain et aberration chromatique, pour les jeux DOM (rendu2d) et three.js (rendu3d).",
      regles: ["Tout est facultatif et coupé si l'appareil est lent : le gouverneur réduit d'abord le grain, puis l'aberration.", "reduireAnimations: true coupe les pulsations.", "rendu3d : éclairage en trois points, ombres douces, tonalité ACES."],
      pieges: ["Ne pas l'empiler avec KwFX Cinéma : ils font le même travail (fx.rendu3d et fx.superRes3d)."],
      sources: ["En-tête de kwelafe-fx-rendu.js", "CLAUDE.md : KwFX Cinéma"] },
    { sujet: 'flore3d', ou: 'module', moduleNom: 'kwelafe-fx-flore3d.js', version: '1.2',
      resume: "Flore de La Réunion fabriquée par le code (arbres, palmiers, fougères, plantes cultivées, fleurs) avec vent, croissance et fruits à cueillir. Bananier, flamboyant et filao refaits d'après des photos ; flore.paysage charge des secteurs autour de la caméra.",
      regles: ["Aucune image à charger : tube, lame et boule composent chaque espèce (flore.creer('bananier', ...)).", "flore.paysage : profils mobile (128 m, 150 000 triangles) et bureau (256 m, 600 000), même graine = même paysage, ombres seulement au niveau 0.", "lodPourDistance : 3 niveaux avec hystérésis (seuils 22 et 55 m, retours à 18 et 50 m).", "Plafond de triangles : les plantes les plus lointaines passent d'abord au niveau le plus simple."],
      pieges: ["Proportions estimées à l'œil d'après des photos, sans mesure ; régime de bananes simplifié.", "Non testé sur iPhone ou iPad, images par seconde non mesurées.", "Le générateur KwBotany reste séparé ; flore3d est le seul outil gardé dans le Directeur d'effets."],
      sources: ["documentation/KWFX-FLORE3D-BANANIER.md"] },
    { sujet: 'flore3d-etages', ou: 'module', moduleNom: 'kwelafe-fx-flore3d-etages.js', version: '1.0',
      resume: "Onze plantes d'avant la colonisation ajoutées à flore3d (benjoin, grand natte, bois de nèfles, bois blanc, agarista, mahot, scaevola, branle, ambaville, calumet, fougère de sol) pour garnir tous les étages de l'île.",
      regles: ["À charger après kwelafe-fx-flore3d.js (v1.2 ou plus).", "Même méthode que les autres espèces : tout est fabriqué par le code.", "KwFX_FLORE3D_ETAGES.ids liste les identifiants ajoutés."],
      pieges: ["Ce sont des recettes de forme, pas des portraits botaniques : chaque espèce porte controle: 'general' tant qu'elle n'a pas été comparée côte à côte à des photos."],
      sources: ["En-tête de kwelafe-fx-flore3d-etages.js"] },
    { sujet: 'insectes3d', ou: 'module', moduleNom: 'kwelafe-fx-insectes3d.js', version: '1.1',
      resume: "Insectes 3D fabriqués par le code : papillons, abeilles, guêpes, sauterelles, mouches, moustiques, coccinelles, avec vol qui rebondit ou stationne, battements d'ailes et pattes articulées.",
      regles: ["Aucune image à charger.", "Plus de variétés de papillons et une meilleure stabilité (demande du 30 nov. 2026).", "Seulement des espèces de La Réunion."],
      pieges: ["Pour les 24 espèces du Bestiaire à fréquence de vol réelle, voir le savoir « bestiaire »."],
      sources: ["En-tête de kwelafe-fx-insectes3d.js"] },
    { sujet: 'bestiaire', ou: 'labo', moduleNom: 'kwelafe-bestiaire.js', version: '1.0',
      resume: "Bestiaire des insectes (version 2.2) : 44 insectes de La Réunion modelés dans Blender (six pattes articulées dont les pieds se posent, quatre ailes nervurées), au moins six gestes chacun, vol à la fréquence réelle avec flou de mouvement, marche en trépied, chaque valeur marquée « source » ou « repère ». Module ES (import { creer }).",
      regles: ["1 unité = 1 cm ; creer('papillon-pature-m', { graine, echelle }).", "Un jeu en prend une copie locale avec outils/synchroniser-bestiaire.cjs.", "Ce n'est pas un jeu : aucune règle de jeu dans le labo."],
      pieges: ["Module ES : il ne se charge pas par une balise script classique, donc le Cœur ne le charge pas.", "Mesuré dans Chromium seulement, non testé sur iPhone ou iPad."],
      sources: ["documentation/BESTIAIRE-LABO.md"] },
    { sujet: 'mecaniques-mekanik', ou: 'module', moduleNom: 'kwelafe-fx-mecaniques.js', version: '4.9',
      resume: "Mékanik : catalogue de 376 mécaniques de jeu, éprouvées dans le jeu vidéo ou inventées pour Kwélafé, avec leur niveau d'éthique (s sain, a avec précaution, x interdit).",
      regles: ["KwFX.mecaniques.chercher('combo') et KwFX.mecaniques.liste({ famille, ethique }).", "Chaque fiche dit quoi, ce que cela donne pour Kwélafé, un exemple et l'outil KwFX à utiliser.", "Les mécaniques « x » sont des pièges interdits (achats cachés, pression, minuteurs qui culpabilisent)."],
      pieges: ["Un jeu Kwélafé a au minimum 5 mécaniques différentes : le catalogue sert à les choisir, pas à les empiler sans test."],
      sources: ["En-tête de kwelafe-fx-mecaniques.js"] },
    { sujet: 'quiz', ou: 'module', moduleNom: 'kwelafe-fx-quiz.js', version: '1.0',
      resume: "Quiz commun : banques thématiques sourcées, tirage sans répétition, progression enregistrée par jeu, jalons à 50, 100 et 150 questions réussies, fenêtre autonome en portrait et en paysage.",
      regles: ["La bonne réponse est toujours déclarée en premier dans une banque : le module mélange.", "Le jeu appelle KwFX_QUIZ.ouvrir({ ... }) ; aucun moteur modifié.", "Les banques par thème sont dans kwelafe-quiz-*.js."],
      pieges: ["Un quiz ne doit pas s'ouvrir pendant une feuille de choix ou une phase d'alerte (voir KwFX Crise)."],
      sources: ["En-tête de kwelafe-fx-quiz.js"] },
    { sujet: 'reglages-joueur', ou: 'moteur', moduleNom: 'kwelafe-fx-reglages.js', version: '2',
      resume: "Bouton « Réglages » et panneau tactile : phrases (bravo, encouragements, onomatopées), force des effets, secousse, taille du texte, volume selon l'âge, modes.",
      regles: ["Les phrases se changent, s'ajoutent et se retirent au toucher (iPad, iPhone) comme à la souris."],
      pieges: ["Les phrases enregistrées restent douces : pas de message qui met la pression, surtout pour les enfants."],
      sources: ["En-tête de kwelafe-fx-reglages.js"] },
    { sujet: 'echelle', ou: 'module', moduleNom: 'kwelafe-fx-echelle.js', version: '1.0',
      resume: "KwFX Échelle : résolution dynamique pour les jeux three.js sans compositeur.",
      regles: ["Disponible mais non branché dans le Régulateur de trafic depuis l'arrivée de KwFX Perf, qui contient déjà la résolution dynamique."],
      pieges: ["Ne pas l'empiler avec KwFX Perf, KwFX Cinéma, fx.superRes3d ni le Gouverneur sur un même renderer."],
      sources: ["documentation/KWFX-ECHELLE.md"] },
    { sujet: 'studios-100-techniques', ou: 'module', moduleNom: 'kwelafe-fx-studios.js', version: '1.0',
      resume: "100 techniques inspirées de grands studios, en 10 familles, avec rendu de démonstration, conseiller, fiche à copier et petites fonctions réutilisables (KwFX_STUDIOS.maths).",
      regles: ["KwFX_STUDIOS.conseiller({ type, public, mode }) puis reprendre le réglage de la fiche.", "Recettes inspirées de pratiques publiques : aucun code, image ou son d'un studio n'est repris.", "En option dans le Cœur, jamais dans le socle (87 Ko)."],
      pieges: ["Ce sont des démonstrations sur une scène d'essai, pas encore branchées dans un jeu.", "Les chiffres sont des points de départ à régler jeu par jeu avec le Maître de jeu.", "Non testé sur iPhone ou iPad."],
      sources: ["documentation/KWFX-STUDIOS.md"] },
    { sujet: 'gardiens-de-l-ile', ou: 'module', moduleNom: 'kwelafe-fx-gardiens.js', version: '1.1',
      resume: "Charte « Gardiens de l'île » : fiche à 5 questions et 6 piliers, gestes de protection comptés pour de vrai, mots créoles gagnés, bilan « Ce que tu as protégé aujourd'hui », contrôle du ton.",
      regles: ["Tout jeu reconstruit déclare sa fiche : KwFX_GARDIENS.declarer({ ... }).", "Un geste est compté seulement quand le joueur le fait : KwFX_GARDIENS.geste(pilier, texte, n).", "Signature : « Préserver aujourd'hui ce que nous voulons transmettre demain. »"],
      pieges: ["Le module mesure des gestes dans la partie, pas l'effet sur un vrai joueur.", "Les faits (espèces, histoire, savoir-faire) restent à sourcer et à faire valider (AVE2M, Parc national, associations)."],
      sources: ["documentation/KWFX-GARDIENS.md"] },
    { sujet: 'kolam-poudre', ou: 'module', moduleNom: 'kwelafe-fx-kolam.js', version: '1.0',
      resume: "Poudre colorée façon kolam et rangoli : pétales pointus en couches, couronne arc-en-ciel, feuilles nervurées, pois blancs, fleur centrale, petites lampes, grain de poudre ; le dessin se pose du centre vers le bord (floraison) ; coloriage : on choisit une couleur et on verse la poudre en glissant le doigt dans chaque partie. Canvas 2D, aucune image.",
      regles: ["KwFX_KOLAM.creer({ taille, petales, graine, palette }).dessiner(ctx, croissance) ; KwFX_KOLAM.floraison(canvas, opts) pour l'animation ; KwFX_KOLAM.coloriage(canvas, opts) pour verser la poudre.", "Même graine = même dessin ; quatre palettes (fete, soleil, lagon, letchi).", "KwFX_KOLAM.plan() rend les couches en données pures, testables sans écran."],
      pieges: ["Les proportions sont un repère d'après deux photos de rangoli fournies par KWélafé : ni motif traditionnel précis, ni copie d'une œuvre.", "Le lien du kolam avec la communauté tamoule de La Réunion reste à faire valider.", "Non mesuré sur iPhone ni iPad."],
      sources: ["documentation/KWFX-KOLAM.md"] },
    { sujet: 'paille3d', ou: 'module', moduleNom: 'kwelafe-fx-paille3d.js', version: '1.0',
      resume: "Paille-en-queue 3D qui plane en cercles et hibiscus rouge 3D, faits par le code (aucune image). Tu passes THREE au module.",
      regles: ["P.pailleEnQueue(THREE, { scene, centre, rayon, vitesse }) rend objet, maj(dt) et liberer().", "P.hibiscus(THREE, { echelle, graine }) rend un Group à poser dans la scène.", "La queue fait environ deux fois la longueur du corps ; les ailes sont longues et pointues."],
      pieges: ["Plumage et proportions décrits d'après la fiche de l'espèce (Phaethon lepturus), sans comparaison côte à côte consignée."],
      sources: ["En-tête de kwelafe-fx-paille3d.js"] },
    { sujet: 'champ-recolte-plantation', ou: 'moteur', moduleNom: 'kwelafe-fx.js (fx.champ, v4.5 à v4.9)', version: '4.9',
      resume: "fx.champ() : champ de récolte et de plantation pour les écoles. v4.5 fertilité, compost, marché ; v4.6 calendrier et saisons, Loupe, fiches sourcées ; v4.7 rotation, altitude, 19 questions ; v4.8 gel, cyclone en 5 phases, mode enseignant ; v4.9 sécheresse, pluies de ravine, fiches imprimables.",
      regles: ["Aucune punition : pas de minuteur, pas d'achat caché, pas de voix, aucun événement automatique (gel, cyclone, sécheresse, ravine se déclenchent par bouton).", "Hors saison ou hors altitude, une culture pousse à 60 % de la vitesse avec un message doux, sans perte.", "Chaque donnée porte son niveau de preuve : « source » (chiffre public) ou « repère » (ordre de grandeur à faire valider).", "Le mode enseignant n'enregistre rien : aucun nom, aucune note."],
      pieges: ["Les repères doivent être validés (Chambre d'agriculture, enseignant agricole) avant tout usage scolaire.", "Le gel et le cyclone sont des simulations simplifiées, pas des prévisions.", "Impression testée par émulation et export PDF, pas avec une vraie imprimante.", "Non Stable, mesuré dans Chromium seulement, non testé sur iPhone ou iPad."],
      sources: ["documentation/KWFX-CHAMP-V45.md à KWFX-CHAMP-V49.md"] },
    { sujet: 'moteur-labo', ou: 'labo', moduleNom: 'jeux/moteur-labo/', version: '3',
      resume: "Labo moteur : éditeur de scène, rendu avec reflets et ombres douces, physique de sphères puis de boîtes rigides, animateur à états, A*, occlusion ambiante et lueur, section « Faire un jeu » (KwMoteur.Jeu), mesure sur l'appareil et préparation d'un export iOS.",
      regles: ["Physique à pas fixe avec grille de voisinage ; déplacement par grille, A*, lissage et séparation des agents.", "Mesure sur 15 secondes : images par seconde, p50, p95, p99, pire 1 %, dérive (signe de limitation thermique).", "Aucun moteur modifié : le labo s'appuie sur three.js du dossier jeux/commun/."],
      pieges: ["Aucun chiffre réel sur iPhone ou iPad : le bouton « Mesurer » est fait pour être lancé sur l'appareil.", "Pas d'éclairage global ni de réflexions d'écran ; pas d'import de modèles (retiré à la demande de KWélafé).", "L'application iOS n'est pas fabriquée, seulement préparée (Capacitor)."],
      sources: ["documentation/MOTEUR-LABO.md", "documentation/EXPORT-IOS.md"] },
    { sujet: 'labos-pei-3d', ou: 'labo', moduleNom: 'jeux/labos-pei/labo3d.js', version: '1',
      resume: "Vue 3D des ateliers péi : socle Labo3D, moteur labo3d-atelier.js (paillasse, une station par étape) et une scène par atelier. Les 51 ateliers chargent KwFX, le Cœur et iakwfx.",
      regles: ["Les labos péi sont des ateliers, pas des jeux : ni récompense, ni série, ni score, ni mode, ni 150 niveaux.", "Le 2D reste le repli (?3d=0).", "Chaque savoir-faire se présente avec ses sources et ses désaccords de sources."],
      pieges: ["Savoir-faire à faire valider par des artisans.", "La distillation y est une simulation (interdite à domicile).", "Mesuré en rendu logiciel seulement, non testé sur iPhone ou iPad."],
      sources: ["jeux/labos-pei/LISEZ-MOI.md"] },
    { sujet: 'directeur-performance', ou: 'labo', moduleNom: 'directeur-d-effets-kwelafe.html', version: '6.1',
      resume: "Manières d'alléger le Directeur d'effets : pause des instances KwFX et des animations CSS hors écran, gel du Studio KwFX Next hors écran, cadence limitée à 30 rendus par seconde, décor peint une fois puis recopié.",
      regles: ["Une instance KwFX dont la zone sort de l'écran (marge 160 px) est mise en pause, reprise au retour ; une pause demandée par la personne n'est jamais levée.", "Les sections hors écran (marge 200 px) reçoivent .kw-pause-anim : flammes, nuages et indices gelés puis repris.", "Paysage, cuisine et atelier : option cadence: 'libre' pour retrouver l'ancien rythme.", "Mesuré en Chromium : de 110 à 180 rappels d'animation par seconde laissés actifs, à 0 hors écran."],
      pieges: ["Mesures en rendu logiciel dans Chromium : pas de chiffre de fluidité sur iPhone ou iPad."],
      sources: ["CLAUDE.md : Directeur d'effets (12 décembre 2026)"] },
    { sujet: 'directeur-coque', ou: 'labo', moduleNom: 'directeur-coque.js', version: '2.0',
      resume: "Refonte du Directeur d'effets (20 déc. 2026) : un accueil en 7 familles illustrées par de vraies captures, une barre toujours visible, une recherche, des favoris, un récemment ouvert, et un seul labo chargé à la fois avec les mêmes commandes partout.",
      regles: ["Une page d'outils se range en 5 à 7 familles au plus ; chaque famille a une capture réelle et une phrase simple.", "Quand deux labos font la même chose, on garde celui qui a la meilleure qualité et on y range l'autre en onglet ; ce qui est retiré disparaît de la page mais le fichier reste dans le dépôt.", "Un seul labo chargé : une section fermée est en display:none et son cadre n'a pas d'adresse (data-src) ; l'adresse est donnée à l'ouverture et retirée à la fermeture.", "Mêmes commandes au même endroit dans tous les labos : profil d'appareil, Recommencer, Copier le code, étoile de favori, retour à la famille.", "Les familles sont en bas de l'écran, sous le pouce, sur iPhone comme sur iPad ; boutons d'au moins 44 px, rien à moins de 16 px des bords, zones de sécurité respectées.", "Les matières de l'interface (basalte, enduit) sont fabriquées par KwFX_TEXTURES après le premier affichage : aucun aplat vectoriel et aucun retard au démarrage.", "Une boucle de mesure (KwFX_CONSCIENCE) ne veille que là où une scène ou un cadre s'anime : zéro rappel d'animation à l'accueil.", "Dans un artefact, une adresse est un simple #nom (lettres, chiffres, tirets) : #accueil, #f-famille, #labo, #labo-onglet ; les anciennes ancres mènent au bon labo.", "Mesuré dans Chromium : cacher les sections en display:none dès le départ raccourcit le chargement, alors que les garder mises en page hors écran l'allonge."],
      pieges: ["Chargement mesuré en local dans Chromium (rendu logiciel) : de 1,73 s à 1,40 s en paysage et de 1,51 s à 1,24 s en portrait ; aucun chiffre sur iPhone ou iPad.", "Les scènes écrites dans la page sont encore créées au démarrage puis mises en pause : seuls les cadres ne se chargent vraiment qu'à l'ouverture.", "Le profil d'appareil ne règle que l'économie de la page, la qualité des matériaux TSL et la netteté : les autres labos n'ont pas encore de réglage de qualité.", "Un test qui touche une commande doit d'abord ouvrir son labo (tests/directeur_ouvre.py)."],
      sources: ["documentation/DIRECTEUR-REFONTE.md", "CLAUDE.md : Directeur d'effets, refonte (20 décembre 2026)"] },
    { sujet: 'carte-3d-madagascar', ou: 'labo', moduleNom: 'carte-3d-madagascar/index.html', version: '1.0',
      resume: "Une très grande île en 3D dans une page légère : terrain en arbre de carrés dont les hauteurs sont lues dans une texture par la carte graphique, et une zone détaillée (Nosy Be) fondue dans la grande carte.",
      regles: ["Un seul maillage de 32 x 32 répété, découpé plus fin près de l'oeil, avec une jupe pour cacher les raccords : une île de 1 580 km tient sous 350 000 triangles.", "Hauteurs dans une image sans perte (rouge et vert = altitude, bleu = eau), envoyées en demi-flottants : ils se lissent sur tous les appareils.", "Une grande île paraît plate à l'échelle réelle : accentuer le relief de loin, le rendre réel de près, et toujours l'écrire à l'écran.", "Couleur du sol peinte d'après ESA WorldCover, relief Copernicus 30 m, tracés OpenStreetMap par Overture : utilisable pour toute île de l'océan Indien.", "Routes et rivières : un rectangle par segment, largeur en kilomètres avec un minimum en points d'écran."],
      pieges: ["Les teintes sont des repères, ce n'est pas une photo.", "Les sommets sont un peu plus bas que les vrais à cause du lissage : afficher l'altitude publiée.", "Non testé sur iPhone ou iPad."],
      sources: ["documentation/CARTE-3D-MADAGASCAR.md"] },
    { sujet: 'drapeau-de-la-reunion', ou: 'module', moduleNom: 'kwelafe-fx-drapeau.js', version: '1.1',
      resume: "Lo Mahavéli, drapeau de La Réunion (usage local non officiel), dessiné en SVG dans le menu de chaque jeu Kwélafé, posé tout seul à l'ouverture et chaque fois qu'un menu apparaît.",
      regles: ["Règle du cœur du 7 déc. 2026 : iakwfx met toujours le drapeau dans le menu de chaque jeu.", "Décoratif : aucun toucher, aucune récompense, aucun lien ; il ne gêne ni les boutons ni les gestes.", "Un jeu peut marquer son propre écran de menu avec data-kw-menu ; KwFX_DRAPEAU.verifier() dit quels menus n'ont pas leur drapeau.", "Désactivable seulement pour un test : ?drapeau=0."],
      pieges: ["Un menu non reconnu n'a pas de drapeau : ajouter data-kw-menu sur son écran titre."],
      sources: ["documentation/KWFX-REGLES-COEUR.md", "En-tête de kwelafe-fx-drapeau.js"] },
    { sujet: 'rapier-physique', ou: 'module', moduleNom: 'kwelafe-fx-rapier.js', version: '1.1',
      resume: "Physique 3D avec Rapier (gratuit, Apache-2.0), chargée à la demande : monde, sol, boules et boîtes qui tombent et rebondissent. Le jeu lit les positions et les applique à ses objets three.js.",
      regles: ["const R = await KwFX_RAPIER.charger(); const m = R.monde({ gravite: -9.81 }); m.sol(0); const b = m.boule(0, 5, 0, 0.5); m.pas(dt); b.pos().", "Utile pour les jeux d'adresse (chutes, rebonds, empilements) ; inutile pour les jeux de tuiles comme Volkan la pété.", "Option du Cœur, jamais dans le socle : 4,3 Mo avec le WebAssembly, à ne charger que si le jeu a vraiment besoin de physique.", "Pas de simulation borné entre 1/240 et 1/30 s : une image lente ne fait pas exploser le monde.", "v1.1 : m.rayon() (tir, visée, sol ; appeler pas() avant), m.joint() (pivot ou fixe), m.personnage() (contrôleur : glisse le long des murs, petites marches), m.capsule(), m.lier() pour copier vers three.js.", "KwFX_WEBGPU.lueur({ THREE, tsl, bloom, renderer, scene, camera }) : lueur prête à l'emploi (v1.1 du module WebGPU), null si le rendu ne le permet pas ; ?lueur=0 la coupe."],
      pieges: ["Testé dans Chromium seulement : non testé sur iPhone ni iPad (WebAssembly et mémoire à mesurer avec jeux/banc-appareil/).", "Aucun jeu ne l'utilise encore : brancher un jeu à la fois."],
      sources: ["https://rapier.rs", "En-tête de kwelafe-fx-rapier.js"] },
    { sujet: 'pixi-dessin-2d', ou: 'module', moduleNom: 'kwelafe-fx-pixi.js', version: '1.0',
      resume: "Dessin 2D par la carte graphique avec PixiJS (gratuit, MIT), chargé à la demande : canevas transparent, formes, lueur par flou et addition.",
      regles: ["const P = await KwFX_PIXI.charger(); const app = await P.creer({ parent, largeur, hauteur }); P.lueur(P.cercle(app, x, y, r, 0xff6a1a), 12).", "Pour les jeux 2D seulement : ne pas l'empiler sur un rendu three.js ni sur KwFX Cinéma (deux passes sur la même image).", "?pixi=0 coupe le module ; le jeu garde alors son dessin canvas 2D.", "Option du Cœur, jamais dans le socle : 0,9 Mo, à charger seulement pour un jeu qui en tire un gain."],
      pieges: ["Testé dans Chromium en rendu logiciel : le gain de vitesse sur iPad n'est pas mesuré.", "Aucun jeu ne l'utilise encore."],
      sources: ["https://pixijs.com", "En-tête de kwelafe-fx-pixi.js"] },
    { sujet: 'webgpu', ou: 'module', moduleNom: 'kwelafe-fx-webgpu.js', version: '1.0',
      resume: "Couche WebGPU du cœur : détecte WebGPU, choisit le rendu three.js (WebGPURenderer puis repli WebGL2) et dessine une mer WebGPU dont 768 particules sont calculées par un compute shader. Reprise de Volkan la pété 3D et de la mer de Coulée de lave.",
      regles: ["Toujours une chaîne de repli : WebGPU, puis WebGL2 par WebGPURenderer, puis WebGLRenderer classique ; ?webgpu=0 coupe WebGPU.", "KwFX_WEBGPU.choisirRendu({ conteneur, importerWebGPU, importerWebGL }) : le jeu fournit three.webgpu.js et three.module.js, le module ne les charge pas.", "KwFX_WEBGPU.mer(conteneur) rend la mer WebGPU ou null : le jeu garde alors sa mer KwFX, puis sa mer dessinée.", "Une capture d'écran ne voit pas un canvas WebGPU : relire une image avec mer().instantane().", "Ne pas empiler avec KwFX Échelle ni KwFX Cinéma sur un même renderer (résolution dynamique)."],
      pieges: ["Testé dans Chromium avec un WebGPU logiciel (SwiftShader) seulement : le gain réel de vitesse n'est pas mesuré.", "Non testé sur iPhone ni iPad : lancer jeux/banc-appareil/ sur l'appareil, avec et sans ?webgpu=0.", "Safari ne gère WebGPU que depuis iOS 26 : le repli WebGL2 doit rester."],
      sources: ["documentation/KWFX-WEBGPU.md", "documentation/VOLKAN-LA-PETE-3D.md"] },
    { sujet: 'sonotheque', ou: 'donnees', moduleNom: 'kwelafe-fx-sonotheque.js', version: '1.3',
      resume: "Sonothèque KwFX : 291 bruitages, ambiances et musiques générés avec ElevenLabs, sans aucune voix. Fichier de données à charger avant kwelafe-fx.js ; chaque jeu garde sa copie.",
      regles: ["Aucune voix, jamais : uniquement bruitages, ambiances et musiques instrumentales.", "À charger avant kwelafe-fx.js : le Cœur ne peut donc pas la charger.", "Les fichiers sonores sont dans kwfx-sons/biblio/ à côté du jeu."],
      pieges: ["Les copies des jeux du Studio peuvent être plus anciennes que la version v1.3 du site : comparer avant de remplacer.", "Dans le Directeur d'effets, seuls 27 sons sont copiés à côté de la page ; message clair quand un fichier manque."],
      sources: ["En-tête de kwelafe-fx-sonotheque.js (copie du site)", "CLAUDE.md : Directeur d'effets, sonothèque"] },
    { sujet: 'couche-3d-sur-jeu-dom', ou: 'module', moduleNom: 'jeux/tapis-mendiant-2/kw3d.js', version: '1.0',
      resume: "Donner de la matière et de la profondeur à un jeu en DOM sans réécrire sa logique : un canevas three.js lit chaque frame les rectangles des éléments du jeu et dessine à leur place des coussins de tissu avec relief, couture, ombres portées et gabarits ; les éléments DOM restent les zones tactiles invisibles.",
      regles: ["Le canevas est le premier enfant de l'application, sans événements ; le CSS (body.g3d) cache le dessin plat seulement quand la couche est prête, et ?3d=0 rend l'ancien dessin.", "Caméra en perspective très étroite calée sur les pixels de la page : un rectangle DOM correspond à une pièce 3D au même endroit.", "Matériaux mis en cache par tissu et par état (base, sélection, erreur, indice) ; nettoyer les pièces disparues : aucune fuite de textures ni de géométries.", "KwFX_PERF installé (résolution dynamique), pause en arrière-plan, perte et retour du contexte WebGL gérés.", "three.js r187 a retiré PCFSoftShadowMap : utiliser PCFShadowMap ou VSMShadowMap.", "Jamais d'effet qui masque la lecture ou une zone tactile ; l'étincelle dorée est brève."],
      pieges: ["Mesuré en rendu logiciel dans Chromium seulement : aucune cadence réelle sur iPhone ou iPad.", "Les rectangles sont relus à chaque image : prévoir un plafond de pièces (environ 60) pour les grands plateaux."],
      sources: ["documentation/TAPIS-MENDIANT-2.md", "tests/tapis-mendiant-2-browser.cjs", "tests/tapis-mendiant-2-fuite.cjs"] }
  ];

  function registre() {
    var S = global.KwFX_SAVOIRS;
    return S && typeof S.ajouter === 'function' && typeof S.consulter === 'function' ? S : null;
  }
  function inscrire() {
    var S = registre(), nb = 0;
    if (!S) return 0;
    APPRIS.forEach(function (a) {
      if (S.consulter(a.sujet)) return;   /* un module qui s'inscrit lui-même n'est jamais écrasé */
      S.ajouter({ sujet: a.sujet, version: a.version, date: DATE, moduleNom: a.moduleNom, resume: a.resume, regles: a.regles, pieges: a.pieges, sources: a.sources, ou: a.ou });
      nb++;
    });
    return nb;
  }
  function liste() { return APPRIS.map(function (a) { return { sujet: a.sujet, ou: a.ou, moduleNom: a.moduleNom, resume: a.resume }; }); }
  function audit() {
    var S = registre(), inscrits = S ? S.liste().map(function (s) { return s.sujet; }) : [];
    var attendus = APPRIS.map(function (a) { return a.sujet; });
    var C = global.KwFX_COEUR, horsCoeur = [];
    if (C && C.catalogue) {
      var fichiers = C.catalogue().map(function (m) { return m.fichier; });
      APPRIS.forEach(function (a) { if (/^kwelafe-.*\.js$/.test(a.moduleNom) && fichiers.indexOf(a.moduleNom) < 0) horsCoeur.push(a.moduleNom); });
    }
    return { attendus: attendus.length, inscrits: inscrits.length, manquants: attendus.filter(function (s) { return inscrits.indexOf(s) < 0; }), horsCoeur: horsCoeur };
  }

  var API = { version: VERSION, inscrire: inscrire, liste: liste, audit: audit, APPRIS: APPRIS };
  global.KwFX_MEMOIRE = API;
  inscrire();
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
