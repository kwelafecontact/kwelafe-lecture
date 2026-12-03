# CHANGELOG

## 1.0.0-rc1 (2026-12-03) : V1.0 Stability & Premium Foundation

Corrigé
- Verrou de jeu bloqué après une panne de l'animation de refus (app.js).
- Exception du moteur de règles en plein coup : l'état est restauré et le jeu reste jouable (app.js).
- Erreur `null.x` dans l'échange animé quand une pièce est libérée pendant le voyage du corps KwFX (plateau.js).
- La journalisation des erreurs d'animation conserve maintenant la pile d'appels.

Ajouté (src/kw/, rien de visible pour le joueur)
- Pont de 17 événements, profils physiques des fruits, interface KwJuicy, signatures de destruction, accessibilité et budgets, pool de particules, plan de synchronisation audiovisuelle, KwGameDoctor, identité de version.
- Drapeaux de sécurité de résolution dans rules.js.

Tests : 7 suites Node et 37 tests navigateur (Tests/run-all.js).

Inchangé : les 100 niveaux, les moteurs KwFX, les illustrations, les sauvegardes existantes.

## 1.0.1-rc1 (2026-12-03) : 50 niveaux de plus (101 à 150)

Ajouté
- 50 niveaux, en 5 nouveaux chapitres de 10 : Goyaviers, Vergers de mangues, Noyaux et graines, Panier du marché, Grand verger péi. Décors des chapitres existants réutilisés.
- 3 nouvelles pièces fournies par KWélafé : noyau de letchi, demi-mangue, goyavier coupé (PNG 256 et 512 px, fond transparent d'origine). Les noms sont tirés de l'aspect visuel et restent à vérifier.
- Progression et sauvegarde étendues à 150 niveaux.

Inchangé : les niveaux 1 à 100 (empreinte SHA-256 vérifiée par un test), les règles, KwFX, les sauvegardes existantes.

Limites : nombre de coups réglé avec un robot glouton (indicateur technique, voir docs/calibrage-101-150.json), pas un équilibrage humain.
