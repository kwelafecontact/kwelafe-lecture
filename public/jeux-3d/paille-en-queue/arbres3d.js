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
  const PAS=.08, CAPS=(small?[24,12,24,24,24,10,16,12,16,16,16,6,6,16,16,16]:[40,20,40,40,40,16,30,20,30,30,30,10,10,30,30,30]).map(c=>c*(small?2:3)).concat(PHI_ACTIF?INDICES_PHI.map(k=>capacite(k,small)*(small?2:3)):[]);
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
  // Plante 3D (KwFX Flore 3D) : manguier, mapou, petit natte, flamboyant. Tous les arbres de ces espèces sont de vrais arbres en 3D (instances), avec vent :
  // détaillés tout près de l'oiseau, allégés plus loin (moins de feuilles), jusqu'à la brume. `?flore3d=0` pour couper.
  const RN=small?4.5:6.5,RP=small?9:14,RB=small?6.5:11;
  const SPECS=[[7,11,[['flamboyant',1,{fleurs:true}],['flamboyant',2,{fleurs:true}],['flamboyant',3,{fleurs:true}]]],
    [0,14,[['manguier',1,{fruits:true}],['manguier',2,{fruits:true}],['manguier',3,{fruits:true}]]],
    [103,9,[['mapou',1,{fruits:true}],['mapou',2,{fruits:true}],['mapou',3,{fruits:true}]]],
    [48,16,[['petitnatte',1,{fleurs:true}],['petitnatte',2,{fleurs:true}],['petitnatteetage',3,{fleurs:true}]]],
    [18,9,[['nuxia',1,{fleurs:true}],['nuxia',2,{fleurs:true}],['nuxiacrete',3,{fleurs:true}]]],
    // lot du 11 déc. 2026 : fabriqués par Plantes 3D du Directeur d'effets (filao, badamier, bananier, eucalyptus, jacquier, bambou)
    [6,16,[['filao',1],['filao',2],['filao',3]]],
    [8,12,[['badamier',1],['badamier',2],['badamier',3]]],
    [27,4,[['bananier',1,{fleurs:true,fruits:true}],['bananier',2,{fleurs:true,fruits:true}],['bananier',3,{fleurs:true,fruits:true}]]],
    [52,30,[['eucalyptus',1],['eucalyptus',2],['eucalyptus',3]]],
    [11,14,[['jacquier',1,{fruits:true}],['jacquier',2,{fruits:true}],['jacquier',3,{fruits:true}]]],
    [29,10,[['bambou',1],['bambou',2],['bambou',3]]]];
  const P3=new Map();let FL3=null,FL3L=null;
  if(window.KwFX_FLORE3D&&!/[?&]flore3d=0\b/.test(location.search)){
    try{FL3=window.KwFX_FLORE3D.creer({},{THREE:T,scene,qualite:small?0:1});FL3L=window.KwFX_FLORE3D.creer({},{THREE:T,scene,qualite:0});FL3L.qf=small?.18:.25;FL3L.cotes=4;
      const capN=small?10:16,capF=small?70:150;
      const mk=(F,nom,gr,opt,cap)=>{const ctx=F.fabriquer(nom,Object.assign({graine:gr},opt)),L=[];
        for(const k in ctx.geos){const g=ctx.geos[k];if(g.vide())continue;const im=new T.InstancedMesh(g.geometrie(T),F.materiau(g.mat,g.tex),cap);im.count=0;im.frustumCulled=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);L.push(im);}return L;};
      for(const [k,H,vs] of SPECS){const sl=SLOT[k];if(sl===undefined)continue;
        P3.set(sl,{H,capN:capN*vs.length,capF:capF*vs.length,vars:vs.map(([nom,gr,opt])=>({near:mk(FL3,nom,gr,opt,capN),far:mk(FL3L,nom,gr,opt,capF),cN:0,cF:0}))});}}
    catch(err){console.warn('Flore 3D indisponible',err);FL3=null;FL3L=null;P3.clear();}}
  const RS=ORDRE.map((n,i)=>P3.has(i)?RP:RB),RMAX=Math.max(RP,RB);
  const tmp=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0);
  const G=1,gr=new Map();plants.forEach((p,i)=>{if(SLOT[p.k]===undefined)return;const k=Math.floor(p.x/G)+','+Math.floor(p.z/G);(gr.get(k)||gr.set(k,[]).get(k)).push(i);});
  let lx=1e9,lz=1e9,n3=0;
  function maj(cam){
    const cx=cam.position.x,cz=cam.position.z;if(Math.hypot(cx-lx,cz-lz)<PAS)return;lx=cx;lz=cz;
    const cand=[],i0=Math.floor(cx/G),j0=Math.floor(cz/G),nc=Math.ceil(RMAX/G);
    for(let i=-nc;i<=nc;i++)for(let j=-nc;j<=nc;j++){const l=gr.get((i0+i)+','+(j0+j));if(!l)continue;
      for(const id of l){const p=plants[id];if(p.ex||SLOT[p.k]===undefined)continue;const d=Math.hypot(p.x-cx,p.z-cz);if(d<RS[SLOT[p.k]])cand.push([d,id]);}}
    cand.sort((a,b)=>a[0]-b[0]);
    const cnt=ORDRE.map(()=>0),lim=RS.slice();let tot=0;
    P3.forEach(s=>s.vars.forEach(v=>{v.cN=0;v.cF=0;}));
    for(const [d,id] of cand){const p=plants[id],sl=SLOT[p.k];
      const f=p.h/FL[p.k][4];
      q.setFromAxisAngle(yy,((id*2654435761)>>>0)/4294967296*6.283);ps.set(p.x,p.y,p.z);
      const s3=P3.get(sl);
      if(s3){const v=s3.vars[id%s3.vars.length],far=d>=RN,full=far?v.cF>=s3.capF/s3.vars.length:v.cN>=s3.capN/s3.vars.length;
        if(full){if(lim[sl]===RS[sl])lim[sl]=d;continue;}
        const fe=f/s3.H*Math.max(.05,Math.min(1,(RS[sl]-d)/1.2));sc.set(fe,fe,fe);tmp.compose(ps,q,sc);
        const L=far?v.far:v.near,n=far?v.cF++:v.cN++;for(const im of L)im.setMatrixAt(n,tmp);tot++;continue;}
      if(cnt[sl]>=CAPS[sl]){if(lim[sl]===RS[sl])lim[sl]=d;continue;}
      {const fe=f*Math.max(.05,Math.min(1,(RS[sl]-d)/.9));sc.set(fe,fe,fe);}
      tmp.compose(ps,q,sc);IM[sl].setMatrixAt(cnt[sl]++,tmp);tot++;}
    P3.forEach(s=>s.vars.forEach(v=>{for(const im of v.near){im.count=v.cN;im.instanceMatrix.needsUpdate=true;}for(const im of v.far){im.count=v.cF;im.instanceMatrix.needsUpdate=true;}}));
    IM.forEach((m,k)=>{m.count=cnt[k];m.instanceMatrix.needsUpdate=true;});
    n3=tot;const un=new Array(ESP.length).fill(0);ESP.forEach((k,i)=>un[i]=Math.max(.05,lim[i]-.03));mat.uniforms.uNear.value=un;
  }
  return {actif:true,tick(cam,dt){uT.value+=dt||.016;if(FL3){FL3.maj(dt||.016);FL3L.maj(dt||.016);}maj(cam);},nombre:()=>n3,R:RMAX,meshes:IM};
}
