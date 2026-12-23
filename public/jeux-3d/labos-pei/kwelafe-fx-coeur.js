/*!
 * KwFX Cœur v1.6 : le chargeur unique des compétences de KwFX (7 décembre 2026, mémoire d'iakwfx et modules rapatriés le 12 décembre 2026, WebGPU le 12 décembre 2026, techniques d'Unreal Engine le 13 décembre 2026, KwFX Simple puis l'Agent KwFX le 15 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Avant ce fichier, chaque jeu devait lister à la main les modules de KwFX (Perf, Textures, Boucles, Plaisir, Compétences...).
 * Maintenant un seul fichier suffit :
 *
 *   <script src="kwelafe-fx.js"></script>
 *   <script src="kwelafe-fx-coeur.js" data-kw-socle></script>      <!-- charge tout le socle, puis prévient iakwfx -->
 *
 * ou, à la main :
 *   KwFX_COEUR.charger()                    // le socle (Promise, ne rejette jamais)
 *   KwFX_COEUR.charger(['cinema'])          // le socle + des modules en option
 *   KwFX_COEUR.etat()                       // { socle: [{id, global, present, appels}], options: [...], manquants: [...] }
 *   KwFX_COEUR.catalogue()                  // la liste des modules connus (id, fichier, rôle, avertissement)
 *
 * Les modules sont cherchés à côté de ce fichier (même dossier). Un module absent est listé dans « manquants » et le jeu continue.
 * Les modules « en option » ne sont jamais chargés tout seuls, car ils se marchent dessus :
 *   - cinema et echelle : résolution dynamique, à ne pas empiler avec KwFX Perf ni entre eux ;
 *   - ciel, banc, beaute : décor ou mesure à choisir jeu par jeu ;
 *   - tout ce que KwFX a appris en plus (flore, insectes, vol, forêt dense, cascades, rivières, mer, son, rendu...) : à la demande, avec ses
 *     dépendances (champ « besoin », chargées d'abord et dans l'ordre). Les noms sont dans KwFX_COEUR.catalogue().
 * Le socle charge aussi la mémoire d'iakwfx (registre des savoirs + kwelafe-fx-memoire.js) : tout savoir appris y est inscrit,
 * même quand son module n'est pas chargé (KwFX_MEMOIRE.audit() dit ce qui manque).
 * Modules qui ne passent pas par ce chargeur, par construction : kwelafe-fx-monde3d.js et kwelafe-bestiaire.js (modules ES, import),
 * kwelafe-fx-sonotheque.js (données à charger avant kwelafe-fx.js, copie dans chaque jeu).
 * Honnêteté : ce chargeur ne fait que charger et compter les appels. Il ne prouve pas qu'un jeu se sert bien d'un module :
 * c'est iakwfx (iakwfx/regles.js) qui compte les appels réels. Aucune récompense cachée, aucune voix.
 */
(function (global) {
  'use strict';
  if (global.KwFX_COEUR) return;
  var VERSION = '1.6';

  /* L'ordre compte : le registre des compétences avant ses lots. */
  var CATALOGUE = [
    { id: 'savoirs', fichier: 'kwelafe-fx-iakwfx-savoirs.js', global: null, socle: true, role: 'Mémoire d\'iakwfx : le registre des savoirs (chargé en premier pour que chaque module s\'y inscrive)' },
    { id: 'competences', fichier: 'kwelafe-fx-competences.js', global: 'KwFX_COMPETENCES', socle: true, role: 'Registre des 100 compétences' },
    { id: 'competences-pedagogie', fichier: 'kwelafe-fx-competences-pedagogie.js', global: null, socle: true, role: 'Lot pédagogie', de: 'competences' },
    { id: 'competences-confort', fichier: 'kwelafe-fx-competences-confort.js', global: null, socle: true, role: 'Lot confort', de: 'competences' },
    { id: 'competences-performance', fichier: 'kwelafe-fx-competences-performance.js', global: null, socle: true, role: 'Lot performance', de: 'competences' },
    { id: 'competences-sensation', fichier: 'kwelafe-fx-competences-sensation.js', global: null, socle: true, role: 'Lot sensation', de: 'competences' },
    { id: 'competences-reunion', fichier: 'kwelafe-fx-competences-reunion.js', global: null, socle: true, role: 'Lot La Réunion', de: 'competences' },
    { id: 'competences-savoirs', fichier: 'kwelafe-fx-competences-savoirs.js', global: null, socle: true, role: 'Lot savoirs venus du web', de: 'competences' },
    { id: 'plaisir', fichier: 'kwelafe-fx-plaisir.js', global: 'KwFX_PLAISIR', socle: true, role: 'Écho à chaque toucher, petites victoires' },
    { id: 'drapeau', fichier: 'kwelafe-fx-drapeau.js', global: 'KwFX_DRAPEAU', socle: true, role: 'Drapeau de La Réunion dans le menu' },
    { id: 'perf', fichier: 'kwelafe-fx-perf.js', global: 'KwFX_PERF', socle: true, role: 'Bruit, boids, instancing, résolution dynamique' },
    { id: 'textures', fichier: 'kwelafe-fx-textures.js', global: 'KwFX_TEXTURES', socle: true, role: '67 matières de La Réunion (volcan, lagon, kaz, table...), hex-tiling, atlas' },
    { id: 'boucles', fichier: 'kwelafe-fx-boucles.js', global: 'KwFX_BOUCLES', socle: true, role: 'Boucle de jeu, défis du jour, indices temporisés' },
    { id: 'progression', fichier: 'kwelafe-fx-progression.js', global: 'KwProgression', socle: true, role: '150 niveaux, défi du jour, album' },
    { id: 'effets', fichier: 'kwelafe-fx-effets.js', global: 'KwFX_EFFETS', socle: true, role: 'Faisceaux, cascades, volcans, explosions' },
    { id: 'gardiens', fichier: 'kwelafe-fx-gardiens.js', global: 'KwFX_GARDIENS', socle: true, role: 'Charte Gardiens de l\'île : fiche, gestes de protection, bilan' },
    { id: 'crise', fichier: 'kwelafe-fx-crise.js', global: 'KwFX_CRISE', socle: true, role: 'Étiquettes, vent, eau, phases d\'alerte' },
    { id: 'webgpu', fichier: 'kwelafe-fx-webgpu.js', global: 'KwFX_WEBGPU', socle: true, role: 'WebGPU : détection, rendu three.js avec repli WebGL2, mer WebGPU à particules calculées par la carte graphique' },
    { id: 'unreal', fichier: 'kwelafe-fx-unreal.js', global: 'KwFX_UNREAL', socle: true, role: 'Cadre de jeu façon Unreal Engine : variables de console et échelles de qualité, monde (acteurs, tick, minuteries, étiquettes), courbes, séquenceur, arbres de comportement et EQS, animation procédurale, IK, ressorts, caméra, particules par modules, foules avec LOD de simulation, « stat unit »' },
    { id: 'unreal-rendu', fichier: 'kwelafe-fx-unreal-rendu.js', global: 'KwFX_UNREAL_RENDU', socle: true, role: 'Rendu façon Unreal Engine : LOD par taille à l\'écran et HLOD, ombres en cascade stables, jitter de Halton, ambiance SH9, brouillard de hauteur, exposition automatique, GLSL (ACES, triplanaire, parallaxe, Fresnel, fondu pointillé)' },
    { id: 'simple', fichier: 'kwelafe-fx-simple.js', global: 'KwFX_SIMPLE', socle: true, role: 'Jeu clair et prenant : interface par paliers, un seul but, doigt qui montre, panier surprise sans minuteur, veille des calques vides (rien n\'agit au chargement)' },
    { id: 'agent', fichier: 'kwelafe-fx-agent.js', global: 'KwFX_AGENT', socle: true, role: 'L\'agent du cœur : comprendre une demande, dresser le plan, observer la page (cœur, règles, erreurs, cadence, chevauchements), décider, agir sur la qualité si le jeu lui confie le levier, vérifier, retenir (il propose par défaut, rien n\'agit au chargement)', besoin: ['savoirs'] },
    { id: 'memoire', fichier: 'kwelafe-fx-memoire.js', global: 'KwFX_MEMOIRE', socle: true, role: 'Savoirs appris hors modules (extensions du moteur, flore, Champ, Labo moteur...) rangés dans la mémoire d\'iakwfx', besoin: ['savoirs'] },
    { id: 'beaute', fichier: 'kwelafe-fx-beaute.js', global: 'KwFX_BEAUTE', socle: false, role: 'Beauté du décor', avertissement: 'En option : à choisir jeu par jeu.' },
    { id: 'ciel', fichier: 'kwelafe-fx-ciel.js', global: null, socle: false, role: 'Ciel lié à l\'heure de La Réunion', avertissement: 'En option : extension de KwFX.' },
    { id: 'banc', fichier: 'kwelafe-fx-banc.js', global: null, socle: false, role: 'Test de fluidité (?banc=1)', avertissement: 'En option : outil de mesure.' },
    { id: 'cinema', fichier: 'kwelafe-fx-cinema.js', global: null, socle: false, role: 'Rendu cinéma et FXAA', avertissement: 'Ne pas empiler avec KwFX Perf (résolution dynamique) ni avec fx.rendu3d / fx.superRes3d.' },
    { id: 'echelle', fichier: 'kwelafe-fx-echelle.js', global: 'KwFX_ECHELLE', socle: false, role: 'Résolution dynamique three.js', avertissement: 'Ne pas empiler avec KwFX Perf, KwFX Cinéma, fx.superRes3d ni le Gouverneur.' },
    { id: 'kolam', fichier: 'kwelafe-fx-kolam.js', global: 'KwFX_KOLAM', socle: false, role: 'Poudre colorée façon kolam et rangoli : pétales en couches, feuilles nervurées, pois blancs, lampes, grain de poudre, floraison du centre vers le bord', avertissement: 'En option : 13 Ko. Canvas 2D, aucune image. Motif inspiré de deux photos, pas un motif traditionnel précis.' },
    { id: 'kaz', fichier: 'kwelafe-fx-kaz.js', global: 'KwFX_KAZ', socle: false, role: 'Générateur de kaz créoles en 3D : 10 types (paillote, case à lambrequins, Tomi, tapenac, villa...), varangue, volets, jardin, cour vivante', avertissement: 'En option : 60 Ko, besoin de three.js. Dimensions = repères à faire valider. Une kaz = une PointLight la nuit.' },
    { id: 'ombres', fichier: 'kwelafe-fx-ombres.js', global: 'KwFX_OMBRES', socle: false, role: 'Ombres 2D et 3D : soleil de La Réunion, contact, ombre portée, carte d\'ombres cadrée et recalculée sur demande', avertissement: 'En option : 19 Ko. Ne pas empiler carte d\'ombres et ombre portée 2D sur un même objet.' },
    { id: 'ombres-ile', fichier: 'kwelafe-fx-ombres-ile.js', global: 'KwFX_OMBRES_ILE', socle: false, role: 'Le vrai soleil de La Réunion à la minute et l\'ombre qu\'il fait : remparts et cirques sur le vrai relief, premier et dernier rayon d\'un lieu, bâton, varangue, carte des heures de soleil, et la pose longue pour une ombre à vrai bord', avertissement: 'En option : 60 Ko. Heures de soleil possibles, par ciel clair ; la pose longue demande une scène immobile. Ne pas donner la même lampe à KwFX_OMBRES.' },
    { id: 'meteo', fichier: 'kwelafe-fx-meteo.js', global: 'KwFX_METEO', socle: false, role: 'Météo dynamique : une seule simulation (14 types de temps, saisons, versant, altitude, cyclone par phases d\'alerte) qui pilote fx.meteo, paysage, lagon sous l\'orage, averse, eau claire et champ, un calque 2D léger et le son de la pluie, du vent et du tonnerre (six bruitages ElevenLabs, son fabriqué en secours)', avertissement: 'En option : 57 Ko, plus 770 Ko de bruitages si on les copie. Une seule météo par jeu ; ne pas empiler le calque de pluie et fx.averse sur la même zone.' },
    { id: 'meteo-ile', fichier: 'kwelafe-fx-meteo-ile.js', global: 'KwFX_METEO_ILE', socle: false, besoin: ['meteo'], role: 'Le temps calculé partout sur le vrai relief de La Réunion : alizé qui contourne et franchit l\'île, nuages et pluie sur les pentes au vent, côte sous le vent sèche, brise de pente du jour et de la nuit, couvercle de l\'inversion, cyclone ; rendu three.js (île, mer, nuages en volume, rideaux de pluie, éclairs, arc-en-ciel, vent en fils), coupe de l\'île, temps lieu par lieu' },
    { id: 'simulation', fichier: 'kwelafe-fx-simulation.js', global: 'KwFX_SIMULATION', socle: false, besoin: ['meteo', 'meteo-ile'], role: 'Un jour réel de La Réunion rejoué sur le vrai relief et comparé aux mesures : quatre cyclones (vent, pluie, crues, routes, communes isolées, courant, vagues), les éruptions de 2007 et de 2026, la houle australe de 2007, deux jours ordinaires', avertissement: 'En option : à choisir jeu par jeu. Demande le relief (relief-ile.js), les routes, rivières et communes de la carte 3D, et pour la lave laves.js et KwFX_LAVE. Modèle simple : le dire à l\'écran.' },
    { id: 'objets', fichier: 'kwelafe-fx-objets.js', global: 'KwFX_OBJETS', socle: false, role: 'Objets 3D fabriqués d\'après des images de référence : catalogue, deux niveaux (détail et jeu), contrôle des fiches, note de silhouette, chargement dans un jeu three.js', avertissement: 'En option : le jeu fournit three.js, GLTFLoader et la liste jeux/objets3d-labo/objets/liste.js. Un objet à l\'état « essai » ou « ebauche » n\'est pas un objet fidèle.' },
    { id: 'matieres', fichier: 'kwelafe-fx-matieres.js', global: 'KwFX_MATIERES', socle: false, besoin: ['textures'], role: 'Peindre avec des textures à la place des aplats vectoriels : tuiles de matière au relief cuit, pose sur canvas (texturer, perspective, volume, lumière, nuages), motif et filtre de volume pour le SVG, fond de mur et de table, contrôle de la part d\'aplats', avertissement: 'En option : 22 Ko. Fabriquer les tuiles une fois, peindre les fonds dans un canvas en cache ; pas de filtre SVG sur un objet qui bouge à chaque image.' },
    { id: 'conscience', fichier: 'kwelafe-fx-conscience.js', global: 'KwFX_CONSCIENCE', socle: false, role: 'Conscience du Directeur : supervise la performance (score de santé, régression, leviers réversibles appris par appareil, évaluation avant livraison)', avertissement: 'En option : 15 Ko. Un seul chef d\'orchestre de la performance par page ; propose seulement par défaut.' },
    { id: 'roches', fichier: 'kwelafe-fx-roches.js', global: 'KwFX_ROCHES', socle: false, role: 'Les roches et les sables de La Réunion : six roches qu\'on ouvre pour voir la cassure (océanite, bleue, pintade, zéolites, gabbro, scorie), quatre sables vus grain par grain (noir, vert, blanc, mêlé) et le tri par les vagues, calculé', avertissement: 'En option. Rendu : WebGLRenderer seulement, avec le modèle roches.glb. Parts des grains en repères, à faire relire par un géologue de l\'île. Coût non mesuré sur tablette.' },
    { id: 'pierre', fichier: 'kwelafe-fx-pierre.js', global: 'KwFX_PIERRE', socle: false, role: 'Tailler dans la masse : d\'un galet de rivière au pilon péi, coup par coup (calcul pur sur un volume plein, trois roches de l\'île, deux pilons) et rendu three.js (cristaux et trous dans la masse, éclats, poussière, outils) ; garde aussi la vue de dessus v1.0 (bloc, pierre, éclats)', avertissement: 'En option : environ 75 Ko. Rendu : WebGLRenderer seulement. Poids, force des coups et profondeur du creux sont des repères, à faire relire par un tailleur de l\'île. Coût non mesuré sur tablette.' },
    { id: 'boucan', fichier: 'kwelafe-fx-boucan.js', global: 'KwFX_BOUCAN', socle: false, role: 'Le feu de bois, la marmite et l\'alambic à géranium de La Réunion : calcul pur (bois, braise, ébullition selon l\'altitude, roussi, essence) et rendu three.js (flamme en volume, braises, fumée, rayons de soleil, sauce qui frémit)', avertissement: 'En option. Pour couper, piler et suivre une recette au doigt : KwFX_CUISSON.' },
    { id: 'cuisson', fichier: 'kwelafe-fx-cuisson.js', global: 'KwFX_CUISSON', socle: false, role: 'Cuisine péi : couper un aliment plein (le dedans est calculé, les morceaux redonnent l\'entier), piler au kalou, cuire dans la marmite de fonte d\'aluminium (fond, sauce, cœur de la viande, roux) ; matière des aliments, sauce et recettes sourcées pour three.js', avertissement: 'En option : environ 50 Ko, sans dépendance pour le calcul. Pour l\'image, le jeu fournit three.js et des modèles fermés. Force du feu et vitesse du roux = repères.' },
    { id: 'studios', fichier: 'kwelafe-fx-studios.js', global: 'KwFX_STUDIOS', socle: false, role: '100 techniques de grands studios (catalogue, conseiller, petites maths)', avertissement: 'En option : catalogue de démonstration de 87 Ko. Dans un jeu, appeler KwFX_STUDIOS.conseiller() et reprendre les réglages ; ne pas charger sans besoin.' },
    { id: 'rapier', fichier: 'kwelafe-fx-rapier.js', global: 'KwFX_RAPIER', socle: false, role: 'Physique 3D gratuite (Rapier, Apache-2.0) : monde, sol, boules, boîtes, pas de simulation', avertissement: 'En option : charge jeux/commun/vendor/rapier.mjs (4,3 Mo, WebAssembly inclus) à la demande ; ne rien charger sans besoin de physique.' },
    { id: 'tsl', fichier: 'kwelafe-fx-tsl.js', global: 'KwFX_TSL', socle: false, role: 'Matériaux en TSL (Three Shading Language) : eau, lave, lueur de bord, vent dans le feuillage, étoffe qui flotte', avertissement: 'En option, jeux three.js seulement : demande three.webgpu.js et three.tsl.js (le jeu les importe) et un WebGPURenderer, WebGPU ou repli WebGL2 ; creer() renvoie null sinon et le jeu garde ses matériaux. ?tsl=0 coupe.' },
    { id: 'plateau', fichier: 'kwelafe-fx-plateau.js', global: 'KwFX_PLATEAU', socle: false, besoin: ['textures'], role: 'Plateau de prise de vue en plein air d\'une scène three.js : étalonnage ACES, ciel calculé, éclairage d\'environnement, soleil selon l\'heure, ombre portée, sol en matière, brume accordée au ciel', avertissement: 'En option, jeux three.js en WebGLRenderer seulement : le jeu importe Sky (three/addons/objects/Sky.js). Change l\'étalonnage et la carte d\'ombres : ne pas empiler avec KwFX Cinéma ni, pour les ombres, avec KwFX Ombres (ombres: false).' },
    { id: 'chaine', fichier: 'kwelafe-fx-chaine.js', global: 'KwFX_CHAINE', socle: false, besoin: ['textures', 'plateau', 'cinema'], role: 'Chaîne de rendu commune des scènes three.js : accorde le plateau (ciel, soleil, ombre, environnement) et la chaîne d\'image (bloom, ombres de contact, rayons, tonalité, anti-crénelage), profils d\'appareil, adaptation de l\'œil', avertissement: 'En option, jeux three.js en WebGLRenderer seulement. Ne pas empiler avec KwFX Perf (résolution dynamique), fx.rendu3d ni fx.superRes3d. Ne met pas KwFX au niveau des moteurs natifs.' },
    { id: 'vitre', fichier: 'kwelafe-fx-vitre.js', global: 'KwFX_VITRE', socle: false, role: 'L\'écran est une vitre entre le joueur et l\'île : gouttes de pluie qui font loupe et coulent, buée, cendre qui se dépose, fêlures du verre, fissure de lave qui rougeoie puis fige, chaleur, fumée ; le doigt essuie la vitre', avertissement: 'En option. Calque WebGL2 posé sur l\'image du jeu ; jeu three.js : appeler V.rendre() juste après le dessin. Un effet d\'écran a toujours une cause dans le jeu. Pas de fêlure chez les 3 à 6 ans. Coût non mesuré sur tablette.' },
    { id: 'lave', fichier: 'kwelafe-fx-lave.js', global: 'KwFX_LAVE', socle: false, role: 'La coulée de lave sur un vrai relief : simulation pure (la lave descend, refroidit, fige et devient du sol, coupe la route, atteint la mer) et rendu three.js (croûte en plaques emportées par le courant, fentes qui rougeoient, fontaine, panache, vapeur en mer, lueur sur les alentours)', avertissement: 'En option. WebGLRenderer seulement ; avec KwFX Chaîne : sol: false et ombres: false. Tous les chiffres sont des repères, ce n\'est pas un outil de prévision. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'houle', fichier: 'kwelafe-fx-houle.js', global: 'KwFX_HOULE', socle: false, role: 'La mer de La Réunion, du large au rivage : état de mer pur (trains d\'ondes construits depuis la hauteur significative, la période, la direction et le vent ; gonflement, déferlement et abri du récif par la théorie linéaire) et rendu three.js (maillage qui suit l\'œil, reflet du ciel, éclat du soleil, moutons, déferlement sur la barrière, lagon calme et fond visible)', avertissement: 'En option. WebGLRenderer seulement ; une seule mer par scène, à ne pas empiler avec fx.mer3d, fx.marine ni l\'eau de KwFX_TSL. Les types de mer sont des repères sauf la houle australe ; ce n\'est pas un outil de prévision. Pas de réfraction complète ni de rouleau qui se referme. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'lagon', fichier: 'kwelafe-fx-lagon.js', global: 'KwFX_LAGON', socle: false, besoin: ['eau-vive'], role: 'Le lagon de La Réunion : 166 poissons recensés, dix façons de nager calculées (pectorales, dorsale et anale, queue, corps entier), bancs, territoires, station de nettoyage, fuite et nuit, coraux, herbier, oursins, holothuries et étoiles, dans l\'eau de KwFX Eau vive', avertissement: 'En option : environ 110 Ko, plus jeux/lagon-labo/poissons.js et un modèle par famille (modeles/poissons-*.glb, environ 24 Mo en tout : ne charger que les familles utiles). WebGLRenderer seulement. Lagon inventé et resserré ; seuils de nage mesurés chez deux espèces, repères pour les autres.' },
    { id: 'eau-vive', fichier: 'kwelafe-fx-eau-vive.js', global: 'KwFX_EAU_VIVE', socle: false, role: 'La rivière claire, le lagon et les petits poissons de La Réunion : courant calculé (Saint-Venant), lumière absorbée couleur par couleur, caustiques, turbidité d\'une crue, bancs de poissons, bichiques qui remontent et grimpent la cascade à la vitesse mesurée ; rendu three.js avec vraie réfraction, fenêtre de Snell et vue à fleur d\'eau', avertissement: 'En option. WebGLRenderer seulement ; une seule eau par scène, à ne pas empiler avec KwFX Houle, KwFX TSL ni fx.eauClaire. Demande les modèles eau.glb. Turbidité et vitesses de nage en repères. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'corps', fichier: 'kwelafe-fx-corps.js', global: 'KwFX_CORPS', socle: false, role: 'Des objets de La Réunion qui ont un vrai poids : letchi, coco, galet, graton, ponce, bois de l\'île, mok, kanèt, kès, tôle... Masse et inertie calculées, contacts par Rapier, pesanteur de l\'île, air, vent des bulletins, eau ; rendu three.js avec poussière, forces et bassin', avertissement: 'En option. Demande Rapier (jeux/commun/vendor/rapier.mjs) et les modèles jeux/moteur-labo/objets.glb. WebGLRenderer seulement pour le rendu. Vitesses de vent en ordres de grandeur, pas une consigne de sécurité. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'patine', fichier: 'kwelafe-fx-patine.js', global: 'KwFX_PATINE', socle: false, role: 'La matière et le temps : un objet posé quelque part à La Réunion vieillit selon le sel, la pluie et l\'humidité du lieu. Chemin de l\'eau calculé sur sa vraie forme, métal perdu en microns, récipient qui se remplit, puis matières three.js qui suivent ce calcul (fonte, fer, cuivre, zinc, bois, basalte, terre cuite, vernis), pluie, noir du feu, poli de la main, doigt qui remet le métal à nu', avertissement: 'En option. Vitesses calculées d\'après des mesures faites à Maurice et l\'ISO 9224 : aucune mesure publiée à La Réunion, le dire à l\'écran. WebGLRenderer seulement pour le rendu. Un modèle préparé par outils/objets3d/champs.cjs s\'ouvre vite ; un autre est calculé à l\'ouverture. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'nuit', fichier: 'kwelafe-fx-nuit.js', global: 'KwFX_NUIT', socle: false, role: 'La nuit de La Réunion : le ciel calculé pour une date et une heure (5 080 étoiles du catalogue à leur place, Soleil, Lune et ses phases, Croix du Sud, pôle Sud céleste, Voie lactée, Nuages de Magellan), ce que la lumière des villes efface (échelle de Bortle), l\'éclairage de la nuit pour une scène, et le rendu three.js (voûte, étoiles, figures, Lune avec ses mers)', avertissement: 'En option. WebGLRenderer seulement ; créer avec lineaire: true si le jeu passe par un compositeur. Les planètes ne sont pas calculées, le catalogue est en coordonnées de l\'an 2000 (jusqu\'à un demi-degré d\'écart), la Voie lactée et le nombre d\'étoiles visibles sont des repères. La Lune est grossie. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'ambiance', fichier: 'kwelafe-fx-ambiance.js', global: 'KwFX_AMBIANCE', socle: false, role: 'Table de mixage des ambiances : un lieu fait de plusieurs pistes de la sonothèque (nappes en boucle et ponctuations qui tombent de temps en temps), dont les niveaux suivent l\'heure, la pluie et le vent ; huit lieux de La Réunion (lagon, forêt des Hauts, rivière, veillée, marché forain, sous la tôle, champ de cannes, cyclone), fondu d\'un lieu à l\'autre, faders, code à copier', avertissement: 'En option. Les sons passent par fx.sonBiblio : charger la sonothèque et copier les fichiers du lieu à côté du jeu. Les niveaux sont des repères calculés, pas écoutés : à régler à l\'oreille. A.lancer() part d\'un toucher. Jamais de voix.' },
    { id: 'camera', fichier: 'kwelafe-fx-camera.js', global: 'KwFX_CAMERA', socle: false, role: 'Caméra et mise en scène des jeux three.js : douze plans (ensemble, moyen, gros plan, plongée, contre-plongée, suivi, tour du sujet, travelling, grue, travelling compensé, caméra à l\'épaule, deux sujets) cadrés par le calcul (taille du sujet, règle des tiers, paysage et portrait), coupe ou fondu, suite de plans, secousse par trauma, caméra à la main, code à copier', avertissement: 'En option. Calcul pur : le module ne dessine rien et ne voit pas le décor (pas de collision avec les murs, c\'est au jeu de choisir des plans dégagés). Les tailles, focales et vitesses des plans sont des repères de mise en scène. Une seule caméra pilotée par jeu ; la secousse répond à un choc du jeu, 0,3 au plus chez les 3 à 6 ans. Non testé sur iPhone ni iPad.' },
    { id: 'interface', fichier: 'kwelafe-fx-interface.js', global: 'KwFX_INTERFACE', socle: false, role: 'Contrôle d\'interface : relève les cibles tactiles et les textes d\'une page (la sienne ou celle d\'un cadre de la même origine, ouverte à la taille d\'un iPhone ou d\'un iPad) et trouve les chevauchements, les cibles trop petites, coupées ou collées au bord, les boutons collés entre eux, le texte trop petit, peu lisible, coupé ou posé sur un autre, la page qui déborde ; quatre formats, règles du web ou d\'un livre EPUB, note sur 100, rapport en clair', avertissement: 'En option, outil de contrôle : rien n\'agit au chargement et la page contrôlée n\'est pas modifiée. Il mesure des boîtes et des couleurs déclarées : il ne lit pas ce qui est dessiné dans un canvas ni un texte posé sur une photo, et ne remplace pas les captures d\'écran. Une note de 100 ne dit pas que l\'écran est beau. Mesuré dans Chromium seulement, non testé sur iPhone ni iPad.' },
    { id: 'bestiaire', fichier: 'kwelafe-fx-bestiaire.js', global: 'KwFX_BESTIAIRE', socle: false, besoin: ['unreal'], role: 'Animaux de La Réunion modelés dans Blender et rendus vivants : papangue, endormi, tortue verte ; vol, marche sur branche et nage, besoins, arbres de comportement, réactions à la personne, à l\'heure, à la météo et aux autres animaux', avertissement: 'En option, jeux three.js seulement (THREE, GLTFLoader et SkeletonUtils fournis par le jeu). Modèles et fiches dans jeux/bestiaire-reunion/. Non testé sur iPhone ni iPad.' },
    { id: 'basse-cour', fichier: 'kwelafe-fx-basse-cour.js', global: 'KwFX_BASSE_COUR', socle: false, role: 'Les bêtes de la kour réunionnaise : coq, poule, poussin, canard de Barbarie, oie, dindon, pintade, pigeon, lapin. Marche calculée d\'après la masse et la hauteur de hanche (foulée, appui, balancement, tête tenue immobile), bec qui touche le vrai grain, ailes, perchoir le soir, nid, petits qui suivent ; gestes et besoins de chaque espèce, chaque valeur avec sa preuve', avertissement: 'En option, jeux three.js en WebGLRenderer. Demande jeux/basse-cour-labo/anatomie.js, fiches.js et un modèle par bête (modeles/*.glb, 1,3 à 2,4 Mo). Une vingtaine de bêtes au plus, coût non mesuré sur tablette. Jamais de combat de coqs.' },
    { id: 'bestiaire-oiseaux', fichier: 'kwelafe-fx-bestiaire-oiseaux.js', global: 'KwFX_BESTIAIRE_OISEAUX', socle: false, besoin: ['bestiaire'], role: 'Les façons de vivre de treize oiseaux de La Réunion (tec-tec, zoizo la vierge, tuit-tuit, merle péi, zoizo blanc, zoizo vert, hirondelle, salangane, paille-en-queue, pétrel de Barau, timize, butor, poule d\'eau) et du merle Maurice, introduit et envahissant : bond de branche en branche, chasse en vol, plongeon, vol sur les vagues, terrier, affût, nage, marche sur les nénuphars', avertissement: 'En option, avec le module bestiaire. Fiches dans jeux/bestiaire-reunion/fiches-oiseaux.js.' },
    { id: 'bestiaire-terre', fichier: 'kwelafe-fx-bestiaire-terre.js', global: 'KwFX_BESTIAIRE_TERRE', socle: false, besoin: ['bestiaire'], role: 'Les façons de vivre des deux lézards verts, de trois chauves-souris et du tangue de La Réunion : marcher sur un tronc, une branche ou un sol sans glisser, voler et dormir la tête en bas, fouiller la litière', avertissement: 'En option, avec le module bestiaire. Fiches dans jeux/bestiaire-reunion/fiches-terre.js.' },
    { id: 'bestiaire-mer', fichier: 'kwelafe-fx-bestiaire-mer.js', global: 'KwFX_BESTIAIRE_MER', socle: false, besoin: ['bestiaire'], role: 'Les façons de vivre de la baleine à bosse, de deux dauphins, de la tortue imbriquée, du bichique, de l\'anguille marbrée et de la chevrette : souffler, sauter hors de l\'eau, vriller, remonter une cascade, ramper, marcher sur le fond', avertissement: 'En option, avec le module bestiaire. Fiches dans jeux/bestiaire-reunion/fiches-mer.js.' },
    { id: 'bestiaire-requins', fichier: 'kwelafe-fx-bestiaire-requins.js', global: 'KwFX_BESTIAIRE_REQUINS', socle: false, besoin: ['bestiaire', 'bestiaire-mer'], role: 'Les façons de vivre de quatre requins (bouledogue, tigre, marteau, corail) et de trois raies (aigle, pastenague, manta) : nage de gauche à droite, ailes qui battent, ondulation du bord du disque', avertissement: 'En option, avec les modules bestiaire et bestiaire-mer. Fiches dans jeux/bestiaire-reunion/fiches-requins.js.' },
    { id: 'bestiaire-araignees', fichier: 'kwelafe-fx-bestiaire-araignees.js', global: 'KwFX_BESTIAIRE_ARAIGNEES', socle: false, besoin: ['bestiaire'], role: 'Les façons de vivre de cinq araignées de La Réunion (babouk, bibe rouge, araignée cerf-volant, bibe verte, gobemouche gris) : huit pattes qui se posent sans glisser sur un mur ou une toile, et la toile en roue, fil par fil', avertissement: 'En option, avec le module bestiaire. Fiches dans jeux/bestiaire-reunion/fiches-araignees.js.' },
    { id: 'fleurs', fichier: 'kwelafe-fx-fleurs.js', global: 'KwFX_FLEURS', socle: false, role: 'Plantes à fleurs de La Réunion qui poussent de la graine à la fleur et au fruit : fleur jaune, ambaville, mahot rouge, petit tamarin des Hauts, petit bois de rempart, losto café, calanthe, longose jaune (lot 1), bois de corail, bois de Laurent Martin, quinquina pays, mahot blanc, petit mahot, joli cœur, change écorce (lot 2), arum, agapanthe, montbrétia, capucine, ti zanneau, flambeau d\'amour, liane aurore (lot 3, bords de route et jardins) ; plante calculée, organes modelés dans Blender, mois de floraison, fiches sourcées', avertissement: 'En option : 100 Ko, plus un fichier par lot dans jeux/flore3d-labo/modeles/ : fleurs-pei.glb, fleurs-pei-2.glb et fleurs-pei-3.glb (3 à 3,8 Mo chacun, ne charger que celui de la plante choisie). THREE fourni par le jeu, WebGLRenderer seulement. De 18 000 à 260 000 triangles par plante : en choisir une ou deux près de la caméra, flore3d pour les forêts.' },
    { id: 'ecosysteme', fichier: 'kwelafe-fx-ecosysteme.js', global: 'KwFX_ECOSYSTEME', socle: false, role: 'La chaîne de la vie de La Réunion : 62 vivants et 150 liens « qui mange qui » avec leur preuve, 13 nids, où chacun dort, le foyer (bâtir, pondre, couver, nourrir, envol) à brancher sur les oiseaux du Bestiaire, la toile de la bibe fil par fil, un coin de forêt qui vit seul jour après jour', avertissement: 'En option. Calcul pur : ne dessine rien ; brancherOiseaux() demande les modules bestiaire et bestiaire-oiseaux. Les effectifs de vivre() sont des repères, pas une prévision.' },
    { id: 'paysages', fichier: 'kwelafe-fx-paysages.js', global: 'KwFX_PAYSAGES', socle: false, role: 'Représenter La Réunion telle qu\'on la voit : dix paysages (remparts, îlets, forêts des Hauts, plaine des Sables, Enclos, Grand Brûlé, rivières, cascades) avec leur palette et la faute à éviter, sept points de vue de contrôle, et les matières three.js du terrain, des gorges, de l\'eau et des cascades', avertissement: 'En option. Les fiches servent partout ; les matières demandent un terrain three.js en WebGLRenderer qui déclare kwGroundPosition et kwLava (Papang News). Couleurs choisies à l\'œil, à faire valider. Coût non mesuré sur tablette.' },
    { id: 'plantes', fichier: 'kwelafe-fx-plantes.js', global: 'KwFX_PLANTES', socle: false, role: 'La vie d\'une plante, en calcul pur : naissance, racines, photosynthèse, eau, partage du sucre, pousse bourgeon par bourgeon, vie des feuilles, fleurs, fruits, météo, poids, vent, liane sur son tuteur ; couleur d\'une feuille d\'après ses pigments ; comptes qui tombent juste', avertissement: 'En option. Les fiches des espèces sont dans jeux/flore3d-labo/plantes-fiches.js (letchi, vacoa, vanille, frangipaniers). Beaucoup de réglages sont des repères. Vingt ans de letchi demandent plusieurs secondes de calcul : avancer par tranches.' },
    { id: 'kann', fichier: 'kwelafe-fx-kann.js', global: 'KwFX_KANN', socle: false, role: 'Un karo de canne à sucre, jour après jour : levée, tallage, tiges, feuilles, lumière, matière, sucre et eau du sol, avec le climat mesuré de six endroits de l\'île (68 à 798 m), trois variétés, arrosage, paille, coupe à la main et repousse. Le champ three.js en trois niveaux de détail suit ce calcul : hauteur, nombre de tiges, feuilles vertes et sèches, plumets, vent, andains', avertissement: 'En option. Tonnage possible quand tout va bien, pas celui de tous les jours : le dire à l\'écran. Pas un conseil agricole. WebGLRenderer seulement ; modèles jeux/kwfx-kann-labo/kann.glb ; appeler V.maj(dt, camera) avant le rendu. Pas de son dans le module (KwFX_AMBIANCE, lieu « champ »). Coût non mesuré sur tablette.' },
    { id: 'imaz', fichier: 'kwelafe-fx-imaz.js', global: 'KwFX_IMAZ', socle: false, besoin: ['ombres-ile', 'nuit'], role: 'Une image fixe de La Réunion qui vit : la gravure « Piton des Neiges, vue prise de la Mare à Poule-d\'Eau » (Roussin et Merme, 1851) posée sur le vrai relief de Salazie, avec le vrai soleil, le vent, la brume, l\'averse, les étoiles et une mare qui répond au doigt ; la même chose avec ses propres images, et une page de livre sans JavaScript', avertissement: 'En option. WebGL2 seul, sans three.js ; scène jeux/kwfx-imaz-labo/salazie.js et images img/. La place exacte du dessinateur et l\'heure gravée ne sont pas prouvées : le dire. Pas de son dans le module. Coût non mesuré sur tablette.' },
    { id: 'reserve', fichier: 'kwelafe-fx-reserve.js', global: 'KwFX_RESERVE', socle: false, role: 'La réserve péi : les mêmes fruits, légumes, graines et bêtes dans tous les labos et tous les jeux, à leur vraie taille, recopiés des modèles Blender du Directeur ; un fruit seul avec sa maturité, un tas sans que rien ne se traverse, un animal avec ses gestes', avertissement: 'En option, jeux three.js. Charger d\'abord jeux/commun/reserve/catalogue.js ; les modèles sont fabriqués par outils/reserve/fabriquer.cjs.' },
    { id: 'potager', fichier: 'kwelafe-fx-potager.js', global: 'KwFX_POTAGER', socle: false, besoin: ['plantes'], role: 'Le potager et la kour : les fruits et légumes de La Réunion qui vivent de la graine à la fin (levée, feuilles, lianes sur leur treille, fleurs, fruits qui grossissent et mûrissent, racines et tubercules, soif, altitude, mois du semis, récolte), en calcul pur, puis montrés dans three.js avec des organes modelés dans Blender', avertissement: 'En option : environ 50 Ko, plus jeux/potager-labo/potager-fiches.js puis potager-fiches-2.js et un modèle par lot (modeles/potager-*.glb). WebGLRenderer seulement. Durées en journées à la bonne température ; la fiche dit ce qui est sourcé et ce qui est à valider.' },
    { id: 'plantes-rendu', fichier: 'kwelafe-fx-plantes-rendu.js', global: 'KwFX_PLANTES_RENDU', socle: false, besoin: ['plantes'], role: 'Montrer une plante de KwFX_PLANTES dans three.js : organes de Blender en instances, vent articulé (tronc, branche, rameau, feuille), lumière transmise coupée par l\'ombre, gouttes, budget de triangles', avertissement: 'En option, jeux three.js en WebGLRenderer seulement, avec KwFX Chaîne (image : taa false, fxaa false). Organes : jeux/flore3d-labo/modeles/lot1.glb. Budget de 60 000 (vitrine) à 3 500 triangles ; à 900 l\'arbre paraît clairsemé, l\'imposteur lointain n\'est pas fait.' },
    { id: 'pixi', fichier: 'kwelafe-fx-pixi.js', global: 'KwFX_PIXI', socle: false, role: 'Dessin 2D par la carte graphique (PixiJS, MIT) : canevas transparent, formes, lueur', avertissement: 'En option, jeux 2D seulement : charge jeux/commun/vendor/pixi.min.mjs (0,9 Mo) à la demande ; ne pas l\'empiler sur three.js ni sur KwFX Cinéma. ?pixi=0 coupe.' },
    { id: 'professeur', fichier: 'kwelafe-fx-professeur.js', global: 'KwFX_PROFESSEUR', socle: false, role: 'Profésèr Péi, le professeur de La Réunion : faits sourcés, pièges, mécaniques, relecture, fiche de jeu', avertissement: 'Outil de création (conseiller, relire, vérifier un jeu) : à charger pour concevoir, pas pour jouer. 30 Ko.' },
    { id: 'ia3d', fichier: 'kwelafe-fx-ia3d.js', global: 'KwFX_IA3D', socle: false, role: 'ia3D, l\'IA 3D du Directeur d\'effets : modèles 3D réalistes d\'après des illustrations, toujours par Blender (prompt, analyse, script bpy, commande, contrôle)', avertissement: 'Outil de création : à charger pour préparer un modèle, pas pour jouer. Ne lance pas Blender. 12 Ko.' },
    /* Rapatriés ou inscrits le 12 déc. 2026 : tout ce que KwFX avait appris sans que le Cœur le connaisse. À la demande, jamais d'office. */
    { id: 'faune', fichier: 'kwelafe-fx-faune.js', global: 'KwFX_FAUNE', socle: false, role: 'Animaux envahissants à dessiner, placer et régler' },
    { id: 'flore-biblio', fichier: 'kwelafe-fx-flore-biblio.js', global: 'KwFX_FLORE_BIBLIO', socle: false, role: 'Bibliothèque de flore : fiches, milieux, recettes 3D' },
    { id: 'flore-monde', fichier: 'kwelafe-fx-flore-monde.js', global: 'KwFX_FLORE_MONDE', socle: false, role: 'Qui pousse où sur toute l\'île, par étage', besoin: ['flore-biblio'] },
    { id: 'flore3d', fichier: 'kwelafe-fx-flore3d.js', global: 'KwFX_FLORE3D', socle: false, role: 'Flore de La Réunion en 3D, paysage par secteurs', avertissement: 'En option : 119 Ko. Ne le charger que pour un jeu qui dessine de la flore en 3D (THREE fourni par le jeu).' },
    { id: 'flore3d-etages', fichier: 'kwelafe-fx-flore3d-etages.js', global: 'KwFX_FLORE3D_ETAGES', socle: false, role: 'Onze plantes d\'avant la colonisation pour flore3d', besoin: ['flore3d'] },
    { id: 'foret-dense', fichier: 'kwelafe-fx-foret-dense.js', global: 'KwFX_FORET_DENSE', socle: false, role: 'Forêt tropicale dense : strates, brume, rayons de lumière, qualité adaptative', avertissement: 'En option : 72 Ko, THREE fourni par le jeu. S\'appuie sur flore-monde.', besoin: ['flore-monde'] },
    { id: 'insectes3d', fichier: 'kwelafe-fx-insectes3d.js', global: 'KwFX_INSECTES3D', socle: false, role: 'Insectes 3D (papillons, abeilles, guêpes, sauterelles, mouches, moustiques, coccinelles)', avertissement: 'En option : 115 Ko.' },
    { id: 'guepes', fichier: 'kwelafe-fx-guepes.js', global: 'KwFX_GUEPES', socle: false, role: 'Trois guêpes jaunes en planche d\'images', avertissement: 'La planche guepes.webp est cherchée sous /jeux/reunion/guepes/ : elle doit être servie avec le jeu (le jeu garde un dessin de repli).' },
    { id: 'oiseaux', fichier: 'kwelafe-fx-oiseaux.js', global: 'KwFX_OISEAUX', socle: false, role: 'Oiseaux animés en planches d\'images (tec-tec)', avertissement: 'Les planches sont cherchées sous /jeux/reunion/tectec/ : elles doivent être servies avec le jeu (le jeu garde un dessin de repli).' },
    { id: 'paille3d', fichier: 'kwelafe-fx-paille3d.js', global: 'KwFX_PAILLE3D', socle: false, role: 'Paille-en-queue 3D et hibiscus 3D (THREE fourni par le jeu)' },
    { id: 'sol', fichier: 'kwelafe-fx-sol.js', global: 'KwFX_SOL', socle: false, role: 'Sols de La Réunion par le code (basalte, herbe, humus, sol rouge, sable, lapilli)' },
    { id: 'survie', fichier: 'kwelafe-fx-survie.js', global: 'KwFX_SURVIE', socle: false, role: 'Mécaniques de survie (recettes, outils qui s\'usent, torche, pêche, cyclone)' },
    { id: 'vol', fichier: 'kwelafe-fx-vol.js', global: 'KwFX_VOL', socle: false, role: 'Vol d\'un oiseau marin au-dessus de l\'île (vol sur place compris)' },
    { id: 'vol-meteo', fichier: 'kwelafe-fx-vol-meteo.js', global: 'KwFX_VOL_METEO', socle: false, role: 'Météo dynamique d\'un jeu de vol' },
    { id: 'vol-vivant', fichier: 'kwelafe-fx-vol-vivant.js', global: 'KwFX_VOL_VIVANT', socle: false, role: 'Saisons, baleines, nuages, villages, tour guidé' },
    { id: 'vol-son', fichier: 'kwelafe-fx-vol-son.js', global: 'KwFX_VOL_SON', socle: false, role: 'Paysage sonore d\'un jeu de vol (reprise du son sur iPhone et iPad comprise)' },
    { id: 'hydro-reunion', fichier: 'kwelafe-fx-hydro-reunion.js', global: 'KwFX_HYDRO', socle: false, role: 'Hydrographie réelle de La Réunion (embouchures, chutes, bassins)' },
    { id: 'riviere', fichier: 'kwelafe-fx-riviere.js', global: 'KwFX_RIVIERE', socle: false, role: 'Rivières creusées dans la roche : gorges, berges, rochers, eau qui coule', avertissement: 'S\'appuie sur le tracé de KwFX_VOL.RELIEF.reseau : charger vol d\'abord.', besoin: ['vol'] },
    { id: 'cascade', fichier: 'kwelafe-fx-cascade.js', global: 'KwFX_CASCADE', socle: false, role: 'Cascades, bassins et rivières de La Réunion', avertissement: 'En option : 69 Ko, THREE fourni par le jeu.' },
    { id: 'champs', fichier: 'kwelafe-fx-champs.js', global: null, socle: false, role: 'Champs de force sur les particules (v5.3)', avertissement: 'Extension du moteur : à charger après kwelafe-fx.js (v5.2 ou plus).' },
    { id: 'sensation', fichier: 'kwelafe-fx-sensation.js', global: null, socle: false, role: 'Game feel : secousse, zoom, arrêt sur image, ralenti, haptique (v5.4)', avertissement: 'Extension du moteur : à charger après kwelafe-fx.js (v5.2 ou plus).' },
    { id: 'mixage', fichier: 'kwelafe-fx-mixage.js', global: null, socle: false, role: 'Table de mixage du son, sans voix (v5.5)', avertissement: 'Extension du moteur : à charger après kwelafe-fx.js (v5.2 ou plus).' },
    { id: 'gouverneur', fichier: 'kwelafe-fx-gouverneur.js', global: null, socle: false, role: 'Qualité qui s\'adapte à l\'appareil, six paliers (v5.6)', avertissement: 'Extension du moteur. Ne pas l\'empiler avec KwFX Échelle.' },
    { id: 'marine', fichier: 'kwelafe-fx-marine.js', global: null, socle: false, role: 'Mer vivante : houle, écume, météo, bateau, orage, pêche (v5.7)', avertissement: 'Extension du moteur. Non certifiée sur iPhone et iPad : ne pas passer en production sans test.' },
    { id: 'rendu', fichier: 'kwelafe-fx-rendu.js', global: null, socle: false, role: 'Étalonnage, vignette, grain, aberration chromatique (v5.2)', avertissement: 'Extension du moteur. Ne pas l\'empiler avec KwFX Cinéma ni avec fx.superRes3d.' },
    { id: 'mecaniques', fichier: 'kwelafe-fx-mecaniques.js', global: null, socle: false, role: 'Mékanik : catalogue de 376 mécaniques de jeu', avertissement: 'En option : 72 Ko.' },
    { id: 'quiz', fichier: 'kwelafe-fx-quiz.js', global: 'KwFX_QUIZ', socle: false, role: 'Quiz commun : banques sourcées, jalons à 50, 100 et 150 questions' },
    { id: 'reglages', fichier: 'kwelafe-fx-reglages.js', global: null, socle: false, role: 'Bouton Réglages : phrases, force des effets, volume selon l\'âge', avertissement: 'En option : 42 Ko.' }
  ];

  var enCours = {}, manquants = [], base = '';
  try {
    var cs = global.document && global.document.currentScript;
    if (cs && cs.src) base = cs.src.replace(/[^\/]*(\?.*)?$/, '');
  } catch (e) { base = ''; }

  function trouve(id) { for (var i = 0; i < CATALOGUE.length; i++) if (CATALOGUE[i].id === id) return CATALOGUE[i]; return null; }
  function present(m) {
    if (m.global) return !!global[m.global];
    if (enCours[m.id] && enCours[m.id].ok) return true;
    if (m.de) { var C = global.KwFX_COMPETENCES; return !!(C && C.liste && C.liste(m.id.replace('competences-', '')).length); }
    return false;
  }
  function charge(m) {
    if (enCours[m.id]) return enCours[m.id].p;
    var fiche = enCours[m.id] = { ok: false, p: null };
    if (m.global && global[m.global]) { fiche.ok = true; fiche.p = Promise.resolve(true); return fiche.p; }
    fiche.p = new Promise(function (fin) {
      if (!global.document) { manquants.push(m.fichier); return fin(false); }
      var s = global.document.createElement('script');
      s.src = base + m.fichier; s.async = false;
      s.onload = function () { fiche.ok = true; fin(true); };
      s.onerror = function () { manquants.push(m.fichier); fin(false); };
      global.document.head.appendChild(s);
    });
    return fiche.p;
  }

  /* On compte les appels réels de chaque module (utile à iakwfx) : chaque fonction publique est enveloppée une seule fois. */
  function compter(m) {
    var A = m.global && global[m.global];
    if (!A || A.__kwcoeur) return;
    A._appels = A._appels || 0;
    Object.keys(A).forEach(function (k) {
      var f = A[k];
      if (typeof f !== 'function' || k.charAt(0) === '_' || f.__kwc) return;
      var g = function () { A._appels++; return f.apply(this, arguments); };
      g.__kwc = true;
      try { for (var p in f) if (Object.prototype.hasOwnProperty.call(f, p)) g[p] = f[p]; A[k] = g; } catch (e) { /* objet gelé : on ne compte pas */ }
    });
    try { Object.defineProperty(A, '__kwcoeur', { value: true }); } catch (e) { A.__kwcoeur = true; }
  }

  function prevenirIakwfx() {
    var C = global.KwFX_COMPETENCES;
    try { if (C && typeof C.inscrireSavoirs === 'function') C.inscrireSavoirs(); } catch (e) { /* iakwfx absent : rien à faire */ }
  }

  function charger(options) {
    var ids = CATALOGUE.filter(function (m) { return m.socle; }).map(function (m) { return m.id; });
    function avecBesoins(id, vus) {
      var m = trouve(id); if (!m || vus.indexOf(id) >= 0) return; vus.push(id);
      (m.besoin || []).forEach(function (b) { avecBesoins(b, vus); });
      if (ids.indexOf(id) < 0) ids.push(id);
    }
    (options || []).forEach(function (o) { avecBesoins(o, []); });
    var avertissements = [];
    ids.forEach(function (id) { var m = trouve(id); if (m && m.avertissement && !m.socle) avertissements.push(id + ' : ' + m.avertissement); });
    var p = Promise.resolve();
    ids.forEach(function (id) { var m = trouve(id); p = p.then(function () { return charge(m); }); });
    return p.then(function () {
      ids.forEach(function (id) { compter(trouve(id)); });
      prevenirIakwfx();
      var r = etat(); r.avertissements = avertissements; return r;
    });
  }

  function ligne(m) { var A = m.global && global[m.global]; return { id: m.id, global: m.global, present: present(m), appels: A && A._appels || 0, role: m.role }; }
  function etat() {
    return {
      version: VERSION,
      base: base,
      socle: CATALOGUE.filter(function (m) { return m.socle; }).map(ligne),
      options: CATALOGUE.filter(function (m) { return !m.socle; }).map(ligne),
      manquants: manquants.slice(),
      complet: CATALOGUE.filter(function (m) { return m.socle; }).every(present)
    };
  }
  function catalogue() { return CATALOGUE.map(function (m) { return { id: m.id, fichier: m.fichier, global: m.global, socle: m.socle, role: m.role, avertissement: m.avertissement || null, besoin: (m.besoin || []).slice() }; }); }

  var API = { version: VERSION, charger: charger, etat: etat, catalogue: catalogue, compter: function (id) { var m = trouve(id); if (m) compter(m); return !!m; } };
  global.KwFX_COEUR = API;
  if (global.KwFX) global.KwFX.coeur = API;

  /* Chargement automatique : <script src="kwelafe-fx-coeur.js" data-kw-socle> */
  try {
    var c = global.document && global.document.currentScript;
    if (c && c.hasAttribute('data-kw-socle')) {
      var opt = (c.getAttribute('data-kw-options') || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      API.pret = charger(opt);
    }
  } catch (e) { /* hors navigateur */ }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
