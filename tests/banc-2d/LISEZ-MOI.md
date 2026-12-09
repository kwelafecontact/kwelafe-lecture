# Banc d'essai des jeux 2D (sans connexion)

Fait jouer un jeu 2D du moteur commun hors du site (pas de connexion requise) et mesure le plaisir avec le Maître de jeu iakwfx.

    npx esbuild tests/banc-2d/entree.ts --bundle --outfile=tests/banc-2d/h2d.js --format=iife
    python3 tests/banc-2d/serve.py &          # port 8771
    python3 tests/banc-2d/bot.py 30 probleme portrait 60   # niveau, mode (trankil|probleme), format, secondes

Pour un autre jeu : changer l'import dans `entree.ts` et l'identifiant dans `bot.py`. Le robot touche les fruits et chasse les merles : il est propre à Rékolt la. Lancer un seul essai à la fois (le rendu logiciel ralentit tout si on en lance plusieurs).
