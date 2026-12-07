# KwFX Rivière v1.0 « Gorge » (7 décembre 2026)

Module : `commun/kwelafe-fx-riviere.js` (`KwFX_RIVIERE`). Test : `node outils/tester-riviere.mjs`. Né de « Paille-en-queue ».

Une rivière a creusé la roche : on doit voir une gorge, des parois de chaque côté, des rochers sur les berges, et une eau qui coule.

- **Gorge** : 8 points par section (tablier, lèvre, mi-paroi, fond, de chaque côté), texture de roche stratifiée, ombre dans le fond. Plus le débit est fort, plus la gorge est large et profonde (`profil(acc)`).
- **Trou dans le terrain** : `dessinerMasque` peint le tracé dans une texture ; le terrain l'ignore (discard) pour que la gorge soit réellement creuse. Le tablier de roche recouvre le bord crénelé du trou.
- **Eau** : écoulement en deux phases décalées d'une demi-période, fondues entre elles (aucune dérive). Vitesse selon la pente, écume sur les bords et dans les rapides, assombrie la nuit, brouillard de la scène respecté.
- **Rochers** : sur les deux berges et quelques blocs dans le courant, déterministes.
- **Dégagement** : `rayon(section)` pour garder arbres et constructions hors de l'eau. Dans Paille-en-queue, aucun arbre ne pousse dans la mer, sur la frange côtière ni dans une gorge (flore et forêt de falaises).

Branchement : charger le module, `sections` → `dessinerMasque` → `construire` → `maj(t,dt,nuit)` à chaque image. Le terrain doit lire la texture du masque (`kwRiv`, voir `paille-en-queue/monde.js`).
Limite : le tracé vient de `KwFX_VOL.RELIEF.reseau` (réseau plausible, pas la carte réelle).
