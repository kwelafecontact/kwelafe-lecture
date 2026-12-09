# KwFX_HYDRO : hydrographie réelle de La Réunion

Module : `kwelafe-fx-hydro-reunion.js` (v1.0, 7 déc. 2026). Test : `node outils/tester-hydro-reunion.mjs`.

## À quoi ça sert
`RELIEF.reseau` déduit les rivières du relief : le réseau est plausible, pas la carte réelle. Ce module range les **vrais** points nommés et mesure l'écart.

- `RIVIERES` : 8 embouchures + 1 point du cours de la Langevin (embouchure non trouvée) (Galets, Mât, Remparts, Marsouins, Pluies, Saint-Denis, Est, Roches), avec longueur et source.
- `CHUTES` : Cascade Langevin (Grand Galet, 45 m), Niagara, Takamaka, Anse des Cascades, Trou Noir, Biberon (250 m), Grand Bassin (Trou Noir : UTM 40S 359169 ; 7640499 converti en WGS84). `haut: null` quand la hauteur n'est pas établie.
- `BASSINS` : Aigrettes, Malheur, La Paix, La Mer, Bœuf, Grand Étang.
- `ecarts(lieux, pts, conv)`, `bilan(liste, tolKm)`, `ancrer(lieu, pts, conv, rayonKm)`, `plusProche`.

## Règles
1. Un lieu nommé est posé à ses coordonnées publiées.
2. Mesurer avant de déclarer « conforme ».
3. Ancrer sur le tracé si un tracé passe à moins du rayon ; sinon garder la position réelle et le dire.
4. Deux sources divergentes (Voile de la Mariée : filets de 1 000 m d'altitude, chute visible d'environ 20 m) : garder les deux, ne rien inventer.
5. Retirer les chutes calculées qui doublent une chute nommée à moins de 1,2 km.

## Mesure sur Paille-en-queue (7 déc. 2026)
Embouchures : 7 sur 8 à moins de 0,4 km du tracé calculé ; Remparts à 1,2 km (gorge profonde, tracé décalé). Chutes ancrées : Niagara 0,12 km, Takamaka 0,39 km, Langevin 1,9 km (ancrée sur le tracé le plus proche, à moins de 2,5 km). Anse des Cascades : aucun tracé à moins de 10 km, gardée à sa position réelle. Bassins : 0,11 à 0,2 km d'un tracé.

## Encore sans coordonnées publiées trouvées
Embouchures des rivières Saint-Étienne, Sainte-Suzanne, Saint-Jean, Langevin ; Bassin Bleu (Cilaos), Cormoran, Nicole. À ajouter dès qu'une source donne leurs coordonnées.

Note : une page de tourisme donne la cascade Langevin à -21.2467, 55.6605, à 7 km des deux autres sources (Wikipedia, cascadesdefrance) qui concordent à 55 m : valeur écartée.
