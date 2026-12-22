// Flore de La Réunion dans « Paille-en-queue » : 102 plantes (arbres, palmiers, fleurs, cultures, épices) en billboards, posées sur l'île selon l'altitude et le côté (vent / sous le vent).
// Un seul maillage (4 sommets par plante), l'orientation face à la caméra est faite dans le shader : léger pour iPhone et iPad.
import {T,W,H,KM,EX,small,land,kwGeoGround,scene as s,camera as cam,host as hoteMonde} from './monde.js';
import {FLORE,ATLAS} from './flore-data.js';
import {creerArbres3D,ESP3D} from './arbres3d.js';
import {creerSousBois} from './sousbois.js';
import {creerBrume} from './brume.js';
import {creerFeuilles} from './feuilles.js';

const px2lon=px=>((px+100)/256+1337)/2048*360-180;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
let seed=20261207;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const GOLD_ANGLE=Math.PI*(3-Math.sqrt(5)); // angle d'or, 2,39996 rad
const PHI=(1+Math.sqrt(5))/2;
const K=9; // les plantes sont agrandies pour rester lisibles depuis le ciel

// Île d'avant la colonisation (7 déc. 2026) : seules les plantes indigènes ou endémiques des Mascareignes (flore décrite par le Conservatoire botanique des Mascareignes et l'ONF) ;
// les plantes introduites (manguier, letchi, filao, goyavier, canne, cultures, plantes de jardin, ajonc, eucalyptus…) ne sont plus semées.
const INDIGENES=new Set(['tamarin','takamaka','palmiste','fanjan','mahot','ambaville','branle','rempart','calumet','nuxia','boisolive','mazambron','latanier','palmisteblanc','nefles','changeecorce','benjoin','boispomme','trochetia','tanrouge','boiscouleurs','gaulette','filao','badamier','jacquier','bananier']); // flamboyant (Madagascar), mapou et manguier retirés le 11 déc. 2026 (petit natte aussi) : arbres ronds à fruits ou fleurs rouges // manguier retiré le 11 déc. 2026 (arbres ronds à fruits rouges, plante introduite)
// Option ?jardins=1 : ajoute les plantes à fleurs colorées introduites (jardins, bords de route) ; par défaut l'île reste celle d'avant la colonisation.
const JARDINS=/[?&]jardins=1\b/.test(location.search)?new Set(['hibiscus','bougainvillier','ixora','laurierrose','pervenche','flamboyant','jacaranda','ajonc']):new Set();
// Plantes colorées (16 déc. 2026, validées par KWélafé) : plages d'altitude de départ (repères à valider) et poids de semis ; bandes aux limites du nombre d'or (sommet 3070 m divisé par φ^4, φ^2, φ). `?couleurs=0` les retire.
const COUL=/[?&]couleurs=0\b/.test(location.search)?{}:{frangipanier:[0,400,2.2],hibiscus:[0,500,3],bougainvillier:[0,600,3],allamanda:[0,400,2.2],anthurium:[300,900,2.4],hortensia:[700,1500,4],agapanthe:[900,2000,3]};
// pente du terrain sous (x,y) en pixels de la grille, 0 = plat : les plantes colorées évitent les pentes fortes
const pente=(x,y)=>Math.hypot(land(x+1,y)-land(x-1,y),land(x,y+1)-land(x,y-1))/(KM*1000*2);
function fit(f,alt,wet){
  const co=COUL[f[0]];
  if(!co&&!INDIGENES.has(f[0])&&!JARDINS.has(f[0]))return 0;
  const a0=co?co[0]:f[6],a1=co?co[1]:f[7],side=f[8];
  if(co&&(alt<a0||alt>a1))return 0; // plantes colorées : jamais hors de leur plage d'altitude
  if(alt<a0-120||alt>a1+120)return 0;
  const edge=co?Math.max(.3,Math.min(1,(alt-a0)/60+.3,(a1-alt)/60+.3)):alt<a0?1-(a0-alt)/120:alt>a1?1-(alt-a1)/120:1;
  const sd=side===1?.12+.88*wet:side===2?.12+.88*(1-wet):1;
  return edge*sd*(co?co[2]:f[9]);
}
// ---------- Placement : des bouquets d'une même espèce, comme dans la nature ----------
const plants=[];
const nClusters=small?5800:11500;
let n=0;
for(let t=0;t<nClusters*5&&n<nClusters;t++){
  const x=R()*W,y=R()*H,alt=land(x,y);
  if(alt<4||alt>2500)continue;
  const wet=smooth(380,760,x)*.85+smooth(500,1700,alt)*.15;
  const ws=FLORE.map(f=>fit(f,alt,wet));let tot=0;for(const v of ws)tot+=v;if(tot<=0)continue;
  let r=R()*tot,k=0;while(k<ws.length-1&&(r-=ws[k])>0)k++;
  n++;
  const cnt=6+Math.floor(R()*9),rot0=R()*6.2832;
  for(let j=0;j<cnt;j++){
    let kk=k;if(R()<.35){let r2=R()*tot,q=0;while(q<ws.length-1&&(r2-=ws[q])>0)q++;kk=q;}
    // disposition en spirale du nombre d'or (angle d'or 137,5°, rayon en racine carrée) : chaque plante a la même place autour des autres, sans tas ni trou
    const ra=2.05*Math.sqrt((j+.5)/cnt)*(.94+R()*.12),an=rot0+j*GOLD_ANGLE;
    const px=x+Math.cos(an)*ra,py=y+Math.sin(an)*ra,a=land(px,py);
    if(a<2||a>2500)continue;
    const f=FLORE[kk];
    if(fit(f,a,wet)<=0)continue; // altitude exacte de CETTE plante (et non seulement celle du centre du bouquet)
    if(COUL[f[0]]&&pente(px,py)>.55)continue; // pas de fleurs sur les pentes fortes
    plants.push({k:kk,x:(px-W/2)*KM,y:Math.max(0,kwGeoGround(px,py))-.0006,z:(py-H/2)*KM,h:f[4]*f[5]*EX/1000*K*(.8+R()*.45),t:.88+R()*.2});
  }
}
// ---------- Plus de collisions : les grands arbres gardent leur place, les autres glissent le long d'une spirale d'or ou s'effacent ----------
// rayon de couronne d'un arbre = 0,3 fois son grand côté ; deux couronnes peuvent se frôler (0,9 de la somme des rayons), jamais se traverser.
const RCR=.3,TOL=.9;
export const bilanCollisions={deplaces:0,retires:0,arbres:0};
(function(){
  const arbre=p=>FLORE[p.k][5]>=4;
  const T3=plants.filter(arbre).sort((a,b)=>b.h-a.h);
  let hmax=0;for(const p of T3)if(p.h>hmax)hmax=p.h;
  const CEL=Math.max(.05,hmax*RCR*2*TOL),grid=new Map(),keep=new Set();
  const cle=(x,z)=>Math.floor(x/CEL)+','+Math.floor(z/CEL);
  const libre=(x,z,rc)=>{const i0=Math.floor(x/CEL),j0=Math.floor(z/CEL);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grid.get((i0+i)+','+(j0+j));if(!l)continue;for(const q of l){if(Math.hypot(q.x-x,q.z-z)<(rc+q.h*RCR)*TOL)return false;}}return true;};
  for(const p of T3){
    const rc=p.h*RCR;let ok=libre(p.x,p.z,rc),x=p.x,z=p.z;
    if(!ok){
      const f=FLORE[p.k];
      for(let m=1;m<=8&&!ok;m++){
        const rr=rc*.55*Math.sqrt(m)*PHI,an=m*GOLD_ANGLE;x=p.x+Math.cos(an)*rr;z=p.z+Math.sin(an)*rr;
        const px=x/KM+W/2,py=z/KM+H/2,a=land(px,py);
        if(a<2||a>2500)continue;
        const wet=smooth(380,760,px)*.85+smooth(500,1700,a)*.15;
        if(fit(f,a,wet)<=0)continue;
        if(libre(x,z,rc)){ok=true;p.x=x;p.z=z;p.y=Math.max(0,kwGeoGround(px,py))-.0006;bilanCollisions.deplaces++;}
      }
    }
    if(ok){const k=cle(p.x,p.z);(grid.get(k)||grid.set(k,[]).get(k)).push(p);keep.add(p);}else bilanCollisions.retires++;
  }
  bilanCollisions.arbres=keep.size;
  let w=0;for(let i=0;i<plants.length;i++){const p=plants[i];if(!arbre(p)||keep.has(p))plants[w++]=p;}plants.length=w;
  console.log('Arbres : disposition au nombre d\'or, '+bilanCollisions.deplaces+' déplacés, '+bilanCollisions.retires+' retirés, '+keep.size+' conservés');
})();
// ---------- Morceaux de carte : seuls les morceaux proches et dans le champ de vision sont dessinés ----------
const CH=6,chunks=new Map();
plants.forEach(p=>{const key=Math.floor(p.x/CH)+','+Math.floor(p.z/CH);(chunks.get(key)||chunks.set(key,[]).get(key)).push(p);});
const CORN=[[-.5,0],[.5,0],[.5,1],[-.5,1]];
function morceau(list){
  const pos=[],cor=[],inf=[],slt=[],idx=[];let sx=0,sy=0,sz=0;
  list.forEach((p,i)=>{
    for(const q of CORN){pos.push(p.x,p.y,p.z);cor.push(q[0],q[1]);const c=FLORE[p.k][3];inf.push(p.h,c%ATLAS.cols,Math.floor(c/ATLAS.cols),p.t);slt.push(ESP3D.indexOf(p.k));}
    idx.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);sx+=p.x;sy+=p.y;sz+=p.z;
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('aCorner',new T.Float32BufferAttribute(cor,2));
  g.setAttribute('aInfo',new T.Float32BufferAttribute(inf,4));
  g.setAttribute('aSlot',new T.Float32BufferAttribute(slt,1));
  g.setIndex(idx);
  const c=new T.Vector3(sx/list.length,sy/list.length,sz/list.length);let r=0;list.forEach(p=>{r=Math.max(r,Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)+p.h);});
  g.boundingSphere=new T.Sphere(c,r+.02);
  return g;
}

const atlas=await new T.TextureLoader().loadAsync('flore-atlas.webp');
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=small?2:4;atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;
const mat=new T.ShaderMaterial({
  uniforms:{uMap:{value:atlas},uCam:{value:new T.Vector3()},uCols:{value:ATLAS.cols},uRows:{value:ATLAS.rows},uFogC:{value:new T.Color(0xa9d4ea)},uLum:{value:new T.Vector3(1,1,1)},uFogN:{value:3.5},uFogF:{value:13.5},uNear:{value:new Array(ESP3D.length).fill(0)},uK:{value:1}},
  vertexShader:`uniform float uK;attribute vec2 aCorner;attribute vec4 aInfo;attribute float aSlot;uniform vec3 uCam;uniform float uCols,uRows,uNear[${ESP3D.length}];varying vec2 vUv;varying float vD,vT,vF,vH;
  void main(){vF=1.;vH=aCorner.y;vec3 d=uCam-position;vec2 f=normalize(d.xz+vec2(1e-5));vec3 right=vec3(f.y,0.,-f.x);
   vec3 p=position+right*aCorner.x*aInfo.x*uK+vec3(0.,aCorner.y*aInfo.x*uK,0.);
   vUv=vec2((aInfo.y+aCorner.x+.5)/uCols,1.-(aInfo.z+1.-aCorner.y)/uRows);vD=length(d);vT=aInfo.w;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   if(aSlot>-.5){float n=0.;n=uNear[int(aSlot+.5)];if(vD<n)gl_Position=vec4(2.,2.,2.,1.);vF=smoothstep(n,n+.9,vD);}}`,
  fragmentShader:(window.KW_PEINT?window.KW_PEINT_GLSL:'')+`uniform sampler2D uMap;uniform vec3 uFogC,uLum;uniform float uFogN,uFogF;varying vec2 vUv;varying float vD,vT,vF,vH;
  void main(){vec4 c=texture2D(uMap,vUv);if(c.a<.5)discard;
   // arbres lointains moins clairs (11 déc. 2026) : pied de plante plus sombre (ombre propre), canopée plus profonde et bleutée au loin, lumière du moment, brume plafonnée pour qu'on lise encore les arbres
   vec3 col=c.rgb*vT*mix(.7,1.,clamp(vH,0.,1.));col*=mix(vec3(1.),vec3(.78,.88,.86),smoothstep(.8,6.,vD));col*=uLum;${window.KW_PEINT?'col=kwPeint(col);':''}
   col=mix(col,uFogC,smoothstep(uFogN,uFogF,vD)*mix(.5,.88,smoothstep(3.,10.,vD)));gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>}`,
  side:T.DoubleSide});
const meshes=[],listes=[];chunks.forEach(list=>{const m=new T.Mesh(morceau(list),mat);m.renderOrder=1;s.add(m);meshes.push(m);listes.push(list);});
// Retire les plantes posées dans l'eau (rivières, bassins, mer) : appelé par le jeu quand le relief et les rivières sont prêts.
function exclure(fn){let n=0;listes.forEach((list,mi)=>{const a=meshes[mi].geometry.getAttribute('aInfo');let ch=false;list.forEach((p,i)=>{if(p.ex||!fn(p.x,p.z))return;p.ex=true;n++;ch=true;for(let q=0;q<4;q++)a.setX(i*4+q,0);});if(ch)a.needsUpdate=true;});return n;}
const mesh=meshes[0];
if(s.fog){mat.uniforms.uFogC.value.copy(s.fog.color);mat.uniforms.uFogN.value=s.fog.near;mat.uniforms.uFogF.value=s.fog.far;}

// ---------- Fiche de la plante survolée (éducatif) ----------
const tip=document.createElement('div');
tip.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:max(22%,92px);max-width:78vw;padding:7px 14px;border-radius:14px;background:rgba(15,42,51,.72);color:#eef6ee;font:600 14px system-ui,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .35s;z-index:20';
document.body.appendChild(tip);
const cell=.12,grid=new Map();
plants.forEach((p,i)=>{const key=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);(grid.get(key)||grid.set(key,[]).get(key)).push(i);});
const A3=creerArbres3D({T,scene:s,plants,grid,cell,mat,small,FLORE});
let SB={tick(){},nombre:()=>0,actif:false};try{SB=creerSousBois({T,scene:s,plants,grid,cell,FLORE,small,W,H,KM,kwGeoGround,land,nu:hoteMonde&&hoteMonde.solNu});}catch(err){console.warn('Sous-bois indisponible',err);}
let FE={tick(){},nombre:()=>0,actif:false};try{FE=creerFeuilles({T,scene:s,plants,grid,cell,FLORE,small});}catch(err){console.warn('Feuilles indisponibles',err);}
let BR={tick(){},nombre:()=>0,actif:false};try{BR=creerBrume({T,scene:s,W,H,KM,land,kwGeoGround,small});}catch(err){console.warn('Brume indisponible',err);}
let acc=0,vu=-1;
function tick(E,dt){
  if(hoteMonde&&hoteMonde.hemi&&hoteMonde.sun){const L=Math.max(.42,Math.min(1.05,.55+.45*hoteMonde.hemi.intensity/1.65)),sc=hoteMonde.sun.color;mat.uniforms.uLum.value.set(L*(.55+.45*Math.min(1.1,sc.r)),L*(.55+.45*Math.min(1.1,sc.g)),L*(.55+.45*Math.min(1.1,sc.b)));}
  mat.uniforms.uCam.value.copy(cam.position);A3.tick(cam,dt);SB.tick(cam);BR.tick(cam,dt);FE.tick(cam,dt);
  if(s.fog){mat.uniforms.uFogC.value.copy(s.fog.color);mat.uniforms.uFogN.value=s.fog.near;mat.uniforms.uFogF.value=s.fog.far;} // la brume suit le ciel et la météo : avant, ces plantes gardaient une brume bleue figée (taches cyan dans la pluie et le brouillard)
  const far=(s.fog?s.fog.far:13.5)+.5;for(const m of meshes){const bs=m.geometry.boundingSphere;m.visible=bs.center.distanceTo(cam.position)-bs.radius<far;}
  acc+=dt;if(acc<.25)return;acc=0;
  const cx=Math.floor(E.x/cell),cz=Math.floor(E.z/cell);let best=-1,bd=1e9;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grid.get((cx+i)+','+(cz+j));if(!l)continue;
    for(const id of l){const p=plants[id],dx=p.x-E.x,dz=p.z-E.z,dy=E.y-p.y,d=Math.hypot(dx,dz,dy*.6);if(dy<.11&&d<.06&&d<bd){bd=d;best=id;}}}
  if(best<0){tip.style.opacity=0;vu=-1;return;}
  const f=FLORE[plants[best].k];
  if(vu!==plants[best].k){tip.innerHTML='🌿 '+f[1]+' <span style="font-weight:400;font-style:italic;opacity:.85">'+f[2]+'</span>';vu=plants[best].k;}
  tip.style.opacity=1;
}
// Collisions (15 déc. 2026) : pres(x,z,f) dit si (x,z) est à moins de f fois la hauteur d'un grand arbre encore présent (la couche d'arbres 3D ne pousse pas dedans, le personnage ne le traverse pas)
const GP=.06,grP=new Map();plants.forEach(p=>{if(FLORE[p.k][5]<4)return;const k=Math.floor(p.x/GP)*100003+Math.floor(p.z/GP);(grP.get(k)||grP.set(k,[]).get(k)).push(p);});
// échelle des grandes plantes (15 déc. 2026) : 1 en vol (agrandies pour être vues du ciel), 1/9 à pied (taille réelle)
let ECHK=1;function echelle(k){ECHK=k;mat.uniforms.uK.value=k;if(A3&&A3.echelle)A3.echelle(k);}
function pres(x,z,f=.1){const I=Math.floor(x/GP),J=Math.floor(z/GP);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grP.get((I+i)*100003+(J+j));if(l)for(const q of l)if(!q.ex&&Math.hypot(q.x-x,q.z-z)<q.h*f*ECHK)return true;}return false;}
// l'oiseau ne traverse plus le tronc des grands arbres : il glisse autour (15 déc. 2026)
function ecarter(E){const I=Math.floor(E.x/GP),J=Math.floor(E.z/GP);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grP.get((I+i)*100003+(J+j));if(l)for(const q of l){if(q.ex)continue;const h=q.h*ECHK;if(E.y>q.y+h*.85)continue;const r=Math.max(.004,h*.03),dx=E.x-q.x,dz=E.z-q.z,d=Math.hypot(dx,dz);if(d<r){if(d>1e-6){E.x=q.x+dx/d*r;E.z=q.z+dz/d*r;}else E.x=q.x+r;return true;}}}return false;}
// Feuillage des grands arbres (15 déc. 2026) : la couronne est un ballon (centre à 0,68 de la hauteur, rayon 0,26, demi-hauteur 0,27). Un oiseau qui y entre est poussé en douceur vers la sortie la plus proche : par-dessus, ou par-dessous (on peut donc toujours voler bas, sous les feuilles, entre les troncs).
function couronne(E,dt){const I=Math.floor(E.x/GP),J=Math.floor(E.z/GP);let touche=false;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const l=grP.get((I+i)*100003+(J+j));if(l)for(const q of l){if(q.ex)continue;const h=q.h*ECHK,rc=h*.26,d=Math.hypot(E.x-q.x,E.z-q.z);if(d>=rc)continue;const cy=q.y+h*.68,dy=h*.27*Math.sqrt(1-(d/rc)*(d/rc));if(E.y<=cy-dy||E.y>=cy+dy)continue;const cible=E.y>cy?cy+dy+.002:cy-dy-.002;E.y+=(cible-E.y)*Math.min(1,dt*5);touche=true;}}return touche;}
// Recalage au sol (17 déc. 2026) : les plantes sont posées à l'import, avant que le relief soit creusé (lits de rivière, vasques, bassins) ; on repose chaque plante sur le sol réel une fois le relief fini. ?recale=0 coupe.
function recaler(){if(/[?&]recale=0\b/.test(location.search))return 0;let n=0;for(const p of plants){const y=Math.max(0,kwGeoGround(p.x/KM+W/2,p.z/KM+H/2))-.0006;if(Math.abs(y-p.y)>.00015){p.y=y;n++;}}return n;}
export const flore={recaler,plants,FLORE,mesh,mat,tick,exclure,pres,echelle,ecarter,couronne,nombre:plants.length,especes:FLORE.length,arbres3d:A3,sousbois:SB,get brume(){return BR;},get feuilles(){return FE;}};
window.KwFlore=flore;
