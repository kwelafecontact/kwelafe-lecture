# La chaîne de la vie (KwFX Écosystème)

Demande de KWélafé, 22 décembre 2026 : chaque oiseau sait faire son nid, a son habitat et son lieu de sommeil ; l'araignée tisse sa toile ; les animaux mangent, chassent et ont des prédateurs ; les oiseaux pondent et nourrissent leurs petits, pour que tout ce monde vive un jour seul sur l'île.

Labo : `jeux/ecosysteme-labo/` (atelier du Directeur d'effets, pas un jeu : ni score, ni récompense, ni voix). Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-ecosysteme.js` (`KwFX_ECOSYSTEME` 1.0, option `ecosysteme` du Cœur). **Version non stable, mesurée dans Chromium (rendu logiciel) seulement, non testée sur iPhone ni iPad, coût non mesuré.**

## Ce qu'on voit

1. **Le nid et les petits.** Tec-tec, zoizo la vierge, tuit-tuit, merle péi, zoizo blanc et zoizo vert vivent leur cycle seuls dans la forêt des Hauts : le couple va chercher un brin, le rapporte au bec, le pose et le tasse ; il pond ; il se relaie pour couver ; il attrape des chenilles et donne au petit le plus affamé ; les jeunes partent et suivent leurs parents. Les nids du papangue, de l'hirondelle, de la salangane et de la poule d'eau sont montrés de près, **hors de leur vrai décor** (l'écran le dit).
2. **La toile de la bibe** (*Trichonephila inaurata*) : pont, cadre, rayons, spirale sèche, spirale collante, dans cet ordre, attachée à de vraies branches du décor. Elle attend tête en bas, court sur la proie, la mord, la rapporte, la mange et range les restes au-dessus d'elle.
3. **Qui mange qui** : 62 vivants, 150 liens (97 avec une source, les autres marqués « repère »), et ce qui arriverait si l'un disparaissait.
4. **La forêt vit seule** : 20 hectares, jour après jour pendant dix ans, avec ou sans lutte contre les rats.

## Se servir du module

```js
const E = KwFX_ECOSYSTEME;
E.proies('papangue'); E.mangeurs('tuit-tuit'); E.siDisparait('chenilles'); E.sommeil('merle'); E.nid('tectec');
E.brancherOiseaux(KwFX_BESTIAIRE);                       // ajoute bâtir, couver, nourrir aux six oiseaux de la forêt
const F = E.foyer({ espece: 'tectec', morceaux: 26, bord, dedans, materiaux: perches, relais: true });
pere.foyer = mere.foyer = F; pere.bord = bordA; mere.bord = bordB;   // un bord chacun, sinon ils s'attendent
F.maj(dt);                                               // F.etape, F.poses, F.oeufs, F.petits[i].faim / .age
const T = E.toile({ graine: 3, ancres });                // T.fils dans l'ordre où elle les pose
const V = E.vivre({ graine: 7, rats: 'proteges' }); V.jours(3650); V.bilan();
```

Sans `foyer`, les oiseaux du Bestiaire vivent comme avant. Aucun jeu n'est branché.

## Ce que valent les chiffres

- Durées de ponte, de couvaison et de séjour au nid : sources citées dans chaque fiche, sauf mention « repère ». Quand deux sources se contredisent, la fiche le dit (œufs du zoizo blanc, par exemple).
- `vivre()` : les nids perdus sont réglés sur deux chiffres publiés pour le tuit-tuit (95 % des œufs perdus sans lutte contre les rats, Parc national ; 72 % de nids réussis avec, SEOR, LIFE BIODIV'OM). Résultat sur six essais de dix ans : environ 5 tuit-tuit sans protection et 37 avec, à partir de 16. **Le nombre d'oiseaux par hectare, la nourriture et la mortalité sont des repères réglés par nous : ce n'est pas une prévision.**
- Dans la nature, bâtir prend des jours et couver des semaines ; la bibe met des heures. Le temps est resserré, l'écran le dit.
- Jamais de lieu précis pour le nid d'une espèce menacée.

## Modèles

`outils/ecosysteme-blender/nids.py` fabrique dans Blender les nids morceau par morceau, les œufs, un petit et la bibe (`blend/ecosysteme.blend` gardé, `jeux/bestiaire-reunion/modeles/ecosysteme.glb` 3,3 Mo, rangé avec les animaux pour partir dans leurs lots). Photos seulement observées, jamais utilisées comme texture : nid de tec-tec (iNaturalist 328604435, morganttt), nid de salangane (105704353, thierrycordenos), huit bibes de La Réunion (loannca, camillerobin, marco_moreira, kr_greinwald, louis_mrch, mathieu198, louistinner, thomassardo). Les autres nids sont modelés d'après des descriptions écrites. Le même petit sert à toutes les espèces, seules la taille et la couleur du duvet changent : c'est un repère.

## Corrigé au passage dans le Bestiaire

Les oiseaux tenaient leur proie sur le dessus de la tête au lieu de la pointe du bec (mauvais axe dans `kwelafe-fx-bestiaire.js`, mesuré sur les douze oiseaux). La chenille se tient maintenant en travers du bec.

## Pas encore fait

- Papangue, hirondelle, salangane, paille-en-queue, pétrel, butor et poule d'eau ne bâtissent pas encore dans leur vrai décor (falaise, étang, clairière).
- Les petits des lézards, des chauves-souris, du tangue et des insectes.
- La chasse entre animaux 3D (papangue et rat, chat et oiseau) : elle existe dans le calcul et dans le réseau, pas encore en 3D.
- L'arrivée de tout ce monde sur la Simulation de l'île.

## Tests

`node tests/kwfx-ecosysteme.test.cjs` et `python3 tests/ecosysteme-labo-browser.py` (captures dans `tests/captures-ecosysteme/`).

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
