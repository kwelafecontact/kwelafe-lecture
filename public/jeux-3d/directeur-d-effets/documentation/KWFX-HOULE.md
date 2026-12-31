# KwFX Houle : la mer de La Réunion, du large à la barrière de corail (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium (rendu logiciel) seulement. **Non testé sur iPhone ni iPad.** Aucun chiffre de fluidité. Aucun jeu ne s'en sert encore.

Demande de KWélafé (22 décembre 2026) : ajouter des labos au Directeur d'effets, « dans l'ordre ». Celui-ci est le deuxième des sept : Mer et houle.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-houle.js` (`KwFX_HOULE` 1.1), option `houle` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo `jeux/kwfx-houle-labo/` (outil, pas un jeu) et labo « Mer et houle » du Directeur d'effets (famille « Météo et eau », après l'Eau claire).

Deux parties, séparées exprès :

- **L'état de mer**, du calcul pur, qui se teste sans navigateur. La mer se règle comme dans un bulletin : hauteur significative, période, direction d'où vient la houle, vent. Le module en tire des trains d'ondes (la houle, serrée autour de sa période et de sa direction ; la mer du vent, plus courte et plus étalée) dont la somme retrouve la hauteur demandée. La théorie linéaire des vagues donne la longueur, la vitesse, le gonflement sur les petits fonds et le déferlement.
- **Le rendu**, qui se pose dans une scène three.js (WebGLRenderer). Un maillage en anneaux suit l'œil : fin tout près, large au loin. Le clapot trop fin pour le maillage est calculé au pixel. La mer renvoie le ciel, le soleil y trace son chemin, le vent y pose ses moutons.

Entre les deux, **la carte du fond**. Le jeu donne une grille d'altitudes (négatives sous la mer). Pour chaque point, le module remonte le chemin de la houle jusqu'au large et calcule ce qu'il en reste : elle ralentit et se resserre sur les petits fonds, gonfle, déferle dès qu'elle dépasse 0,78 fois la profondeur, et ne retrouve pas derrière le récif ce qu'elle a perdu dessus. C'est ce calcul qui laisse le lagon calme derrière la barrière, et qui met une côte à l'abri quand la houle vient de la terre.

## Mode d'emploi

```js
// kwelafe-fx-houle.js chargé (option « houle » du Cœur : data-kw-options="houle")
const E = KwFX_HOULE.etat({ type: 'australe' });      // ou { hauteur: 2.2, periode: 8.5, direction: 110, vent: 35, ventDir: 110 }
E.resume();                                           // nom, hauteur, période, longueur, vitesse, état de la mer (échelle de Douglas)
E.locale(0.4);                                        // la houle par 40 cm de fond : gonflement, hauteur, deferle
KwFX_HOULE.longueur(15); KwFX_HOULE.celerite(15);     // 351 m et 23,4 m/s en eau profonde

const fond = { l, h, pas, origine: [x0, z0], z, nature };   // z : altitudes en mètres, négatives sous la mer ; nature : 0 sable, 127 corail, 255 basalte
const V = KwFX_HOULE.creer({ THREE, scene, etat: E, fond, qualite: 1 });   // qualite 0, 1 ou 2 ; rend null si ?houle=0

// dans la boucle du jeu, avant le dessin
V.soleil(direction, couleur, force); V.ciel(haut, bas);
V.maj(dt, camera.position.x, camera.position.z);      // le maillage fin se place là
barque.position.y = V.hauteur(barque.position.x, barque.position.z);   // la même mer pour le dessin et pour le jeu

V.changer(KwFX_HOULE.etat({ type: 'cyclonique' }));   // une autre mer, sans refaire le maillage
V.regler({ gain: 2.6, jour: 1, ecume: 1 });           // gain : avec KwFX Chaîne, environ 2,6 ; sans elle, 1
V.facteur(x, z); V.fond(x, z);                        // la part de la houle qui arrive là, et la profondeur
V.liberer();
```

Direction : celle d'où **vient** la houle, en degrés de boussole (0 = du nord, 90 = de l'est, 225 = du sud-ouest). Est = +x, nord = -z.

Les quatre mers types (`KwFX_HOULE.types()`) :

| Type | Hauteur | Période | Vient du | Vent | Preuve |
|---|---|---|---|---|---|
| `lagon` (mer belle) | 0,4 m | 6 s | sud-ouest | 12 km/h | repère |
| `alize` (houle d'alizé) | 2,2 m | 8,5 s | est-sud-est | 35 km/h | repère |
| `australe` (houle australe) | 4,5 m | 15 s | sud-ouest | 15 km/h | source : avis de houle de Météo-France du 6 juillet 2020 |
| `cyclonique` (houle cyclonique) | 6 m | 12 s | nord-nord-est | 100 km/h | repère |

Sans carte du fond (`fond` absent), c'est la pleine mer. Hors de la carte, le bord se prolonge : la côte continue tout droit jusqu'à l'horizon.

## Le labo

`jeux/kwfx-houle-labo/index.html`. Six scénarios (lagon calme, houle australe, alizé sur la côte au vent, houle cyclonique, soleil couchant, au large), cinq curseurs (hauteur, période, direction, vent, heure), quatre vues (rivage, récif, avion, ras de l'eau), trois côtes (lagon de l'Ouest et sa barrière, côte au vent en falaise de basalte, pleine mer), un bouton pour arrêter le temps, le code à copier.

**Les côtes du labo sont inventées.** Elles reprennent la forme des récifs frangeants de l'Ouest (pente externe, crête, platier, dépression d'arrière-récif, passe, plage) et des falaises de la côte au vent ; ce ne sont pas des lieux réels. Le panneau le dit.

Adresse : `?sc=australe` choisit le scénario, `?qualite=0|1|2`, `?chaine=0` enlève la chaîne de rendu (ciel uni), `?houle=0` coupe le rendu de la mer, `?pause=1` arrête la boucle (les tests appellent `KwHouleLabo.dessiner()`).

Au ras de l'eau, l'œil flotte : il monte et descend avec la houle et ne passe jamais sous la surface.

## Règles (inscrites dans la mémoire d'iakwfx)

1. La hauteur est la hauteur significative des bulletins : les plus grosses vagues font près du double. Le dire quand un chiffre s'affiche.
2. Les types de mer sont des repères sauf la houle australe. Ce n'est pas un outil de prévision : en cas de houle, seule la vigilance de Météo-France compte.
3. La direction est celle d'où vient la houle, comme dans les bulletins. Une côte tournée de l'autre côté est à l'abri.
4. Une houle longue est régulière et lisse ; c'est le vent qui fait le clapot et les moutons. Pas d'écume partout par mer belle.
5. La houle déferle sur la barrière, pas dans le lagon : le lagon reste calme derrière le récif.
6. Pour faire flotter un objet, lire `V.hauteur(x, z)` : la même mer pour le dessin et pour le jeu.
7. Régler la lumière avec le gain et la force du soleil : un sable trop éclairé devient blanc et passe pour de l'écume.
8. WebGLRenderer seulement. Une seule mer par scène ; ne pas l'empiler avec `fx.mer3d`, `fx.marine` ni l'eau de `KwFX_TSL`. Avec KwFX Chaîne : `sol: false`, `ombres: false`, pas de reflets d'écran sur la mer.
9. Ton doux : la mer se respecte. Pas de noyade ni de bateau brisé à l'écran.
10. Pas de son dans le module : le jeu joue ses bruitages de mer (sonothèque du Directeur ou ElevenLabs, jamais de voix).

## Comment c'est fait

- **Les trains d'ondes.** La houle : des périodes à 15 % autour de la période de pic, des directions serrées. La mer du vent : spectre de Pierson et Moskowitz, réduit parce que près d'une île le vent n'a pas la place de lever toute sa mer (repère). Chaque groupe est remis à l'échelle pour que la hauteur significative mesurée sur la surface retrouve la hauteur demandée. En qualité légère, `E.pour(n)` garde des trains des deux groupes et leur hauteur.
- **Le chemin de la houle** (`KwFX_HOULE.abri`). Pour chaque case de la carte, on remonte vers le large, puis on redescend : gonflement (coefficient de la théorie linéaire, en version rapide), déferlement à 0,78 fois la profondeur, hauteur perdue qui devient de l'écume et s'efface en 45 m (repère), retard de phase pris sur les petits fonds (formule d'Eckart). Ce retard resserre les crêtes et les couche le long du récif, comme le fait la réfraction, sans que l'énergie tourne.
- **Le maillage** : des anneaux de plus en plus larges autour du point donné à `V.maj`. Chaque train n'est porté par le maillage que si la maille est assez fine pour lui ; le reste passe dans le calcul au pixel.
- **Au pixel** : la pente de tous les trains, chacun filtré selon sa direction et la taille du pixel au sol (pas de moiré à l'horizon) ; de petits trains de vaguelettes pointues dont la pente totale suit le vent (Cox et Munk) ; ce que le pixel ne peut plus montrer devient de la rugosité, qui élargit l'éclat du soleil et adoucit le reflet (une mer rugueuse ne fait pas miroir à l'horizon).
- **La couleur de l'eau** : le fond vu à travers l'eau (sable ridé, pâtés de corail, basalte, filet de lumière), absorbé sur l'aller et le retour de la lumière ; le bleu du large au-delà. Sous la crête il y a plus d'eau que sous le creux : la vague se lit dans la couleur.
- **L'écume**, de trois origines : les moutons, dont la part de mer suit le vent (loi de Monahan, bornée à 10 %) ; le rouleau, là où la houle est à sa limite ; la nappe que le déferlement laisse derrière lui. Elle se dessine en dentelle. Par vent de tempête, elle s'étire en traînées dans le lit du vent.
- **La terre** : la même carte, au-dessus de l'eau. Sable sec et sable mouillé qui renvoie le ciel, basalte, végétation sur les pentes douces, falaise nue.

## Sources

- Houle australe : fiches « événements remarquables » de la DEAL Réunion (mai 2007, juillet 2017, juin 2022 : 5,4 m de hauteur significative et 8,5 m au maximum au large de Saint-Louis) ; avis de houle de Météo-France du 6 juillet 2020 (4,5 à 5 m, période de 15 à 16 s).
- Houle cyclonique : supports de formation de Météo-France pour l'OMM (la houle s'échappe du cyclone et le précède).
- Récif frangeant de Saint-Gilles et de La Saline : fiches d'habitats de la DEAL Réunion (platier et dépression d'arrière-récif vers 1 m de fond, haut de pente externe de 3 à 5 m, éperons et sillons de 5 à 15 m) ; lagons larges de 100 à 500 m.
- Théorie linéaire des vagues, formule d'Eckart, critère de déferlement de McCowan (0,78), spectre de Pierson et Moskowitz, pente des vaguelettes de Cox et Munk, part de mer blanche de Monahan, échelle de Douglas : littérature publique.
- Rendu : principes des notes de cours de J. Tessendorf (« Simulating Ocean Water »), du reflet d'une mer rugueuse d'E. Bruneton, de l'écume par le pli de la surface. Aucun code repris.
- three.js : tableaux d'uniformes et texture de données en demi-flottants vérifiés dans la documentation à jour (Context7) avant d'écrire le rendu.

## Ce qui est mesuré

- `tests/kwfx-houle.test.cjs` (Node, 14 tests) : la théorie linéaire (351 m et 23,4 m/s pour 15 s en eau profonde, la houle ralentit et gonfle sur les petits fonds), la hauteur significative retrouvée sur la surface simulée pour les quatre mers types, la direction, le déferlement, l'échelle de Douglas, `pour(n)`, l'abri (la houle déferle sur la barrière, le lagon reste calme, l'écume s'efface vers la plage, la terre abrite), le repli hors navigateur.
- `tests/kwfx-houle-labo-browser.cjs` (Chromium, rendu logiciel, paysage et portrait) : la mer se dessine, les six scénarios se lancent, la houle australe garde plus de 3,5 m au large et moins de 60 cm dans le lagon, l'écume du déferlement se voit d'avion, la mer bouge puis s'arrête avec le temps, la côte au vent reçoit la houle entière ou reste à l'abri, l'œil reste au-dessus de l'eau, `?houle=0` coupe le rendu sans erreur, un passage avec la chaîne de rendu. Captures dans `tests/captures-houle/`.
- `tests/directeur-houle-browser.py` : le labo dans le Directeur (page du dépôt et copie de Studio, paysage et portrait).

Le réalisme est jugé à l'œil sur ces captures. Rien n'est mesuré contre des photos ni contre des relevés de houle.

## Limites

- Types de mer en repères, sauf la houle australe. La mer du vent est une formule simple, bornée près de l'île ; par vent de cyclone elle donne des vagues longues.
- Les crêtes ralentissent et se resserrent sur les petits fonds, mais l'énergie ne tourne pas : pas de réfraction complète, pas de diffraction derrière une pointe, pas de courant, pas de marée.
- Pas de rouleau qui se referme ni d'embruns : le déferlement est une écume qui avance. La vague ne dépasse jamais ce que le fond porte : vus de la plage, les rouleaux de la barrière sont bas.
- Les moutons sont posés par paquets selon le vent, pas par le calcul du déferlement de chaque vague.
- La phase des vaguelettes du vent est brouillée au pixel : leur dessin et `V.hauteur` diffèrent de quelques centimètres.
- Le soleil du labo suit `KwFX_PLATEAU.soleilDe` (lever à l'est, coucher à l'ouest, course en repère).
- Sans la chaîne de rendu, le ciel est une couleur unie. Avec elle, le ciel couvert d'un cyclone reste clair.
- Les côtes du labo sont inventées.
- Calcul au pixel lourd (jusqu'à 20 trains, 16 vaguelettes et plusieurs bruits) : coût non mesuré sur tablette ; trois qualités.
- Mesuré dans Chromium (rendu logiciel) seulement. Non testé sur iPhone ni iPad. Aucun jeu branché. Pas de son.

## Version 1.1 (24 décembre 2026)

Option `niveau` : la mer peut être posée plus bas ou plus haut que zéro dans la scène, la profondeur se compte toujours depuis la mer. Demandée par la route d'essai du labo des véhicules, où un ponton et des barques sont posés sur ce lagon. Sans cette option, rien ne change.

## Version 1.3 : le large prend la suite (31 décembre 2026)

Au-delà des bords de la carte du fond, le module prolonge la côte tout droit. Là où la vraie côte tourne, cela dessinait une plage grise et de l'écume en pleine mer : dans Papang, sous le viaduc de la Route du Littoral. L'option `large` (en mètres) fait passer à l'eau profonde (60 m supposés) sur cette distance, pour l'image comme pour `hauteur`, `fond` et `facteur`. Sans elle, rien ne change. Papang la met à 250 dans toutes ses villes, et la carte de la mer de Saint-Denis va maintenant 7,5 km plus à l'ouest, jusqu'au bout de la Route du Littoral. Contrôlé sur captures avant et après, dans Chromium (rendu logiciel) seulement, non testé sur iPhone/iPad.
