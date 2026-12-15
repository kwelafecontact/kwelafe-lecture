# KwFX V7.4.2 RC10.2 — candidat d'intégration
Conserver le moteur actuel du jeu et sa boucle RAF. Ne pas remplacer automatiquement KwOcean ni les sauvegardes. Charger dans cet ordre : `kwfx-v73.browser.js`, `native/engine.js`, `native/gpu-world.js`, `native/world-environment.js`, `native/gpu-unified.js`, `native/gpu-production.js`, `native/integration.js`.

Pour le rendu 2D : `KwFXIntegration.create(canvas,{backend:'canvas',mode:'2d'})`. Pour le GPU : `KwFXIntegration.create(canvas,{backend:'gpu',mode:'3d'})`. Le backend GPU expérimental PBR/ombres est opt-in via `experimental:true`. Un canvas distinct est nécessaire pour le repli après acquisition du contexte WebGL : fournir `fallbackCanvas` et afficher le canvas correspondant au backend retourné. Les API Canvas et GPU sont différentes, ne pas les substituer directement. Voir les démonstrateurs `native/demo.html`, `native/gpu-unified-demo.html`, `native/gpu-production-demo.html`. GPU : `engine.mesh('id',{p:[0,0,0,1,0,0,0,1,0],i:[0,1,2]})`, `engine.add('id',[0,0,0],[.4,.7,.2])`, `engine.draw(timeSeconds)`, `engine.dispose()`. Matériau expérimental par maillage : `material:[rugosité,métallicité,motif]`. Ne pas appeler draw après dispose. Limiter la résolution du canvas selon les capacités de l'appareil.

## Migration par Claude
1. Inventorier les moteurs, dépendances, sauvegardes et boucles de rendu du jeu. Faire une sauvegarde et mesurer une référence FPS/temps de frame.
2. Intégrer un seul backend derrière un adaptateur propre au jeu. Ne pas créer de deuxième boucle RAF. Garder les contrôles tactiles et le gameplay existants.
3. Activer les modules progressivement, tester chaque modification et prévoir un retour au rendu historique. Pour la pêche conserver l'ancrage buccal et KwOcean existant.
4. Tester Safari iPhone/iPad et Chrome Android, perte/restauration de contexte, sessions prolongées, mémoire et sauvegardes. Ne pas annoncer de certification avant résultats physiques.
5. Vérifier l'authenticité des assets réunionnais avec des sources réelles, droits d'utilisation et validation humaine. Aucun entraînement neuronal nouveau.

## Limites
PBR direct simplifié et shadow map 1024 avec PCF 3x3, caméra et lumière fixes, matériaux par maillage. Pas de normal mapping, textures spécialisées, LOD branché au rendu, ni fusion KwOcean. Récupération partielle et échecs d'allocation non exhaustivement testés. Aucun test GPU réel effectué. Les tests WebGL utilisent un mock. Les jeux ne sont pas inclus. Les anciens registres de certification sont historiques. Le nouveau registre DELIVERY-STATUS.json fait foi.
