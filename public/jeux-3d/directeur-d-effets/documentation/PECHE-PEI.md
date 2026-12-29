# La pêche péi (29 décembre 2026)

Labo `jeux/peche-labo/` (outil, pas un jeu : ni score, ni récompense, ni voix), troisième onglet du labo « La mer » du Directeur d'effets (`#merPeche`). Né de l'archive « MAJ Claude » de KWélafé : ses règles sont gardées, son dessin vectoriel en coupe est remplacé par la vraie mer du labo.

## Ce qu'on y fait
Glisser sur l'eau pour viser, relâcher pour lancer, attendre la touche, ferrer, mouliner sans casser le fil, prendre à l'épuisette, regarder le poisson, le relâcher. Vues « La barque » et « Sous l'eau », qui changent seules tant qu'on n'y touche pas. Clavier : espace pour agir, M pour mouliner.

## Fichiers
- `peche-regles.js` : règles en mètres, calcul pur, testé sous Node.
- `peche3d.js` : la scène. L'eau, la lumière, le sable et les poissons viennent de `jeux/mer-labo/labo.js`, qui exporte maintenant ce qu'il faut (`PLUS`, `GESTE`, `banc`, `f.tenu`, `f.vers`) sans rien changer à sa propre page.
- La barque et les deux pêcheurs : `KwFX_VEHICULES` (`kano`) et `KwFX_OCCUPANTS`, modules non modifiés. Les mains se posent par `p.suivre`, qui retouche `p.pose` et rend `false`.
- Canne, moulinet, épuisette, plomb et hameçon faits dans Blender : `outils/peche-blender/materiel.py`, `materiel.blend`. Formes courantes regardées sur des photos du commerce, sans marque ni copie. Tailles : repères.
- Six bruitages repris du jeu « Pêche de rivière ».
- Page seule : `node outils/artefact-partie.cjs peche <dossier>`.

## La loi
La pêche en bateau est interdite dans les lagons de La Réunion et dans la réserve de Sainte-Rose ; la Réserve marine a ses règles. L'archive ouvrait sur « Lagon, Canot » : la scène est donc au large de la barrière, et la page renvoie au guide de la Direction de la mer sud océan Indien (2024) : https://www.dm.sud-ocean-indien.developpement-durable.gouv.fr/IMG/pdf/guide_peche_de_loisir-vf_2024_pdf_1__cle169944.pdf
Ne jamais remettre la barque dans le lagon.

## Repères et limites
- Tensions, durées, forces et appétit des poissons : repères de jeu.
- Fond à 6 m pour voir la barque et les poissons ensemble.
- Espèces : capucin à bande jaune, capucin barberin, carangue bleue, croissant queue jaune. Bonite, dorade coryphène et thon attendent un modèle du Bestiaire ; kayak, vedette et pêche du bord ne sont pas repris.
- Mesuré dans Chromium (rendu logiciel) seulement ; fluidité non mesurée ; sons non écoutés ; non testé sur iPhone ni iPad.

Tests : `tests/peche-pei.test.cjs`, `tests/peche-pei-browser.cjs`.
