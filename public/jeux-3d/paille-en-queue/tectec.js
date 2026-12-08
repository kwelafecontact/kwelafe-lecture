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
  const taille=.007; // tec-tec ≈ 12 cm : visible mais petit
  const femelle=oiseau('cF'),male=oiseau('cM');
  const ph=[{r:.035,w:.55,a:0,h:.012,v:1,b:1.0},{r:.05,w:.42,a:2.4,h:.02,v:.9,b:1.15}];
  [[femelle,0],[male,1]].forEach(([o,i])=>{o.scale.setScalar(taille);scene.add(o);const A=o.userData.mixer.clipAction(clips.Fly);A.timeScale=ph[i].b;A.time=i*.07;A.play();o.userData.A=A;o.userData.i=i;o.userData.p=0;o.visible=false;});
  // Mécanique de visite : de temps en temps le couple vient accompagner le papangue (environ 3 minutes), puis repart à ses occupations.
  const DUREE=180,vect=new T.Vector3();
  let t=0,etat='absent',minut=25+Math.random()*25,tv=0;
  const lanc=[{x:0,y:0,z:0,vx:0,vy:0,vz:0},{x:0,y:0,z:0,vx:0,vy:0,vz:0}];
  function venir(){if(etat!=='absent')return;etat='arrive';tv=0;const fx=Math.sin(E.cap),fz=Math.cos(E.cap);
    [femelle,male].forEach((o,i)=>{const c=i?1:-1;o.position.set(E.x+fx*.55+fz*.35*c,E.y+.09,E.z+fz*.55-fx*.35*c);o.visible=true;o.userData.p=0;});}
  function partir(){etat='depart';const fx=Math.sin(E.cap),fz=Math.cos(E.cap);
    [femelle,male].forEach((o,i)=>{const c=i?1:-1,l=lanc[i];l.vx=(fz*c*.5+fx*.1);l.vz=(-fx*c*.5+fz*.1);l.vy=.06+i*.03;});}
  function tick(dt,visible=true){
    if(dt<=0)return;
    t+=dt;
    if(etat==='absent'){minut-=dt;if(minut<=0)venir();}
    else if(etat==='arrive'||etat==='visite'){tv+=dt;if(etat==='arrive'&&tv>6)etat='visite';if(tv>DUREE)partir();}
    else if(etat==='depart'){tv+=dt;}
    if(etat==='absent'){femelle.visible=male.visible=false;return;}
    for(const o of [femelle,male]){
      const d=ph[o.userData.i],l=lanc[o.userData.i];
      const px=o.position.x,pz=o.position.z;
      if(etat==='depart'){
        o.position.x+=l.vx*dt;o.position.y+=l.vy*dt;o.position.z+=l.vz*dt;
        vect.set(o.position.x-E.x,0,o.position.z-E.z);
        if(vect.length()>.9){o.visible=false;if(!femelle.visible&&!male.visible){etat='absent';minut=90+Math.random()*100;}}
      }else{
        // chacun son orbite autour du papangue : rayon, vitesse, hauteur et battement différents
        const a=t*d.w*2.2+d.a,fx=Math.sin(E.cap),fz=Math.cos(E.cap),rx=fz,rz=-fx;
        const av=.2+Math.sin(a*d.v)*d.r*.8,co=(d.i?1:-1)*.05+Math.cos(a)*d.r*.8;
        const tx=E.x+fx*av+rx*co,tz=E.z+fz*av+rz*co,ty=E.y+.012+Math.sin(t*1.6*d.v+d.a)*d.h*1.5;
        const k=etat==='arrive'?Math.min(1,dt*1.3):1; // arrivée en rejoignant peu à peu, puis suivi exact
        o.position.x+=(tx-o.position.x)*k;o.position.y+=(ty-o.position.y)*k;o.position.z+=(tz-o.position.z)*k;
      }
      const dx=o.position.x-px,dz2=o.position.z-pz;
      let c=Math.atan2(Math.sin(E.cap),Math.cos(E.cap));
      if(etat==='depart'||etat==='arrive'){if(dx*dx+dz2*dz2>1e-12)c=Math.atan2(dx,dz2);}
      else c+=Math.sin(t*d.w*2.2+d.a)*.5;
      let e=c-o.rotation.y;e=Math.atan2(Math.sin(e),Math.cos(e));o.rotation.y+=e*Math.min(1,dt*6);
      o.rotation.z=Math.sin(t*1.3+d.a)*.18;
      o.userData.A.timeScale=d.b*(.9+.2*Math.sin(t*.7+d.a));
      o.userData.mixer.update(dt);
    }
  }
  return {tick,femelle,male,venir,partir,etat:()=>etat};
}
