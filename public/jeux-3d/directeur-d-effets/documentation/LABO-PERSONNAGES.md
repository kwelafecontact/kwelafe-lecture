# Labo « Personnages » (27 décembre 2026)

Page `jeux/personnages-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix), module `KwFX_PERSONNAGES` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-personnages.js`), option `personnages` du Cœur, onglet « Personnages » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché : Papang garde pour l'instant son propre `heroine.js`.

Les modèles restent dans `jeux/papang-aujourdhui/heroine/` (un seul exemplaire) : un modèle refait dans Blender s'améliore partout.

## S'en servir dans un jeu
```js
KwFX_PERSONNAGES.installer({ THREE, GLTFLoader, MeshoptDecoder, scene, sol: (x, z) => 0, base: '../papang-aujourdhui/heroine/' }).brancher(fx);
const p = fx.personnages.creer({ qui: 'gramoun', position: [0, 0, 0] }); await p.pret;
p.aller(3, 2); p.diriger(x, z, vite); p.geste('saluer'); p.reagir('sursaut', [x, z]); p.toucher('epaule', 1);
p.prendre('accroupi'); p.sauter(); p.temps = 'pluie'; p.vent = [11, 3]; p.regarder(point); p.vivre(true);
p.regler({ taille: 1.7, voute: 0.3 }); p.maj(dt); // maj à chaque image
```
Qui : `heroine`, `porteur`, `marchande`, `gramoun`, `jeune`. Longueurs en mètres ; `sol(x, z)` donne la hauteur du sol, `libre(x, z)` dit si la place est libre.

## Deux couches
1. **Mouvements capturés** (dans les modèles) : debout, marche, course, recul, saut, accroupi, allongé, ramper. ACCAD, Ohio State University, Female1, CC BY 3.0, crédit obligatoire. Les mêmes pour les cinq.
2. **Calcul par-dessus** (`p.ameliore = false` le coupe, bouton « Voir le mouvement d'origine ») :
   - avance de chaque marche mesurée sur le modèle, cadence réglée sur la vitesse ;
   - pieds posés sur la pente, bassin qui descend, genoux qui plient ; allongé, le corps descend jusqu'au sol ;
   - tête et yeux qui suivent, clignements, sourcils ; le modèle n'a pas d'os de visage, l'œil et la paupière tournent dans le programme de dessin ;
   - souffle et fatigue après la course ; secousses quand on le touche ;
   - panier de la marchande : son propre os, il pend et se balance ;
   - dix gestes, neuf réactions, cinq temps, huit réglages de caractère par personne.

## Règles
- Le mélangeur de Three.js ne réécrit pas un os dont la valeur n'a pas changé : rendre la pose capturée avant chaque `mix.update`, sinon les corrections s'ajoutent d'image en image.
- Une main qui tient quelque chose ne fait pas le geste : l'autre main le fait ; à deux mains, l'objet est posé (caché) le temps du geste.
- Nouveau geste : une ligne dans `GESTES` (place de la main, coude, doigts, paume), en longueurs de bras ou en mètres pour 1,70 m.

## Limites et suite
- Gestes et réactions **calculés, pas capturés** : à comparer à de vraies vidéos. Taille et caractère de chacun supposés.
- Pas encore : bouche et expressions (à faire dans Blender), robe, cheveux et bretelles qui flottent, s'asseoir, porter ou donner un objet, danser. Aucun pas de maloya n'a été inventé : il faut une vraie référence.
- Quand la marchande court, sa robe s'ouvre sur la jambe.
- Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad. Calcul : environ 0,15 ms par personne et par image sur le poste de contrôle.
- Page seule : `node outils/artefact-partie.cjs personnages <dossier>`. Tests : `tests/kwfx-personnages.test.cjs`, `tests/personnages-labo-browser.cjs`, `tests/directeur-personnages-browser.py`.
