# KwFX 5.8 « Fizyon » + V7.6 (KwUnreal Bridge RC5.2) : fusion du 5 décembre 2026

## Principe
Le noyau déployé sur le site (`commun/kwelafe-fx.js`, KwFX 5.8) est plus récent que celui du ZIP V7.6 (5.7) : il contient 1 958 lignes de plus. Il n'a donc PAS été remplacé. Tout ce que V7.6 apporte a été ajouté à côté, sans toucher aux jeux, aux sauvegardes ni à la boucle de rendu de chaque jeu.

## Ce qui a changé
- `commun/kwfx-unified.js` : façade 7.6, surensemble strict de la 7.5 (mêmes 4 entrées + createSession, scène, entités, caméra, ressources, pipeline GPU, direction artistique, matériaux, textures procédurales, KwUnreal, terrain, procédural, 2D, 3D, hybride).
- `commun/kwfx-v76/native/` : moteur natif, GPU WebGL2, sessions, scène, art, matériaux (modules navigateur du ZIP).
- `commun/kwfx-v76/KwFX/` : unreal, procedural, terrain, universal, render2d, render3d, hybrid, gameplay, knowledge, living-life, performance, premium-render, production, runtime, library, pei (code, atlas, icônes).
- `commun/kwfx-moteur/iakwfx/` : `director.js` ajouté, `mecaniques.js` étendu (toutes les anciennes lignes conservées).
- `commun/kwfx-v76/kw76-charge.js` : chargeur d'une ligne, ordre des scripts géré, ne rejette jamais.
- `commun/kwfx-v75/` : inchangé (le pont Pêche de rivière continue de fonctionner).
- Non repris : corpus photo IA-Pei (droits non établis), archives legacy, gros modèle GLB du kaz (reste dans le ZIP source).

## Utilisation dans un jeu
```html
<script src="/jeux-3d/commun/kwelafe-fx.js"></script>
<script src="/jeux-3d/commun/kwfx-unified.js"></script>
<script src="/jeux-3d/commun/kwfx-v76/kw76-charge.js"></script>
<script>
KwFX76.charger(['session','scene','art']).then(function(){
  var s = KwFX.unified.createSession(canvas, { options: { backend: 'auto', mode: '3d', fallbackCanvas: canvas2 } });
  // dans la boucle EXISTANTE du jeu : s.tick(deltaMs)  (jamais une seconde boucle requestAnimationFrame)
});
</script>
```
Groupes : `noyau`, `rendu`, `session`, `scene`, `art`, `procedural`, `terrain`, `2d`, `3d`, `hybride`, `unreal`.

## Preuves
- `node outils/tester-kwfx76.mjs` : 257 tests natifs réussis sur les fichiers déployés.
- `node outils/tester-kwfx76-navigateur.mjs` : Chrome headless, vrais fichiers, noyau 5.8 intact, façade complète, session 2D, session GPU WebGL2, texture procédurale, KwUnreal, terrain, chargeur.
- `node outils/tester-jeux.mjs` avant/après : voir le compte rendu de la fusion.

## Limites connues (reprises du ZIP, à ne pas masquer)
Rendu GPU PBR/ombres expérimental ; shader PBR importé complet, raccordement automatique de KwUnreal au rendu, animations squelettiques, Niagara, plugin Unreal Editor, compression et certification mobile restent incomplets. Tests GPU simulés ou SwiftShader : aucun appareil iPhone, iPad ou Android validé. Licences : vérifier chaque ressource avant import via KwUnreal.

## Ajout du 6 décembre 2026 : `environment()` sur le moteur GPU unifié
`KwGPUUnified.create(...)` (et donc `session.engine` en mode GPU) expose maintenant `environment({ sky, sunDir, sunCol, amb, fogK, flash })` :
- `sky` : couleur du ciel (fond), `sunDir` / `sunCol` : direction et couleur de la lumière, `amb` : lumière ambiante, `fogK` : densité de la brume (0 = aucune), `flash` : éclair (0 à 1, ajouté à toutes les couleurs).
- Les valeurs par défaut reproduisent exactement l'ancien rendu : un jeu qui n'appelle pas `environment()` ne change pas.
- Une valeur invalide lève `Error('environment')` et n'applique rien (tout ou rien). Après `dispose()`, la méthode renvoie `false`.
- La brume se calcule à partir de la distance à la caméra (0, 3, 16) du monde de démonstration.
- Utilisé par le « Directeur d'effets Kwélafé » (studio) : heure du jour, thème, météo et série du joueur pilotent ciel, lumière et brume.
- Tests : 4 tests ajoutés dans `outils/kwfx-v76/tests/gpu-unified.test.cjs` (261 tests au total).
