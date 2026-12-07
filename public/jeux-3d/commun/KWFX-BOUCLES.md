# KwFX Boucles v1.0 « Lakour lé gran » (7 décembre 2026)

Module du cœur de KwFX : `commun/kwelafe-fx-boucles.js` (`KwFX_BOUCLES`). Savoir associé dans la mémoire d'iakwfx : `KwFX.iakwfx.savoirs.consulter('boucles')`.
Test : `node outils/tester-boucles.mjs` (85 tests natifs).

Origine : les guides de création de jeux de Roblox (Creator Hub). Seuls les principes sont repris, reformulés ; aucun texte, image ni code n'est copié. Sources dans `KwFX_BOUCLES.savoir.sources`.

## Ce que KwFX a appris
| Leçon | Fonction | Ce que ça fait |
|---|---|---|
| Boucle de jeu en trois étages | `auditerBoucle({minute, repete, progression, alimente, niveaux, educatif})` | Note sur 100, étages manquants, conseils (150 niveaux minimum, éducatif ET amusant) |
| Défis du jour | `defisDuJour('AAAA-MM-JJ')` | 3 défis (facile, moyen, défi), mêmes pour tous le même jour, 10 minutes au plus, récompense en letchis strictement croissante |
| Quêtes saines | `validerQuete(q)`, `recompense(d)` | Refuse pénalité, série perdue, minuteur culpabilisant, achat, défi du jour trop long, récompense trop faible |
| Accueil par indices | `creerIndices({delai})` | Lueur à 8 s, lueur forte à 14,4 s, phrase courte à 24 s ; remis à zéro à chaque geste utile ; jamais sous 5 s |
| Tutoriel contextuel | `creerTutoriels(magasin)` | Un seul à la fois, une seule fois, 8 mots au plus ; `magasin` à sauvegarder avec la partie |
| Interface lisible | `auditerInterface(elements, {largeur, hauteur})` | Cible tactile ≥ 44, retour visuel à l'appui, contraste (4,5 ou 3 pour grand texte), 24 px des bords, pas de chevauchement, 7 boutons visibles au plus |
| « Jus » | `JUS.rebond`, `tailleParticule`, `opaciteParticule`, `secousse`, `arretSurImage`, `echelleBouton` | Particule qui grandit vite et s'efface lentement, bouton qui ressort, secousse qui retombe, arrêt sur image 40 à 120 ms |
| Performance | `APPAREILS`, `lodParticules(distance, n)` | Appareil de référence modeste (30 i/s) ; moins de particules à distance |
| Rétention | `retention(sessions)`, `diagnostiquer(departs)` | J1, J7, J30 et cause probable (accueil, boucle, progression) ; calcul local, rien n'est envoyé |

## Brancher dans un jeu
```js
// après kwelafe-fx.js ; avant kwelafe-fx-iakwfx-savoirs.js si on veut l'inscription automatique
const B = KwFX_BOUCLES;
B.auditerBoucle({ minute: 'glisser sur la carte', repete: 'cueillir', progression: 'zones à débloquer', alimente: 'zones plus riches', niveaux: 150, educatif: true });
const defis = B.defisDuJour(new Date().toISOString().slice(0, 10));   // à relier aux letchis cumulés
const indices = B.creerIndices();   // dans la boucle EXISTANTE : const i = indices.maj(dtMs, aFaitUnGesteUtile); if (i) montrer(i.type)
B.auditerInterface(boutonsVisibles, { largeur: innerWidth, hauteur: innerHeight });   // dans un test, jamais en jeu
```

## Ce qui n'est volontairement PAS repris de Roblox
Monétisation, boutiques, passes de saison, offres limitées, urgence artificielle. Ils contredisent les règles Kwélafé (aucun achat caché, aucun minuteur culpabilisant, aucune pression pour les enfants). `validerQuete` les refuse.

## Limites
- Les seuils (8 s, 44 px, 24 px, 7 boutons, 10 minutes) sont des points de départ à valider avec de vrais enfants. Seul le contraste suit une norme publiée (WCAG).
- Les formules de récompense et de difficulté sont de notre invention : elles garantissent seulement une récompense croissante.
- Aucun test sur iPhone ni iPad. Module non Stable.
- Le module n'est pas encore branché dans un jeu : à faire en premier dans « La ferme des écoles » (défis du jour, indices, audit d'interface), puis dans les autres au fil des reprises.
