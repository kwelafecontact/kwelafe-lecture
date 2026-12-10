// Arbres 3D de « Paille-en-queue » : manguier, letchi, vacoa, cocotier, tamarin des Hauts et cryptomeria, modélisés dans Blender d'après des photos.
// De loin, la flore reste en billboards (légère) ; autour de l'oiseau, les plantes de ces 6 espèces deviennent de vrais arbres en 3D (instances),
// et le billboard correspondant disparaît dans le shader (uNear). `?arbres3d=0` pour couper.
import {patchMeteo} from './arbres-meteo.js';
import {ARBRES3D} from './arbres3d-data.js';
import {FLEURS3D} from './fleurs3d-data.js';
import {INDICES_PHI,PHI_ACTIF,genererPhi,capacite} from './flore-phi.js';
import {FLORE as FLORE_D} from './flore-data.js';
const ORDRE=['manguier','letchi','vacoa','cocotier','tamarin','cryptomeria','hibiscus','bougainvillier','ixora','laurierrose','pervenche','flamboyant','jacaranda','ajonc','branle','ambaville'].concat(PHI_ACTIF?INDICES_PHI.map(k=>'phi'+k):[]);
// espèce (indice FLORE) de chaque emplacement ; les 10 derniers sont les plantes à fleurs colorées
const ESP_BLENDER=[0,1,2,3,4,10,34,35,45,111,84,7,59,38,15,14];
// puis les plantes générées à base du nombre d'or (flore-phi.js), une par espèce restante ; `?phi=0` les coupe
export const ESP3D=ESP_BLENDER.concat(PHI_ACTIF?INDICES_PHI:[]);
const ESP=ESP3D, SLOT={};ESP.forEach((k,i)=>SLOT[k]=i);
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
export function creerArbres3D({T,scene,plants,grid,cell,mat,small,FLORE:FL}){
  if(/[?&]arbres3d=0\b/.test(location.search))return {tick(){},actif:false,nombre:()=>0};
  const R=small?4.5:6.5, PAS=.08, CAPS=(small?[24,12,24,24,24,10,16,12,16,16,16,6,6,16,16,16]:[40,20,40,40,40,16,30,20,30,30,30,10,10,30,30,30]).concat(PHI_ACTIF?INDICES_PHI.map(k=>capacite(k,small)):[]);
  const mt=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
  const uT={value:0};mt.onBeforeCompile=sh=>patchMeteo(sh,uT);mt.customProgramCacheKey=()=>'kwarbres3d-meteo';
  const IM=ORDRE.map(n=>{
    if(n.startsWith('phi')){const k=+n.slice(3),G=genererPhi(k,FLORE_D[k][5]);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(G.pos,3));g.setAttribute('normal',new T.BufferAttribute(G.nor,3));g.setAttribute('color',new T.BufferAttribute(G.col,3));g.setIndex(new T.BufferAttribute(G.idx,1));
      g.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.2);
      const m=new T.InstancedMesh(g,mt,CAPS[ORDRE.indexOf(n)]);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;}
    const D=ARBRES3D[n]||FLEURS3D[n],P=new Int16Array(b64(D.pos).buffer),N=new Int8Array(b64(D.nor).buffer),C=b64(D.col),I=new Uint16Array(b64(D.idx).buffer);
    const pos=new Float32Array(P.length),nor=new Float32Array(N.length),col=new Float32Array(C.length);
    for(let i=0;i<P.length;i++)pos[i]=P[i]/20000;
    for(let i=0;i<N.length;i++)nor[i]=N[i]/127;
    const gain=n==='cryptomeria'?1.45:1;for(let i=0;i<C.length;i++)col[i]=Math.pow(Math.min(1,C[i]/255*gain),2.2);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(I,1));
    g.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.2);
    const m=new T.InstancedMesh(g,mt,CAPS[ORDRE.indexOf(n)]);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;});
  // Flamboyant en fleur de Plante 3D (KwFX Flore 3D) : les plus proches de l'oiseau sont de vrais arbres générés par le code, avec vent ; `?flore3d=0` pour couper.
  let FL3=null;const pool=[],asg=new Map(),asgV=new Map(),SLP=new Set(),PN=small?3:4,SPECS=[[7,'flamboyant',11,{fleurs:true}],[0,'manguier',14,{fruits:true}],[103,'mapou',9,{fruits:true}],[48,'petitnatte',16,{fleurs:true}],[48,'petitnatteetage',16,{fleurs:true}]],npS={};
  if(window.KwFX_FLORE3D&&!/[?&]flore3d=0\b/.test(location.search)){
    try{FL3=window.KwFX_FLORE3D.creer({},{THREE:T,scene,qualite:small?0:1});
      for(const [k,nom,H,opt] of SPECS){const sl=SLOT[k];if(sl===undefined)continue;
        for(let i=0;i<PN;i++){const pl=FL3.creer(nom,Object.assign({graine:i*3+1},opt));pl._groupe.visible=false;pl.sl=sl;pl.H=H;pool.push(pl);}SLP.add(sl);}}
    catch(err){console.warn('Flore 3D indisponible',err);FL3=null;pool.length=0;}}
  const tmp=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0);
  const G=1,gr=new Map();plants.forEach((p,i)=>{if(SLOT[p.k]===undefined)return;const k=Math.floor(p.x/G)+','+Math.floor(p.z/G);(gr.get(k)||gr.set(k,[]).get(k)).push(i);});
  let lx=1e9,lz=1e9,n3=0;
  function maj(cam){
    const cx=cam.position.x,cz=cam.position.z;if(Math.hypot(cx-lx,cz-lz)<PAS)return;lx=cx;lz=cz;
    const cand=[],i0=Math.floor(cx/G),j0=Math.floor(cz/G),nc=Math.ceil(R/G);
    for(let i=-nc;i<=nc;i++)for(let j=-nc;j<=nc;j++){const l=gr.get((i0+i)+','+(j0+j));if(!l)continue;
      for(const id of l){const p=plants[id];if(p.ex||SLOT[p.k]===undefined)continue;const d=Math.hypot(p.x-cx,p.z-cz);if(d<R)cand.push([d,id]);}}
    cand.sort((a,b)=>a[0]-b[0]);
    const cnt=ORDRE.map(()=>0),lim=ORDRE.map(()=>R);let tot=0;const used=new Set();for(const [id2,pl2] of [...asg]){const p2=plants[id2];if(!p2||Math.hypot(p2.x-cx,p2.z-cz)>R+.4){asg.delete(id2);asgV.delete(pl2);}}
    for(const [d,id] of cand){const p=plants[id],sl=SLOT[p.k];if(cnt[sl]>=CAPS[sl]){if(lim[sl]===R)lim[sl]=d;continue;}
      const f=p.h/FL[p.k][4];
      if(FL3&&SLP.has(sl)){
        let pl=asg.get(id);
        if(!pl){pl=pool.find(q=>q.sl===sl&&!used.has(q)&&!asgV.has(q));if(pl){asg.set(id,pl);asgV.set(pl,id);}}
        if(pl&&!used.has(pl)){used.add(pl);const g=pl._groupe;g.visible=true;g.position.set(p.x,p.y,p.z);g.rotation.y=((id*2654435761)>>>0)/4294967296*6.283;g.scale.setScalar(f/pl.H);tot++;continue;}
        if(lim[sl]===R)lim[sl]=d;continue;}
      q.setFromAxisAngle(yy,((id*2654435761)>>>0)/4294967296*6.283);{const fe=f*Math.max(.05,Math.min(1,(R-d)/.9));sc.set(fe,fe,fe);}ps.set(p.x,p.y,p.z);
      tmp.compose(ps,q,sc);IM[sl].setMatrixAt(cnt[sl]++,tmp);tot++;}
    for(const pl of pool)if(!used.has(pl))pl._groupe.visible=false;
    IM.forEach((m,k)=>{m.count=cnt[k];m.instanceMatrix.needsUpdate=true;});
    n3=tot;const un=new Array(ESP.length).fill(0);ESP.forEach((k,i)=>un[i]=Math.max(.05,lim[i]-.03));mat.uniforms.uNear.value=un;
  }
  return {actif:true,pool,tick(cam,dt){uT.value+=dt||.016;if(FL3)FL3.maj(dt||.016);maj(cam);},nombre:()=>n3,R,meshes:IM};
}
