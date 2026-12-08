# -*- coding: utf-8 -*-
# Tec-tec (Saxicola tectes) : fabrication Blender 5.x, KWélafé. Executer les blocs dans l'ordre (ou ce fichier entier).
import bpy, bmesh, math, random, time
from math import pi, sin, cos, sqrt, radians
from mathutils import Vector, Matrix, Euler


# ===== 01_outils.py =====

import bpy, bmesh, math, random
from math import pi, sin, cos, sqrt, radians
from mathutils import Vector, Matrix, Euler

def lerp(a,b,t): return a+(b-a)*t
def clamp(x,a=0.0,b=1.0): return max(a,min(b,x))
def sstep(a,b,x):
    if a==b: return 1.0 if x>=a else 0.0
    t=clamp((x-a)/(b-a)); return t*t*(3-2*t)
def mix(c1,c2,t): return tuple(lerp(c1[i],c2[i],t) for i in range(3))
def lin(c):  # sRGB (0-1) -> linear
    return tuple((v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4) for v in c[:3])

def catmull(vals, t):
    n=len(vals); i=int(clamp(t,0,n-1-1e-9)); f=t-i
    p0=vals[max(i-1,0)]; p1=vals[i]; p2=vals[min(i+1,n-1)]; p3=vals[min(i+2,n-1)]
    return 0.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f*f*f)

def loft(keys, M=46, N=28, p=2.3):
    """keys: list of (y, zc, rx, rt, rb, xc). Loft along Y (facing -Y). Returns bm, ring-center info per vertex."""
    cols=list(zip(*keys))
    bm=bmesh.new(); rings=[]; info=[]
    L=len(keys)
    for m in range(M):
        t=(L-1)*m/(M-1)
        y,zc,rx,rt,rb,xc=[catmull(list(c),t) for c in cols]
        rx=max(rx,0.002); rt=max(rt,0.002); rb=max(rb,0.002)
        ring=[]
        for k in range(N):
            a=2*pi*k/N; c=cos(a); s=sin(a)
            x=xc+rx*math.copysign(abs(c)**(2/p),c)
            z=zc+(rt if s>0 else rb)*math.copysign(abs(s)**(2/p),s)
            v=bm.verts.new((x,y,z)); ring.append(v); info.append((xc,zc))
        rings.append(ring)
    for m in range(M-1):
        for k in range(N):
            a=rings[m][k]; b=rings[m][(k+1)%N]; c=rings[m+1][(k+1)%N]; d=rings[m+1][k]
            try: bm.faces.new((a,b,c,d))
            except ValueError: pass
    # caps
    for ring,sgn in ((rings[0],-1),(rings[-1],1)):
        cx=sum(v.co.x for v in ring)/N; cy=sum(v.co.y for v in ring)/N; cz=sum(v.co.z for v in ring)/N
        pole=bm.verts.new((cx,cy+sgn*0.006,cz))
        for k in range(N):
            try:
                if sgn<0: bm.faces.new((ring[(k+1)%N],ring[k],pole))
                else: bm.faces.new((ring[k],ring[(k+1)%N],pole))
            except ValueError: pass
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    return bm

def tube(pts, radii, sides=6, cap=True):
    pts=[Vector(p) for p in pts]; n=len(pts)
    bm=bmesh.new(); rings=[]
    for i,pp in enumerate(pts):
        t=(pts[min(i+1,n-1)]-pts[max(i-1,0)]).normalized()
        ref=Vector((1,0,0)) if abs(t.x)<0.9 else Vector((0,1,0))
        a=t.cross(ref).normalized(); b=t.cross(a).normalized()
        r=radii[i]; ring=[]
        for k in range(sides):
            ang=2*pi*k/sides
            ring.append(bm.verts.new(pp+a*cos(ang)*r+b*sin(ang)*r))
        rings.append(ring)
    for i in range(n-1):
        for k in range(sides):
            try: bm.faces.new((rings[i][k],rings[i][(k+1)%sides],rings[i+1][(k+1)%sides],rings[i+1][k]))
            except ValueError: pass
    if cap:
        for ring,idx in ((rings[0],0),(rings[-1],n-1)):
            c=bm.verts.new(pts[idx])
            for k in range(sides):
                try: bm.faces.new((ring[k],ring[(k+1)%sides],c) if idx==0 else (ring[(k+1)%sides],ring[k],c))
                except ValueError: pass
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    return bm

def feather(root, D, length, hw, droop=0.04, cup=0.012, segs=10, shape=0.5, tipround=0.5, zoff=0.0, lift=0.0):
    """Single-sided ribbon feather. returns bm, plus list of (u,v) per vertex (v in -1..1)."""
    root=Vector(root); D=Vector(D).normalized()
    S=D.cross(Vector((0,0,1)))
    if S.length<1e-4: S=Vector((1,0,0))
    S=S.normalized()
    bm=bmesh.new(); rows=[]; uv=[]
    for i in range(segs+1):
        u=i/segs
        w=hw*(0.45+0.55*sstep(0.0,0.30,u))*((1-u**3.0)**tipround) if u<1 else 0.002
        w=max(w,0.002)
        base=root+D*(u*length)+Vector((0,0,-droop*u*u*length+zoff+lift*u))
        row=[]
        for j,vv in enumerate((-1,0,1)):
            z=0.006*(1-abs(vv)) - cup*(abs(vv)**2)
            v=bm.verts.new(base+S*(vv*w)+Vector((0,0,z)))
            row.append(v); uv.append((u,vv))
        rows.append(row)
    for i in range(segs):
        for j in range(2):
            a=rows[i][j]; b=rows[i][j+1]; c=rows[i+1][j+1]; d=rows[i+1][j]
            try: bm.faces.new((a,b,c,d))
            except ValueError: pass
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    # make all normals face up-ish
    for f in bm.faces:
        if f.normal.z<0: f.normal_flip()
    return bm, uv

def mirrorx(bm):
    bmesh.ops.scale(bm,vec=(-1,1,1),verts=bm.verts[:],space=Matrix.Identity(4))
    bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
    return bm

def to_object(bm, name, coll, colorfn=None, vgroup=None, smooth=True, color_info=None):
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    n=len(mesh.vertices)
    if smooth:
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    if colorfn is not None:
        ca=mesh.color_attributes.new('Col','FLOAT_COLOR','POINT')
        buf=[]
        for i,v in enumerate(mesh.vertices):
            c=colorfn(i,v.co,(color_info[i] if color_info else None))
            c=lin(c); buf.extend((c[0],c[1],c[2],1.0))
        ca.data.foreach_set('color',buf)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh); coll.objects.link(ob)
    if vgroup:
        g=ob.vertex_groups.new(name=vgroup); g.add(list(range(n)),1.0,'REPLACE')
    return ob


# ===== 02_corps_couleurs.py =====

BODY_KEYS=[
 (-0.65,1.53,0.05,0.06,0.05,0),(-0.59,1.54,0.16,0.16,0.13,0),(-0.49,1.57,0.29,0.25,0.19,0),
 (-0.37,1.57,0.335,0.275,0.22,0),(-0.25,1.53,0.335,0.27,0.24,0),(-0.17,1.41,0.34,0.27,0.30,0),
 (-0.09,1.24,0.40,0.30,0.43,0),(0.0,1.10,0.44,0.33,0.52,0),(0.15,1.03,0.44,0.33,0.52,0),
 (0.30,1.00,0.39,0.29,0.45,0),(0.45,1.00,0.30,0.23,0.31,0),(0.58,1.00,0.19,0.15,0.18,0),(0.70,0.99,0.10,0.09,0.09,0)]

C_BLACK=(0.075,0.065,0.065); C_WHITE=(0.93,0.92,0.89); C_ORANGE=(0.80,0.44,0.16)
C_GREYW=(0.78,0.77,0.73)

def noise_v(co,s=1.0):
    r=random.Random(int(abs(co.x*977)+abs(co.y*1313)*3+abs(co.z*733)*7)); return (r.random()-0.5)*s

def male_body_color(i,co,info):
    x,y,z=co; xc,zc=info
    dz=z-zc; dx=x-xc; L=max(math.hypot(dx,dz),1e-4); nx=dx/L; nz=dz/L
    c=C_BLACK
    # gorge / menton blancs (bas de la tete)
    if y<-0.18:
        w=sstep(-0.05,-0.55,nz)*sstep(-0.59,-0.47,y)  # dessous de la tete
        # col blanc: bande sur le cote du cou, derriere la joue
        collar=sstep(-0.37,-0.29,y)*sstep(-0.07,-0.17,y)*sstep(1.53,1.37,z)
        c=mix(c,C_WHITE,max(w,collar))
    # poitrine orange sous le col
    chest=sstep(-0.26,-0.14,y)*sstep(0.34,0.12,y)*sstep(1.28,1.06,z)*sstep(0.62,0.85,z)
    side=0.30+0.70*abs(nx)
    c=mix(c,C_ORANGE,clamp(chest*side*1.15))
    # ventre blanc-gris
    belly=sstep(0.10,-0.30,nz)*sstep(-0.12,0.0,y)
    c=mix(c,C_GREYW,belly*(1-chest*0.9))
    # flancs gris juste sous l'aile
    flank=sstep(0.6,0.0,abs(nz))*sstep(0.0,0.25,y)*sstep(0.55,0.35,y)*(1-belly)
    c=mix(c,(0.30,0.29,0.28),flank*0.5)
    # croupion et sous-caudales
    rump=sstep(0.36,0.52,y)*sstep(0.3,-0.4,nz)
    c=mix(c,C_GREYW,rump*0.9)
    under=sstep(0.30,0.45,y)*sstep(-0.2,-0.7,nz)
    c=mix(c,C_WHITE,under)
    # sourcil blanc fin
    sup=sstep(-0.53,-0.47,y)*sstep(-0.25,-0.31,y)*(1-sstep(0.12,0.2,abs(nz-0.55)))*sstep(0.55,0.8,abs(nx))*sstep(1.55,1.57,z)*sstep(1.65,1.61,z)
    c=mix(c,C_WHITE,sup*0.85)
    n=noise_v(co,0.10)
    return tuple(clamp(v*(1+n)) for v in c)

def female_body_color(i,co,info):
    x,y,z=co; xc,zc=info
    dz=z-zc; dx=x-xc; L=max(math.hypot(dx,dz),1e-4); nx=dx/L; nz=dz/L
    BR=(0.43,0.35,0.27); CROWN=(0.34,0.27,0.20); BUFF=(0.80,0.64,0.46); CREAM=(0.88,0.82,0.70); PALE=(0.82,0.76,0.66)
    c=BR
    c=mix(c,CROWN,sstep(1.47,1.59,z)*sstep(-0.25,-0.57,y)*sstep(0.0,0.8,nz))
    # gorge claire
    throat=sstep(-0.57,-0.49,y)*sstep(-0.08,-0.35,y)*sstep(0.1,-0.7,nz)
    c=mix(c,PALE,throat*0.9)
    # poitrine chamois, ventre creme
    chest=sstep(-0.24,-0.12,y)*sstep(0.25,0.05,y)*sstep(0.0,-0.35,nz+0.15)
    c=mix(c,BUFF,clamp(chest+0.45*sstep(0.35,-0.5,nz)*sstep(-0.3,-0.1,y)))
    belly=sstep(0.1,-0.5,nz)*sstep(-0.05,0.08,y)
    c=mix(c,CREAM,belly)
    # croupion et sous-caudales
    c=mix(c,(0.72,0.58,0.42),sstep(0.38,0.55,y)*sstep(0.4,-0.1,nz))
    c=mix(c,CREAM,sstep(0.30,0.45,y)*sstep(-0.2,-0.7,nz))
    # stries du dos
    stripe=0.5+0.5*sin(y*60+x*20)
    c=tuple(v*(1-0.08*stripe*sstep(0.0,0.6,nz)) for v in c)
    n=noise_v(co,0.14)
    return tuple(clamp(v*(1+n)) for v in c)

def beak_color(i,co,info): return (0.045,0.04,0.045)
def leg_color(i,co,info): return (0.075,0.07,0.075)
def eye_color(i,co,info):
    # coordonnees locales relatives au centre de l'oeil
    x,y,z=co
    d=(Vector((x,y,z))-info['c']).normalized()
    hl=sstep(0.82,0.93,d.dot(Vector((0.25 if info['side']>0 else -0.25,-0.55,0.8)).normalized()))
    base=(0.03,0.02,0.02)
    c=mix(base,(1,1,1),hl)
    if info.get('sex')=='F':
        out=d.dot(Vector((1 if info['side']>0 else -1,0,0)))
        c=mix(c,(0.86,0.80,0.68),sstep(0.62,0.50,out)*(1-hl))
    return c

def get_collection(name):
    c=bpy.data.collections.get(name)
    if c is None:
        c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c

def build_static(sex):
    coll=get_collection('Tectec_'+sex)
    objs={}
    cf=male_body_color if sex=='M' else female_body_color
    bm=loft(BODY_KEYS)
    info=[]; 
    # recompute ring centre info per vertex (xc,zc) : derive from y by sampling
    cols=list(zip(*BODY_KEYS)); L=len(BODY_KEYS)
    # approximate: for each vertex, find zc by nearest ring in y
    ys=[catmull(list(cols[0]),(L-1)*m/45) for m in range(46)]
    zcs=[catmull(list(cols[1]),(L-1)*m/45) for m in range(46)]
    inf=[]
    for v in bm.verts:
        j=min(range(46),key=lambda m:abs(ys[m]-v.co.y)); inf.append((0.0,zcs[j]))
    objs['body']=to_object(bm,'body_'+sex,coll,cf,None,True,inf); bm.free()
    # bec superieur / inferieur
    up=loft([(-0.92,1.515,0.004,0.004,0.004,0),(-0.82,1.525,0.026,0.022,0.018,0),(-0.71,1.535,0.052,0.044,0.034,0),(-0.59,1.54,0.072,0.056,0.044,0)],M=14,N=12,p=2.0)
    objs['beak_up']=to_object(up,'beak_up_'+sex,coll,beak_color,None,True,[(0,0)]*len(up.verts)); up.free()
    lo=loft([(-0.86,1.488,0.004,0.004,0.004,0),(-0.76,1.492,0.020,0.013,0.011,0),(-0.67,1.498,0.040,0.024,0.018,0),(-0.57,1.502,0.060,0.034,0.024,0)],M=12,N=12,p=2.0)
    objs['beak_low']=to_object(lo,'beak_low_'+sex,coll,beak_color,None,True,[(0,0)]*len(lo.verts)); lo.free()
    # yeux
    for s,nm in ((1,'L'),(-1,'R')):
        bmx=bmesh.new(); bmesh.ops.create_uvsphere(bmx,u_segments=14,v_segments=10,radius=0.074)
        cen=Vector((s*0.272,-0.45,1.60))
        for v in bmx.verts: v.co.y*=0.85; v.co+=cen
        o=to_object(bmx,'eye_'+nm+'_'+sex,coll,eye_color,None,True,[{'c':cen,'side':s,'sex':sex}]*len(bmx.verts)); bmx.free()
        objs['eye_'+nm]=o
    # pattes
    for s,nm in ((1,'L'),(-1,'R')):
        x=s*0.19
        bmx=tube([(x,0.02,0.72),(x*1.02,0.10,0.56),(x*1.03,0.14,0.46),(x*1.03,0.07,0.25),(x*1.03,-0.01,0.055)],[0.058,0.046,0.040,0.035,0.035],6)
        objs['leg_'+nm]=to_object(bmx,'leg_'+nm+'_'+sex,coll,leg_color,None,True,[(0,0)]*len(bmx.verts)); bmx.free()
        # orteils avant (3) et pouce arriere
        for k,(ang,ln) in enumerate(((-28,0.17),(0,0.23),(28,0.17))):
            a=radians(ang); d=Vector((sin(a),-cos(a),0))
            base=Vector((x*1.03,-0.01,0.055))
            p0=base; p1=base+d*ln*0.55+Vector((0,0,-0.015)); p2=base+d*ln+Vector((0,0,-0.02)); p3=p2+d*0.05+Vector((0,0,-0.045))
            bmx=tube([p0,p1,p2,p3],[0.026,0.022,0.018,0.004],5)
            objs[f'toe_{nm}{k}']=to_object(bmx,f'toe_{nm}{k}_{sex}',coll,leg_color,None,True,[(0,0)]*len(bmx.verts)); bmx.free()
        base=Vector((x*1.03,-0.01,0.055))
        bmx=tube([base,base+Vector((0,0.09,-0.012)),base+Vector((0,0.16,-0.02)),base+Vector((0,0.20,-0.06))],[0.026,0.022,0.018,0.004],5)
        objs[f'hallux_{nm}']=to_object(bmx,f'hallux_{nm}_{sex}',coll,leg_color,None,True,[(0,0)]*len(bmx.verts)); bmx.free()
    return objs


# ===== 03_materiaux_scene.py =====

def make_materials():
    mats={}
    for name,rough,spec in (('tectec_plumage',0.62,0.35),('tectec_eye',0.08,0.8)):
        m=bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
        out=nt.nodes.new('ShaderNodeOutputMaterial'); bs=nt.nodes.new('ShaderNodeBsdfPrincipled')
        ca=nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name='Col'
        nt.links.new(ca.outputs['Color'],bs.inputs['Base Color']); nt.links.new(bs.outputs['BSDF'],out.inputs['Surface'])
        bs.inputs['Roughness'].default_value=rough
        for k in ('Specular IOR Level','Specular'):
            if k in bs.inputs: bs.inputs[k].default_value=spec
        m.use_backface_culling=False
        mats[name]=m
    return mats

def apply_materials(objs):
    mats=make_materials()
    for k,o in objs.items():
        if o.type!='MESH': continue
        m=mats['tectec_eye'] if k.startswith('eye') else mats['tectec_plumage']
        o.data.materials.clear(); o.data.materials.append(m)

def setup_stage():
    sc=bpy.context.scene
    try: sc.render.engine='BLENDER_EEVEE'
    except TypeError: sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x=720; sc.render.resolution_y=720
    sc.render.film_transparent=False
    w=bpy.data.worlds.get('TectecWorld') or bpy.data.worlds.new('TectecWorld'); sc.world=w; w.use_nodes=True
    bg=w.node_tree.nodes.get('Background'); bg.inputs[0].default_value=(0.62,0.72,0.58,1); bg.inputs[1].default_value=0.9
    sc.view_settings.view_transform='Standard'
    if 'Sun_T' not in bpy.data.objects:
        ld=bpy.data.lights.new('Sun_T','SUN'); ld.energy=3.2; ld.angle=0.3
        lo=bpy.data.objects.new('Sun_T',ld); sc.collection.objects.link(lo); lo.rotation_euler=(math.radians(50),math.radians(10),math.radians(-35))
        fd=bpy.data.lights.new('Fill_T','SUN'); fd.energy=1.0
        fo=bpy.data.objects.new('Fill_T',fd); sc.collection.objects.link(fo); fo.rotation_euler=(math.radians(70),0,math.radians(150))
    if 'Cam_T' not in bpy.data.objects:
        cd=bpy.data.cameras.new('Cam_T'); co=bpy.data.objects.new('Cam_T',cd); sc.collection.objects.link(co); sc.camera=co
    return sc

def shot(path, loc, target=(0,0.1,0.85), lens=60, res=(720,720)):
    sc=bpy.context.scene; co=bpy.data.objects['Cam_T']; sc.camera=co
    co.location=Vector(loc); d=Vector(target)-co.location
    co.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); co.data.lens=lens
    sc.render.resolution_x,sc.render.resolution_y=res
    sc.render.filepath=path; sc.render.image_settings.file_format='PNG'
    bpy.ops.render.render(write_still=True)


# ===== 04_plumes_ailes_queue.py =====

def fcolor(sex, kind, u, v, white=0.0):
    if sex=='M':
        base=(0.075,0.065,0.065); edge=(0.20,0.16,0.12)
        if kind=='cov': base=(0.085,0.075,0.07); edge=(0.15,0.12,0.09)
        if kind=='tail': base=(0.07,0.062,0.062); edge=(0.14,0.11,0.09)
    else:
        base=(0.30,0.24,0.18); edge=(0.70,0.60,0.46)
        if kind=='cov': base=(0.40,0.32,0.24); edge=(0.64,0.54,0.42)
        if kind=='tail': base=(0.28,0.22,0.17); edge=(0.52,0.42,0.32)
    t=sstep(0.45,1.0,abs(v))*sstep(0.1,0.6,u)
    c=mix(base,edge,t*(0.85 if sex=='F' else 0.45))
    if sex=='F': c=mix(c,edge,sstep(0.88,1.0,u)*0.45)
    c=tuple(x*(0.78+0.22*sstep(0,0.5,u)) for x in c)
    c=mix(c,(0.93,0.92,0.89),white)
    return c

WING_SH=(0.34,-0.08,1.27)
SEC_X=[0.66+0.035*i for i in range(6)]
PRI_LEN=[0.50,0.56,0.60,0.62,0.60,0.55,0.48,0.40]
PRI_HW=[0.10,0.10,0.10,0.10,0.095,0.085,0.075,0.065]
def wing_specs():
    """liste de dict: name(base), parent, root, theta, len, hw, kind, white, extra feathers"""
    S=[]
    for i in range(3):
        S.append(dict(n=f'ter{i}',parent='humerus',x=0.42+0.06*i,th=100,ln=[0.50,0.54,0.56][i],hw=0.14,z=-0.015,cov=True,white=0))
    for i in range(6):
        S.append(dict(n=f'sec{i}',parent='forearm',x=SEC_X[i],th=94-2*i,ln=0.52+0.015*i,hw=0.14,z=-0.004,cov=True,white=(0.95 if i<2 else 0)))
    for i in range(8):
        S.append(dict(n=f'pri{i}',parent='hand',x=0.88+0.017*i,th=82-7.7*i,ln=PRI_LEN[i],hw=PRI_HW[i],z=0.006,cov=False,white=0))
    return S

def build_wing_feathers(sex, side, coll):
    objs={}; sgn=1 if side=='L' else -1
    for sp in wing_specs():
        bone=f"{side}_{sp['n']}"
        th=radians(sp['th']); D=(cos(th),sin(th),0)
        def mk(root,length,hw,kind,white,zo,nm):
            root=(WING_SH[0]+(root[0]-WING_SH[0]),root[1],WING_SH[2]+zo)
            bm,uv=feather(root,D,length,hw,droop=0.035,cup=0.010)
            if side=='R': mirrorx(bm); 
            o=to_object(bm,nm,coll,lambda i,co,info,k=kind,w=white: fcolor(sex,k,info[0],info[1],w),bone,True,uv); bm.free(); return o
        objs[bone]=mk((sp['x'],WING_SH[1],0),sp['ln'],sp['hw'],'rem',0,sp['z'],f'{bone}_{sex}')
        if sp['cov']:
            objs[bone+'_gc']=mk((sp['x'],WING_SH[1]-0.015,0),0.30,0.10,'cov',0,sp['z']+0.014,f'{bone}_gc_{sex}')
            objs[bone+'_mc']=mk((sp['x'],WING_SH[1]-0.055,0),0.20,0.088,'cov',sp['white'],sp['z']+0.024,f'{bone}_mc_{sex}')
            objs[bone+'_lc']=mk((sp['x'],WING_SH[1]-0.095,0),0.13,0.075,'cov',sp['white'],sp['z']+0.034,f'{bone}_lc_{sex}')
        else:
            objs[bone+'_pc']=mk((sp['x'],WING_SH[1]-0.01,0),0.28,0.065,'cov',0,sp['z']+0.012,f'{bone}_pc_{sex}')
    # bras (bord d'attaque) : tube sur l'axe de l'aile, bras blanc au coude chez le male
    sx=WING_SH[0]
    pts=[(sx+0.00,WING_SH[1]-0.02,WING_SH[2]+0.0),(sx+0.14,WING_SH[1]-0.03,WING_SH[2]+0.0),(sx+0.26,WING_SH[1]-0.035,WING_SH[2]),(sx+0.40,WING_SH[1]-0.03,WING_SH[2]),(sx+0.52,WING_SH[1]-0.02,WING_SH[2])]
    bmx=tube([(sgn*(p[0]),p[1],p[2]) for p in pts],[0.050,0.054,0.050,0.042,0.032],8)
    def armcol(i,co,info):
        x=abs(co.x)
        if sex=='M':
            w=sstep(0.58,0.66,x)*sstep(0.80,0.72,x)
            return mix((0.085,0.075,0.07),(0.93,0.92,0.89),w*0.95)
        return (0.42,0.34,0.26)
    for v in bmx.verts: v.co.z=WING_SH[2]+(v.co.z-WING_SH[2])*0.55
    o=to_object(bmx,f'{side}_arm_{sex}',coll,armcol,None,True,[(0,0)]*len(bmx.verts)); bmx.free(); objs[f'{side}_arm']=o
    return objs

TAIL_ROOT=(0.0,0.64,0.975)
TAIL_GROUPS={'tail_c':(5,6),'tail_L1':(7,8),'tail_L2':(9,10),'tail_L3':(11,),'tail_R1':(3,4),'tail_R2':(1,2),'tail_R3':(0,)}
def build_tail(sex, coll):
    objs={}
    t25=radians(20); D0=Vector((0,cos(t25),-sin(t25)))
    for g,ks in TAIL_GROUPS.items():
        for k in ks:
            psi=radians((k-5.5)*2.0)
            D=(-sin(psi),D0.y*cos(psi),D0.z)
            ln=0.52-0.010*abs(k-5.5)
            root=(TAIL_ROOT[0]+(k-5.5)*0.012,TAIL_ROOT[1],TAIL_ROOT[2]+0.002*(k%2))
            bm,uv=feather(root,D,ln,0.125,droop=0.02,cup=0.01,segs=8,tipround=0.55)
            o=to_object(bm,f'tail{k}_{sex}',coll,lambda i,co,info: fcolor(sex,'tail',info[0],info[1],0),g,True,uv); bm.free()
            objs[f'tail{k}']=o
    return objs


# ===== 05_squelette_poids.py =====

def spine_roll(d):
    d=Vector(d).normalized(); z=Vector((1,0,0)).cross(d)
    if z.length<1e-4: z=Vector((0,0,1))
    return z.normalized()

def build_rig(sex, coll):
    ad=bpy.data.armatures.new('Rig_'+sex); rig=bpy.data.objects.new('Rig_'+sex,ad); coll.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    for o in bpy.context.selected_objects: o.select_set(False)
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb=ad.edit_bones
    def addb(name,head,tail,parent=None,roll=None,deform=True):
        b=eb.new(name); b.head=Vector(head); b.tail=Vector(tail)
        if parent: b.parent=eb[parent]
        b.use_connect=False; b.use_deform=deform
        d=(Vector(tail)-Vector(head))
        b.align_roll(Vector(roll) if roll is not None else spine_roll(d))
        return b
    UP=(0,0,1)
    addb('root',(0,0.05,0),(0,0.25,0),None,(0,0,1),False)
    addb('hips',(0,0.05,0.90),(0,0.25,0.90),'root',(0,0,1),False)
    addb('body',(0,0.30,0.90),(0,-0.08,1.10),'hips')
    addb('chest',(0,-0.08,1.10),(0,-0.17,1.32),'body')
    addb('neck',(0,-0.17,1.32),(0,-0.22,1.50),'chest')
    addb('head',(0,-0.22,1.50),(0,-0.55,1.57),'neck')
    addb('jaw',(0,-0.46,1.48),(0,-0.88,1.49),'head')
    t25=radians(20); D0=Vector((0,cos(t25),-sin(t25))); N=Vector((0,sin(t25),cos(t25)))
    addb('tail',(0,0.60,0.98),Vector((0,0.60,0.98))+D0*0.62,'body',N)
    for g,ks in TAIL_GROUPS.items():
        kavg=sum(ks)/len(ks); psi=radians((kavg-5.5)*2.0)
        D=Vector((-sin(psi),D0.y*cos(psi),D0.z))
        h=Vector((TAIL_ROOT[0]+(kavg-5.5)*0.012,TAIL_ROOT[1],TAIL_ROOT[2]))
        addb(g,h,h+D*0.5,'tail',N)
    for side,s in (('L',1),('R',-1)):
        sh=WING_SH[2]; y=WING_SH[1]
        addb(f'{side}_humerus',(s*0.36,y,sh),(s*0.62,y,sh),'chest',UP)
        addb(f'{side}_forearm',(s*0.62,y,sh),(s*0.88,y,sh),f'{side}_humerus',UP)
        addb(f'{side}_hand',(s*0.88,y,sh),(s*1.00,y,sh),f'{side}_forearm',UP)
        for sp in wing_specs():
            th=radians(sp['th']); D=Vector((s*cos(th),sin(th),0))
            h=Vector((s*sp['x'],y,sh)); addb(f"{side}_{sp['n']}",h,h+D*sp['ln']*0.8,f"{side}_{sp['parent']}",UP)
        x=s*0.19
        addb(f'shank_{side}',(x,0.02,0.72),(x*1.03,0.14,0.46),'body')
        addb(f'tarsus_{side}',(x*1.03,0.14,0.46),(x*1.03,-0.01,0.055),f'shank_{side}')
        addb(f'foot_ik_{side}',(x*1.03,-0.01,0.055),(x*1.03,0.09,0.055),'root',(0,0,1),False)
        addb(f'toes_{side}',(x*1.03,-0.01,0.055),(x*1.03,-0.17,0.04),f'foot_ik_{side}')
        addb(f'hallux_{side}',(x*1.03,-0.01,0.055),(x*1.03,0.15,0.03),f'foot_ik_{side}')
        addb(f'pole_{side}',(x*1.03,0.95,0.55),(x*1.03,1.05,0.55),'root',None,False)
    bpy.ops.object.mode_set(mode='OBJECT')
    # contraintes IK jambes
    for side in ('L','R'):
        pb=rig.pose.bones[f'tarsus_{side}']
        c=pb.constraints.new('IK'); c.target=rig; c.subtarget=f'foot_ik_{side}'
        c.pole_target=rig; c.pole_subtarget=f'pole_{side}'; c.chain_count=2; c.pole_angle=radians(-90 if side=='L' else 90)
        pb.ik_stretch=0.0
    for b in rig.pose.bones: b.rotation_mode='XYZ'
    return rig

def assign_body_weights(body, sex):
    names=['body','chest','neck','head','tail']
    for n in names: body.vertex_groups.new(name=n)
    for v in body.data.vertices:
        y=v.co.y
        wh=sstep(-0.22,-0.38,y); wn=sstep(-0.06,-0.22,y)*(1-wh); wc=sstep(0.24,0.0,y)*(1-wh)*(1-wn)
        wt=sstep(0.50,0.68,y)*0.75
        wb=max(0.0,1-wh-wn-wc-wt)
        for n,w in (('head',wh),('neck',wn),('chest',wc),('tail',wt),('body',wb)):
            if w>1e-4: body.vertex_groups[n].add([v.index],w,'REPLACE')

def assign_leg_weights(ob, side):
    for n in (f'shank_{side}',f'tarsus_{side}','body'):
        if n not in ob.vertex_groups: ob.vertex_groups.new(name=n)
    for v in ob.data.vertices:
        z=v.co.z
        wb=sstep(0.62,0.72,z)
        wt=sstep(0.50,0.38,z)*(1-wb)
        ws=max(0,1-wb-wt)
        for n,w in (('body',wb),(f'shank_{side}',ws),(f'tarsus_{side}',wt)):
            if w>1e-4: ob.vertex_groups[n].add([v.index],w,'REPLACE')

def assemble(sex, coll, objs, rig):
    # groupes
    assign_body_weights(objs['body'],sex)
    for side in ('L','R'): assign_leg_weights(objs['leg_'+side],side)
    def single(o,g):
        if g not in o.vertex_groups: o.vertex_groups.new(name=g)
        o.vertex_groups[g].add(list(range(len(o.data.vertices))),1.0,'REPLACE')
    single(objs['beak_up'],'head'); single(objs['beak_low'],'jaw'); single(objs['eye_L'],'head'); single(objs['eye_R'],'head')
    for side in ('L','R'):
        for k in range(3): single(objs[f'toe_{side}{k}'],f'toes_{side}')
        single(objs[f'hallux_{side}'],f'hallux_{side}')
        # bras : poids selon x
        arm=objs[f'{side}_arm']
        for n in (f'{side}_humerus',f'{side}_forearm',f'{side}_hand'): arm.vertex_groups.new(name=n)
        for v in arm.data.vertices:
            x=abs(v.co.x); wf=sstep(0.54,0.70,x); wh=sstep(0.82,0.94,x)*wf; wf2=wf*(1-wh); wu=1-wf
            for n,w in ((f'{side}_humerus',wu),(f'{side}_forearm',wf2),(f'{side}_hand',wh)):
                if w>1e-4: arm.vertex_groups[n].add([v.index],w,'REPLACE')
    # fusion
    for o in bpy.context.selected_objects: o.select_set(False)
    meshes=[o for o in objs.values() if o.type=='MESH']
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active=objs['body']
    bpy.ops.object.join()
    mesh=bpy.context.view_layer.objects.active; mesh.name='Tectec_'+sex
    # tous les groupes d'os existants
    for b in rig.data.bones:
        if b.use_deform and b.name not in mesh.vertex_groups: mesh.vertex_groups.new(name=b.name)
    mesh.parent=rig
    mod=mesh.modifiers.new('Armature','ARMATURE'); mod.object=rig
    return mesh


# ===== 06_poses.py =====

from copy import deepcopy
D2R=pi/180
FOLD_ROLL={'ter':70,'sec':62,'pri':55}
DEFAULT=dict(root_loc=(0,0,0),root_rot=(0,0,0),hips_loc=(0,0,0),hips_rot=(0,0,0),body_loc=(0,0,0),body_rot=(0,0,0),chest=(0,0,0),neck=(0,0,0),head=(0,0,0),jaw=0.0,
  tail=(0,0,0),tail_spread=0.0,tail_yaw=0.0,
  wing=dict(spread=0.0,elev=0.0,sweep=0.0,elbow=0.0,wrist=0.0,fan=0.0,bend_f=0.0,bend_h=0.0,tip=0.0,twist=0.0,tremble=0.0),
  wing_L=None,wing_R=None,footL=(0,0,0),footR=(0,0,0),toesL=0.0,toesR=0.0,halL=0.0,halR=0.0)

def pose_wing(pb, side, W):
    s=1 if side=='L' else -1
    sp=W['spread']; fold=1-sp
    hy=fold*80+W['sweep']; fy=fold*(-150)+W['elbow']; hd=fold*150+W['wrist']
    e=W['elev']
    def setrot(name,x,y,z):
        pb[name].rotation_euler=Euler((x*D2R,y*D2R,z*D2R),'XYZ')
    setrot(f'{side}_humerus',e,W['twist'],s*hy)
    setrot(f'{side}_forearm',W['bend_f'],0,s*fy)
    setrot(f'{side}_hand',W['bend_h'],0,s*hd)
    sums={'humerus':hy,'forearm':hy+fy,'hand':hy+fy+hd}
    for sp_ in wing_specs():
        kind=sp_['n'][:3]; th=sp_['th']
        phi=th+(1-W['fan'])*(90-th)+0.6*W['sweep']
        z=(phi-th)-sums[sp_['parent']]
        roll=fold*FOLD_ROLL[kind]
        tipb=W['tip']*(int(sp_['n'][3:])/7.0) if kind=='pri' else 0.0
        setrot(f"{side}_{sp_['n']}",tipb,s*roll,s*z)

def apply_pose(rig, P=None):
    Q=deepcopy(DEFAULT)
    if P:
        for k,v in P.items():
            if k=='wing': Q['wing'].update(v)
            else: Q[k]=v
    pb=rig.pose.bones
    for b in pb:
        b.location=(0,0,0); b.rotation_euler=(0,0,0)
    def rot(name,t): pb[name].rotation_euler=Euler((t[0]*D2R,t[1]*D2R,t[2]*D2R),'XYZ')
    pb['root'].location=Vector(Q['root_loc']); rot('root',Q['root_rot'])
    pb['hips'].location=Vector(Q['hips_loc']); rot('hips',Q['hips_rot'])
    pb['body'].location=Vector(Q['body_loc']); rot('body',Q['body_rot'])
    rot('chest',Q['chest']); rot('neck',Q['neck']); rot('head',Q['head'])
    pb['jaw'].rotation_euler=Euler((Q['jaw']*D2R,0,0),'XYZ')
    rot('tail',Q['tail'])
    for g in TAIL_GROUPS:
        sgn=0 if g=='tail_c' else (1 if 'L' in g else -1)
        lvl=0 if g=='tail_c' else int(g[-1])
        pb[g].rotation_euler=Euler((0,0,(sgn*lvl*Q['tail_spread']+Q['tail_yaw']*(1 if lvl==0 else 0.5))*D2R),'XYZ')
    for side in ('L','R'):
        W=dict(Q['wing']); extra=Q.get('wing_'+side)
        if extra: W.update(extra)
        pose_wing(pb,side,W)
        pb['foot_ik_'+side].location=Vector(Q['foot'+side])
        pb['toes_'+side].rotation_euler=Euler((Q['toes'+side]*D2R,0,0),'XYZ')
        pb['hallux_'+side].rotation_euler=Euler((Q['hal'+side]*D2R,0,0),'XYZ')
    bpy.context.view_layer.update()

def show_only(sex_name):
    for o in bpy.data.objects:
        if o.name.startswith('Tectec_') or o.name.startswith('Rig_'):
            o.hide_viewport=not o.name.endswith('_'+sex_name); o.hide_render=o.hide_viewport


# ===== 07_animations.py =====

FPS=60
LOCB=('root','hips','foot_ik_L','foot_ik_R')
SKIP=('shank_L','shank_R','tarsus_L','tarsus_R','pole_L','pole_R')
def bump(t,c,w): return math.exp(-((t-c)/w)**2)
def key_pose(rig,frame):
    for pb in rig.pose.bones:
        if pb.name in SKIP: continue
        pb.keyframe_insert('rotation_euler',frame=frame)
        if pb.name in LOCB: pb.keyframe_insert('location',frame=frame)

def bake(rig,name,N,step,fn,loop=True):
    name=name+'_'+rig.name[-1]
    ad=rig.animation_data or rig.animation_data_create()
    old=bpy.data.actions.get(name)
    if old: bpy.data.actions.remove(old)
    act=bpy.data.actions.new(name); act.use_fake_user=True; ad.action=act
    frames=list(range(0,N+1,step))
    if frames[-1]!=N: frames.append(N)
    for f in frames:
        apply_pose(rig,fn(f,N)); key_pose(rig,f)
    ad.action=None
    return act

AIRZ=0.5
TUCK=(0,0.20,0.46)
def air(P):
    P=dict(P); P.setdefault('root_loc',(0,0,AIRZ)); return P

# ---------- fonctions de pose -----------
def p_idle(f,N):
    t=f/FPS
    P=dict(hips_loc=(0,0,0.006*math.sin(2*pi*t/1.0)),chest=(1.2*math.sin(2*pi*t/1.0),0,0))
    yaw=34*bump(t,1.25,0.32)-40*bump(t,2.95,0.34)
    P['head']=(-6+3*bump(t,2.0,0.4),7*bump(t,1.25,0.4)-6*bump(t,2.95,0.4),yaw)
    P['neck']=(-4,0,yaw*0.3)
    P['tail']=(10*bump(t,0.55,0.07)+16*bump(t,2.1,0.08)+2*math.sin(2*pi*t/2.0),0,3*math.sin(2*pi*t/4.0))
    fl=bump(t,2.1,0.07)+0.7*bump(t,3.45,0.07)
    P['wing']=dict(spread=0.45*fl,elev=22*fl,fan=0.7*fl,sweep=0)
    return P

def p_look(f,N):
    t=f/FPS
    yaw=70*bump(t,0.8,0.35)-75*bump(t,2.1,0.38)
    P=dict(hips_loc=(0,0,0.005*math.sin(2*pi*t/1.5)))
    P['head']=(-4+8*bump(t,1.4,0.3),12*bump(t,0.8,0.3)-12*bump(t,2.1,0.3),yaw)
    P['neck']=(-4,0,yaw*0.35); P['chest']=(0,0,yaw*0.15); P['hips_rot']=(0,0,yaw*0.06)
    P['tail']=(4+6*bump(t,1.45,0.12),0,-yaw*0.08)
    return P

def p_sing(f,N):
    t=f/FPS
    mouth=0.5+0.5*math.sin(2*pi*t*5.0)
    trem=math.sin(2*pi*t*7.5)
    P=dict(hips_rot=(-10,0,0),neck=(-12,0,0),head=(-26+3*math.sin(2*pi*t*2.5),0,6*math.sin(2*pi*t*1.25)),jaw=24*mouth,
           tail=(30,0,0),tail_spread=7,chest=(-4,0,0),hips_loc=(0,0,0.01*math.sin(2*pi*t*5.0)))
    P['wing']=dict(spread=0.16,elev=14+5*trem,fan=0.18,tremble=0)
    return P

def flap_wing(phi,amp,mid,flex,hlag,fanmin,spreadmin):
    s=math.sin(phi); c=math.cos(phi); up=max(0.0,-s)
    return dict(spread=1-spreadmin*up,elev=mid+amp*c,fan=1-fanmin*up,elbow=flex*up,wrist=flex*1.1*up,bend_h=hlag*s,tip=18*max(0,s)-6*up,bend_f=0.4*hlag*s,twist=-8*c)

def p_fly(f,N):
    phi=2*pi*f/N; s=math.sin(phi); c=math.cos(phi)
    P=air(dict(hips_rot=(22+2.5*c,0,0),hips_loc=(0,0,0.035*s),neck=(-10,0,0),head=(-16-2*c,0,0),tail=(-4+3*s,0,0),tail_spread=4,
        footL=TUCK,footR=TUCK,toesL=60,toesR=60,halL=-30,halR=-30,jaw=0))
    P['wing']=flap_wing(phi,48,6,38,12,0.40,0.25)
    return P

def p_hover(f,N):
    phi=2*pi*f/N; s=math.sin(phi); c=math.cos(phi)
    P=air(dict(hips_rot=(-24+3*c,0,0),hips_loc=(0,0,0.03*s),neck=(-6,0,0),head=(-8,0,0),tail=(-26+4*s,0,0),tail_spread=16,
        footL=(0,0.10,0.18),footR=(0,0.10,0.18),toesL=35,toesR=35,halL=-10,halR=-10,jaw=0))
    P['wing']=dict(flap_wing(phi,46,6,10,10,0.15,0.08)); P['wing']['sweep']=-6
    return P

def p_singflight(f,N):
    t=f/FPS; phi=2*pi*t*10.0
    rise=0.16*math.sin(2*pi*t/1.0)
    mouth=0.5+0.5*math.sin(2*pi*t*5.0)
    P=air(dict(hips_rot=(-34,0,0),hips_loc=(0,0,0.03*math.sin(phi)),neck=(-14,0,0),head=(-22,0,0),tail=(36,0,0),tail_spread=14,
        footL=(0,0.10,0.14),footR=(0,0.10,0.14),toesL=25,toesR=25,jaw=26*mouth))
    P['root_loc']=(0,0,AIRZ+rise)
    P['wing']=dict(spread=1,fan=0.8,elev=18+26*math.sin(phi),bend_h=6*math.cos(phi),tip=8*max(0,math.cos(phi)),twist=-6*math.sin(phi),elbow=8,wrist=8)
    return P

def p_hop(f,N,sc=1.0):
    keys=[(0,dict(h=-0.08,pi=8,fy=-0.20,fz=0,toes=10,sp=0.0,el=0,tail=-4)),
          (3,dict(h=-0.14,pi=14,fy=-0.04,fz=0,toes=12,sp=0.0,el=0,tail=-8)),
          (6,dict(h=-0.02,pi=4,fy=0.12,fz=0,toes=28,sp=0.35,el=35,tail=8)),
          (9,dict(h=0.26,pi=-4,fy=0.16,fz=0.22,toes=45,sp=0.6,el=22,tail=12)),
          (12,dict(h=0.18,pi=-6,fy=-0.10,fz=0.14,toes=35,sp=0.5,el=-15,tail=4)),
          (15,dict(h=0.04,pi=2,fy=-0.22,fz=0.03,toes=15,sp=0.25,el=10,tail=-2)),
          (20,dict(h=-0.08,pi=8,fy=-0.20,fz=0,toes=10,sp=0.0,el=0,tail=-4))]
    f=f*20.0/N
    for i in range(len(keys)-1):
        if keys[i][0]<=f<=keys[i+1][0]:
            a=keys[i][1]; b=keys[i+1][1]; u=(f-keys[i][0])/(keys[i+1][0]-keys[i][0]); u=u*u*(3-2*u)
            v={k:lerp(a[k],b[k],u) for k in a}; break
    P=dict(hips_loc=(0,0,v['h']*sc),hips_rot=(v['pi']*sc,0,0),footL=(0,v['fy']*sc,v['fz']*sc),footR=(0,v['fy']*sc,v['fz']*sc),
           toesL=v['toes'],toesR=v['toes'],tail=(v['tail'],0,0),head=(-8-v['pi']*0.5,0,0),neck=(-4,0,0))
    P['wing']=dict(spread=v['sp'],elev=v['el'],fan=min(1,v['sp']*1.4),tip=6*v['sp'])
    return P

def p_walk(f,N):
    def foot(k):
        k=k%N; u=k/N
        if u<0.5:
            r=u/0.5; return (-0.14+0.28*r,0.0)
        r=(u-0.5)/0.5; return (0.14-0.28*r, 0.12*math.sin(pi*r))
    L=foot(f); R=foot(f+N//2)
    ph=2*pi*f/N
    P=dict(hips_loc=(0,0,-0.012-0.014*math.cos(2*ph)),hips_rot=(4,3*math.sin(ph),0),footL=(0,L[0],L[1]),footR=(0,R[0],R[1]),
           head=(-6+4*math.cos(2*ph),0,0),neck=(-3,0,0),tail=(3*math.sin(2*ph),0,2*math.sin(ph)),chest=(0,2*math.sin(ph),0))
    P['toesL']=18*max(0,L[1]/0.12); P['toesR']=18*max(0,R[1]/0.12)
    return P

def p_flick(f,N):
    t=f/N; b=bump(t,0.2,0.1)+0.5*bump(t,0.45,0.1)
    P=dict(hips_loc=(0,0,0.03*bump(t,0.2,0.07)),tail=(28*b,0,0),tail_spread=6*b,head=(-6+10*bump(t,0.2,0.1),0,0),jaw=18*bump(t,0.2,0.07))
    P['wing']=dict(spread=0.5*b,elev=30*b,fan=0.75*b)
    return P

def p_peck(f,N):
    t=f/N
    lean=bump(t,0.5,0.28)
    dip=bump(t,0.34,0.05)+bump(t,0.58,0.05)
    P=dict(hips_rot=(34*lean,0,0),hips_loc=(0,0,-0.08*lean),neck=(30*lean,0,0),head=(-4+34*lean+30*dip,0,0),tail=(22*lean,0,0),
           footL=(0,0,0),footR=(0,0,0),jaw=14*bump(t,0.34,0.03)+14*bump(t,0.58,0.03))
    P['wing']=dict(spread=0.0)
    return P

def p_takeoff(f,N):
    K=[(0,{}),
       (7,dict(hips_loc=(0,0,-0.16),hips_rot=(14,0,0),tail=(-6,0,0),wing=dict(spread=0.5,elev=48,fan=0.8,sweep=0))),
       (11,dict(hips_loc=(0,0,0.04),hips_rot=(10,0,0),tail_spread=8,wing=dict(spread=1,elev=70,fan=1,twist=-10),neck=(-8,0,0),head=(-12,0,0))),
       (15,dict(root_loc=(0,0,0.16),hips_rot=(18,0,0),footL=(0,0.04,0.0),footR=(0,0.04,0.0),toesL=-10,toesR=-10,wing=dict(spread=1,elev=-34,fan=1,bend_h=14,tip=18))),
       (20,dict(root_loc=(0,0,0.34),hips_rot=(22,0,0),footL=(0,0.14,0.30),footR=(0,0.14,0.30),toesL=40,toesR=40,wing=dict(spread=0.78,elev=28,fan=0.65,elbow=36,wrist=40,bend_h=-12))),
       (25,dict(root_loc=(0,0,0.46),hips_rot=(22,0,0),footL=(0,0.18,0.42),footR=(0,0.18,0.42),toesL=55,toesR=55,wing=dict(spread=1,elev=-38,fan=1,bend_h=12,tip=14))),
       (30,None)]
    return _interp_keys(K,f,N,lambda: p_fly(0,10))

def p_land(f,N):
    K=[(0,None),
       (8,dict(root_loc=(0,0,0.38),hips_rot=(-30,0,0),tail=(-28,0,0),tail_spread=24,neck=(-4,0,0),head=(-4,0,0),
               footL=(0,-0.16,0.20),footR=(0,-0.16,0.20),toesL=-10,toesR=-10,wing=dict(spread=1,elev=62,fan=1,sweep=-6,twist=-12))),
       (14,dict(root_loc=(0,0,0.14),hips_loc=(0,0,-0.02),hips_rot=(-14,0,0),tail=(-18,0,0),tail_spread=16,footL=(0,-0.18,-0.12),footR=(0,-0.18,-0.12),toesL=-14,toesR=-14,
                wing=dict(spread=1,elev=-18,fan=1,tip=14,bend_h=10))),
       (19,dict(hips_loc=(0,0,-0.10),hips_rot=(10,0,0),footL=(0,-0.12,0),footR=(0,-0.12,0),tail=(-6,0,0),wing=dict(spread=0.6,elev=42,fan=0.8))),
       (26,dict(hips_loc=(0,0,-0.03),wing=dict(spread=0.18,elev=14,fan=0.2))),
       (32,{})]
    return _interp_keys(K,f,N,lambda: p_fly(0,10))

def _merge(a,b,u):
    """interpolation de dicts de pose (valeurs numeriques, tuples, dicts)"""
    out={}
    for k in set(a)|set(b):
        va=a.get(k,DEFAULT.get(k)); vb=b.get(k,DEFAULT.get(k))
        if k=='wing':
            wa=dict(DEFAULT['wing']); wa.update(va or {}); wb=dict(DEFAULT['wing']); wb.update(vb or {})
            out[k]={kk:lerp(wa[kk],wb[kk],u) for kk in wa}
        elif isinstance(va,tuple): out[k]=tuple(lerp(va[i],vb[i],u) for i in range(len(va)))
        elif va is None: out[k]=vb
        else: out[k]=lerp(va,vb,u)
    return out

def _interp_keys(K,f,N,flyfn):
    K=[(fr,(flyfn() if p is None and fr>0 else (p if p is not None else {}))) for fr,p in K]
    # premiere cle None = pose perchee (vide) pour takeoff ; pour land elle doit etre la pose de vol
    return K

def interp_pose(K,f):
    for i in range(len(K)-1):
        if K[i][0]<=f<=K[i+1][0]:
            u=(f-K[i][0])/max(1,(K[i+1][0]-K[i][0])); u=u*u*(3-2*u)
            return _merge(K[i][1],K[i+1][1],u)
    return K[-1][1]


# ===== 08_actions.py =====

def p_takeoff(f,N):
    K=[(0,{}),
       (7,dict(hips_loc=(0,0,-0.16),hips_rot=(14,0,0),tail=(-6,0,0),wing=dict(spread=0.5,elev=48,fan=0.8))),
       (11,dict(hips_loc=(0,0,0.04),hips_rot=(10,0,0),tail_spread=8,wing=dict(spread=1,elev=70,fan=1,twist=-10),neck=(-8,0,0),head=(-12,0,0))),
       (15,dict(root_loc=(0,0,0.16),hips_rot=(18,0,0),footL=(0,0.04,0.0),footR=(0,0.04,0.0),toesL=-10,toesR=-10,wing=dict(spread=1,elev=-34,fan=1,bend_h=14,tip=18))),
       (20,dict(root_loc=(0,0,0.34),hips_rot=(22,0,0),footL=(0,0.14,0.30),footR=(0,0.14,0.30),toesL=40,toesR=40,wing=dict(spread=0.78,elev=28,fan=0.65,elbow=36,wrist=40,bend_h=-12))),
       (25,dict(root_loc=(0,0,0.46),hips_rot=(22,0,0),footL=(0,0.18,0.42),footR=(0,0.18,0.42),toesL=55,toesR=55,wing=dict(spread=1,elev=-38,fan=1,bend_h=12,tip=14))),
       (30,p_fly(0,10))]
    return interp_pose(K,f*30.0/N)

def p_land(f,N):
    K=[(0,p_fly(0,10)),
       (8,dict(root_loc=(0,0,0.38),hips_rot=(-30,0,0),tail=(-28,0,0),tail_spread=24,neck=(-4,0,0),head=(-4,0,0),
               footL=(0,-0.16,0.20),footR=(0,-0.16,0.20),toesL=-10,toesR=-10,wing=dict(spread=1,elev=62,fan=1,sweep=-6,twist=-12))),
       (14,dict(root_loc=(0,0,0.14),hips_loc=(0,0,-0.02),hips_rot=(-14,0,0),tail=(-18,0,0),tail_spread=16,footL=(0,-0.18,-0.12),footR=(0,-0.18,-0.12),toesL=-14,toesR=-14,
                wing=dict(spread=1,elev=-18,fan=1,tip=14,bend_h=10))),
       (19,dict(hips_loc=(0,0,-0.10),hips_rot=(10,0,0),footL=(0,-0.12,0),footR=(0,-0.12,0),tail=(-6,0,0),wing=dict(spread=0.6,elev=42,fan=0.8))),
       (26,dict(hips_loc=(0,0,-0.03),wing=dict(spread=0.18,elev=14,fan=0.2))),
       (32,{})]
    return interp_pose(K,f*32.0/N)

ACTIONS=[('Idle_Perch',240,6,p_idle),('Look',180,6,p_look),('Sing_Perch',72,2,p_sing),('Fly',10,1,p_fly),('Hover',12,1,p_hover),
         ('Sing_Flight',60,3,p_singflight),('Hop',20,1,p_hop),('Hop_Small',14,1,lambda f,N: p_hop(f,N,0.6)),('Walk',28,2,p_walk),
         ('Flick',24,2,p_flick),('Peck',60,3,p_peck),('Takeoff',30,2,p_takeoff),('Land',32,2,p_land)]
def bake_all(rig,names=None):
    out={}
    for nm,N,step,fn in ACTIONS:
        if names and nm not in names: continue
        t0=time.time(); bake(rig,nm,N,step,fn); out[nm]=round(time.time()-t0,1)
    return out


# ===== 09_reconstruire.py =====

def rebuild(sex):
    for o in list(bpy.data.objects):
        if o.name.endswith('_'+sex) and (o.name.startswith('Tectec_') or o.name.startswith('Rig_') or True) and o.type in ('MESH','ARMATURE'): bpy.data.objects.remove(o,do_unlink=True)
    coll=get_collection('Tectec_'+sex)
    objs=build_static(sex)
    objs.update(build_wing_feathers(sex,'L',coll)); objs.update(build_wing_feathers(sex,'R',coll)); objs.update(build_tail(sex,coll))
    apply_materials(objs)
    rig=build_rig(sex,coll)
    mesh=assemble(sex,coll,objs,rig)
    return rig,mesh
