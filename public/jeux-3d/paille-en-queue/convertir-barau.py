import json,struct,base64,io,sys
import numpy as np
from PIL import Image
b=open('/mnt/user-data/uploads/Papangue_Blender/barau_kw.glb','rb').read()
jl,_=struct.unpack('<II',b[12:20]);j=json.loads(b[20:20+jl]);bs=20+jl+8;bin_=b[bs:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
    nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    dt={5126:np.float32,5123:np.uint16,5121:np.uint8,5125:np.uint32,5120:np.int8,5122:np.int16}[a['componentType']]
    off=v.get('byteOffset',0)+a.get('byteOffset',0)
    arr=np.frombuffer(bin_,dtype=dt,count=a['count']*nc,offset=off)
    return arr.reshape(a['count'],nc) if nc>1 else arr.copy()
imgs=[]
for im in j['images']:
    v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
    imgs.append(np.asarray(Image.open(io.BytesIO(bin_[o:o+v['byteLength']])).convert('RGB')).astype(np.float32)/255)
def lin2s(x):return np.where(x<=.0031308,x*12.92,1.055*np.power(np.maximum(x,0),1/2.4)-.055)
P=[];N=[];J=[];W=[];C=[];I=[];base=0
for p in j['meshes'][0]['primitives']:
    pos=acc(p['attributes']['POSITION']);nor=acc(p['attributes']['NORMAL']);uv=acc(p['attributes']['TEXCOORD_0'])
    jn=acc(p['attributes']['JOINTS_0']);wt=acc(p['attributes']['WEIGHTS_0']);ix=acc(p['indices']).astype(np.int64)
    m=j['materials'][p['material']];pb=m['pbrMetallicRoughness']
    if 'baseColorTexture' in pb:
        im=imgs[j['textures'][pb['baseColorTexture']['index']]['source']];h,w,_=im.shape
        x=np.clip((uv[:,0]%1)*(w-1),0,w-1);y=np.clip((uv[:,1]%1)*(h-1),0,h-1)
        x0=x.astype(int);y0=y.astype(int);x1=np.minimum(x0+1,w-1);y1=np.minimum(y0+1,h-1);fx=(x-x0)[:,None];fy=(y-y0)[:,None]
        s=(im[y0,x0]*(1-fx)+im[y0,x1]*fx)*(1-fy)+(im[y1,x0]*(1-fx)+im[y1,x1]*fx)*fy
        col=s  # PNG déjà en sRGB
    else:
        col=lin2s(np.tile(np.array(pb['baseColorFactor'][:3],np.float32),(len(pos),1)))
    P.append(pos);N.append(nor);J.append(jn);W.append(wt);C.append(col);I.append(ix+base);base+=len(pos)
P=np.vstack(P);N=np.vstack(N);J=np.vstack(J).astype(np.uint8);W=np.vstack(W);C=np.vstack(C);I=np.concatenate(I)
W=W/np.maximum(W.sum(1,keepdims=True),1e-6)
H=float(np.abs(P).max())
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
sk=j['skins'][0];joints=sk['joints']
par={}
for i,n in enumerate(j['nodes']):
    for c in n.get('children',[]):par[c]=i
def tr(n):return (n.get('translation',[0,0,0]),n.get('rotation',[0,0,0,1]),n.get('scale',[1,1,1]))
bones=[]
for nj in joints:
    t,q,s=tr(j['nodes'][nj]);pj=par.get(nj);bones.append({"t":t,"q":q,"s":s,"p":joints.index(pj) if pj in joints else -1})
clips={}
for a in j['animations']:
    ch=[];d=0
    for c in a['channels']:
        nd=c['target']['node']
        if nd not in joints:continue
        s=a['samplers'][c['sampler']];t=acc(s['input']);v=acc(s['output'])
        path={'translation':'position','rotation':'quaternion','scale':'scale'}[c['target']['path']]
        d=max(d,float(t.max()))
        ch.append({"b":joints.index(nd),"path":path if path!='quaternion' else 'rotation','t':[round(float(x),4) for x in t],"v":[round(float(x),5) for x in v.reshape(-1)],"step":s.get('interpolation')=='STEP'})
    clips[a['name']]={"d":d,"ch":ch}
# avant : position moyenne des sommets pondérés tête
hi=joints.index(0)
mask=(J[:,0]==hi)&(W[:,0]>.5);zs=P[mask][:,2].mean() if mask.any() else 0
print('H',H,'nv',len(P),'idx',len(I),'tete z',zs,'bbox',P.min(0),P.max(0),file=sys.stderr)
out={"nv":len(P),"H":H,"front":float(np.sign(zs)),"pos":b64((P/H*30000).round().astype(np.int16)),"nor":b64((N*127).round().astype(np.int8)),"jnt":b64(J),"wt":b64((W*255).round().astype(np.uint8)),"idx":b64(I.astype(np.uint32 if len(P)>65535 else np.uint16)),"ibm":b64(acc(sk['inverseBindMatrices']).astype(np.float32)),"col":b64((np.clip(C,0,1)*255).round().astype(np.uint8)),"bones":bones,"joints":list(range(len(joints))),"clips":clips}
open('/tmp/barau/barau-data.js','w').write("// Pétrel de Barau (Pterodroma baraui) : modèle Blender de KWélafé (GLB), textures cuites en couleurs de sommets, compacté par outils/convertir-barau.py.\nexport const BR="+json.dumps(out,separators=(',',':'))+";\n")
