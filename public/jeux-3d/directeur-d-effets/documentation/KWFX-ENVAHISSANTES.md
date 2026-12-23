# KwFX Envahissantes 1.0 : les plantes qui gagnent la forêt (23 décembre 2026)

Cinquième des six labos de nature acceptés par KWélafé. C'est un atelier, pas un jeu : ni score, ni minuteur, ni voix.

- Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-envahissantes.js` (`KwFX_ENVAHISSANTES`), option `envahissantes` du Cœur (demande `sousbois`), savoir inscrit par le module.
- Labo : `jeux/envahissantes-labo/` (`window.KwEnvahissantesLabo`, `?pause=1`, `?lieu=bas|nuages`, `?action=rien|couper|arracher|suivre|replanter`, `?an=`, `?quand=`, `?vue=sous|trouee|ras|ciel`, `?qualite=0|1|2`).
- Plantes : `outils/envahissantes-blender/plantes.py` (`.blend` gardé). Le goyavier de la kour (labo Potager) et le longose en fleur (labo Plante 3D) ne sont pas refaits : ici ce sont les formes de fourré, en trois finesses.
- Directeur d'effets : labo « Les plantes envahissantes » (section `#envahissantes`, cadre `envahissantesCadre`). Dans l'artefact du Directeur, l'onglet mène à la page du labo (`AILLEURS`).

## Ce qu'on y fait
On fait passer soixante ans dans un carré de forêt. Un cyclone ouvre une trouée la sixième année. On choisit l'année du chantier et ce qu'on fait, puis on compare avec la forêt où l'on n'a rien fait. Une carte vue du ciel, deux courbes et quatre nombres suivent chaque année.

## Le calcul
1. **La forêt** est celle de `KwFX_SOUSBOIS` 1.1 (32 m de côté). Quand un arbre tombe ou monte, sa lumière est recalculée.
2. **Le goyavier** est suivi pied par pied : hauteur, tiges, rejets, graines. Il supporte l'ombre.
3. **Le longose** et **la vigne marronne** sont suivis par demi-mètre : le premier avance par ses rhizomes et par les oiseaux, la seconde lève seulement dans la lumière.
4. **Les plantes de l'île** lèvent selon la lumière qui reste, attendent, puis montent.
5. **Les gestes** enlèvent, coupent ou oublient une partie des pieds, et comptent les jours de travail.

## Calcul et terrain (tirage montré par le labo)

| Mesure | Terrain | Calcul | Usage |
|---|---|---|---|
| Longose arraché là où le tapis est fermé (Makes) | 70 t/ha (fourchette 45 à 75) | 49 t/ha | réglage |
| Part de forêt en trouée (Mare Longue) | 5,6 % (3 à 9) | 7,7 % | réglage |
| Vigne marronne, cinq ans après la mouche bleue | 52 % puis 22 % | 22 % | réglage |
| Goyavier, multiplication par an, dans les Bas (Hawaï) | 1,03 à 1,17 | 1,08 | contrôle |
| Goyavier, multiplication par an, forêt de nuages | 1,03 à 1,17 | 1,027 | contrôle, **juste en dessous** |

## Preuves
Chaque réglage de `KwFX_ENVAHISSANTES.REGLAGES` porte « source », « calcul » ou « repère » et son origine.
- **La Réunion** : longose des Makes (Zones humides infos 46, 2004 : 70 t/ha, 230 jours par hectare, 90 % de la lumière prise) ; vigne marronne de Mare Longue (Baret et al., 2008) ; suivi de la mouche bleue de 2010 à 2015 (Biological Control, 2021) ; bilan de l'ONF.
- **Ailleurs** : goyavier d'Hawaï (Denslow, 2024) ; plantules sous le longose (Nouvelle-Zélande) ; rhizomes (Açores).
- **Repères à faire relire** (ONF, Parc national, Conservatoire botanique) : pousse des jeunes arbres, graines des oiseaux, rejets par souche, part oubliée à chaque passage, jours de travail pour le goyavier et la vigne, mort des grands arbres.

## Limites
Trois plantes seulement (ni tabac bœuf, ni troène, ni jamrosat). La mouche bleue n'agit que dans les Bas. Un seul carré, un seul cyclone. Ce n'est ni une prévision, ni le devis d'un chantier, ni un mode d'emploi pour arracher seul en forêt. Mesuré dans Chromium (rendu logiciel) seulement, jusqu'à 4,4 millions de triangles en qualité moyenne (3,4 pour la même forêt sans envahissantes) : fluidité non mesurée, non testé sur iPhone ni iPad. Ressemblance jugée à l'œil ; les pages regardées sont dans `references.json`, sans auteurs relevés, donc rien n'y est réutilisable.

## Tests
`tests/kwfx-envahissantes.test.cjs`, `tests/kwfx-envahissantes-labo-browser.cjs`, `tests/directeur-envahissantes-browser.py`, `tests/artefact-envahissantes-browser.cjs`.
