
## Hydrographie (v1.9)
`RELIEF.reseau(land,o)` : priority-flood depuis la mer, accumulation D8 pondérée par la pluie, `sec(px,py)` pour les zones sèches, rivières au-dessus de `seuil`, chutes aux marches de relief (`chuteMin`, espacement `ecartChutes`). Retourne `{rivieres, chutes, maille}`. Réseau plausible, non cartographique. Test : `node outils/tester-vol.mjs`.
