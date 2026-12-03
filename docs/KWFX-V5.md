# KwFX v5 : les cinq grandes versions du 2 décembre 2026

KwFX passe de la v4.9 « Gardien » à la **v5.6 « Gouvèrnèr »** en cinq versions, chacune dans son propre fichier à côté de `kwelafe-fx.js`
(`public/jeux-3d/commun/`). Le cœur n'a reçu que quatre petits crochets ; tout le reste vit dans des modules qu'on peut charger, couper ou
remplacer sans toucher aux jeux.

| Version | Nom | Fichier | Charge | Ce que ça apporte |
|---|---|---|---|---|
| 5.2 | **Rendu** | `kwelafe-fx-rendu.js` | sur demande | étalonnage des couleurs, vignette, grain, aberration chromatique, ACES et ombres douces pour three.js |
| 5.3 | **Tourbillon** | `kwelafe-fx-champs.js` | sur demande | champs de force : vortex, attracteurs, souffles, turbulences, trous, obstacles, doigt qui repousse |
| 5.4 | **Sensation** | `kwelafe-fx-sensation.js` | **par défaut** | secousse à traumatisme, coup de zoom à ressort, ralenti, écrasement/étirement, retour haptique |
| 5.5 | **Mixaj** | `kwelafe-fx-mixage.js` | **par défaut** | compresseur + limiteur, réverbération, acoustique par lieu, ducking, panoramique, bus |
| 5.6 | **Gouvèrnèr** | `kwelafe-fx-gouverneur.js` | **par défaut** | six paliers de qualité qui s'adaptent seuls à l'appareil, `KwFX.sante()` |

Chargement :

- **Par défaut**, chaque `KwFX.init` charge Sensation, Mixaj et Gouvèrnèr (ils ne changent aucune API du jeu).
- `KwFX.init({ v5: true })` ou `KwFX.v5()` ou `?kwfx5=1` charge les cinq ; `?kwfx5=rendu,champs` ou `KwFX.v5(['rendu'])` en charge une partie.
- **Interrupteur général** : `KwFX.init({ v5: false })`, `?kwfx5=0` dans l'adresse, ou `localStorage.setItem('kwfx-v5', '0')`.
- Les EPUB (`support: 'epub'`) ne chargent rien tout seuls.

Un module se branche avec `KwFX.extension('nom', fx => { ... })` : appliqué à chaque `KwFX.init`, un échec ne gêne jamais le jeu.
Tous les gestes automatiques (`fx.evenement`, `fx.secousse`, `fx.pause`) sont des enveloppes que `liberer()` retire proprement.

## v5.2 « Rendu »

Jeux DOM (tous les jeux du site) :

```js
const r = fx.rendu2d({ cible: document.querySelector('#jeu'), etalonnage: 'pei', vignette: .25, grain: .05 });
r.etalonnage('soir', 1200);   // neutre, pei, soir, crepuscule, nuit, aube, volcan, lagon, aquarelle, cyclone
r.heure(17.5);                // l'étalonnage suit l'heure du jour
r.impact(.8);                 // aberration chromatique + vignette qui pulse
r.regler({ vignette: .4, grain: .03, aberration: 1 }); r.etat(); r.liberer();
```

Le jeu garde son propre `filter` (restitué par `liberer()`). Le voile de couleur est un calque `soft-light`, la vignette un dégradé radial,
le grain un bruit de 128 px animé par pas, l'aberration un filtre SVG (3 canaux décalés) seulement pendant l'impact. Erreur grave, pépite,
victoire et record déclenchent leur impact tout seuls (`auto: false` pour couper). « Réduire les animations » coupe tout.

Jeux three.js :

```js
const r3 = fx.rendu3d({ THREE, renderer, scene, camera, composer, etalonnage: 'pei', exposition: 1 });
r3.eclairer({ soleil: '#FFE2B0', ciel: '#9CC8FF', sol: '#6B4A2B', ombres: 2048 });   // 3 points + ombres douces
r3.maj(dt);                   // sans composer seulement (ACES du moteur) ; avec composer, la passe se glisse avant OutputPass
r3.impact(.8); r3.etalonnage('volcan', 800); r3.liberer();   // liberer remet l'état d'origine du renderer
```

Une seule passe plein écran calcule : aberration radiale, ACES, étalonnage, voile, vignette, grain.

## v5.3 « Tourbillon »

Les champs de force agissent sur **toutes** les particules, comme dans Niagara ou VFX Graph. Aucun coût tant qu'aucun champ n'existe.

```js
const ch = fx.champs();
ch.vortex(x, y, { force: 420, rayon: 220, sens: 1, aspire: 90, absorbe: 0 });
ch.attracteur(x, y, { force: 600, rayon: 260, absorbe: 14 });   ch.repulseur(x, y, { force: 800, rayon: 180 });
ch.souffle({ angle: 0, force: 260, zone: { x, y, l, h } });     ch.turbulence({ force: 220, echelle: .008 });
ch.trou(x, y, 24);   // avale ce qui passe : idéal pour envoyer des éclats vers un score
ch.obstacle({ x, y, l, h, rebond: .55 }); ch.obstacle({ cx, cy, r, rebond });   // collisions balayées : rien ne traverse, même vite
ch.souris(true, { mode: 'attire' | 'repousse' | 'tourne' });    // le doigt devient un champ
```

Chaque champ rend une poignée (`deplacer`, `regler`, `retirer`). 24 champs au plus (les plus anciens s'effacent). Cinq effets de base
s'ajoutent : `tornade`, `galaxie`, `nebuleuse`, `aurore`, `siphon`. Une couche peut ignorer les champs avec `sansChamps: true`.
Crochet dans le cœur : une ligne dans `Moteur.image`, après les forces propres à chaque émetteur.

## v5.4 « Sensation »

Le « game feel », automatique dès que le module est chargé :

```js
const s = fx.sensation();
s.secousse(.6); s.zoom(.5); s.arret(70); s.ralenti(.35, 450);
s.ecraser(element, { k: .35, axe: 'y' }); s.haptique('succes'); s.impact(.8, { x, y });
```

- Secousse **à traumatisme** (force = traumatisme², bruit lisse, rotation légère) à la place de l'ancienne secousse aléatoire.
- Zoom à **ressort** amorti (un seul petit dépassement, jamais de balancement).
- Utilise les propriétés CSS `translate`, `rotate` et `scale` : le jeu garde son `transform` ; repli sur `transform` si elles manquent.
- Haptique : vibration sur Android, interrupteur système invisible sur iOS 17.4+ (Apple Books peut l'ignorer).
- Respecte `secousses: false`, `reduireAnimations`, public « petit » (moitié moins fort). `liberer()` remet le jeu comme avant.

## v5.5 « Mixaj »

Tous les sons passent par une seule chaîne : bus (effets, ambiance, musique, interface) → réverbération en parallèle → compresseur → limiteur.
L'installation se fait en masquant `ctx.destination` sur le contexte audio de KwFX : **aucun des dix points de sortie existants n'a été modifié**.

```js
const mx = fx.mixage();
mx.piece('kaz' | 'grotte' | 'lagon' | 'foret' | 'plein-air' | 'cratere');   // le thème du jeu choisit l'acoustique
mx.duck(.5, { duree: 1100 });  mx.etouffer(true);  mx.panoramique(x);  mx.volume('musique', .5, 1.2);
mx.reverbe(false); mx.bus('effets'); mx.etat();
```

Ducking automatique sur pépite, niveau, victoire, record et combo ; étouffement sur pause ; panoramique d'après la position de l'événement.
Les sons de la sonothèque sont routés vers leur bus d'après leur catégorie (musique et ambiance d'un côté, bruitages de l'autre).
Aucune voix, comme dans tout KwFX.

## v5.6 « Gouvèrnèr »

Mesure chaque image (moyenne, pire 5 %, saccades), repère l'appareil (cœurs, mémoire, carte graphique, logiciel ou non, iPhone/iPad) et règle six paliers :

| Palier | Particules | Résolution | Bloom | Grain | Aberration | Réverbération |
|---|---|---|---|---|---|---|
| 5 | 100 % | 2× | oui | 100 % | 100 % | oui |
| 4 | 100 % | 2× | oui | 50 % | 100 % | oui |
| 3 | 80 % | 1,5× | oui | 0 | 50 % | oui |
| 2 | 60 % | 1,25× | non | 0 | 0 | non |
| 1 | 45 % | 1× | non | 0 | 0 | non |
| 0 | 30 % | 1× | non | 0 | 0 | non |

- On descend vite (pire 5 % au-dessus de 24 ms pendant 1,2 s), on remonte lentement (8 s calmes, jamais dans les 15 s après une baisse),
  trois baisses en une minute verrouillent le palier (l'appareil chauffe). Le meilleur palier tenu est retenu par jeu.
- Batterie sous 20 % et non branchée : palier 3 au plus.
- Le mode économie d'énergie d'iOS (30 images/s stables) n'est pas pris pour de la lenteur sur un appareil jugé correct.
- `g.facteur()` (0,3 à 1) : à multiplier dans le nombre de particules ou d'objets du **jeu** pour qu'il s'adapte lui aussi.
- Jeux three.js : `g.renderer(renderer)` ajoute appels de dessin et triangles ; `g.superRes(sr)` branche la super-résolution sur le palier.
- `?gouv=1` ouvre le tableau de bord (images/s, p95, palier). **`KwFX.sante()`** (dans le cœur) donne le bilan de tout le moteur.

## Tests

```
node outils/tester-kwfx5.mjs                          # 50 vérifications sur les cinq modules, three.js compris
node outils/tester-kwfx5.mjs --jeux --modules defaut  # tous les jeux comme en production (sensation, mixage, gouverneur)
node outils/tester-kwfx5.mjs --jeux --modules 1       # tous les jeux avec les cinq modules
node outils/tester-kwfx5.mjs --jeux --modules none    # référence : aucun module
```

Le banc a besoin de three.js : `npm i three` dans un dossier de travail puis `--three /chemin/node_modules/three`.
Les images par seconde viennent d'un Chrome sans carte graphique : elles servent à comparer, jamais à prédire un iPad.

## Ce qui n'est pas mesuré ici

Aucun test sur un vrai iPhone ou iPad : le gouverneur, la réverbération et le retour haptique doivent se vérifier sur appareil. Le seuil de
24 ms et le choix du palier de départ sont des valeurs de départ à ajuster d'après `KwFX.sante()` relevé sur de vrais appareils.

## v5.7 « Marine » (3 décembre 2026)

Fichier `kwelafe-fx-marine.js`, **sur demande seulement** : `KwFX.v5()` et `?kwfx5=1` ne le chargent pas, il se demande par son nom
(`KwFX.v5(['marine'])`, `?kwfx5=marine` ou une balise `<script>`). Il reprend le pack « KwFX Marine RC1 » (consolidation RC10.1) sans
remplacer une ligne du cœur ni changer un jeu existant.

```js
await KwFX.v5(['marine']);
const mer = fx.marine({ perf: 'auto' });   // auto, ultra, premium, balanced, battery, safe
mer.etape(dt, t);                           // météo + bateau + écume avancent d'un pas
mer.meteo.label; mer.bateau.roll; mer.hauteur(x, z, t); mer.champ(x, z, t, out8);
mer.perf.due(performance.now());            // cadenceur 30/60 FPS, remontée auto après huit fenêtres stables
mer.liberer();
```

Repris : houle de Gerstner, écume advectée, météo dynamique (six états), flottabilité du bateau, ciel volumétrique, orage, pluie, embruns,
contact coque/eau, endurance, combat, canne et moulinet, cinématique de prise, gestes multitouch, caméra à la première personne, audio.
Fonctions de dessin Canvas 2D : elles prennent le contexte du jeu en paramètre.

**Non repris** (ils lisent des variables globales du jeu) : `KwMarineGPU`, `KwOceanPerspective`, `KwLighting`, l'adaptateur multitouch et
l'interface mobile. Ils restent dans la page de référence `public/jeux-3d/marine-lab/` (non listée dans l'accueil des jeux).

**Statut** : WebGL2, Safari, Android, autonomie et endurance 30 min non certifiés, pas de passage en production avant essai sur iPhone et
iPad. Contrôle : `node scripts/test-kwfx-marine.mjs`.
