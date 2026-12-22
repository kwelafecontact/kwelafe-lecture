// Arbres 3D de « Paille-en-queue » : manguier, letchi, vacoa, cocotier, tamarin des Hauts et cryptomeria, modélisés dans Blender d'après des photos.
// De loin, la flore reste en billboards (légère) ; autour de l'oiseau, les plantes de ces 6 espèces deviennent de vrais arbres en 3D (instances),
// et le billboard correspondant disparaît dans le shader (uNear). `?arbres3d=0` pour couper.
import {tranche} from './tranches.js';
import {patchMeteo} from './arbres-meteo.js';
import {ARBRES3D} from './arbres3d-data.js';
import {FLEURS3D} from './fleurs3d-data.js';
import {INDICES_PHI,PHI_ACTIF,genererPhi,capacite} from './flore-phi.js';
import {FLORE as FLORE_D} from './flore-data.js';
const NR=!/[?&]nouveaurendu=0\b/.test(location.search); // Bois de rempart au nouveau rendu Plantes 3D (chargé après le démarrage) ; `?nouveaurendu=0` remet l'ancien
const DATA2=NR?import('./arbres3d-data2.js'):null; // chargé dès l'ouverture du jeu (filao, badamier, jacquier, rempart, bananier), plus après coup
export const ATTENTE_DATA2=()=>DATA2?DATA2.catch(()=>{}):Promise.resolve();
const NOMS_NR=['filao','badamier','jacquier','rempart','bananier'],ESP_NR=[6,8,11,16,27];
const IND_PHI=NR?INDICES_PHI.filter(k=>!ESP_NR.includes(k)):INDICES_PHI;
const ORDRE=['manguier','letchi','vacoa','cocotier','tamarin','cryptomeria','hibiscus','bougainvillier','ixora','laurierrose','pervenche','flamboyant','jacaranda','ajonc','branle','ambaville'].concat(PHI_ACTIF?IND_PHI.map(k=>'phi'+k):[]).concat(NR?NOMS_NR:[]);
// espèce (indice FLORE) de chaque emplacement ; les 10 derniers sont les plantes à fleurs colorées
const ESP_BLENDER=[0,1,2,3,4,10,34,35,45,111,84,7,59,38,15,14];
// puis les plantes générées à base du nombre d'or (flore-phi.js), une par espèce restante ; `?phi=0` les coupe
export const ESP3D=ESP_BLENDER.concat(PHI_ACTIF?IND_PHI:[]).concat(NR?ESP_NR:[]);
const ESP=ESP3D, SLOT={};ESP.forEach((k,i)=>SLOT[k]=i);
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
// Plus d'images plates au loin (12 déc. 2026) : les espèces modélisées en 3D restent en 3D jusqu'à la brume, sans billboard de remplacement (qui clignotait à la bascule et quand le plafond d'instances bougeait). Le rayon 3D monte jusqu'à la brume et les plafonds suivent. `?loin=ancien` remet les billboards au loin.
const LOIN=!/[?&]loin=ancien\b/.test(location.search);
export function creerArbres3D({T,scene,plants,grid,cell,mat,small,FLORE:FL}){
  if(/[?&]arbres3d=0\b/.test(location.search))return {tick(){},actif:false,nombre:()=>0};
  const PAS=.16, CAPS=(small?[24,12,24,24,24,10,16,12,16,16,16,6,6,16,16,16]:[40,20,40,40,40,16,30,20,30,30,30,10,10,30,30,30]).map(c=>c*(small?2:3)*(LOIN?2.4:1)).concat(PHI_ACTIF?IND_PHI.map(k=>capacite(k,small)*(small?2:3)*(LOIN?2.4:1)):[]).concat(NR?(small?[10,4,3,4,12]:[20,8,6,8,24]):[]).map(c=>Math.ceil(c));   // toujours un nombre entier (22 déc. 2026) : avec 57,56 places, le dernier arbre était dessiné avec une matrice tronquée, en grand pan noir devant la caméra
  const mt=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
  const uT={value:0};mt.onBeforeCompile=sh=>patchMeteo(sh,uT);mt.customProgramCacheKey=()=>'kwarbres3d-meteo';
  // Arbres noirs (22 déc. 2026) : sur certains modèles, les normales du feuillage regardent le sol ; il ne recevait ni soleil ni ciel. Quand la moyenne est nettement vers le bas, on les relève vers le haut.
  const versLeCiel=nor=>{let m=0;for(let i=1;i<nor.length;i+=3)m+=nor[i];if(m/(nor.length/3)>=-.4)return nor;for(let i=0;i<nor.length;i+=3){const x=nor[i]*.7,y=Math.abs(nor[i+1])*.6+.45,z=nor[i+2]*.7,l=Math.hypot(x,y,z)||1;nor[i]=x/l;nor[i+1]=y/l;nor[i+2]=z/l;}return nor;};
  const IM=ORDRE.map(n=>{
    if(NOMS_NR.includes(n))return null; // créé après le chargement de arbres3d-data2.js
    if(n.startsWith('phi')){const k=+n.slice(3),G=genererPhi(k,FLORE_D[k][5]);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(G.pos,3));g.setAttribute('normal',new T.BufferAttribute(versLeCiel(G.nor),3));g.setAttribute('color',new T.BufferAttribute(G.col,3));g.setIndex(new T.BufferAttribute(G.idx,1));
      g.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.2);
      const m=new T.InstancedMesh(g,mt,CAPS[ORDRE.indexOf(n)]);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;}
    const D=ARBRES3D[n]||FLEURS3D[n],P=new Int16Array(b64(D.pos).buffer),N=new Int8Array(b64(D.nor).buffer),C=b64(D.col),I=new Uint16Array(b64(D.idx).buffer);
    const pos=new Float32Array(P.length),nor=new Float32Array(N.length),col=new Float32Array(C.length);
    for(let i=0;i<P.length;i++)pos[i]=P[i]/20000;
    for(let i=0;i<N.length;i++)nor[i]=N[i]/127;
    versLeCiel(nor);
    const gain=n==='cryptomeria'?1.45:1;for(let i=0;i<C.length;i++)col[i]=Math.pow(Math.min(1,C[i]/255*gain),2.2);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(I,1));
    g.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.2);
    const m=new T.InstancedMesh(g,mt,CAPS[ORDRE.indexOf(n)]);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;});
  // Le bois de rempart au nouveau rendu (données chargées après le démarrage, pour ne pas retarder l'ouverture du jeu)
  if(NR)DATA2.then(M=>{NOMS_NR.forEach(n=>{const D=M.ARBRES3D2[n],P=new Int16Array(b64(D.pos).buffer),N=new Int8Array(b64(D.nor).buffer),C=b64(D.col),I=new Uint16Array(b64(D.idx).buffer);
    const pos=new Float32Array(P.length),nor=new Float32Array(N.length),col=new Float32Array(C.length);
    for(let i=0;i<P.length;i++)pos[i]=P[i]/20000;for(let i=0;i<N.length;i++)nor[i]=N[i]/127;versLeCiel(nor);for(let i=0;i<C.length;i++)col[i]=Math.pow(C[i]/255,2.2);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(I,1));
    g.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.2);
    const m=new T.InstancedMesh(g,mt,CAPS[ORDRE.indexOf(n)]);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);IM[ORDRE.indexOf(n)]=m;});lx=1e9;lz=1e9;}).catch(()=>{});
  // Plante 3D (KwFX Flore 3D) : manguier, mapou, petit natte, flamboyant. Tous les arbres de ces espèces sont de vrais arbres en 3D (instances), avec vent :
  // détaillés tout près de l'oiseau, allégés plus loin (moins de feuilles), jusqu'à la brume. `?flore3d=0` pour couper.
  const RN=small?4.5:6.5,RP=small?(LOIN?16:9):(LOIN?24:14),RB=small?(LOIN?15.5:6.5):(LOIN?23:11);
  const SPECS=[[7,11,[['flamboyant',1,{fleurs:true}],['flamboyant',2,{fleurs:true}],['flamboyant',3,{fleurs:true}]]],
    [0,14,[['manguier',1,{fruits:true}],['manguier',2,{fruits:true}],['manguier',3,{fruits:true}]]],
    [103,9,[['mapou',1,{fruits:true}],['mapou',2,{fruits:true}],['mapou',3,{fruits:true}]]],
    [48,16,[['petitnatte',1,{fleurs:true}],['petitnatte',2,{fleurs:true}],['petitnatteetage',3,{fleurs:true}]]],
    [18,9,[['nuxia',1,{fleurs:true}],['nuxia',2,{fleurs:true}],['nuxiacrete',3,{fleurs:true}]]]];
  const P3=new Map();let FL3=null,FL3L=null;
  if(window.KwFX_FLORE3D&&!/[?&]flore3d=0\b/.test(location.search)){
    try{FL3=window.KwFX_FLORE3D.creer({},{THREE:T,scene,qualite:small?0:1});FL3L=window.KwFX_FLORE3D.creer({},{THREE:T,scene,qualite:0});FL3L.qf=small?.18:.25;FL3L.cotes=4;
      const capN=small?10:16,capF=(small?70:150)*(LOIN?2.4:1);
      const mk=(F,nom,gr,opt,cap)=>{const ctx=F.fabriquer(nom,Object.assign({graine:gr},opt)),L=[];
        for(const k in ctx.geos){const g=ctx.geos[k];if(g.vide())continue;const im=new T.InstancedMesh(g.geometrie(T),F.materiau(g.mat,g.tex),cap);im.count=0;im.frustumCulled=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);L.push(im);}return L;};
      for(const [k,H,vs] of SPECS){const sl=SLOT[k];if(sl===undefined)continue;
        P3.set(sl,{H,capN:capN*vs.length,capF:capF*vs.length,vars:vs.map(([nom,gr,opt])=>({near:mk(FL3,nom,gr,opt,capN),far:mk(FL3L,nom,gr,opt,capF),cN:0,cF:0}))});}}
    catch(err){console.warn('Flore 3D indisponible',err);FL3=null;FL3L=null;P3.clear();}}
  const RS=ORDRE.map((n,i)=>P3.has(i)?RP:RB),RMAX=Math.max(RP,RB);
  const tmp=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0);
  const G=1,gr=new Map();plants.forEach((p,i)=>{if(SLOT[p.k]===undefined)return;const k=Math.floor(p.x/G)+','+Math.floor(p.z/G);(gr.get(k)||gr.set(k,[]).get(k)).push(i);});
  let lx=1e9,lz=1e9,n3=0,ECH3=1;
  // en tranches (15 déc. 2026) : la recherche des arbres autour de l'oiseau s'étale sur plusieurs images, le remplissage se fait d'un coup
  function maj(cam){const cx=cam.position.x,cz=cam.position.z;if(Math.hypot(cx-lx,cz-lz)>=PAS){lx=cx;lz=cz;TRM.demander(cx,cz);}TRM.avancer(1.5);}
  function* refaire(cx,cz){
    const cand=[],i0=Math.floor(cx/G),j0=Math.floor(cz/G),nc=Math.ceil(RMAX/G);
    for(let i=-nc;i<=nc;i++){yield;for(let j=-nc;j<=nc;j++){const l=gr.get((i0+i)+','+(j0+j));if(!l)continue;
      for(const id of l){const p=plants[id];if(p.ex||SLOT[p.k]===undefined||!IM[SLOT[p.k]]&&!P3.has(SLOT[p.k]))continue;const d=Math.hypot(p.x-cx,p.z-cz);if(d<RS[SLOT[p.k]])cand.push(Math.round(d*1e5)*1e5+id);}}}
    yield;cand.sort((a,b)=>a-b);yield;
    const cnt=ORDRE.map(()=>0),lim=RS.slice();let tot=0;
    P3.forEach(s=>s.vars.forEach(v=>{v.cN=0;v.cF=0;}));
    for(const cle of cand){const id=cle%1e5,d=Math.floor(cle/1e5)/1e5,p=plants[id],sl=SLOT[p.k];
      const f=p.h/FL[p.k][4]*ECH3;
      q.setFromAxisAngle(yy,((id*2654435761)>>>0)/4294967296*6.283);ps.set(p.x,p.y,p.z);
      const s3=P3.get(sl);
      if(s3){const v=s3.vars[id%s3.vars.length],nv=s3.vars.length;let far=d>=RN;if(!far&&v.cN>=s3.capN/nv)far=true;const full=far?v.cF>=s3.capF/nv:v.cN>=s3.capN/nv;
        if(full){if(lim[sl]===RS[sl])lim[sl]=d;continue;}
        const fe=f/s3.H*Math.max(.05,Math.min(1,(RS[sl]-d)/1.2));sc.set(fe,fe,fe);tmp.compose(ps,q,sc);
        const L=far?v.far:v.near,n=far?v.cF++:v.cN++;for(const im of L)im.setMatrixAt(n,tmp);tot++;continue;}
      if(cnt[sl]>=CAPS[sl]){if(lim[sl]===RS[sl])lim[sl]=d;continue;}
      {const fe=f*Math.max(.05,Math.min(1,(RS[sl]-d)/.9));sc.set(fe,fe,fe);}
      tmp.compose(ps,q,sc);IM[sl].setMatrixAt(cnt[sl]++,tmp);tot++;}
    P3.forEach(s=>s.vars.forEach(v=>{for(const im of v.near){im.count=v.cN;im.instanceMatrix.needsUpdate=true;}for(const im of v.far){im.count=v.cF;im.instanceMatrix.needsUpdate=true;}}));
    IM.forEach((m,k)=>{if(!m)return;m.count=cnt[k];m.instanceMatrix.needsUpdate=true;});
    n3=tot;const un=new Array(ESP.length).fill(0);ESP.forEach((k,i)=>un[i]=(IM[i]||P3.has(i))?(LOIN?1e9:Math.max(.05,lim[i]-.03)):0);mat.uniforms.uNear.value=un;
  }
  const TRM=tranche(refaire);
  return {actif:true,finir(){TRM.finir();},echelle(k){ECH3=k;lx=1e9;lz=1e9;},tick(cam,dt){uT.value+=dt||.016;if(FL3){FL3.maj(dt||.016);FL3L.maj(dt||.016);}maj(cam);},nombre:()=>n3,R:RMAX,meshes:IM};
}
