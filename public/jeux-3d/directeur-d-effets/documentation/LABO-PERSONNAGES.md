# Labo « Personnages » (27 décembre 2026)

Page `jeux/personnages-labo/` (atelier, pas un jeu : ni score, ni récompense, ni voix), module `KwFX_PERSONNAGES` 1.12 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-personnages.js`), option `personnages` du Cœur, onglet « Personnages » du Directeur d'effets, famille « Créer en 3D ». Aucun jeu branché : Papang garde pour l'instant son propre `heroine.js`.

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

## La version légère et la foule (28 décembre 2026)
Méthode apprise de quatre modèles montrés par KWélafé (un seul morceau, une seule image, tout en triangles utiles) ; ni leur dessin ni leurs mouvements ne sont repris.
```js
const p = fx.personnages.creer({ qui: 'jeune', leger: true, teinte: 2.1, position: [4, 0, 2] }); // teinte : 0 à 6,28, tourne la couleur du haut
p.rythme = 2;                      // au loin : calculé une image sur deux
await p.changer('jeune', false);   // repasser au modèle détaillé
```
| | Détaillé | Léger |
|---|---|---|
| Héroïne | 138 333 triangles | 15 238, 1 morceau |
| Porteur | 58 470 | 11 493, 3 morceaux |
| Marchande | 61 648 | 12 252, 3 morceaux |
| Gramoun | 52 658 | 11 009, 2 morceaux |
| Jeune | 53 056 | 11 536, 2 morceaux |

- Même taille, mêmes places des mains, de la tête et des pieds : 1,4 cm d'écart au plus pendant un salut.
- Une seule image de 1024 points par personne, couleurs et ombre des plis cuites ensemble (Cycles). Dans une foule, formes et images ne sont lues qu'une fois ; ce qui sort de l'image n'est pas dessiné.
- Bertel, panier et bâton restent des morceaux à part, on peut les retirer.
- Refaire après tout changement d'un modèle détaillé : `KW_NPM=<dossier npm> node outils/personnages-blender/faire.cjs [nom]` (Blender `legers.py`, `.blend` gardés). Les mouvements sont recopiés du modèle détaillé, clé pour clé.
- Dans le labo : « Version légère » et « Beaucoup de monde » (15 à 33 personnes selon l'appareil).
- Les gens tirés au hasard ont leur version légère depuis la version 1.7 ; le « rendu plus vrai » ne s'applique qu'aux modèles détaillés.
- Limites : les versions légères des cinq n'ont ni clignement ni expression (celles des gens au hasard, si, depuis la version 1.10) ; cheveux bouclés de l'héroïne en une masse, visage moins fin de tout près : garder le modèle détaillé pour qui on regarde. Tailles et teintes de la foule calculées, pas relevées. Fluidité non mesurée sur iPhone ni iPad.

## Deux couches
1. **Mouvements capturés** (dans les modèles) : debout, marche, course, recul, saut, accroupi, allongé, ramper. ACCAD, Ohio State University, Female1, CC BY 3.0, crédit obligatoire. Marche, course et recul sont propres à chacun depuis la version 1.6 ; le reste est commun aux cinq.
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
- Pas encore : robe, cheveux et bretelles qui flottent, s'asseoir, porter ou donner un objet, danser. Aucun pas de maloya n'a été inventé : il faut une vraie référence.
- Quand la marchande court, sa robe s'ouvre sur la jambe.
- Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad. Calcul : environ 0,15 ms par personne et par image sur le poste de contrôle.
- Page seule : `node outils/artefact-partie.cjs personnages <dossier>`. Tests : `tests/kwfx-personnages.test.cjs`, `tests/personnages-labo-browser.cjs`, `tests/directeur-personnages-browser.py`.

## Version 1.1 : la posture et la douceur des gestes (27 décembre 2026)
Signalé par KWélafé : un déhanché au repos, des gestes saccadés. Mesuré : la capture de repos d'ACCAD, la même pour les cinq, penchait le bassin de 15,5° d'un côté et 9,5° de l'autre, le décalait de 13 cm et pliait un genou jusqu'à 44°.
- **Debout** : cette capture n'est plus jouée. La station est calculée à l'ouverture (`fabriquerDebout`) : corps moyen de la marche, bassin d'aplomb, talons à 17 cm et 14° entre les pieds (McIlroy et Maki, 1997, 262 personnes, mesures pour 1,70 m). Un léger flottement, et le poids passe d'un pied à l'autre toutes les 9 à 20 s (repères ; plus rare pour le gramoun, Prado et coll. 2011 : quatre fois moins de grands transferts chez les aînés). Réglage « Déhanché au repos », à zéro.
- **Marche** : bassin moins balancé (réglage par personnage), pieds posés droit devant (quatre modèles avaient les deux pieds tournés d'environ 17° du même côté). Debout, marche et course se mélangent selon la vitesse sur un seul pas ; petits pas au départ, à l'arrêt et en tournant.
- **Gestes** : vitesse en cloche (Flash et Hogan, 1985), trajet en arc, regard puis dos puis bras puis main, seconde main un peu après la première. Un geste coupé s'efface depuis là où il en est.
- **Mesures** (accélération la plus forte d'une main, gramoun) : geste interrompu 892 à 33 m/s² ; se relever 298 à 20 ; ramasser 157 à 54 ; debout 11 à 1.
- **Limites** : la course garde des accélérations fortes (178 m/s² au plus) ; temps, amplitudes et décalages des gestes sont des repères ; le bâton du porteur ne touche pas le sol ; pas testé sur iPhone ni iPad. Papang garde ses anciens mouvements.


## Version 1.2 : ossature, saut, mains, peau, parcours et têtes (27 décembre 2026)
Demandes de KWélafé, le même soir.
- **Ossature** : deux os de torsion par avant-bras, un par bras ; le volume du corps habillé est relevé sur chaque modèle et les bras n'y entrent plus (course de l'héroïne : 6,4 cm avant, 0,1 après). Reste jusqu'à quelques centimètres, un instant, dans des gestes rapides de la marchande et du porteur. `P.ossature = false` rend l'ancien.
- **Saut en courant** (`P.sauter()`) : appel, vol en vraie chute, réception sur l'autre pied. Avec `P.agile = true` et `haut(x, z)`, il voit venir un obstacle de 8 à 42 cm et règle ses derniers pas. Vingt sauts sur vingt passent le tronc (31 cm) sans le toucher.
- **Mains** : chaque phalange se plie sur sa charnière, de l'index au petit doigt.
- **Peau** : couleur et relief en 2048 points (`jeux/commun/peau/`, `outils/personnages/peau.py`), à partir de peaux MakeHuman CC0. Le teint de chacun est un choix.
- **Parcours** : perron et tronc faits dans Blender (`outils/personnages/parcours.py`, `.blend` gardé), kiosque, bancs et muret du labo des kaz, letchis de la réserve.
- **Têtes** : module `KwFX_PNJ` 1.0 (`monde`, `creer`, `eviter`) : champ de vue, mémoire, quatre envies (repos, compagnie, curiosité, gourmandise), choix par notes, chemin sur grille de 25 cm, évitement prédictif, places réservées, conversations où l'on se dit ce qu'on connaît. `t.ordre(genre, id)` demande une chose précise. **Ce sont des règles écrites, pas une intelligence qui comprend.** Envies et vitesses : repères.
Un jeu donne `sol(x, z)`, `haut(x, z)` et la liste de ses objets (`places`, `siege`, `voir`, `traverse`).
Tests : `tests/kwfx-pnj.test.cjs`, `tests/kwfx-personnages.test.cjs`, `tests/personnages-labo-browser.cjs` (97 contrôles). Mesuré dans Chromium seulement, non testé sur iPhone/iPad.

## Des personnes tirées au hasard : KwFX Générateur 1.0 (27 décembre 2026)
But final donné par KWélafé : des personnages au hasard, avec des vêtements qui rappellent La Réunion, réutilisables dans les autres jeux. Premier lot fait.
- `KwFX_GENERATEUR.tirer(42)` rend une fiche en calcul pur ; **la même graine redonne toujours la même personne**. `fx.personnages.creer({ fiche })` la fait vivre comme les cinq autres (marche, gestes, réactions, `KwFX_PNJ`, `KwFX_VIVANT`). Il faut `kwelafe-fx-generateur.js` et `garderobe: '../commun/garde-robe/'`. Options : `tirer(n, { homme, age, tenue: { haut: 'chemise' }, coupe, barbe, teint, taille })`.
- Corps : une somme de formes (sexe, âge de 18 à 88 ans, corpulence, muscle, trois pôles de visage mêlés, 26 traits) de MakeHuman / MPFB, données CC0. Même squelette de 53 os pour tous.
- Garde-robe : tee-shirt, débardeur, chemisette, corsage à volant, pantalon, short, jupe, jupe longue à grand volant, savates deux doigts, baskets, chapeau de paille, capeline en vacoa, feutre, casquette, bertel. Dix coiffures, trois barbes, quatorze tissus fleuris (ceux du Tapis mendiant), carreaux, rayures et pois tissés fil par fil.
- Chaque point d'un vêtement est accroché à trois points de la peau : il suit n'importe quel corps. La peau couverte n'est pas dessinée. La jupe est repoussée par les cuisses et les mollets à chaque image.
- Refaire : `node outils/personnages/relever-formes.cjs`, puis `python3 outils/personnages/garde-robe/fabriquer.py` et `matieres.py` (`.blend` gardé). Une nouvelle pièce s'écrit dans `vetements.py`, se range dans `PLACE` (`fabriquer.py`) et dans `tirer`.
- Labo : « Nouveau personnage », « Changer sa tenue », « Des gens au hasard », « Son numéro » ; `?graine=42`.
- Règles : une tenue ne dépend jamais du visage ni du teint (un test le contrôle), aucune origine n'est nommée, adultes seulement.
- Limites : proportions du tirage en repères ; pas de saris ni de tenues de fête religieuse, pas d'enfants ; en courant, une jupe longue se tend entre les jambes ; environ 13 pièces dessinées par personne détaillée (une seule en version légère, 1.7) ; aucun jeu branché ; mesuré dans Chromium seulement, non testé sur iPhone/iPad.
Tests : `tests/kwfx-generateur.test.cjs`, `tests/personnages-labo-browser.cjs`.

## Le rendu plus vrai : KwFX Vivant 1.0 (27 décembre 2026)
Demande de KWélafé : « une version d'effet DLSS pour les personnages ». Le vrai DLSS 5 de NVIDIA est un réseau de neurones pour cartes GeForce RTX : impossible dans un navigateur ou sur iPad, et rien n'en est repris. `KwFX_VIVANT` (`kwelafe-fx-vivant.js`, option `vivant` du Cœur) vise les mêmes points par le calcul. Ce n'est ni une IA ni un agrandissement d'image : il ne fait pas gagner de vitesse, il en coûte.
- Peau : bord de l'ombre doux et chaud, film gras, duvet, oreilles et doigts devant le soleil. Cheveux : reflets en travers du fil. Tissus : trame, bord clair, carrés de compression effacés sur les tissus unis. Vannerie : relief tiré de sa propre image. Œil mouillé.
- Creux, finesse de la chair et sens des cheveux relevés point par point : `node outils/personnages/relever-formes.cjs` puis `python3 outils/personnages/creux.py` (écrit `jeux/commun/peau/<qui>-creux.webp` et `creux.json`), **à refaire si un modèle change**. Les bras qui bougent ont en plus une ombre calculée par os.
- `P.vrai = 0..1` ; `P.rendu.coupure` coupe l'image en deux ; `?vivant=0` coupe. Dans le labo : curseur « Force » et « Comparer avant et après ».
- Limites : forces de lumière réglées à l'œil ; coût non mesuré sur appareil ; la chair fine s'éclaire même si un arbre cache le soleil ; mèches en cartes de la jeune toujours déchiquetées ; WebGLRenderer seulement ; Papang pas branché.

## Version 1.5 : les plis des vêtements (28 décembre 2026)
Accord de KWélafé après la comparaison avec quatre personnages de référence, dont rien n'est repris.
- **Plis** : chaque vêtement des cinq personnages est simulé comme une étoffe dans Blender, bras ballants puis coudes, hanches et genoux pliés. Le module passe d'une image à l'autre là où le corps plie. Curseur « Plis des vêtements » et « Comparer avant et après » dans le labo ; `P.plis`, `P.coupePlis`, `?plis=0`.
- **Héroïne** : la doublure du t-shirt perçait en éclats sombres quand le bras se levait. 1 250 triangles cachés retirés (`doublure.py`, `retirer-doublure.cjs`).
- **Gramoun** : la manche s'arrêtait net et laissait voir le vide. Elle finit par un revers (`revers.py`, `revers.blend`, `ajouter-revers.cjs`).
- Refaire : décoder les modèles, `plis.py <modèles> <travail> <nom> <haut|bas> <droit|plie>` pour chaque vêtement (2 à 10 minutes chacun), puis `plis_image.py` et `plis_blend.py`.
- Limites : relief de l'image, pas du contour ; deux poses seulement, donc pas de pli propre au dos courbé ni au bras levé très haut ; souplesse de chaque étoffe réglée à l'œil ; les modèles légers n'ont pas ces plis ; coût non mesuré sur appareil.

## Secours et services : KwFX Générateur 1.1 (28 décembre 2026)
Demande de KWélafé : ajouter les forces de secours et les agents ; leurs véhicules se feront ensuite dans le labo Véhicules.
- `KwFX_GENERATEUR.tirer(42, { metier: 'pompier' })`, liste dans `metiers()` : pompier, pompier_secours, ambulancier, samu, secouriste_montagne, gendarme, policier, policier_municipal, depanneur, agent_communal, eboueur, agent_routes. Ils vivent, marchent et réagissent comme les autres.
- Dix-sept pièces cousues dans Blender (`metiers.py`, `fabriquer_metiers.py`, `metiers.blend`) : veste de feu, blouson, polo, pantalon à bandes, treillis, cotte à bretelles, trois gilets, ceinture, ceinturon, gants, chaussures montantes, casque de feu, casque léger, képi, casquette. Rangées à part (`metiers.json`, `metiers.png`), lues seulement au premier métier.
- Les bandes sont taillées dans le vêtement lui-même, puis posées 2 mm au-dessus. Les mots sont dessinés par le jeu.
- Labo : section « Secours et services », « Toute l'équipe », « Quelqu'un d'autre » ; `?metier=gendarme&graine=12`.
- Règles : métier indépendant du sexe, du visage et du teint (un test le contrôle) ; aucun insigne officiel ; aucune arme.
- Corrigé au passage dans KwFX Vivant : des points noirs aux lèvres et aux yeux, vus de loin.
- Limites : seuls les pompiers ont été comparés à des photos libres, prises dans le Haut-Rhin ; toutes les autres tenues sont des repères. 45 000 à 80 000 triangles par personne : pas de version légère, donc pas encore de foule. Pas de matériel en main (lance, brancard). Usage commercial des mots « Police » et « Gendarmerie » à faire vérifier. Non testé sur iPhone/iPad, aucun jeu branché.

## Version 1.6 : à chacun sa démarche (28 décembre 2026)
Avant, les cinq jouaient la même capture ; chez quatre d'entre eux elle tournait même 1,25 fois trop lentement.

| Personnage | Capture | Pas, dos |
|---|---|---|
| Héroïne | ACCAD Female1, inchangée | 1,05 m/s |
| Porteur | ACCAD Male1 (40 %) et Male2 (60 %) ; course et recul : Male2 | long, coudes pliés |
| Marchande | la capture commune, une marche neutre et un peu de « WiggleHips » dans les jambes (100STYLE) | posé, hanches |
| Gramoun | 100STYLE « Neutral » (60 %) et « Old » (40 %) | petits pas, buste penché d'environ 13 degrés |
| Jeune | la capture commune et 100STYLE « Elated » (60 % jambes, 30 % bras) | ressort, bras libres |

- Outil : `outils/personnages/mouvements/` (`telecharger.py`, `bvh.py`, `adapter.py`, `fabriquer.py`). Résultat : `jeux/commun/mouvements/demarches.json` (118 Ko pour les quatre), chargé avec la peau (`mouvements` ou `peau` dans `installer`). `P.demarche` dit si elle est là, `?demarche=0` la coupe, « Voir le mouvement d'origine » montre l'ancienne.
- Contrôle de l'outil : la marche de l'héroïne refaite depuis la capture brute retombe à 2 ou 3 degrés près sur les cuisses et les tibias, et à la même vitesse (1,05 contre 1,03 m/s).
- Le gramoun se met à trotter dès 1,15 m/s (`trot`), les autres vers 1,9. Une main chargée s'écarte du corps plus lentement.
- Au repos, chacun a ses gestes préférés (`gestes`), choisis par nous.
- **Saut sur place refait** (signalé par KWélafé en vidéo) : le gramoun flottait 20 cm au-dessus du sol pendant toute l'action et tous finissaient par un pas en l'air. Les pieds restent plantés pendant l'élan, le corps suit une chute calculée (26 cm, 19 cm pour le gramoun, pieds pliés compris), et se reçoit au même endroit ; de la capture il reste le buste et les bras. S'accroupir et se relever, 18 cm trop haut chez le gramoun, sont recalés au chargement.
- Refaire ces fichiers si un squelette change ou si un modèle est remplacé.

Limites : dosages, choix des styles et inclinaison de la tête sont des repères, pas des habitants de l'île filmés ; les marches de 100STYLE sont jouées par un acteur. Accroupi, ramper et le haut du corps du saut restent communs.  Papang n'est pas branché. Non testé sur iPhone ni iPad.

## Version 1.7 : les gens tirés au hasard, comme les cinq (28 décembre 2026)
`KwFX_PERSONNAGES` 1.7 et `KwFX_GENERATEUR` 1.1. Une même graine redonne la même personne qu'avant ; seule sa vitesse change un peu si elle est âgée ou forte.
```js
const p = fx.personnages.creer({ fiche: KwFX_GENERATEUR.tirer(42), leger: true, position: [4, 0, 2] }); // pour la foule
await p.changer(p.fiche, false);   // la même personne, détaillée
```
- **Démarche** : cinq façons de marcher par sexe (posée, vive, aînée, lourde, fière), toutes en phase, mêlées selon `fiche.demarche`. L'âge et la corpulence comptent, jamais le visage, le teint ni la tenue (un test le contrôle). Fichier `jeux/commun/mouvements/demarches-hasard.json` (288 Ko), refait par `fabriquer.py ... hasard`. Sources : ACCAD et 100STYLE.
- **Plis** : tee-shirt, débardeur, chemisette, corsage, pantalon et short simulés dans Blender, droits puis pliés (`garde-robe/exporter-plis.cjs`, `plis.py`, `plis_image.py`), ajoutés aux coutures d'avant. Les jupes gardent leurs plis cousus.
- **Version légère** : 7 500 à 11 000 triangles au lieu de 47 000 à 67 000, un seul morceau au lieu de 10 à 16. Aucun point nouveau : une liste choisie parmi les points du modèle détaillé (`garde-robe/leger.cjs`), donc valable pour tous les corps. Les images de toute la foule tiennent dans deux piles (`leger-petit.webp`, `leger-grand.webp`).
- Labo : « Version légère » marche pour une personne tirée au hasard ; dans « Beaucoup de monde », deux personnes sur trois sont des inconnus, tous différents.
- Refaire `leger.cjs` après tout changement de la garde-robe, du corps ou des peaux.
- Limites : dosages des démarches choisis par nous ; de loin, pas de paupières, de dents ni de lèvres mobiles, l'ombre des plis ne suit pas la pose ; environ 0,2 ms de calcul par personne et par image et 80 à 100 ms pour en créer une sur le poste de contrôle ; fluidité non mesurée sur iPhone ni iPad. Papang pas branché.

Premier jeu servi par les personnes légères : Papang (28 décembre 2026), par `KwFX_PASSANTS` et `jeux/papang-aujourdhui/passants.js`.

## Danser : version 1.9 (28 décembre 2026)
`P.danser(f)` : `f(dt)` rend la pose du corps entier (mains, dos, bassin, `pivot`, `genoux`, `pieds`), `null` arrête en douceur. Premier usage : la ronde de maloya (`documentation/LABO-MALOYA.md`). KwFX Générateur 1.2 : la jupe s'ouvre en tournant et suit la main qui la tient ; sans danse, rien ne change.

## Discuter en groupe et sur un banc (28 décembre 2026)
Bouton « Discuter en groupe et sur un banc » : trois personnes debout en rond, deux assises, tirées au hasard. Le calcul est dans `KwFX_PASSANTS` 1.1 (`causerie`, `groupe`, `cercle`, `placesBanc`), donc réutilisable partout :
```js
const G = KwFX_PASSANTS.groupe({ corps: [p1, p2], places: KwFX_PASSANTS.placesBanc({ x, z, u: [1, 0], l: 2.2, p: 0.46, h: 0.47 }, 2), graine: 7 });
G.maj(dt, joueur); // puis p1.maj(dt), p2.maj(dt)
```
Limites : pas de voix (les lèvres bougent depuis la version 1.10) ; assise, une jupe longue se croise encore aux genoux.

## Expressions et paroles : version 1.10 (28 décembre 2026)
Demande de KWélafé : donner des expressions aux visages (sourire, surprise, paroles), puis en faire profiter les rues de Papang. Module `KwFX_VISAGES` 1.0 (`jeux/paille-en-queue/lib/commun/kwelafe-fx-visages.js`, option `visages` du Cœur), à charger **avant** `kwelafe-fx-personnages.js` ; sans lui, tout marche comme avant. `?visage=0` coupe.

```js
p.exprimer('sourire', { force: 0.8, duree: 3 });   // sans durée, elle reste ; null pour revenir au calme
p.parler('Bonzour ! Koman i lé ?');                // rend la durée ; p.parler(3) : trois secondes sans texte ; null pour se taire
p.humeur = 'content';                              // le fond du visage
```
- **Dix-sept muscles**, moyenne des trois tables d'expressions de MakeHuman (CC0) : une mimique ne dépend jamais du teint ni des traits. Table `jeux/commun/visage/` (125 Ko), faite par `outils/personnages/visages.py`. Elle est lue par la carte graphique : une seule pour toute la foule, chaque personne n'a que dix-sept nombres.
- **Qui en profite** : les cinq personnages détaillés (leurs points sont retrouvés par leur place dans l'image de la peau), les gens au hasard, détaillés et légers, barbe, moustache, dents, cils et sourcils compris. Pas les versions légères des cinq.
- **Onze expressions** : petit sourire, sourire, rire, surprise, inquiétude, tristesse, agacement, « ça sent mauvais », réflexion, soleil dans les yeux, effort. Les gestes et les réactions en montrent une tout seuls (saluer : sourire ; sursaut : surprise ; « ça suffit » : agacement), le temps et la fatigue aussi.
- **Paroles** : les formes de la bouche se lisent dans les lettres, en français et en créole, de façon simplifiée. Un m, un b ou un p ferme les lèvres. Une question lève les sourcils. **Aucune voix.**
- **Branché** : discussions en groupe (`KwFX_PASSANTS`), marché (`KwFX_MARCHE`), PNJ, et les passants de Papang.
- **Réglé à l'œil** : force de chaque expression, durée des sons, place des dents quand la bouche s'ouvre, ombre au fond de la bouche. À comparer à de vraies vidéos.
- **Limites** : pas de langue ; la version légère n'a pas de dents ; l'ombre portée ne suit pas la mimique ; fluidité non mesurée sur iPhone ni iPad.
- **Tests** : `tests/kwfx-visages.test.cjs`, `tests/personnages-labo-browser.cjs`, `tests/papang-groupes-browser.py`.

## Coups de pied et corps à l'envers : version 1.11 (29 décembre 2026)
Dans une pose de `P.danser`, un pied peut porter sa rotation (`pieds.l.q`, quaternion dans le repère du corps) et la direction du genou (`pieds.l.vers`) ; une main peut mêler plusieurs places (`[[main, poids], ...]`) ; `renverse` (0 à 1) dit que le corps se renverse. Premier usage : le ron de moringue (`documentation/LABO-MORINGUE.md`). Sans ces options, rien ne change.

## Version 1.12 : la main va au vrai objet, le pied posé ne bouge plus (28 décembre 2026)
Né du labo Marché forain.
```js
p.atteindre({ d: { x: 1.2, y: 0.95, z: 0.4 }, prise: 'dessus' }); // la main droite va là, le buste se penche au plus juste
p.atteindre({ d: null });                                          // elle revient
p.decaler(x, z);   // un pas de côté sans se retourner
p.paume('d');      // le creux de la main, pour y poser un objet
```
- Prises : `p.prises()` (dessus, anses, tendue, pince, montre, poche). La main monte avant d'avancer, part et arrive en douceur.
- Pieds : posé, un pied reste où il est ; pour tourner ou se décaler, la personne lève le pied et le repose. `P.ancrage = false` rend l'ancien comportement.
- Limites : un point hors de portée n'est pas atteint (la main s'arrête au plus près) ; la main n'évite que ce que dit `haut(x, z, marge)`. Mesuré dans Chromium seulement.

## Les cinq personnages retouchés (1er janvier 2027)
Signalé par KWélafé sur les captures : « problème avec les personnages ». Modèles détaillés et légers refaits, mêmes squelettes et mêmes mouvements.
- **Bertel** : bretelles refaites, de l'épaule à la poitrine, sous le bras, jusqu'au bas du bertel (elles s'arrêtaient dans le vide).
- **Porteur** : bâton refait, tenu dans la main, pointe au sol ; il avance avec le pied gauche. Dans Papang seulement : le labo garde le bras de la capture.
- **Visages** : sourcils et coins des lèvres adoucis, peau en 2048 points et moins rouge, relief léger ; mèche de la marchande et plaque de cheveux du gramoun retirées.
- **Chaussures** : baskets et chaussures de cuir avec semelle, lacets et chaussettes (le pied de la jeune ne touchait pas sa chaussure) ; savates arrondies ; casquette à six pans.
- **Papang** (`heroine.js`) : taille de chacun (porteur 1,80 m au lieu de 2 m, marchande 1,64 m), semelles posées au sol, mains au repos, tête qui bouge un peu, dos du gramoun penché.
- Refaire : `outils/personnages/retouche/` (ordre en tête de `commun.cjs`, `pieces.blend` gardé), puis `faire.cjs`.
- Artefact de Papang : faute de place, coq, poules, pigeons et chien noir n'y partent plus ; Studio et le site les gardent.
- Limites : tailles, tenue du bâton et expressions réglées à l'œil ; mesuré dans Chromium (rendu logiciel) seulement, pas encore revu dans le jeu sur le PC.

## L'héroïne, personnage pilote (1er janvier 2027)

Chaîne dans `outils/personnages/coiffure/` : `retouche/sortir.cjs`, `images.py`, `boucles.py`, `peau.py`, `haut.py`, `poser.cjs`, puis `relever-formes.cjs` et `creux.py heroine` (copier `creux.json` et les `*-creux.webp` dans `jeux/papang-aujourdhui/heroine/`).
- **Cheveux** : 92 rubans enroulés en vraies boucles et une calotte peignée, 33 000 triangles au lieu de 95 000. Un ruban suit son guide, sa bitangente suit le fil, sa normale n'est pas retournée au dos. Quatre os se partagent chaque point : la queue se courbe sans se casser.
- **Haut** : serré de 16 à 9 mm du corps, maillage deux fois plus fin, fentes recousues, ourlets repliés, plis, col côtelé ; la peau cachée n'est plus dessinée.
- **Carrure** : clavicule raccourcie de 17 %, haut du bras affiné de 13 %, buste de 5 %.
- **Papang** : KwFX Vivant 1.1 (option `unite`), paupières, regard et sourcils (les cinq personnages) ; `?vivant=0` coupe.
- **Morceaux** : 60 avant, 16 après.

Second lot, même jour (`outils/personnages/corps/`) :
- **Corps complet** : le modèle était un corps MakeHuman simplifié (bouche cassée, doigts en moufle). `ajuster.py` retrouve ses réglages (0,36 mm d'écart moyen), `corps.py` reprend le maillage entier avec les poids d'avant ; `visage.json` règle les traits avec les formes de MakeHuman (CC0). L'œil garde sa place : le clignement et le regard ne changent pas.
- **Peau** (`peau_femme.py`) : image « young_african_female » de MakeHuman (CC0) au teint mesuré de l'ancienne, jamais plus claire. L'ancienne était une peau d'homme d'âge mûr (barbe, poils).
- **Short** (`short.py`) : taillé sur le corps, deux jambes, ceinture, cinq passants, boutons, bas effiloché, toile sergée, poches et surpiqûres.
- **Haut** : découpé dans la forme du corps, mêmes poids : il ne se déchire plus sous le bras.
- **Boucles** : plus fines dehors, mèches légères tout autour.
- **Mesures** : 96 272 triangles (137 083 au départ), 13 morceaux (60), 13 matières (19). Temps d'affichage non mesuré.
- Ordre : `sortir.cjs`, `ajuster.py`, `corps.py`, `images.py`, `peau_femme.py`, `boucles.py`, `peau.py`, `short.py`, `haut.py`, `poser.cjs` (`KW_SRC` : sortie de `corps.py`), `relever-formes.cjs`, `creux.py heroine`. Règles : poser le corps avant de raccourcir la clavicule ; un vêtement se coupe dans le corps, il ne s'ajuste pas par-dessus ; regarder aussi l'image de peau à plat, pas seulement le rendu.
- Dans l'artefact de Papang, chien fauve, chat, merle Maurice, paille-en-queue et trois papillons ne partent plus, faute de place.
- Reste : quatre niveaux de détail, version légère à refaire, scène de présentation, essai sur iPad.

Retouche vue dans la ville (1er janv. 2027, soir) : en course, un bout de cuisse perçait le bas du short. La peau qui reste sous la toile rentre maintenant de 12 mm au plus (`haut.py`), contrôlée sur neuf poses de course. Portrait du menu refait. La version légère (`modele-leger.png`, téléphone et tablette) montre encore l'ancienne héroïne : à refaire.
