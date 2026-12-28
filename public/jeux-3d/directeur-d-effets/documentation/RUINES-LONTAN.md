# Bâtiments en ruine remontés dans Petit train lontan (27 décembre 2026)

Demande de KWélafé : trouver tous les bâtiments en ruine de l'île, leurs plans et leur aspect dans les archives, les reconstruire et les mettre dans Petit train lontan.

## Le recensement
- 41 sites du patrimoine, à partir des fiches des Monuments historiques (POP, base Mérimée) de La Réunion : 9 remontés, 14 cheminées debout modélisées seules, 18 encore à étudier (liste `RESTE` de `ruines.js`). Un site absent des fiches n'y est pas : la liste n'est donc pas « tout ».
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
18 sites à étudier ; plans d'usines à demander aux Archives ; place de la cheminée de Beaufonds ; intérieurs et machines ; bout est de Quartier-Français ; halle nord de Vue Belle.
