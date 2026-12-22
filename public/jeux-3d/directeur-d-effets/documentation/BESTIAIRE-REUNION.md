# Bestiaire de La Réunion : les animaux (22 décembre 2026)

Labo `jeux/bestiaire-reunion/`, module `kwelafe-fx-bestiaire.js` (`KwFX_BESTIAIRE`, source `jeux/paille-en-queue/lib/commun/`, option `bestiaire` du Cœur, savoir inscrit par le module), section `#animaux` et labo « Bestiaire de La Réunion » du Directeur d'effets. Les 24 insectes de `jeux/bestiaire-labo/` ne sont pas modifiés : ils sont le deuxième onglet du même labo, et servent de proies à l'endormi.

**Non Stable. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.** Outil de création et d'école, pas un jeu : aucun score, aucune récompense, aucune voix.

## Ce qui est fait : le lot 1

| Animal | Variantes | Statut | Ce que lui seul fait |
|---|---|---|---|
| Papangue (*Circus maillardi*) | mâle, femelle, jeune de l'année | endémique | la passe de proie en l'air, à deux |
| Endormi (*Furcifer pardalis*) | mâle, femelle, jeune | introduit, gardé pour sa place dans la culture péi | le tir de la langue |
| Tortue verte (*Chelonia mydas*) | femelle, mâle, petite tortue à l'émergence | indigène | brouter l'herbier |

Lots 2, 3 et 4 : voir « Reste à faire ».

## Le corps

- Tout est modelé dans Blender 5.3 (`outils/bestiaire-blender/`, un script par espèce, `.blend` gardés dans `blend/`), le GLB est tiré du `.blend`, puis allégé (`alleger.cjs` : quantification et textures en webp). Reconstruire : `bash outils/bestiaire-blender/tout.sh <sortie> <blend>`, `python3 decor.py <sortie> <blend>`, `node alleger.cjs <dossier>`.
- Papangue : 117 os (épaule, coude, poignet, une rémige par os, queue en éventail, doigts et griffes), 14 gestes, plumage peint plume par plume. Endormi : 50 os (doigts en pince, queue enroulable, yeux indépendants, langue), 6 gestes. Tortue : 24 os, 8 gestes.
- Trois niveaux de détail dans le même fichier. Papangue : 14 976, 4 870 et 1 690 triangles. Poids : 0,6 à 2 Mo par fichier.
- **Mesures contre nombre d'or** : le nombre d'or a servi de point de départ, puis les mesures de baguage ont pris le dessus (tarse 8,5 et 8,9 cm, aile pliée, masses).
- **Aucune photo n'est une texture.** Tout est peint par le script. Les photos ont servi à observer ; auteurs, licences et liens dans `references.json` (visibles dans le labo). Les photos du busard de Madagascar n'ont servi que pour la forme des ailes.

## Les mouvements

Relevés et sources dans `mouvements.json`. Battement du papangue : 3,19 par seconde par le calcul de Pennycuick, 3,2 relevé image par image sur une espèce voisine (busard des roseaux, le dire). Pieds tenus par cinématique inverse (écart mesuré : 0,0 mm sur la branche). Endormi : le pied à l'appui est un point fixe de la branche, le corps avance, recule, repart. Tortue : la poussée vient de l'abaissée des nageoires, puis l'eau freine.

## Le comportement

Arbre de comportement de `KwFX_UNREAL`, avec faim, fatigue, peur et curiosité. Chaque comportement porte sa source ; quand aucune source ne le décrit pour l'espèce, il est marqué « repère » (s'abriter de la pluie et dormir la tête dans le dos pour le papangue, fuir pour l'endormi). L'animal réagit à la personne (approche, bruit), à l'heure, à la pluie et à l'orage (`KwFX_METEO`), et aux autres animaux (rival, partenaire, proie).

Le texte de la mission s'arrête au milieu de la phrase « L'animal réagit ». La suite a été comprise comme : à la personne, à l'heure, à la météo et aux autres animaux. À compléter si KWélafé avait écrit autre chose.

Dans le labo, la vie est accélérée (douze fois pour le papangue et l'endormi, quatre fois pour la tortue) pour qu'on voie tout en quelques minutes ; `?vie=1` rend le temps réel.

## S'en servir dans un jeu

```js
// kwelafe-fx-unreal.js puis kwelafe-fx-bestiaire.js, et les fiches (jeux/bestiaire-reunion/fiches.js)
const monde = KwFX_BESTIAIRE.monde({ THREE, hauteurSol: (x, z) => h, perches: [{ p: [x, y, z], axe: [1, 0, 0], rayon: .04 }], zone: { c: [0, 0], r: 40, h: 22 } });
const modele = await KwFX_BESTIAIRE.charger({ THREE, GLTFLoader, base: '../bestiaire-reunion/modeles/' }, 'papangue', 'male');
const oiseau = KwFX_BESTIAIRE.creer(modele, { monde, SkeletonUtils, graine: 3, position: [0, 12, 0] }); scene.add(oiseau.objet);
// à chaque image : monde.heure, monde.meteo = { pluie, vent, orage }, monde.visiteur = { p, v } ou null
monde.maj(dt, camera, hauteurDeLEcran);
oiseau.demander('chasse'); monde.bruit([x, y, z], 1);
```

Adresses du labo : `?animal=papangue|endormi|tortue-verte`, `&variante=`, `&q=0|1|2` (densité du décor), `&vie=1`. Pour les tests : `window.KwBestiaireLabo`.

## Silhouette

Note de `KwFX_OBJETS.comparer` contre trois photos de papangue sur ciel, pose et angle cherchés automatiquement (surface commune sur surface totale, très sévère pour des ailes fines) : 66, 54 et 49 sur 100. La superposition montre la même forme (V des ailes, main ouverte, tête petite), avec une aile du modèle un peu plus large que sur les photos. Ce n'est donc **pas** une preuve de fidélité : le jugement d'une personne qui connaît l'oiseau reste nécessaire. Mode « Silhouette » du labo fait pour cela. Endormi et tortue : pas de note, seulement contrôlés à l'œil contre les photos.

## Tests

- `node --test tests/kwfx-bestiaire.test.cjs` : fiches, sources, modèles, licences.
- `node tests/bestiaire-reunion-browser.cjs` : sept minutes de vie par animal, chasse, passe de proie, langue, nuit, bruit, mise en page en paysage, portrait et téléphone, aucune erreur. Captures dans `tests/captures-bestiaire/`.
- `python3 tests/directeur-animaux-browser.py <paquet>` : le labo dans le Directeur.

## À faire valider

Chaque fiche du labo a sa liste « À faire valider ». Relecteurs souhaités : SEOR pour le papangue, Nature Océan Indien pour l'endormi, Kélonia pour la tortue. L'école ne devrait pas s'en servir avant cette relecture.

## Limites

- Rien n'est mesuré sur tablette : ni la fluidité, ni la mémoire, ni la chaleur. Réglage prévu : densité du décor plus basse sur écran tactile, trois niveaux de détail.
- Le papangue ne marche pas au sol ; les pattes de l'oiseau posé sont tenues sur un perchoir seulement.
- Pas de cri ni de son.
- La femelle tortue ne pond pas encore dans le labo (les gestes « ramper » et « pondre » existent dans le modèle).
- Les décors sont inventés : pente des Hauts, jardin et lagon ne copient pas un lieu précis.
