# Kar Péi : passe anti-stress (9 décembre 2026)

Source : `public/jeux-3d/kar-pei/` (jeu.js, mots.js, index.html). Aucun moteur modifié.

## Fait
- **Mode trankil** (par défaut) : pas de voleur, pas de malaise, les cars ne partent plus en retard, boutons Ambulance et Police masqués, défaite adoucie (« on recommence tranquillement »). **Mode animé** : tous les événements d'avant. Choix sur l'écran titre, mémorisé sur l'appareil.
- **150 niveaux** : tour de l'île par la côte, 15 étapes de 10 niveaux (communes réelles), puis boucle. Courbe lente (3 à 6 villes, 5 à 8 lignes, obstacles et resquilleurs progressifs), un niveau de **détente** sur cinq, une **grande étape** tous les 25 niveaux (bonus de pièces). L'objectif de pièces s'arrête de monter au niveau 40.
- **Mot péi à chaque niveau réussi** : 36 mots tirés de la liste déjà validée du site (`lib/creole-enfants.ts`, graphie de l'Académie), aucun mot inventé. Les voyageurs affamés disent « Mon vant i kri » et « Mon gozié lé sèk » (avec la traduction).
- KwFX Plaisir : écho au toucher partout, célébration de fin de niveau. Petites victoires : effet lumineux quand un voyageur sort de la foule et quand il s'assoit.
- KwFX Perf : résolution dynamique 0,6 à 1 (`?perf=0` pour couper).
- Drapeau Lo Mahavéli dans le menu (déjà branché).
- Écrans bas (paysage) : consigne seule, rien ne passe sous les boutons.

## Mesures (Maître de jeu iakwfx, `node tests/iakwfx-kar-pei.cjs 75 paysage|portrait trankil|anime`)
- Avant : 68/100 (« À RENFORCER », première récompense à 12 s, 1,5 récompense par minute).
- Après : trankil paysage 100, trankil portrait 99, animé paysage 100, animé portrait 98 (séries de 75 s, une par une). Rapports dans `certification/iakwfx-kar-pei-*-d.txt`.
- Leçon : le Maître ne compte que ce que le jeu lui envoie. Écho de toucher sur tous les gestes (même boutons de menu) et récompense à chaque petit geste.

## Limites
- Joueur automatique sous Chromium (rendu logiciel) : pas un enfant, pas un iPad. Les notes bougent de quelques points d'une partie à l'autre.
- « Décor vivant » n'est pas mesurable sur un canvas WebGL (non compté).
- Passe 2 (9 déc. 2026) : 4 nouveaux sons (porte-car, valise, ticket, oiseaux d'ambiance, ElevenLabs SFX v3, flow 1EV7lfO2s8MaEUoCapCL, prise 1 sur 4) et 2 objets 3D procéduraux dans le noyau KwFX (commun/kwelafe-fx-paille3d.js : paille-en-queue en vol, hibiscus en pot). Mesure Maître : plaisir 100 (trankil paysage) et 99 (animé portrait).
- Non testé sur iPhone ni iPad.
