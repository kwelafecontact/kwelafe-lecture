// Le dimanche péi au Barachois (31 déc. 2026) : des familles pique-niquent sur l'herbe du front de mer, jouent aux dominos et aux boules, font la sieste.
// Relevé : les Dionysiens pique-niquent sur l'esplanade du Barachois et une place y est faite pour la pétanque (guides lus le 31 déc. 2026, documentation/PAPANG-AUJOURDHUI.md) ; le sol, le kiosque et les arbres sont ceux de la ville.
// Imaginé : ces gens, leur nombre, la place exacte des nattes. Pas de feu : aucune place à feu n'est prouvée ici, la marmite arrive déjà cuite.
// Objets : faits dans Blender pour les labos Pique-nique, Marché, Rue péi et Cuisine, réunis par outils/papang-aujourdhui/ranger_dimanche.cjs. Rien n'est lu avant qu'on approche, un dimanche ou un jour férié. ?dimanche=0 les retire.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {donnees} from './lib/octets.js';
import {defiltrer} from './lib/defiltrer.js';
import {acteDimanche,familleLa} from './calendrier.js';
import './dimanche/kwelafe-fx-pique-nique.js';
const K=globalThis.KwFX_PIQUE_NIQUE,AY=new T.Vector3(0,1,0),PI=Math.PI;
// [x, z, direction, monde] en mètres depuis le milieu de la ville (vehicules.js) ; les boules se jouent sur la terre rouge près du kiosque
export const FAMILLES=[{x:-5425,z:-5249,a:.35,n:[4,6,6]},{x:-5455,z:-5254,a:-.5,n:[0,0,4]}],BOULES={x:-5420.5,z:-5276.5,a:0},LIEU={x:-5425,z:-5255};
const NATTES=[[0,.33],[0,1.63]],DOM=K.LIEUX.dominos,SI=K.LIEUX.sieste,LANCE=[[-2.9,-.55,PI/2],[-3.3,.75,PI/2+.05]],BUT=[2.5,0];
export function creerDimanche({GENS,PARC,ville,E,petit,tablette,fiche}){
  if(new URLSearchParams(location.search).get('dimanche')==='0')return null;
  const rang=petit?0:tablette?1:2,{mx,mz,kx,kz}=PARC,G=new T.Group(),P=[],st={n:0,ms:0};G.name='dimanche';G.visible=false;GENS.G.add(G);
  let OBJ=null,charge=null,la=false,debut=0,t=0,h=0,dit=false,sale=true;
  const F=FAMILLES.map(f=>({...f,n:f.n[rang]})).filter(f=>f.n),monde=(f,x,z)=>{const c=Math.cos(f.a),s=Math.sin(f.a);return[f.x+x*c+z*s,f.z-x*s+z*c]},sol=(x,z)=>GENS.sol(x,z);
  // ---- les objets : un seul dessin par matière, quel que soit le nombre de nattes
  const M4=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),UN=new T.Vector3(1,1,1);
  async function objets(){const d=defiltrer(await donnees('dimanche/objets.png')),sc=(await new GLTFLoader().parseAsync(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength),'')).scene;sc.updateWorldMatrix(true,true);OBJ={};
    const nb={natte:9,assiette:12,gobelet:12,chaise:8,boule:6,cabas:4};for(const o of sc.children.slice()){const n=o.name,L=[];o.traverse(m=>{if(!m.isMesh)return;const im=new T.InstancedMesh(m.geometry,m.material,nb[n]||2);im.userData.m=m.matrixWorld.clone();im.count=0;im.castShadow=n!=='gobelet';im.receiveShadow=true;im.frustumCulled=false;G.add(im);L.push(im)});OBJ[n]={L,k:0}}}
  const vider=()=>{for(const n in OBJ)OBJ[n].k=0},poser=(n,x,y,z,a)=>{const o=OBJ[n];M4.compose(V.set(x,y,z),Q.setFromAxisAngle(AY,a),UN);for(const im of o.L){if(o.k>=im.instanceMatrix.count)return;im.setMatrixAt(o.k,_.multiplyMatrices(M4,im.userData.m))}o.k++},_=new T.Matrix4(),finir=()=>{for(const n in OBJ)for(const im of OBJ[n].L){im.count=OBJ[n].k;im.instanceMatrix.needsUpdate=true}};
  const chez=(f,n,x,z,a=0,dy=0)=>{const[X,Z]=monde(f,x,z);poser(n,X,sol(X,Z)+dy,Z,a+f.a);return[X,Z]};
  // ---- les places
  const place=(p,acte)=>{const f=p.f,i=p.k;if(acte==='dominos'){const q=K.PLACES.dominos[i];return{f,x:q[0],z:q[1],cap:q[2],siege:.435}}if(acte==='sieste')return{f,x:SI.x+K.PLACES.sieste[i%2][0]*Math.cos(SI.cap),z:SI.z-K.PLACES.sieste[i%2][0]*Math.sin(SI.cap),cap:SI.cap,natte:1};
    if(acte==='boules'){const q=LANCE[i%2];return{f:BOULES,x:q[0],z:q[1],cap:q[2]}}const q=K.PLACES.natte[i%8];return{f,x:q[0],z:q[1],cap:q[2],natte:1}};
  const pose=(p,acte)=>{const o={graine:p.k*3+1};if(acte==='sieste')return()=>K.POSES.sieste(t,o);if(acte==='dominos')return()=>K.POSES.dominos(t,{...o,tour:p.k,sur:2});if(acte==='boules')return null;const c=p.k%2?K.POSES.cote:K.POSES.tailleur;o.geste=acte==='manger'?'manger':'rien';return()=>c(t,o)};
  function installer(p,acte){const q=place(p,acte),[x,z]=monde(q.f,q.x,q.z),b=p.P;b.lever();b.danser(null);b.arreter();p.y=sol(x,z)+(q.natte?.024:0);b.position.set(x,p.y,z);b.cap=q.cap+q.f.a;b.regarder(null);b.rythme=1;for(let k=0;k<4;k++)b.maj(.1);if(q.siege)b.asseoir(q.siege);b.danser(pose(p,acte));for(let k=0;k<17;k++){t+=.01;b.maj(.1)}p.acte=acte;p.S={dimanche:1};b.corps.visible=true;p.tG=2+p.k*1.7;sale=true}
  function partir(p){if(!p.acte)return;const b=p.P;b.corps.visible=false;b.lever();b.danser(null);p.acte=null;p.S=null;sale=true}
  // ---- ce qui est sorti : la natte à l'arrivée, les assiettes à midi, la table quand on joue
  function ranger(){sale=false;vider();const A=P.filter(p=>p.acte);for(const f of F){const L=A.filter(p=>p.f===f);if(!L.length)continue;for(const[x,z]of NATTES)chez(f,'natte',x,z,0,.004);chez(f,'glaciere',-1.35,-.62,.3);chez(f,'cabas',1.45,2.55,-.8);chez(f,'bidon',-1.62,.2,.5);
      if(L.some(p=>p.acte==='sieste')||h>13&&f.n>3)chez(f,'natte',SI.x,SI.z,SI.cap,.004);if(f===F[0]){chez(f,'table',DOM.x,DOM.z);for(const q of K.PLACES.dominos)chez(f,'chaise',q[0]-Math.sin(q[2])*.04,q[1]-Math.cos(q[2])*.04,q[2])}
      const repas=h>=11.8&&h<13.3;const m=repas?[-.02,.95]:[-1.05,-.95],y=repas?.026:0;chez(f,'marmite',m[0],m[1],.15,y);chez(f,'couvercle',m[0],m[1],.15,y)}
    if(h>=14.5&&h<17.1&&A.length){const[X,Z]=monde(BOULES,...BUT);poser('cochonnet',X,sol(X,Z),Z,0);BO.forEach(b=>{if(b.p)poser('boule',...b.p,b.a)})}
    for(const p of A){if(h<11.85||h>13.3)continue;const q=place(p,'manger');if(p.acte!=='manger')continue;const s=Math.sin(q.cap),c=Math.cos(q.cap);chez(p.f,'gobelet',q.x+s*.42-c*.24,q.z+c*.42+s*.24,0,.026);if(p.assiette)poser('assiette',...p.assiette,p.P.cap);else chez(p.f,'assiette',q.x+s*.46,q.z+c*.46,q.cap,.026)}
    finir()}
  // ---- les boules : chacun son tour, une vraie parabole, puis elle roule
  const BO=[];let tour=0,tB=3;for(let i=0;i<6;i++)BO.push({p:null,a:i,t:9});
  function boules(dt){const L=P.filter(p=>p.acte==='boules');if(!L.length)return;tB-=dt;if(tB<=0){tB=5.5;const i=tour%6,p=L[tour%L.length],e=.5*Math.sqrt((i+.6)*.5),w=i*2.39996+Math.floor(tour/6),[X,Z]=monde(BOULES,BUT[0]+e*Math.cos(w),BUT[1]+e*Math.sin(w));if(!i)for(const b of BO){b.p=null;b.t=9}tour++;p.P.geste('lancer');const q=p.P.position;Object.assign(BO[i],{t:-.55,de:[q.x+Math.sin(p.P.cap)*.35,q.y+1.05,q.z+Math.cos(p.P.cap)*.35],vers:[X,Z]});sale=true}
    for(const b of BO){if(b.t>3)continue;b.t+=dt;if(b.t<0)continue;const u=Math.min(1,b.t/.95),r=u<1?0:1-Math.exp(-(b.t-.95)*2.2),k=.78*u+.22*r,x=b.de[0]+(b.vers[0]-b.de[0])*k,z=b.de[2]+(b.vers[1]-b.de[2])*k,y=sol(x,z);b.p=[x,u<1?b.de[1]+(y-b.de[1])*u+3.4*u*(1-u):y,z];sale=true}}
  function vivre(p,dt,d,moi){if((p.tG-=dt)>0)return;p.tG=5+(p.k*1.618%1)*5;const b=p.P;if(p.acte==='sieste')return;if(p.acte==='boules'){(p.ou||(p.ou=new T.Vector3())).set(...(([x,z])=>[x,sol(x,z),z])(monde(BOULES,...BUT)));b.regarder(p.ou);return}if(p.acte==='manger')return;
    const v=P.filter(q=>q!==p&&q.acte===p.acte&&q.f===p.f);if(d<6&&moi&&!p.vu){p.vu=1;(p.ou||(p.ou=new T.Vector3())).set(moi.x,moi.y+1.5,moi.z);b.regarder(p.ou);if(b.exprimer)b.exprimer('sourire');return}
    if(v.length&&p.acte==='causer'){const q=v[Math.floor(t*.37+p.k)%v.length].P.position;(p.ou||(p.ou=new T.Vector3())).set(q.x,q.y+.75,q.z);b.regarder(p.ou);if(b.exprimer&&(p.k+Math.floor(t/7))%3===0)b.exprimer('sourire');if(b.parler&&(p.k+Math.floor(t/6))%2)b.parler(1.8)}else b.regarder(null)}
  function preparer(){return charge||(charge=(async()=>{await objets();for(const f of F)for(let k=0;k<f.n;k++){const p=await GENS.creer(700+P.length*3+k%2,true,{tenue:{bas:k%3===1?'short':'pantalon',dos:'rien'}});Object.assign(p,{f,k,acte:null,S:null,vu:0});p.P.agile=false;P.push(p);GENS.X.push(p);await new Promise(r=>setTimeout(r,petit?300:120))}return true})().catch(e=>{console.warn('dimanche',e);return false}))}
  const Fr=new T.Frustum(),Sp=new T.Sphere();
  /** o : { h, jour, pluie, cam, pied } ; l'heure et le jour viennent de l'horloge du jeu */
  function maj(dt,o){const t0=performance.now(),x=mx(E.x),z=mz(E.z),d=Math.hypot(x-LIEU.x,z-LIEU.z);h=o.h;t+=dt;const jour=familleLa(o.h,o.jour,o.pluie),ici=d<150&&GENS.actif;
    if(d<260&&o.jour.repos&&h>7.5&&h<17.5&&!o.pluie)preparer();if(!P.length||!OBJ)return;if(!ici){if(la){la=false;G.visible=false;P.forEach(partir)}return}
    if(!la){la=true;debut=2;G.visible=true;for(const p of P)p.vu=0}debut-=dt;Fr.setFromProjectionMatrix(M4.multiplyMatrices(o.cam.projectionMatrix,o.cam.matrixWorldInverse));const moi=o.pied?{x,z,y:sol(x,z)}:null;let n=0;
    for(const p of P){const b=p.P,q=b.position,a_=jour?acteDimanche(p.k,p.f.n,h):null,a=p.f!==F[0]&&/dominos|boules/.test(a_)?'causer':a_; /* une seule table et un seul terrain */const vuA=(X,Y,Z)=>{Sp.center.set(kx(X),Y*.001+.0009,kz(Z));Sp.radius=.0016;return Fr.intersectsSphere(Sp)&&Math.hypot(X-x,Z-z)<95};
      // on ne change de place que hors de la vue du joueur : personne n'apparaît ni ne saute sous ses yeux
      if(a!==p.acte){const u=a?place(p,a):null,c=u&&monde(u.f,u.x,u.z);if(debut>0||!(p.acte&&vuA(q.x,q.y,q.z))&&!(c&&vuA(c[0],q.y>0?q.y:5,c[1]))){a?installer(p,a):partir(p)}}
      if(!p.acte)continue;n++;const e=Math.hypot(q.x-x,q.z-z),vu=vuA(q.x,q.y,q.z);if(e<40)vivre(p,dt,e,moi);b.rythme=Math.max(1,Math.min(!vu&&e>6?6:e>50?5:e>22?3:e>9?2:1,Math.floor(.12/Math.max(dt,.008))));const om=e<34;if(p.om!==om){p.om=om;b.corps.traverse(m=>{if(m.isMesh)m.castShadow=om})}b.maj(dt);
      // l'assiette suit la main gauche
      if(p.acte==='manger'&&e<26&&b.place){const m=b.place('middle_01_l')||b.place('hand_l');if(m){GENS.G.worldToLocal(m);const s=Math.sin(b.cap),k=Math.cos(b.cap);p.assiette=[m.x+s*.05,m.y+.03,m.z+k*.05];sale=true}}else if(p.assiette){p.assiette=null;sale=true}}
    boules(dt);if(sale)ranger();if(n&&moi&&!dit&&P.some(p=>p.acte&&Math.hypot(p.P.position.x-x,p.P.position.z-z)<9)){dit=true;fiche('Le dimanche au Barachois','Le dimanche, des familles viennent pique-niquer ici, face à la mer. Chacun arrive avec sa marmite, puis on joue aux dominos et aux boules. Ces familles sont imaginées.')}
    st.n=n;st.ms=performance.now()-t0}
  // la table, la glacière et la marmite arrêtent le marcheur ; on enjambe une natte
  const DURS=[[DOM.x,DOM.z,.72,.48],[-1.35,-.62,.42,.3],[-1.05,-.95,.26,.26]];
  function bute(X,Z){if(!la||!st.n)return false;const x=mx(X),z=mz(Z);for(const f of F){if(Math.hypot(x-f.x,z-f.z)>8)continue;const c=Math.cos(f.a),s=Math.sin(f.a),u=(x-f.x)*c-(z-f.z)*s,v=(x-f.x)*s+(z-f.z)*c;for(let i=f===F[0]?0:1;i<DURS.length;i++){const q=DURS[i];if(Math.abs(u-q[0])<q[2]+.12&&Math.abs(v-q[1])<q[3]+.12)return true}}return false}
  return{maj,bute,preparer,P,G,st,F,revoir(){debut=2;for(const p of P)partir(p)},arrivee(){const[x,z]=monde(F[0],7.5,8);return{x:kx(x),z:kz(z),cap:Math.atan2(F[0].x+1-x,F[0].z+1-z)}},etat:()=>({n:st.n,ms:st.ms,actes:P.map(p=>p.acte)})}
}
