# KwFX Pierre v2.0 : tailler un pilon péi (22 décembre 2026)

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-pierre.js` (`KwFX_PIERRE`), option du Cœur (`data-kw-options="pierre"`, jamais dans le socle, environ 75 Ko). Labo : `jeux/kwfx-pierre-labo/` (un outil, pas un jeu : ni score, ni minuteur, ni récompense). Section « Pierre » du Directeur d'effets.

Demande de KWélafé : la qualité des labos « Mer et houle » et « Volcan et lave » dans les autres labos, avec des recherches qui ne portent que sur La Réunion. La v1.0 dessinait une pierre vue de dessus, d'après une expérience faite hors de l'île.

## Ce qui change
- La pierre est **pleine**. C'est un volume : chaque coup enlève un éclat creux comme une coquille et découvre ce qu'il y avait dessous. Les cristaux de la roche pintade et les trous de la roche piquée sont dans la masse, ils ne glissent pas quand on taille.
- Le **calcul est pur** et se teste sous Node, sans image. La pierre enlevée plus la pierre qui reste redonne le galet de départ.
- Six étapes : le galet, dégrossi, les zorèy, le creux, lissé, noirci à l'huile. Le tailleur peut travailler seul, ou bien le doigt suit la pierre.
- Trois roches (bleue, pintade, piquée), deux pilons (cuisine à quatre zorèy, grand pilon du musée de Villèle).
- Le rendu three.js passe par KwFX Chaîne, comme la houle et la lave. Le kalou, les galets, le marteau et le sizo à froid sont modelés dans Blender (`outils/pierre-blender/`, `.blend` gardé).

## Mots de l'île
Le **pilon** est le bol. Le **kalou** est ce qui écrase. **Le kalou ne se taille pas** : c'est un galet plutôt cylindrique, choisi au bord de l'eau. Les **zorèy** sont les quatre coins qui dépassent.

## API v2
```js
const S = KwFX_PIERRE.taille({ roche: 'pintade', forme: 'zorey' });   // graine, maille, protege
S.aller('creux');                 // galet, degrossi, zorey, creux, lisse, huile
S.tailler(3);                     // trois gestes du tailleur
const t = S.toucher(origine, direction);            // le rayon du doigt
S.geste('creuser', t.p, t.n, { force: 1 });         // degrossir, tailler, creuser, lisser, huiler
S.etat(); S.volume(); S.contenance(); S.proteger(false); S.recommencer(); S.sur('etape', f); S.sur('fin', f);

const V = KwFX_PIERRE.creer({ THREE, scene, taille: S, qualite: 1, outils: { marteau, sizo, kalou, galets } });
V.frapper(S.tailler(3)); V.maj(dt, camera); V.poserKalou(true); V.actualiser(); V.changer(S2); V.regler({ mouille, rebond, poussiere, debris }); V.liberer();
```
- `?pierre=0` : `creer` rend `null`, le calcul continue sans dessin.
- Échelle : une unité vaut 6 cm pour le pilon de cuisine (12 cm de côté) et 19,25 cm pour le grand pilon.
- Avec KwFX Chaîne : `biaisNormal: .012`, `rayon: 6.5`, un soleil bien plus fort que le ciel (sinon la roche grise vire au bleu).
- Labo : `?et=`, `?roche=`, `?forme=`, `?vue=`, `?heure=`, `?kalou=1`, `?qualite=0|1|2`, `?chaine=0`, `?pause=1`, `?graine=`. Pilotage : `window.KwPierreLabo`.

La v1.0 (`bloc`, `piece`, `eclats`) reste telle quelle pour le labo « Le pilon de lave » et les vues de dessus sans three.js.

## Sources (La Réunion)
| Ce qu'on en tire | Source |
| --- | --- |
| Pilon de basalte, 40,5 cm de haut, 38,5 cm de diamètre, parois épaisses, fond arrondi, deux oreilles | Musée historique de Villèle, inventaire 1989.104.1 |
| Galet de rivière, marteau et sizo à froid, ordre des gestes, zorèy aux quatre angles, kalou qui ne se taille pas | e-974.com, « Le tailleur de pilon » (lu en extraits, la page ne s'ouvrait pas d'ici) |
| Un bon galet se reconnaît au son ; pilons de 10 à 13 cm de côté | Julien et Emmanuel Banor, Saint-André (LINFO.re, France Télévisions) |
| Pierres de la rivière de l'Entre-Deux, huile pour noircir | Josian Robert, Plaine-des-Cafres (Réunion La 1ère) |
| Roche bleue, pintade et piquée ; première mise en service au riz et au gros sel | Réunion Saveurs |
| Aspect des roches | BRGM (rapport 14 MG 09, annexe 5) ; lithothèque de l'ENS de Lyon, échantillons REU2, REU4 et REU5 |

Les photos citées ont seulement été regardées : aucune n'est copiée, la roche est fabriquée par le calcul. Un « kalou pilon » vendu en ligne à La Réunion, d'origine indonésienne, a été écarté.

## Limites
- **Repères, à faire relire par un tailleur de pilon de l'île** : poids, force des coups, dureté relative des roches, profondeur du creux, forme exacte des zorèy.
- Le grand pilon n'a pas de kalou décrit par le musée : le labo le dit.
- Le geste « lisser » adoucit la forme ; il ne calcule pas l'abrasion grain par grain.
- Aucun son dans le module. Aucun jeu branché.
- Mesuré dans Chromium (rendu logiciel) seulement. Non testé sur iPhone ni iPad, coût non mesuré. Non Stable.

## Tests
`tests/kwfx-pierre.test.cjs` (20), `tests/kwfx-pierre-labo-browser.cjs` (`--vite` sans la chaîne de rendu, captures dans `tests/captures-pierre/`), `tests/directeur-pierre-browser.py`. Contrôle d'interface du labo : 99 ou 100 sur 100 dans les quatre formats.
