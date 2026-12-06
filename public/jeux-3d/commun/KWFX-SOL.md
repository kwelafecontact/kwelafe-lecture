# KwFX Sol v1.0 « Sol péi » (6 décembre 2026)

Module du cœur de KwFX : `commun/kwelafe-fx-sol.js`. Savoir associé dans la mémoire d'iakwfx : `commun/kwelafe-fx-iakwfx-savoirs.js` (`KwFX.iakwfx.savoirs`). Test : `node outils/tester-sol.mjs`.

Né du jeu « Marcher sur l'île », mais écrit pour TOUS les jeux : rien n'y dépend de ce jeu (unités du monde et exagération verticale en paramètres).

## Utilisation
```js
// après three et le matériau du relief (MeshStandardMaterial)
const sol = KwFX_SOL.appliquer(THREE, renderer, materiauRelief, { petit: estTelephone, metre: 0.001, exageration: 1.35 });
sol.regler({ montant: 1, relief: 5.5e-5 }); sol.liberer();
// ou avec le moteur : fx.sol().appliquer(...)   ·   tout le savoir : KwFX_SOL.savoir  ou  KwFX.iakwfx.savoirs.consulter('sol')
```
`?sol=0` dans « Marcher sur l'île » coupe le sol détaillé (pour comparer).

## Ce que KwFX sait maintenant des sols de La Réunion
Sept sols : basalte et scories, sable noir à olivines, sable corallien, sol rouge, humus de forêt, herbe, lapilli (altitudes, couleurs, règles de choix et sources : `KwFX_SOL.savoir.types` et `.sources`). Principe : on garde la couleur de la carte satellite et on la module avec le grain du sol vrai, choisi par altitude, pente et couleur (jamais par l'altitude seule : elle dessine des bandes).

## Règles apprises (à reproduire dans les prochains jeux)
1. Mélanger, ne pas remplacer la couleur de la carte.
2. Altitude + pente + couleur ; la pente forte va vers le basalte.
3. Trois échelles (3 m, 45 m, 700 m) et deux copies tournées de la texture contre le carrelage.
4. Quatre couches dans une texture RGBA : un échantillon par échelle (iPhone).
5. Petit relief calculé dans le shader (coupé sur téléphone), détail fin coupé vers 500 m.
6. Tout est fabriqué par le code : aucun droit d'image à vérifier.
7. Preuves : captures à ras du sol en plusieurs lieux, paysage et portrait, sans chevauchement.

## État et limites
- Testé : 18 tests natifs (texture sans couture, déterminisme, savoir, shader) ; captures Chrome sans carte graphique (SwiftShader) à Saint-Pierre, Grand Brûlé, volcan, Bourg-Murat, Plaine des Palmistes, Saint-Paul, Cilaos, vue haute, paysage et portrait.
- Non testé : vitesse et rendu sur iPhone et iPad. Le sol n'est pas une carte pédologique exacte : les types suivent la couleur satellite, l'altitude et la pente.
- Non Stable. Aucun déploiement sans accord.
## Prochains savoirs à ranger ici
Eau et rives (galets, vase), sentiers et traces de pas, herbe en instances proches, neige légère au Piton des Neiges, sol mouillé sous la pluie.
