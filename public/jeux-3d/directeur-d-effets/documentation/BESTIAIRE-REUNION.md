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
- Papangue : 117 os (épaule, coude, poignet, une rémige par os, queue en éventail, doigts et griffes), 16 gestes, plumage peint plume par plume. Endormi : 50 os (doigts en pince, queue enroulable, yeux indépendants, langue), 6 gestes. Tortue : 24 os, 12 gestes.
- Trois niveaux de détail dans le même fichier. Papangue : 14 976, 4 870 et 1 690 triangles. Poids : 0,6 à 2 Mo par fichier.
- **Mesures contre nombre d'or** : le nombre d'or a servi de point de départ, puis les mesures de baguage ont pris le dessus (tarse 8,5 et 8,9 cm, aile pliée, masses).
- **Aucune photo n'est une texture.** Tout est peint par le script. Les photos ont servi à observer ; auteurs, licences et liens dans `references.json` (visibles dans le labo). Les photos du busard de Madagascar n'ont servi que pour la forme des ailes.

## Les mouvements

Relevés et sources dans `mouvements.json`. Battement du papangue : 3,19 par seconde par le calcul de Pennycuick, 3,2 relevé image par image sur une espèce voisine (busard des roseaux, le dire). Pieds tenus par cinématique inverse (écart mesuré : 0,0 mm sur la branche). Endormi : le pied à l'appui est un point fixe de la branche, le corps avance, recule, repart. Tortue : la poussée vient de l'abaissée des nageoires, puis l'eau freine.

## La marche au sol du papangue (version 1.1)

Le plan de conservation de 2011 (SEOR) dit qu'il prend aussi de petites proies à la marche. Dans le labo il choisit une clairière, s'y pose, avance à petits pas, s'arrête, regarde, plaque la proie de la patte et la mange. Chaque pied à l'appui est un point fixe du sol ; le corps attend le pied resté derrière et suit la pente. Écart mesuré : 2 mm au plus sur douze marches. Foulée de 17 cm à 0,42 m/s, calculée par la similitude dynamique d'Alexander (1976) : la vitesse est un repère, aucune vidéo du papangue à pied n'a été trouvée ; l'allure a été observée sur des photos d'autres busards.

## La nuit de la ponte (version 1.1)

Bouton « Pondre sur la plage », ou `?animal=tortue-verte&decor=plage&etape=montee|cavite|puits|oeufs|rebouche|camoufle|retour`. Sept étapes : la montée (les deux nageoires avant ensemble, cinq poussées puis un arrêt pour respirer), la cavité, le puits creusé par les nageoires arrière, cent œufs par deux ou trois, le rebouchage, le camouflage, le retour. Le sable se creuse et garde la trace. « Voir dans le nid » ouvre le sol pour montrer le puits et les œufs. Si quelqu'un approche avant la ponte, elle repart sans pondre. En vrai la ponte dure environ une heure et demie (DORIS) ; ici environ sept minutes, avec moins de gestes.

Sources des chiffres : Ciccione et Bourjea 2006 (Saint-Leu : 100 œufs en moyenne, 53 jours d'incubation en été, plus de 80 en hiver), Al Kindi et al. 2003 (puits de 46 cm sur 21,7 cm), Jackson et Prange 1979 (elle ne respire pas en rampant). Repères : durée de chaque étape, longueur d'une poussée. La nageoire plantée glisse de 1,4 cm au plus en ligne droite, de 4,5 cm au plus pendant le demi-tour. La plage est inventée.

## Les sons (version 1.1)

Dix-neuf bruitages ElevenLabs, gardés dans `outils/bestiaire-sons/` et rangés dans un seul fichier par `node outils/bestiaire-sons/ranger.cjs` (`jeux/bestiaire-reunion/sons/`). Cris, alarme, ailes et pas du papangue, langue et souffle de l'endormi, souffle, reptation, sable, œufs et broutage de la tortue, quatre ambiances. Le son part d'un toucher (« Mettre le son »). `KwFX_BESTIAIRE.sons({ base, monde, ambiance })` les branche dans un jeu. Les cris du papangue sont **fabriqués** : leur hauteur et leur durée ont été réglées sur des mesures d'enregistrements de la SEOR, aucun enregistrement n'est recopié. Niveaux mesurés, **pas écoutés**.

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
- `node tests/bestiaire-reunion-browser.cjs` : sept minutes de vie par animal, chasse, passe de proie, langue, marche au sol, ponte complète, dérangement, coupe, signal sonore, nuit, bruit, mise en page en paysage, portrait et téléphone, aucune erreur. Captures dans `tests/captures-bestiaire/`.
- `python3 tests/directeur-animaux-browser.py <paquet>` : le labo dans le Directeur.

## Ce qui n'est pas encore sûr

Chaque fiche du labo porte sa liste « Ce qui n'est pas encore sûr », et chaque valeur dit si elle est une source, un repère ou un calcul.

## Limites

- Rien n'est mesuré sur tablette : ni la fluidité, ni la mémoire, ni la chaleur. Réglage prévu : densité du décor plus basse sur écran tactile, trois niveaux de détail.
- Le papangue marche seulement dans une clairière ouverte.
- Les sons sont fabriqués et n'ont pas été écoutés par une personne.
- L'éclosion des petites tortues n'est pas montrée.
- Les décors sont inventés : pente des Hauts, jardin et lagon ne copient pas un lieu précis.
