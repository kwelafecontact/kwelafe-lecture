# Labo « Plage » (29 décembre 2026)

Page `jeux/plage-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_PLAGE` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-plage.js`), option `plage` du Cœur, onglet « La plage » du Directeur d'effets, famille « Créer en 3D ». Aucun moteur modifié, aucun jeu branché.

## Ce qu'on peut faire
- « Nouvelle plage » tire une plage ; le même numéro (graine) redonne la même. De 1 à 24 personnes, heure, sable blanc ou noir, pluie, son.
- Mer calme, agitée ou forte : le sauveteur va changer le drapeau, siffle, et les baigneurs sortent.
- Toucher quelqu'un : chaleur, faim, fatigue, soleil pris, ce qu'il pense, et des boutons pour lui proposer une activité.

## Ce que font les gens
- Une place chacun : serviette, paréo, chilienne ou natte du pique-nique, avec ses affaires.
- S'allonger sur le dos ou le ventre, s'asseoir, lire, se crémer, bavarder, manger, jouer aux dominos ou aux raquettes, se promener au bord de l'eau, se baigner, nager la brasse ou le crawl, faire la planche, regarder les poissons au masque, s'abriter de la pluie. Une personne pagaie sur le lagon, une surveille depuis le poste.
- **Ce sont des règles écrites, pas un modèle de langage.** Seulement des adultes.

## S'en servir dans un jeu
```js
const plan = KwFX_PLAGE.tirer(42, { gens: 14, sable: 'blanc' });
const M = KwFX_PLAGE.creer({ plan, pnj: KwFX_PNJ, heure: 14 });
const V = await KwFX_PLAGE.monter({ THREE, GLTFLoader, MeshoptDecoder, scene, plage: M, sols, base: '../plage-labo/modeles/' });
plan.gens.forEach((g, i) => M.entrer(i, personnage(g), { nom: 'Priya' }));
M.regler({ mer: 'agitee', heure: 16, pluie: false });
M.sur = (quoi, detail) => {};   // frappe, sifflet, drapeau, pagaie…
// à chaque image : M.maj(dt); chaque personnage.maj(dt); V.maj(dt);
```
La vie de la plage marche seule, sans image (testée sous Node). `V.piece('parasol', { teinte, teinteB })` donne un objet seul. Les arbres se posent par la page, à partir de `plan.arbres` : on s'installe à leur ombre. `monter({ flore: false })` retire la patate à Durand et le manioc marron.

## Vrai, supposé
| Élément | Source | Repère ou estimé |
|---|---|---|
| Sable de corail, lagon peu profond, barrière au loin, filaos | Quatre photos de L'Ermitage et de La Saline, regardées, jamais copiées (`outils/plage-blender/references.json`) | Lieu imaginé, pentes et profondeurs |
| Poste de secours, mât, petit drapeau | Deux photos de Boucan Canot (Clémenceau Lauret) | Poste inventé ; dans la vie, il est à Boucan Canot, pas au bord d'un lagon |
| Chiliennes bleues, parasols | Photo de La Saline (mwanasimba, 2008) | Toutes les tailles |
| Pique-nique du dimanche, riz, cari, rougail | Guides et reportages | Objets et disposition |
| Drapeaux vert, jaune, rouge | Préfecture (2023) | L'office de tourisme de l'Ouest parle d'orange : les sources ne s'accordent pas |
| Ni feu, ni corail ramassé, ni poisson nourri | Réserve marine, décret du 21 février 2007 | |
| Poses, nage, pagaie, durées, besoins | | Calculés, aucune vidéo relevée |

Ce labo n'est pas une consigne de sécurité. Aucun lieu de ponte des tortues n'est donné.

## Fichiers
- Blender : `python3 outils/plage-blender/plage.py <dossier>` écrit `plage.blend` à côté du script et `plage-brut.glb` (41 objets), à alléger par `node outils/marche-blender/alleger.cjs <brut> jeux/plage-labo/modeles/plage.glb`.
- Arbres : `node outils/plage-blender/flore.cjs` reprend filao, cocotier et badamier de la flore de Papang ; à relancer si elle change.
- Sable : `KwFX_SOLS`. Vacoa et forêt du fond : `KwFX_RESERVE`. Personnes : `KwFX_PERSONNAGES`, `KwFX_GENERATEUR`, `KwFX_PNJ`. Sons repris des labos Mer et Véhicules et de Pirates des Mascareignes ; la balle est calculée.
- Page seule : `node outils/artefact-partie.cjs plage <dossier>`.
- Adresse : `?graine=`, `?gens=`, `?heure=`, `?mer=calme|agitee|forte`, `?sable=noir`, `?pluie=1`, `?vue=ensemble|eau|pique|poste|baigneur`, `?qualite=0|1|2`, `?pause=1`, `?chaine=0`.
- Tests : `tests/kwfx-plage.test.cjs`, `tests/plage-labo-browser.cjs` (quatre formats), `tests/directeur-plage-browser.py`.

## Pièges rencontrés
- Un modèle allégé range ses points en petits entiers : le recopier en nombres à virgule avant `applyMatrix4`, sinon tout ce qui dépasse un mètre est écrasé.
- La hauteur du bassin se lit après la pose, jamais dedans : à ce moment-là le squelette vient d'être remis à sa capture.
- Les feuilles des petites plantes cuites pour la ville sont des rectangles : de près, il faut un vrai modèle.
- Avec un éclairage d'environnement, `envMapIntensity` ne change plus rien : baisser le reflet dans le shader.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons non écoutés, non testé sur iPhone ni iPad. Environ 1,8 million de triangles en belle qualité avec 18 personnes. Pas de maillot de bain dans la garde-robe : shorts, débardeurs et tee-shirts. Les cheveux et les vêtements ne sont pas mouillés à l'image. Pas d'enfants. Non Stable.

Artefact privé « La plage » : slug `fe8cba4b-deac-48c0-9ceb-71d821c85820`, 121 fichiers, 21,9 Mo, créé le 29 décembre 2026 à 5 h 26, heure de Paris. À refaire après chaque changement du labo ; contrôle : `tests/artefact-plage-browser.cjs`.

## Mobilier de rue (29 décembre 2026)
La corbeille à chapeau et les arceaux à vélos viennent du labo « Rue péi » : `documentation/RUE-HAUTE-QUALITE.md`.
