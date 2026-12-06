#!/usr/bin/env python3
"""Mesure la couleur de la peau du letchi sur les photos de référence (bibliothèque iakwfx Références).
Méthode : on ne garde que les pixels de la peau (teinte rouge à orangé, saturés, ni vert ni fond), puis on prend les 20e, 50e et 80e centiles de luminosité,
et la teinte médiane du fond des sillons (orangé clair, moins saturé). Usage : python3 outils/mesurer-couleurs-letchi.py dossier_des_photos [3 numéros de photos]
Les photos de référence sont celles de la fiche « letchi-rouge » (letchi-rouge-0.jpg à letchi-rouge-2.jpg dans la galerie)."""
import sys, colorsys, json
from PIL import Image
dossier = sys.argv[1]; numeros = [int(n) for n in sys.argv[2:]] or [0, 1, 2]
pl, sil = [], []
for n in numeros:
    im = Image.open(f"{dossier}/letchi-rouge-{n}.jpg").convert("RGB")
    for r, g, b in im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); h *= 360
        if (h >= 345 or h <= 28) and s > 0.5 and v > 0.38: pl.append((r, g, b, v))
        elif 8 <= h <= 34 and 0.22 <= s <= 0.5 and v > 0.72: sil.append((r, g, b, v))
def hexq(L, p):
    L = sorted(L, key=lambda t: t[3]); i = int(p * (len(L) - 1)); w = L[max(0, i - len(L) // 40): i + len(L) // 40 + 1]
    return "#%02x%02x%02x" % tuple(round(sum(t[c] for t in w) / len(w)) for c in range(3))
print(json.dumps({"sombre": hexq(pl, .2), "milieu": hexq(pl, .5), "claire": hexq(pl, .8), "sillon": hexq(sil, .5), "pixelsPeau": len(pl), "pixelsSillon": len(sil)}, indent=1))
