# KwFX Cinéma v1.0 (6 décembre 2026) : la chaîne d'image des jeux three.js dans le cœur du moteur

Statut : non Stable, mesuré dans Chromium (ordinateur, rendu logiciel SwiftShader) seulement, aucun test iPhone/iPad réel. Aucun déploiement.

## Origine
Demande du 6 décembre 2026 : rendre KwFX plus performant pour des rendus premium. Constat avant de coder : KwFX avait déjà `fx.rendu3d` (ACES, étalonnage, vignette, grain, aberration, éclairage 3 points) et `fx.superRes3d`, mais ils exigent un compositeur three.js que les jeux du Studio n'utilisent pas (Paille-en-queue et Kar Péi Tour 3D dessinent directement avec `renderer.render`). Rien n'existait pour la profondeur de champ, les ombres de contact, la brume par la profondeur, les rayons de soleil ni le bloom sans compositeur.

## Implémenté
- `jeux/paille-en-queue/lib/commun/kwelafe-fx-cinema.js` (`KwFX_CINEMA`, aussi `fx.cinema()` si le moteur est chargé), sans dépendance autre que three.js passé en paramètre, environ 25 Ko.
- La scène est rendue en lumière réelle (cible flottante avec profondeur), puis un seul passage final applique : bloom doux (deux niveaux de flou), ombres de contact (huit prises de profondeur, orientées par la normale reconstruite), brume atmosphérique par la profondeur (teinte du brouillard de la scène suivant l'heure), rayons de soleil (flou radial coupé par le relief), profondeur de champ « maquette » (douze prises), tonalité ACES ou aucune, étalonnage selon l'heure (chaud en haut, froid dans l'ombre), vignette, grain.
- Le ciel (couleur unie de la scène) ne passe pas par ACES : il garde sa couleur d'origine.
- Qualité adaptative en 4 niveaux (3 tout, 2 sans flou, 1 bloom et brume, 0 rendu direct d'origine) : baisse après 2 s d'images au-dessus de 27 ms, remonte après 14 s calmes, trois baisses en une minute verrouillent. `?cine=0` coupe, `?cine=2` fixe le niveau, `?heure=18.5` force l'heure.
- Repli sur le rendu d'origine sans WebGL2, sans profondeur, ou à la première erreur de rendu.
- Branché en opt-in dans : Paille-en-queue (`monde.js`, `vol.js` : mise au point suivant l'oiseau) et Kar Péi Tour 2.5D (`index.html`, sans ACES car le jeu n'en avait pas ; copie locale du module).
- Tests : `node --test tests/kwfx-cinema.test.cjs` (13 tests : étalonnage continu, profondeur de champ, profondeur du tampon, qualité adaptative, repli, shaders). Suite complète : 80 tests passent.
- Captures avant/après en paysage et en portrait (Paille-en-queue à 15 h, 18 h 24, 22 h ; Kar Péi Tour 2.5D) : aucune erreur de page ni de console liée au module.

## Limites
- Rendu logiciel seulement : en mode automatique, la qualité est tombée à 0 (rendu direct) sur la machine de test. Aucune preuve de fluidité sur iPhone ou iPad ; à mesurer sur appareil.
- Les réglages (rayon des ombres de contact, densité de brume, ouverture) dépendent de l'échelle du monde de chaque jeu : à régler jeu par jeu.
- Ne se combine pas avec `fx.rendu3d` / `fx.superRes3d` (un seul compositeur par jeu).
- Antialiasing : MSAA 4x hors petits écrans, aucun sur petit écran (niveau de départ 2).
- Les petits carrés colorés visibles sur certaines captures viennent de la couche de particules du jeu (second canvas), pas du module.
- Pas encore branché sur les jeux 2D (ils utilisent KwFX Beauté) ni sur les jeux du dépôt Lecture.
- Constat annexe, hors périmètre : sur Paille-en-queue en paysage 844 x 390, la fiche d'intro dépasse l'écran et le bouton « Voler » touche le bord bas.
