# 2048 péi, passe anti-stress (9 décembre 2026)

Fait : 150 niveaux (30 chapitres de 5, plateau 4×4 ou 5×5 en alternance, lieux de La Réunion), Maître de jeu iakwfx branché (`iakwfx: true`), récompenses KwFX à chaque fusion (bonne, coupe, trouve), chaque toucher signalé à KwFX, secousse douce quand un glissé ne bouge rien, KwFX Perf (pas de temps fixe), KwFX Plaisir (papillons dans le décor).

Mesures (Chromium, rendu logiciel, banc `tests/banc-2048`, pilote `tests/iakwfx-2048-pei.cjs`, 60 s) : zen et classique, paysage et portrait, 100/100. Rapports : `certification/iakwfx-2048-pei-*-f.txt`. Le banc remplace la page du site (session et base Cloudflare) ; sa barre du haut imite celle de `CadreJeu`.

Limites : les niveaux 31 à 150 sont générés par règle et n'ont pas tous été joués à la main ; non testé sur iPhone/iPad ; mesures en rendu logiciel ; non Stable.
