# Événements KwMatch3 (M3-V1-008, M3-V1-035)

Pont d'événements : `src/kw/events.js`. Le suivi `Suivi(progAvant)` déduit 17 événements nommés à partir des étapes du moteur de règles, puis le bus les distribue. Une erreur dans un écouteur est isolée et ne bloque pas le jeu.

| Événement | Déclenchement | Couverture historique (KwFX / Plateau) |
|---|---|---|
| piece.selected | tap de sélection | partielle |
| piece.swap | échange valide | couverte |
| piece.swap.invalid | échange refusé | couverte |
| piece.fall | pièce qui tombe ou apparaît | couverte |
| piece.land | atterrissage | couverte |
| match.detected | alignement trouvé | couverte |
| match.resolved | alignement résolu | couverte |
| cascade.start | première vague enchaînée | partielle |
| cascade.step | vague enchaînée | couverte |
| cascade.end | fin de série | couverte |
| power.created | pouvoir créé | couverte |
| power.activated | pouvoir activé | couverte |
| combo.resolved | fusion de pouvoirs | voir events.js |
| obstacle.destroyed | obstacle détruit | voir events.js |
| objective.completed | objectif atteint | voir events.js |
| level.completed | victoire | couverte |
| level.restarted | niveau relancé | partielle |

Le détail par événement (fonctions historiques correspondantes) est dans le tableau `COUVERTURE` de `events.js`. Vérifié en navigateur réel : B14 à B14e.

KwFX n'est pas modifié. Les événements sont une couche d'observation ajoutée à côté.
