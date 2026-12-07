# iakwfx Références (6 décembre 2026) - RC, non Stable, aucun déploiement

## Implémenté
- `iakwfx/references.js` (chargé par `iakwfx/studio.js`, après le Maître d'œuvre) : recherche d'images sur Wikimedia Commons et iNaturalist, une fiche par sujet, décision de licence par image, palette dominante d'une image, bibliothèque locale, crédits d'auteur.
- Règle de licence : **copie fidèle** seulement pour domaine public, CC0 et CC BY (mention de l'auteur ajoutée aux crédits) ; **relevé seul** (couleurs, proportions, détails, puis redessin) pour tout le reste, y compris CC BY-SA, CC BY-NC, droits réservés et licence inconnue.
- La recherche se lance à la création d'un jeu ou d'un livre, jamais pendant le jeu (hors ligne, pas de CORS, pas de clé exposée).
- Test : `node tests/references.test.cjs` (20 vérifications, réseau simulé).

## Bibliothèque livrée (6 décembre 2026)
- `iakwfx/references-biblio.js` : 6 sujets documentés à partir de vraies recherches sur Commons et iNaturalist : letchi rouge, paille-en-queue, manguier, vacoa, tamarin des Hauts, tangue.
- Par sujet : 4 images choisies à la main (le vrai sujet, pas une carte ni un plat cuisiné), auteur, licence déclarée, décision copie ou relevé, couleurs mesurées sur le centre de chaque photo, et 4 détails visuels.
- Copiables (domaine public, CC0, CC BY) : letchi 3, paille-en-queue 1, vacoa 2, tangue 3. Manguier et tamarin des Hauts : aucune photo copiable trouvée, relevé seul.

## Lien avec le Maître d'œuvre
- Nouvelle étape « 5b. Références visuelles » : si `def.sujetsVisuels` liste des sujets, l'étape n'est « faite » que si chaque sujet a une fiche avec images ; sinon elle reste « à confirmer » et nomme les fiches manquantes. `o.references()` rend l'état et les crédits.
- Le Maître d'œuvre ne lance pas la recherche lui-même (elle est asynchrone) : on la lance avec `references.creer().chercher(...)` puis `enregistrer(fiche)`.
- L'Atelier du site (`kwelafe-fx-iakwfx-atelier*.js`, dépôt kwelafe-lecture et copie dans `jeux/paille-en-queue`) n'est pas modifié : il lira les fiches dans une étape suivante.

## Limites honnêtes
- Recherche réelle testée ici le 6 déc. 2026 (Commons et iNaturalist ont répondu). Les tests automatiques, eux, utilisent un réseau simulé.
- Les licences sont celles que Commons et iNaturalist déclarent : à contrôler sur la page de l'image avant de livrer. Les photos iNaturalist sont presque toutes en droits réservés ou non commerciales : relevé seul.
- Les couleurs mesurées incluent le fond de la photo : ce sont des indications par photo, pas une palette officielle.
- Les 4 détails visuels de chaque sujet viennent de connaissances générales : à confirmer sur les photos avant de dessiner (champ `detailsStatut`).
- Pas encore relié à l'Atelier du site ni aux jeux ; non testé sur iPhone/iPad.

## Arbres lus sur leur fiche (6 déc. 2026)

Les fiches du manguier, du vacoa et du tamarin des Hauts portent désormais `couleursCles` (vert sombre, moyen, clair du feuillage, mesurés par segmentation de la teinte sur la photo, 20e, 50e et 80e centiles de luminosité) et `forme.ratioLargHaut` (largeur divisée par hauteur de l'arbre sur fond de ciel). Valeurs : manguier 0,61, vacoa 0,99, tamarin des Hauts 2,13 (couronne très étalée).

Limites dites : une seule photo par sujet, prise de loin et souvent à l'ombre, donc des verts plus sombres et plus ternes qu'au soleil ; les photos CC BY-SA ne servent qu'au relevé, aucune copie. Les couleurs des fruits ne sont pas mesurées.

Côté site (dépôt kwelafe-lecture), l'Atelier dessine ces trois arbres d'après la fiche avec une fidélité de 0,3 par défaut (0 = recette d'origine, 1 = mesures). Le vacoa a maintenant sa propre recette : il retombait avant sur le buisson de secours. Rien n'est testé sur iPhone ni iPad.
