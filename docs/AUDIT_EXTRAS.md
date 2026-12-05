# AUDIT_EXTRAS : la règle « tous les jeux gratuits + extras payants » (5 décembre 2026)

Généré par `node outils/audit-extras.mjs`. Les colonnes viennent du code ; la colonne « extra recommandé » est un jugement éditorial à valider.

## 1. La règle

1. **Tout jeu publié est gratuit, en entier, pour tout le monde** (abonné ou non, avec ou sans compte). Plus de cadenas, plus d'essai de 3 minutes, plus de premier niveau seulement.
2. **Seuls des extras optionnels se paient**, une fois, via la boutique Shopify : niveaux en plus, décors, contenus éducatifs en plus, apparences, ateliers.
3. **Jamais d'avantage de jeu** (pas de vies, de score ou de temps en plus). **Les letchis ne s'achètent pas** et aucun extra n'en donne.
4. Un adulte valide l'achat (question de contrôle parental) ; pas de minuteur ni de message qui presse.
5. Un extra n'est visible dans un jeu que s'il existe vraiment (état « pret » dans `lib/extras-catalogue.ts`).

## 2. Ce qui a changé dans le code

| Fichier | Changement |
|---|---|
| `lib/jeux/gratuits.ts` | `jeuGratuit()` renvoie toujours vrai, `modeAcces()` toujours « complet », liste d'essai vidée. Avant : Lecture réservait les jeux aux abonnés (seul « Le mot péi du jour » était ouvert) ; Studio avait déjà ouvert tous les jeux le 4/12. |
| `app/jeux/page.tsx` | Cartes toujours ouvertes, bandeau « Les jeux s'ouvrent avec l'abonnement » supprimé, plus de pastille « Offert ». |
| `components/BandeauVisiteur.tsx` | Texte corrigé : « Tous les jeux sont gratuits ». |
| `lib/extras-catalogue.ts` | NOUVEAU. Catalogue des extras, règles, contrôle automatique `verifierCatalogue()`. Vide pour l'instant (rien à vendre qui n'existe pas). |
| `lib/extras.ts`, `migrations/0020_extras.sql` | NOUVEAU. Droits d'achat par compte (ou par courriel si la commande est sans compte). Table créée à la première utilisation, comme pour les letchis. |
| `app/api/extras/route.ts` | NOUVEAU. Extras d'un jeu et ceux que le joueur possède déjà. |
| `app/api/webhooks/shopify/route.ts` | `orders/paid` accorde les droits (par SKU « KWX-… »), `orders/cancelled` et `refunds/create` les retirent. |
| `components/jeux/BoutiqueExtras.tsx` | NOUVEAU. Pastille « Extras » + fenêtre avec contrôle parental. Invisible tant que le jeu n'a aucun extra. Expose `window.KwExtras.possede(id)` au jeu (2D et 3D, y compris dans l'iframe). |
| `components/jeux/CadreJeu.tsx`, `CadreJeu3D.tsx` | Branchent la boutique : **les 79 jeux sont couverts sans modifier un seul fichier de jeu**. |

## 3. Chiffres

- 79 jeux au catalogue (29 en 3D, 50 en 2D), dont **30 publiés** (Lecture ou Studio) ; les autres restent cachés (administrateurs) et seront gratuits à leur ouverture.
- Extra recommandé par famille : cosmetique 1, atelier 12, decor 27, contenu 19, aucun 2, niveaux 18.
- Jeux publiés **sans lien letchis** (rappel de la règle « relie toujours tous les jeux aux letchis ») : Kel fri sa ?.

## 4. Inventaire jeu par jeu

| Jeu | Clé | Type | Niveaux | Publié | Letchis | Extra recommandé |
|---|---|---|---|---|---|---|
| Koup Koup 2 foi | `3d:koup-koup` | 3D | — | Lecture + Studio | oui | cosmetique |
| Koup Rougail v2 | `3d:koup-rougail-v2` | 3D | — | caché (admin) | oui | atelier |
| Cascade Péi v2 | `3d:cascade-pei-v2` | 3D | — | Lecture + Studio | oui | decor |
| Match-3 Péi | `3d:match3-pei` | 3D | — | Lecture + Studio | oui | decor |
| Nouvel an | `3d:pete-petard-v3` | 3D | — | Lecture + Studio | oui | decor |
| M.Edmond Albius | `3d:mariaz-la-vanille-v2` | 3D | — | Lecture + Studio | oui | atelier |
| Zardin Péi | `3d:zardin-pei` | 3D | — | Lecture | oui | decor |
| Fèrm Péi | `3d:ferme-pei` | 3D | — | Lecture | oui | decor |
| Koup Kann | `3d:koup-kann-v2` | 3D | — | Lecture + Studio | oui | decor |
| Letchi Express | `3d:letchi-express` | 3D | — | caché (admin) | non | decor |
| Pêche de rivière | `3d:peche-riviere` | 3D | — | caché (admin) | non | decor |
| Canons du Barachois | `3d:canons-barachois` | 3D | — | caché (admin) | oui | decor |
| Le trésor de la Buse | `3d:tresor-de-la-buse` | 3D | — | caché (admin) | oui | decor |
| Tap Tap Moustik v2 | `3d:tap-tap-moustik-v2` | 3D | — | caché (admin) | oui | decor |
| Bichik Rush | `3d:bichik-rush-v2` | 3D | — | Lecture + Studio | oui | decor |
| Le marché des jus v2 | `3d:marche-des-jus-v2` | 3D | — | caché (admin) | oui | decor |
| Bouclier volcan | `3d:bouclier-volcan-v2` | 3D | — | Lecture + Studio | oui | decor |
| Kass Koko | `3d:kass-koko-v2` | 3D | — | Lecture + Studio | oui | decor |
| Route du Littoral | `3d:route-littoral` | 3D | — | Lecture + Studio | oui | decor |
| Plas Péi | `3d:plas-pei` | 3D | — | Lecture | oui | decor |
| Kar Péi | `3d:kar-pei` | 3D | — | Lecture + Studio | oui | decor |
| Blocs de kaz | `3d:blocs-de-kaz` | 3D | — | Lecture + Studio | oui | decor |
| Pixel Péi | `3d:pixel-pei` | 3D | — | caché (admin) | oui | decor |
| La kaz gramoun | `3d:kaz-gramoun` | 3D | — | caché (admin) | oui | contenu |
| Zoizodoku | `3d:zoizodoku` | 3D | — | Lecture + Studio | oui | decor |
| Le mot péi du jour | `3d:mot-pei` | 3D | — | Lecture | oui | aucun |
| Kosa in shoz ? 3D | `3d:kosa-in-shoz` | 3D | — | caché (admin) | oui | contenu |
| Tang i kour | `3d:tang-i-kour` | 3D | — | caché (admin) | oui | decor |
| Après le cyclone | `3d:apres-cyclone` | 3D | — | caché (admin) | oui | decor |
| Fusion péi | `fusion-pei` | 2D | sans niveaux | Lecture + Studio | précieux + étoiles | decor |
| 2048 péi | `2048-pei` | 2D | sans niveaux | Lecture + Studio | précieux + étoiles | decor |
| Le marché des jus | `marche-des-jus` | 2D | 30 | Lecture | étoiles | niveaux |
| Bazar Krush | `bazar-krush` | 2D | 30 | caché (admin) | non | niveaux |
| Memory péi | `memory-pei` | 2D | 20 | Lecture + Studio | étoiles | niveaux |
| Kel fri sa ? | `kel-fri-sa` | 2D | 15 | Studio | non | niveaux |
| Trie le bazar | `trie-le-bazar` | 2D | 20 | caché (admin) | non | niveaux |
| Rékolt la ! | `rekolt-la` | 2D | 20 | Lecture + Studio | étoiles | niveaux |
| Lèt mélanzé | `let-melanze` | 2D | 20 | Lecture + Studio | étoiles | contenu |
| Marchand du bazar | `marchand-du-bazar` | 2D | 20 | caché (admin) | non | niveaux |
| Kosa in shoz ? | `kosa-in-shoz` | 2D | calculé | Lecture | étoiles | contenu |
| Zarlor, le mot caché | `zarlor` | 2D | calculé | Lecture | étoiles | contenu |
| Oussa i lé ? | `oussa-i-le` | 2D | calculé | Lecture | étoiles | contenu |
| Memory lontan | `memory-lontan` | 2D | 20 | caché (admin) | non | contenu |
| Ramasse les letchis ! | `ramasse-les-letchis` | 2D | 100 | Lecture | précieux + étoiles | niveaux |
| Le cari parfait | `cari-parfait` | 2D | calculé | caché (admin) | non | atelier |
| Les Gardiens de l'île | `gardiens-de-l-ile` | 2D | calculé | caché (admin) | non | contenu |
| Expressions à recoller | `expressions-a-recoller` | 2D | calculé | Lecture | étoiles | contenu |
| L'énigme de la Case Bleue | `case-bleue` | 2D | calculé | caché (admin) | non | contenu |
| Sur les traces des libres | `traces-des-libres` | 2D | calculé | caché (admin) | non | contenu |
| Kabar Marmay | `kabar-marmay` | 2D | 9 | caché (admin) | non | contenu |
| Nout Léritaz | `nout-leritaz` | 2D | ? | caché (admin) | non | contenu |
| Puzzle péi | `puzzle-pei` | 2D | calculé | Lecture + Studio | étoiles | niveaux |
| Coulée de lave | `coulee-de-lave` | 2D | calculé | caché (admin) | non | niveaux |
| Tour de l'île | `maido-run` | 2D | sans niveaux | caché (admin) | précieux + étoiles | decor |
| Paille-en-queue Glide | `paille-en-queue-glide` | 2D | sans niveaux | caché (admin) | précieux + étoiles | decor |
| Fournaise Escape | `fournaise-escape` | 2D | 12 | caché (admin) | précieux + étoiles | niveaux |
| Canyoning Trou de Fer | `canyoning-trou-de-fer` | 2D | 12 | caché (admin) | non | niveaux |
| Parapente Saint-Leu | `parapente-saint-leu` | 2D | 12 | caché (admin) | non | niveaux |
| Moringue Battle | `moringue-battle` | 2D | 8 | caché (admin) | non | niveaux |
| Usine de canne | `usine-de-canne` | 2D | sans niveaux | caché (admin) | précieux + étoiles | atelier |
| Vanille de Bourbon | `vanille-de-bourbon` | 2D | 12 | caché (admin) | non | atelier |
| Mon potager péi | `potager-pei` | 2D | 100 | caché (admin) | précieux + étoiles | niveaux |
| Miel péi | `miel-pei` | 2D | ? | caché (admin) | non | atelier |
| Écailler le poisson | `ecailler-poisson` | 2D | ? | caché (admin) | non | atelier |
| Jus de canne | `jus-de-canne` | 2D | ? | caché (admin) | non | atelier |
| Bonbons coco | `bonbons-coco` | 2D | ? | caché (admin) | non | atelier |
| Marché forain | `marche-forain` | 2D | 12 | caché (admin) | non | niveaux |
| Atelier cuisine péi | `atelier-cuisine-pei` | 2D | calculé | caché (admin) | précieux + étoiles | atelier |
| Rougail Master | `rougail-master` | 2D | 12 | caché (admin) | non | atelier |
| Pêche au gros | `peche-au-gros` | 2D | 12 | caché (admin) | non | niveaux |
| Ti Train lontan | `ti-train-lontan` | 2D | 1 | caché (admin) | non | niveaux |
| Mo du jour | `mo-du-jour` | 2D | sans niveaux | caché (admin) | non | aucun |
| Sirandane Duel | `sirandane-duel` | 2D | 9 | caché (admin) | non | contenu |
| Tisaneur | `tisaneur` | 2D | 10 | caché (admin) | non | atelier |
| Zistoir Dominos | `zistoir-dominos` | 2D | 10 | caché (admin) | non | contenu |
| Cyclone Alerte | `cyclone-alerte` | 2D | 8 | caché (admin) | non | contenu |
| Traversée GR R2 | `traversee-gr-r2` | 2D | 8 | caché (admin) | non | contenu |
| Safari endémique | `safari-endemique` | 2D | 8 | caché (admin) | non | contenu |
| Baleines de Saint-Gilles | `baleines-de-saint-gilles` | 2D | 8 | caché (admin) | non | contenu |

## 5. Idées d'extras par famille (rien n'est en vente tant que le contenu n'existe pas)

- **aucun** (2 jeux) : Rien à vendre : c'est un rendez-vous du jour, il doit rester ouvert à tous pour faire revenir.
- **contenu** (8 jeux) : Pack de contenu : nouveaux thèmes de mots / sirandanes / expressions tirés des livres Kwélafé (quelques dizaines d'entrées vérifiées, graphie de l'Académie).
- **niveaux** (18 jeux) : Saison 2 : un bloc de niveaux supplémentaires (nouvelle règle tous les N niveaux), sans toucher aux niveaux du jeu de base.
- **decor** (27 jeux) : Pack de décors : une saison ou un lieu de plus (ex. nuit, cyclone passé, plage, Hauts), même gameplay, rien d'obligatoire.
- **atelier** (12 jeux) : Pack d'ateliers : recettes ou procédés réels supplémentaires, avec fiche « pour aller plus loin » issue des livres.
- **contenu** (11 jeux) : Épisode en plus : nouvelle enquête, nouvelle fiche patrimoine ou nouveau carnet, avec sources.
- **cosmetique** (1 jeux) : Apparence : tenues, couteaux ou cartes d'une autre époque. Purement visuel, aucun effet sur le score.

## 6. Pour ouvrir un premier extra

1. Créer le contenu dans le jeu et le garder derrière `window.KwExtras.possede("<id>")` (le jeu de base ne change pas).
2. Créer le produit sur Shopify (produit numérique, un seul exemplaire par client) avec un SKU « KWX-… » et le prix choisi.
3. Ajouter l'extra dans `lib/extras-catalogue.ts` avec `etat: "pret"` ; `node --experimental-strip-types outils/tester-extras.mjs` vérifie les règles.
4. Vérifier que le webhook Shopify « orders/paid » est bien déclaré vers `/api/webhooks/shopify` (c'est déjà le cas pour les codes cadeaux).

## 7. Limites connues

- Le test automatique couvre le catalogue et ses règles. L'achat de bout en bout (commande Shopify réelle, webhook, droit visible dans le jeu) n'a **pas** été testé : il n'y a encore aucun produit.
- Un achat sans compte est rattaché au courriel de la commande ; il apparaît quand le joueur se connecte avec ce même courriel.
- Les visiteurs et les élèves de classe voient les extras mais ne peuvent pas acheter (un adulte doit se connecter).
