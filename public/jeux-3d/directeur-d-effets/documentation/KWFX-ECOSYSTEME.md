# La chaîne de la vie (KwFX Écosystème)

Demande de KWélafé, 22 décembre 2026 : chaque oiseau sait faire son nid, a son habitat et son lieu de sommeil ; l'araignée tisse sa toile ; les animaux mangent, chassent et ont des prédateurs ; les oiseaux pondent et nourrissent leurs petits, pour que tout ce monde vive un jour seul sur l'île.

Labo : `jeux/ecosysteme-labo/` (atelier du Directeur d'effets, pas un jeu : ni score, ni récompense, ni voix). Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-ecosysteme.js` (`KwFX_ECOSYSTEME` 1.8, option `ecosysteme` du Cœur). **Version non stable, mesurée dans Chromium (rendu logiciel) seulement, non testée sur iPhone ni iPad, coût non mesuré.**

## Ce qu'on voit

1. **Le nid et les petits.** Tec-tec, zoizo la vierge, tuit-tuit, merle péi, zoizo blanc et zoizo vert vivent leur cycle seuls dans la forêt des Hauts : le couple va chercher un brin, le rapporte au bec, le pose et le tasse ; il pond ; il se relaie pour couver ; il attrape des chenilles et donne au petit le plus affamé ; les jeunes partent et suivent leurs parents. Les nids du papangue, de l'hirondelle, de la salangane et de la poule d'eau sont montrés de près, **hors de leur vrai décor** (l'écran le dit).
2. **La toile de la bibe** (*Trichonephila inaurata*) : pont, cadre, rayons, spirale sèche, spirale collante, dans cet ordre, attachée à de vraies branches du décor. Elle attend tête en bas, court sur la proie, la mord, la rapporte, la mange et range les restes au-dessus d'elle.
3. **Qui mange qui** : 62 vivants, 170 liens (113 avec une source, les autres marqués « repère »), et ce qui arriverait si l'un disparaissait. Les 57 insectes du Bestiaire y sont tous (version 1.6, 23 décembre 2026) : dans un groupe, on touche un insecte pour lire ce que lui mange vraiment, repris de sa fiche (`groupesDe`, `entreInsectes`). La mouche bleue est rangée avec les guêpes, ses cousines ; les graines que pique la punaise rouge sont rangées avec les fruits.
4. **Les nids des insectes** (23 décembre 2026) : voir plus bas.
5. **La forêt vit seule** : 20 hectares, jour après jour pendant dix ans, avec ou sans lutte contre les rats.

## Se servir du module

```js
const E = KwFX_ECOSYSTEME;
E.proies('papangue'); E.mangeurs('tuit-tuit'); E.siDisparait('chenilles'); E.sommeil('merle'); E.nid('tectec');
E.brancherOiseaux(KwFX_BESTIAIRE);                       // ajoute bâtir, couver, nourrir aux treize oiseaux qui ont un nid
const F = E.foyer({ espece: 'tectec', morceaux: 26, bord, dedans, materiaux: perches, relais: true });
pere.foyer = mere.foyer = F; pere.bord = bordA; mere.bord = bordB;   // un bord chacun, sinon ils s'attendent
F.maj(dt);                                               // F.etape, F.poses, F.oeufs, F.petits[i].faim / .age
const T = E.toile({ graine: 3, ancres });                // T.fils dans l'ordre où elle les pose
const V = E.vivre({ graine: 7, rats: 'proteges' }); V.jours(3650); V.bilan();
```

Sans `foyer`, les oiseaux du Bestiaire vivent comme avant. Aucun jeu n'est branché.

## Sous la terre : la fourmi de feu et le grillon (version 1.8, 23 décembre 2026)
Deux nids creusés, vus en coupe « comme un gâteau », dans la vue « Les nids des insectes ».
- **Fourmi de feu** (*Solenopsis geminata*) : la reine arrache ses ailes, creuse seule, s'enferme et élève ses premières filles ; puis la colonie ajoute des chambres et des puits, jusqu'à 32 chambres et 56 cm. Les fourmis circulent dans les galeries, sortent la terre, rapportent des graines. Boutons « La reine », « Les petits », « Un grenier », « L'entrée ».
- **Grillon** (*Gryllus bimaculatus*) : le mâle creuse son abri, chante à la porte ; la femelle pique ses œufs dans la terre ; les petits sortent deux semaines après.
- **Calcul** : `nidInsecte('fourmi-feu')` et `nidInsecte('grillon')`. `N.creux(x, y)` donne en tout point la profondeur creusée et le jour où elle l'a été : la coupe de Blender et le labo lisent la même fonction.
- **Sources** : présence, milieux, nids et mottes de terre à l'entrée de la fourmi à La Réunion : Blard 2006 (thèse, Université de La Réunion). Taille de la colonie, profondeur et greniers : fiches de Nouvelle-Zélande, d'Australie, de Hawaï et d'Inde pour la même espèce. Forme en brochette et durée de l'œuf à l'adulte : mesurées sur une cousine (*S. invicta*). Largeur et longueur d'abri préférées du grillon : Okada 2011 ; durée des œufs selon la chaleur : étude d'élevage.
- **Repères et calculs, à faire relire** : la forme exacte de la ville (aucun moulage publié d'un nid de cette espèce à La Réunion), le rythme de creusement, le nombre de graines et de petits par chambre, l'abri du grillon (il prend souvent un trou déjà fait), 46 œufs montrés sur bien davantage. On montre 240 fourmis au plus, la page dit combien il y en a.
- **Pièces Blender** : `outils/ecosysteme-blender/nids_terre.py` (`blend/nids-terre.blend` gardé), `modeles/nids-terre.glb` (1,5 Mo), rendu dans `jeux/ecosysteme-labo/terre3d.js`. Fourmis regardées : spécimens de La Réunion et de Maurice (April Nobile, AntWeb, CC BY 4.0), jamais copiées. **Relancer `nids_terre.py` si `nidFourmi` ou `nidGrillon` changent.**
- Pas de son : le chant du grillon s'écoute dans le Bestiaire des insectes. La fourmi de feu n'est pas encore dans le Bestiaire.

## Le nid de la guêpe maçonne (version 1.4, 23 décembre 2026)
*Sceliphron fuscum*, d'après Edmond Bordage, qui l'a observée à La Réunion (1912, p. 68 à 70, et p. 34 à 40 pour la façon de bâtir de sa petite cousine *Pison*, qu'il dit identique). Vu dans le labo : dix urnes de boue de 22 sur 12 mm posées boulette par boulette (bourrelet à gauche, bourrelet à droite, la tête en bas), des araignées endormies rangées dedans, un œuf sur la dernière, un bouchon de deux boulettes, un manteau de terre par-dessus tout, puis les sorties. « Voir dedans » coupe le nid : araignées, larves, cocons bruns, nymphes.
- **Calcul** : `KwFX_ECOSYSTEME.nidInsecte('guepe-maconne').batir({ graine }).a(jour)`, testé sur huit graines sans image.
- **Sources** : taille des urnes, façon de bâtir, atterrissage à 4 ou 5 cm puis course, proies (épeires, gastéracanthes), manteau, durée du cycle (28 jours environ), repos en groupe à l'abri.
- **Repères et calculs, à faire relire** : nombre d'urnes (dix), nombre de boulettes, rythme d'une urne par jour, jour de pluie, place exacte des trous de sortie, durée de la pose du manteau, dessous des urnes (le mur est laissé visible).
- **Pièces Blender** : `outils/ecosysteme-blender/nids_insectes.py`, section 6. L'ordre des boulettes est rangé dans les UV de l'urne : `setDrawRange` la fait apparaître dans l'ordre du geste.
- La guêpe coucou qui détruit une partie des nids (*Praestochrysis lusca*) est citée dans la fiche, pas montrée.

## Les nids des insectes (version 1.3)

Un nid d'insecte se calcule loge par loge avant d'être dessiné (`E.nidInsecte(id).batir({ graine, forme }).a(jour)`), puis `jeux/ecosysteme-labo/insectes3d.js` le montre et y fait travailler les insectes du Bestiaire. Pièces modelées dans Blender : `outils/ecosysteme-blender/nids_insectes.py` (`blend/nids-insectes.blend` gardé, `jeux/ecosysteme-labo/modeles/nids-insectes.glb`).

| Nid | Ce qui est calculé | D'où viennent les chiffres |
|---|---|---|
| Guêpe jaune (gèp) | pétiole, loges une à une, œuf, larve, nymphe, capuchons gris ou blancs, nombre de guêpes, forme en bouteille ou en vanne | forme, saison et couleurs : « Rod lo gèp » (La Réunion) ; mesures et durées : même espèce au Vietnam (34 nids) |
| Abeille de l'île | cinq rayons, couvain au centre, pollen autour, miel en haut | temps sous le couvercle : 280 h mesurées à La Réunion ; rangement : Camazine 1991 ; largeur de loge, œuf et larve : repères |
| Mouche charbon | entrée, virage, galerie, pain de pollen, cloisons, naissances | Pakistan et Inde pour la même espèce ; vitesse de creusement et partage œuf, larve, nymphe : repères |
| Chipèque pardon | mousse rang après rang, éclosion | éleveurs ; ce n'est pas vraiment un nid, la page le dit |

Contrôles qui n'ont pas servi au réglage : la première guêpe naît au jour 49 (environ 50 dans l'étude), le nid mesure de 72 à 85 mm (24 à 152 mm, 76 en moyenne). La vie d'une ouvrière (trois semaines), le remplissage de la fente par les abeilles et la date de fondation (20 septembre, prise dans la saison de juin à novembre) sont réglés par nous.

Photos regardées, jamais copiées : deux nids de La Réunion (B. Navez, 27 mai 2007, Wikimedia Commons, CC BY-SA). GBIF n'avait pas pu être ouvert ce jour-là ; la guêpe maçonne y a été vérifiée depuis (23 décembre 2026).

Limites : on montre onze guêpes et dix-huit abeilles au plus, la page dit combien il y en a vraiment ; la roche et la branche sont ouvertes pour voir dedans ; les nids ne sont pas sur la Simulation de l'île ; pas de son. Pas encore fait : la guêpe maçonne (*Sceliphron fuscum*, relevée à La Réunion dans GBIF), les fourmis, les grillons.

## Ce que valent les chiffres

- Durées de ponte, de couvaison et de séjour au nid : sources citées dans chaque fiche, sauf mention « repère ». Quand deux sources se contredisent, la fiche le dit (œufs du zoizo blanc, par exemple).
- `vivre()` : les nids perdus sont réglés sur deux chiffres publiés pour le tuit-tuit (95 % des œufs perdus sans lutte contre les rats, Parc national ; 72 % de nids réussis avec, SEOR, LIFE BIODIV'OM). Résultat sur six essais de dix ans : environ 5 tuit-tuit sans protection et 37 avec, à partir de 16. **Le nombre d'oiseaux par hectare, la nourriture et la mortalité sont des repères réglés par nous : ce n'est pas une prévision.**
- Dans la nature, bâtir prend des jours et couver des semaines ; la bibe met des heures. Le temps est resserré, l'écran le dit.
- Jamais de lieu précis pour le nid d'une espèce menacée.

## Modèles

`outils/ecosysteme-blender/nids.py` fabrique dans Blender les nids morceau par morceau, les œufs, un petit et la bibe (`blend/ecosysteme.blend` gardé, `jeux/bestiaire-reunion/modeles/ecosysteme.glb` 3,3 Mo, rangé avec les animaux pour partir dans leurs lots). Photos seulement observées, jamais utilisées comme texture : nid de tec-tec (iNaturalist 328604435, morganttt), nid de salangane (105704353, thierrycordenos), huit bibes de La Réunion (loannca, camillerobin, marco_moreira, kr_greinwald, louis_mrch, mathieu198, louistinner, thomassardo). Les autres nids sont modelés d'après des descriptions écrites. Le même petit sert à toutes les espèces, seules la taille et la couleur du duvet changent : c'est un repère.

## Corrigé au passage dans le Bestiaire

Les oiseaux tenaient leur proie sur le dessus de la tête au lieu de la pointe du bec (mauvais axe dans `kwelafe-fx-bestiaire.js`, mesuré sur les douze oiseaux). La chenille se tient maintenant en travers du bec.

## Lot 2 (22 décembre 2026, soir)

- **Treize nids dans leur vrai décor.** Papangue (clairière), hirondelle (corniche), salangane (grotte), paille-en-queue (creux nu de falaise), pétrel de Barau (terrier), poule d'eau (roseaux) et butor (arbre au bord de l'étang) s'ajoutent aux six oiseaux de la forêt. `FACONS` dit ce qui change d'une espèce à l'autre : chez le papangue, le mâle chasse et la femelle donne aux petits ; l'hirondelle et la salangane prennent les insectes en vol ; le paille-en-queue et le pétrel plongent ; le butor harponne ; la poule d'eau fait tout à la nage et ses poussins la suivent. L'oiseau porte son rôle (`s.role`) et sa place au bord (`s.bord`).
- **Les gîtes** : lézards verts, chauves-souris, tangue, endormi (`FAMILLES`, chaque ligne avec sa preuve), avec les œufs collés, le petit accroché à sa mère, les petits rayés qui suivent.
- **La chasse** : `rencontre()` compare le temps du chasseur et celui de la proie ; `brancherChasse(B)` fait poursuivre un animal vivant par un autre (papangue et poule d'eau). Sept autres chasses reprennent les gestes du Bestiaire.
- **La Simulation de l'île** (`jeux/simulation-ile/vie.js`, calcul pur, et `faune-vivante.js`) : case « Vie sauvage ». L'île est découpée en cases de 1,6 km ; 62 vivants y ont un milieu, des saisons, une nourriture et des ennemis. Le cyclone et la lave de la Simulation les touchent. « Aller le voir de près » ouvre le vrai décor et le vrai modèle, à l'heure et sous la pluie de la Simulation, avec l'île au fond. Rien ne se charge avant de cocher la case.
- **Lieux sensibles** : tuit-tuit, pétrels, lézard de Manapany et roussette n'ont ni carte ni lieu ; le décor où on les voit est dit « pas son vrai lieu ».

### Ce que valent ces chiffres

« Place occupée » est un repère calculé, pas un comptage. Les milieux par altitude, les naissances par an et la force des ennemis sont réglés par nous. Un seul effectif réel est affiché : la salangane (Wijnhorst et al. 2024). La durée de couvaison de l'hirondelle n'a jamais été publiée : c'est un repère. La distance de fuite et la vitesse de la poule d'eau sont des repères. Le « un seul petit » des chauves-souris vient des espèces voisines. La poule d'eau, le tangue et la salangane s'appuient en partie sur des sources écrites hors de l'île.

### Corrigé au passage

La falaise du Bestiaire ne se rechargeait pas une deuxième fois (la paroi sortait du modèle gardé en mémoire). Les quinze décors ont été chargés deux fois et comparés.

## Rat, souris et chat en 3D (22 décembre 2026, soir)

- Trois familles de plus dans « Les gîtes » (`FAMILLES` : dix en tout) : gîte, petits, sortie. La naissance n'est pas montrée, le nouveau-né nu n'est pas modelé.
- Deux chasses de plus : chat haret et souris, chat haret et rat. Le chat approche, se tapit, bondit. `E.AFFUT` donne la part de chasses réussies : 70 % sur un sol dégagé, 17 % dans un couvert épais (McGregor et al. 2015, chats harets filmés en Australie, pas à La Réunion). À chaque essai, le tirage recommence. Une prise se voit par quelques feuilles qui retombent.
- Simulation de l'île : les trois se rejoignent de près dans la case « Vie sauvage » (32 animaux).

## Les nids sur la Simulation de l'île (22 décembre 2026, 23 h)

- `KwFX_ECOSYSTEME` 1.2 : `statut(id)` (catégorie de la Liste rouge UICN France et MNHN, faune de La Réunion ; `menace` vaut vrai pour CR, EN et VU), `etapeNid(id, jours, oeufs)` et `dureeNid(id)`.
- `jeux/ecosysteme-labo/nids3d.js` : la fabrication des nids en 3D (place dans le décor, brins, œufs, petits, places du couple, foyer), sortie du labo pour servir aussi à la Simulation. Un nid corrigé là l'est partout.
- Sur l'île : huit espèces, jamais celles qui sont menacées. Détails : `SIMULATION-ILE.md`, « Les nids sur l'île ».

## Deux oiseaux au même nid (23 décembre 2026)

Une place n'a qu'un corps à la fois (`occupe` dans `kwelafe-fx-ecosysteme.js`) : l'arrivant attend, celui qui a fini s'en va, et le couveur réserve la coupe dès son départ. Corps relevés sur la peau : aucun chevauchement chez dix espèces ; paille-en-queue et pétrel de Barau peuvent se frôler en arrivant ensemble. Même module sur la Simulation de l'île. Voir `documentation/KWFX-CONTACTS.md`.

## Cardinal, agame et grenouille (23 décembre 2026, `KwFX_ECOSYSTEME` 1.5)

Demande de KWélafé. Ils comptaient dans le calcul sans qu'on les voie ; ils ont maintenant leur modèle, leur vie et leurs petits.

- **Le cardinal** tisse sa boule d'herbe sous un rameau de goyavier : le mâle commence seul (l'anneau d'entrée d'abord), la femelle finit, couve et nourrit presque toujours (Madagascar, étude de Ranomafana). « Voir dedans » coupe le nid en deux. `FACONS.cardinal` : `debut`, `couve`, `nourrit`. Dans `nids3d.js`, `BOULE` range les nids fermés : l'entrée regarde vers le vide, le couple se tient au bord, celle qui couve a le bec vers la sortie ; `ouvrir(oui)` fait la coupe.
- **L'agame et la grenouille** sont dans « Les gîtes » (douze familles) : ponte dans la terre meuble, jeunes dans l'herbe ; appel du mâle, têtards.
- Le vivant `grenouilles` s'appelle maintenant `grenouille`, comme sa fiche.
- `statut('cardinal')` rend « NA » : une espèce amenée par l'homme n'est pas évaluée dans une liste rouge régionale. Son nid se montre donc sur la Simulation de l'île.
- Repères : durée de construction du nid, hauteur, bandes hors saison ; durées et mesures du nid relevées à Madagascar, pas à La Réunion.

## Huit chasses de plus (23 décembre 2026, `KwFX_ECOSYSTEME` 1.7)

- **Le papangue au-dessus de l'herbe**, avec quatre proies vivantes : rat, souris, tangue, agame. Décor : la clairière d'herbe rase. Au bord, la proie file dans l'herbe haute et s'en sort ; au milieu, elle est prise. Rien n'est tiré au sort : `chasseRase(id, abri)` compare les deux temps, et la scène 3D donne le même résultat (1,55 s calculées, 1,55 à 1,60 s dans la scène).
- **Quatre chasses à la petite bête**, avec les gestes du Bestiaire : agame, grenouille, tangue et son ver, hirondelle.
- Sources : les liens « papangue mange » viennent de J.-M. Probst (1996) et de la SEOR ; la plaquette de la DEAL dit qu'il se nourrit essentiellement de rats. Il vole de 1 à 3 m au-dessus de la végétation (SEOR).
- Repères, à faire valider : la distance à laquelle il est vu (6 m), son temps de freinage (0,55 s), les vitesses de fuite (rat et agame 2,1 m/s, souris 1,6, tangue 1) et la distance à l'herbe haute. Le tangue et le rat sortent surtout la nuit : la scène est de jour pour qu'on la voie.
- La liste des chasses est rangée en trois groupes. La caméra se place derrière la proie pour voir venir le chasseur.

## Pas encore fait

- Les insectes ne nichent pas en 3D, sauf la bibe et sa toile.
- Sur la Simulation, les animaux et les nids vus de près vivent dans leur décor, pas sur le sol exact de la carte.
- Aucune chasse ne montre un oiseau de la forêt pris par un chat : ces espèces sont menacées, on le dit dans le texte sans le montrer.
- Vitesse sur iPhone et iPad non mesurée, surtout pendant la visite de près : deux images sont calculées à chaque fois.

## Tests

`node tests/kwfx-ecosysteme.test.cjs`, `node tests/vie-ile.test.cjs`, `python3 tests/simulation-vie-browser.py` et `python3 tests/ecosysteme-labo-browser.py` (captures dans `tests/captures-ecosysteme/`).

## Sources

- SEOR, fiches des oiseaux de La Réunion
- ONF, fiches oiseaux et reptiles de La Réunion (d'après J.-M. Probst)
- J.-M. Probst, Oiseau la vierge, Bulletin Phaethon 5 (1997)
- J.-M. Probst, Tec-tec, Bulletin Phaethon 6 (1997)
- J.-M. Probst, Papangue, Bulletin Phaethon (1996)
- J.-M. Probst, fiche Oiseau blanc
- oiseaux.net, Zostérops des Mascareignes
- Parc national de La Réunion, synthèse des avis sur la dératisation
- SEOR, étude technique Life BIODIV'OM (2024)
- Faulquier et al. 2009, chats harets et pétrel de Barau
- Plan national d'actions Pétrels endémiques 2021-2030
- Plan de conservation du Pétrel de Barau (DEAL)
- Fiches du Bestiaire de La Réunion (sources dans chaque fiche)
- Fiches du Bestiaire des insectes (sources dans chaque fiche)
- liledelareunion.com, bibe ou néphile dorée ; L'Atelier d'Enzo, Nephila inaurata à La Réunion ; photos iNaturalist prises à La Réunion
- Trichonephila, travaux sur le genre (spirale non collante gardée dans la toile)
- Nature Océan Indien et Les Trésors de La Réunion, endormi
- Madagasikara et La Grande Marche, araignées de La Réunion
- Belombrepedia, Mascarene Swallow ; Wikipedia, Mascarene martin
- Animal Diversity Web, Gallinula chloropus et Tenrec ecaudatus ; BTO, Moorhen
- Breeding Biology of the Atiu Swiftlet, Emu 90 (1990) ; Wijnhorst et al. 2024, Ardea 112
- Nature Océan Indien, procédure Phelsuma borbonica (2019) ; Choeur et al. 2022, Salamandra 58 (2)
- Guide pour la prise en compte des chauves-souris de La Réunion (DEAL)
- Michigan State University, Tail-less Tenrec ; Handbook of the Mammals of the World, vol. 8 (2018)
