# KwFX Patine : la matière et le temps

Version 1.0, 23 décembre 2026. Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-patine.js` (`KwFX_PATINE`), option `patine` du Cœur, savoir inscrit par le module. Labo `jeux/objets3d-labo/index.html`, « Les objets de Villèle » (outil, pas un jeu : ni score, ni minuteur, ni voix).

Demande de KWélafé : la qualité des labos « Mer et houle » et « Volcan et lave » dans les autres labos, avec des sources de La Réunion seulement. Même méthode : on calcule d'abord, l'image obéit au calcul.

## Ce que ça fait

Un objet est posé quelque part sur l'île (Sainte-Rose, Le Port, Plaine des Palmistes, Cilaos, dans la kaz) et vieillit de zéro à cent ans.

1. **L'eau.** Sur la vraie forme de l'objet, le module suit la pluie : ce qui est arrosé, ce qui coule, les creux où elle reste, les bords d'où elle goutte, et le récipient qu'elle remplit.
2. **Le métal perdu.** Le sel et l'humidité du lieu donnent une vitesse, en microns la première année, puis une loi dans le temps. Le fer finit percé.
3. **La main et le feu.** La main lustre là où elle se pose, la flamme noircit ce qu'elle lèche.
4. **La matière.** Dix recettes three.js suivent ces chiffres : fonte, fer forgé, cuivre, soudure, zinc, bois, bois noirci, basalte, terre cuite, terre vernissée.

Dans le labo : huit objets, cinq endroits, curseur du temps, varangue, objet frotté et huilé, noir du feu, pluie, « Deux mois dehors » (le récipient se remplit averse par averse, avec le rappel de l'ARS sur les moustiques), doigt qui frotte le métal, « Comme au musée ».

## Dans un jeu

```js
const r = await KwFX_OBJETS.charger(THREE, GLTFLoader, 'marmite', { niveau: 'jeu', base: '../objets3d-labo/objets/' });
const V = KwFX_PATINE.creer({ THREE, objet: r.objet, fiche: KwFX_OBJETS.fiche('marmite') });
V.regler({ lieu: 'sainte-rose', ans: 40, abri: 0, soin: 0, feu: .6, pluie: 0, litres: 0 });
V.maj(dt);
```

Pour un modèle qui n'a pas de fiche : `creer({ THREE, objet, matieres: { 'Mon fer': 'fer', '*': 'bois' }, fibre: { planche: [1, 0, 0] }, bulles: .2, reflets: 2.6 })`. Les champs sont alors calculés à l'ouverture (quelques secondes pour un gros modèle). `outils/objets3d/champs.cjs` les calcule à l'avance et les écrit dans le fichier.

Autres fonctions : `V.dire()` (métal perdu), `V.frotter(point, rayon, force)`, `V.salir()`, `V.gouttes(n)`, `V.liberer()` ; en calcul pur : `perte(metal, lieu, ans, { soin, abri })`, `duree(metal, lieu, microns)`, `vitesse`, `classe`, `poids`, `recipient`, `remplir(recipient, lieu, jours)`.

`?patine=0` coupe le rendu. WebGLRenderer seulement. `scene.environmentIntensity` à 0,2 ou moins avec KwFX Chaîne, sinon le bleu du ciel teinte tout.

## Les huit objets

Modelés dans Blender par `outils/objets3d/villele.py` (`.blend` gardés dans `outils/objets3d/blend/`) d'après les notices et les photos du musée de Villèle, à Saint-Gilles-les-Hauts. Les photos (© Jacques Kuyten, 2020) sont regardées sur la page du musée : elles ne sont ni copiées ni publiées.

| Objet | Notice | Mesure du musée | Modèle | Silhouette |
|---|---|---|---|---|
| Marmite à trois pieds | 1989.96 | D 22, H 20,5 | 21,9 et 20,6 | 91,8 |
| Trépied | 1989.118 | D 24,5, H 37 | 24,4 et 37,5 | 78,9 |
| Karo | 1990.1 | L 21, H 20 | 21 et 20,5 | 81,7 |
| Chauffe-bain | 1989.116 | H 57, l 46 | 57,1 et 47 | 86,8 |
| Bandège | 1989.113 | H 19,5, l 49, pied 36 | 19,6, 49,7 et 36,7 | 95,8 |
| Moulin mayi | 1989.126 | D 41,5, H 41 | 41,4 et 40,8 | 95,1 |
| Pilon et kalou | 1989.103 | 47,5 × 22, 97,5 × 5 | 48 × 21,9, 96,9 | 78,3 |
| Jarre de Biot | 1989.107 | H 56, D 37 | 56 et 37 | 96,6 |

La silhouette compare une seule photo : les faces cachées sont devinées. Poids et contenances sont calculés sur la forme (marmite 5,1 kg et 4,5 L, jarre 24 kg et 62 L) : le musée ne les donne pas.

## D'où viennent les chiffres

- **Aucune mesure de corrosion publiée n'a été trouvée pour La Réunion.** Le CIRBAT y a lancé une cartographie le 9 février 2022, ses résultats n'ont pas été trouvés. Le labo le dit à l'écran.
- La loi du sel et l'acier : mesures de Seechurn, Wharton et Surnam à Maurice (université de Southampton).
- Classes d'air et perte au fil des années : ISO 9223 et ISO 9224.
- Pluie : stations de Météo-France (Le Port 636 mm, Cilaos 1 905, Plaine des Palmistes 4 634, Gros Piton Sainte-Rose 3 773).
- Moustiques : ARS La Réunion, vider ce qui retient l'eau au moins une fois par semaine.
- Ligne des montagnes : relief de la carte 3D, calculée par `outils/objets3d/horizons.py`.

Fer nu, première année, calculé : Sainte-Rose environ 220 microns, Plaine des Palmistes 16, Le Port 14, Cilaos 5, dans la kaz moins de 1.

## Repères à valider

Humidité, nombre d'averses, évaporation, effet de l'huile (vingt fois moins de perte) et de la varangue (0,6), épaisseur de la fonte (4 à 5 mm), couleurs réglées à l'œil sur les photos, mousse, lichen et poussière. Le lieu (roche plate, murette, kaz, varangue) est inventé.

## Limites

- La côte de Sainte-Rose est plus raide que celles mesurées à Maurice : l'écart n'est pas connu.
- Un métal percé disparaît par endroits, il ne plie pas et ne tombe pas.
- Pas de son dans le module ; dans le Directeur, la pluie vient de la sonothèque.
- Aucun jeu branché. Aucun moteur modifié.
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, réalisme jugé à l'œil sur captures, fluidité non mesurée, non testé sur iPhone ni iPad.

## Refaire

```
python3 -I outils/objets3d/villele.py          # les huit objets (Blender, module bpy)
python3 -I outils/objets3d/decor.py            # la roche, la murette, la kaz, la varangue
node outils/objets3d/champs.cjs                # champs, mesures, poids, contenances
python3 -I outils/objets3d/horizons.py         # la ligne des montagnes
node outils/objets3d/liste.cjs                 # la liste de l'atelier
```

Tests : `tests/kwfx-patine.test.cjs`, `tests/objets-villele-browser.cjs` (`--vite` sans la belle qualité), `tests/directeur-villele-browser.py`.
