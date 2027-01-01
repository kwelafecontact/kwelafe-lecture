# Mode Film (30 décembre 2026)

Demande de KWélafé : ses vidéos duraient sept secondes et le décor apparaissait pendant que la caméra avançait. Le Mode Film charge tout le décor du trajet, prend les images une par une et fabrique la vidéo.

## S'en servir

Directeur d'effets, « Construire un jeu », « Mode Film » (`#tournage`), ou `jeux/film-labo/tournage.html`. Chrome ou Edge, sur ordinateur. Choisir un lieu, une durée (15, 30, 60 s), un format (1080 × 1920 ou 1920 × 1080), puis « Filmer ». Laisser l'onglet visible. À la fin, « Enregistrer la vidéo » : un MP4 (H.264, 30 images par seconde), sans son ni voix. Rien n'est envoyé.

## Comment cela marche

- `kwelafe-fx-tournage.js` (`KwFX_TOURNAGE` 1.0, option `tournage` du Cœur) : durées des plans (calcul pur), fabrication du MP4 par WebCodecs et mp4-muxer (MIT, `jeux/commun/vendor/`), horloge du plateau.
- `plateau.html` ouvre la page d'un labo avec cette horloge, avant ses propres scripts. Une page absente à côté est cherchée parmi les jeux du site (`/jeux-3d/`).
- `plans.js` : les films et leurs plans. Un plan dit sa page, comment savoir qu'elle est prête, où va la caméra (`image`) et, pour une ville, quand son décor est entier (`decor`).
- Avant chaque plan, la caméra fait tout le trajet sans filmer. Pendant le tournage, une image attend que son décor soit entier.

**Ajouter un lieu** : une ligne dans `P`, une dans `FILMS`, puis `node tests/tournage-browser.cjs <film> 6 2 .34 <dossier>` et regarder les images. Ce que la vidéo montre ne nomme jamais le moteur, les outils ni les données.

## Limites

Les labos et les jeux ne sont pas modifiés. Essayé dans Chromium en rendu logiciel, en petite taille : le temps de tournage sur le PC de KWélafé n'est pas mesuré. Pas testé sur iPhone ni iPad. Pas de son. La vidéo est gardée en mémoire jusqu'à l'enregistrement. L'artefact du Directeur n'a pas le Mode Film, il mène à l'application Studio.

Tests : `tests/kwfx-tournage.test.cjs`, `tests/tournage-browser.cjs`.

## Circulation sur la route du Littoral (31 décembre 2026)
Les plans des deux routes portent les véhicules du labo (`trafic()` dans `jeux/film-labo/plans.js`, `KwFX_VEHICULES.circulation`) : cars jaunes et camions à droite, distances de sécurité, deux sens. Le labo de la route n'est pas modifié. Le temps n'avance que quand `dt` n'est pas nul ; phares sans halo en plein jour.
Rythme demandé par KWélafé : un plan dure environ 3 secondes et le passage à l'autre 0,17 seconde (`FONDU`, 0,4 avant). Une route a six vues (`suivi` à côté d'un car, `file` au milieu des voitures, `dessus`, `mer`, et deux survols) ; un film de 15 secondes en montre cinq. Un film à deux plans paraît lent : en prévoir au moins cinq. Reste à enrichir : aéroport, téléphérique, volcan, bateaux.
**Les deux routes se filment dans le jeu Papang** (signalé par KWélafé le 31 décembre : l'atelier `littoral-labo` n'a ni la mer, ni l'écume, ni la lumière du jeu). Fonction `nrl()` de `plans.js` : la circulation est posée dans la scène de la route, en mètres. Règle : avant de filmer un lieu, regarder s'il est plus à jour dans le jeu que dans son atelier. L'atelier reste en secours (`secours` dans `FILMS`), quand le jeu n'est pas à côté : c'est le cas de la copie du Directeur sur le PC ; le message de fin le dit. Essai complet en petite taille dans Chromium (rendu logiciel), pas encore sur le PC de KWélafé.
Suite (31 décembre, soir) : aéroport, téléphérique, volcan et bateaux ont six vues chacun, cinq dans un film de 15 secondes. Le téléphérique se filme dans le jeu Papang (`cable()`, vraie ville de Saint-Denis), l'atelier en secours. L'aéroport reste dans son atelier : il n'est pas encore dans le jeu. `bordPiste` pose la caméra au bord de la piste et l'avion passe devant. `KwLaveLabo` donne sa caméra (`camera`, `cible`). L'encodeur reçoit une image entière à chaque changement de vue (`cam.image(c, true)`), sinon la première image du plan sort en carrés.
Une vue sans mouvement passe pour un arrêt sur image : contrôler chaque film avec `ffmpeg -vf freezedetect=n=0.0005:d=0.12`. L'escale (avion garé) tourne donc autour de l'avion (`autourAvion`).
