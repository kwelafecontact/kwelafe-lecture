# Mission d'intégration du moteur seul

1. Lire le manifeste, vérifier les SHA-256, comparer les versions avec le moteur réellement installé. Préserver les API historiques et établir un plan de fusion par module. Les fichiers historiques doivent rester inchangés.
2. Charger uniquement les bibliothèques nécessaires. Pour IAKwFX, conserver l'ordre de chargement existant : KwFX 5.4, catalogue facultatif, iakwfx, maitre, mecaniques, oeuvre, studio. Le catalogue est une référence, pas une application.
3. Pour le SDK rivière, charger `river/kwriver-graphics.js` et `runtime/kw-render-clock.js` comme scripts classiques (globals). Créer une instance par scène. Aucune boucle ne se lance toute seule.

```js
const river = KwRiverGraphics.create({
  width: 640, height: 360, mobile: true,
  quality: 0, backend: 'canvas', weather: 'clear'
});
const clock = new KwRenderClock({fps: 30});
// ctx : contexte Canvas2D fourni par l'application.
let raf;
function tick(now) {
  clock.tick(now, dt => river.step(dt), () => river.render(ctx));
  raf = requestAnimationFrame(tick);
}
function start() { if (raf == null) { clock.reset(); raf = requestAnimationFrame(tick); } }
function stop() { if (raf != null) cancelAnimationFrame(raf); raf = null; clock.reset(); }
// Appeler stop() en arrière-plan, puis start() à la reprise.
// À la destruction définitive : stop(); river.dispose();
```

API rivière : `resize(width,height,surface?,bottom?)`, `configure({weather,quality,backend,lightning,liveReflections,intensity})`, `step(dtSeconds)`, `render(ctx)`, `impact(x,y,strength)`, `flow(x,y)`, `sample()`, `diagnostics()`, `dispose()`. Coordonnées locales CSS/logiques, temps en secondes, pas borné à 100 ms. Les options de qualité sont `0`, `1`, `2`, `auto` (auto sélectionne le profil selon mobile/desktop, pas un gouverneur dynamique). Par défaut Canvas. Brancher les callbacks `onThunder`, `onWeather` à la création si nécessaire. Appeler `impact` lors d'un contact de surface d'un objet ou d'un bateau ; les impacts profonds sont rejetés. Le compositeur suppose un Canvas 2D à transformation échelle/translation, pas de rotation arbitraire. Les reflets utilisent les caches par défaut ; éviter `liveReflections` sur mobile. Configurer la scène hôte à 400 000 pixels maximum sur mobile, DPR maximum 1, réduction de résolution si nécessaire. Le SDK ne redimensionne pas le Canvas de l'hôte. WebGPU requiert un contexte sécurisé et une implémentation navigateur compatible. Les modes GPU sont opt-in, expérimentaux et repliables.

4. Pour les animaux, charger `aquatic/kw-aquatic-2d.js` puis `aquatic/kw-aquatic-3d.js` si nécessaire. `KwAquatic2D.create().draw(ctx, id, largeur, phase, detail=false)` dessine autour de l'origine ; `KwAquatic2D.catalog` fournit les IDs. `KwAquatic3D.create({software:true}).render(id,temps,largeur,{yaw,pitch,seed,life,behavior})` renvoie un canvas réutilisé ; copier si conservation requise. Appeler `dispose()` sur le renderer 3D. Sur mobile privilégier le rendu 2D et réserver le rasterizer à un aperçu statique ou à des sprites précalculés. Le worker du jeu n'est pas inclus.

5. Ne pas concaténer les modules `marine` avec la rivière ou les autres moteurs. Les fichiers marins sont des sources préexistantes, à examiner et brancher avec leurs dépendances dans l'hôte. Ne pas traiter leur présence comme une certification. N'introduire aucun jeu, niveau ou données de joueur dans le moteur central.
6. Tester séparément chaque backend et la perte du contexte, mesurer les percentiles de temps de frame, les allocations et les pics, tester les pauses et le tactile sur iPhone et iPad physiques (Safari), Android et Edge. Conserver le mode Canvas et le moteur précédent. Ne pas publier en production sans autorisation.
