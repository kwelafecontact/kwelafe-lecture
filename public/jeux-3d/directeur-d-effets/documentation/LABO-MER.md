# Labo « La mer » : surface et fond (24 décembre 2026)

Page `jeux/mer-labo/` (outil, pas un jeu : ni score, ni récompense, ni voix). Elle complète « Mer et houle » (surface au large) et les labos du lagon.

## Ce qu'elle montre
- La surface vue de dessus, à fleur d'eau (ligne d'eau) et par en dessous (cercle du ciel, miroir).
- Les taches de lumière et les rayons, calculés à partir des mêmes vagues.
- Un fond de sable qui se soulève au passage des poissons ou au toucher, dérive, retombe, fait un tas qui s'éboule. Le volume de sable est conservé.
- Capucins qui fouillent, carangues, un banc de petits poissons, poissons volants qui planent.
- Le paille-en-queue patrouille, reste sur place, plonge, remonte et flotte avec sa prise.
- Son ombre (et celle des poissons volants) suit le soleil : elle se calcule au point de la surface visé par le soleil, et sur le sable après réfraction. La vraie ombre d'un oiseau sur une eau claire est plus pâle : elle est renforcée ici pour se voir.

## Fichiers
- Module `KwFX_FONDMARIN` (`jeux/paille-en-queue/lib/commun/kwelafe-fx-fondmarin.js`) : sable et vagues, calcul pur.
- Poisson volant fait dans Blender : `outils/mer-blender/volant.py` et `volant.blend`, d'après la description de la clé FAO (aucune photo copiée).
- Autres poissons pris au labo du lagon, oiseau pris au Bestiaire.
- Page seule pour un artefact : `node outils/mer-blender/paquet.cjs <dossier>`.
- Réglages d'adresse : `?qualite=0|1|2`, `?pause=1`, `?vue=sous|fond|fleur|ciel|oiseau`.

## Sources
- Plongées de moins de 2 m à Aldabra ; proies relevées là : poissons volants, demi-becs, capucins (petit échantillon) : Fayet et coll. 2023, https://link.springer.com/article/10.1007/s00442-023-05459-x
- Pêche d'une quinzaine à une vingtaine de mètres de haut : fiche faune-reunion.fr (août 2025).

## Repères et limites
- Arrangé : fond à 6 m (au large l'eau est profonde), oiseau qui vole plus bas, espèces du lagon reprises en pleine mer.
- Vagues, lumière, chute du sable, nage et vol plané sont des calculs simplifiés.
- Son après un toucher (bouton « Écouter ») : ambiance de surface et ambiance sous l'eau en boucle (fondu selon la profondeur), plongeon, poisson, sable. Bruitages fabriqués avec ElevenLabs pour ce labo (25 déc. 2026), volume ajusté, mesurés et pas écoutés.
- Test : `tests/mer-labo-son-browser.py`.
- Mesuré dans Chromium (rendu logiciel) seulement ; fluidité non mesurée ; non testé sur iPhone ni iPad.

## La pêche (29 décembre 2026)
`labo.js` sert aussi au labo « La pêche péi » (`jeux/peche-labo/`, `documentation/PECHE-PEI.md`) : après un changement de `labo.js`, rejouer `tests/peche-pei-browser.cjs --vite`.
