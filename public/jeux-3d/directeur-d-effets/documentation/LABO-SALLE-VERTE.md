# Labo « Salle verte » (29 décembre 2026)

Page `jeux/salle-verte-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_SALLE_VERTE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-salle-verte.js`), option `salle-verte` du Cœur, onglet « Salle verte » du Directeur d'effets, famille « Créer en 3D ». Aucun moteur modifié, aucun jeu branché.

## Ce qu'on peut faire
- Cinq salles : baptême, mariage, lontan, kabar, bal tamoul. Longueur réglable, cinq couleurs de fête, jour ou soir.
- Suivre la construction en onze étapes, avec le moment où chacune se fait (plusieurs jours avant, la veille au soir, le matin même).
- Éclater la salle, enlever le toit, les murs ou la fête.
- Toucher une pièce, dans la salle ou dans la liste : elle s'ouvre de près, avec sa quantité, son rôle et ce qui prouve sa forme. « Où est-elle dans la salle ? » efface les autres.

## S'en servir dans un jeu
```js
const P = KwFX_SALLE_VERTE.plan('bapteme', { travees: 4, couleur: 'bleu' });   // calcul pur
const V = await KwFX_SALLE_VERTE.monter({ THREE, GLTFLoader, scene, base: '../salle-verte-labo/modeles/', qualite: 1 });
V.poser(P); V.montrer(11); V.maj(secondes);
```
Pour un jeu de construction, tout est déjà dans le plan : `P.pieces[n]` a sa sorte `k`, son étape `e`, sa place `p`, sa rotation `q`, son échelle `s` ; `P.peut(n, posees)` dit si la pièce peut se poser (toutes les étapes d'avant sont finies). Il reste à écrire le geste du joueur.

## Vrai, supposé
| Élément | Source | Repère ou estimé |
|---|---|---|
| Panneaux tressés, arche, toit de choka et bambou avec bâche bleue, papier découpé, fleurs, table et bancs | Cinq photos d'Aure-dzil (Wikimedia Commons, CC BY-SA 3.0), regardées, jamais copiées | Pas du tressage, motif du papier |
| Aucun clou, liens végétaux, mât de choka | Kissa-Kossa, Gilbert Guichard | Le nœud exact |
| Quatre piliers, premier poteau au nord-est | Gilbert Guichard (extraits lus, page inaccessible le 29 déc. 2026) | |
| Ordre et jours du travail, terre battue, lampe à pétrole puis guirlande, poteaux habillés de vert | Réunion Saveurs | |
| Poteaux de filao, fougères arborescentes, arums, lys, roses | nanafigue (Flickr) | |
| Salle du bal tamoul : sagou, tresses pendues | Inventaire du patrimoine culturel immatériel, Mondes francophones | Tout son aspect : aucune photo. Aucun objet de prière montré |
| Dimensions, nombre de palmes, écart des perches, billots des bancs, outils | | Repères |

Sagou : à La Réunion ce mot désigne un cycas (*Cycas thouarsii*), pas le palmier du même nom.

## Fichiers
- Blender : `python3 outils/salle-verte-blender/salle_verte.py <dossier>` écrit le `.blend` à côté du script et `salle-verte.glb` (43 pièces, 2,8 Mo), à copier dans `jeux/salle-verte-labo/modeles/`. Textures fabriquées par le script, aucune photo.
- Le tressage est une vraie géométrie : chaque foliole passe deux fois dessus, deux fois dessous, et le jour passe par les trous.
- Trois niveaux de palme : `palme` (ordinateur), `palme-m` (tablette), `palme-l` (appareil modeste).
- Page seule : `node outils/artefact-partie.cjs salleverte <dossier>`.
- Adresse : `?salle=`, `?travees=`, `?couleur=`, `?t=0..11`, `?eclate=0..1`, `?soir=1`, `?vue=ensemble|entree|dedans|plafond|tressage|noeud`, `?piece=`, `?qualite=0|1|2`, `?pause=1`, `?cour=0`.
- Tests : `tests/kwfx-salle-verte.test.cjs`, `tests/salle-verte-labo-browser.cjs` (quatre formats), `tests/directeur-salle-verte-browser.py`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, non testé sur iPhone ni iPad. La plus grande salle demande 1,8 million de triangles en qualité tablette. L'ombre des feuilles ne suit pas le vent. Pas de personnages. Non Stable.
