import * as T from './lib/kwworld-marcheur/three-kw.js';
import {creerOmbres} from './ombres.js';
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
 const GEO={
  feuillu:fusion([tronc(.4,.05,'#5b4330'),boule(.34,0,.62,0,.85,'#44a050'),boule(.24,.2,.48,.08,.8,'#58b25c'),boule(.22,-.18,.55,-.1,.8,'#388f46')]),
  flamboyant:fusion([tronc(.36,.055,'#5b4330'),boule(.46,0,.62,0,.5,'#d9441f'),boule(.3,.2,.55,.1,.5,'#e8622a'),boule(.28,-.2,.6,-.1,.5,'#c93a1c')]),
  tamarin:fusion([tronc(.55,.045,'#6a4e38'),[new T.CylinderGeometry(.5,.38,.08,9),'#55ad63',M(0,.62,0)],[new T.CylinderGeometry(.34,.28,.07,8),'#69c070',M(.12,.52,.06)]]),
  bruyere:fusion([boule(.34,0,.14,0,.55,'#7a9f5a'),boule(.2,.2,.1,.1,.5,'#7b8f4c'),boule(.16,-.18,.1,-.06,.5,'#8a6a8e')]),
  palmier:fusion([[new T.CylinderGeometry(.03,.05,.78,5),'#8a6d4b',M(.03,.39,0,1,1,1,0,-.06)],...[0,1,2,3,4,5].map(i=>[new T.BoxGeometry(.5,.025,.11),i%2?'#44a955':'#56bb66',M(.06+Math.cos(i*1.047)*.2,.8,Math.sin(i*1.047)*.2,1,1,1,-i*1.047,-.35)])])
 };
 const HAUT={feuillu:.03,flamboyant:.03,tamarin:.032,bruyere:.014,palmier:.04};
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
 const uT={value:0};
 mat.onBeforeCompile=sh=>{sh.uniforms.kwT=uT;sh.vertexShader='uniform float kwT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float kwS=sin(kwT*1.6+instanceMatrix[3].x*40.+instanceMatrix[3].z*31.)*position.y*position.y*.09;
 transformed.x+=kwS;transformed.z+=kwS*.6;`);};
 // KwFX Perf : la flore est reconstruite autour de l'oiseau ; chaque type est découpé en SEC secteurs d'angle, dessinés seulement s'ils touchent le champ de la caméra.
 const PERF=typeof window!=='undefined'&&window.KwFX_PERF&&camera&&!/[?&]perf=0\b/.test(location.search)?window.KwFX_PERF.coupeurChamp(T):null;
 const SEC=PERF?8:1, CAP=PERF?Math.ceil(MAXI/2):MAXI, types=Object.keys(GEO),IM={};
 for(const t of types){IM[t]=[];for(let s=0;s<SEC;s++){const m=new T.InstancedMesh(GEO[t],mat,CAP);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));m.userData.bb=null;scene.add(m);IM[t].push(m);}}
 const hash=(a,b,k)=>{let h=(a*374761393+b*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295;};
 const tmp=new T.Matrix4(),q=new T.Quaternion(),qq=new T.Quaternion(),eu=new T.Euler(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0),col=new T.Color();
 let dernierI=1e9,dernierJ=1e9,total=0,zoneCourante=null;
 // ombres douces au pied des arbres proches (pas des bruyères ni des palmiers fins) ; ?ombres=0 les coupe
 const OMB=/[?&]ombres=0\b/.test(location.search)?null:creerOmbres({scene,host,cap:small?2200:5500});
 function sonde(x,z){const px=x/KM+W/2,py=z/KM+H/2;if(px<2||py<2||px>W-3||py>H-3)return null;
  const alt=land(px,py);const dx=land(px+1,py)-land(px-1,py),dz=land(px,py+1)-land(px,py-1);const pente=Math.hypot(dx,dz)/(KM*1000*2);
  const [r,g,b]=couleurSol(px,py);return {alt,pente,vert:g-(r+b)/2,clair:.2126*r+.7152*g+.0722*b};}
 function rebatir(cx,cz){
  if(OMB)OMB.debut();
  const cnt={},bb={};types.forEach(t=>{cnt[t]=new Array(SEC).fill(0);bb[t]=new Array(SEC).fill(null);});total=0;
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
    const sv=(.7+hash(I,J,k*13+2)*.7)*HAUT[type]*taper*(type==='bruyere'?1:1.15);
    q.setFromAxisAngle(yy,hash(I,J,k*17+4)*6.283);if(type!=='bruyere'){qq.setFromEuler(eu.set((hash(I,J,k*41)-.5)*.16,0,(hash(I,J,k*43)-.5)*.16));q.premultiply(qq);}sc.set(sv*(.8+hash(I,J,k*19)*.6),sv*(.85+hash(I,J,k*47)*.4),sv*(.8+hash(I,J,k*23)*.6));ps.set(x,y-.0004,z);
    tmp.compose(ps,q,sc);m.setMatrixAt(cnt[type][sec],tmp);
    {const b=bb[type][sec]||(bb[type][sec]={x0:x,x1:x,y0:y,y1:y,z0:z,z1:z});if(x<b.x0)b.x0=x;if(x>b.x1)b.x1=x;if(y<b.y0)b.y0=y;if(y>b.y1)b.y1=y;if(z<b.z0)b.z0=z;if(z>b.z1)b.z1=z;}
    const t=.9+hash(I,J,k*29+3)*.4;
    // teinte selon l'humidité et l'altitude : bas et sec = vert-jaune, forêt humide = vert bleuté sombre ; rares pousses rouges et jeunes feuillages clairs
    const hum=Math.max(0,Math.min(1,(sd.vert-10)/30)),bas=Math.max(0,1-sd.alt/500),r0=hash(I,J,k*53+7);
    let cr=t*(.95+hash(I,J,k*31)*.1),cg=t,cb=t*(.9+hash(I,J,k*37)*.2);
    cr*=1+.1*bas-.03*hum;cg*=1+.02*bas-.03*hum;cb*=.8-.08*bas+.03*hum; // pas de dérive vers le bleu : sous la brume, un vert bleuté devenait des taches cyan
    if(type==='feuillu'){if(r0<.06){cr*=2.1;cg*=.62;cb*=.6;}else if(r0<.17){cr*=1.18;cg*=1.1;cb*=.7;}}
    col.setRGB(cr,cg,cb);m.setColorAt(cnt[type][sec],col);
    if(OMB&&d<RAYON*.62&&type!=='bruyere'&&type!=='palmier')OMB.ajouter(x,y+.0009,z,sv*(type==='tamarin'?.5:.42));
    cnt[type][sec]++;total++;
   }}
  if(OMB)OMB.fin();
  for(const t of types)for(let s=0;s<SEC;s++){const m=IM[t][s];m.count=cnt[t][s];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
   const b=bb[t][s];if(b){m.userData.bb=[new T.Vector3((b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2),Math.hypot(b.x1-b.x0,b.y1-b.y0,b.z1-b.z0)/2+.12];}else m.userData.bb=null;}
 }
 const api={
  total:()=>total,
  stats:()=>{let v=0,n=0,tot=0;for(const t of types)for(const m of IM[t]){tot+=m.count;if(m.visible){v+=m.count;if(m.count)n++;}}return {secteurs:SEC,instances:tot,visibles:v,meshVisibles:n};},
  zone:()=>zoneCourante,
  suivre(x,z){const I=Math.round(x/(CASE*2)),J=Math.round(z/(CASE*2));if(I!==dernierI||J!==dernierJ){dernierI=I;dernierJ=J;rebatir(x,z);}
   const px=x/KM+W/2,py=z/KM+H/2;const zn=VOL.zoneFlore(Math.max(0,land(px,py)));const id=zn?zn.id:null;let chg=null;if(id!==(zoneCourante&&zoneCourante.id)){zoneCourante=zn;chg=zn;}return chg;},
  teinte(c){mat.color.copy(c);}
 };
 host.extra.push(t=>{if(OMB)OMB.maj();uT.value=typeof t==='number'?t:performance.now()/1000;
  if(PERF){PERF.maj(camera);for(const ty of types)for(const m of IM[ty]){const b=m.userData.bb;m.visible=!!b&&m.count>0&&PERF.voit(b[0],b[1],camera);}}});
 return api;
}
