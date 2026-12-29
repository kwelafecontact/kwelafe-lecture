# Labo « Du carton au film » (29 décembre 2026)

Demande de KWélafé : prendre les informations d'une vidéo (adwebcrea, Instagram, 29 décembre 2026) pour améliorer les labos et Papang. La vidéo montre un même jeu, d'abord en aplats, puis avec douze techniques posées une par une. Techniques seulement : ni image ni code repris.

Atelier, pas un jeu. Page `jeux/film-labo/`, onglet `#film` du Directeur, famille « Matières et lumière ». `?etape=0..12`, `?comparer=.5`, `?heure=9`, `?pause=1`, `?qualite=0..2`.

## Les douze étapes, et où elles en sont

| Étape | Papang avant | Papang maintenant |
|---|---|---|
| 1. Bruit procédural | oui (sols, façades) | inchangé |
| 2. Cartes de relief | oui, près de l'œil | inchangé |
| 3. Rugosité | en partie (vitres, objets de rue) | inchangé |
| 4. Occlusion ambiante | non | **oui** |
| 5. Ciel qui éclaire | oui (ciel calculé, teinte des ombres) | inchangé |
| 6. Ombres douces | oui | inchangé |
| 7. Reflet dans l'eau | le ciel seulement | **le rivage aussi**, sous 400 m |
| 8. Feuilles à contre-jour | oui | inchangé |
| 9. Particules | oui (pluie, écume) | inchangé |
| 10. Lumière volumétrique | non | **oui**, face au soleil |
| 11. Flou de mouvement | non | **oui**, seulement quand on va vite ; l'oiseau et le véhicule restent nets |
| 12. Étalonnage | la teinte du soir | **oui**, matin, midi, soir, nuit |

## KwFX Cinéma 1.5

Options nouvelles : `apres`, `unite`, `mouvementNet`, `refletsObjets`, `aoLoin`, tonalité `douce` (mode d'emploi en tête du module). Trois corrections qui profitent à tous les labos :
- la normale relue dans la profondeur est tournée vers l'œil (`dot(n, P)`) et non selon le signe de `n.z` : un mur presque de profil au bord de l'image se rayait, une colonne sur deux ;
- l'occlusion fine lit la profondeur au centre du point ;
- une valeur de lumière impossible (NaN) ne fait plus ni point noir ni tache.

## Papang : `jeux/papang-aujourdhui/film.js`

D'office sur un ordinateur puissant (8 cœurs ou plus), dans toutes les villes. Ailleurs, bouton « Image : film / simple » de la pause ; le choix est gardé. `?film=0` coupe, `?film=1` force.
- Les routes relevées, dessinées par une seconde caméra, passent par `apres` : même profondeur, donc mêmes ombres de contact.
- Si l'image ralentit, la finition s'allège puis se coupe **avant** que la netteté ne baisse (`CAD.avant`, `appareil.js`).
- Deux matériaux d'`ile.js` écrivent leur couleur sans conversion : `kFilm` la fait.
- La rue mouillée garde ses propres flaques (`eau-route.js`) : ne pas ajouter `flaques`.

## Scènes de vie

Maloya, Bal la poussière, Moringue, Batailles coq et Salle verte passent par KwFX Cinéma en qualité moyenne et haute (`?cine=0` rend l'ancienne image). La nuit garde un étalonnage chaud : celui de 21 h éteignait le feu.

## Limites

Un reflet ne montre que ce qui est à l'image. Pas de vecteur de mouvement par objet : une voiture qui croise ne file pas d'elle-même. La kour du labo est imaginée. **Fluidité non mesurée** : tout a été vu dans Chromium en rendu logiciel, rien n'a été testé sur le PC, l'iPad ni l'iPhone de KWélafé.

Tests : `tests/film-labo-browser.cjs`, `tests/papang-film.test.cjs`, `tests/kwfx-cinema.test.cjs`, `tests/kwfx-chaine.test.cjs`.
