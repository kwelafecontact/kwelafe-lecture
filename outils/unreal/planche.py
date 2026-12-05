#!/usr/bin/env python3
"""Assemble une séquence PNG exportée d'Unreal Engine en planche animée pour KwFX.

Usage :
  python3 outils/unreal/planche.py <dossier_images> <nom> [--taille 256] [--fps 24] [--colonnes 8] [--max 64]

Résultat dans public/jeux/unreal/ :
  <nom>.webp        la planche (grille d'images, fond transparent)
  <nom>.json        {cols, rows, frames, fps, w, h}
Les images doivent avoir un canal alpha (voir docs/UNREAL-VERS-KWFX.md).
"""
import sys, json, math, glob, os, argparse
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument("dossier"); p.add_argument("nom")
p.add_argument("--taille", type=int, default=256, help="côté d'une image de la planche")
p.add_argument("--fps", type=int, default=24)
p.add_argument("--colonnes", type=int, default=8)
p.add_argument("--max", type=int, default=64, help="nombre maximum d'images gardées")
a = p.parse_args()

fichiers = sorted(glob.glob(os.path.join(a.dossier, "*.png")))
if not fichiers:
    sys.exit("Aucun PNG trouvé dans " + a.dossier)
if len(fichiers) > a.max:  # on garde des images régulièrement espacées
    pas = len(fichiers) / a.max
    fichiers = [fichiers[int(i * pas)] for i in range(a.max)]
n = len(fichiers); cols = min(a.colonnes, n); rows = math.ceil(n / cols)
planche = Image.new("RGBA", (cols * a.taille, rows * a.taille), (0, 0, 0, 0))
for i, f in enumerate(fichiers):
    im = Image.open(f).convert("RGBA")
    im.thumbnail((a.taille, a.taille), Image.LANCZOS)
    x = (i % cols) * a.taille + (a.taille - im.width) // 2
    y = (i // cols) * a.taille + (a.taille - im.height) // 2
    planche.paste(im, (x, y))
sortie = os.path.join("public", "jeux", "unreal"); os.makedirs(sortie, exist_ok=True)
planche.save(os.path.join(sortie, a.nom + ".webp"), quality=88, method=6)
json.dump({"cols": cols, "rows": rows, "frames": n, "fps": a.fps, "w": a.taille, "h": a.taille},
          open(os.path.join(sortie, a.nom + ".json"), "w"))
print(f"{n} images, planche {planche.width}x{planche.height}, {os.path.getsize(os.path.join(sortie, a.nom + '.webp'))//1024} Ko")
