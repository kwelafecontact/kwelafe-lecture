import {patchMeteo} from './arbres-meteo.js';
import * as T from './lib/kwworld-marcheur/three-kw.js';
import {tranche} from './tranches.js';
import {creerOmbres} from './ombres.js';
import {ARBRES3D} from './arbres3d-data.js';
// Flore luxuriante de « Paille-en-queue » : des milliers d'arbres instanciés autour de l'oiseau.
// La règle « où pousse quoi » vit dans le cœur KwFX (VOL.flore) ; ce fichier ne fait que les dessiner.
export function creerFlore({scene,host,W,H,KM,land,solKm,couleurSol,small,VOL,exclu,camera,parcelles,bati}){
 // deux réglages (15 déc. 2026) : en vol, large et clairsemé ; à pied, serré autour du personnage (36 fois plus d'arbres par hectare dans 600 m)
 const RAYON_V=small?3.0:4.8,CASE_V=small?.14:.12,RAYON_H=small?.45:.6,CASE_H=.02;let RAYON=RAYON_V,CASE=CASE_V;
 const MAXI=small?9500:22000, PAR_CASE=small?7:10;
 // --- géométries d'arbres (hauteur 1, vertex colors)
 function fusion(parts){const pos=[],nor=[],col=[];for(const [g0,hex,mx] of parts){const g=g0.index?g0.toNonIndexed():g0;g.applyMatrix4(mx);g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(hex);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));return G;}
 const M=(x,y,z,sx=1,sy=1,sz=1,ry=0,rz=0)=>{const m=new T.Matrix4();m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,rz)),new T.Vector3(sx,sy,sz));return m;};
 const tronc=(h,r,hex)=>[new T.CylinderGeometry(r*.7,r,h,5),hex,M(0,h/2,0)];
 const boule=(rad,x,y,z,sy,hex)=>[new T.IcosahedronGeometry(rad,1),hex,M(x,y,z,1,sy,1)];
 // Tamarin des Hauts à ombrelle : modèle Blender allégé (281 triangles), utilisé à la place du disque plat ; `?tamarin3d=0` rend l'ancien disque.
 function masseBlender(nom,ech){const D=ARBRES3D[nom],u8=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
  const P=new Int16Array(u8(D.pos).buffer),N=new Int8Array(u8(D.nor).buffer),C=u8(D.col),I=new Uint16Array(u8(D.idx).buffer),pos=new Float32Array(P.length),nor=new Float32Array(N.length),col=new Float32Array(C.length);
  for(let i=0;i<P.length;i++)pos[i]=P[i]/20000*ech;for(let i=0;i<N.length;i++)nor[i]=N[i]/127;for(let i=0;i<C.length;i++)col[i]=Math.pow(C[i]/255,2.2);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(I,1));return g;}
 const GEO={
  // Grand natte (Mimusops) : modèle Blender allégé (474 triangles) à la place des arbres ronds ; `?natte3d=0` rend les anciennes boules.
  feuillu:/[?&]natte3d=0\b/.test(location.search)?fusion([tronc(.4,.05,'#5b4330'),boule(.34,0,.62,0,.85,'#44a050'),boule(.24,.2,.48,.08,.8,'#58b25c'),boule(.22,-.18,.55,-.1,.8,'#388f46')]):masseBlender('natte_masse',.92),
  flamboyant:fusion([tronc(.36,.055,'#5b4330'),boule(.46,0,.62,0,.5,'#d9441f'),boule(.3,.2,.55,.1,.5,'#e8622a'),boule(.28,-.2,.6,-.1,.5,'#c93a1c')]),
  tamarin:/[?&]tamarin3d=0\b/.test(location.search)?fusion([tronc(.55,.045,'#6a4e38'),[new T.CylinderGeometry(.5,.38,.08,9),'#55ad63',M(0,.62,0)],[new T.CylinderGeometry(.34,.28,.07,8),'#69c070',M(.12,.52,.06)]]):masseBlender('tamarin_masse',.68),
  bruyere:fusion([boule(.34,0,.14,0,.55,'#7a9f5a'),boule(.2,.2,.1,.1,.5,'#7b8f4c'),boule(.16,-.18,.1,-.06,.5,'#8a6a8e')]),
  takamaka:fusion([tronc(.3,.07,'#5a4636'),boule(.5,0,.48,0,.46,'#2c7a3e'),boule(.34,.32,.4,.12,.42,'#3a8c4a'),boule(.3,-.3,.42,-.1,.42,'#256a38')]),
  latanier:fusion([tronc(.55,.04,'#8a7358'),...[0,1,2,3,4,5,6,7,8].map(i=>[new T.BoxGeometry(.4,.022,.12),i%2?'#86b050':'#9cc060',M(Math.cos(i*.698)*.17,.6,Math.sin(i*.698)*.17,1,1,1,-i*.698,-.55)])]),
  fanjan:fusion([tronc(.6,.03,'#3a2d24'),...[0,1,2,3,4,5,6,7].map(i=>[new T.BoxGeometry(.62,.016,.09),i%2?'#2f8a49':'#3da55a',M(Math.cos(i*.785)*.26,.62,Math.sin(i*.785)*.26,1,1,1,-i*.785,-.25)])]),
  montagne:fusion([tronc(.42,.055,'#4e3a2c'),boule(.38,0,.62,0,.9,'#2a7040'),boule(.26,.2,.5,.1,.85,'#35804a'),boule(.22,-.18,.7,-.08,.8,'#8f5b3d'),boule(.18,.05,.8,.1,.8,'#2f7a44')]),
  nuxia:fusion([[new T.CylinderGeometry(.025,.04,.4,5),'#6a5240',M(-.06,.2,0,1,1,1,0,.18)],[new T.CylinderGeometry(.025,.04,.4,5),'#6a5240',M(.06,.2,.02,1,1,1,0,-.2)],tronc(.42,.04,'#6a5240'),boule(.22,-.14,.5,0,.8,'#4f9a52'),boule(.22,.15,.5,.03,.8,'#5ba85a'),boule(.2,0,.62,0,.8,'#459048')]),
  bambou:fusion([...[0,1,2,3,4,5].map(i=>[new T.CylinderGeometry(.012,.018,.7,4),'#9fba55',M(Math.cos(i*1.047)*.05,.35,Math.sin(i*1.047)*.05,1,1,1,-i*1.047,.32)]),...[0,1,2,3,4,5].map(i=>boule(.1,Math.cos(i*1.047)*.17,.68+(i%2)*.05,Math.sin(i*1.047)*.17,.7,'#a8c55e'))]),
  ambaville:fusion([boule(.3,0,.14,0,.55,'#6d8c4b'),boule(.18,.2,.1,.1,.5,'#7a9450'),boule(.1,-.1,.24,.05,.6,'#e3b23c'),boule(.09,.14,.22,-.08,.6,'#dca12e'),boule(.08,0,.28,.14,.6,'#e8c04a')]),
  palmier:/[?&]palmiste3d=0\b/.test(location.search)?fusion([[new T.CylinderGeometry(.03,.05,.78,5),'#8a6d4b',M(.03,.39,0,1,1,1,0,-.06)],...[0,1,2,3,4,5].map(i=>[new T.BoxGeometry(.5,.025,.11),i%2?'#44a955':'#56bb66',M(.06+Math.cos(i*1.047)*.2,.8,Math.sin(i*1.047)*.2,1,1,1,-i*1.047,-.35)])]):masseBlender('palmiste_masse',.95)
 };
 // deux tailles (15 déc. 2026) : agrandie en vol pour une île bien garnie vue du ciel, réelle à pied (`mode(true)`)
 const HAUT_VOL={feuillu:.03,flamboyant:.03,tamarin:.032,bruyere:.014,palmier:.04,takamaka:.03,latanier:.03,fanjan:.034,montagne:.034,nuxia:.03,bambou:.032,ambaville:.014,canne:.022},HAUT_REEL={feuillu:.009,flamboyant:.009,tamarin:.011,bruyere:.0035,palmier:.013,takamaka:.011,latanier:.008,fanjan:.004,montagne:.011,nuxia:.009,bambou:.011,ambaville:.002,canne:.0028};let HAUT=HAUT_VOL;const ARBUSTE=new Set(['bruyere','ambaville']),FIN=new Set(['bruyere','ambaville','palmier','latanier','fanjan','bambou','canne']);
 GEO.canne=GEO.bambou; // repli si Plante 3D manque (jamais dessiné sans `?basspoly=1`)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
 const uT={value:0};
 mat.onBeforeCompile=sh=>patchMeteo(sh,uT);mat.customProgramCacheKey=()=>'kwflore-meteo';
 // KwFX Perf : la flore est reconstruite autour de l'oiseau ; chaque type est découpé en SEC secteurs d'angle, dessinés seulement s'ils touchent le champ de la caméra.
 const PERF=typeof window!=='undefined'&&window.KwFX_PERF&&camera&&!/[?&]perf=0\b/.test(location.search)?window.KwFX_PERF.coupeurChamp(T):null;
 const SEC=PERF?8:1, CAP=PERF?Math.ceil(MAXI/4):MAXI, types=Object.keys(GEO),IM={};const capT=t=>t==='canne'?Math.ceil(CAP/3):CAP;
 // Nature du Directeur d'effets (14 déc. 2026) : arbustes, palmiers et autres reviennent avec les vrais modèles 3D de Plante 3D (KwFX flore3d) ; `?flore3d=0` coupe, `?basspoly=1` remet les anciennes boules
 const PARTS={};let FL3=null;const A3={bruyere:['faham',2],ambaville:['geranium',2],palmier:['palmiste',2],latanier:['latanier',2],fanjan:['fanjan',2],canne:['canne',2],flamboyant:['flamboyant',1],montagne:['boiscouleurs',2],nuxia:['boiscouleurs',2],takamaka:['badamier',2]};
 if(typeof window!=='undefined'&&window.KwFX_FLORE3D&&!/[?&]flore3d=0\b/.test(location.search)){try{
  FL3=window.KwFX_FLORE3D.creer(null,{THREE:T,scene,qualite:2});
  for(const [t,[id,lod]] of Object.entries(A3)){try{const r=FL3.reglagesLod?FL3.reglagesLod(lod):{},c=FL3.fabriquer(id,{graine:t.length*11+3,fleurs:true,fruits:false,q:r.q,qf:r.qf,cotes:r.cotes,ramification:r.ramification,finesse:r.finesse}),parts=[];let ymax=0;
   for(const k of Object.keys(c.geos)){const g=c.geos[k];if(g.vide())continue;const geom=g.geometrie(T);geom.computeBoundingBox();ymax=Math.max(ymax,geom.boundingBox.max.y);parts.push({geom,mat:FL3.materiau(g.mat,g.tex)});}
   if(parts.length&&ymax>0){const kk=.85/ymax;for(const pt of parts){pt.geom.scale(kk,kk,kk);const av=pt.geom.getAttribute('aVent');if(av)for(let i=0;i<av.count;i++)av.setX(i,av.getX(i)*kk);pt.geom.computeBoundingBox();}PARTS[t]=parts;try{PARTS[t].tri=parts.reduce((n,pt)=>n+(pt.geom.index?pt.geom.index.count/3:pt.geom.getAttribute('position').count/3),0);}catch(e){}}
  }catch(e){console.warn('Plante 3D : '+t+' indisponible',e);}}
 }catch(e){FL3=null;console.warn('Plante 3D indisponible',e);}}
 // budget de triangles : les modèles les plus lourds (palmiers) sont éclaircis pour tenir sur iPad ; calculé d'après le vrai nombre de triangles de chaque modèle
 const KEEP={},BUDGET={palmier:.9e6,latanier:.9e6};for(const t of Object.keys(PARTS))KEEP[t]=Math.min(1,(BUDGET[t]||3e6)/(Math.max(1,PARTS[t].tri||1)*900)); // palmiers et lataniers (environ 5 000 triangles chacun) plus éclaircis, le reste gardé en entier
 const SUIV=m=>m.suivants?[m,...m.suivants]:[m];
 for(const t of types){IM[t]=[];for(let s=0;s<SEC;s++){const m=new T.InstancedMesh(GEO[t],mat,capT(t));m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));m.userData.bb=null;m.suivants=[];m.visible=!PARTS[t];scene.add(m);
  if(PARTS[t]){for(const pt of PARTS[t]){const x=new T.InstancedMesh(pt.geom,pt.mat,capT(t));x.count=0;x.frustumCulled=false;x.instanceMatrix.setUsage(T.DynamicDrawUsage);x.setColorAt(0,new T.Color(1,1,1));scene.add(x);m.suivants.push(x);}}
  IM[t].push(m);}}
 // tampons de préparation (15 déc. 2026) : la flore est calculée en tranches dans ces tampons, puis recopiée d'un coup ; seule la partie utile part vers la carte graphique
 const ST={};for(const t of types){ST[t]=[];for(let s=0;s<SEC;s++)ST[t].push({m:new Float32Array(capT(t)*16),c:new Float32Array(capT(t)*3)});}
 const hash=(a,b,k)=>{let h=(a*374761393+b*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295;};
 const tmp=new T.Matrix4(),q=new T.Quaternion(),qq=new T.Quaternion(),eu=new T.Euler(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0),col=new T.Color();
 let dernierI=1e9,dernierJ=1e9,total=0,zoneCourante=null;
 // ombres douces au pied des arbres proches (pas des bruyères ni des palmiers fins) ; ?ombres=0 les coupe
 const OMB=/[?&]ombres=0\b/.test(location.search)?null:creerOmbres({scene,host,cap:small?2200:5500});
 function sonde(x,z){const px=x/KM+W/2,py=z/KM+H/2;if(px<2||py<2||px>W-3||py>H-3)return null;
  const alt=land(px,py);const dx=land(px+1,py)-land(px-1,py),dz=land(px,py+1)-land(px,py-1);const pente=Math.hypot(dx,dz)/(KM*1000*2);
  const [r,g,b]=couleurSol(px,py);return {alt,pente,vert:g-(r+b)/2,clair:.2126*r+.7152*g+.0722*b};}
 // Canne à sucre en 3D (14 déc. 2026) : les parcelles de canne de l'habitat (habitat.js) reçoivent des touffes du modèle Plante 3D `canne` en rangs ; les parcelles coupées ou labourées restent plates ; `?canne=0` les retire
 const CANNE=!/[?&]canne=0\b/.test(location.search)&&!!PARTS.canne;
 const TINT={0:[1,1.04,.85],1:[.8,.92,.8],2:[1.15,.98,.62],5:[.95,1,.85],6:[1.1,1.06,.78]}; // teintes d'habitat.js : vertes ou dorées = canne debout
 const grilleCanne=(cs,nu,nv)=>{const M=new Map();if(CANNE&&parcelles)for(const P of parcelles){if(!TINT[P.t])continue;
  for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){let u=((a+.5)/nu-.5)*P.Lx*.95+(hash(a,b,P.n*3+1)-.5)*.008,v=((b+.5)/nv-.5)*P.Lz*.95+(hash(a,b,P.n*3+2)-.5)*.008,x=P.x+u*P.cx-v*P.sz,z=P.z+u*P.sz+v*P.cx;if(bati&&bati(x,z))continue;const key=Math.floor(x/cs)*100003+Math.floor(z/cs);
   let l=M.get(key);if(!l)M.set(key,l=[]);l.push({x,z,t:P.t});}}return M;};
 const CC=grilleCanne(CASE_V,8,5); // case de flore -> touffes de canne (en vol)
 let CCH=null; // à pied : rangs plus serrés, fabriqués à la première marche
 // carte des cimes (collision) : hauteur de la plus haute cime par case de 12 m, reconstruite avec les arbres
 const CIME=.012;let cimes=new Map(),troncs=new Map();const TR=.006,kTr=(i,j)=>i*100003+j;const kCime=(x,z)=>Math.floor(x/CIME)*100003+Math.floor(z/CIME);
 function* construire(cx,cz){
  const cnt={},bb={};types.forEach(t=>{cnt[t]=new Array(SEC).fill(0);bb[t]=new Array(SEC).fill(null);});let tot=0;const cim=new Map(),trc=new Map(),omb=[];
  const reel=CASE===CASE_H,ncnt={};if(reel&&!nearPret){for(const t of Object.keys(A3)){creerNear(t);yield;}nearPret=true;}
  const CCc=CASE===CASE_H?(CCH||(CCH=grilleCanne(CASE_H,22,14))):CC;
  const n=Math.ceil(RAYON/CASE),i0=Math.floor(cx/CASE),j0=Math.floor(cz/CASE);
  for(let di=-n;di<=n;di++){for(let dj=-n;dj<=n;dj++){if(!(dj&3))yield;const I=i0+di,J=j0+dj;
   const ext=CCc.get(I*100003+J),nk=PAR_CASE+(ext?ext.length:0);
   for(let k=0;k<nk;k++){
    const X=k>=PAR_CASE?ext[k-PAR_CASE]:null;
    const x=X?X.x:(I+hash(I,J,k*3+1))*CASE,z=X?X.z:(J+hash(I,J,k*3+2))*CASE;
    const d=Math.hypot(x-cx,z-cz);if(d>RAYON)continue;
    if(tot>=MAXI)break;
    const h=hash(I,J,k*7+5);
    if(!X&&exclu&&exclu(x,z))continue;const sd=sonde(x,z);if(!sd)continue;let type;
    if(X){type='canne';}
    else{const f=VOL.flore(sd.alt,sd.pente,sd.vert,sd.clair,h);if(!f)continue;
    const ok=hash(I,J,k*11+9)<Math.min(1,f.densite*1.15);if(!ok)continue;
    type=f.type;
     // les flamboyants sont remis (14 déc. 2026, demande de KWélafé), en modèle Plante 3D : le moteur de vol n'en propose plus, on en pose dans les zones basses et plutôt sèches, à la place d'une partie des arbres ronds
     if(type==='feuillu'&&sd.alt<320&&sd.pente<.6&&sd.vert>-6&&sd.vert<36&&hash(I,J,k*13+4)<.9&&!/[?&]flamboyant=0\b/.test(location.search))type='flamboyant';}
    if(!PARTS[type]&&!/[?&]basspoly=1\b/.test(location.search))continue; // couche d'arbres bas polygones (ronds à fruits rouges, palmiers plats) retirée le 11 déc. 2026 à la demande de KWélafé ; `?basspoly=1` la remet
    if(KEEP[type]<1&&hash(I,J,k*59+1)>KEEP[type])continue;
    if(type==='feuillu'&&!/[?&]feuillu=1\b/.test(location.search))continue; // arbres ronds (grand natte) retirés à la demande de KWélafé le 11 déc. 2026 ; `?feuillu=1` les remet
    const sec=SEC>1?Math.min(SEC-1,Math.floor((Math.atan2(z-cz,x-cx)+Math.PI)/(2*Math.PI)*SEC)):0,m=IM[type][sec];if(cnt[type][sec]>=capT(type))continue;
    const y=Math.max(0,solKm(x,z));if(y<=0.0005)continue;
    const taper=1-Math.max(0,(d/RAYON-.72)/.28);
    const sv=(.7+hash(I,J,k*13+2)*.7)*HAUT[type]*taper*(ARBUSTE.has(type)?1:1.15);{const kc=kCime(x,z),top=y+sv*(ARBUSTE.has(type)?.8:type==='tamarin'?.7:type==='canne'?.6:.92);if(top>(cim.get(kc)||0))cim.set(kc,top);}
    q.setFromAxisAngle(yy,hash(I,J,k*17+4)*6.283);if(!ARBUSTE.has(type)){qq.setFromEuler(eu.set((hash(I,J,k*41)-.5)*.16,0,(hash(I,J,k*43)-.5)*.16));q.premultiply(qq);}const lg=type==='canne'?3:1;sc.set(sv*lg*(.8+hash(I,J,k*19)*.6),sv*(.85+hash(I,J,k*47)*.4),sv*lg*(.8+hash(I,J,k*23)*.6));ps.set(x,y-.0004,z);
    const pres=reel&&NEARM[type]&&d<NEAR_R&&(ncnt[type]||0)<NCAP,bm=pres?NST[type]:ST[type][sec],bi=pres?(ncnt[type]||0):cnt[type][sec];
    tmp.compose(ps,q,sc);tmp.toArray(bm.m,bi*16);
    if(!ARBUSTE.has(type)&&type!=='canne'){const kt=kTr(Math.floor(x/TR),Math.floor(z/TR));let l=trc.get(kt);if(!l)trc.set(kt,l=[]);l.push(x,z,Math.max(.0003,sv*.05));}
    {const b=bb[type][sec]||(bb[type][sec]={x0:x,x1:x,y0:y,y1:y,z0:z,z1:z});if(x<b.x0)b.x0=x;if(x>b.x1)b.x1=x;if(y<b.y0)b.y0=y;if(y>b.y1)b.y1=y;if(z<b.z0)b.z0=z;if(z>b.z1)b.z1=z;}
    const t=.9+hash(I,J,k*29+3)*.4;
    // teinte selon l'humidité et l'altitude : bas et sec = vert-jaune, forêt humide = vert bleuté sombre ; rares pousses rouges et jeunes feuillages clairs
    const hum=Math.max(0,Math.min(1,(sd.vert-10)/30)),bas=Math.max(0,1-sd.alt/500),r0=hash(I,J,k*53+7);
    let cr=t*(.95+hash(I,J,k*31)*.1),cg=t,cb=t*(.9+hash(I,J,k*37)*.2);
    cr*=1+.1*bas-.03*hum;cg*=1+.02*bas-.03*hum;cb*=.8-.08*bas+.03*hum; // pas de dérive vers le bleu : sous la brume, un vert bleuté devenait des taches cyan
    if(type==='feuillu'){if(r0<.06){cr*=2.1;cg*=.62;cb*=.6;}else if(r0<.17){cr*=1.18;cg*=1.1;cb*=.7;}}
    else if(type==='montagne'){if(r0<.22){cr*=1.35;cg*=.9;cb*=.8;}}else if(type==='bruyere'||type==='ambaville'){if(r0<.2){cr*=1.2;cg*=.95;cb*=1.25;}}else if(type==='takamaka'){cg*=1.04;cr*=.9;}
    if(type==='canne'){const T3=TINT[X?X.t:0]||[1,1,1];cr=t*.95*T3[0];cg=t*T3[1];cb=t*.85*T3[2];} // parcelles plus ou moins mûres
    {const a=bm.c,o=bi*3;a[o]=cr;a[o+1]=cg;a[o+2]=cb;}
    if(OMB&&d<RAYON*.62&&!FIN.has(type))omb.push(x,y+.0009,z,sv*(type==='tamarin'?.5:.42));
    if(pres)ncnt[type]=bi+1;else cnt[type][sec]++;tot++;
   }}}
  // validation d'un seul coup : rien n'est visible à moitié construit
  if(OMB){OMB.debut();for(let i=0;i<omb.length;i+=4)OMB.ajouter(omb[i],omb[i+1],omb[i+2],omb[i+3]);OMB.fin();}
  total=tot;cimes=cim;troncs=trc;
  for(const t of Object.keys(NEARM)){const M=NEARM[t];if(!M)continue;const nb=reel?(ncnt[t]||0):0,st=NST[t];for(const mm of M){mm.count=nb;if(!nb)continue;mm.instanceMatrix.array.set(st.m.subarray(0,nb*16));mm.instanceMatrix.needsUpdate=true;if(mm.instanceColor){mm.instanceColor.array.set(st.c.subarray(0,nb*3));mm.instanceColor.needsUpdate=true;}}}
  for(const t of types)for(let s=0;s<SEC;s++){const m=IM[t][s],nb=cnt[t][s],st=ST[t][s];for(const mm of SUIV(m)){mm.count=(mm===m&&PARTS[t])?0:nb;if(mm===m&&PARTS[t])continue;
    if(nb){const im=mm.instanceMatrix;im.array.set(st.m.subarray(0,nb*16));if(im.clearUpdateRanges){im.clearUpdateRanges();im.addUpdateRange(0,nb*16);}im.needsUpdate=true;const ic=mm.instanceColor;if(ic){ic.array.set(st.c.subarray(0,nb*3));if(ic.clearUpdateRanges){ic.clearUpdateRanges();ic.addUpdateRange(0,nb*3);}ic.needsUpdate=true;}}}
   const b=bb[t][s];if(b){m.userData.bb=[new T.Vector3((b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2),Math.hypot(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0)/2+.12];}else m.userData.bb=null;}
 }
 // Modèles détaillés autour du personnage (15 déc. 2026) : à pied, les arbres à moins de 60 m prennent le modèle Plante 3D de niveau 1 (vrai feuillage) au lieu du modèle allégé ; fabriqués à la première marche, une espèce par tranche. 24 arbres détaillés au plus par espèce.
 const NEAR_R=.06,NCAP=24,NEARM={},NST={};let nearPret=false;
 function creerNear(t){const a=A3[t];if(!a||!FL3||t==='canne'||t==='bambou'||NEARM[t]!==undefined)return;NEARM[t]=null;try{const r=FL3.reglagesLod?FL3.reglagesLod(1):{},c=FL3.fabriquer(a[0],{graine:t.length*11+3,fleurs:true,fruits:false,q:r.q,qf:r.qf,cotes:r.cotes,ramification:r.ramification,finesse:r.finesse}),L=[];let ymax=0;
   for(const k of Object.keys(c.geos)){const g=c.geos[k];if(g.vide())continue;const geom=g.geometrie(T);geom.computeBoundingBox();ymax=Math.max(ymax,geom.boundingBox.max.y);L.push({geom,mat:FL3.materiau(g.mat,g.tex)});}
   if(!L.length||ymax<=0)return;const kk=.85/ymax,M=[];for(const pt of L){pt.geom.scale(kk,kk,kk);const av=pt.geom.getAttribute('aVent');if(av)for(let i=0;i<av.count;i++)av.setX(i,av.getX(i)*kk);const x=new T.InstancedMesh(pt.geom,pt.mat,NCAP);x.count=0;x.frustumCulled=false;x.instanceMatrix.setUsage(T.DynamicDrawUsage);x.setColorAt(0,new T.Color(1,1,1));scene.add(x);M.push(x);}
   NEARM[t]=M;NST[t]={m:new Float32Array(NCAP*16),c:new Float32Array(NCAP*3)};}catch(e){console.warn('Plante 3D détaillée : '+t,e);}}
 const TRA=tranche(construire);
 const api={
  total:()=>total,
  // tronc d'arbre à moins de `marge` km de (x,z) ? (le personnage ne traverse pas les troncs, le décor ne pousse pas dedans)
  tronc:(x,z,marge=0)=>{const i0=Math.floor(x/TR),j0=Math.floor(z/TR);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=troncs.get(kTr(i0+i,j0+j));if(l)for(let k=0;k<l.length;k+=3)if(Math.hypot(l[k]-x,l[k+1]-z)<l[k+2]+marge)return true;}return false;},
  finir(){TRA.finir();},
  // altitude (km) de la plus haute cime sous (x,z), 0 s'il n'y a pas d'arbre : l'oiseau et la caméra glissent par-dessus au lieu de traverser le feuillage
  cime:(x,z)=>cimes.get(kCime(x,z))||0,
  stats:()=>{const nb=m=>m.suivants&&m.suivants.length?m.suivants[0].count:m.count;let v=0,n=0,tot=0;for(const t of types)for(const m of IM[t]){tot+=nb(m);if(m.visible||m.suivants.length){v+=nb(m);if(nb(m))n++;}}const parType={};for(const t of types)parType[t]=IM[t].reduce((a,m)=>a+nb(m),0);const tri={};for(const t of types)if(PARTS[t])tri[t]=Math.round(PARTS[t].tri||0);return {parType,trianglesParInstance:tri,secteurs:SEC,instances:tot,visibles:v,meshVisibles:n};},
  zone:()=>zoneCourante,
  // instance la plus proche d'un type (pour les tests et les captures) : {x,z,d} en km, ou null
  proche:(type,x,z)=>{let best=null,bd=1e9;for(const m of IM[type]||[]){const mm=(m.suivants&&m.suivants[0])||m,a=mm.instanceMatrix.array;for(let i=0;i<mm.count;i++){const px=a[i*16+12],pz=a[i*16+14],d=Math.hypot(px-x,pz-z);if(d<bd){bd=d;best={x:px,z:pz,d};}}}return best;},
  mode(reel){const h=reel?HAUT_REEL:HAUT_VOL;if(h===HAUT)return;HAUT=h;RAYON=reel?RAYON_H:RAYON_V;CASE=reel?CASE_H:CASE_V;dernierI=1e9;dernierJ=1e9;},
  suivre(x,z){const PASF=CASE===CASE_H?CASE:CASE*2,I=Math.round(x/PASF),J=Math.round(z/PASF);if(I!==dernierI||J!==dernierJ){dernierI=I;dernierJ=J;TRA.demander(x,z);}TRA.avancer(1.5);
   const px=x/KM+W/2,py=z/KM+H/2;const zn=VOL.zoneFlore(Math.max(0,land(px,py)));const id=zn?zn.id:null;let chg=null;if(id!==(zoneCourante&&zoneCourante.id)){zoneCourante=zn;chg=zn;}return chg;},
  teinte(c){mat.color.copy(c);}
 };
 host.extra.push(t=>{if(OMB)OMB.maj();uT.value=typeof t==='number'?t:performance.now()/1000;
  if(PERF){PERF.maj(camera);for(const ty of types)for(const m of IM[ty]){const b=m.userData.bb;const v=!!b&&PERF.voit(b[0],b[1],camera);for(const mm of SUIV(m))mm.visible=v&&mm.count>0;}}});
 return api;
}
