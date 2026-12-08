// Couple de tec-tec (mâle et femelle) : modèles Blender de KWélafé, volant ensemble mais chacun à son rythme.
// Données compactées dans tectec-data.js (maillage commun, deux jeux de couleurs). ?tectec=0 pour couper.
import {TT} from './tectec-data.js';
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
export function creerTectec({T,scene,E,solKm,small}){
  const pos16=new Int16Array(b64(TT.pos)),nor8=new Int8Array(b64(TT.nor)),jn=new Uint8Array(b64(TT.jnt)),wt8=new Uint8Array(b64(TT.wt)),idx=new Uint16Array(b64(TT.idx));
  const nv=TT.nv,pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),wt=new Float32Array(nv*4);
  for(let i=0;i<nv*3;i++){pos[i]=pos16[i]/30000*TT.H;nor[i]=nor8[i]/127;}
  for(let i=0;i<nv*4;i++)wt[i]=wt8[i]/255;
  const ibm=new Float32Array(b64(TT.ibm));
  const cols=k=>{const u=new Uint8Array(b64(TT[k])),f=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)f[i]=Math.pow(u[i]/255,2.2);return f;};
  const geoPour=c=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(jn),4));g.setAttribute('skinWeight',new T.BufferAttribute(wt,4));g.setIndex(new T.BufferAttribute(idx,1));return g;};
  const clipDe=(nom)=>{const c=TT.clips[nom],tr=[];
    for(const ch of c.ch){const n='b'+ch.b+'.'+(ch.path==='translation'?'position':ch.path==='rotation'?'quaternion':'scale');
      const K=ch.path==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;const t=ch.t.slice(),v=ch.v.slice();
      const tk=new K(n,t,v);if(ch.step)tk.setInterpolation(T.InterpolateDiscrete);tr.push(tk);}
    return new T.AnimationClip(nom,c.d,tr);};
  const clips={Fly:clipDe('Fly'),Hover:clipDe('Hover'),Sing:clipDe('Sing_Flight')};
  function oiseau(cle,sexe){
    const bones=TT.bones.map((b,i)=>{const o=new T.Bone();o.name='b'+i;o.position.fromArray(b.t);o.quaternion.fromArray(b.q);o.scale.fromArray(b.s);return o;});
    const racine=new T.Group();bones.forEach((b,i)=>{const p=TT.bones[i].p;(p<0?racine:bones[p]).add(b);});
    const sq=TT.joints.map(j=>bones[j]);const inv=sq.map((_,i)=>new T.Matrix4().fromArray(ibm,i*16));
    const m=new T.SkinnedMesh(geoPour(cols(cle)),new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0,side:T.DoubleSide}));
    m.frustumCulled=false;m.add(racine);racine.updateMatrixWorld(true);
    m.bind(new T.Skeleton(sq,inv),m.matrixWorld);
    const g=new T.Group();g.add(m);const k=small*.0000+1;
    const mixer=new T.AnimationMixer(g);
    g.userData={m,mixer,actions:{}};
    return g;
  }
  const taille=.009; // tec-tec ≈ 12 cm : visible mais petit
  const femelle=oiseau('cF'),male=oiseau('cM');
  const ph=[{r:.035,w:.55,a:0,h:.012,v:1,b:1.0},{r:.05,w:.42,a:2.4,h:.02,v:.9,b:1.15}];
  [[femelle,0],[male,1]].forEach(([o,i])=>{o.scale.setScalar(taille);scene.add(o);const A=o.userData.mixer.clipAction(clips.Fly);A.timeScale=ph[i].b;A.time=i*.07;A.play();o.userData.A=A;o.userData.i=i;o.userData.p=0;o.visible=false;});
  let t=0;const cible=new T.Vector3(),av=new T.Vector3();
  function tick(dt,visible=true){
    t+=dt;
    for(const o of [femelle,male]){
      o.visible=visible;if(!visible)continue;
      const d=ph[o.userData.i];
      // chacun son orbite autour d'un point devant le papangue : rayon, vitesse, hauteur et battement différents
      const a=t*d.w*2.2+d.a,fx=Math.sin(E.cap),fz=Math.cos(E.cap),rx=fz,rz=-fx;
      // décalage dans le repère du papangue (avant, côté), chacun avec son rayon, sa vitesse et sa hauteur
      const av=.2+Math.sin(a*d.v)*d.r*.8,co=(d.i?1:-1)*.05+Math.cos(a)*d.r*.8;
      const tx=E.x+fx*av+rx*co,tz=E.z+fz*av+rz*co,ty=E.y+.012+Math.sin(t*1.6*d.v+d.a)*d.h*1.5;
      const px=o.position.x,pz=o.position.z;
      o.position.set(tx,ty,tz);o.userData.p=1;
      const dx=fx*(E.vit>0?1:1)+ (Math.cos(a)*-d.w*d.r*rx)*.0 ,dz=fz;
      const c=Math.atan2(E.x-px?fx:fx,fz);let e=c+Math.sin(a)*.5-o.rotation.y;e=Math.atan2(Math.sin(e),Math.cos(e));o.rotation.y+=e*Math.min(1,dt*6);
      o.rotation.z=Math.sin(t*1.3+d.a)*.18;
      o.userData.A.timeScale=d.b*(.9+.2*Math.sin(t*.7+d.a));
      o.userData.mixer.update(dt);
    }
  }
  return {tick,femelle,male};
}
