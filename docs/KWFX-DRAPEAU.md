# Lo Mahavéli dans le menu de chaque jeu (7 décembre 2026)

Règle du cœur de KwFX : iakwfx met toujours le drapeau de La Réunion (Lo Mahavéli, usage local non officiel) dans le menu de chaque jeu, et un jeu n'est prêt qu'à satisfaction 100/100.

## Où c'est branché
- **Jeux 3D** (`public/jeux-3d/*/index.html`, 42 pages) : script `public/jeux-3d/commun/kwelafe-fx-drapeau.js` (`KwFX_DRAPEAU`), pose automatique au-dessus du titre du menu, sans toucher ni récompense. Menus reconnus : voir `SELECTEURS` dans le fichier ; un nouveau jeu dont le menu n'est pas reconnu ajoute `data-kw-menu` sur son écran de menu.
- **Jeux 2D** (`components/jeux/CadreJeu.tsx`) et **Koup Koup** (`components/jeux/KoupKoup.tsx`) : composant `components/jeux/DrapeauReunion.tsx`, même dessin.
- **iakwfx** : `public/jeux-3d/commun/kwelafe-fx-iakwfx-regles.js` (chargé par `kwelafe-fx.js` après `gestion`) : satisfaction = plus basse des mesures (porte AAA, plaisir, drapeau, compétences), porte fermée sous 100/100, six compétences suivies.

## Vérifié
- `node outils/test-drapeau-3d.cjs` : 42 jeux 3D en paysage et en portrait, captures dans `docs/drapeau/`. Tous les menus ont leur drapeau. Faux positif connu : Bichik Rush signale un panneau Réglages caché derrière le menu, la capture est correcte.
- Menus React vérifiés dans Chromium (Marché des jus en paysage et portrait, Bazar Krush en portrait). `tsc --noEmit` sans erreur.

## Limites
- Non testé sur iPhone/iPad. Les autres jeux 2D n'ont pas été capturés un par un (même cadre partagé).
- Les jeux qui n'ont pas d'écran de menu (jeux lancés directement) n'ont pas de drapeau tant qu'ils n'ont pas de menu.
