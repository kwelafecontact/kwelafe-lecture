# KwFX Ambiance : la table de mixage des ambiances de La Réunion (22 décembre 2026)

Statut : **non Stable**. Mesuré dans Chromium seulement. **Non testé sur iPhone ni iPad.** Les sons ne sont pas écoutés : le test mesure qu'un signal part, il ne dit pas que le mixage est beau. Aucun jeu ne s'en sert encore.

Demande de KWélafé (22 décembre 2026) : ajouter des labos au Directeur d'effets, « dans l'ordre ». Celui-ci est le cinquième des sept : la table de mixage des ambiances. Le quatrième, « Faune 3D », existe déjà sous le nom « Bestiaire de La Réunion » (autre session du même jour) : il n'est pas refait.

## Ce que c'est

Module `jeux/paille-en-queue/lib/commun/kwelafe-fx-ambiance.js` (`KwFX_AMBIANCE` 1.0), option `ambiance` du Cœur, savoir inscrit par le module dans la mémoire d'iakwfx. Labo « Table de mixage » du Directeur d'effets (famille « Effets », après la Sonothèque) : c'est une section de la page, pas un cadre.

L'idée : une ambiance n'est pas un son qui tourne en boucle. C'est un **lieu** fait de plusieurs **pistes** de la sonothèque :

- des **nappes** : une boucle qui joue en continu (le lagon, la forêt, la pluie sur la tôle) ;
- des **ponctuations** : un son court qui tombe de temps en temps (un merle, une vague, un coup de tonnerre), jamais au même intervalle ni à la même hauteur.

L'**heure**, la **pluie** et le **vent** montent et baissent chaque piste : les oiseaux se taisent la nuit et sous l'averse, les insectes prennent le relais au soir, le vent se lève avec l'alizé, le tonnerre attend la grosse pluie.

Deux parties, séparées exprès :

1. **Le mixage** : du calcul pur, sans navigateur. Il dit quelle piste joue, à quel niveau, et quand une ponctuation tombe. Il se teste sous Node.
2. **Le lecteur** : il joue les sons. `KwFX_AMBIANCE.lecteurFx(fx)` passe par `fx.sonBiblio` (la sonothèque KwFX). Sans lecteur, la table tourne en silence.

Huit lieux sont prêts : le lagon le matin, la forêt des Hauts, le bord de la rivière, la veillée, le marché forain, sous la tôle un jour de pluie, le champ de cannes, le cyclone. Ils utilisent 32 sons de la sonothèque, tous présents dans le dépôt et dans le paquet de l'artefact.

## Mode d'emploi

```html
<script src="kwelafe-fx-sonotheque.js"></script>
<script src="kwelafe-fx.js"></script>
<script src="kwelafe-fx-coeur.js" data-kw-socle data-kw-options="ambiance"></script>
```

```js
const fx = KwFX.init({ sonotheque: 'kwfx-sons/biblio/' });
const A = KwFX_AMBIANCE.creer({ lecteur: KwFX_AMBIANCE.lecteurFx(fx), lieu: 'foret' });
bouton.addEventListener('click', () => A.lancer());   // le son ne part qu'après un toucher

// dans la boucle du jeu
A.maj(dt);

// le décor change : le son suit
A.regler({ heure: 19.5, pluie: 0.6, vent: 0.3 });
A.lieu('veillee', 4);            // on change de lieu, en fondu de 4 secondes
A.fader('oiseaux', 0.4);         // la main sur la table
A.muet('insectes', true);
A.arreter();                     // pause du jeu
```

| Appel | Ce qu'il fait |
|---|---|
| `KwFX_AMBIANCE.lieux()` | les huit lieux, leurs pistes et leurs réglages de départ |
| `KwFX_AMBIANCE.cles()` | les sons à copier à côté du jeu |
| `KwFX_AMBIANCE.niveau(piste, { heure, pluie, vent })` | le niveau d'une piste, en calcul pur |
| `KwFX_AMBIANCE.heures` | `jour`, `nuit`, `aube`, `soir`, `crepuscules` : de 0 à 1 selon l'heure |
| `A.lieu(nom, fondu, garder)` | change de lieu ; `garder = true` conserve l'heure, la pluie et le vent |
| `A.regler({ heure, pluie, vent, volume })` | l'heure de 0 à 24, le reste de 0 à 1 |
| `A.fader(id, v)`, `A.muet(id, oui)` | le niveau d'une piste (0 à 1,5), couper ou remettre |
| `A.lancer()`, `A.arreter(fondu)` | le son part d'un geste ; arrêt en fondu |
| `A.maj(dt)` | à chaque image |
| `A.etat()`, `A.code()` | ce qui joue ; le code à copier pour retrouver ce mixage |

Avec KwFX Météo : donner à `A.regler()` la pluie et le vent de la simulation, pour que le son et l'image disent la même chose.

Les fichiers : copier à côté du jeu les sons du lieu, dans `kwfx-sons/biblio/` en gardant le sous-dossier (`KwFX_AMBIANCE.cles()` en donne la liste).

## Le labo

Section `#ambiance` de `KwFX/legacy/kwfx-studio/directeur-d-effets-kwelafe.html`, labo `ambiance` de la coque.

- Huit boutons de lieu.
- « Écouter » puis « Couper le son ».
- Quatre curseurs : heure, pluie, vent, volume général. Chacun dit ce qu'il fait en mots (« le soir tombe », « averse », « alizé »).
- « Une journée en une minute » : l'heure défile, on entend le jour se lever puis la nuit tomber.
- Une ligne par piste : couper ou remettre, le nom et le son utilisé, une bande qui montre les trente dernières secondes (en clair le niveau voulu, en plein ce qui est joué, un trait à chaque ponctuation), un fader.
- « Remettre les réglages du lieu ».
- Le code du mixage, mis à jour à chaque geste ; « Copier le code » de la coque le prend.

L'instance KwFX de la table n'existe que labo ouvert. Elle est détruite à la fermeture, ce qui rend la mémoire des sons. Quand on change de lieu, les sons du lieu quitté sont rendus au bout de six secondes, une fois le fondu fini.

Dans l'artefact public, les sons sont servis par le relais des sons de la page (`KwDirecteurSonsPak`, dossier `kwfx-sons/pak/`) : rien n'est changé à ce relais.

État pour les tests : `KwDirecteurAmbiance.etat()`.

## Règles (inscrites dans la mémoire d'iakwfx)

- Une ambiance se compose : une ou deux nappes, puis des ponctuations rares. Un seul son en boucle s'entend tourner au bout d'une minute.
- Le son suit le décor : même heure, même pluie, même vent que l'image.
- À La Réunion la nuit tombe vite, vers 18 h 30 : les oiseaux se taisent, les insectes prennent le relais.
- Sous la pluie les oiseaux se taisent.
- Pas de mouettes ni de grillons d'ailleurs : seulement des sons qui existent sur l'île.
- Jamais de voix. Chercher dans la sonothèque avant de créer un son.
- Le navigateur ne joue aucun son avant un toucher : `A.lancer()` part d'un geste du joueur.
- L'ambiance reste sous les sons du jeu : volume général à 0,6 ou moins quand le jeu a ses bruitages, `A.arreter()` quand le jeu est en pause.
- Une ponctuation est rare et jamais deux fois pareille.

## Comment c'est fait

- **Les heures** : quatre courbes douces. Le jour monte de 5 h 18 à 6 h 36 et retombe de 17 h 54 à 19 h 06. L'aube et le soir sont des moments courts. Ce sont des repères : le jour se lève vers 6 h et tombe vers 18 h 30 à La Réunion, avec peu d'écart dans l'année.
- **Le niveau d'une piste** : son niveau de base, multiplié par son heure (avec un plancher pour celles qui ne s'éteignent jamais tout à fait), par la pluie (elle la fait monter, ou la fait taire) et par le vent.
- **Les nappes** : la boucle part quand son niveau dépasse un seuil très bas, change de volume en douceur, et s'arrête quand elle est restée muette plus d'une seconde. Elle ne repart jamais de zéro pour un simple changement de niveau.
- **Les ponctuations** : chacune a son intervalle (par exemple de 9 à 24 secondes pour le merle), tiré au hasard à chaque fois, et un petit écart de hauteur. Le hasard a une graine : même graine, même déroulé, ce qui permet de tester.
- **Le changement de lieu** : les pistes du lieu quitté s'éteignent en fondu, celles du nouveau lieu entrent en fondu.

## Sources

- Les sons : sonothèque KwFX (bruitages et ambiances créés avec ElevenLabs pour les jeux Kwélafé, sans aucune voix). Aucun son n'est fabriqué par ce module.
- Heures du jour à La Réunion : repères.
- Niveaux, rythmes des ponctuations, effet de la pluie et du vent : repères de mixage, à régler à l'oreille.

## Ce qui est mesuré

Sous Node (`tests/kwfx-ambiance.test.cjs`, 13 tests, avec un lecteur muet qui note ce qu'on lui demande) :

- les 32 sons existent dans la sonothèque ; les nappes sont des boucles, les ponctuations durent 4 secondes au plus ; aucune musique ;
- rien ne joue avant `lancer()` ;
- au matin dans la forêt : la forêt, les oiseaux, un fond d'insectes, un peu de vent, pas de pluie ;
- le soir : la boucle des oiseaux s'arrête, les insectes montent de plus de quatre fois, aucune boucle n'est relancée ;
- sous la tôle : pas de tonnerre par petite pluie, de 2 à 9 coups en deux minutes par grosse pluie, jamais deux à la même hauteur ;
- le merle : un chant toutes les 14 à 38 secondes le jour, aucun la nuit ;
- le changement de lieu, les faders, le muet, le volume général, l'arrêt, le code à copier.

Dans Chromium (`tests/directeur-ambiance-browser.py`, page du dépôt et copie de Studio, paysage et portrait) :

- aucun signal sur la sortie avant « Écouter », un signal après (niveau mesuré par une sonde posée sur la sortie audio) ;
- les sons des huit lieux arrivent tous ;
- la nuit, la pluie, un fader, une piste coupée, la journée en une minute, le retour aux réglages du lieu ;
- après un changement de lieu, seuls les sons du lieu restent en mémoire ;
- labo fermé : plus de signal, moteur des sons détruit ; labo rouvert : tout repart ;
- rien ne dépasse et rien ne se chevauche en portrait ; boutons de 44 px, curseurs de 36 px (règle de la coque).

Dans le paquet de l'artefact (`tests/directeur-ambiance-paquet-browser.cjs`) : les sons des huit lieux arrivent par le relais des sons, sans aucun fichier introuvable.

## Limites

- **Les niveaux sont calculés, pas écoutés.** Personne n'a entendu ces mixages : ils sont à régler à l'oreille sur l'appareil. Le labo sert à cela.
- Pas de placement stéréo, pas de réverbération, pas de filtre selon la distance.
- Les boucles de la sonothèque durent de 6 à 30 secondes : les plus courtes s'entendent tourner.
- Les sons ne sont pas des enregistrements de terrain faits à La Réunion. Le « merle péi » et le « pétrel » de la sonothèque sont des bruitages : ils sont à faire écouter à quelqu'un qui connaît ces oiseaux (SEOR) avant un usage qui enseigne.
- Mémoire : un lieu charge de 77 à 120 secondes de son. Le labo rend les sons du lieu quitté ; un jeu qui change souvent de lieu doit en faire autant.
- Sur iPhone et iPad, la lecture après un chargement différé reste à confirmer.
- Les heures sont les mêmes toute l'année (pas de saison).
- Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad. Aucun jeu branché.
