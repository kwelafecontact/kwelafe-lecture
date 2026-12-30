# KwFX Aéronefs : l'hélicoptère de secours en montagne

Demande de KWélafé (29 décembre 2026) : tout ce qui vole aujourd'hui à La Réunion, d'abord dans un labo, puis dans « Papang, l'île d'aujourd'hui ». **Ce lot ne contient que le premier appareil** : l'hélicoptère de secours, sa mission, et un Écureuil en vol libre (labo seulement). Les lots 2 à 6 sont plus bas.

## Où c'est

| Quoi | Où |
| --- | --- |
| Module `KwFX_AERONEFS` 1.0 (vol, treuil, mission, pilote automatique, dessin, son) | `jeux/paille-en-queue/lib/commun/kwelafe-fx-aeronefs.js`, option `aeronefs` du Cœur |
| Labo | `jeux/aeronefs-labo/` (`window.KwAeronefsLabo`, `?pause=1`, `?qualite=0|1|2`, `?site=`, `?type=`, `?demo=1`) |
| Directeur | famille « Villes et bâtiments », section `#aeronefs`, cadre `aeronefsCadre` |
| Modèles Blender | `outils/aeronefs-blender/` (`helicos.py`, `equipe.py`, `helistation.py`, `.blend` gardés, `references.json`) |
| Papang | `jeux/papang-aujourdhui/aeronefs.js` et `aeronefs/`, bouton « L'hélicoptère de secours » ; `?helico=0` le retire |

Après tout changement du labo ou du module : `node outils/papang-aujourdhui/ranger_aeronefs.cjs` (`--verifier` contrôle).

## Ce que ça fait

- Le vol est calculé cent fois par seconde : l'appareil penche pour avancer, garde son élan, le vent et les remparts le secouent. Le rotor, la queue et les patins ne traversent ni le relief, ni les arbres, ni les bâtiments. La caméra non plus.
- Mission : alerte, décollage, recherche, treuil, soin, civière, vol vers l'hôpital, pose, relais. Pas de minuteur, pas d'échec. Un bilan sur 100 à la fin (douceur, câble, pose, centre).
- Dans Papang on monte et on descend d'un coup, sans animation. Vol libre ou alerte. Quand personne n'est aux commandes, l'hélicoptère fait seul la navette entre la base et l'hôpital.
- Commandes : deux manches au doigt, clavier (ZQSD ou WASD, A et E pour glisser, Espace et Maj pour monter et descendre, B et G pour le treuil, T tenir la place, V changer de vue, M moteur) ou manette.

## Vrai, relevé, imaginé

- **Source** : dimensions des deux appareils ; un EC145 et un Écureuil basés à Sainte-Marie pour le secours en montagne ; coordonnées et altitude des hélistations du CHU Félix-Guyon (118,9 m) et du CHU Sud (82 m), service de l'information aéronautique. Ces altitudes tombent à un mètre près sur le toit relevé par l'IGN : les deux dalles sont donc posées en terrasse. La coordonnée est donnée à la seconde d'arc (une quinzaine de mètres) : la dalle de Bellepierre est recalée de 15 m pour tenir sur le toit.
- **Repère** : place exacte de la base sur le terrain de Sainte-Marie, réactions de l'appareil, longueur utile du câble, force du souffle. À faire relire par un pilote ou un secouriste.
- **Imaginé** : les accidents, les personnes, l'intérieur des hôpitaux (jamais montré).
- Onze vues regardées pour l'EC145 et sa famille ; **cinq seulement pour l'Écureuil**, sous les dix demandées : à compléter avant de le mettre en avant.

## Autorisations à demander avant une vente

- **Gendarmerie nationale** : le mot « GENDARMERIE » et la livrée bleue ressemblante. Aucun insigne officiel n'est reproduit ; sans réponse, remplacer le mot par « SECOURS ».
- **Airbus Helicopters** : formes reconnaissables de l'EC145 et de l'AS350. Le nom de la marque n'est écrit ni sur l'appareil ni à l'écran ; « Écureuil » est écrit.
- **CHU de La Réunion** : noms des deux hôpitaux.

## Limites

Non Stable. Mesuré dans Chromium (rendu logiciel) seulement : ni fluidité mesurée, ni essai sur iPhone, iPad ou PC, son mesuré nulle part et pas écouté. Les missions entières ont été volées par le pilote automatique, pas par une personne avec les manches.

Contrôles : `node --test tests/kwfx-aeronefs.test.cjs`, `node tests/aeronefs-labo-browser.cjs <site>`, `python3 tests/papang-helico-browser.py`.

## Suite (rien n'est commencé)

2. Hélicoptère du SAMU. 3. Avion bombardier d'eau de la Sécurité civile. 4. Avions, ULM et hélicoptères de tourisme (hélistations de L'Ermitage 21°04'04,80"S 55°14'59,00"E et de L'Éperon 21°02'05,3"S 55°15'35,8"E). 5. Parapentes et deltaplanes. 6. Cerfs-volants. Puis la vie du ciel : tout le monde vole en même temps sans se gêner. Partir de `helico()`, `versPoint()` et `monter()` du module.

## Altitude (29 décembre 2026)
Deux boutons « ▲ Monter » et « ▼ Descendre ». Tenus, la vitesse verticale passe de 8 à environ 20 m/s en montée et de 7 à 18 m/s en descente : plus rapide que la vraie machine (environ 8 m/s en montée), choix de jeu pour passer les remparts. Le pilote d'essai garde les vitesses d'origine. Un arbre ou un toit sous l'appareil bloque la descente : l'écran le dit.
