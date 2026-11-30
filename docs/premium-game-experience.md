# Premium Game Experience : état des lieux (30 nov. 2026)

## Fait et vérifié
- Jeux 2D (Gardiens de l'île, Ramasse les letchis !) : pictogrammes SVG, panneau Réglages (sons, animations, vibrations, qualité), cibles 44 px, focus visible, variables Fibonacci (--fib-5 à --fib-89). Compilation et tests de progression au vert.
- Cascade Péi v2 et Bichik Rush v2 : pictogrammes sur les commandes permanentes, qualité d'image et vibrations dans leurs réglages, option « Animations » du site transmise à KwFX (reduireAnimations), cibles 44 px, focus visible. Rendu contrôlé par capture Chrome headless (ordinateur uniquement).
- Réglages communs : clés `kw-profil-jeu`, `kw-vibrations`, `kw-reglages` (fichier public/jeux-3d/commun/premium.js pour les jeux 3D).

## Événements envoyés à KwFX (API réelle uniquement)
Jeux 2D via `Kw.ev` : bonne, trouve, coupe, pepite, erreur, niveau, record, victoire (vibration associée). Cascade Péi et Bichik Rush : appels existants `fx.joue`, `fx.flash`, `fx.onomatopee`, `fx.riviere`. Aucun nouvel effet ni API inventé ; le moteur KwFX 4.4.1 n'est pas modifié.

## Limites connues (non vérifié)
- Pas de test sur iPhone ni iPad : à faire par KWélafé.
- Pas de mesure d'images par seconde par profil sur appareil réel.
- Les emojis venant des données de jeu (groupes, objets, ★) et les objets de gameplay (🧺 ⏳ 🪨 🗺️) sont conservés.
- Aucune note de grille qualité n'est déclarée : elle demande des mesures sur appareils.
