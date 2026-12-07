# KwFX Forêt dense v1.0 « Forêt éponge » (7 décembre 2026)

Module du cœur de KwFX : `commun/kwelafe-fx-foret-dense.js`. Savoir associé dans la mémoire d'iakwfx : `KwFX.iakwfx.savoirs.consulter('foret-dense')`.
Tests : `node outils/tester-foret-dense.mjs` (115, natifs, dont la géométrie de chaque forme, le budget de triangles et le pied des arbres) et `node outils/tester-foret-dense-navigateur.mjs [dossier de captures]` (10, Chrome sans carte graphique).
Démonstration jouable : `commun/foret-dense-demo.html` (glisser pour regarder, boutons profil, météo, qualité).

## Utilisation
```js
// scripts : kwelafe-fx-flore-biblio.js, kwelafe-fx-flore-monde.js (recommandés), kwelafe-fx-foret-dense.js ; THREE fourni par le jeu
const plan = KwFX_FORET_DENSE.planifier({ profil: 'bebour', largeur: 120, profondeur: 120, graine: 7, qualite: 'moyen',
                                          hauteurSol: (x, z) => relief(x, z), sentier: [{x:-50,z:0},{x:0,z:10},{x:50,z:0}], eviter: [{x:12,z:3,r:4}] });
const foret = KwFX_FORET_DENSE.appliquer(THREE, scene, plan, { metre: 1, meteo: 'brume', heure: 11 });
foret.maj(dt, camera);            // dans la boucle EXISTANTE du jeu (jamais une seconde boucle)
foret.regler('faible');           // retire des plantes au hasard (le plan reste le même)
foret.liberer();                  // rend la brume, le fond et la mémoire GPU
KwFX_FORET_DENSE.qualiteAuto(fps, 'moyen', memo)   // { qualite, raison } : baisse vite (< 40 i/s), remonte après 3 mesures > 57
KwFX_FORET_DENSE.lumiereAuSol(plan, x, z)          // 0,06 à 1 : sert au gameplay (plantes, ambiance)
KwFX_FORET_DENSE.ambiance(profil, meteo, heure)    // couleurs, brume, lumière ; `sousBois` = teinte conseillée pour le sol du jeu
```
Profils : `bebour` (forêt éponge à fanjans et bois de couleurs des Hauts), `belouve` (tamarinaie), `basse` (grands natte et palmistes). Météos : `sec`, `brume`, `pluie`.

## Ce que KwFX sait maintenant d'une forêt tropicale dense
1. Quatre étages : canopée (12 à 22 m), sous-canopée (5 à 12 m), fanjans et arbustes (2 à 5 m), fougères du sol. Le plus nombreux est le sol, le moins nombreux le toit.
2. Percées : un bruit lent ouvre des trous dans le toit ; le sous-bois s'y densifie et les rayons de lumière s'y posent.
3. Sentier dégagé : le toit reste, mais ni tronc, ni arbuste, ni sous-canopée sur le chemin.
4. Humidité : brume exponentielle (pluie > brume > soleil), vert froid, troncs moussus, poussières en suspension, vent dans le shader (coupé en qualité faible).
5. Budget : un appel de dessin par forme et par teinte (12 à 18 appels dans les captures), 4 500 plantes et environ 420 000 triangles en qualité moyenne (test : moins de 450 000), plafond de 15 000 plantes en élevé.
6. Herbes et fleurs (7 déc.) : formes `herbe` (Poa, Festuca), `jonc` (Machaerina iridifolia) et `fleurie` (arbustes à fleurs à cinq pétales : foulsapate marron orange à rouge, mahot blanc à rose pâle). Elles sont en petit nombre parce que, avant la colonisation, les formations d'herbe indigène étaient rares et surtout en altitude : le sol est surtout fait de fougères. Aucune plante introduite. Pas de fleur herbacée au sol dont la couleur soit documentée : les fleurs sont donc portées par des arbustes. Les couleurs de l'herbe et du jonc sont des choix de lecture non vérifiés.
7. Couleurs (7 déc.) : chaque espèce a sa teinte de feuillage (table `FEUILLAGES` : tamarin des Hauts olive doré, fanjan émeraude, bois de couleurs bleuté, agarista très sombre, bois blanc citron, fougères du sol vert vif), plus un petit glissement jaune/bleu d'un arbre à l'autre. Appuyées sur des descriptions écrites quand il y en a (tamarin des Hauts au feuillage bleuté et petit tamarin vert-gris selon le Département ; mahots vert foncé, vert-roussâtre ou vert rougeâtre selon l'espèce ; agarista coriace et discolore, CBN Mascarin) ; pour bois blanc, grand natte, bois de couleurs et fanjan aucune description de couleur trouvée : choix de lecture à comparer à des photos. La planche des formes (`planche-foret-dense.mjs`) utilise maintenant ces teintes par espèce. Test : au moins 12 teintes, aucune paire trop proche, grand écart de clarté.
8. Plantes redessinées (7 déc., 2e version) : fanjan à tronc mince et sombre et couronne de frondes bipinnées arquées ; tamarin des Hauts à branches maîtresses et gerbes de phyllodes arqués, placé dans les trouées ; arbres à feuilles larges en grappes de feuilles ; palmistes, latanier, fougères du sol. Tout sort d'un atlas de 4 textures fabriqué par le code (fronde, phyllodes, feuilles, écorce). `node outils/planche-foret-dense.mjs` produit une planche de toutes les formes de près.
9. Reproductible : même graine, même forêt.
10. Le pied des arbres (v1.1, 7 déc.) : sur certains grands arbres (couronne en parasol, colonne ou dôme, 5 m et plus, jamais sur les palmes, fanjans ni arbustes), des racines-contreforts apparentes (6 à 7 racines qui sortent du tronc et s'enfoncent dans le sol), une couronne de 2 à 3 fougères autour du pied et parfois une liane qui s'enroule sur le fût (deux brins, grappes de feuilles, un brin qui pend). Environ une racine pour quatre grands arbres, une liane pour six, des fougères au pied pour trois. Nouvelles formes `racines` et `liane` (164 et 194 triangles), espèces `racines-pied` et `liane-pied` (jamais dans un profil : posées par `planifier`, strate `pied`, comptée dans `parStrate.pied`). Hasard à part et ajout APRÈS le mélange : les arbres déjà placés ne bougent pas d'un centimètre. Hors sentier, hors zones à éviter, fougères au pied suivant le relief ; les racines et lianes s'enfoncent un peu (10 %) sous le pied de leur arbre pour ne pas flotter. Les racines ne bougent pas au vent. Coût mesuré en qualité moyenne : environ +12 % de triangles (477 000 contre 428 000) et 2 appels de dessin de plus ; le test de budget passe de 450 000 à 480 000.
10. Sources et pièges : `KwFX_FORET_DENSE.savoir` (Parc national, Département, forums three.js, etc.).

## Preuves du 7 déc. 2026
- 91 tests natifs, 10 tests Chrome (aucune erreur WebGL, régler/libérer propres), 18 tests du sol toujours verts.
- Captures paysage et portrait : `outils/mesures/foret-dense/` (Chrome sans carte graphique, SwiftShader).
- Aucun chevauchement dans la démo, en paysage et en portrait.

## Limites (à lire avant de dire « terminé »)
- **Pas mesuré sur iPhone ni iPad** : les 10 images/s des captures sont du rendu logiciel, sans valeur pour le téléphone. À mesurer avec le banc d'essai.
- **Formes fidèles à la description, pas à des photos** : les photos de référence trouvées s'affichent pour toi mais je ne peux pas les regarder, donc le dessin suit les descriptions botaniques. À comparer côte à côte avant tout livre.
- Pas d'ombres portées ni d'occlusion ambiante, pas d'imposteurs pour le lointain : une tuile fait environ 120 m.
- Les rayons sont faux (plans additifs), placés dans les percées.
- Le côté du vent et l'altitude du profil sont des règles simples, pas une carte des arbres réels.
- Branché dans Paille-en-queue (7 déc. 2026) via `KwFX_FORET_DENSE.suiveur`, voir la section « Forêt qui suit le joueur ».
## Prochains savoirs à ranger ici
Mousses sur troncs, lianes sur les arbres de sous-bois (les lianes sont faites depuis le 7 déc. pour les grands arbres), imposteurs lointains, sol mouillé sous la pluie, ruisseau (fait le 7 déc. : voir `KWFX-CASCADE.md`, type `riviere`) et fougères de rive, faune de sous-bois (tec-tec, tuit-tuit), sons de forêt humide.


## Forêt fixe autour du joueur (`suiveur`)
Correction du 7 déc. 2026 : la première version recentrait une seule tuile sous l'oiseau, ce qui donnait des touffes qui apparaissaient puis disparaissaient. Maintenant la forêt est **fixe dans le monde** : une grille de cases (190 m de forêt à l'échelle `metre`), chacune construite une fois et gardée tant que le joueur reste à moins de `rayon + 1,2` cases.
- `KwFX_FORET_DENSE.suiveur(THREE, scene, {metre, tuile, rayon, proche, densiteLoin, qualite, solKm, altitudeM, altMin, altMax, graine})` renvoie `{maj(dt,camera,x,z), regler(q), couvre(x,z), stats(), liberer()}`.
- Les cases manquantes sont construites une par une (une toutes les 0,22 s, la plus proche d'abord) : pas de saccade, et deux cases d'avance au moins devant un oiseau qui vole.
- Même case, même graine : même forêt à chaque retour. Cases lointaines à densité réduite (0,5). Pousse depuis le sol en 0,9 s à l'apparition.
- Profil selon l'altitude de la case (basse < 900 m, Bébour < 1450 m, Bélouve au-dessus) ; rien hors 30 à 1850 m ni dans la mer. `couvre(x,z)` sert au jeu à retirer ses arbres génériques.
- Paille-en-queue : `?foret=0` coupe la forêt. Copie du module dans `paille-en-queue/lib/commun/` (`?v=3`).
- Limites : coût GPU plus élevé (jusqu'à 13 cases, appels de rendu à mesurer sur iPhone/iPad) ; la limite d'une case ne suit pas l'altitude exacte (la lisière de forêt est en escalier de 1 km).

## Dans le cœur de KwFX (7 déc. 2026)
`kwelafe-fx.js` expose `fx.foretDense()` (comme `fx.sol()`) : `planifier`, `appliquer`, `suiveur`, `qualiteAuto`, `ambiance`, `profilPourAltitude`, `PROFILS`, `QUALITES` et `savoir`. Le module `kwelafe-fx-foret-dense.js` se charge après `kwelafe-fx.js` ; il se range seul dans `KwFX.iakwfx.savoirs` (sujet `foret-dense`). Test : `node outils/tester-foret-dense.mjs`.

## Falaises intérieures seulement (`masqueFalaisesInterieures`, 7 déc. 2026)
Dans Paille-en-queue la forêt dense ne couvre plus toute l'île : seulement les parois raides des cirques, loin de la mer. `KwFX_FORET_DENSE.masqueFalaisesInterieures(solKm, {demiX, demiZ, maille, penteMin:0.7, altMin:0.5, coteMin:5})` renvoie `(x,z) -> vrai/faux` (+ `.fraction`, `.coteDe`, `.pente`) : pente du relief, altitude minimale, et distance à la côte calculée une fois (transformée de distance 3-4). Passé au `suiveur` via l'option `masque` : les cases sans paroi ne sont pas construites, les plantes hors masque sont retirées, et `couvre(x,z)` ne retire les arbres génériques du jeu que sur les parois. Limite : « intérieur » = à plus de 5 km de la mer, un rempart côtier raide n'est pas couvert ; les seuils de pente (0,7) et de distance (5 km) viennent de mesures sur le relief du jeu, à ajuster à l'œil.
