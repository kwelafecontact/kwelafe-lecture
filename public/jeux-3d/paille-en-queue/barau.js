// Pétrel de Barau (Pterodroma baraui) : modèle Blender de KWélafé, avec squelette et animations de vol (Fly_Flap, Glide).
// Données compactées dans barau-data.js. Même échelle que les autres oiseaux (1 cm réel = KM_CM km). ?barau=0 pour revenir au pétrel simple.
import {BR} from './barau-data.js';
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
let CACHE=null;
function charger(T){
  if(CACHE)return CACHE;
  const nv=BR.nv,pos16=new Int16Array(b64(BR.pos)),nor8=new Int8Array(b64(BR.nor)),jn=new Uint8Array(b64(BR.jnt)),wt8=new Uint8Array(b64(BR.wt)),u8=new Uint8Array(b64(BR.col));
  const idx=nv>65535?new Uint32Array(b64(BR.idx)):new Uint16Array(b64(BR.idx)),ibm=new Float32Array(b64(BR.ibm));
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),wt=new Float32Array(nv*4),col=new Float32Array(nv*3);
  for(let i=0;i<nv*3;i++){pos[i]=pos16[i]/30000*BR.H;nor[i]=nor8[i]/127;col[i]=Math.pow(u8[i]/255,2.2);}
  for(let i=0;i<nv*4;i++)wt[i]=wt8[i]/255;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(jn),4));g.setAttribute('skinWeight',new T.BufferAttribute(wt,4));g.setIndex(new T.BufferAttribute(idx,1));
  const clipDe=nom=>{const c=BR.clips[nom],tr=[];for(const ch of c.ch){const K=ch.path==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;const tk=new K('b'+ch.b+'.'+(ch.path==='rotation'?'quaternion':ch.path),ch.t.slice(),ch.v.slice());if(ch.step)tk.setInterpolation(T.InterpolateDiscrete);tr.push(tk);}return new T.AnimationClip(nom,c.d,tr);};
  CACHE={g,ibm,clips:{vol:clipDe('Fly_Flap'),plane:clipDe('Glide')},mat:new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side:T.DoubleSide})};
  return CACHE;
}
// Renvoie un objet compatible avec les espèces de especes.js (bird, aileG, aileD, pose, hauteurSol) plus maj(dt,bat).
export function creerBarau(T){
  const C=charger(T);
  const bones=BR.bones.map((b,i)=>{const o=new T.Bone();o.name='b'+i;o.position.fromArray(b.t);o.quaternion.fromArray(b.q);o.scale.fromArray(b.s);return o;});
  const racine=new T.Group();bones.forEach((b,i)=>{const p=BR.bones[i].p;(p<0?racine:bones[p]).add(b);});
  const inv=bones.map((_,i)=>new T.Matrix4().fromArray(C.ibm,i*16));
  const m=new T.SkinnedMesh(C.g,C.mat);m.frustumCulled=false;m.add(racine);racine.updateMatrixWorld(true);m.bind(new T.Skeleton(bones,inv),m.matrixWorld);
  const bird=new T.Group(),corps=new T.Group();corps.add(m);corps.scale.setScalar(.0092);bird.add(corps); // 40 cm de long
  const mixer=new T.AnimationMixer(corps),aV=mixer.clipAction(C.clips.vol),aP=mixer.clipAction(C.clips.plane);
  aV.play();aP.play();aV.weight=0;aP.weight=1;aP.time=Math.random()*2;
  const fa=()=>{const o=new T.Object3D();o.userData.hand=new T.Object3D();return o;};
  let w=0;
  return {bird,aileG:fa(),aileD:fa(),hauteurSol:.002,pose(){},
    maj(dt,bat){const v=bat?1:0;w+=(v-w)*Math.min(1,dt*2.5);aV.weight=w;aP.weight=1-w;aV.timeScale=1.1;mixer.update(dt);}};
}
