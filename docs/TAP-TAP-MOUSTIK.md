# Tap tap moustik (10 décembre 2026)

Jeu 2D `lib/jeux/jeux/tap-tap-moustik.ts` (id `tap-tap-moustik`), qui remplace Tap Tap Moustik v2 (3D) dans la liste de l'espace jeux. Les fichiers de la v2 (`public/jeux-3d/tap-tap-moustik-v2/`) sont gardés, rien n'est supprimé.

## Ce qui est fait
- 150 niveaux en 15 chapitres de 10, deux modes (« Mi vé zoué trankil » et « Mi rode problèm »), réglages calculés par `reglages(niveau, probleme)`.
- Le joueur écrase les moustiques tigres (toucher ou glisser), vide les gîtes pleins d'eau (soucoupe, pneu, seau, bâche, vase, bidon) avant que la larve devienne moustique, et laisse tranquilles abeilles et papillons. La pluie tombe dès le niveau 1 et remplit les récipients à vue d'œil : œufs, larves puis nymphes apparaissent dans l'eau avant qu'un moustique sorte. 12 sortes de gîtes (soucoupe, pneu, seau, bâche, vase, bidon, coupelle de pot, gouttière, boîte de conserve, bassine, noix de coco, brouette), de 3 à 12 à surveiller selon le niveau (deux rangs en portrait). Chaque gîte vidé donne le bon geste (repères ARS La Réunion).
- Un fait de santé publique par chapitre (carnet « Carnet anti-moustiques »), défi du jour, record, série de jours (`creerProgression`).
- KwFX (événements, bannières, éclats), KwFX Perf (pas de temps fixe), letchi précieux toutes les 3 à 5 minutes de jeu (`cadencePrecieux`, 3 par partie au plus, déclaré dans `JEUX_2D_PRECIEUX`).
- Aucun minuteur qui culpabilise, aucune voix, aucun achat caché. En mode tranquille, les piqûres ne font perdre que des étoiles.

## Mesures (rendu logiciel Chromium, robot qui joue vraiment)
Maître de jeu iakwfx, 70 s jouées, niveau 1 puis suivants : tranquille 99 (portrait et paysage), problème 100 (portrait et paysage). Rapports : `certification/iakwfx-tap-tap-moustik-*.txt`. Captures portrait et paysage regardées : aucun chevauchement.
Robot : `node tests/banc-coulee/construire.cjs && node tests/iakwfx-tap-tap-moustik.cjs 70 portrait trankil 1`. Test : `node --import tsx --test tests/tap-tap-moustik.test.ts`.

## Limites
- Non testé sur iPhone ni iPad (Chromium en rendu logiciel seulement).
- Faits repris de repères de santé publique (ARS La Réunion, Santé publique France), reformulés : à relire avant l'ouverture au public (durées du cycle, rayon de vol).
- Le dessin des bêtes est fait par le code (pas d'illustration de KWélafé) ; le fond est dessiné, pas une aquarelle.
- Pas encore ouvert au public : l'id n'est ni dans `JEUX_PUBLIES` ni dans `JEUX_STUDIO_OUVERTS`.
- Le sol sonore est celui du jardin ; aucun son propre au jeu.
