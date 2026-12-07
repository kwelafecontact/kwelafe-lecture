# KwFX Cascade v1.0 « Cascade péi » (7 décembre 2026)

Module du cœur de KwFX : `commun/kwelafe-fx-cascade.js`. Savoir associé dans la mémoire d'iakwfx : `KwFX.iakwfx.savoirs.consulter('cascade')`.
Tests : `node outils/tester-cascade.mjs` (150, natifs : hydraulique, plans, géométrie, gameplay) et `node outils/tester-cascade-navigateur.mjs [dossier de captures]` (32, Chrome sans carte graphique, shaders compilés).
Démonstration jouable : `commun/cascade-demo.html` (glisser pour regarder, boutons lieu, météo, heure, qualité).

## Utilisation
```js
// script : kwelafe-fx-cascade.js (seul) ; THREE fourni par le jeu ; lumières fournies par le jeu (option lumiere:true pour une lumière de secours)
const plan = KwFX_CASCADE.planifier({ profil: 'voile', type: 'complexe', centre: {x:0, z:0}, cap: 0, niveauBas: 0, graine: 7, qualite: 'moyen', longueurLit: 70 });
const eau = KwFX_CASCADE.appliquer(THREE, scene, plan, { meteo: 'normal', heure: 10, metre: 1 });
eau.maj(dt, camera);        // dans la boucle EXISTANTE du jeu (jamais une seconde boucle)
eau.meteo('crue');          // 'sec' (étiage), 'normal', 'pluie', 'crue' : débit, trouble, couleur, brume
eau.heure(8);               // l'arc-en-ciel n'existe que si le soleil est entre 1° et 42°
eau.regler('faible');       // retire des brins au hasard (le plan reste le même)
eau.liberer();              // rend la mémoire GPU et retire le groupe
```
Profils : `voile` (grande chute en voile, vaste bassin), `langevin` (trois chutes sur une paroi, grand bassin bleu), `prisme` (chute courte sur des orgues basaltiques, bassin rond), `torrent` (cascadelles et vasques le long d'une rivière).
Types : `complexe` (chute + bassin + rivière amont et aval longue), `cascade` (rivière courte), `bassin` (petite chute et bassin), `riviere` (lit seul avec rapides, cascadelles et vasques). `cap` = direction de l'aval ; `niveauBas` = niveau de l'eau du bassin.

## Pour le gameplay (calculs purs, sans THREE)
```js
KwFX_CASCADE.profondeur(plan, x, z)   // mètres d'eau (0 hors de l'eau) : nage, noyade, pêche
KwFX_CASCADE.courant(plan, x, z)      // { vx, vz, vitesse } : l'eau emporte le joueur (le lit amont aussi coule vers la chute)
KwFX_CASCADE.creusement(plan, x, z)   // mètres à retirer du relief pour loger bassin, vasques et lit (toujours ≥ profondeur)
KwFX_CASCADE.niveauEau(plan, x, z)    // niveau de l'eau de l'aval au point : le relief suit la rivière
KwFX_CASCADE.volumeSon(plan, x, z, meteo)  // { volume 0..1, grave en Hz } : bruit blanc filtré, jamais de voix
KwFX_CASCADE.risqueCrue(pluieMm)      // 0 à 1
KwFX_CASCADE.ambiance(profil, meteo, heure)   // débit, trouble, baignade (faux en pluie et en crue), arcEnCiel
KwFX_CASCADE.hydraulique(hauteur, debit, largeur)  // épaisseur de nappe, vitesse au seuil, temps de chute, vitesse d'impact, portée du jet
KwFX_CASCADE.qualiteAuto(fps, 'moyen', memo)  // baisse vite (< 40 i/s), remonte après 3 mesures > 57
```
Exemple de relief : `y = niveauEau(plan,x,z) - 0.18 - creusement(plan,x,z)` (c'est ce que fait la démonstration).

## Ce que KwFX sait maintenant d'une cascade
1. Cinq éléments : chute (brins), bassin (impact, ondes, écume), rivière amont et aval (calme, rapide, cascadelle, vasque), paroi et rochers (ou orgues basaltiques), brume et embruns. Un appel de dessin par élément : 7 à 9 appels dans les captures.
2. Jet en parabole : portée = vitesse au seuil × temps de chute (déversoir à seuil épais, Q = 1,7 · b · H^1,5), hauteur ∝ s², portée ∝ s ; vitesse d'impact √(2 g h) (29,7 m/s pour 45 m), temps de chute √(2h/g).
3. Plusieurs paliers : le dernier tombe dans le bassin, chaque palier plus haut est reculé vers l'amont ; la paroi suit l'escalier (un mur derrière chaque chute, une marche entre deux).
4. Bassin : contour irrégulier, cuvette (profondeur au centre, clair au bord), impact vers l'amont, ondes et écume autour de l'impact, teinte de Fresnel pour le ciel ; le relief du jeu se creuse du même contour.
5. Rivière : méandres, largeur variable, trois régimes (calme, rapide, cascadelle), vasques après les marches, l'eau ne remonte jamais ; le courant dépend du régime.
6. Météo de l'eau : étiage 0,45, normal 1, pluie 1,7, crue 3,6 fois le débit ; trouble ; crue rousse ; baignade interdite en pluie et en crue ; brume et gouttes proportionnelles.
7. Arc-en-ciel : anneau face à la caméra, opposé au soleil, seulement avec soleil entre 1° et 42°, brume et pas en crue.
8. Qualité : faible / moyen / élevé (brins, gouttes, rochers, anneaux de contour, segments) ; `regler` retire des brins au hasard, jamais un côté entier.
9. Reproductible : même graine, même cascade.
10. Sources et pièges : `KwFX_CASCADE.savoir` (La Réunion Tourisme, Visorando, HAL Université de La Réunion, Roblox, forum three.js).

## Preuves du 7 déc. 2026
- 150 tests natifs, 32 tests Chrome (aucune erreur WebGL, shaders compilés, régler / météo / libérer propres), 76 tests de la forêt dense et 18 du sol toujours verts.
- Captures paysage et portrait : `outils/mesures/cascade/` (Chrome sans carte graphique, SwiftShader) : voile, Langevin, Bassin la Paix, Takamaka, voile en crue, voile à l'étiage.
- Aucun chevauchement dans la démonstration, en paysage et en portrait.

## Limites (à lire avant de dire « terminé »)
- **Pas mesuré sur iPhone ni iPad** : les images par seconde des captures sont du rendu logiciel, sans valeur pour le téléphone. À mesurer avec le banc d'essai.
- **Valeurs de jeu, pas mesures** : hauteur, largeur et débit des profils sont inspirés des lieux (Voile de la Mariée, Langevin, Bassin la Paix, Takamaka), pas relevés. Hauteurs annoncées par ailleurs (Trou de Fer 720 m, une seule source touristique ; La Blanche 640 m, deux sources concordantes) : à recouper avant un livre.
- **Eau rousse en crue** : observation courante, non sourcée ici ; à recouper avant de l'affirmer dans un livre.
- Roche simplifiée (grille et blocs en facettes) : pas la roche réelle des sites ; formes à comparer côte à côte avec des photos avant tout livre.
- Pas de reflets exacts, pas d'ombres sur l'eau, pas d'éclaboussures sur les rochers, pas de simulation de fluide.
- Pas encore branché dans un jeu : seule la page de démonstration l'utilise.
## Prochains savoirs à ranger ici
Reflets plans (ciel et paroi), éclaboussures sur les rochers, gué et passerelle, pêche en rivière, marmites de géant, son d'eau relié à la sonothèque, branchement dans Canyoning Trou de Fer, Pêche de rivière et le décor des jeux de randonnée.


## Jeux en canvas 2D (ajout du 7 déc. 2026)

Le module sert aussi aux jeux dessinés en 2D, sans Three.js :

- `KwFX_CASCADE.dessiner2D(ctx, {x, y, w, h, profil, meteo, heure, t, graine, qualite, sens})` : une chute sur la zone donnée (nappe, brins qui suivent la parabole du jet, brume et embruns au pied, arc-en-ciel si le soleil est entre 1° et 42° et hors crue). La largeur de nappe, la vitesse des brins et l'écart du jet viennent de l'hydraulique du profil et de la météo.
- `KwFX_CASCADE.dessinerRiviere2D(ctx, {x, y, w, h, profil, meteo, t, regime, vers, graine, qualite})` : reflets qui défilent le long du courant (0 calme, 1 rapide, 2 cascadelle avec écume).
- Rien n'est aléatoire au dessin : même graine et même temps donnent la même image. Les deux fonctions renvoient des mesures (brins, vitesse, écart, arc-en-ciel) utilisées par les tests.
- Nouveau profil `troudefer` (canyon étroit, quatre sauts ; valeurs de jeu).

Branchements : `canyoning-trou-de-fer/index.html` (chute décorative et eau du corridor, qualité adaptative avec `qualiteAuto`, repli sur l'ancien dessin si le module manque) et `peche-riviere/decor.js` (habille la chute du jeu avec la même géométrie, profil selon le poste, météo lue sur celle du jeu).

Preuves : `node outils/tester-cascade.mjs` (208 tests) et `node outils/tester-cascade-jeux.mjs <dossier>` (16 tests Chrome, captures paysage et portrait des deux jeux).
