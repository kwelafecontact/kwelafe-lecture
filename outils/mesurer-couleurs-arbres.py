#!/usr/bin/env python3
"""Mesure le vert du feuillage et le rapport largeur / hauteur de la couronne sur les photos de référence
(manguier-0, vacoa-3, tamarin-des-hauts-0). Usage : python3 outils/mesurer-couleurs-arbres.py DOSSIER_DES_PHOTOS
Les cadres sont ceux utilisés le 6 déc. 2026 pour les miniatures 360 px de large ; photos CC BY-SA : relevé seul."""
import sys, colorsys
from PIL import Image
D = sys.argv[1] if len(sys.argv) > 1 else '.'
def hexc(r, g, b): return '#%02x%02x%02x' % (r, g, b)
def feuillage(nom, box, h=(70, 160), smin=.25, vmin=.12, vmax=.85):
    im = Image.open(f'{D}/{nom}.jpg').convert('RGB').crop(box); sel = []
    for r, g, b in im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata():
        hh, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
        if h[0] <= hh*360 <= h[1] and s >= smin and vmin <= v <= vmax: sel.append((v, r, g, b))
    sel.sort(); n = len(sel)
    def at(p):
        g = sel[int(n*(p-10)/100):int(n*(p+10)/100)] or sel
        return hexc(*[round(sum(x[i] for x in g)/len(g)) for i in (1, 2, 3)])
    return {'sombre': at(20), 'milieu': at(50), 'claire': at(80), 'pixels': n}
def ratio(nom, box, sol):
    im = Image.open(f'{D}/{nom}.jpg').convert('RGB').crop(box); w, h = im.size; px = im.load(); xs = []; ys = []
    def ciel(r, g, b):
        hh, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255); return (.5 < hh < .7 and s > .2) or (s < .15 and v > .8)
    for y in range(min(h, sol-box[1])):
        for x in range(w):
            if not ciel(*px[x, y]): xs.append(x); ys.append(y)
    xs.sort(); ys.sort(); larg = xs[int(len(xs)*.99)]-xs[int(len(xs)*.01)]; haut = sol-box[1]-ys[int(len(ys)*.005)]
    return round(larg/haut, 2)
print('manguier', feuillage('manguier-0', (10, 15, 128, 150)), ratio('manguier-0', (0, 0, 138, 270), 235))
print('vacoa', feuillage('vacoa-3', (25, 20, 205, 215)), ratio('vacoa-3', (30, 0, 200, 270), 210))
print('tamarin-des-hauts', feuillage('tamarin-des-hauts-0', (10, 35, 350, 205), (40, 150), .12, .1, .7), ratio('tamarin-des-hauts-0', (5, 0, 355, 270), 210))
