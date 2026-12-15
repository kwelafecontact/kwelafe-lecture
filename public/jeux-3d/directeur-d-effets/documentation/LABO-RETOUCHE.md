# Labo de retouche des jeux (12 décembre 2026)

Page `jeux/labo-retouche/index.html`, cœur `retouche-coeur.js` (`KwRetouche`), liste des jeux `liste.js` (régénérée par `node outils/labo-retouche-liste.cjs`). C'est un **outil de création, pas un jeu** : les règles des jeux (niveaux, score de satisfaction, drapeau, KwFX Perf) ne s'appliquent pas à lui. Aucun moteur ni aucun jeu n'est modifié : le labo travaille sur une copie du jeu et injecte ses retouches.

## Ce qu'on peut faire
- **Jeu** : ouvrir n'importe quel jeu du Studio (65 jeux), l'aperçu se fait dans la page, avec des tailles d'écran simulées (iPhone vertical et horizontal, iPad vertical et horizontal). Annuler, rétablir, tout annuler.
- **Réglages** : changer les couleurs (remplacées partout), les nombres (vitesses, tailles, durées, détectés dans le code) et les textes du jeu.
- **Effets** : allure de l'image (saturation, contraste, luminosité, teinte, sépia, flou), ambiances par-dessus le jeu (pluie, neige, lucioles, feuilles, pétales, braises, bulles), effets au toucher (étincelles, confettis, onde, éclair), vignettage, grain, et ajout de modules KwFX (Cœur, Plaisir, Effets 2D, Perf, Drapeau, Gardiens, Boucles, Plante 3D).
- **Éléments** : toucher un élément de la page du jeu (bouton, texte, menu) pour le masquer, le supprimer, changer son texte, sa couleur, sa taille, sa transparence. Ces modifications restent valables même si le jeu redessine son interface.
- **Carte** : éditeur de la carte de l'île (`KwCarte`) : gomme par couche (routes, rivières, forêts et surfaces, villes, marchés), ajout de villes, de marchés et de routes, vider une couche, annuler. Les routes et rivières sont coupées au passage de la gomme.
- **Code** : le code complet du jeu, chercher et remplacer, appliquer.
- **Versions** : garder des versions dans le navigateur, copier un **paquet de retouche** (JSON), recharger un paquet.

## Envoyer une retouche dans le Studio
Le navigateur ne peut pas écrire dans le dépôt. Le bouton « Copier le paquet de retouche » donne un JSON (`jeu`, blocs de code changés, éléments, effets, modules, gestes de carte). On le colle dans la conversation avec Claude, qui l'applique avec `node outils/appliquer-retouche.cjs paquet.json --ecrire` (sans `--ecrire` : vérification seule ; l'outil refuse si le jeu a changé depuis), vérifie par captures en paysage et en portrait, puis met en ligne. Les ajouts du labo sont entourés de `<!--KWR:debut-->` et `<!--KWR:fin-->` dans le fichier du jeu : on peut les retirer en une opération (`KwRetouche.retirerInjections`).

## Limites connues
- La carte retouchée est reçue par les jeux qui lisent leur carte avec `JSON.parse` d'un objet contenant `coast`, `towns` et `rd` : mesuré le 12 déc. sur Il était une fois l'île, Reconquête péi, La ferme des écoles, Petit train lontan, La grande parcelle, La grande reconquête et Marché forain (7 jeux). Letchi Express, Kar Péi Tour et Cyclone alerte ne la reçoivent pas ; le labo l'indique dans l'onglet Carte.
- Les éléments dessinés dans un canevas ou en 3D ne se choisissent pas à la main : on passe par le code, les réglages ou les effets.
- Les nombres et les textes sont repérés par lecture du code, ce qui peut se tromper (un nombre qui n'est pas un réglage). Annuler remet l'état précédent.
- Les modules ajoutés ne servent que si le jeu les appelle ; certains jeux chargent déjà le Cœur.
- L'aperçu est servi depuis la page : il faut que le labo et les jeux soient côte à côte (Studio ou dépôt servi). Les ambiances sont un calque 2D, pas des effets du moteur du jeu.
- Mesuré dans Chromium en rendu logiciel seulement. Non testé sur iPhone ni iPad. Non Stable, aucun déploiement certifié.

## Tests
`node tests/labo-retouche.test.cjs` (cœur), `python3 tests/labo-retouche-browser.py` (page : chargement, couleurs, effets, éléments, paquet, carte, pas de chevauchement en paysage et en portrait).
