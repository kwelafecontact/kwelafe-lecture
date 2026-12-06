# KwFX V7.0 Universal Procedural Production Engine — Preview 1
Extension additive de RC3. Charger dans cet ordre : `procedural/kw-spatial.js`, `procedural/kw-procedural.js`, `universal/kw-universal.js`. API globale `KwUniversal`. Aucun démarrage automatique, aucun jeu, aucune modification des API historiques.

## API
- hydraulic(grid, options): érosion hydraulique CPU simplifiée, domaine fermé, eau et sédiments retournés séparément. Pas une simulation hydrologique calibrée. La grille originale reste intacte. Ne pas appliquer indépendamment aux chunks adjacents sans traitement des bordures.
- watersheds(grid): bassins par drainage descendant ; les dépressions et plateaux peuvent créer des exutoires internes.
- volcano(seed,x,y,options): relief fictif, pas un modèle topographique réel.
- texture(options), normalMap(grid,strength): pixels RGBA, utilisables avec ImageData.
- vegetation(grammar,options): segments 2D issus d'une grammaire L-system.
- hybrid(sprites,camera): projection 2.5D utilisable avec KwSpatial.drawSprites ; tri approximatif, pas d'occlusion 3D.
- sprite(ctx,sprite,options): déformation squash/stretch avec ancrage inférieur et oscillation.
- perspective(point,camera), meshTriangles(mesh,camera), drawMesh(ctx,mesh,camera,color): rendu Canvas CPU de triangles, tri par profondeur moyenne, caméra orientée +Z sans rotation. Les triangles croisant le plan proche sont rejetés ; pas de depth buffer, de PBR ni de clipping complet.
- BudgetCache(bytes): cache LRU avec taille déclarée par l'appelant, non mesure de heap.
- WorkQueue: file coopérative, budget souple entre tâches, pas de préemption.
- kw-worker.js: worker classique facultatif, messages {id,type,options,grid}, types terrain/hydraulic/texture ; résultat {id,result} ou {id,error}. Transfert des buffers. Héberger les scripts en conservant les chemins relatifs. L'hôte doit gérer la terminaison et la charge.

## Vérifications
Depuis KwFX : `node tests/spatial.test.cjs`, `node tests/procedural.test.cjs`, `node tests/universal.test.cjs`. Worker contrôlé uniquement en syntaxe. Aucun test navigateur ou matériel mobile pour cette extension. Aucun FPS réel mesuré. Pas de certification Stable, pas de déploiement. Les 12 500 améliorations constituent un objectif, non un inventaire implémenté. Ne pas remplacer les moteurs existants sans tests d'intégration de l'hôte.
