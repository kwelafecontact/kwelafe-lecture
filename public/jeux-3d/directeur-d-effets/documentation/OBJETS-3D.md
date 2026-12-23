# Atelier d'objets 3D (KwFX Objets)

Créé le 15 décembre 2026. Outil de création, pas un jeu : aucune règle de jeu ne s'y applique.

## À quoi il sert

Fabriquer des objets 3D **d'après des images de référence**, le plus fidèlement possible, puis les contrôler avant de s'en servir dans les jeux KwFX, les labos et ateliers péi, et les images des livres.

- Page : `jeux/objets3d-labo/atelier.html` depuis le 23 décembre 2026 (labo « Objets 3D » du Directeur d'effets, onglet « Atelier d'objets »). `index.html` est maintenant le labo « Les objets de Villèle : la matière et le temps », voir `KWFX-PATINE.md`.
- Module : `jeux/paille-en-queue/lib/commun/kwelafe-fx-objets.js` (`KwFX_OBJETS`, option `objets` du Cœur), copie identique dans `jeux/objets3d-labo/`.
- Objets : `jeux/objets3d-labo/objets/<id>/` (`fiche.json`, `detail.glb`, `jeu.glb`, images de référence), liste `objets/liste.js` fabriquée par `node outils/objets3d/liste.cjs`.

## Comment un objet est fabriqué

1. **La demande.** KWélafé donne les images de référence, les vraies dimensions en centimètres et la provenance des images (onglet « Demander un objet » de l'atelier).
2. **L'ébauche (facultative).** Une IA locale sur le PC de KWélafé peut transformer une image en première forme 3D. Elle n'est pas installée : voir « Ce qui n'est pas fait ».
3. **Le modelage.** L'objet est modelé dans Blender, vue par vue, d'après les images : proportions d'abord, puis volumes, puis détails, puis matières.
4. **La sortie.** `outils/objets3d/blender-export.py` (`kw_exporter`) écrit `detail.glb` puis `jeu.glb` (réduction par Decimate jusqu'au plafond du niveau).
5. **Le contrôle.** Dans l'atelier : l'objet posé sur sa référence, « Chercher la meilleure vue », note de silhouette, comparaison à l'œil des couleurs et des détails. La note relevée est écrite dans la fiche (`controle.silhouette`).
6. **La validation.** KWélafé regarde l'objet sur son iPad. L'état de la fiche passe de `ebauche` à `controle`, puis à `valide`.

## Les deux niveaux

| Niveau | Fichier | Plafond repère | Usage |
|---|---|---|---|
| Détail | `detail.glb` | 60 000 triangles | labos, ateliers péi, images pour les livres |
| Jeu | `jeu.glb` | 6 000 triangles | jeux KwFX sur téléphone et tablette |

Les plafonds sont des repères de travail. Ils ne viennent pas d'une mesure sur iPhone ou iPad.

## Ce que mesure la note de silhouette

Le contour de l'image de référence (lu par la transparence, sinon par l'écart au fond uni) et le contour du modèle vu sous le même angle sont ramenés à la même taille, puis comparés : surface commune divisée par surface totale, sur 100. L'atelier donne aussi l'écart du rapport largeur sur hauteur.

Elle ne mesure pas : les couleurs, les matières, les détails à l'intérieur du contour, les faces que l'image ne montre pas. Une photo prise de près déforme le contour (perspective) : la note baisse alors même si l'objet est juste. Un fond chargé rend le contour illisible.

## Dans un jeu

```js
// <script src="../objets3d-labo/kwelafe-fx-objets.js"></script> et <script src="../objets3d-labo/objets/liste.js"></script> avant
const r = await KwFX_OBJETS.charger(THREE, GLTFLoader, 'marmite', { niveau: 'jeu', base: '../objets3d-labo/objets/' });
scene.add(r.objet);   // en mètres ; r.taille en centimètres, r.triangles, r.ecart (écart de hauteur avec la fiche, en %)
```

## Ajouter un objet

1. Créer `jeux/objets3d-labo/objets/<id>/` avec `detail.glb`, `jeu.glb`, les images de référence et `fiche.json` (modèle : `marmite/fiche.json`). Une photo de musée reste sur sa page : la référence porte `lien` au lieu de `fichier`.
2. `node outils/objets3d/liste.cjs` (refuse une fiche incomplète et dit ce qui manque).
3. `node --test tests/kwfx-objets.test.cjs` et `python3 tests/objets3d-labo-browser.py`.

Une image sous droits sert de modèle à observer : elle n'est ni recopiée en texture ni publiée dans le dépôt. Sa provenance est notée dans la fiche.

## Ce qui est vérifié

- `tests/kwfx-objets.test.cjs` : silhouettes, masques, fiches, demande, liste à jour.
- `tests/objets3d-labo-browser.py` (Chromium, rendu logiciel, paysage 1180 × 820 et portrait 390 × 844) : chargement, deux niveaux, meilleure vue retrouvée sur une image de l'objet lui-même (note 97,7 et 96,9), forme sans rapport notée 15, retouche, images sur fond blanc et sans fond, demande, commandes sans chevauchement.
- `tests/directeur-objets3d-browser.py` : section du Directeur.
- `kw_exporter` lancé une fois dans Blender 5.3 sur le PC de KWélafé (15 déc. 2026) sur une forme d'essai : 48 384 triangles en détail, 5 880 en jeu, scène laissée intacte.

## Dans l'artefact du Directeur

L'artefact public ne sait pas contrôler un fichier `.glb`. `node outils/directeur-paquet.cjs <dossier> --artefact` y met donc chaque objet en texte (`<fichier>.glb.json`, base64) et `KwFX_OBJETS.charger` (v1.1) relit ce texte quand le `.glb` manque. Le paquet emporte aussi les modules three.js que l'atelier appelle (`jeux/commun/addons/`). Tests : `tests/directeur-paquet.test.cjs`, `tests/objets3d-paquet-browser.py`. Dans l'artefact, les boutons de téléchargement (image, fichier) ne font rien : l'artefact refuse les téléchargements lancés par la page.

## Ce qui n'est pas fait

- Les huit premiers objets (23 décembre 2026) viennent du musée de Villèle, contrôlés chacun face à **une seule photo** : les faces cachées sont devinées. L'objet d'essai du 15 décembre est retiré.
- **L'IA locale n'est pas installée.** Pistes relevées le 15 déc. 2026 pour une carte de 8 Go : TripoSR et Stable Fast 3D (une image, quelques secondes, formes approximatives), Hunyuan3D-2mini en mode mémoire réduite (plus fin, plus lourd, licence Tencent à lire). Rien n'a été essayé sur le PC. Dans tous les cas l'ébauche reste à corriger dans Blender.
- Le module est une **option** du Cœur KwFX (`objets`, jamais dans le socle) et s'inscrit lui-même dans la mémoire d'iakwfx. Aucun jeu ne s'en sert encore. Letchi Express, gelé, n'a pas reçu la nouvelle copie du Cœur.
- Pas de textures peintes, pas d'objets animés ou articulés, pas de réduction automatique des textures.
- Non Stable, mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.

## Lumière « Plein air » (21 décembre 2026)
Quatrième lumière de l'atelier : l'objet posé sur la terre rouge, sous le ciel et le soleil de l'heure (KwFX Chaîne), avec curseur d'heure et bouton « Profondeur de champ ». Les mesures de silhouette et les images pour les livres restent sur fond uni. `KwFX_OBJETS` non modifié, `?chaine=0` retire le bouton. Détails et limites : `documentation/KWFX-CHAINE.md`. Non Stable, non testé sur iPhone/iPad.

Depuis le Directeur d'effets (finitions du 21 décembre 2026) : la section « Objets 3D » a un quatrième bouton de lumière, « Plein air », à côté de « Lumière de studio », « Soleil péi » et « Dans la kaz ». Contrôlé par `tests/directeur-objets3d-browser.py`.
