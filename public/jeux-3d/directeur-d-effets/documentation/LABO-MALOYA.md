# Labo « Maloya » (28 décembre 2026)

Page `jeux/maloya-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix, ni minuteur), module `KwFX_MALOYA` 2.4 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-maloya.js`), option `maloya` du Cœur, onglet « Maloya » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché.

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
`KwFX_PERSONNAGES` gagne `P.danser(f)` : une pose du corps entier donnée de l'extérieur, avec la place des pieds et la rotation du bassin. `KwFX_GENERATEUR` 1.2 : la jupe s'ouvre, prend du retard et suit la main (rien ne change sans danse).

## Version 2 (28 décembre 2026, soir)
KWélafé : « la danse n'est pas correcte ainsi que les mouvements ». La version 1 partait de films de foule : pieds trop écartés, corps entier qui balançait, mains en l'air, pas de battement du bassin. Tout est refait d'après deux leçons filmées par des Réunionnais. Le moteur des pieds suit maintenant une partition (`cycle`, `appuis`) : piler, frotter, écraser, lever le talon, rester un pied devant l'autre. `KwFX_PERSONNAGES` 1.10 : `pieds.l.talon` lève le talon (rien ne change sans lui).
Règle : pour une danse ou un geste, chercher d'abord une leçon filmée par quelqu'un du pays, de face et de profil, et mesurer les durées, avant de calculer.

## D'où vient chaque chose
| Élément | Source | À valider |
|---|---|---|
| Pa dé baz : pieds presque joints, mains sur les hanches, hanche qui sort, buste et tête calmes | Leçon « Danse en ligne no 1 », Maloya Dann Kor (YouTube) | Amplitude |
| Pilé, bros koko, krazé roulé, razé pilé : pieds, bassin, bras, tour de fin de pas | Leçon d'Axel Sautron, professeur diplômé d'État en musique traditionnelle (YouTube), de face et de profil | Écriture des noms (sous-titres automatiques), amplitude |
| Un temps : 0,56 s ; bassin d'avant en arrière à chaque temps ; brosse coco en deux temps ; roulé en quatre | Mesuré image par image sur la leçon d'Axel Sautron | |
| Genoux pliés, petits pas serrés | Atelier d'Amélie Laik, La Manufacture CDCN, 2024 (YouTube) | |
| Jupe qui tourne, main à la tête, bras levés | Film INA de 1998 ; les pieds suivent le pas de base | Enchaînement |
| Face à face, aucun contact | Texte de l'INA ; les pieds pilent | Trajet |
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

## Version 2.2 : des tours plus lents (29 décembre 2026)

Signalé par KWélafé : les danseuses tournaient trop vite. Un tour dure maintenant 2,8 secondes à 107 battues par minute (1,1 s pour la jupe qui tourne et 1,7 s pour la fin d'un pas avant), avec un départ et une arrivée doux, 3,1 radians par seconde au plus. Les pas qui finissent par un tour durent 12 battues au lieu de 8, et la jupe qui tourne revient deux fois moins souvent. À cette vitesse la jupe s'ouvre moins toute seule, ce sont surtout les mains qui l'écartent. Le film de 1998 montre un tour plus vif : le ralenti est le choix de KWélafé.

## Version 2.1 : des mouvements fluides (28 décembre 2026)
Signalé par KWélafé. Mesuré os par os à 60 images par seconde, avant puis après :
- au changement de pas, une main sautait d'environ 60 cm en une image (d'un appui « hanche » à un appui « épaule »). Une main peut maintenant avoir plusieurs places pesées (`melange`, `KwFX_PERSONNAGES` 1.11) et voyage de l'une à l'autre ; le fondu dure 1,7 battue et supporte un nouveau changement en route ;
- un pied parti en retard sautait à mi-chemin, un autre se retournait pendant un tour : corrigé ; le tour dure 3 battues, avec un départ et une arrivée doux ;
- bras du krazé roulé et du razé pilé : départs brusques remplacés par un va-et-vient continu ;
- la danse suit le temps de l'image et se recale doucement sur l'horloge du son, qui avance par paquets ;
- les musiciens bougent à chaque image (une sur deux avant) ;
- la kaz du fond est fondue en un morceau par matière (`fondre`), les bêtes figées de sa kour ne sont plus dessinées, et les musiciens prennent la version légère sur tablette et téléphone.

## Limites
Mesuré dans Chromium (rendu logiciel) seulement : fluidité non mesurée sur un vrai appareil, sons non écoutés, non testé sur iPhone ni iPad. Mouvements calculés, pas capturés. En version légère, la jupe a peu de points et son ourlet est plus anguleux. La jupe ne heurte pas celle de la voisine : on tient seulement les danseurs écartés. Pas de chanteur (règle : aucune voix), pas d'enfants. Non Stable.

## Version 2.3 : la jupe est une vraie étoffe (29 décembre 2026)

Demande de KWélafé : un mouvement de robe plus réaliste pendant le tour, d'après des vidéos. L'ancienne jupe était dessinée par une formule (un cône qui s'ouvre). Elle est maintenant calculée point par point.

- **Regardé image par image** : une danseuse au Tremblet (YouTube, izovKuLaIlI) pour la jupe de maloya ; une vidéo de danseuses (YouTube, t5se4UjN71k) pour la physique d'une jupe large seulement, pas pour la danse. Rien n'est copié. Vu : l'ourlet part en retard, dépasse le corps à l'arrêt puis revient ; les plis rayonnent depuis la main ; le volant traîne ; tenue d'une seule main, la jupe pend de l'autre côté.
- **Calcul** (`KwFX_MALOYA.etoffe`, sans image, essayé sous Node) : 56 colonnes de 14 points ; poids, air, longueur du tissu, plis ronds, biais, jambes, hanches, sol, mains. 110 petits pas par seconde.
- **Dessin** (`KwFX_GENERATEUR`) : chaque point cousu lit sa place dans la nappe par des courbes douces et garde ses fronces ; l'ombre suit. `fiche.jambes = true` garde les jambes dessinées sous la jupe.
- **Mesuré** (une minute, trois danseuses, Chromium) : aucun point sous le sol, aucun nombre invalide, 0,9 ms de calcul par jupe et par image sur la machine d'essai. Fluidité sur iPad : non mesurée.
- **Estimé** : ampleur de l'ourlet (3,30 m), poids et frottement de l'air, endroit où la main tient le tissu.
- **Limites** : le tissu ne se heurte pas à lui-même, deux plis peuvent se croiser ; il ne touche ni les bras ni une autre danseuse ; le motif s'élargit un peu vers le bas.
