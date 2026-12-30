"""Deux bâtiments types de Saint-Denis modelés dans Blender : la case créole à varangue et l'immeuble à balcons.

Usage (dans Blender, onglet Scripting, ou via le serveur MCP Blender) :
    SORTIE = "C:/chemin/vers/dossier"      # facultatif ; sinon rien n'est exporté
    exec(open("types.py", encoding="utf-8").read())

Mètres, y vers le haut dans le GLB (axe Z de Blender vers le haut à l'export). Chaque bâtiment est centré sur son emprise, sol à 0.
Les mesures sont des repères inventés (largeur, hauteur d'étage, pente de toit) : à régler sur les bâtiments relevés (BD TOPO, LiDAR HD).
"""
import bpy, math

def nettoyer():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for b in list(bpy.data.meshes) + list(bpy.data.materials):
        (bpy.data.meshes if isinstance(b, bpy.types.Mesh) else bpy.data.materials).remove(b)

_MAT = {}
def matiere(nom, rgb, rug=.85, metal=0.):
    if nom in _MAT: return _MAT[nom]
    m = bpy.data.materials.new(nom); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1); p.inputs["Roughness"].default_value = rug; p.inputs["Metallic"].default_value = metal
    _MAT[nom] = m; return m

def boite(nom, cx, cy, cz, lx, ly, lz, mat, parent=None, rot=0.):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, cz))
    o = bpy.context.active_object; o.name = nom; o.scale = (lx, ly, lz); o.rotation_euler[2] = rot
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.data.materials.append(mat)
    if parent: o.parent = parent
    return o

def toit_deux_pentes(nom, cx, cy, z0, lx, ly, haut, debord, mat, parent):
    """Toit à deux pentes de tôle ondulée, faîtage le long de x."""
    import bmesh
    me = bpy.data.meshes.new(nom); o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o)
    a, b = lx / 2 + debord, ly / 2 + debord
    v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, 0, haut), (a, 0, haut)]
    f = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)]
    me.from_pydata(v, [], f); me.update()
    # épaisseur
    mod = o.modifiers.new("ep", 'SOLIDIFY'); mod.thickness = .06; mod.offset = 1
    o.location = (cx, cy, z0); o.data.materials.append(mat); o.parent = parent
    # nervures de tôle : petites lattes le long de la pente
    pente = math.atan2(haut, b)
    n = int(lx / .32)
    for i in range(n):
        x = -lx / 2 + .16 + i * .32
        for s in (-1, 1):
            r = boite(f"{nom}_nerv", cx + x, cy + s * b / 2, z0 + haut / 2 + .03, .035, math.hypot(b, haut), .035, mat, parent)
            r.rotation_euler[0] = -s * pente  # le plan de la nervure suit la pente du toit
    return o

def fenetre(nom, x, y, z, larg, haut, face, cadre, verre, volet, parent, avec_volets=True):
    """face : 0 = +y, 1 = -y, 2 = +x, 3 = -x. Fenêtre posée sur le mur, volets ouverts de chaque côté."""
    sens = {0: (0, 1, 0), 1: (0, -1, 0), 2: (1, 0, 0), 3: (-1, 0, 0)}[face]
    ang = {0: 0, 1: 0, 2: math.pi / 2, 3: math.pi / 2}[face]
    ox, oy = sens[0], sens[1]
    def p(dx, dd):  # dx le long du mur, dd vers l'extérieur
        if face in (0, 1): return (x + dx, y + oy * dd)
        return (x + ox * dd, y + dx)
    px, py = p(0, .02); boite(nom + "_verre", px, py, z, larg, .03, haut, verre, parent, ang) if face < 2 else boite(nom + "_verre", px, py, z, .03, larg, haut, verre, parent)
    for k, (dx, w, h, dz) in enumerate([(0, larg + .1, .05, haut / 2 + .025), (0, larg + .1, .05, -haut / 2 - .025), (-larg / 2 - .025, .05, haut, 0), (larg / 2 + .025, .05, haut, 0), (0, .03, haut, 0)]):
        px, py = p(dx, .05)
        if face < 2: boite(f"{nom}_c{k}", px, py, z + dz, w, .05, h, cadre, parent)
        else: boite(f"{nom}_c{k}", px, py, z + dz, .05, w, h, cadre, parent)
    if avec_volets:
        for s in (-1, 1):
            px, py = p(s * (larg / 2 + larg * .26), .06)
            if face < 2: boite(f"{nom}_vol", px, py, z, larg * .5, .03, haut, volet, parent)
            else: boite(f"{nom}_vol", px, py, z, .03, larg * .5, haut, volet, parent)

def garde_corps(nom, x0, y0, x1, y1, z, mat, parent, haut=1.0, pas=.12):
    L = math.hypot(x1 - x0, y1 - y0); n = max(2, int(L / pas)); a = math.atan2(y1 - y0, x1 - x0)
    for i in range(n + 1):
        t = i / n; boite(f"{nom}_bar", x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + haut / 2, .02, .02, haut, mat, parent)
    for dz in (.04, haut):
        boite(f"{nom}_lisse", (x0 + x1) / 2, (y0 + y1) / 2, z + dz, L, .05, .04, mat, parent, a)

def case_creole():
    r = bpy.data.objects.new("case_creole", None); bpy.context.collection.objects.link(r)
    mur = matiere("mur_case", (.80, .66, .42)); cadre = matiere("cadre_blanc", (.93, .92, .88)); verre = matiere("verre", (.25, .35, .42), .1)
    volet = matiere("volet_vert", (.16, .42, .30)); tole = matiere("tole_rouge", (.55, .17, .12), .55, .6); bois = matiere("bois", (.36, .24, .15))
    soc = matiere("soubassement", (.55, .53, .50))
    lx, ly, h = 9.0, 6.0, 2.8
    boite("soubassement", 0, 0, .25, lx + .2, ly + .2, .5, soc, r)
    boite("murs", 0, 0, .5 + h / 2, lx, ly, h, mur, r)
    toit_deux_pentes("toit", 0, 0, .5 + h, lx, ly, 1.9, .55, tole, r)
    # varangue en façade sud (-y) : plancher, poteaux, garde-corps, auvent de tôle
    d = 2.2
    boite("varangue_sol", 0, -ly / 2 - d / 2, .55, lx, d, .12, bois, r)
    for x in (-lx / 2 + .1, -lx / 4, 0, lx / 4, lx / 2 - .1):
        boite("poteau", x, -ly / 2 - d + .1, .55 + 1.35, .12, .12, 2.7, cadre, r)
    garde_corps("varangue", -lx / 2 + .1, -ly / 2 - d + .1, lx / 2 - .1, -ly / 2 - d + .1, .6, cadre, r, .95)
    auv = boite("varangue_toit", 0, -ly / 2 - d / 2, .5 + 2.85, lx + .6, d + .3, .06, tole, r); auv.rotation_euler[0] = math.radians(8)
    # porte et fenêtres
    boite("porte", 0, -ly / 2 - .02, .5 + 1.05, 1.0, .06, 2.1, bois, r)
    for x in (-lx / 2 + 1.6, -lx / 2 + 3.3, lx / 2 - 3.3, lx / 2 - 1.6):
        fenetre("fn", x, -ly / 2, .5 + 1.45, 1.0, 1.25, 1, cadre, verre, volet, r)
    for x in (-2.5, 0, 2.5): fenetre("fb", x, ly / 2, .5 + 1.45, .9, 1.2, 0, cadre, verre, volet, r)
    for y in (-1.3, 1.3):
        fenetre("fe", lx / 2, y, .5 + 1.45, .9, 1.2, 2, cadre, verre, volet, r); fenetre("fo", -lx / 2, y, .5 + 1.45, .9, 1.2, 3, cadre, verre, volet, r)
    # lambrequin (frise de bois découpée sous le bord de la varangue)
    for i in range(int(lx / .25)):
        boite("lambrequin", -lx / 2 + .125 + i * .25, -ly / 2 - d + .02, .5 + 2.65, .14, .02, .25, cadre, r)
    return r

def immeuble(etages=4):
    r = bpy.data.objects.new("immeuble", None); bpy.context.collection.objects.link(r)
    mur = matiere("mur_imm", (.90, .84, .70)); bande = matiere("bande", (.78, .74, .68)); cadre = matiere("alu", (.22, .24, .27), .4, .7)
    verre = matiere("verre", (.25, .35, .42), .1); beton = matiere("beton", (.62, .61, .59)); garde = matiere("garde_beton", (.86, .84, .80)); reserv = matiere("citerne", (.12, .16, .20))
    lx, ly, hr, hE = 16.0, 11.0, 3.6, 3.0
    H = hr + etages * hE
    boite("rdc", 0, 0, hr / 2, lx, ly, hr, bande, r)
    boite("murs", 0, 0, hr + etages * hE / 2, lx, ly, etages * hE, mur, r)
    boite("dalle_toit", 0, 0, H + .08, lx + .3, ly + .3, .16, beton, r)
    for sx, sy, l, w in ((0, ly / 2 + .1, lx + .3, .2), (0, -ly / 2 - .1, lx + .3, .2), (lx / 2 + .1, 0, .2, ly + .3), (-lx / 2 - .1, 0, .2, ly + .3)):
        boite("acrotere", sx, sy, H + .6, l, w, .9, mur, r)
    boite("citerne", 3, 2, H + 1.2, 2.2, 2.2, 2.0, reserv, r); boite("edicule", -4, -1, H + 1.3, 3.0, 2.4, 2.2, bande, r)
    # rez-de-chaussée : vitrines et rideau
    for i in range(4):
        x = -lx / 2 + 2.2 + i * 3.6
        boite("vitrine", x, -ly / 2 - .02, 1.5, 3.0, .04, 2.2, verre, r); boite("cadre_vit", x, -ly / 2 - .05, 2.65, 3.2, .08, .12, cadre, r)
    for e in range(etages):
        z = hr + e * hE
        boite("dalle_etage", 0, -ly / 2 - .55, z + .1, lx - .6, 1.1, .2, beton, r)       # balcon filant sur la façade sud
        garde_corps(f"balc{e}", -lx / 2 + .4, -ly / 2 - 1.05, lx / 2 - .4, -ly / 2 - 1.05, z + .2, garde, r, 1.0, .14)
        for i in range(5):
            x = -lx / 2 + 1.7 + i * 3.15
            fenetre(f"f{e}_{i}", x, -ly / 2, z + 1.55, 1.3, 1.5, 1, cadre, verre, cadre, r, avec_volets=False)
            fenetre(f"fb{e}_{i}", x, ly / 2, z + 1.55, 1.0, 1.2, 0, cadre, verre, cadre, r, avec_volets=False)
        for y in (-2.5, 2.5):
            fenetre(f"fe{e}", lx / 2, y, z + 1.55, 1.0, 1.2, 2, cadre, verre, cadre, r, avec_volets=False)
            fenetre(f"fo{e}", -lx / 2, y, z + 1.55, 1.0, 1.2, 3, cadre, verre, cadre, r, avec_volets=False)
        boite("bande_etage", 0, 0, z, lx + .1, ly + .1, .12, bande, r)
    return r

def assembler(racine):
    """Réunit toutes les pièces d'un bâtiment en un seul objet par matière (peu de nœuds dans le jeu)."""
    pieces = [o for o in racine.children_recursive if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces: o.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = racine.name + "_mesh"; o.parent = None
    bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type='ORIGIN_CURSOR')  # la jonction met l'origine sur la première pièce : on la ramène au centre de l'emprise, sol à 0
    bpy.data.objects.remove(racine); return o

if __name__ == "__main__" or True:
    nettoyer()
    a = assembler(case_creole()); a.location = (-12, 0, 0)
    b = assembler(immeuble()); b.location = (14, 0, 0)
    stats = {o.name: (len(o.data.vertices), len(o.data.polygons)) for o in (a, b)}
    try: SORTIE
    except NameError: SORTIE = None
    if SORTIE:
        for o in (a, b):
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            loc = tuple(o.location); o.location = (0, 0, 0)
            bpy.ops.export_scene.gltf(filepath=f"{SORTIE}/{o.name}.glb", use_selection=True, export_format='GLB', export_apply=True)
            o.location = loc
