# KwFX Pierre (12 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-pierre.js` (`KwFX_PIERRE`, aussi `KwFX.pierre`), option du Cœur (`data-kw-options="pierre"`, jamais dans le socle, 18 Ko). Né du labo « Le pilon de lave » (labo d’expérimentation, pas un jeu), car le Directeur d'effets ne savait ni casser ni tailler la roche.

## API
- `bloc({graine, durete, angle})` : un bloc avec une fissure naturelle. `alignement(x, y, tol)` (0 à 1, la pose du coin), `coupsPrevus()`, `frapper(qualite, alignement)` renvoie `{energie, casse, bonne}`. Un coin mal posé donne une cassure de biais (pierre plus petite).
- `piece({graine, taille, pts})` : grille de hauteur 48 x 48. `piqueter(x, y, ray, force)` dégrossit sans jamais descendre sous la forme visée ; `creuser(x, y, 'pointe' | 'ciseau')` renvoie `{retire, hors}` (la paroi n'est pas entamée, le geste hors cuvette est compté) ; le ciseau creuse plus vite et s'use (`usure`, `affuter()` retourne l'outil) ; `polir(x, y, eau)` ; mesures `reste()`, `profondeur()`, `lustre()`, `paroiOk()`, `surcoupe()` ; `dessiner(ctx, cx, cy, R, {eau})` (image éclairée 160 x 160, bords adoucis).
- `eclats()` : éclats et poussière qui tombent (`jaillir`, `poussiere`, `maj`, `dessiner`).
- `SAVOIR` : déclaré à iakwfx (`KwFX_SAVOIRS.ajouter`), compté dans `KwFX_MEMOIRE`.

## Sources
Squitieri et Eitam 2016, Journal of Lithic Studies 3(3), doi:10.2218/jls.v3i3.1681 : mortier de basalte expérimental (galet poreux, piquetage grossier puis fin en tournant souvent la pièce, bord défini, creusement à l'outil à pointe en ciseau avec beaucoup de poudre et un son métallique, finition fine, polissage à l'eau et à la poudre de basalte ; cuvette de 7,5 cm sur 3 cm en environ 1 h 45, 7 800 coups par heure). ONISEP (outils du tailleur de pierre : massette, gouge, poinçon), Copeps (écoute de la roche), Greenweez (culotter un mortier neuf avec du riz).

## Limites honnêtes
- Aucune source réunionnaise précise sur la fabrication d'un pilon n'a été trouvée : les durées et gestes viennent d'une expérience sur du basalte hors de l'île. À faire relire par un tailleur de pierre réunionnais.
- Les durées du jeu sont raccourcies pour jouer ; ce ne sont pas des mesures.
- `piqueter` ne descend jamais sous la forme visée (moins de 0,06 d'épaisseur) : la « surcoupe » ne se déclenche donc plus ; le garde-fou est dans le module.
- Tests : `tests/kwfx-pierre.test.cjs`, `tests/directeur-pierre-browser.py`. Labo : `jeux/kwfx-pierre-labo/`. Mesuré dans Chromium seulement, non testé sur iPhone/iPad. Non Stable.
