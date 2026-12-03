# Registre des anomalies V1.0

| # | Anomalie | Origine | Statut | Preuve |
|---|---|---|---|---|
| A1 | Verrou `occupe` bloqué si l'animation de refus lève une exception (le joueur ne peut plus jouer) | Reference (app.js) | Corrigée | navigateur B09 : échoue sur Reference, passe sur Game |
| A2 | Exception du moteur de règles en plein coup : état logique à moitié modifié, jeu bloqué | Reference | Corrigée (état cloné puis restauré) | B16, B16b |
| A3 | `Cannot set properties of null (setting 'x')` dans `animerEchange` quand une pièce est libérée pendant le voyage du corps KwFX | Reference (plateau.js) | Corrigée (garde `if (ra.v)`) | B13c : 0 erreur interne sur 40 coups ; avant correction : 8 erreurs sur la même série |
| A4 | Recalage de l'affichage par la sécurité de fin de série (journal « desync ») : l'affichage s'écartait de l'état logique, de quelques cases | Reference (déjà présent) | Non corrigée, **mesurée** (champ `resyncAffichage`) ; l'affichage est recalé en fin de série, l'état logique n'est jamais touché | Results/browser-APRES-game.json |
| A5 | Deux moteurs KwFX coexistent (5.4 et Next 6.0), et la copie commune du site est en 5.6 | Reference | Signalée, non touchée (garde-fou : ne pas modifier KwFX en silence) | AUDIT.json |
| A6 | Réglage système « Réduire les animations » ignoré volontairement, ce qui contredit le texte du garde-fou 12 de la mission | Décision de KWélafé | **Décision à confirmer** | accessibility.js |
| A7 | Garde de résolution (200 itérations) et garde de chaîne jamais déclenchées par les tests | — | Limite de preuve | sim : garde200 = 0 |
