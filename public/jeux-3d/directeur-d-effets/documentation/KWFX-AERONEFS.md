# KwFX Aéronefs : les appareils volants de La Réunion

Demande de KWélafé (29 décembre 2026) : tout ce qui vole aujourd'hui à La Réunion, d'abord dans un labo, puis dans « Papang, l'île d'aujourd'hui ». **Lot 1** : l'hélicoptère de secours en montagne, sa mission, et un Écureuil en vol libre (labo seulement). **Lot 2** (30 décembre 2026) : l'hélicoptère du SAMU, voir la section « Lot 2 ». Les lots 3 à 6 sont à la fin.

## Où c'est

| Quoi | Où |
| --- | --- |
| Module `KwFX_AERONEFS` 1.1 (vol, treuil, mission, pilote automatique, dessin, son) | `jeux/paille-en-queue/lib/commun/kwelafe-fx-aeronefs.js`, option `aeronefs` du Cœur |
| Labo | `jeux/aeronefs-labo/` (`window.KwAeronefsLabo`, `?pause=1`, `?qualite=0|1|2`, `?site=`, `?type=`, `?demo=1`) |
| Directeur | famille « Villes et bâtiments », section `#aeronefs`, cadre `aeronefsCadre` |
| Modèles Blender | `outils/aeronefs-blender/` (`helicos.py`, `equipe.py`, `helistation.py`, `samu.py`, `samu_equipe.py`, `.blend` gardés, `references.json`) |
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

## Lot 2 : l'hélicoptère du SAMU (30 décembre 2026)

Appareil réel : un H135 jaune et bleu exploité pour le SAMU 974 depuis le 10 décembre 2018, basé à Gillot, **sans treuil** : il se pose près de la personne ou sur un stade, et les personnes à treuiller reviennent à l'hélicoptère de la Gendarmerie (helicopassion.com, mai 2025 ; helilagon.com).

- Modèle Blender à trois finesses : portes coulissantes, **deux battants à l'arrière** qui s'ouvrent, rotor de queue caréné à dix pales, poste de pilotage, civière, sièges de l'équipe, sacs ; équipe en pantalon blanc ; drapeau Lo Mahavéli sur la dérive.
- Mission : appel, décollage, vol, se poser à côté, soins moteurs coupés, civière portée jusqu'aux portes arrière, vol vers l'hôpital, pose, relais. Cinq lieux, dont un transfert entre les deux CHU. Pas de minuteur, pas d'échec ; bilan sur douceur, pose et centre.
- Dans Papang : bouton « L'hélicoptère du SAMU » de l'écran titre ; on change d'appareil d'un coup.
- **Source** : présence de l'appareil, base, absence de treuil ; rotor 10,40 m, longueur 12,26 m (Airbus Helicopters). Couleurs et aménagement d'après des photos regardées (droits réservés, jamais copiées, liste dans `references.json`).
- **Repère** : hauteur des patins, plancher de cabine, place des sièges, rotor de queue (environ 1 m), lieux d'intervention.
- **Imaginé** : les personnes, leurs blessures (jamais montrées), l'immatriculation « F-KWF » (fictive). Aucun nom d'exploitant ni de constructeur, pas de croix ni d'étoile de vie.

## Autorisations à demander avant une vente

- **Gendarmerie nationale** : le mot « GENDARMERIE » et la livrée bleue ressemblante. Aucun insigne officiel n'est reproduit ; sans réponse, remplacer le mot par « SECOURS ».
- **Airbus Helicopters** : formes reconnaissables de l'EC145 et de l'AS350. Le nom de la marque n'est écrit ni sur l'appareil ni à l'écran ; « Écureuil » est écrit.
- **CHU de La Réunion** : noms des deux hôpitaux.
- **SAMU 974 / CHU de La Réunion** : les mots « SAMU », « HéliSMUR 974 » et la livrée jaune et bleue ressemblante ; sans réponse, remplacer par « SECOURS ».
- **Airbus Helicopters** : formes du H135. **Helilagon** (exploitant) : livrée ressemblante.

## Limites

Non Stable. Mesuré dans Chromium (rendu logiciel) seulement : ni fluidité mesurée, ni essai sur iPhone, iPad ou PC, son mesuré nulle part et pas écouté. Les missions entières ont été volées par le pilote automatique, pas par une personne avec les manches.

Contrôles : `node --test tests/kwfx-aeronefs.test.cjs`, `node tests/aeronefs-labo-browser.cjs <site>`, `node tests/aeronefs-samu-browser.cjs <lieu>`, `python3 tests/papang-helico-browser.py`.

## Suite (rien n'est commencé)


3. Avion bombardier d'eau de la Sécurité civile. 4. Avions, ULM et hélicoptères de tourisme (hélistations de L'Ermitage 21°04'04,80"S 55°14'59,00"E et de L'Éperon 21°02'05,3"S 55°15'35,8"E). 5. Parapentes et deltaplanes. 6. Cerfs-volants. Puis la vie du ciel : tout le monde vole en même temps sans se gêner. Partir de `helico()`, `versPoint()` et `monter()` du module.

## Altitude (29 décembre 2026)
Deux boutons « ▲ Monter » et « ▼ Descendre ». Tenus, la vitesse verticale passe de 8 à environ 20 m/s en montée et de 7 à 18 m/s en descente : plus rapide que la vraie machine (environ 8 m/s en montée), choix de jeu pour passer les remparts. Le pilote d'essai garde les vitesses d'origine. Un arbre ou un toit sous l'appareil bloque la descente : l'écran le dit.

## Version 1.2 : le deltaplane et l'Écureuil de tourisme dans Papang (31 décembre 2026)
`planeur({ monde })` est un calcul pur : poids déplacé, vitesse, virage, enfoncement, ascendance de pente, thermiques, arrondi et pose à pied (finesse calculée 12,1, 8,5 à grande vitesse). `monterDelta` dessine l'aile et le pilote (`modeles/deltaplane.glb`, `outils/aeronefs-blender/deltaplane.py`, `.blend` gardé). Page d'essai `jeux/aeronefs-labo/deltaplane.html`. L'Écureuil se pilote dans toutes les villes de Papang. Ces vols sont imaginés : ce n'est ni un site officiel ni une consigne. Reste des lots : bombardier d'eau, ULM, parapentes, cerfs-volants.
