# Architecture V1.0 et correspondance avec la cible

Dossier du jeu : `public/jeux-3d/match3-pei/` (dépôt kwelafe-lecture). Tout est ajouté sans toucher aux moteurs historiques.

| Cible de la mission | Réalisé en V1.0 | Fichier |
|---|---|---|
| Moteur de règles pur | existant, inchangé sauf deux drapeaux de garde | src/rules.js |
| Pont d'événements (adaptateur KwFX) | 17 événements, branché dans app.js | src/kw/events.js |
| KwFruitPhysics | registre de profils avec traçabilité des sources | src/kw/fruitphysics.js |
| KwJuicy / KwSoftBody | interface publique + déformation, préparées, non branchées au rendu | src/kw/juicy.js |
| KwDestruction | signatures de destruction par fruit, préparées | src/kw/destruction.js |
| Accessibilité, profils graphiques | budgets de particules, mouvement réduit | src/kw/accessibility.js |
| Réutilisation des particules | pool générique avec comptage de fuite | src/kw/pool.js |
| Synchronisation audiovisuelle | plan horodaté testé, rendu actuel non dépendant | src/kw/sync.js |
| KwGameDoctor | diagnostic, `?doctor=1` | src/kw/doctor.js |
| Version | 1.0.0-rc1, Release Candidate | src/kw/version.js |

Non réalisés en V1.0 (prévus V1.1) : KwCombo, KwCascade, KwBackground, KwLevelGenerator, KwPlayerAI, branchement du rendu sur KwJuicy/KwSoftBody/KwDestruction/Sync, bibliothèque de fruits et patrimoine enrichie.

Retour arrière : `Reference/` est la copie intacte du commit 7751f71 (SHA-256 dans Reference-SHA256.txt). Les fichiers modifiés sont index.html, src/app.js, src/plateau.js, src/rules.js ; le dossier src/kw/ est entièrement nouveau et se retire en supprimant ses balises script dans index.html.
