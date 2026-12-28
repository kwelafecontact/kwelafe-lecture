# Bâtiments en ruine remontés dans Petit train lontan (27 décembre 2026)

Demande de KWélafé : trouver tous les bâtiments en ruine de l'île, leurs plans et leur aspect dans les archives, les reconstruire et les mettre dans Petit train lontan.

## Le recensement
- 44 sites du patrimoine, à partir des fiches des Monuments historiques (POP, base Mérimée) de La Réunion : 14 remontés, 15 cheminées debout modélisées seules, 15 encore à étudier (liste `RESTE` de `ruines.js`). L'église de Champ-Borne, la salle Jeanne-d'Arc et la chapelle Saint-Thomas-des-Indiens viennent du tri de l'IGN plus bas. Un site absent des fiches n'y est pas : la liste n'est donc pas « tout ».
- À côté, la BD TOPO de l'IGN porte 560 bâtiments « En ruine » le 27 décembre 2026. Beaucoup sont des serres, hangars ou maisons sans nom : ils ne sont pas repris.

## Les sources, site par site
| Site | Plan | Hauteurs | Aspect |
|---|---|---|---|
| Lazaret n° 2 | relevé Toposervices et A.-L. Dijoux, 2012 (échelle lue à l'écran, 6,3 points par mètre) ; plan de 1954, AD974 CP 198.7 ; photo aérienne 1950-1965 | supposées | tuiles : fiche PA97400026 ; longue file d'ouvertures : gravure ancienne montrée par le ministère |
| Pierrefonds | photo 1950-1965, BD ORTHO | LiDAR HD | photos de Clémenceau Lauret (Commons), regardées |
| Vue Belle | LiDAR HD et photo 1950-1965 | LiDAR HD | photo Commons ; baies reprises de Bruniquel |
| Bruniquel | LiDAR HD | murs et cheminée au LiDAR, toits supposés | photo Commons (pignon) |
| Baril | LiDAR HD | murs et cheminée au LiDAR, toit supposé | photo Commons (pignon) |
| Méralikan | fiche PA97400009, BD ORTHO | estimée (un abri récent couvre le massif) | fiche PA97400009 |
| Quartier-Français, La Mare | photo 1950-1965 | cheminées au LiDAR, nefs supposées | cheminées : photos Commons |
| Beaufonds | photo 1950-1965 | supposées | supposé ; cheminée non placée |
| Champ-Borne (église) | LiDAR HD, BD ORTHO, BD TOPO (25,9 × 11,2 m et sacristie) | LiDAR HD, mur par mur, tous les mètres ; pignon du chevet 13 m | façade d'avant 1962 : photo ancienne ; murs, sept fenêtres, contreforts, chœur : six photos récentes (toutes Commons) ; trois contreforts visibles sur la photo IGN de 1950 |
| Salle Jeanne-d'Arc | nuage de points LiDAR HD (27,8 × 9,1 m, façade 10,8 m) | nuage de points : façade 13,7 m au-dessus du sol du fond, épaules 8,9 et 7,7 m, murs 4,95 m, pignon arrière 9,7 m | cinq photos Commons (deux avec le toit de tôle, trois de 2024) ; notice PA97400111 |
| Chapelle Saint-Thomas-des-Indiens | nuage de points LiDAR HD (nef 19,2 × 10,4 m, chevet en demi-cercle, sacristie ronde de 5 m) | nuage de points, au-dessus du sol extérieur : murs 6,65 m, pointe du pignon 11,45 m, sacristie 4,85 m, tribune de 6,1 à 4,1 m | quatre photos Commons (2009 et plus récentes) ; notice PA97400024 ; Fondation du patrimoine |
| Usine de Villèle | nuage de points LiDAR HD (murs debout, 240 morceaux de murets, terrain) ; testament de Madame Desbassayns, 1845 (25,99 × 8,45 m) | nuage de points : gouttières 12,6 et 12,7 m au-dessus du même repère ; cheminée 22,6 m aujourd'hui, environ 32 m vers 1900 d'après la photo (estimation) | photo du premier quart du XXe siècle (Archives nationales, 696AP/1), plan et coupe de Wetzell de 1832 (Archives départementales), page de fouille de l'Inrap ; regardés, jamais copiés |
| Sucrerie de Ravine-Creuse | photo aérienne IGN 1950-1965 (halle des moulins 36 × 23,7 m, seconde halle à 30 m derrière) | trois cartes postales calées par le calcul : gouttières 12,2 et 12,4 m, sommet des toits 17,7 m, vieille cheminée de pierre environ 33 m, cheminée de métal environ 29 m ; cheminée d'aujourd'hui 28,4 m au laser | trois cartes postales des années 1910 (Iconothèque historique de l'océan Indien, regardées, jamais copiées) ; page de la ville de Saint-André |

Précision : environ 1 m sur la photo de 1950-1965, 0,5 m sur le LiDAR. Les dimensions publiées du lazaret (« quarante mètres ») ne tiennent pas devant le relevé de 2012 et la photo : 31 m.
Deux textes disent les dortoirs à étage ; l'escalier extérieur du relevé va dans ce sens ; la gravure n'en montre qu'une file. L'étage est retenu.

## Droits
IGN : Licence Ouverte 2.0, vente permise avec la mention. Photos de Commons et documents d'archives : regardés pour connaître les formes, aucun fichier n'est dans le dépôt ni dans le jeu. Pour montrer un plan des Archives, demander l'accord écrit.

## Dans le jeu
Toucher une ruine, ouvrir le chantier, porter « Pierres et chaux » du Port à la gare voisine (locomotive seulement). Au bout, le bâtiment se remonte pierre par pierre en 3D (+150 F, +5 letchis) et reste sur la carte. Le four à chaux Méralikan rallumé rend les chantiers suivants un cinquième moins gourmands. Quantités et gains : réglages de jeu. Baril est loin de la ligne : la fin du trajet se fait en charrette, dite mais pas montrée.
Dans les années du jeu (1882 à 1963) plusieurs de ces usines tournaient : la ruine montrée est celle d'aujourd'hui, le jeu le dit.

## Fabriquer
`outils/ruines-blender/sites.py` (cotes), `ruines.py` (bpy, shapely, `npx @gltf-transform/cli`), `textures.py` (calculées, aucune photo). `gltf-transform optimize` jette les UV d'un modèle sans image : passer par `meshopt`. Labo : `jeux/gare-labo/ruines.html`. Test : `tests/ruines-lontan.test.cjs`.
Non Stable. Essayé dans Chromium (rendu logiciel) seulement, jamais sur un vrai iPhone ou iPad.

## Reste
15 sites à étudier ; plans d'usines à demander aux Archives ; place de la cheminée de Beaufonds ; intérieurs et machines ; bout est de Quartier-Français ; halle nord de Vue Belle.

## Tri des 560 bâtiments « En ruine » de la BD TOPO (28 décembre 2026)
21 serres ; 297 font moins de 100 m². Vingt candidats regardés à l'œil sur la photo IGN de 1950-1965 et sur la BD ORTHO, choisis parmi les édifices religieux, les grandes surfaces et le voisinage des monuments. Les autres ne sont triés que par nature, taille et distance à un monument : une petite ruine ancienne peut avoir échappé au tri.
- **Remontée le 28 décembre 2026 : l'ancienne église Saint-Nicolas de Champ-Borne** (Saint-André, 281 m²). Notice d'inventaire Mérimée IA00040367 (murs de lave, moellon et brique, toit à longs pans, « vestiges »), qui n'est pas une fiche de monument protégé. Ouverte en 1847, effondrée au cyclone de 1905, relevée en 1907, toit emporté par Jenny en février 1962 (27 ou 28 selon les sources). Supposés : matière du toit (tôle), châssis, murs côté mer sous un arbre, place de la croix du parvis et du pavillon. La position du rivage est approchée. Dans `ruines.py`, fonction `eglise` ; dans `ruines3d.js`, `MER`, `SOL` et `EL` donnent à un site son rivage, son soleil et la hauteur de l'œil.
- **Remontée le 28 décembre 2026 : la salle Jeanne-d'Arc** (Saint-André, PA97400111, commencée en 1943, dessinée par les prêtres selon la notice). Le modèle de surface de l'IGN oublie la façade (mince, classée à part) : la lire dans le nuage de points `.copc.laz` par `laspy.CopcReader`. Supposés : faîtage (11,9 m, d'après une photo et la pente du pignon), enduit clair, côté jardin, intérieur. Restauration annoncée par la commune (marché publié le 31 mars 2025), avancement non vérifié : l'état montré est celui des photos de 2024. **Avant une vente** : bâtiment de 1943, date de décès de l'auteur non trouvée, droits à vérifier.
- **Remontée le 28 décembre 2026 : la chapelle Saint-Thomas-des-Indiens** (Saint-Denis, PA97400024). Les sources ne donnent pas la même date : 1862 (Monuments historiques), 1860 à 1865 (Wikipédia), 1865 (Randopitons) ; le jeu dit « vers 1862 ». Toit retiré en 2005 (Fondation du patrimoine), chantier de restauration annoncé pour 2026, avancement non vérifié. La tribune en gradins et les étais du côté jardin se lisent dans le nuage de points. Supposés : toit de tôle et sa croupe ronde, petit toit de la sacristie, châssis, teintes neuves, écart régulier des fenêtres (deux vues côté rue, placées à environ 40 cm près), côté jardin, poteaux de la tribune. Non posés : la longère voisine, la statue de la Vierge que Randopitons place dans la fenêtre haute, les plafonds peints. Constructeur `thomas()` ; `cell` plus fin dans `mur` pour des salissures sans bandes ; normales et UV continus sur un mur rond.
- Cours à murs de Ravine-Creuse (491 m²), à 86 m de la cheminée : déjà là en 1950-1965.
- Longère de la Grande-Chaloupe (269 m², près des anciennes installations du chemin de fer) : couverte en 1950-1965, murs seuls aujourd'hui.
- Écartés, absents de la photo de 1950-1965 : Pierrefonds sud, La Trinité 310 m², Bois-Rouge, immeuble du Port. Savanna : l'IGN dit « en ruine », la photo récente montre un bâtiment à toit neuf.
- **Remontée le 28 décembre 2026 : l'usine de Villèle** (Saint-Paul, site classé en 2019). La place de l'appareil de la vieille photo est retrouvée par le calcul (`villele_photo.py`) : les coins de toits tombent à quelques points des murs relevés au laser. L'Inrap dit fermeture en 1918 et abandon en 1920, le musée dit 1920 : le jeu écrit « vers 1920 ». Supposés : hauteur de la cheminée neuve, toits et ouvertures de la nef de derrière, de la purgerie et du hangar des chaudières, faces non vues, intérieur, couleurs.
- **Deux cheminées ajoutées le même jour**, mesurées au nuage de points et vues chacune sur une photo Commons : Grand-Fond (17,9 m, ronde, sommet perdu, trois cercles de métal) et Ravine-Creuse (28,4 m, carrée). La cheminée de Ravine-Creuse est passée le même jour avec sa sucrerie (ci-dessous).
- **Remontée le 28 décembre 2026 : la sucrerie de Ravine-Creuse** (Saint-André), telle que vers 1910. Constat du calage (`ravine_creuse_photos.py`) : la cheminée de métal des cartes tombe à la place exacte de la cheminée de pierre d'aujourd'hui, qui l'a donc remplacée entre 1910 et 1950 ; la vieille cheminée de pierre des cartes tombe entre les deux halles, sur une petite tache sombre de la photo de 1950, et a disparu. Calée d'abord sur la cheminée actuelle, l'échelle était fausse d'un tiers. Fermeture : 1969 (Témoignages, vu en extrait seulement) ou début des années 1970 (ville) ; le jeu dit « vers 1970 ». Supposés : pignon nord, côté ouest, longueur et sud de la seconde halle (56,5 m, d'après 1950), intérieur, place des petits réservoirs, tas de cannes. Pas montré : le bâtiment à toit sombre derrière le hangar, trop peu visible. L'usine n'est pas « en ruine » : des ateliers occupent le site.
- Laissées de côté, aucune photo pour confirmer la mesure : Monjol (environ 14,5 m), Ravine-des-Cabris (environ 10,7 m). Colosse : photo vue, mais un arbre pousse au sommet et fausse la hauteur.
- Non tranché : murs de la Plaine des Palmistes (818 m²), invisibles sur la photo ancienne.

## Plans trouvés dans les répertoires en ligne des Archives départementales (28 décembre 2026)
Ravine-Creuse 11 J 630, 637, 638, 660 et 61 Fi 159-165 ; Vue-Belle 11 J 639, 660 et 61 Fi 168-186 ; Beaufonds 11 J 626-628, 661 et 61 Fi 166-167 ; gares et halles 118 Fi 70-79 ; fours à chaux 9 M 3 ; Baril 11 J 2018 ; îlet à Guillaume 1 X 67 ; lazarets CP 198/6, 198/7, 228, 677 ; Grand-Fond CP 520 ; La Trinité CP 997. Documents non vus, seulement leur titre. Les répertoires sont en « reproduction non commerciale » : demander l'accord pour toute reproduction. Demande rédigée, à envoyer par KWélafé.
