# Unreal Engine vers KwFX

Unreal sert d'atelier : il fabrique des effets et des objets très riches, KwFX les joue dans les jeux (site et iPhone/iPad). Unreal ne tourne pas dans le navigateur.

## 1. Effet animé (lave, feu, fumée, eau) : planche animée

**Dans Unreal**
1. Crée l'effet avec Niagara, caméra fixe de face, fond noir.
2. Fais le rendu en séquence PNG, 24 images par seconde, 1 à 3 secondes :
   - le plus simple : Niagara Baker (Window > Niagara Baker), sortie en séquence d'images ;
   - ou Movie Render Queue, sortie « PNG Sequence ». Pour garder la transparence, active Project Settings > Rendering > Post Processing > Alpha Output.
3. Feu, lave, étincelles, lumière : le fond noir suffit (KwFX les ajoute en mode `add`, le noir disparaît). Fumée et vapeur : il faut le canal alpha.

**Sur l'ordinateur**
```
python3 outils/unreal/planche.py <dossier_des_png> lave-jaillissement --taille 256 --fps 24
```
Ça crée `public/jeux/unreal/lave-jaillissement.webp` et `.json`. Garde 64 images au maximum et 256 px par image (planche de 2048 px, supportée par les iPhone).

**Dans un jeu**
```ts
import { PlancheAnimee, LecteurPlanches } from "@/lib/jeux/commun/unreal";
const lecteur = new LecteurPlanches();
const jaillissement = await PlancheAnimee.charger("/jeux/unreal/lave-jaillissement"); // null si absente
// au bon moment :
lecteur.jouer(jaillissement, performance.now() / 1000, x, y, 220, { melange: "add" });
// à chaque image du dessin :
lecteur.dessiner(c, performance.now() / 1000);
```
Si la planche n'existe pas encore, rien ne s'affiche et rien ne casse.

## 2. Objet 3D (kaz, fruit, animal) : glTF

Dans Unreal : File > Export Selected, format glTF (.glb). Les jeux three.js le chargent avec GLTFLoader. Garder moins de 20 000 triangles et des textures de 1024 px au plus. Blender reste possible pour le même export.

## 3. Ce qu'on ne fait pas
- Pas de Pixel Streaming (serveur GPU payant par joueur, impossible dans un EPUB).
- Pas de rendu Unreal en temps réel dans le jeu.

## Licence
Unreal est gratuit au départ ; Epic prend une redevance sur les produits commerciaux au-delà d'un seuil de revenus (à vérifier sur le site d'Epic avant de vendre).
