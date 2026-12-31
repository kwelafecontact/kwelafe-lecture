// L'île vivante, lot 1 (29 déc. 2026) : les bêtes de la ville et les oiseaux, autour de la personne qui joue.
// Toutes viennent de la réserve péi (modèles Blender du Bestiaire et de la Basse-cour) ; leur place est imaginée, l'écran titre le dit.
// Le calcul se fait en mètres, dans le repère de PARC ; le groupe est à l'échelle de la scène (1 unité = 1 km). `?animaux=0` les retire.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const RESERVE='../commun/reserve/';
const LOIN=95,clamp=(v,a,b)=>v<a?a:v>b?b:v,tau=Math.PI*2;
export async function creerVivant({T,ren,cam,sc,ville,PARC,ile,E,dansBat,personnes,petit,tablette,centre}){
  const {mx,mz,kx,kz}=PARC,R=window.KwFX_RESERVE.creer({THREE:T,GLTFLoader,base:RESERVE}),G=new T.Group();G.name='vivant';G.position.set(kx(0),0,kz(0));G.scale.setScalar(.001);sc.add(G);
  let g=20261229;const h=()=>{g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},entre=(a,b)=>a+(b-a)*h();
  const niv=petit?0:tablette?1:2,tas=[],st={ms:0,crees:0,erreurs:0};let fin=false,EN=null,moi={x:1e9,z:1e9},cap=0,hi=0,temps=0,pluie=0;
  const surf=(x,z)=>PARC.surface(x,z,null),solM=(x,z)=>surf(x,z).y,toit=(x,z)=>{const y=ville.toitEn(kx(x),kz(z));return y>0?y*1000:-1};
  // une bête ne va jamais sur la chaussée : ni mur, ni bâtiment, ni clôture, ni arbre, ni poteau
  function libre(x,z,r=.25){const X=kx(x),Z=kz(z);if(!ville.dans(X,Z)||dansBat(X,Z)||ville.bute(X,Z)||PARC.bute(X,Z))return false;for(let a=0;a<4;a++){const x1=kx(x+Math.sin(a*1.571)*r),z1=kz(z+Math.cos(a*1.571)*r);if(dansBat(x1,z1)||ville.bute(x1,z1))return false}
    tas.length=0;if(PARC.fixes(x,z,r,tas).length)return false;const s=surf(x,z);return!s.rue&&s.bord>.3&&s.y>.6}
  function voie(ax,az,bx,bz,r){const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.35));let y=solM(ax,az);for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(!libre(x,z,r))return false;const w=solM(x,z);if(Math.abs(w-y)>.16)return false;y=w}return true}
  // ce qu'il y a autour : part de toits et hauteur du plus haut (m)
  function autour(x,z){const y=solM(x,z);let n=0,haut=0,pres=99;for(const r of[3,7,13,21])for(let a=0;a<8;a++){const q=toit(x+Math.sin(a*.785+r)*r,z+Math.cos(a*.785+r)*r);if(q>0){n++;haut=Math.max(haut,q-y);pres=Math.min(pres,r)}}return{part:n/32,haut,pres}}
  const vue=(x,z)=>{const dx=x-moi.x,dz=z-moi.z,d=Math.hypot(dx,dz)||1;return(dx*Math.sin(cap)+dz*Math.cos(cap))/d>.25};
  // le point le plus bas de la peau dans la pose du moment : un modèle peut avoir son origine à mi-corps (le chat), et chaque geste a sa hauteur
  const v3=new T.Vector3();function plusBas(b,saut=3){let m=1e9;for(const c of b.peaux_){const P=c.geometry.attributes.position;c.updateMatrix();c.skeleton.update();for(let i=0;i<P.count;i+=saut){v3.fromBufferAttribute(P,i);c.applyBoneTransform(i,v3);v3.applyMatrix4(c.matrix);if(v3.y<m)m=v3.y}}return m}
  // une bête : son squelette reste à l'origine, seule la peau est posée dans la ville (à des kilomètres de l'origine, elle tremblerait)
  async function naitre(id,o={}){const S=await R.animal(id,{niveau:o.niveau,geste:o.geste,decalage:h()*5,rythme:1.25,ombre:!petit}),logis=S.objet,corps=new T.Group(),peaux=[],vides=[];
    const bas=o.pieds?S.pieds():0;logis.traverse(m=>{if(m.isMesh){const g=m.geometry;for(const k in g.attributes)g.attributes[k].garde=true;if(g.index)g.index.garde=true}if(m.isSkinnedMesh)(m.visible?peaux:vides).push(m)});   // formes partagées entre les bêtes et relues (memoire.js)
    for(const m of vides)m.parent.remove(m);
    if(peaux.length){logis.updateMatrixWorld(true);for(const m of peaux){m.bindMode=T.DetachedBindMode;corps.add(m);m.bindMatrix.decompose(m.position,m.quaternion,m.scale)}}else corps.add(logis);
    corps.name=id;corps.visible=false;corps.rotation.order='YXZ';G.add(corps);
    const b={id,S,logis,corps,bas,peaux:peaux.length>0,peaux_:peaux,x:0,y:0,z:0,cap:0,tang:0,roul:0,v:0,la:false,reste:0,taille:o.taille||.6,om:null,etat:'pause',t:0};b.dh=0;b.jouer=(n,f)=>{if(S.actuel!==n)S.geste(n,f);if(b.hauts&&!f)b.dh=b.hauts[n]||0};
    if(o.sol&&peaux.length){b.hauts={};const g0=S.actuel;for(const n of S.gestes){S.geste(n,0);S.maj(.01);logis.updateMatrixWorld(true);b.hauts[n]=-plusBas(b)}S.geste(g0||S.gestes[0],0);S.maj(.01);logis.updateMatrixWorld(true);b.dh=b.hauts[g0||S.gestes[0]]}
    st.crees++;await ren.compileAsync(corps,cam,sc).catch(()=>{});return b}
  const Fr=new T.Frustum(),M4=new T.Matrix4(),Sp=new T.Sphere();
  function poser(b,dt){const c=b.corps;if(b.hauts)b.dh+=((b.hauts[b.S.actuel]||0)-b.dh)*Math.min(1,dt*6);c.position.set(b.x,b.y+(b.hauts?b.dh:0)+(b.bond||0),b.z);c.rotation.set(b.tang,b.cap,b.roul);Sp.center.set(kx(b.x),b.y*.001,kz(b.z));Sp.radius=b.taille*.0012;const d=Math.hypot(b.x-moi.x,b.z-moi.z),vu=Fr.intersectsSphere(Sp);
    c.visible=vu||d<7;b.reste+=dt;const pas=!vu?.4:d>45?.066:d>20?.033:0;if(b.reste>=pas){b.S.maj(Math.min(b.reste,.5));b.reste=0;if(b.peaux&&c.visible)b.logis.updateMatrixWorld(true)}
    const om=!petit&&d<30&&b.sol;if(b.om!==om){b.om=om;c.traverse(m=>{if(m.isMesh)m.castShadow=om})}}
  const tourner=(b,vers,dt,k)=>{let e=vers-b.cap;e=Math.atan2(Math.sin(e),Math.cos(e));b.cap+=clamp(e,-k*dt,k*dt);return Math.abs(e)};
  const cacher=b=>{b.la=false;b.corps.visible=false};
  // ---------- les bêtes du sol
  const GENRES={
    poule:{v:.35,fuite:1.1,peur:2.1,r:.2,repos:['picorer','picorer','gratter','debout'],duree:[3,8],rayon:6},
    coq:{v:.35,fuite:1.1,peur:1.9,r:.24,repos:['debout','picorer','debout','gratter'],duree:[3,7],rayon:7},
    pigeon:{v:.25,fuite:.4,peur:2.8,r:.16,repos:['picorer','picorer','debout'],duree:[2,6],rayon:5,vole:true},
    // `grand` : un peu plus grands que nature, sinon un oiseau de 15 cm ne se voit pas sur un écran de téléphone
    // le ramier (tourterelle malgache) marche et picore, discret ; le moineau sautille, les deux pattes ensemble
    ramier:{v:.22,fuite:.45,peur:2.6,gens:2.6,grand:1.35,r:.16,repos:['picorer','picorer','debout'],duree:[2,6],rayon:6,vole:true,revient:true},
    moineau:{v:.3,fuite:.55,peur:1.7,gens:1.5,grand:1.7,r:.09,repos:['picorer','picorer','debout'],duree:[.8,3],rayon:4,vole:true,revient:true,saute:.42},
    chien:{v:.8,fuite:2.2,peur:.95,r:.34,repos:['debout','debout','brouter'],duree:[5,14],rayon:14},
    chat:{v:.4,fuite:.72,peur:1.7,r:.24,repos:['assis','toilette','dormir','repos'],duree:[9,26],rayon:9}};
  // un coin tranquille : personne à moins de r mètres
  const seul=(x,z,r)=>{for(const p of personnes())if(Math.hypot(p.x-x,p.z-z)<r)return false;return true};
  const TROUPES=[
    {nom:'moineaux',arrive:true,serre:.45,qui:Array.from({length:[3,4,6][niv]},(_,i)=>[i%2?'moineau-femelle':'moineau-male','moineau']),ok:(x,z,s)=>seul(x,z,6)&&autour(x,z).pres<22,heures:[1,1,1,0]},
    {nom:'ramiers',arrive:true,serre:1.1,qui:Array.from({length:[1,2,3][niv]},()=>['ramier','ramier']),ok:(x,z,s)=>s.bord>.6&&seul(x,z,11),heures:[1,1,1,0]},
    ...(niv>1?[{nom:'moineaux 2',arrive:true,serre:.45,qui:Array.from({length:4},(_,i)=>[i%2?'moineau-male':'moineau-femelle','moineau']),ok:(x,z,s)=>seul(x,z,6)&&autour(x,z).pres<22,heures:[1,1,1,0]}]:[]),
    {nom:'kour',qui:petit?[['poule-rousse','poule'],['poule-rousse','poule']]:[['coq','coq'],['poule-rousse','poule'],['poule-rousse','poule'],...(niv>1?[['poule-rousse','poule']]:[])],ok:(x,z,s)=>{if(centre&&Math.hypot(kx(x)-centre.x,kz(z)-centre.z)<centre.r||s.bord<3||PARC.mou(kx(x),kz(z))<.25)return false;const a=autour(x,z);return a.part>.1&&a.part<.62&&a.haut<9.5},heures:[1,1,1,0]},
    ...(petit?[]:[{nom:'pigeons',qui:Array.from({length:niv>1?6:4},()=>['pigeon','pigeon']),ok:(x,z,s)=>s.bord<14&&autour(x,z).haut>6,heures:[1,1,1,0]}]),
    {nom:'chien',qui:[['chien-fauve','chien']],ok:(x,z,s)=>s.bord>.5&&s.bord<9,heures:[1,1,1,1]},
    {nom:'chat',qui:[['chat','chat']],ok:(x,z,s)=>s.bord>.8&&autour(x,z).pres<8,heures:[1,1,1,1]},
    ...(niv>1?[{nom:'chien noir',qui:[['chien-noir','chien']],ok:(x,z,s)=>s.bord>.5&&s.bord<9,heures:[1,1,1,1]}]:[])].map(t=>({...t,B:[],la:false,x:0,z:0,attente:0}));
  function installer(t,debut){for(let e=0;e<(t.arrive?30:10);e++){const a=h()*tau,d=t.arrive?entre(4.2,e<15?9:15):entre(debut?7:20,debut?34:62),x=moi.x+Math.sin(a)*d,z=moi.z+Math.cos(a)*d;if(t.arrive?e<27&&!vue(x,z):!debut&&d<55&&vue(x,z))continue;if(!libre(x,z,.4))continue;const s=surf(x,z);if(!t.ok(x,z,{bord:s.bord}))continue;
      if(TROUPES.some(o=>o!==t&&o.la&&Math.hypot(o.x-x,o.z-z)<(t.arrive?5:9)))continue;const P=[[x,z]];for(let k=1;k<60&&P.length<t.B.length;k++){const w=k*2.39996,r=(t.serre||.75)*Math.sqrt(k),px=x+Math.sin(w)*r,pz=z+Math.cos(w)*r;if(P.every(q=>Math.hypot(q[0]-px,q[1]-pz)>(t.serre||.75)*.9)&&voie(x,z,px,pz,.2))P.push([px,pz])}
      if(P.length<t.B.length)continue;if(t.arrive&&!debut)return venir(t,x,z,P);t.x=x;t.z=z;t.la=true;t.B.forEach((b,i)=>{b.x=P[i][0];b.z=P[i][1];b.y=solM(b.x,b.z);b.cap=h()*tau;b.la=true;b.sol=true;b.etat='pause';b.t=entre(.5,5);b.v=0;b.tang=b.roul=0;const L=GENRES[b.genre].repos;b.jouer(L[Math.floor(h()*L.length)],0)});return true}return false}
  // les oiseaux tranquilles arrivent en vol, d'un toit ou du ciel, hors de la vue, et se posent là où il n'y a personne
  function venir(t,x,z,P){const de=t.la;let w=cap+Math.PI+entre(-1.1,1.1);const ax=moi.x+Math.sin(w)*24,az=moi.z+Math.cos(w)*24,ay=Math.max(solCiel(ax,az)+5,solM(x,z)+9);t.x=x;t.z=z;t.la=true;t.poses=0;
    t.B.forEach((b,i)=>{if(!de||!b.la){b.x=ax+entre(-1.5,1.5);b.z=az+entre(-1.5,1.5);b.y=ay+entre(0,1.5);b.cap=Math.atan2(x-ax,z-az)}b.la=true;b.etat='perche';b.sol=false;b.alarme=null;const S={x:P[i][0],z:P[i][1],y:solM(P[i][0],P[i][1])},A={x:b.x,y:b.y,z:b.z};if(arc(A,S)===null&&!de){b.terre=null;cacher(b);return}b.patience=de?i*.25+h()*.4:0;b.terre=S;if(!de)envolTerre(b)});return true}
  function envolTerre(b){envol(b,b.terre,8);b.vol.terre=true;b.terre=null}
  function retirer(t){t.la=false;t.attente=entre(1,4);t.poses=0;t.B.forEach(b=>{b.terre=null;cacher(b)})}
  function danger(b,K){let m=null,dm=1e9;const voir=(x,z,r)=>{const d=Math.hypot(x-b.x,z-b.z);if(d<r&&d<dm){dm=d;m={x,z,d}}};if(EN.pied)voir(moi.x,moi.z,K.peur);if(EN.engin)voir(EN.engin.x,EN.engin.z,4+Math.abs(EN.engin.v||0)*1.1);for(const p of personnes())voir(p.x,p.z,K.gens||Math.min(1.15,K.peur));return m}
  const autre=(b,x,z,r)=>{for(const t of TROUPES)if(t.la)for(const o of t.B)if(o!==b&&o.la&&o.sol&&Math.hypot(o.x-x,o.z-z)<r)return true;return false};
  function marcher(b,K,dt){const dx=b.but.x-b.x,dz=b.but.z-b.z,d=Math.hypot(dx,dz);if(d<.12)return false;const ec=tourner(b,Math.atan2(dx,dz),dt,b.etat==='fuit'?7:3.2),vv=(b.etat==='fuit'?K.fuite:K.v)*(ec>.9?.25:1);b.v+=(vv-b.v)*Math.min(1,dt*5);
    let f=1;b.bond=0;if(K.saute){b.pas=((b.pas||0)+dt/K.saute)%1;const u=(b.pas-.22)/.5;f=u>0&&u<1?2:0;b.bond=f?.16*u*(1-u):0}
    const x=b.x+Math.sin(b.cap)*b.v*f*dt,z=b.z+Math.cos(b.cap)*b.v*f*dt;if(!libre(x,z,K.r)||autre(b,x,z,K.r*1.7)&&!autre(b,b.x,b.z,K.r*1.7))return false;b.x=x;b.z=z;if(K.saute)b.jouer('saut',.06);else b.S.marcher(Math.max(.1,b.v));return true}
  function fuir(b,K,m){const a0=Math.atan2(b.x-m.x,b.z-m.z);for(const e of[0,.5,-.5,1,-1,1.5,-1.5,2.1,-2.1])for(const d of[4,2.2,1.1]){const x=b.x+Math.sin(a0+e)*d,z=b.z+Math.cos(a0+e)*d;if(voie(b.x,b.z,x,z,K.r)){b.but={x,z};b.etat='fuit';b.t=5;return true}}return false}
  // l'envol : une courbe au-dessus des toits, jusqu'à un perchoir
  // hauteur de la courbe qui passe au-dessus de tout ce qu'il y a dessous ; null si aucune ne convient
  function arc(A,P){const d=Math.hypot(P.x-A.x,P.z-A.z),n=Math.max(12,Math.ceil(d/.3));let haut=1.2+d*.1;for(let i=1;i<n;i++){const u=i/n,x=A.x+(P.x-A.x)*u,z=A.z+(P.z-A.z)*u,f=4*u*(1-u),m=Math.min(1,d*Math.min(u,1-u)*.5),y=A.y+(P.y-A.y)*u,s=Math.max(toit(x,z),solM(x,z))+m;if(y+haut*f<s)haut=(s-y)/f;if(haut>24)return null}return haut}
  function perchoir(x0,z0,a,b,de,bas=0){for(let e=0;e<16;e++){const w=h()*tau,d=entre(a,b),x=x0+Math.sin(w)*d,z=z0+Math.cos(w)*d,y=toit(x,z);if(y<0||y-solM(x,z)>16)continue;if([[.3,0],[-.3,0],[0,.3],[0,-.3]].some(([u,v])=>Math.abs(toit(x+u,z+v)-y)>.3))continue;const P={x,z,y:y-bas};if(de&&arc(de,P)===null)continue;return P}return null}
  function envol(b,P,v){const A={x:b.x,y:b.y,z:b.z},d=Math.hypot(P.x-A.x,P.z-A.z),haut=arc(A,P)??24;
    b.vol={A,P,haut,D:Math.max(1.2,(d+haut)/v),t:0};b.etat='vol';b.sol=false;b.jouer('battement',.12)}
  function voler(b,dt){const V=b.vol;V.t+=dt;const p=clamp(V.t/V.D,0,1),u=p*p*(3-2*p)*.45+p*.55,x=V.A.x+(V.P.x-V.A.x)*u,z=V.A.z+(V.P.z-V.A.z)*u,y=V.A.y+(V.P.y-V.A.y)*u+V.haut*4*u*(1-u),dx=x-b.x,dz=z-b.z,dy=y-b.y,l=Math.hypot(dx,dz);if(l>1e-4){tourner(b,Math.atan2(dx,dz),dt,7);const t=clamp(-Math.atan2(dy,l),-.7,.6);b.tang+=(t-b.tang)*Math.min(1,dt*5)}b.x=x;b.y=y;b.z=z;if(p>=1){b.vol=null;b.tang=0;b.y=V.P.y;return true}return false}
  function bete(b,t,dt){const K=GENRES[b.genre];if(b.etat==='vol'){const terre=b.vol.terre;b.bond=0;if(voler(b,dt)){if(terre){b.etat='pause';b.sol=true;b.roul=0;b.t=entre(.4,2);b.jouer('picorer',.2)}else{b.etat='perche';b.jouer('debout',.2)}}return}if(b.etat==='perche'){if(b.terre&&(b.patience-=dt)<0)envolTerre(b);return}
    b.t-=dt;b.guet=(b.guet||0)-dt;if(b.guet<0&&b.etat!=='fuit'){b.guet=.12+h()*.08;const m=danger(b,K);if(m){if(K.vole){const P=perchoir(b.x,b.z,14,42,b);if(P){envol(b,P,8);for(const o of t.B)if(o!==b&&o.etat!=='vol'&&o.etat!=='perche')o.t=Math.min(o.t,0),o.alarme=.1+h()*.5;return}}fuir(b,K,m)}}
    if(b.alarme!=null&&(b.alarme-=dt)<0){b.alarme=null;const P=perchoir(b.x,b.z,14,42,b);if(P){envol(b,P,8);return}}
    if(b.etat==='va'||b.etat==='fuit'){if(b.t<0||!marcher(b,K,dt)){b.etat='pause';b.v=0;b.bond=0;b.t=entre(...K.duree);b.jouer(K.repos[Math.floor(h()*K.repos.length)],.3)}}
    else if(b.t<0){b.t=1;for(let e=0;e<5;e++){const a=h()*tau,d=entre(K.saute?.25:.6,b.genre==='chien'?9:K.saute?1.4:3),x=b.x+Math.sin(a)*d,z=b.z+Math.cos(a)*d;if(Math.hypot(x-t.x,z-t.z)<K.rayon&&!autre(b,x,z,K.saute?.25:.6)&&voie(b.x,b.z,x,z,K.r)){b.but={x,z};b.etat='va';b.t=d/K.v*1.6+2;break}}if(b.etat==='pause'){b.t=entre(...K.duree);b.jouer(K.repos[Math.floor(h()*K.repos.length)],.4)}}
    const y=solM(b.x,b.z);b.y+=(y-b.y)*Math.min(1,dt*14);if(Math.abs(y-b.y)>.25)b.y=y;const L=b.taille*.35,p=Math.atan2(solM(b.x-Math.sin(b.cap)*L,b.z-Math.cos(b.cap)*L)-solM(b.x+Math.sin(b.cap)*L,b.z+Math.cos(b.cap)*L),2*L);b.tang+=(clamp(p,-.35,.35)-b.tang)*Math.min(1,dt*6)}
  // ---------- les merles, d'un toit à l'autre
  const MERLES=[],NM=[2,4,7][niv];
  function merle(b,dt){if(b.etat==='vol'){if(voler(b,dt)){b.etat='pause';b.t=entre(6,30);b.y=b.vise.y;b.jouer('pose',.15)}return}
    b.t-=dt;const d=Math.hypot(b.x-moi.x,b.z-moi.z,(b.y-EN.y)*.6),peur=EN.pied&&d<4;if(b.t<0||peur||d>70){const P=perchoir(moi.x,moi.z,9,46,d>LOIN?null:b,b.bas);if(!P){b.t=2;return}b.vise=P;if(d>LOIN){b.x=P.x;b.z=P.z;b.y=P.y;b.t=entre(5,25);return}envol(b,P,7.5)}}
  // ---------- les paille-en-queue, au-dessus du rivage et des falaises
  const PAILLES=[],NP=[1,2,3][niv];let cote=null,cx=1e9,cz=1e9,tC=0;
  // la mer : l'eau de la carte de l'île, sauf sous la ville détaillée, où cette carte est creusée
  const mer=(X,Z)=>ile.hMesh(X,Z)<=0&&(!ville.dans(X,Z)||ville.sol(X,Z)<=.0008);
  function rivage(){let m=null,d0=1e9;for(let a=0;a<24;a++)for(let r=.05;r<1;r+=.05){if(r>=d0)break;if(mer(E.x+Math.sin(a*.2618)*r,E.z+Math.cos(a*.2618)*r)){d0=r;m={x:moi.x+Math.sin(a*.2618)*r*1000,z:moi.z+Math.cos(a*.2618)*r*1000};break}}return m}
  function hautSol(x,z){const X=kx(x),Z=kz(z);return Math.max(0,ile.hMesh(X,Z)*1000,ville.dans(X,Z)?solM(x,z):0,toit(x,z))}
  function paille(b,dt){const o=b.o;o.a+=dt*o.sens*(o.libre?8:11)/o.r;const r=o.r*(1+.22*Math.sin(o.a*2.3+o.k)),x=o.x+Math.sin(o.a)*r,z=o.z+Math.cos(o.a)*r*.72;if((o.t-=dt)<0){o.t=.35;{const l=Math.hypot(x-b.x,z-b.z)||1;o.sol=0;for(const q of[0,8,18,30])o.sol=Math.max(o.sol,hautSol(x+(x-b.x)/l*q,z+(z-b.z)/l*q))}}const y=Math.max(o.y+(o.libre?1.2:7)*Math.sin(o.a*1.7+o.k),o.sol+(o.libre||12));const dx=x-b.x,dz=z-b.z,l=Math.hypot(dx,dz);if(l>1e-4)b.cap=Math.atan2(dx,dz);b.y+=(y-b.y)*Math.min(1,dt*.7);if(b.y<o.sol+(o.libre?2.5:6))b.y+=(o.sol+(o.libre?2.5:6)-b.y)*Math.min(1,dt*4);b.roul+=(-o.sens*.32-b.roul)*Math.min(1,dt);b.x=x;b.z=z;const p=Math.sin(o.a*3.1+o.k)>.45?'plane':'battement';b.jouer(p,.5)}
  function placerPailles(){cote=rivage();cx=moi.x;cz=moi.z;PAILLES.forEach((b,i)=>{if(!cote){b.o=null;cacher(b);return}const r=entre(38,80),k=i*2.39996+h();b.o={x:cote.x+Math.sin(k)*r*.6,z:cote.z+Math.cos(k)*r*.6,y:entre(20,42),r,a:h()*tau,k:h()*9,sens:i%2?1:-1,t:0,sol:0};b.x=b.o.x;b.z=b.o.z;b.y=b.o.y+30;b.la=true})}
  // d'autres tournent bas au-dessus des maisons ; leur cercle suit doucement la personne qui joue (30 déc. 2026)
  const TOITS=[],NT=[1,2,3][niv];
  function maisons(b,dt,i){const w=i*2.39996,loin=!b.o||Math.hypot(b.o.x-moi.x,b.o.z-moi.z)>130;if(loin){const c=cap+Math.PI+(i-1)*.7;b.o={x:moi.x+Math.sin(c)*30,z:moi.z+Math.cos(c)*30,y:0,r:entre(9,15),a:c,k:h()*9,sens:i%2?1:-1,t:0,sol:0,libre:3.5};b.x=b.o.x;b.z=b.o.z;b.y=solCiel(b.x,b.z)+entre(10,16)}
    const o=b.o,vx=moi.x+Math.sin(cap)*24+Math.sin(w)*7,vz=moi.z+Math.cos(cap)*24+Math.cos(w)*7,k=Math.min(1,dt*.3);o.x+=(vx-o.x)*k;o.z+=(vz-o.z)*k;o.y=solM(moi.x,moi.z)+7+i*2.2;paille(b,dt)}
  // ---------- les papillons, dans l'herbe et les jardins
  const PAPILLONS=[],NB=[2,4,6][niv];
  function papillon(b,dt){b.t-=dt;if(!b.but||b.t<0||Math.hypot(b.x-moi.x,b.z-moi.z)>24){const loin=!b.but||Math.hypot(b.x-moi.x,b.z-moi.z)>24;b.t=entre(1,2.6);for(let e=0;e<4;e++){const a=h()*tau,d=loin?entre(4,17):entre(.8,2.6),x=(loin?moi.x:b.x)+Math.sin(a)*d,z=(loin?moi.z:b.z)+Math.cos(a)*d;if(!libre(x,z,.3)||loin&&PARC.mou(kx(x),kz(z))<.3||!loin&&!voie(b.x,b.z,x,z,.2))continue;b.but={x,z,h:entre(.35,1.5)};if(loin){b.x=x;b.z=z;b.y=solM(x,z)+b.but.h}b.la=true;break}if(loin&&!b.la)return}
    if(!b.but)return;const dx=b.but.x-b.x,dz=b.but.z-b.z,d=Math.hypot(dx,dz);if(d>.05){tourner(b,Math.atan2(dx,dz)+Math.sin(EN.T*5+b.k)*.6,dt,6);const v=Math.min(d,1.1);b.x+=dx/d*v*dt;b.z+=dz/d*v*dt}b.y+=(solM(b.x,b.z)+b.but.h+.13*Math.sin(EN.T*7.3+b.k)-b.y)*Math.min(1,dt*4)}
  // ---------- le ciel : des oiseaux qui traversent la vue, en vol comme à pied, partout sur l'île (30 déc. 2026)
  // Avant, un paille-en-queue tournait autour d'un seul point du rivage et rien ne se voyait en vol. Un vol entre par le côté de l'image, passe devant et ressort ; il ne naît ni ne disparaît jamais sous les yeux.
  const VOLS=[{id:'paille-en-queue',n:[1,2,2][niv],taille:1,v:9,d:[11,20],ecart:3.2,B:[],t:1,la:false},{id:'pigeon',n:[2,3,5][niv],taille:.62,v:9.5,d:[9,16],ecart:1.5,ville:true,B:[],t:4,la:false},...(niv?[{id:'paille-en-queue',n:1,taille:1,v:8,d:[18,30],ecart:3,B:[],t:9,la:false}]:[])];
  const dirV=new T.Vector3(),oeil={x:0,y:0,z:0},alle={x:0,z:0,px:null,pz:0};
  const solCiel=(x,z)=>{const X=kx(x),Z=kz(z),m=ile.hMesh(X,Z)*1000;return ville.dans(X,Z)?Math.max(0,m,solM(x,z),toit(x,z)):Math.max(0,m)};
  function degage(x,y,z){for(let i=1;i<7;i++){const u=i/7;if(solCiel(oeil.x+(x-oeil.x)*u,oeil.z+(z-oeil.z)*u)>oeil.y+(y-oeil.y)*u-.4)return false}return true}
  function lancer(o){const l=Math.hypot(dirV.x,dirV.z);if(l<.25)return false;const fx=dirV.x/l,fz=dirV.z/l,demi=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect);
    for(let e=0;e<12;e++){const c=h()<.5?-1:1,D=entre(...o.d)*(1-e*.03),haut=Math.tan(cam.fov*Math.PI/360)*D,larg=Math.tan(demi)*D+o.ecart*o.n+2;
      const px=oeil.x+fx*D,pz=oeil.z+fz*D,py=Math.max(e<8?oeil.y+D*entre(.09,.23+e*.03):oeil.y+dirV.y/l*D+haut*entre(.1,.8),solCiel(px,pz)+5);   // devant le ciel et les montagnes ; plus bas seulement si l'on regarde vers le sol
      if(py-oeil.y-dirV.y/l*D>haut*.9||!degage(px,py,pz))continue;
      const T0=larg/o.v,x=px-fz*c*larg,z=pz+fx*c*larg;o.x=x;o.z=z;o.y=Math.max(py-entre(-1,2),solCiel(x,z)+5);o.vx=fz*c*o.v;o.vz=-fx*c*o.v;o.vise=py;o.tour=entre(-.05,.05);o.age=0;o.dur=T0*2+3;o.sol=solCiel(x,z);o.la=true;
      o.B.forEach((b,i)=>{b.la=true;b.k=i*2.4+h();b.cap=Math.atan2(o.vx,o.vz);b.x=x;b.z=z;b.y=o.y;b.roul=0;b.tang=0});return true}return false}
  function ciel(o,dt){o.age+=dt;const c=Math.cos(o.tour*dt),s=Math.sin(o.tour*dt),vx=o.vx*c-o.vz*s;o.vz=o.vx*s+o.vz*c;o.vx=vx;
    const wx=o.vx+alle.x*.92,wz=o.vz+alle.z*.92,w=Math.hypot(wx,wz)||1;o.x+=wx*dt;o.z+=wz*dt;const q=Math.max(solCiel(o.x,o.z),solCiel(o.x+wx/w*14,o.z+wz/w*14));o.sol+=(q-o.sol)*Math.min(1,dt*(q>o.sol?5:.8));
    // il suit la hauteur de qui vole, reste au-dessus des toits et du relief
    {const ex=o.x-oeil.x,ez=o.z-oeil.z,l=Math.hypot(ex,ez)||1;if(l<10&&Math.abs(o.y-oeil.y)<8){o.x+=ex/l*(10-l)*Math.min(1,dt*3);o.z+=ez/l*(10-l)*Math.min(1,dt*3)}}
    const y=Math.max(o.vise+=(alle.dy||0)*.9,o.sol+4.5);o.y+=(y-o.y)*Math.min(1,dt*1.6);const cap0=Math.atan2(wx,wz);let vus=0;
    o.B.forEach((b,i)=>{const r=i?o.ecart*Math.sqrt(i):0,a=cap0+Math.PI+(i%2?1:-1)*.75,x=o.x+Math.sin(a)*r+.5*Math.sin(TT*.7+b.k),z=o.z+Math.cos(a)*r+.5*Math.cos(TT*.6+b.k);b.x=x;b.z=z;b.y=Math.max(o.y+.5*Math.sin(TT*.9+b.k)+(i%3-1)*.5,solCiel(x,z)+2);
      tourner(b,cap0,dt,2.5);b.roul+=(-clamp(o.tour*4,-.35,.35)-b.roul)*Math.min(1,dt*2);b.jouer(o.id==='pigeon'||Math.sin(TT*.8+b.k)<.35?'battement':'plane',.4);poser(b,dt);Sp.radius=.004;if(Fr.intersectsSphere(Sp))vus++});
    if(!vus&&(o.age>o.dur||Math.hypot(o.x-oeil.x,o.z-oeil.z)>70||o.age>3&&o.vx*(o.x-oeil.x)+o.vz*(o.z-oeil.z)>0)){o.la=false;o.t=entre(1.5,6);o.B.forEach(cacher)}}
  function cieux(dt,ok){if(!ok){for(const o of VOLS)if(o.la||o.B.some(b=>b.la)){o.la=false;o.t=1;o.B.forEach(cacher)}return}
    for(const o of VOLS){if(!o.B.length)continue;if(o.la)ciel(o,dt);else if((o.t-=dt)<0&&!(o.ville&&!ville.dans(E.x,E.z))){if(!lancer(o))o.t=.6}}}
  // ---------- l'arrivée, une bête à la fois pendant qu'on joue
  const attendre=ms=>new Promise(r=>setTimeout(r,ms));let vite=false;
  async function peupler(){const suite=[];for(const o of VOLS)suite.push(async()=>{const B=[];for(let i=0;i<o.n;i++){B.push(await naitre(o.id,{niveau:petit?'loin':'moyen',geste:'battement',taille:o.taille}));if(!vite)await attendre(120)}o.B=B});
    for(let i=0;i<NP;i++)suite.push(async()=>{const b=await naitre('paille-en-queue',{niveau:petit?'loin':'moyen',geste:'battement',taille:1});b.o=null;PAILLES.push(b);cx=1e9});
    for(let i=0;i<NT;i++)suite.push(async()=>{const b=await naitre('paille-en-queue',{niveau:petit?'loin':'moyen',geste:'battement',taille:1});b.o=null;TOITS.push(b)});
    for(let i=0;i<NM;i++)suite.push(async()=>{const b=await naitre('merle-maurice',{geste:'pose',taille:.3,pieds:true});b.etat='pause';b.t=0;b.x=1e6;MERLES.push(b)});
    for(const t of TROUPES)suite.push(async()=>{const B=[];for(const[id,genre]of t.qui){const b=await naitre(id,{niveau:petit?'loin':'moyen',geste:genre==='chat'?'assis':'debout',taille:genre==='chien'?.9:genre==='chat'?.6:genre==='moineau'?.24:.5,sol:true});b.genre=genre;const gr=GENRES[genre].grand;if(gr){b.corps.scale.setScalar(gr);b.taille*=gr;for(const n in b.hauts)b.hauts[n]*=gr;b.dh*=gr}B.push(b);if(!vite)await attendre(120)}t.B=B});
    for(let i=0;i<NB;i++)suite.push(async()=>{const b=await naitre(['papillon-pature','eurema','monarque-africain'][i%3],{taille:.1});b.k=h()*9;PAPILLONS.push(b)});
    for(const f of suite){if(fin)return;try{await f()}catch(e){st.erreurs++;console.warn('animaux',e)}if(!vite)await attendre(petit?400:200)}st.pret=true}
  let actif=false,depuis=0,tT=0,TT=0;
  function maj(dt,o){const t0=performance.now();TT+=dt;moi.x=mx(E.x);moi.z=mz(E.z);cap=o.cap;hi=o.hi;temps=o.temps;pluie=o.pluie;const H=(E.y-o.sol)*1000,ici=ville.dans(E.x,E.z)&&o.montrer&&!fin&&temps<4,bas=ici&&H<140;EN={pied:o.pied&&H<4,engin:o.engin,y:E.y*1000,T:TT};
    if(hi!==maj.hi){maj.hi=hi;for(const t of TROUPES)if(t.la&&!t.heures[hi])retirer(t)}
    {const X=cam.position;cam.getWorldDirection(dirV);const ny=X.y*1000;alle.dy=alle.px===null||Math.abs(ny-oeil.y)>20?0:ny-oeil.y;oeil.x=mx(X.x);oeil.y=ny;oeil.z=mz(X.z);if(alle.px!==null&&dt>0){const ax=(moi.x-alle.px)/dt,az=(moi.z-alle.pz)/dt,k=Math.min(1,dt*3);if(Math.hypot(ax,az)<120){alle.x+=(ax-alle.x)*k;alle.z+=(az-alle.z)*k}else{alle.x=alle.z=0;for(const o of VOLS)if(o.la){o.la=false;o.t=.5;o.B.forEach(cacher)}}}alle.px=moi.x;alle.pz=moi.z}
    M4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);Fr.setFromProjectionMatrix(M4);const auCiel=o.montrer&&!fin&&hi<3&&temps<3&&pluie<=.6;cieux(dt,auCiel);
    G.visible=ici||auCiel;if(!ici){if(actif){actif=false;for(const t of TROUPES)if(t.la)retirer(t);for(const b of[...MERLES,...PAPILLONS,...PAILLES,...TOITS])cacher(b);for(const b of TOITS)b.o=null;cx=1e9;for(const b of PAPILLONS)b.but=null}st.ms=performance.now()-t0;return}
    if(!actif||Math.hypot(moi.x-(maj.x??1e9),moi.z-(maj.z??1e9))>60){actif=true;depuis=0}maj.x=moi.x;maj.z=moi.z;depuis+=dt;
    if((tT-=dt)<0){tT=.25;for(const t of TROUPES){if(t.B.length<t.qui.length)continue;const jour=t.heures[hi]&&!((temps>=3||pluie>.6)&&GENRES[t.qui[0][1]].vole);if(t.la){const d=Math.hypot(t.x-moi.x,t.z-moi.z),tousPartis=t.B.every(b=>b.etat==='perche');if(d>LOIN||!bas||(!jour||tousPartis&&d>25&&!t.arrive)&&!vue(t.x,t.z))retirer(t);else if(t.arrive&&jour){if(!tousPartis&&d<22&&(d<4||vue(t.x,t.z)))t.poses=0;else if((t.poses+=.25)>(tousPartis?5:3)&&!t.B.some(b=>b.terre||b.etat==='vol')){t.poses=1;installer(t,false)}}}else if(jour&&bas&&(t.attente-=.25)<0){if(!installer(t,depuis<3))t.attente=entre(.8,2);break}}
      if(PAILLES.length&&Math.hypot(moi.x-cx,moi.z-cz)>450)placerPailles()}
    for(const t of TROUPES)if(t.la)for(const b of t.B)if(b.la){bete(b,t,dt);poser(b,dt)}
    const jour=hi<3,oiseaux=jour&&temps<3;for(const b of MERLES){if(!oiseaux||!bas){if(b.la)cacher(b);continue}if(!b.la){b.la=true;b.x=1e6;b.t=0;b.etat='pause';b.vol=null}merle(b,dt);if(b.x<1e5)poser(b,dt)}
    for(const b of PAILLES){if(!b.o||!cote)continue;if(!oiseaux||pluie>.6){if(b.la)cacher(b);continue}b.la=true;paille(b,dt);poser(b,dt)}
    TOITS.forEach((b,i)=>{if(!oiseaux||pluie>.6||!bas){if(b.la)cacher(b);b.o=null;return}b.la=true;maisons(b,dt,i);poser(b,dt)});
    for(const b of PAPILLONS){if(hi>1||pluie>.05||temps>=3||!bas||H>25){if(b.la){cacher(b);b.but=null}continue}papillon(b,dt);if(b.la)poser(b,dt)}
    st.ms=performance.now()-t0}
  const bute=(X,Z)=>{if(!actif)return false;const x=mx(X),z=mz(Z);for(const t of TROUPES)if(t.la)for(const b of t.B)if(b.la&&b.sol){const d=Math.hypot(b.x-x,b.z-z);if(d<GENRES[b.genre].r+.12&&d<Math.hypot(b.x-moi.x,b.z-moi.z)-1e-6)return true}return false};
  // un véhicule conduit s'arrête devant elles, comme devant les passants
  const devant=(x,z,r,D)=>{if(actif)for(const t of TROUPES)if(t.la)for(const b of t.B)if(b.la&&b.sol&&Math.hypot(b.x-x,b.z-z)<r)D.push({x:b.x,z:b.z,r:GENRES[b.genre].r,haut:b.y+.5});return D};
  const toutes=()=>[...TROUPES.flatMap(t=>t.la?t.B:[]),...MERLES,...PAILLES,...TOITS,...VOLS.flatMap(o=>o.B),...PAPILLONS].filter(b=>b.la&&b.x<1e5);
  peupler();
  return{maj,bute,devant,toutes,TROUPES,MERLES,PAILLES,TOITS,VOLS,PAPILLONS,G,st,libre,surf,toit,plusBas,GENRES,tout:async()=>{vite=true;while(!st.pret&&!fin)await attendre(50)},etat:()=>({actif,crees:st.crees,erreurs:st.erreurs,troupes:TROUPES.filter(t=>t.la).map(t=>t.nom),n:toutes().length,ms:+st.ms.toFixed(2)}),liberer(){fin=true;sc.remove(G)}}
}
