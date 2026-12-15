# KwFX V7.5 Unified Unlimited — RC1
Une distribution unique, deux familles de rendu compatibles via une façade. Les fichiers V5.7 originaux sont conservés à l'identique dans moteur/, docs/, outils/. Les anciens modules du pack Unlimited restent à leurs chemins originaux. Ne pas charger deux versions de kwelafe-fx.js.

## Remplacement V5.7
Copier moteur/ à la place du dossier commun existant (après sauvegarde), en gardant les URL historiques. Les fichiers supplémentaires du pack doivent être disponibles au même niveau que moteur/. Ne pas changer les appels KwFX.init, KwFX.v5, ni les chemins des sons et textures. La version historique KwFX.version reste 5.7 pour compatibilité. KwFX.unified.version identifie la distribution.

## Accès moderne facultatif
Charger les scripts dans cet ordre, en adaptant les chemins au jeu :
```html
<script src="moteur/kwelafe-fx.js"></script>
<script src="kwfx-v73.browser.js"></script>
<script src="native/engine.js"></script>
<script src="native/gpu-world.js"></script>
<script src="native/world-environment.js"></script>
<script src="native/gpu-unified.js"></script>
<script src="native/gpu-production.js"></script>
<script src="native/integration.js"></script>
<script src="moteur/kwfx-unified.js"></script>
```
`KwFX.unified.createCore(options)` donne accès au core moderne. `KwFX.unified.createRenderer(canvas, options)` délègue au sélecteur moderne. `KwFX.unified.loadLegacyModules(['marine'])` conserve le chargement historique. `KwFX.unified.status()` expose les diagnostics. Ne pas créer un deuxième rendu sur le même canvas ni une deuxième boucle RAF. Le backend moderne est optionnel, ses API ne sont pas substituables directement aux API historiques. Voir INTEGRATION-JEUX.md et UNLIMITED.md.

## Validation
22 tests Node natifs et façade réussis; syntaxe des scripts historiques vérifiée. Le banc historique nécessite Playwright, Three.js et une arborescence du site original : non exécuté. Aucun test physique mobile/GPU, aucune migration de jeu. Pas de fusion interne des shaders marine/PBR ni des systèmes IA. Les licences des ressources historiques ne sont pas établies par cette fusion. Les registres précédents sont historiques. Cette distribution est une candidate, pas une certification.
