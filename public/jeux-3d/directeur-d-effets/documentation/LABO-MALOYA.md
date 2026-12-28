# Labo « Maloya » (28 décembre 2026)

Page `jeux/maloya-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_MALOYA` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-maloya.js`), option `maloya` du Cœur, onglet « Maloya » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché.

Demande de KWélafé : une scène de danse de maloya, en partant de pas traditionnels observés sur des vidéos publiques.

## Ce qu'on peut faire
Choisir un pas ou laisser les danseurs choisir, régler la vitesse (60 à 140 battues par minute), ralentir, montrer les appuis des pieds, changer le nombre de danseurs et de gens autour, passer du soir au plein jour, écouter la musique, un instrument seul ou le faire taire.

## S'en servir dans un jeu
```js
const plan = KwFX_MALOYA.tirer(42, { danseurs: 4, autour: 8 });
const d = KwFX_MALOYA.danseur(personnage, plan.danseurs[0]);   // personnage de KwFX_PERSONNAGES, jupe_longue conseillée
const m = KwFX_MALOYA.jouer(autre, 'kayamb');                  // rouler, kayamb, piker, sati, bob, autour
b += dt * tempo / 60;                                          // la battue : une seule horloge pour tous
d.maj(dt, b, tempo); personnage.maj(dt); d.jupe(); m.maj(b); autre.maj(dt);
KwFX_MALOYA.coups(b0, b1);                                     // les coups à jouer
```
`KwFX_PERSONNAGES` 1.9 gagne `P.danser(f)` : une pose du corps entier donnée de l'extérieur, avec la place des pieds et la rotation du bassin. `KwFX_GENERATEUR` 1.2 : la jupe s'ouvre, prend du retard et suit la main (rien ne change sans danse).

## D'où vient chaque chose
| Élément | Source | À valider |
|---|---|---|
| Pieds nus à plat, genoux pliés, aucun contact | Film INA de 1998 et texte de l'INA | |
| Tour de jupe en une seconde environ, main à la tête, bras levés, bras ouverts | Film INA de 1998, regardé image par image | Amplitudes, durées, enchaînement |
| « Pat' atèr » | Texte de l'INA (« de pat atèr ») | Les autres noms sont des descriptions, pas des noms traditionnels |
| Face à face | Texte de l'INA | Trajet |
| Petits pas | | Reconstruit sans image nette |
| Roulèr 70 × 44 cm, joueur à califourchon | ethnomusicscape.de | Support et cales |
| Kayamb 50 × 40 × 3 cm | reunionweb.org | |
| Pikèr, sati, bobre, baguettes | | Tailles au nombre d'or |
| Rythme ternaire | ethnomusicscape.de | Les motifs de chaque instrument |

Les films ont été regardés, jamais copiés : aucune image, aucun son, aucune chorégraphie de troupe n'est repris. Le servis kabaré n'est pas représenté.

Sons : ceux de la sonothèque (roulèr, kayamb, bobre) ; pikèr et sati sont des sons de bois et de baguette joués plus aigus. Aucun son nouveau.

Mouvements de base : ACCAD (CC BY 3.0) et 100STYLE (CC BY 4.0), à créditer.

## Fichiers
- Blender : `outils/maloya-blender/maloya.py`, `maloya.blend`, `jeux/maloya-labo/modeles/maloya.glb`.
- Page seule : `node outils/artefact-partie.cjs maloya <dossier>`.
- Adresse : `?graine=`, `?danseurs=`, `?autour=`, `?tempo=`, `?pas=`, `?jour=1`, `?vue=ensemble|danseuse|danseur|musiciens|rouler|pieds`, `?qualite=0|1|2`, `?pause=1`.
- Tests : `tests/kwfx-maloya.test.cjs`, `tests/maloya-labo-browser.cjs`.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons non écoutés, non testé sur iPhone ni iPad. Mouvements calculés, pas capturés. En version légère, la jupe a peu de points et son ourlet est plus anguleux. La jupe ne heurte pas celle de la voisine : on tient seulement les danseurs écartés. Pas de chanteur (règle : aucune voix), pas d'enfants. Non Stable.
