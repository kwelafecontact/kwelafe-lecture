# Carte 3D de Mayotte et de son lagon (23 décembre 2026)

Demande de KWélafé : refaire une autre île de l'océan Indien comme celle de La Réunion, à partir d'un vrai relevé laser. Page `jeux/carte-3d-mayotte/` (`index.html`, `carte.js`), **carte, pas un jeu** : ni score, ni minuteur, ni voix. three.js du Studio, aucun moteur modifié, aucune requête vers un autre site.

## Ce qu'on y fait
- Tourner autour de l'île, toucher un point : altitude, végétation, commune, ou profondeur du lagon avec l'origine de la mesure.
- Baisser le niveau de la mer jusqu'à 145 m : le récif sort de l'eau, puis le lagon se vide.
- Choisir l'heure (vrai soleil du jour, ombre des montagnes, villages allumés la nuit) et le temps qu'il fait.
- Aller à douze lieux et aux 17 communes. Cases Routes, Rivières, Bâtiments, Communes, Noms, Vie.

## Sources
Licence Ouverte pour toutes. **À régler avant de vendre la carte** : la fiche du modèle de façade du Shom (milieu du lagon) annonce la Licence Ouverte 2.0 et, plus bas, « ni modification ni redistribution sans l'accord du distributeur ». Demander l'accord écrit du Shom. Voir `documentation/SOURCES-ET-LICENCES.md`.

| Donnée | Source | Finesse |
|---|---|---|
| Relief de la terre | RGE ALTI 2.0 de l'IGN, département 976, édition 2013. La carte des sources livrée avec dit « laser topo » pour toute la terre | mesuré à 1 m, lu à 5 m, maillé à 30 m, détail de lumière à 10 m |
| Récif, passes, petits fonds | Litto3D Mayotte 2012 (Shom, IGN) : laser et sonar | 5 m, maillé à 30 m |
| Milieu du lagon | MNT de façade de Mayotte, projet Homonim (Shom, 2016, doi 10.17183/MNT_MAY100m_HOMONIM_WGS84) | 111 m |
| Pentes du large | Litto3D, maille de 25 m | 25 m |
| Couleurs | BD ORTHO de l'IGN, vols d'octobre et novembre 2023, avant le cyclone Chido | 10 m à terre, 17 m en mer |
| Routes, rivières, bâtiments, communes, végétation, noms | BD TOPO de l'IGN, décembre 2026 | 73 737 bâtiments avec leur hauteur |

**Le laser ne voit pas tout le lagon** : sous 25 à 30 m d'eau, il ne touche plus le fond. 52 % du lagon (fonds de moins de 100 m) vient donc du modèle à 111 m, 48 % du laser et du sonar. Là où les deux existent, l'écart médian est nul et 90 % des points sont à moins de 3,4 m. La fiche le dit quand on touche l'eau.

Le LiDAR HD à 50 cm n'existe pas encore pour Mayotte : aucune dalle le 23 décembre 2026. Quand il paraîtra, remplacer le relief et refaire tourner les scripts.

## De près : photos aériennes, villages, rues, arbres et promenade (23 décembre 2026)
Demande de KWélafé : « continue de détailler l'île avec de vraies images comme pour Papang ». Toute l'île est couverte, pas une seule ville. On s'approche, ou on choisit « Descendre dans un village », puis « Marcher ici ». `?ville=0` rend la carte d'avant.

- `sol/` : photos aériennes de l'IGN, 171 carrés de 2 km à 1 m par point et 89 carrés de 1 km à 50 cm là où vivent 82 % des bâtiments (`photos-sol.py`). Le voile bleu de l'air est retiré, les ombres du matin sont un peu ouvertes, puis l'affichage réchauffe les ombres et ajoute un grain au ras du sol.
- `ville/` : 40 carrés de 5 km, 15 Mo (`ville.py`, format en tête du script) : 74 048 bâtiments avec leur contour, 31 455 tronçons de rues, 3 960 noms de rue, 913 lieux nommés, 3,1 millions d'arbres, relief au pas de 10 m tiré du RGE ALTI à 5 m.
- `ville.js` construit autour de l'endroit regardé, comme à Maurice ; `sol()` suit exactement les triangles affichés. `marche.js`, `circulation.js` (on roule à droite) et `flore.js` sont des copies adaptées de celles de Maurice, elles-mêmes tirées de Papang ; `flore/`, `lib/humain.js` et `modeles-rue.json` sont des copies identiques. Papang et Maurice ne sont pas modifiés.

**Relevé** : place et contour des bâtiments, hauteur de 69 456 d'entre eux, couleur de chaque toit (lue dans la photo à 40 cm), toits à deux pans (13 085, quand un pan est nettement plus clair que l'autre sur la photo), tracé, largeur, sens et nom des rues, lieux, place et hauteur des arbres (un par maille de 10 m), occupation du sol.
**Imaginé, dit à l'écran** : couleur et dessin des façades, galeries, balustrades, forme et place des minarets, clôtures, poteaux et fils, espèce des arbres, plantes des cours, voitures. Façades réglées sur des photos de rue de Panoramax (Licence Ouverte, 2024 à 2026), regardées et jamais copiées : parpaing nu, ocre, jaune, orange, bleu, vert, galeries à poteaux, tôle.
**Repères** : 4 592 bâtiments sans hauteur (2,4 à 4,2 m selon leur surface) ; chaque lieu de culte musulman de la BD TOPO reçoit un minaret du même dessin, beaucoup n'en ont pas ou en ont un autre.

**La date compte** : les photos aériennes sont de 2023, la canopée est tirée d'images plus anciennes, donc avant le cyclone Chido (14 décembre 2024). Des maisons et des arbres montrés ici n'existent plus. À dire avant tout usage scolaire.

Limites : pas de palétuvier dans le labo des plantes, la mangrove est faite d'autres arbres ; ombres et voitures déjà dans la photo du sol ; ponts posés sur le relief ; clôtures sans obstacle pour le marcheur ; marché de Mamoudzou pas encore modelé ; fluidité non mesurée sur iPad ni iPhone. La page pèse 152 Mo en tout, mais ne lit que les carrés où l'on va.

Refaire : `telecharger-ville.py <dossier>`, puis `ville.py <dossier> <dossier des premiers téléchargements>`, puis `photos-sol.py <dossier>` (toujours en dernier : il inscrit la liste des carrés fins dans `ville/index.json`). Test : `tests/carte-3d-mayotte-ville-browser.cjs`.

## La mosquée de Tsingoni (23 décembre 2026)
Premier monument de Mayotte, `monuments.js` et `monuments.png` (`outils/carte-mayotte/monuments.py`, puis `ranger_monuments.py` ; `.blend` gardé). Menu « Aller à », « La mosquée de Tsingoni ».
- **Mesuré** : place, contour et orientation (BD TOPO, photo aérienne à 20 cm), tour placée par recoupement de trois photos de rue. Hauteurs lues sur des photos de rue de juin 2025, à 50 cm près environ : murs 3,4 m, faîte 6,7 m, tour 19 m, grande salle 7,3 m (BD TOPO). Largeur ancienne : 5,40 m et deux couloirs de 2,40 m (Jégouzo et al. 2018).
- **Estimé** : nombre exact et taille des ouvertures, couleurs, détails des mausolées (place et forme d'après le relevé 3D de l'Inrap, taille à la vue), façades de la grande salle.
- **Pas reproduit, exprès** : le minaret de 1994 est l'œuvre d'un architecte. En France, la liberté de panorama ne couvre pas un usage commercial (Code de la propriété intellectuelle, article L122-5, 11°). Une tour simple, dessinée par nous, tient sa place. Pour montrer le vrai, il faudrait l'accord écrit de l'architecte, Léon Attila Cheyssial, ou de ses ayants droit. Ce n'est pas un avis juridique.
- La salle de prière et le mihrab de 1538 ne sont pas montrés. L'édifice est montré comme avant 2024, avec son toit : il était découvert en juin 2025, pendant les travaux.
- À faire relire par une personne de Tsingoni ou par la DAC de Mayotte.

**Voitures** : dans une ruelle, un toit ou un auvent dépasse souvent sur la rue. `circulation.js` mesure tous les 1,5 m la place libre sous le ciel (`profil`), la voiture se serre vers l'axe, et une rue entièrement couverte ne reçoit plus de voitures.
Test : `tests/carte-3d-mayotte-monuments-browser.cjs`, et `tests/carte-3d-mayotte-ville-browser.cjs` pour les voitures.

## Les quais de la barge et la traversée (23 décembre 2026)
Trois quais (`monuments.js`, `monuments.png`, modèles `outils/carte-mayotte/monuments.py`) : gare maritime de Mamoudzou, quai Issoufali et quai Ballou à Dzaoudzi. Menu « Aller à ». Deux barges, une par quai de Petite-Terre. On marche sur les cales, la jetée, les passerelles et les pontons ; quand la barge est à quai, on monte par la rampe et on traverse à bord. À bord, le temps va cinq fois plus vite (environ trois minutes) ; sur un quai sans barge, l'attente est raccourcie de la même façon (trois minutes au plus). La grande barge arrive à Mamoudzou à l'ouverture de la page.
- **Relevé** : contour des quais, des cales, des pontons et des bâtiments (BD TOPO, BD ORTHO à 20 cm), niveau du sol (relief de la carte, cales posées au-dessus). Longueur des barges : 67,10 m sur 13 m (GIPEAM, fiche des amphidromes), 39,50 m (Mayotte Hebdo, 2023). Plan du pont de la grande barge lu sur la photo aérienne.
- **Estimé** : hauteurs des abris, mobilier, bittes, défenses, barques, largeur de la petite barge (11 m), hauts et couleurs des barges, vitesse (11 nœuds au plus), temps à quai. Aucun horaire réel, aucun nom ni logo de navire. Pas de marée : l'eau reste au niveau zéro.
- **Pas reproduit, exprès** : les voiles tendues de la gare de Mamoudzou (Atelier Mahorais d'Architecture, livrée en 2014) sont remplacées par des abris courants. Même raison que pour le minaret de Tsingoni ; ce n'est pas un avis juridique.
- **La date compte** : la photo du quai Issoufali est d'avant les travaux de 2025-2026. Le quai a rouvert le 1er février 2026, l'ancienne gare doit être rasée (Mayotte Hebdo, 3 février 2026) ; un abri et deux conteneurs tiennent sa place. Pas de photo de rue sous Licence Ouverte du quai Ballou : il ne vient que des vues du ciel.
Test : `tests/carte-3d-mayotte-barge-browser.cjs`.

## Le marché couvert de Mamoudzou (24 décembre 2026)
Une halle où l'on entre à pied : 235 box (tissus, habits, bassines, épicerie, tapis, vannerie, sacs), 60 places de fruits, légumes et épices, 8 comptoirs de poisson, des étals sous le préau, 100 vendeurs et clients immobiles. Menu « Aller à », « Le marché couvert de Mamoudzou », puis « Marcher ici » : on commence devant la porte de l'ouest.
- **Fabrication** : `outils/carte-mayotte/marche.py` (Blender, `.blend` gardés), puis `ranger_monuments.py`. La halle est un modèle ; box, étals, cagettes et gens sont des modèles répétés, posés d'après `marche-plan.json` (rangé dans `monuments.png`), en deux finesses selon la distance (`garnir` dans `monuments.js`).
- **Relevé** : emprise au sol et hauteur au faîte, 8,60 m (BD TOPO), niveau du sol (relief de la carte). **Publié** : le nombre de box, de places et de comptoirs, le préau (Mayotte Hebdo, 16 novembre 2007, pendant le chantier ; le compte d'aujourd'hui n'est pas connu).
- **Imaginé** : la halle elle-même, les portes, les allées, la place de chaque commerce, les marchandises, les gens. Personnes inventées ; robes, châles et étoffes à fleurs sont des repères.
- **Pas reproduit, exprès** : le vrai bâtiment de 2009 (toits en vagues, brique, volets bleus). Son architecte n'a pas été trouvé ; il est traité comme protégé. Même raison que pour le minaret de Tsingoni ; ce n'est pas un avis juridique.
- La toiture réelle est abîmée depuis le cyclone Chido (Le Journal de Mayotte, novembre 2026) ; la carte montre une halle en bon état.
- Fruits et légumes : les modèles de `jeux/commun/reserve/`, allégés. À faire relire par une personne de Mayotte (ce qui se vend, les tenues).
- Environ 340 000 à 670 000 triangles d'étals et de gens selon l'endroit ; fluidité non mesurée.

Test : `tests/carte-3d-mayotte-marche-browser.cjs`.

## Contrôles
- Sommets lus sur le relief : Mlima Bénara 660 m, Mont Choungui 593 m, Mlima Mtsapéré 571 m.
- Mer plus basse, calculé sur ce relief : Petite-Terre rejoint Grande-Terre entre 18 et 20 m, l'îlot Mbouzi vers 28 m, l'îlot Mtsamboro vers 46 m ; lagon vide, l'île fait 4,6 fois sa surface d'aujourd'hui (Mayotte Hebdo, d'après B. Thomassin et le BRGM, écrit « cinq fois »). Ces niveaux passent par le modèle à 111 m : ce sont des repères.
- La mer à 145 m ± 5 m sous le niveau actuel, il y a 18 400 ans : Colonna et al., Quaternary Research, 1996, d'après des coraux de Mayotte. Le relief d'alors n'était pas exactement celui d'aujourd'hui.

## Repères et partis pris
- Hauteurs exactes, jamais exagérées. Couleurs des toits tirées au sort ; bâtiments ramenés à un rectangle de même surface ; 4 430 bâtiments sans hauteur connue sont mis à 3 m.
- L'éclairage des photos est retiré par calcul ; la mangrove est repeinte en vert sombre.
- La mangrove est montrée à marée basse, 40 cm au-dessus de l'eau. La marée n'est pas simulée.
- Barge vue de loin et arbres faits dans Blender (`outils/carte-mayotte/modeles.py`, `.blend` gardé). Cette barge et la taille des arbres sont des repères, à comparer à des photos. Les arbres n'apparaissent que de près.
- La barge suit les deux lignes de la BD TOPO, sans horaires réels. Voitures simulées. Paille-en-queue et baleine viennent de la réserve commune ; les baleines ne passent que de juillet à octobre. Aucune tortue ni aucun maki pour l'instant : aucun modèle prêt.
- Population : Insee 2017, la valeur que porte la BD TOPO ; un recensement plus récent est à reporter.
- Noms de l'IGN, écrits tels quels ; à faire relire par une personne de Mayotte.

## Refaire les données
Les téléchargements (environ 500 Mo) ne sont pas dans le dépôt. Dans `outils/carte-mayotte/` : `telecharger-lagon.py`, `telecharger-photos.py`, `telecharger-topo.py`, puis `relief.py`, `images.py`, `donnees.py` (usage en tête de chaque fichier).

## Place
La carte ne tient pas dans l'artefact du Directeur (plafond de 268 Mo) : elle a le sien (`node outils/artefact-partie.cjs mayotte <dossier>`), et l'onglet « Mayotte et son lagon » du Directeur y mène. Dans l'application Studio (`directeur-v1/`), elle est dans l'onglet comme les autres (`AILLEURS` dans `outils/directeur-paquet.cjs`).

Test : `tests/carte-3d-mayotte-browser.cjs`. Non Stable, mesuré dans Chromium (rendu logiciel) seulement, fluidité non mesurée, non testé sur iPhone ni iPad.
