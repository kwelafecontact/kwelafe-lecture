import {patchMeteo} from './arbres-meteo.js';
import * as T from './lib/kwworld-marcheur/three-kw.js';
import {creerOmbres} from './ombres.js';
import {ARBRES3D} from './arbres3d-data.js';
// Flore luxuriante de « Paille-en-queue » : des milliers d'arbres instanciés autour de l'oiseau.
// La règle « où pousse quoi » vit dans le cœur KwFX (VOL.flore) ; ce fichier ne fait que les dessiner.
export function creerFlore({scene,host,W,H,KM,land,solKm,couleurSol,small,VOL,exclu,camera}){
 const RAYON=small?1.8:3.0, CASE=small?.14:.12, MAXI=small?6000:14000, PAR_CASE=small?7:10;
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
 const HAUT={feuillu:.03,flamboyant:.03,tamarin:.032,bruyere:.014,palmier:.04,takamaka:.03,latanier:.03,fanjan:.034,montagne:.034,nuxia:.03,bambou:.032,ambaville:.014};const ARBUSTE=new Set(['bruyere','ambaville']),FIN=new Set(['bruyere','ambaville','palmier','latanier','fanjan','bambou']);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
 const uT={value:0};
 mat.onBeforeCompile=sh=>patchMeteo(sh,uT);mat.customProgramCacheKey=()=>'kwflore-meteo';
 // KwFX Perf : la flore est reconstruite autour de l'oiseau ; chaque type est découpé en SEC secteurs d'angle, dessinés seulement s'ils touchent le champ de la caméra.
 const PERF=typeof window!=='undefined'&&window.KwFX_PERF&&camera&&!/[?&]perf=0\b/.test(location.search)?window.KwFX_PERF.coupeurChamp(T):null;
 const SEC=PERF?8:1, CAP=PERF?Math.ceil(MAXI/2):MAXI, types=Object.keys(GEO),IM={};
 for(const t of types){IM[t]=[];for(let s=0;s<SEC;s++){const m=new T.InstancedMesh(GEO[t],mat,CAP);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));m.userData.bb=null;scene.add(m);IM[t].push(m);}}
 const BLOOM=!/[?&]couleurs=0\b/.test(location.search),BLOOM_BAS=[[6,1.4,10.5],[11,.3,.5],[8.5,4.6,.3],[9.5,2,5.2]],BLOOM_HAUT=[[9.5,3.2,.3],[7.5,1.2,6],[9,1.2,1.8]];
 const hash=(a,b,k)=>{let h=(a*374761393+b*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295;};
 const tmp=new T.Matrix4(),q=new T.Quaternion(),qq=new T.Quaternion(),eu=new T.Euler(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0),col=new T.Color();
 let dernierI=1e9,dernierJ=1e9,total=0,zoneCourante=null;
 // ombres douces au pied des arbres proches (pas des bruyères ni des palmiers fins) ; ?ombres=0 les coupe
 const OMB=/[?&]ombres=0\b/.test(location.search)?null:creerOmbres({scene,host,cap:small?2200:5500});
 function sonde(x,z){const px=x/KM+W/2,py=z/KM+H/2;if(px<2||py<2||px>W-3||py>H-3)return null;
  const alt=land(px,py);const dx=land(px+1,py)-land(px-1,py),dz=land(px,py+1)-land(px,py-1);const pente=Math.hypot(dx,dz)/(KM*1000*2);
  const [r,g,b]=couleurSol(px,py);return {alt,pente,vert:g-(r+b)/2,clair:.2126*r+.7152*g+.0722*b};}
 // carte des cimes (collision) : hauteur de la plus haute cime par case de 12 m, reconstruite avec les arbres
 const CIME=.012;let cimes=new Map();const kCime=(x,z)=>Math.floor(x/CIME)*100003+Math.floor(z/CIME);
 function rebatir(cx,cz){
  if(OMB)OMB.debut();
  const cnt={},bb={};types.forEach(t=>{cnt[t]=new Array(SEC).fill(0);bb[t]=new Array(SEC).fill(null);});total=0;cimes=new Map();
  const n=Math.ceil(RAYON/CASE),i0=Math.floor(cx/CASE),j0=Math.floor(cz/CASE);
  for(let di=-n;di<=n;di++)for(let dj=-n;dj<=n;dj++){const I=i0+di,J=j0+dj;
   for(let k=0;k<PAR_CASE;k++){
    const x=(I+hash(I,J,k*3+1))*CASE,z=(J+hash(I,J,k*3+2))*CASE;
    const d=Math.hypot(x-cx,z-cz);if(d>RAYON)continue;
    if(total>=MAXI)break;
    const h=hash(I,J,k*7+5);
    if(exclu&&exclu(x,z))continue;const sd=sonde(x,z);if(!sd)continue;const f=VOL.flore(sd.alt,sd.pente,sd.vert,sd.clair,h);if(!f)continue;
    const ok=hash(I,J,k*11+9)<Math.min(1,f.densite*1.15);if(!ok)continue;
    const type=f.type==='flamboyant'?'feuillu':f.type; // le flamboyant vient de Madagascar : absent de l'île d'avant la colonisation
    const sec=SEC>1?Math.min(SEC-1,Math.floor((Math.atan2(z-cz,x-cx)+Math.PI)/(2*Math.PI)*SEC)):0,m=IM[type][sec];if(cnt[type][sec]>=CAP)continue;
    const y=Math.max(0,solKm(x,z));if(y<=0.0005)continue;
    const taper=1-Math.max(0,(d/RAYON-.72)/.28);
    const sv=(.7+hash(I,J,k*13+2)*.7)*HAUT[type]*taper*(ARBUSTE.has(type)?1:1.15);{const kc=kCime(x,z),top=y+sv*(ARBUSTE.has(type)?.8:type==='tamarin'?.7:.92);if(top>(cimes.get(kc)||0))cimes.set(kc,top);}
    q.setFromAxisAngle(yy,hash(I,J,k*17+4)*6.283);if(!ARBUSTE.has(type)){qq.setFromEuler(eu.set((hash(I,J,k*41)-.5)*.16,0,(hash(I,J,k*43)-.5)*.16));q.premultiply(qq);}sc.set(sv*(.8+hash(I,J,k*19)*.6),sv*(.85+hash(I,J,k*47)*.4),sv*(.8+hash(I,J,k*23)*.6));ps.set(x,y-.0004,z);
    tmp.compose(ps,q,sc);m.setMatrixAt(cnt[type][sec],tmp);
    {const b=bb[type][sec]||(bb[type][sec]={x0:x,x1:x,y0:y,y1:y,z0:z,z1:z});if(x<b.x0)b.x0=x;if(x>b.x1)b.x1=x;if(y<b.y0)b.y0=y;if(y>b.y1)b.y1=y;if(z<b.z0)b.z0=z;if(z>b.z1)b.z1=z;}
    const t=.9+hash(I,J,k*29+3)*.4;
    // teinte selon l'humidité et l'altitude : bas et sec = vert-jaune, forêt humide = vert bleuté sombre ; rares pousses rouges et jeunes feuillages clairs
    const hum=Math.max(0,Math.min(1,(sd.vert-10)/30)),bas=Math.max(0,1-sd.alt/500),r0=hash(I,J,k*53+7);
    let cr=t*(.95+hash(I,J,k*31)*.1),cg=t,cb=t*(.9+hash(I,J,k*37)*.2);
    cr*=1+.1*bas-.03*hum;cg*=1+.02*bas-.03*hum;cb*=.8-.08*bas+.03*hum; // pas de dérive vers le bleu : sous la brume, un vert bleuté devenait des taches cyan
    if(type==='feuillu'){if(r0<.06){cr*=2.1;cg*=.62;cb*=.6;}else if(r0<.17){cr*=1.18;cg*=1.1;cb*=.7;}}
    else if(type==='montagne'){if(r0<.22){cr*=1.35;cg*=.9;cb*=.8;}}else if(type==='bruyere'||type==='ambaville'){if(r0<.2){cr*=1.2;cg*=.95;cb*=1.25;}}else if(type==='takamaka'){cg*=1.04;cr*=.9;}
    // arbres en fleurs : bosquets d'une même couleur (jacaranda violet, flamboyant rouge, cassie jaune, rose, tan rouge orangé) pour l'effet wahou ; `?couleurs=0` pour couper
    if(BLOOM&&(type==='feuillu'||type==='tamarin'||type==='takamaka'||type==='montagne')){
     const gi=Math.floor(x/.16),gj=Math.floor(z/.16),g=hash(gi,gj,99);
     if(g<.36&&hash(I,J,k*61+1)<.85){const pal=sd.alt<450?BLOOM_BAS:BLOOM_HAUT,c=pal[Math.floor(hash(gi,gj,7)*pal.length)%pal.length],v=.85+hash(I,J,k*67+2)*.3;cr=c[0]*v;cg=c[1]*v;cb=c[2]*v;}}
    col.setRGB(cr,cg,cb);m.setColorAt(cnt[type][sec],col);
    if(OMB&&d<RAYON*.62&&!FIN.has(type))OMB.ajouter(x,y+.0009,z,sv*(type==='tamarin'?.5:.42));
    cnt[type][sec]++;total++;
   }}
  if(OMB)OMB.fin();
  for(const t of types)for(let s=0;s<SEC;s++){const m=IM[t][s];m.count=cnt[t][s];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
   const b=bb[t][s];if(b){m.userData.bb=[new T.Vector3((b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2),Math.hypot(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0)/2+.12];}else m.userData.bb=null;}
 }
 const api={
  total:()=>total,
  // altitude (km) de la plus haute cime sous (x,z), 0 s'il n'y a pas d'arbre : l'oiseau et la caméra glissent par-dessus au lieu de traverser le feuillage
  cime:(x,z)=>cimes.get(kCime(x,z))||0,
  stats:()=>{let v=0,n=0,tot=0;for(const t of types)for(const m of IM[t]){tot+=m.count;if(m.visible){v+=m.count;if(m.count)n++;}}const parType={};for(const t of types)parType[t]=IM[t].reduce((a,m)=>a+m.count,0);return {parType,secteurs:SEC,instances:tot,visibles:v,meshVisibles:n};},
  zone:()=>zoneCourante,
  suivre(x,z){const I=Math.round(x/(CASE*2)),J=Math.round(z/(CASE*2));if(I!==dernierI||J!==dernierJ){dernierI=I;dernierJ=J;rebatir(x,z);}
   const px=x/KM+W/2,py=z/KM+H/2;const zn=VOL.zoneFlore(Math.max(0,land(px,py)));const id=zn?zn.id:null;let chg=null;if(id!==(zoneCourante&&zoneCourante.id)){zoneCourante=zn;chg=zn;}return chg;},
  teinte(c){mat.color.copy(c);}
 };
 host.extra.push(t=>{if(OMB)OMB.maj();uT.value=typeof t==='number'?t:performance.now()/1000;
  if(PERF){PERF.maj(camera);for(const ty of types)for(const m of IM[ty]){const b=m.userData.bb;m.visible=!!b&&m.count>0&&PERF.voit(b[0],b[1],camera);}}});
 return api;
}
