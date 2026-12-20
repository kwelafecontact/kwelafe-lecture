# KwFX Effets (7 décembre 2026)

Statut : non Stable, calcul vérifié sous node, rendu vérifié dans Chromium en rendu logiciel seulement, **rien mesuré sur iPhone ou iPad**. Aucun moteur modifié : un module `jeux/paille-en-queue/lib/commun/kwelafe-fx-effets.js` (`KwFX_EFFETS`), ajouté au socle du Cœur (`kwelafe-fx-coeur.js`) et copié dans chaque jeu par `outils/synchroniser-coeur.cjs`, un labo `jeux/kwfx-effets-labo/` pour le voir et le mesurer sur l'appareil, et un savoir « effets : faisceaux, cascades, volcans, explosions » rangé dans `KwFX_SAVOIRS` pour iakwfx.

Demande de KWélafé : apprendre à KwFX les compétences de quatre tutoriels VFX de Roblox Creator Docs.

## Sources

- laser-traps-with-beams : faisceau entre deux attaches, collision à part (un Beam n'en a pas).
- create-waterfalls : trois couches de vitesses différentes (parallaxe), éclaboussures, eau blanche, mousse, brume, arc-en-ciel.
- create-volcanoes : braises, éclaboussures de lave, ondulations, coulée en faisceaux, panache de fumée, lumières locales, bloom, correction de couleur.
- use-particles-for-explosions : un seul éclat « Emit » de 100 étincelles, durée de vie courte, frottement fort.

Seules les techniques et les ordres de grandeur sont repris. Aucune texture, aucun code et aucun fichier de Roblox n'est copié (aucun `rbxassetid`) : stries, étincelles et lueurs sont fabriquées par code.

## Ce qui est implémenté

| Brique | API | Tiré du tutoriel |
|---|---|---|
| Séquences | `sequence`, `valeur`, `couleur` | ColorSequence / NumberSequence : taille, transparence et couleur évoluent avec l'âge |
| Émetteur | `emetteur({vie, vitesse, angle, frottement, acceleration, debit, taille, transparence, couleur, lumiere, etirement, puissance, graine})`, `emettre(n)`, `qualite(q)` | ParticleEmitter, `Emit(n)`, Drag, SpreadAngle, Acceleration, LightEmission, Squash |
| Faisceau | `faisceau({a, b, largeur0, largeur1, courbe0, courbe1, segments, motif, vitesseTexture})`, `touche({x,y,r})` | Beam : Bézier, largeurs, TextureSpeed ; collision calculée (point le plus proche du tracé) |
| Lueur | `lueur(ctx, x, y, rayon, couleur, intensite)` | PointLight |
| Scènes prêtes | `laser`, `cascade`, `volcan`, `explosion` | valeurs numériques des tutoriels (vérifiées par les tests) |
| Lumière | `reglagesLumiere('volcan')` | lumières locales, bloom (0,75 / 80 / 0,85), correction de couleur, pour three.js ou le fond d'un jeu |

## Choix Kwélafé, et ce qui diffère des tutoriels

- Un laser **ne tue jamais** (le tutoriel met la santé à 0) : `verifier()` renvoie un événement doux « touche », au plus une fois par 0,8 s, avec quelques étincelles. Le jeu décide (retour au dernier point). Aucun minuteur ni pression.
- Les unités de Roblox sont des « studs » : `echelle` les convertit en pixels (4 par défaut). Un monde Roblox est bien plus grand qu'un écran : la fumée du volcan est réduite à 30 % et la coulée à 60 %, l'explosion a une `puissance` de 4 sur la vitesse, et les particules lumineuses reçoivent un halo ×2,6 à la place du bloom. Les valeurs de base du tutoriel restent lisibles dans les objets.
- La coulée du volcan n'est pas un Beam rayé : c'est un corps fluide dessiné par `dessinerLave` (bords qui ondulent avec un bruit lissé, front plus large, cœur incandescent, plaques de croûte qui glissent, bulles). Les traits parallèles du premier essai ne ressemblaient pas à de la lave (retour de KWélafé, 7 déc. 2026).
- Les ondulations du volcan sont plus petites et moins opaques que dans le tutoriel : l'addition de lumière brûlait le cratère à l'écran.
- Le tutoriel mélange millisecondes et secondes (brume, arc-en-ciel) : tout est en secondes ici.
- Les animations ignorent « réduire les animations » (demande de KWélafé du 7 déc. 2026). `qualite(0)` coupe tout et vide aussi les particules déjà vivantes.

## Mode d'emploi

```js
const v = KwFX_EFFETS.volcan({ x: 400, y: 300, echelle: 3 }); v.prechauffer(8);   // fumée lente déjà en place
// dans la boucle EXISTANTE du jeu (jamais de seconde requestAnimationFrame) :
v.maj(dt); v.dessiner(ctx);
const e = KwFX_EFFETS.explosion({ x, y }); e.declencher(x, y);                     // un éclat de 100 étincelles
const l = KwFX_EFFETS.laser({ a, b }); if (l.verifier({ x, y, r: 8 }, dt)) /* touche : réponse douce */;
v.qualite(0.5);                                                                    // qualité adaptative
```

## Limites connues

- Rendu 2D canvas seulement. Pas de version three.js (le module donne les réglages de lumière, pas un rendu 3D).
- Un léger quadrillage fin reste visible entre les segments des faisceaux à stries (anticrénelage des bords).
- Pas de flipbooks (les éclaboussures de lave du tutoriel utilisent des planches 8×8) : remplacés par des particules rondes.
- Pas branché dans un jeu pour l'instant : il est chargé par le Cœur et visible dans le labo. Le brancher dans Coulée de lave, Volcan en alerte, Trou de Fer (cascade) et les jeux de défense se fera jeu par jeu.
- iakwfx reçoit le savoir, mais « effets » n'est pas encore compté dans les dix compétences de `iakwfx/regles.js` : l'ajouter ferait baisser le score des jeux qui ne s'en servent pas encore.
- Non mesuré sur iPhone ou iPad : ouvrir le labo sur l'appareil, bouton « Copier le rapport ».

## Tests

`tests/kwfx-effets.test.cjs` (14 tests : séquences, graine, frottement, débit, qualité, collision, laser doux, valeurs des quatre tutoriels, dessin sans valeur invalide, savoir, absence de ressource Roblox) ; `tests/kwfx-effets-labo-browser.py` (4 effets en paysage et en portrait, aucun chevauchement, qualité coupée).

- **Relief et branches (7 déc. 2026, 16 h)** : `E.relief({x,y,largeur,hauteur})` dessine un cône éclairé par la gauche (flancs, crêtes, cailloux, bouche du cratère), mis en cache hors écran. `E.volcan` construit un arbre de coulées (`S.coulees` : tronc, deux branches, trois rameaux) qui descendent la pente, se séparent et se resserrent, et avancent vite, comme une coulée naturelle (6 à 9 s par coulée). `S.relancer()` fait repartir les coulées du cratère (bouton « Éruption » du labo). La pente est générée, pas un vrai modèle de terrain de La Réunion.
- **Cascade et laser améliorés (7 déc. 2026, 17 h)** : la cascade est une nappe d'eau lisse en trois épaisseurs (plus de marches), avec des filets qui glissent à deux vitesses, un bourrelet à la lèvre et un bassin d'impact (écume, ronds qui s'élargissent). Le laser a un halo doux, un cœur blanc qui vacille, des grains d’énergie qui courent vite (environ 3 allers-retours par seconde), deux bornes, un crépitement continu et, au contact, un anneau et un éclat plus vif (toujours sans mort, un contact doux par 0,8 s). Le décor du labo (falaise, bassin) est propre au labo.
- **Brume d’impact (7 déc. 2026, 17 h)** : là où la chute touche le bassin, de grosses bouffées douces naissent, montent, s’élargissent et se dissipent devant la chute. Elles disparaissent à la qualité « Coupé ».
- **Bras de la cascade (7 déc. 2026, 18 h)** : `E.cascade` détache de chaque côté des bras d’eau (`S.bras` : Bras-droit, Bras-gauche, deux bras plus bas, et un bras fin qui se sépare des deux bras du haut). Chaque bras part de côté puis la pesanteur le ramène le long du flanc jusqu’au bassin, avec une écume à l’arrivée. `E.cascade({ bras: false })` les supprime. Les bras sont des chemins générés, pas calculés sur une vraie roche.
- **Brume fine et bras issus de la chute (7 déc. 2026, 18 h 30)** : la brume d’impact est faite d’un voile large très léger et de nombreux petits filaments qui montent à des vitesses différentes. Les bras naissent maintenant au cœur de la chute, aussi larges qu’elle, avec un fondu à l’entrée, puis s’écartent et s’affinent : ils font corps avec elle au lieu de s’y accrocher.
- **Dans le directeur d’effets (7 déc. 2026, 18 h 45)** : le labo est une section « Effets 2D » du Directeur d’effets KwFX (`KwFX/legacy/kwfx-studio/directeur-d-effets-kwelafe.html`, cadre intégré, lien plein écran, extraits de code) et une carte de l’espace de production (`studio-pro.js`), plus un lien dans `kit.html`. Seule la copie `KwFX/legacy/kwfx-studio/` (celle du kit) a été modifiée : `legacy/kwfx-studio/` reste intacte, donc les deux copies diffèrent désormais. Test : `tests/directeur-effets-labo-browser.py`.

- **Cascade, rivière et bassin réalistes (16 déc. 2026, v1.1)** : après lecture des guides d'Unreal Engine (principes seulement, rien de copié) : la cascade est découpée en trois parties, l'eau d'amont qui accélère vers la lèvre (`S.amont`, `E.riviere`), la chute avec trois rochers qui la déchirent, puis l'impact et le bassin (`S.pool`, `E.bassin` : dégradé de profondeur, zone aérée sous la chute, caustiques, ronds, écume portée vers la sortie, rochers de bordure) et la rivière de sortie (`S.aval`). La rivière a trois épaisseurs, berges mousseuses, cinq filets de courant plus rapides au milieu, vagues stationnaires dans les rapides, rochers avec sillage. Options : `amont`, `aval`, `bassin` (false coupe), `sortie` ('droite'|'gauche'), `debit` (0 à 2, `S.regler({ debit })`). Les formes sont des repères visuels, pas une simulation de fluide. Tests : `tests/kwfx-effets.test.cjs` (24). Mesuré dans Chromium (rendu logiciel, 57 à 60 i/s), non testé sur iPhone/iPad. Letchi Express (gelé) n'a pas été touché.
- **Cascade : raccord des quatre parties (16 déc. 2026, soir)** : la rivière d'amont arrive du fond, se courbe et s'élargit jusqu'à la largeur de la chute (tangente verticale à la lèvre, plus de lentille posée dessus : `sansBourrelet`) ; le bassin est dessiné d'abord et la rivière de sortie par-dessus, avec un fondu long à son début, une largeur de départ égale à celle du bassin et aucun rocher dans la zone de raccord (`fonduLong`, `rochersDe`). Le labo donne un peu plus de place au haut de la chute. Mesuré dans Chromium, non testé sur iPhone/iPad.

## Rivière procédurale (16 décembre 2026)
`E.riviereProc({ x, y, largeur, hauteur, graine, sinuosite, cailloux, debit })` : un chemin qui serpente tiré d'une graine (trois sinusoïdes, plus large vers le spectateur), une eau en trois profondeurs, des cailloux posés par le code **dans l'eau** (plus gros et plus nombreux près des rives, sillage d'écume, anneau mouillé) et **autour** (amas, pierres isolées, galets de grève, gravier, touffes d'herbe). Les pierres des rives sont refusées si elles touchent l'eau ou se chevauchent. `regler({ debit, sinuosite, cailloux, graine })`, `generer(graine)`, `stats()`. Même graine, même rivière. Onglet « Rivière » du labo et du Directeur (curseurs, « Nouvelle rivière »). Les largeurs des cailloux et les tons sont des repères d'artiste, pas des mesures. Test : `tests/kwfx-effets.test.cjs`. Non Stable, mesuré dans Chromium seulement, non testé sur iPhone/iPad.

Réalisme de la rivière (16 déc. 2026, lot 2) : galets du fond vus à travers l'eau peu profonde (teintés, translucides), pierres ombrées (dégradé, grain, arête mouillée sombre), rive de terre mouillée, taches de lumière sur l'herbe, fleurs sauvages, anneaux d'écume qui se resserrent contre l'amont de chaque pierre et sillage en V vers l'aval (animés, coupés en qualité très basse). Jugé à l'œil sur captures, aucune mesure de fidélité. Non Stable, non testé sur iPhone/iPad.

Rivière, lot 3 (16 déc. 2026) : ombre des berges sur l'eau (trois bandes sombres décroissantes le long de chaque rive, découpées à la forme de l'eau), reflet du ciel qui éclaircit l'eau, éclats de lumière qui glissent avec le courant. Coupés en qualité très basse. Jugé à l'œil sur captures. Non Stable, non testé sur iPhone/iPad.
