# KwFX Vitre : l'écran est une vitre (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium (rendu logiciel) seulement. **Non testé sur iPhone ni iPad.** Aucun chiffre de fluidité. Aucun jeu ne s'en sert encore.

Idée de KWélafé (21 décembre 2026) : pousser l'immersion en faisant agir le jeu sur l'écran lui-même. Des gouttes sur l'écran quand il pleut, de la cendre ou de la fumée, la vitre qui se brise, la lave qui fissure l'écran.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-vitre.js` (`KwFX_VITRE` 1.0), option `vitre` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo `jeux/kwfx-vitre-labo/` (outil, pas un jeu) et labo « Vitre de l'écran » du Directeur d'effets (famille Effets).

L'écran est traité comme une vitre posée entre le joueur et l'île. Ce qui touche la vitre s'y dépose, y coule, s'y accumule et déforme l'image du jeu derrière elle :

- **Pluie.** Chaque goutte est une petite loupe : on y voit le décor retourné et plus large. Les petites perles restent, les grosses coulent, serpentent, s'arrêtent et repartent, ramassent les perles qu'elles croisent et laissent une traînée qui sèche. Le vent couche les coulées.
- **Buée.** La vitre s'embue (brouillard des Hauts), l'image derrière devient floue et laiteuse. Les coulées et le doigt la percent, elle se reforme lentement.
- **Cendre.** Des flocons passent, certains se collent, le dépôt s'épaissit en voile. La pluie le lave, le doigt l'emporte en laissant un bourrelet.
- **Vitre fêlée.** Une toile de fêlures part du point de choc. Chaque éclat décale un peu l'image, le verre est pilé au centre. `V.reparer()` l'efface.
- **Fissure de lave.** Un réseau de fentes de retrait (comme les orgues de basalte) s'étend depuis un point, cœur jaune, bords rouges, croûte sombre, air qui tremble, braises. `V.refroidir()` : la lave fige en cordon de basalte.
- **Chaleur et fumée.** L'air tremble, un voile de fumée passe.

Le doigt essuie la vitre (glisser). C'est une mécanique possible : essuyer la cendre pour voir, percer la buée pour trouver un oiseau.

## Version 1.1 (24 décembre 2026) : la boue

`V.boue(force, { x, y })` pose une éclaboussure de boue sur l'écran, qui coule puis s'efface ; `V.boueRestante()` dit combien il en reste. Dessinée sur un calque 2D au-dessus de la vitre. Premier usage : `jeux/tournee-pei/`. Les copies du module dans les autres jeux restent en 1.0, et la fiche de la mémoire d'iakwfx ne parle pas encore de la boue.

## Mode d'emploi

```html
<script src="kwelafe-fx-coeur.js" data-kw-socle data-kw-options="vitre"></script>
```

```js
const V = KwFX_VITRE.creer({ dans: zoneDuJeu, source: canvasDuJeu });   // calque posé juste au-dessus du canvas, sous l'interface
V.pluie(0.6, { vent: 0.3 });     // 0 à 1 ; vent de -1 (gauche) à 1 (droite)
V.buee(0.2);  V.cendre(0.8);  V.fumee(0.3);  V.chaleur(0.4);
V.meteo(M);                      // ou : la vitre suit une simulation KwFX_METEO (pluie, vent, brume)
V.fissurer({ type: 'lave', x: 0.5, y: 0.6, force: 0.8 });   // 'verre' pour une fêlure ; x et y en parts de l'écran
V.refroidir(6);                  // la lave fige en 6 secondes ; V.reparer(1.2) efface une fêlure
V.sur('essuie', e => { });       // aussi 'fissure' (étapes : début, fin, froide, réparée) et 'propre'
V.mesurer();                     // { eau, buee, cendre } de 0 à 1 ; V.mesurer(true) mesure tout de suite
// dans la boucle du jeu, juste après le dessin :
V.rendre();
```

Autres commandes : `V.depot(k)` et `V.embuer(k)` (poser tout de suite de la cendre ou de la buée), `V.arroser(n)`, `V.essuyer(x, y, rayon)`, `V.nettoyer()`, `V.avancer(secondes)`, `V.pause()`, `V.source(canvas)`, `V.etat()`, `V.liberer()`. Options de `creer` : `profil` (`bas`, `moyen`, `haut`, sinon choisi d'après l'appareil), `essuyer: false`, `toucher`, `doigt` (rayon), `zIndex`, `refraction`, `teinte`, `graine`.

Coupe-circuit : `?vitre=0`. Profil forcé : `?vitre=bas`, `moyen` ou `haut`. Sans WebGL2, `creer()` rend un objet inerte et le jeu continue.

### L'image du jeu

- Jeu en canvas 2D : rien à faire, le canvas se lit à tout moment.
- Jeu three.js (canvas WebGL) : appeler `V.rendre()` **juste après** `renderer.render()` (ou `R.rendre()` de KwFX Chaîne), dans la même image. Sinon l'image lue est vide. Autre solution : créer le rendu avec `preserveDrawingBuffer: true` (documentation three.js consultée par Context7).
- Jeu fait d'éléments de page (pas de canvas) : il n'y a ni loupe ni flou, seulement le dépôt, les reflets et les fissures.

## Règles (inscrites dans la mémoire d'iakwfx)

1. Un effet d'écran a toujours une cause dans le monde du jeu : la météo, le volcan, un choc. Jamais en récompense gratuite.
2. Le calque passe juste au-dessus de l'image du jeu et **sous l'interface**. Aucun bouton, aucun texte couvert. Vérifier par captures, en paysage et en portrait.
3. Une seule météo par jeu : `V.meteo(M)` suit `KwFX_METEO`. Ne pas régler la pluie de la vitre à la main en plus.
4. Petits de 3 à 6 ans : ni fêlure ni fissure (ils peuvent croire l'écran cassé). Pluie et buée douces seulement.
5. Couper l'essuyage (`essuyer: false`) si le glisser sert déjà à autre chose dans le jeu.
6. Pas de son dans le module. Le jeu joue ses bruitages (sonothèque du Directeur ou ElevenLabs, jamais de voix) sur les événements `essuie` et `fissure`.
7. Le calque ne prend jamais les touchers et ne lit pas le réglage « Réduire les animations ».

## Comment c'est fait

Un calque WebGL2 autonome (pas de three.js). La simulation des gouttes tourne en JavaScript (impacts, coulées avec arrêts et reprises, fusion, absorption des perles, flocons, braises, passage du doigt) ; elle est pure et testée sans navigateur. Elle dépose ses tampons dans une texture d'état (traînées, perles, buée, cendre) que la carte graphique fait vieillir. L'image du jeu est copiée dans une texture à chaque image ; le dessin final la relit déformée par la pente de l'eau (loupe), floutée sous la buée, décalée par les éclats de verre, et y ajoute les reflets, l'ombre des gouttes, la cendre, la fumée et la lave. La géométrie des fissures (toile du verre, réseau de retrait de la lave) est calculée une fois, rejouable avec la même graine.

Trois profils : léger (résolution de l'écran × 1, 46 coulées), moyen (× 1,5, 90 coulées), beau (× 2, 140 coulées, dispersion des couleurs dans les gouttes). Le profil est choisi d'après l'appareil. Quand la vitre est propre et que rien n'est demandé, le calque s'arrête seul.

## Sources

Principes seulement, aucun code repris : une goutte sur une vitre est une lentille qui montre une image retournée et plus large de ce qui est derrière elle ; une coulée ramasse les gouttes qu'elle croise, grossit, accélère, s'arrête et repart ; les coulées percent la buée, qui se reforme lentement (démonstrations publiques d'effets de pluie sur vitre, effets de lentille des moteurs de jeu : gouttes statiques, coulées, couche mouillée). Lecture d'un canvas WebGL : documentation three.js consultée par Context7 le 21 décembre 2026. Fentes de retrait de la lave : repère (forme des orgues de basalte), pas une simulation thermique.

## Ce qui est mesuré

Chromium, rendu logiciel (SwiftShader), deux cœurs :

- `tests/kwfx-vitre.test.cjs` (9 tests sans navigateur) : géométrie des fêlures et de la lave, simulation des gouttes, du vent, de la cendre et du doigt, choix du profil, repli inerte, option du Cœur, fiche de savoir.
- `tests/kwfx-vitre-labo-browser.cjs` (37 contrôles, paysage 1180 × 720 et portrait 390 × 844, captures dans `tests/captures-vitre/`) : calque au-dessus de l'image et sous les commandes, aucun chevauchement des 18 commandes, gouttes dessinées, buée de 67 % à 48 % après six passages du doigt, cendre de 60 % à 46 %, fêlure puis réparation, lave qui avance, rougeoie puis fige, calque au repos quand la vitre est propre, `?vitre=0`, décor 3D (kaz et chaîne de rendu).
- `tests/directeur-vitre-browser.py` : le labo dans le Directeur d'effets (page du dépôt et copie de Studio).
- Temps du calque relevé dans le labo : environ 5 ms par image à 850 × 720 en rendu logiciel. Ce n'est pas un chiffre d'iPad.

Le réalisme est jugé à l'œil sur captures, pas mesuré.

## Limites

- Non testé sur iPhone ni iPad : tenue, chaleur et batterie inconnues. Le profil « beau » double la résolution du calque.
- Ce module ne met pas KwFX au niveau des grands moteurs. C'est un effet d'écran soigné, dans ce que le web mobile permet.
- Pas de son (à brancher depuis le jeu).
- Une seule fissure à la fois. Les éclats de verre ne tombent pas. Pas encore d'embruns salés, de givre ni de pétales.
- La loupe ne montre que ce qui est à l'image (pas de reflet de ce qui est hors champ).
- Sur le décor 3D du labo, le rendu logiciel ne donne que quelques images par seconde : le mouvement n'a été vu fluide que sur le tableau peint.
- Aucun jeu branché. Premiers candidats : Cyclone alerte (avec `V.meteo(M)`) et Volkan la pété (cendre, chaleur, lave).
