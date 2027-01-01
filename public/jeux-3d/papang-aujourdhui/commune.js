// Une commune entière de La Réunion aujourd'hui, bâtie avec les MÊMES constructeurs que Saint-Denis (28 décembre 2026, demande de KWélafé : Sainte-Rose).
// Fichier FABRIQUÉ par outils/papang-aujourdhui/ranger_commune.cjs : ce gabarit (outils/papang-aujourdhui/commune/gabarit.js) reçoit les morceaux de ville.js
// (façades, toits relevés, rues, ponts, lampadaires, dalles). Ne pas le modifier à la main : corriger ville.js ou le gabarit, puis relancer l'outil.
// Données : donnees/communes/<id>/ (IGN, Licence Ouverte 2.0), fabriquées par la chaîne de Saint-Denis avec PAPANG_COMMUNE=<id>.
import{cases,colonnes,surfaceProfil}from'./cases.js';
import {reduire} from './memoire.js';
import * as T from 'three';
import{tout,copie,sphere,grand}from'./tranches.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creerFlore} from './flore.js';
import {PORTEE,PORTEE_ARBRES} from './horizon.js';
import {creerBords} from './clotures.js';
import {creerSignalisation} from './signalisation.js';
import {creerKit} from './kit.js';
import {ACTIF as GARDE,indexer,ecarter,rogner,autourDesMaisons,carrefours} from './gardes.js';
import {croiser,percer,trous,interieur} from './passages.js';
import {asseoir,piedMur,coder} from './assise.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {octets,paquet} from './lib/octets.js';
import{defiltrer}from'./lib/defiltrer.js';
import {dresser} from './chaussees.js';import {allonger,creerTabliers} from './tabliers.js';import {lireSouterrains,creerSouterrains} from './souterrains.js';import {lireRalentisseurs,poserRalentisseurs,creerCanaux,matiereCanal} from './ralentisseurs.js';
const RUES26=typeof location==='undefined'||!/[?&]rues26=0/.test(location.search); // ?rues26=0 : les rues d'avant le contrôle du 26 déc. 2026, pour comparer
const CH29=typeof location==='undefined'||!/[?&]chaussees29=0/.test(location.search); // ?chaussees29=0 : les rues, ponts et tunnels d'avant le 29 déc. 2026
const CM5=5e-5, clamp=(v,a,b)=>v<a?a:v>b?b:v, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
// ---------- palettes de façades : repères inventés, les données ne disent pas la couleur des murs
const MURS=['#f4f1e8','#f7ecd2','#f3dfae','#e9d3b4','#dfe7ea','#cfe0e6','#f2d6c6','#e8c9a0','#ece7dc','#d9d7d0','#f6e6a8','#cfdcc4'].map(c=>{const k=new T.Color(c).convertLinearToSRGB();const q=new T.Color(c);return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]});

const colorer=(g,r,v,b)=>{const n=g.attributes.position.count,k=new Float32Array(n*3);for(let i=0;i<n;i++)k.set([r,v,b],i*3);g.setAttribute('color',new T.BufferAttribute(k,3));g.deleteAttribute('uv');return g};

export async function creerCommune({id,ville,pc=false,ren,sc,ile,petit,tablette,sports=null,racine}){
  const {U,air,sols:SOLP,mBat,mRue,mPont,mMod,mFine,mSol,MOD:MODV,bru,aniso,tx}=ville.outils,base=racine+'communes/'+id+'/',commun=racine,autre={centre:[1e9,1e9,0],centres:[]},NU=false,NO_=false,CAN=null,creuserPlans=()=>{},dansMon=()=>false,progres=()=>{},charge=new T.TextureLoader();
  // relevés que seule Saint-Denis a pour l'instant (gare, rues des Hauts, lampadaires lus sur des photos) : absents ici, on ne les demande pas
  const RIEN=/(voie|rues-hauts|sol-delume|lampadaires)\.json$/,fetch=u=>{const m=RIEN.exec(u);return m?Promise.resolve({ok:false,json:()=>m[1]==='lampadaires'?Promise.resolve({lampes:[],axe:[]}):Promise.reject(new Error('sans objet'))}):window.fetch(u)};
  // les deux bouts d'un pont modelé (pont suspendu) : le chemin y arrive au niveau du plancher, sans marche
  const routes={surVille(x,z){for(const m of PLM.poses)if(m.pont){const c=Math.cos(m.r),s=Math.sin(m.r),[a,b,l]=m.pont,u=(x-m.x)*1000,w=(z-m.z)*1000,t=u*s+w*c;if(Math.abs(u*c-w*s)>l+1||!(t>a-2&&t<a+5||t<b+2&&t>b-5))continue;return(m.y-Math.max(b,Math.min(a,t))*Math.sin(m.rx||0))/1000}return null}};
  // ce que Saint-Denis seule possède : relevés de routes, téléphérique, gare, terrasse de la cathédrale, front de mer, Jardin de l'État
  const TFIN=null,PORT=null,tele=null,gare=null,cache=()=>false,PERRON=[],TERR={mx:1e6,mz:1e6},MONU=[],solFM=()=>-1,solJE=()=>0,TRO=null,TROM=null,OUV=null,MONUM=[],JE={voir(){}},MOD={...MODV};let POSE=false;
  const K=ile.K, V=await (await fetch(base+'ville.json')).json(), C=V.cadre, {X0,Z0,X1,Z1,NI,NJ}=C;
  const PH=autre&&autre.photos||'webp'; // photos du sol : avif à Saint-Leu
  progres(.35,'Relief de la ville');
  const VX=NI*16+1,VZ=NJ*16+1,FH=new Float32Array(VX*VZ),MER=new Uint8Array(VX*VZ);
  {const r=await octets(base+'relief.png');for(let i=0;i<r.n;i++){FH[i]=(r.p[i*4]*256+r.p[i*4+1])*2e-5;MER[i]=r.p[i*4+2]}}
  /* la côte : le fichier classe « terre » une bande d'eau à hauteur zéro, large de 100 à 200 m. Tout ce qui est à moins de 30 cm et touche la mer redevient la mer, puis le bord est adouci */
  {const pile=[],vu=new Uint8Array(VX*VZ);for(let i=0;i<VX*VZ;i++)if(MER[i]===0){vu[i]=1;pile.push(i)}
    while(pile.length){const k=pile.pop(),x=k%VX;for(const v of[x>0?k-1:-1,x<VX-1?k+1:-1,k-VX,k+VX]){if(v<0||v>=VX*VZ||vu[v]||FH[v]>.0003)continue;vu[v]=1;MER[v]=0;pile.push(v)}}
    const bord=[];for(let j=1;j<VZ-1;j++)for(let i=1;i<VX-1;i++){const k=j*VX+i;let s=0;for(let b=-VX;b<=VX;b+=VX)s+=MER[k+b-1]+MER[k+b]+MER[k+b+1];if(s>0&&s<2295)bord.push(k,Math.round(s/9))}
    for(let q=0;q<bord.length;q+=2)MER[bord[q]]=bord[q+1]}
  const PX=(X1-X0)/(VX-1),PZ=(Z1-Z0)/(VZ-1);if(autre&&autre.plans)creuserPlans(autre.plans,{FH,VX,VZ,X0,Z0,PX,PZ});
  function solNu(x,z){const a=clamp((x-X0)/PX,0,VX-1.001),b=clamp((z-Z0)/PZ,0,VZ-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*VX+i,ha=FH[k],hd=FH[k+1],hb=FH[k+VX],hc=FH[k+VX+1];return u+v<=1?ha+u*(hd-ha)+v*(hb-ha):hc+(1-u)*(hb-hc)+(1-v)*(hd-hc)}
  let CHA=null,TUN=null;const SOLS=[],PAS=[];
  function solRue(x,z){const c=CHA.surface(x,z);return c<0?-1:TUN&&TUN.tranchee(x,z)?c:Math.max(c,solNu(x,z))}
  function sol(x,z){const c=CHA?solRue(x,z):-1;let h=c>=0?c:solNu(x,z);for(const f of SOLS)if(c<0||!f.route)h=Math.max(h,f(x,z));return h}
  const terreA=(x,z)=>MER[clamp(Math.round((z-Z0)/PZ),0,VZ-1)*VX+clamp(Math.round((x-X0)/PX),0,VX-1)];
  const DX=NI/8,DZ=NJ/8,LX=(X1-X0)/DX,LZ=(Z1-Z0)/DZ,ABS=new Set();
  const ensemble=await new Promise((r,non)=>{const t=charge.load(base+'ensemble.webp',()=>r(t),undefined,non);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.flipY=false}),carteIm=ensemble.image;ensemble.userData.largeur=DX*LX*1000;
  if(petit||tablette)await reduire(ensemble,.5);
  const RELF=(!NU||autre.relief)&&new URLSearchParams(location.search).get('relieffin')!=='0'?await fetch(base+'sol-delume.json').then(r=>r.ok?r.json():null).catch(()=>null):null;
  const aRelief=c=>RELF&&RELF.dalles[c]&&RELF.dalles[c].relief||null;
  /* une image par bloc de 4 × 2 dalles ; partagée par les dalles proches, rendue quand plus aucune ne s'en sert */
  const ATL={},prendreRel=b=>{let a=ATL[b];if(!a){const t=new T.Texture();t.colorSpace=T.NoColorSpace;t.anisotropy=aniso;t.flipY=false;a=ATL[b]={t,n:0};
      /* une image par colonne de blocs (c<bi>.webp) : on découpe le bloc, la colonne entière n'est jamais envoyée à la carte graphique */
      let bi=b.split('_')[0],r=(RELF.colonnes&&RELF.colonnes[bi]||[]).indexOf(b);if(r<0&&RELF.colonnes&&RELF.colonnes['s'+bi])r=RELF.colonnes[bi='s'+bi].indexOf(b);
      if(r>=0)fetch(base+'relief-fin/c'+bi+'.'+PH).then(x=>x.blob()).then(createImageBitmap).then(col=>createImageBitmap(col,0,r*1024,2048,1024).then(bm=>{col.close();if(ATL[b]&&ATL[b].t===t){t.image=bm;t.needsUpdate=true}else bm.close()})).catch(()=>{})}a.n++;return a.t},
    rendreRel=b=>{const a=ATL[b];if(a&&--a.n<=0){if(a.t.image&&a.t.image.close)a.t.image.close();a.t.dispose();delete ATL[b]}};
  const IDX={};
  function geoSol(i,j,pas){const n=128/pas,W=n+1,N=W*W+4*W,P=new Float32Array(N*3),Q=new Float32Array(N*3),A=new Float32Array(N),UV=new Float32Array(N*2);let ymin=9,ymax=-9;
    const o=(k,a,b,bas)=>{const gi=i*128+a*pas,gj=j*128+b*pas,g=gj*VX+gi,h=FH[g];P[k*3]=a*pas*PX;P[k*3+1]=h-(bas?.02:0);P[k*3+2]=b*pas*PZ;const l=FH[g-(gi>0?1:0)],r=FH[g+(gi<VX-1?1:0)],u=FH[g-(gj>0?VX:0)],d=FH[g+(gj<VZ-1?VX:0)];let nx=(l-r)/(2*PX),nz=(u-d)/(2*PZ);const L=Math.hypot(nx,1,nz);Q[k*3]=nx/L;Q[k*3+1]=1/L;Q[k*3+2]=nz/L;A[k]=MER[g]/255;UV[k*2]=a/n;UV[k*2+1]=b/n;ymin=Math.min(ymin,h);ymax=Math.max(ymax,h)};
    for(let b=0;b<W;b++)for(let a=0;a<W;a++)o(b*W+a,a,b);
    let k=W*W;for(let a=0;a<W;a++)o(k++,a,0,1);for(let a=0;a<W;a++)o(k++,a,n,1);for(let a=0;a<W;a++)o(k++,0,a,1);for(let a=0;a<W;a++)o(k++,n,a,1);
    if(!IDX[pas]){const I=[];for(let b=0;b<n;b++)for(let a=0;a<n;a++){const p=b*W+a;I.push(p,p+W,p+1,p+W,p+W+1,p+1)}const s=W*W;for(let a=0;a<n;a++){I.push(a,a+1,s+a,s+a,a+1,s+a+1);const f=n*W+a,F=s+W+a;I.push(f,F,f+1,F,F+1,f+1);const g=a*W,G=s+2*W+a;I.push(g,G,g+W,G,G+1,g+W);const h=a*W+n,H=s+3*W+a;I.push(h,h+W,H,H,h+W,H+1)}IDX[pas]=new T.BufferAttribute(new Uint32Array(I),1)}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(Q,3));G.setAttribute('aA',new T.BufferAttribute(A,1));G.setAttribute('uv',new T.BufferAttribute(UV,2));IDX[pas].garde=true;G.setIndex(IDX[pas]); // une seule liste pour toutes les dalles : elle repart sur la carte graphique quand on en jette une

    G.boundingSphere=new T.Sphere(new T.Vector3(LX/2,(ymin+ymax)/2,LZ/2),Math.hypot(LX/2,LZ/2,(ymax-ymin)/2+.02));return G}
  const DB=await paquet(base+'bati.png'),BAT=[];
  {let p=0;for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const n=DB.getUint32(p,true);p+=4;const L=[];for(let k=0;k<n;k++){const f=DB.getUint8(p),b={rk:f&3,leg:!!(f&32),us:DB.getUint8(p+1),h:DB.getUint16(p+2,true)/20,y:DB.getUint16(p+4,true)/20,re:DB.getUint8(p+6)/20,an:DB.getUint8(p+7)/255*Math.PI,c:[DB.getUint8(p+8),DB.getUint8(p+9),DB.getUint8(p+10)],fl:DB.getUint8(p+11),mi:DB.getUint8(p+12),a:[]};p+=13;const nr=(f>>2)&7;
      for(let r=0;r<nr;r++){const m=DB.getUint8(p++),q=new Float32Array(m*2);for(let t=0;t<m*2;t++){q[t]=DB.getInt16(p,true)*.05;p+=2}b.a.push(q)}
      const e=b.a[0];let S=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let t=0,m=e.length/2;t<m;t++){const u=(t+1)%m;S+=e[t*2]*e[u*2+1]-e[u*2]*e[t*2+1];x0=Math.min(x0,e[t*2]);x1=Math.max(x1,e[t*2]);z0=Math.min(z0,e[t*2+1]);z1=Math.max(z1,e[t*2+1])}b.S=S/2;b.bb=[x0,z0,x1,z1];L.push(b)}BAT.push(L)}}
  /* matériaux des murs et du toit, année d'apparition (BD TOPO, fichiers fonciers ; 26 déc. 2026) : une fiche de 3 octets par bâtiment, même ordre que bati.png.
     Un attribut que l'IGN ne connaît pas vaut 0 et le bâtiment garde son ancien dessin. ?ign=0 rend l'ancien dessin partout. */
  if(new URLSearchParams(location.search).get('ign')!=='0')try{const DI=await paquet(base+'bati-ign.png');let p=0;for(const L of BAT){const n=DI.getUint32(p,true);p+=4;if(n!==L.length)throw new Error('bati-ign.png ne suit plus bati.png');for(const b of L){b.ign=[DI.getUint8(p),DI.getUint8(p+1),DI.getUint8(p+2)];p+=3}}}catch(e){console.warn('Papang : fiches IGN des bâtiments non lues',e);BAT.forEach(L=>L.forEach(b=>{delete b.ign}))}
  /* les vrais toits (27 déc. 2026, demande de KWélafé : « ils se ressemblent tous ») : forme et pente lues sur le relief laser du dessus des toits,
     couleur, tôles remplacées, rouille, salissures, chauffe-eau et panneaux lus sur la photo aérienne ; KwFX Toits, fiches de outils/kwfx-voirie/toits. ?toits=0 rend l'ancien dessin. */
  let TOITS=null;const RELEVES=window.KwFX_TOITS&&new URLSearchParams(location.search).get('toits')!=='0';
  if(RELEVES)try{TOITS=KwFX_TOITS.lire(await paquet(base+'toits.png'),BAT)}catch(e){console.warn('Papang : toits relevés non lus',e);BAT.forEach(L=>L.forEach(b=>{delete b.toit}))}
  // les monuments modelés dans Blender (labo Monuments) remplacent le dessin du bâtiment de l'IGN ; ses murs arrêtent toujours le marcheur
  const PLM=await (await fetch(base+'monuments.json')).json(),NATUREL=[];
  // sous le plancher d'un pont modelé, aux deux rives, le relief (un point tous les 6 m) passe juste sous les planches au lieu de les recouvrir
  for(const m of PLM.poses)if(m.pont){const c=Math.cos(m.r),s=Math.sin(m.r),[a,b,l]=m.pont;for(let j=Math.max(0,Math.floor((m.z-.2-Z0)/PZ));j<Math.min(VZ,(m.z+.2-Z0)/PZ);j++)for(let i=Math.max(0,Math.floor((m.x-.2-X0)/PX));i<Math.min(VX,(m.x+.2-X0)/PX);i++){const u=(X0+i*PX-m.x)*1000,w=(Z0+j*PZ-m.z)*1000,g=u*c-w*s,v=u*s+w*c;
    if(Math.abs(g)<l+6&&v<a+1&&v>b-1)FH[j*VX+i]=Math.min(FH[j*VX+i],(m.y-v*Math.sin(m.rx||0)-.12)/1000)}}
  BAT.forEach((L,k)=>L.forEach((b,ib)=>{if((PLM.caches||[]).includes(k+'_'+ib))b.cache=true}));
  const vide=(x,z)=>!!sports&&sports.vide(x,z)||PLM.nus.some(([a,b,r])=>(x-a)*(x-a)+(z-b)*(z-b)<r*r);
  // grille de collision (30 m)
  const GR=BAT.map(L=>{const g=new Map();L.forEach((b,k)=>{for(let u=Math.floor(b.bb[0]/30);u<=Math.floor(b.bb[2]/30);u++)for(let v=Math.floor(b.bb[1]/30);v<=Math.floor(b.bb[3]/30);v++){const c=u*1000+v;let q=g.get(c);if(!q)g.set(c,q=[]);q.push(k)}});return g});
  const dedans=(q,x,z)=>{let r=false;for(let i=0,n=q.length/2,j=n-1;i<n;j=i++){const zi=q[i*2+1],zj=q[j*2+1];if((zi>z)!==(zj>z)&&x<(q[j*2]-q[i*2])*(z-zi)/(zj-zi)+q[i*2])r=!r}return r};
  let PASSE=null; // passages sous les bâtiments (passages.js)
  function toitVu(x,z){if(PASSE&&PASSE.plafond(x,z)!=null)return false; // vrai si un bâtiment dessiné couvre le point (26 déc. 2026 : rues de la BD TOPO qui passaient sous un immeuble)
    const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;const px=(x-X0-ii*LX)*1000,pz=(z-Z0-jj*LZ)*1000;if((a||b)&&(px<-90||pz<-90||px>LX*1000+90||pz>LZ*1000+90))continue;const q=GR[jj*DX+ii].get(Math.floor(px/30)*1000+Math.floor(pz/30));if(q)for(const k of q){const B=BAT[jj*DX+ii][k];if(!B.cache&&B.a[0].length&&dedans(B.a[0],px,pz))return true}}return false}
  function basePres(x,z,m){ // altitude (km) du pied du plus bas des bâtiments à moins de m mètres (boîte englobante), ou 9
    const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);let y=9;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;const px=(x-X0-ii*LX)*1000,pz=(z-Z0-jj*LZ)*1000;if(px<-90||pz<-90||px>LX*1000+90||pz>LZ*1000+90)continue;
      for(let u=Math.floor((px-m)/30);u<=Math.floor((px+m)/30);u++)for(let v=Math.floor((pz-m)/30);v<=Math.floor((pz+m)/30);v++){const q=GR[jj*DX+ii].get(u*1000+v);if(q)for(const k of q){const B=BAT[jj*DX+ii][k];if(px>=B.bb[0]-m&&px<=B.bb[2]+m&&pz>=B.bb[1]-m&&pz<=B.bb[3]+m)y=Math.min(y,B.y/1000)}}}return y}
  function toitEn(x,z){ // altitude (km) du toit au-dessus du point, ou -1
    const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);let m=-1;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;const px=(x-X0-ii*LX)*1000,pz=(z-Z0-jj*LZ)*1000;if((a||b)&&(px<-90||pz<-90||px>LX*1000+90||pz>LZ*1000+90))continue;const q=GR[jj*DX+ii].get(Math.floor(px/30)*1000+Math.floor(pz/30));if(q)for(const k of q){const B=BAT[jj*DX+ii][k];if(!B.absent&&dedans(B.a[0],px,pz))m=Math.max(m,(B.y+B.h+B.re)/1000)}}return m}
  // ---------- construction d'une dalle de bâtiments
  // ---------- ce qu'on sait d'un bâtiment : style, étages, couleur (mesurée sur photo quand sa façade a été vue)
  function decrire(b,k,ib){
    const aire=Math.abs(b.S),se=Math.floor(hash(ib+k*7.3,b.bb[0])*255),r1=hash(ib*1.3+5,k),H=b.h,f0=H<4.2?1:Math.max(1,Math.round(H/3.15)),fl=b.fl&&H/b.fl<4.4&&H/b.fl>2.3?b.fl:f0;
    let st=b.us===4||(b.us===7)?3:b.us===6||b.us===5?4:b.us===1?(aire>1500&&H<13?3:2):fl>=3||aire>420?1:0;if(b.us===8)st=9;
    const wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ,centre=autre?autre.centres.some(c=>Math.hypot(wx+b.bb[0]*.001-c[0],wz+b.bb[1]*.001-c[1])<c[2]):Math.hypot(wx+b.bb[0]*.001+7.93,wz+b.bb[1]*.001+27.05)<.72;if((st===0||st===1)&&centre&&fl>=2&&hash(ib+11,k)<.62)st=2;const balc=(st===1||st===2)&&fl>=2&&fl<14&&se%10<6;
    let mc=MURS[Math.floor(r1*MURS.length)];if(st===1)mc=MURS[[0,0,8,1,8,4,2,3][Math.floor(r1*8)]];if(st===3)mc=[[222,224,224],[205,212,216],[236,232,222],[190,200,206]][Math.floor(r1*4)];if(st===9)mc=[226,226,220];if(b.leg&&aire<60)mc=[186,190,190];
    if(b.ign&&st<4&&!(b.leg&&aire<60)){const g=b.ign[0];if(g===1)mc=[[96,96,100],[110,108,106],[86,88,94]][Math.floor(r1*3)];else if(g===2&&st!==3)mc=mc.map(q=>Math.round(q*.55+168*.45))} // pierre : basalte ; béton brut : plus gris
    const vu=COUL[k+'_'+ib];if(vu&&st<4&&vu.length>3)mc=vu.slice(0,3);else if(vu&&st<4){/* 4 valeurs : vraie teinte notée à l'œil, prise telle quelle ; 3 valeurs : mesure automatique, remontée */const l=.3*vu[0]+.59*vu[1]+.11*vu[2],g=Math.max(.95,Math.min(1.35,148/Math.max(60,l)));mc=vu.map(v=>Math.max(30,Math.min(236,Math.round((l+(v-l)*1.25)*g))))}
    return{st,se,fl,mc,balc}}
  // les bâtiments d'une dalle se fabriquent par tranches (comme les rues) : d'un coup, c'était jusqu'à 27 ms d'image figée
  function geoBat(k,det){const g=geoBatG(k,det);let r;do r=g.next();while(!r.done);return r.value}
  function* geoBatG(k,det){const L=BAT[k],P=[],N=[],Co=[],F=[],B=[],I=[],TT_=[];let n=0;let KW=255,KR=255,T2=[0,0,0,0];
    const v=(x,y,z,nx,ny,nz,c,u,w,b)=>{P.push(Math.round(x*20),Math.round(y*20),Math.round(z*20),0);N.push(nx*127,ny*127,nz*127,0);Co.push(c[0],c[1],c[2],b[0]===5?KR:KW);F.push(clamp(Math.round(u*100),0,65535),clamp(Math.round(w*100),0,65535));B.push(b[0],b[1],b[2],b[3]);TT_.push(T2[0],T2[1],T2[2],T2[3]);return n++};
    const quad=(a,b,c,d,nx,ny,nz,co,uv,s)=>{const q=[a,b,c,d].map((p,i)=>v(p[0],p[1],p[2],nx,ny,nz,co,uv[i][0],uv[i][1],s));I.push(q[0],q[1],q[2],q[0],q[2],q[3])};
    const nor=(a,b,c)=>{const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=Math.hypot(x,y,z)||1;return y<0?[-x/l,-y/l,-z/l]:[x/l,y/l,z/l]};
    const pan=(pts,co,s,ax)=>{const m=nor(pts[0],pts[1],pts[2]),q=pts.map(p=>{const l=(p[0]-pts[0][0])*ax[0]+(p[2]-pts[0][2])*ax[1]+60,t=(p[0]-pts[0][0])*-ax[1]+(p[2]-pts[0][2])*ax[0]+60;return v(p[0],p[1],p[2],m[0],m[1],m[2],co,l,t,s)});for(let i=1;i<q.length-1;i++)I.push(q[0],q[i],q[i+1])};
    const un=(b,ib)=>{if(b.cache)return;KW=KR=255;const TO=b.toit;T2=TO?[TO.c2[0],TO.c2[1],TO.c2[2],255]:[0,0,0,0];if(b.ign){const g=b.ign,an=g[2]?g[2]+1800:0,ag=!an?0:an<1950?1:an<1975?2:an<1995?3:4;KW=255-(g[0]*16+ag);KR=255-(g[1]*16+ag)}const e=b.a[0],m=e.length/2,aire=Math.abs(b.S),se=Math.floor(hash(ib+k*7.3,b.bb[0])*255),r1=hash(ib*1.3+5,k),y0=b.y,H=b.h;
      if(b.us===8){} // réservoir : même tracé, murs clairs
      const{st,fl,mc,balc}=decrire(b,k,ib),wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ;
      const s=[st===9?9:st+(b.kit?16:0),se,Math.min(120,fl)+(balc?128:0),Math.min(255,Math.round(H*4))],sens=b.S>0?1:-1;
      let tc=b.c.slice();const lum=(tc[0]+tc[1]+tc[2])/3;if(lum<70)tc=tc.map(c=>c+28);
      const ca=Math.cos(b.an),sa=Math.sin(b.an);let l0=1e9,l1=-1e9,t0=1e9,t1=-1e9;for(let i=0;i<m;i++){const l=e[i*2]*ca+e[i*2+1]*sa,t=-e[i*2]*sa+e[i*2+1]*ca;l0=Math.min(l0,l);l1=Math.max(l1,l);t0=Math.min(t0,t);t1=Math.max(t1,t)}
      const LL=l1-l0,TT=t1-t0,rect=aire/(LL*TT)>.86,pente=b.rk>0&&b.re>.3,tm=(t0+t1)/2,pt=(l,t,y)=>[l*ca-t*sa,y,l*sa+t*ca];
      let bas=y0-(b.pied||1.2);const sl=(x,z)=>solNu(wx+x/1000,wz+z/1000)*1000-y0;const par=!pente&&H>5.5?.55:0; // muret de toiture
      if(RH.abaisses)for(let i=0;i<m;i++){const j=(i+1)%m;for(const f of[0,.5]){const g=solNu(wx+(e[i*2]+(e[j*2]-e[i*2])*f)/1000,wz+(e[i*2+1]+(e[j*2+1]-e[i*2+1])*f)/1000)*1000-.3;if(g<bas)bas=g}} // rues des Hauts : le soubassement descend jusqu'au déblai

      const ty=b.rk===3?(x,z)=>{const f=clamp((-x*sa+z*ca-t0)/TT,0,1);return y0+H+b.re*(b.sensPan<0?1-f:f)}:(x,z)=>{const t=Math.abs(-x*sa+z*ca-tm)/(TT/2);return y0+H+b.re*Math.max(0,1-t)};
      // l'encadrement d'un porche : deux jambages et un linteau, en légère saillie
      const cadre=(ax,az,tx,tz,nx,nz,D,t,co)=>{const c=co.map(q=>Math.min(255,q*1.1)),z9=[9,se,0,1],e=.07,l=.28,G=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],bo=(p,r,g,h)=>{if(r-p<.05)return;const U=[[0,10],[r-p,10],[r-p,10+h-g],[0,10+h-g]];quad(G(p,e,g),G(r,e,g),G(r,e,h),G(p,e,h),nx,0,nz,c,U,z9);quad(G(p,0,g),G(p,e,g),G(p,e,h),G(p,0,h),-tx,0,-tz,c,U,z9);quad(G(r,0,g),G(r,e,g),G(r,e,h),G(r,0,h),tx,0,tz,c,U,z9);quad(G(p,0,g),G(r,0,g),G(r,e,g),G(p,e,g),0,-1,0,c,U,z9);quad(G(p,0,h),G(r,0,h),G(r,e,h),G(p,e,h),0,1,0,c,U,z9)};
        const g=Math.max(0,t[0]-l),d=Math.min(D,t[1]+l);bo(g,t[0],t[2],t[3]+l);bo(t[1],d,t[2],t[3]+l);bo(t[0],t[1],t[3],t[3]+l)};
      const murs=(q,sg,pig)=>{const c=q.length/2;let u=0;for(let i=0;i<c;i++){const j=(i+1)%c,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D<.05)continue;const nx=(bz-az)/D*sg,nz=-(bx-ax)/D*sg;
          const nb=Math.max(1,Math.round(D/3)),bw=D/nb*nb; // travées calées sur la longueur du mur
          const hy=y0+H+par,u0=Math.round(se)+0,u1=u0+D;
          const T0=T2,b0=Math.max(bas,y0-9.9),v0=b0-y0+10;T2=coder(piedMur(sl,ax,az,bx,bz,D),D);const TP=b.passe?trous(b,ax,az,bx,bz):[];
          if(TP.length){const mo=(p,r,y0_,y1_)=>{if(r-p<.02||y1_-y0_<.02)return;const X=u=>ax+(bx-ax)*u/D,Z=u=>az+(bz-az)*u/D;quad([X(p),y0_,Z(p)],[X(r),y0_,Z(r)],[X(r),y1_,Z(r)],[X(p),y1_,Z(p)],nx,0,nz,mc,[[u0+p,y0_-y0+10],[u0+r,y0_-y0+10],[u0+r,y1_-y0+10],[u0+p,y1_-y0+10]],s)};
            let q=0;for(const t of TP){mo(q,t[0],b0,hy);mo(t[0],t[1],b0,Math.min(t[2],hy));mo(t[0],t[1],Math.max(b0,t[3]),hy);q=t[1];cadre(ax,az,(bx-ax)/D,(bz-az)/D,nx,nz,D,t,mc)}mo(q,D,b0,hy)}
          else quad([ax,b0,az],[bx,b0,bz],[bx,hy,bz],[ax,hy,az],nx,0,nz,mc,[[u0,v0],[u1,v0],[u1,H+par+10],[u0,H+par+10]],s);T2=T0;if(bas<b0&&!TP.length)quad([ax,bas,az],[bx,bas,bz],[bx,b0,bz],[ax,b0,az],nx,0,nz,mc.map(q=>q*.6),[[0,0],[D,0],[D,1],[0,1]],[9,se,1,40]);
          if(pig){const ta=-ax*sa+az*ca-tm,tb=-bx*sa+bz*ca-tm,ya=ty(ax,az),yb=ty(bx,bz);const sb=[9,se,1,40];if(b.rk!==3&&ta*tb<-.01){const f=ta/(ta-tb),mx=ax+(bx-ax)*f,mz=az+(bz-az)*f,a=v(ax,hy,az,nx,0,nz,mc,0,0,sb),bb=v(bx,hy,bz,nx,0,nz,mc,D,0,sb),d=v(mx,y0+H+b.re,mz,nx,0,nz,mc,D/2,b.re,sb);I.push(a,bb,d);if(ya>hy+.05){const g=v(ax,ya,az,nx,0,nz,mc,0,0,sb);I.push(a,d,g)}if(yb>hy+.05){const g=v(bx,yb,bz,nx,0,nz,mc,0,0,sb);I.push(bb,g,d)}}else if(Math.max(ya,yb)>hy+.05)quad([ax,hy,az],[bx,hy,bz],[bx,yb,bz],[ax,ya,az],nx,0,nz,mc,[[0,0],[D,0],[D,1],[0,1]],sb)}
          u+=D}};
      if(!det){murs(e,sens,pente&&(b.rk===1||b.rk===3||!rect));for(let r=1;r<b.a.length;r++){const q=b.a[r];let S=0;for(let i=0,c=q.length/2;i<c;i++){const j=(i+1)%c;S+=q[i*2]*q[j*2+1]-q[j*2]*q[i*2+1]}murs(q,S>0?-1:1,false)}
        if(b.passe){const N_=interieur(b),z9=[9,se,0,1],c=mc.map(q=>q*.82),pl=mc.map(q=>q*.7+40); // les murs et le plafond du porche
          for(const[x0,z0,ya,x1,z1,yb,nx,nz]of N_.murs){const d=Math.hypot(x1-x0,z1-z0);quad([x0,ya-.25,z0],[x1,yb-.25,z1],[x1,yb+4.3,z1],[x0,ya+4.3,z0],nx,0,nz,c,[[0,10],[d,10],[d,14.5],[0,14.5]],z9)}
          for(const[x0,z0,x1,z1,x2,z2,x3,z3,y]of N_.plaf)quad([x0,y+4.3,z0],[x1,y+4.3,z1],[x2,y+4.3,z2],[x3,y+4.3,z3],0,-1,0,pl,[[0,0],[1,0],[1,1],[0,1]],z9)}}
      const sr=TO?[5,se,TO.mat*32+Math.min(31,Math.round(TO.rouille*31)),Math.min(15,Math.round(TO.sale*15))*16+Math.min(15,Math.round(TO.p2*15))]:[5,se,0,0],yt=y0+H;
      if(det){if(b.nu)return; // façade photographiée : ni balcon ni auvent ajouté devant
        const ar=[];for(let i=0;i<m;i++){const j=(i+1)%m,ax=e[i*2],az=e[i*2+1],bx=e[j*2],bz=e[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D>4.2)ar.push([D,ax,az,(bx-ax)/D,(bz-az)/D,i])}ar.sort((p,q)=>q[0]-p[0]);let va=0;const fh=H/fl,k16=b.kit?16:0,z9=[9+k16,se,0,1];
        const boite=(A,u0,u1,d0,d1,h0,h1,c,sf=z9)=>{const[,ax,az,tx,tz]=A,nx=tz*sens,nz=-tx*sens,g=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],W=u1-u0,Hh=h1-h0;quad(g(u0,d1,h0),g(u1,d1,h0),g(u1,d1,h1),g(u0,d1,h1),nx,0,nz,c,[[0,10],[W,10],[W,10+Hh],[0,10+Hh]],sf);quad(g(u0,d0,h0),g(u0,d1,h0),g(u0,d1,h1),g(u0,d0,h1),-tx,0,-tz,c,[[0,10],[d1-d0,10],[d1-d0,10+Hh],[0,10+Hh]],sf);quad(g(u1,d0,h0),g(u1,d1,h0),g(u1,d1,h1),g(u1,d0,h1),tx,0,tz,c,[[0,10],[d1-d0,10],[d1-d0,10+Hh],[0,10+Hh]],sf);if(sf===z9){quad(g(u0,d0,h1),g(u1,d0,h1),g(u1,d1,h1),g(u0,d1,h1),0,1,0,c,[[0,0],[W,0],[W,1],[0,1]],sf);quad(g(u0,d0,h0),g(u1,d0,h0),g(u1,d1,h0),g(u0,d1,h0),0,-1,0,c,[[0,0],[W,0],[W,1],[0,1]],sf)}};
        for(const A of b.kit&&!(balc||st===2)?[]:ar.slice(0,balc||st===2?4:3)){ /* un mur en volume (kit.js) n'a ses balcons et ses auvents que tout près : les mêmes, simples, se voient de loin et s'effacent dans son cercle (matière +16) */const[D,ax,az,tx,tz,i]=A,nx=tz*sens,nz=-tx*sens,mx=ax+tx*D/2,mz=az+tz*D/2;const TP=b.passe?trous(b,ax,az,ax+tx*D,az+tz*D):[],hp=TP.reduce((m,t)=>Math.max(m,t[3]+.4),-99);let libre=true;for(const f of[.05,.2,.5,.8,.95])for(const e of[.7,1.8,3])if(toitEn(wx+(ax+tx*D*f+nx*e)*.001,wz+(az+tz*D*f+nz*e)*.001)>0)libre=false;if(!libre)continue;const gm=piedMur(sl,ax,az,ax+tx*D,az+tz*D,D),gh=u=>gm?gm[0]+(gm[1]-gm[0])*u/D:-99,gx=gm?Math.max(gm[0],gm[1]):-99;
          if(balc&&D>5.5){const cr=mc.map(v=>Math.min(255,v*1.03)),plein=se%3===0&&!b.kit,gc=b.kit?[[214,216,214],[150,156,160]][se%2]:plein?cr:[[70,74,78],[225,226,224],[96,60,44]][se%3];for(let f=1;f<fl;f++){if(gx>f*fh-.3)continue;const y=y0+f*fh;if(y-.2<hp)continue;boite(A,.35,D-.35,0,1.15,y-.16,y,[206,204,196]);boite(A,.38,D-.38,1.06,1.12,y,y+1.0,gc,plein?z9:[10+k16,se,0,1])}}
          if(TP.length)continue;if(st===2&&se%7<4&&D>5&&H>3&&gx<.7){const co=[[176,60,48],[52,92,120],[214,206,186],[60,104,74],[196,150,70]][(se>>3)%5],g=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],y=y0+Math.min(fh*.9,2.85);for(let u=.4;u+2.4<D;u+=3.9+(se%4)*.8){const w=Math.min(3.3,D-.3-u);quad(g(u,0.02,y),g(u+w,0.02,y),g(u+w,1.25,y-.42),g(u,1.25,y-.42),nx*.3,.95,nz*.3,co,[[0,0],[w,0],[w,1],[0,1]],z9);quad(g(u,1.25,y-.62),g(u+w,1.25,y-.62),g(u+w,1.25,y-.42),g(u,1.25,y-.42),nx,0,nz,co,[[0,0],[w,0],[w,1],[0,1]],z9)}}
          if(b.kit)continue;
          if(st>=0&&st<=2&&H>2.6)for(let q=0,nq=Math.min(8,Math.floor(D/6*(st?1:.5)));q<nq;q++)if(hash(q+i*7+ib,se)<.6){const u=1+hash(q*3+ib,i+5)*(D-2.4),f=Math.floor(hash(q+3,ib+i)*fl);if(balc&&f>0)continue;const y=y0+f*fh+Math.min(fh-.75,2.35);if(y-y0<gh(u)+1)continue;boite(A,u,u+.82,.05,.36,y,y+.56,[222,224,222])}
          const gv=[.1,.5,.9].flatMap(f=>[.1,2.2].map(d=>gm?sl(ax+tx*D*f+nx*d,az+tz*D*f+nz*d):0)),vb=Math.min(-.6,...gv.map(g=>g-.25));if(st===0&&!va&&aire>62&&H<4.6&&D>6&&se%10<5&&Math.max(...gv)<.25&&vb>-3){va=1;const w=Math.min(D-.6,9),u0=(D-w)/2,y=y0+Math.min(H-.15,2.75),g=(u,d,yy)=>[ax+tx*u+nx*d,yy,az+tz*u+nz*d];quad(g(u0-.2,.03,y),g(u0+w+.2,.03,y),g(u0+w+.2,2.3,y-.42),g(u0-.2,2.3,y-.42),nx*.18,.98,nz*.18,tc,[[0,0],[w,0],[w,2.3],[0,2.3]],sr);const np=Math.max(2,Math.round(w/2.6));for(let q=0;q<=np;q++){const u=u0+w*q/np;boite(A,u-.06,u+.06,2.08,2.2,y0+vb,y-.40,[236,234,226])}boite(A,u0,u0+w,0,2.3,y0+vb-.2,y0+.10,[172,150,132])}}return}
      if(pente&&rect){const o=aire<260?.55:.35,py=b.re/(TT/2),ob=k=>b.mi&k?.02:o,A=l0-ob(1),Z=l1+ob(2),D=t0-ob(4),E=t1+ob(8),ye=yt-ob(4)*py,yE=yt-ob(8)*py,yr=yt+b.re; // pas de débord là où un voisin touche (b.mi, outils/papang-aujourdhui/collisions)
        if(b.rk===3){const hi=b.sensPan<0?D:E,lo=b.sensPan<0?E:D,py3=b.re/TT,yl=yt-o*py3,yh=yt+b.re+o*py3;pan([pt(A,lo,yl),pt(Z,lo,yl),pt(Z,hi,yh),pt(A,hi,yh)],tc,sr,[ca,sa]);
          if(TO&&(st===0||st===1)&&aire<600){const gc=[206,206,200],g9=[9,se,0,0];const a=pt(A,lo,yl),c=pt(Z,lo,yl),d=Math.hypot(c[0]-a[0],c[2]-a[2]),nx=(c[2]-a[2])/d,nz=-(c[0]-a[0])/d;quad([a[0],yl-.15,a[2]],[c[0],yl-.15,c[2]],[c[0],yl,c[2]],[a[0],yl,a[2]],nx,0,nz,gc,[[0,0],[d,0],[d,1],[0,1]],g9)}}
        else if(b.rk===2){const c=Math.min(LL/2,TT/2)*1.0+o,p=[pt(A,D,ye),pt(Z,D,ye),pt(Z,E,yE),pt(A,E,yE)],r0=pt(A+c,tm,yr),r1_=pt(Z-c,tm,yr);pan([p[0],p[1],r1_,r0],tc,sr,[ca,sa]);pan([p[2],p[3],r0,r1_],tc,sr,[ca,sa]);pan([p[1],p[2],r1_],tc,sr,[-sa,ca]);pan([p[3],p[0],r0],tc,sr,[-sa,ca])}
        else{pan([pt(A,D,ye),pt(Z,D,ye),pt(Z,tm,yr),pt(A,tm,yr)],tc,sr,[ca,sa]);pan([pt(Z,E,yE),pt(A,E,yE),pt(A,tm,yr),pt(Z,tm,yr)],tc,sr,[ca,sa])}
        if(TO&&b.rk!==3){ // faîtière et gouttières (toits relevés)
          const fc=tc.map(q=>Math.round(q*.86)),w=.2,c=b.rk===2?Math.min(LL/2,TT/2)+o:0,a0=A+c,a1=Z-c;if(a1>a0+.3){for(const g of[-1,1])pan([pt(a0,tm+g*w,yr-w*py+.05),pt(a1,tm+g*w,yr-w*py+.05),pt(a1,tm,yr+.07),pt(a0,tm,yr+.07)],fc,sr,[ca,sa])}
          if((st===0||st===1)&&aire<600){const gc=[206,206,200],g9=[9,se,0,0];for(const [tt,yy] of[[D,ye],[E,yE]]){const a=pt(A,tt,yy),cc=pt(Z,tt,yy),d=Math.hypot(cc[0]-a[0],cc[2]-a[2]),nx=(cc[2]-a[2])/d,nz=-(cc[0]-a[0])/d;quad([a[0],yy-.15,a[2]],[cc[0],yy-.15,cc[2]],[cc[0],yy,cc[2]],[a[0],yy,a[2]],nx,0,nz,gc,[[0,0],[d,0],[d,1],[0,1]],g9)}}}
        // lambrequins sur une partie des kaz (décor inventé)
        if(st===0&&aire<240&&se%6===0){const cl=[246,246,240],sl=[7,se,0,0],hl=.34;for(const [a,c,bi] of [[pt(A,D,0),pt(Z,D,0),4],[pt(Z,E,0),pt(A,E,0),8],[pt(Z,D,0),pt(Z,E,0),2],[pt(A,E,0),pt(A,D,0),1]].slice(0,b.rk===2?4:2)){if(b.mi&bi||b.mi&12&&bi<3)continue;const ye=yt-o*py;const d=Math.hypot(c[0]-a[0],c[2]-a[2]),nx=(c[2]-a[2])/d,nz=-(c[0]-a[0])/d;quad([a[0],ye-hl,a[2]],[c[0],ye-hl,c[2]],[c[0],ye+.02,c[2]],[a[0],ye+.02,a[2]],nx,0,nz,cl,[[0,10],[d,10],[d,hl+10],[0,hl+10]],sl)}}
        // chauffe-eau solaire, très courant sur les toits de l'île
        if(!TO&&(st===0||st===1)&&aire>70&&se%5<2){const l=(l0+l1)/2+(r1-.5)*LL*.4,t=t0+TT*.27,y=yt+b.re*.54+.12,g=(dl,dt)=>pt(l+dl,t+dt,y+dt*py);quad(g(-1,-.55),g(1,-.55),g(1,.55),g(-1,.55),0,1,0,[16,22,44],[[0,0],[2,0],[2,1.1],[0,1.1]],[8,se,0,0]);const h=.42,q=[g(-1,.6),g(1,.6),g(1,1.05),g(-1,1.05)],w=[230,232,232],z=[9,0,1,8],up=a=>[a[0],a[1]+h,a[2]];quad(up(q[0]),up(q[1]),up(q[2]),up(q[3]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[0],q[1],up(q[1]),up(q[0]),sa,0,-ca,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[1],q[2],up(q[2]),up(q[1]),ca,0,sa,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[3],q[0],up(q[0]),up(q[3]),-ca,0,-sa,w,[[0,0],[1,0],[1,1],[0,1]],z)}}
      else{const vec=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new T.Vector2(q[i],q[i+1]));return o};
        const couper=(q,sg)=>{const o=[],c=q.length/2;for(let i=0;i<c;i++){const j=(i+1)%c,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],ta=(-ax*sa+az*ca-tm)*sg,tb=(-bx*sa+bz*ca-tm)*sg;if(ta>=0)o.push(new T.Vector2(ax,az));if(ta*tb<0){const f=ta/(ta-tb);o.push(new T.Vector2(ax+(bx-ax)*f,az+(bz-az)*f))}}return o};
        const poser=(ct,tr,fy,s2,co)=>{const all=ct.concat(...tr);let nn=[0,1,0];const F2=T.ShapeUtils.triangulateShape(ct,tr);if(F2.length&&pente){const f=F2[0].map(i=>[all[i].x,fy(all[i].x,all[i].y),all[i].y]);nn=nor(f[0],f[1],f[2])}const q=all.map(p=>v(p.x,fy(p.x,p.y),p.y,nn[0],nn[1],nn[2],co,p.x*ca+p.y*sa+400,-p.x*sa+p.y*ca+400,s2));for(const f of F2)I.push(q[f[0]],q[f[1]],q[f[2]])};
        try{if(pente&&b.rk===3)poser(vec(e),b.a.slice(1).map(vec),(x,z)=>ty(x,z)+.03,sr,tc);else if(pente){for(const sg of[1,-1]){const c=couper(e,sg);if(c.length>2)poser(c,[],(x,z)=>ty(x,z)+.03,sr,tc)}}
          else poser(vec(e),b.a.slice(1).map(vec),()=>yt,[aire<90||(st===3)||lum>205&&H<6?5:6,se,0,0],tc)}catch(x){}
        if(!pente&&H>8&&st===1){ // édicule et blocs de climatisation sur les immeubles
          const cx=(b.bb[0]+b.bb[2])/2,cz=(b.bb[1]+b.bb[3])/2;for(let q=0;q<Math.min(5,1+aire/160);q++){const x=cx+(hash(q+ib,3)-.5)*LL*.5,z=cz+(hash(q+ib,9)-.5)*TT*.5;if(!dedans(e,x,z)||!dedans(e,x+1,z+1))continue;const g=q===0?[1.7,1.4,2.3]:[.6,.45,.9],w=q===0?mc:[205,208,208],c4=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[x+(a*g[0]*ca-d*g[1]*sa),z+(a*g[0]*sa+d*g[1]*ca)]),z9=[9,0,1,12];for(let i=0;i<4;i++){const A=c4[i],B2=c4[(i+1)%4],D=Math.hypot(B2[0]-A[0],B2[1]-A[1]);quad([A[0],yt,A[1]],[B2[0],yt,B2[1]],[B2[0],yt+g[2],B2[1]],[A[0],yt+g[2],A[1]],(B2[1]-A[1])/D,0,-(B2[0]-A[0])/D,w,[[0,0],[1,0],[1,1],[0,1]],z9)}quad(...c4.map(p=>[p[0],yt+g[2],p[1]]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z9)}}}
      if(TO&&TO.objets.length){ // chauffe-eau solaires, panneaux, citernes relevés sur la photo
        const cx=(b.bb[0]+b.bb[2])/2,cz=(b.bb[1]+b.bb[3])/2,hy=(x,z)=>pente&&(rect||b.rk===3)?ty(x,z):pente?ty(x,z):yt;
        for(const o of TO.objets){const x=cx+o.x,z=cz+o.z;if(!dedans(e,x,z))continue;const c2=Math.cos(o.an),s2=Math.sin(o.an),lo=Math.max(.6,o.lo),la=Math.max(.5,o.la),P4=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[x+a*lo/2*c2-d*la/2*s2,z+a*lo/2*s2+d*la/2*c2]);
          if(o.t===3){const w=[226,228,226],z9=[9,0,1,8],y1=hy(x,z)+.05,h=.55;for(let i=0;i<4;i++){const A2=P4[i],B2=P4[(i+1)%4],d=Math.hypot(B2[0]-A2[0],B2[1]-A2[1])||1;quad([A2[0],y1,A2[1]],[B2[0],y1,B2[1]],[B2[0],y1+h,B2[1]],[A2[0],y1+h,A2[1]],(B2[1]-A2[1])/d,0,-(B2[0]-A2[0])/d,w,[[0,0],[1,0],[1,1],[0,1]],z9)}quad(...P4.map(p=>[p[0],y1+h,p[1]]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z9);continue}
          const up=o.t===1?.22:.12,Q=P4.map(p=>[p[0],hy(p[0],p[1])+up+(o.t===1?.18*((p===P4[2]||p===P4[3])?1:0):0),p[1]]),m3=nor(Q[0],Q[1],Q[2]);
          quad(Q[0],Q[1],Q[2],Q[3],m3[0],m3[1],m3[2],o.t===1?[18,26,46]:[22,30,52],[[0,0],[lo,0],[lo,la],[0,la]],[8,se,0,0]);
          if(o.t===1){const w=[232,234,234],z9=[9,0,1,8],tq=[Q[3],Q[2]].map(p=>[p[0]-s2*.0,p[1],p[2]]),hh=.42;const a=tq[0],c=tq[1];quad([a[0],a[1],a[2]],[c[0],c[1],c[2]],[c[0],c[1]+hh,c[2]],[a[0],a[1]+hh,a[2]],-s2,0,c2,w,[[0,0],[1,0],[1,1],[0,1]],z9);quad([a[0],a[1]+hh,a[2]],[c[0],c[1]+hh,c[2]],[c[0]-s2*.45,c[1]+hh,c[2]+c2*.45],[a[0]-s2*.45,a[1]+hh,a[2]+c2*.45],0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z9)}}}
    };for(let ib=0;ib<L.length;ib++){if(tard())yield;un(L[ib],ib)}
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(yield*copie(Int16Array,P,tard),4));G.setAttribute('normal',new T.BufferAttribute(yield*copie(Int8Array,N,tard),4,true));G.setAttribute('color',new T.BufferAttribute(yield*copie(Uint8Array,Co,tard),4,true));G.setAttribute('aF',new T.BufferAttribute(yield*copie(Uint16Array,F,tard),2));G.setAttribute('aB',new T.BufferAttribute(yield*copie(Uint8Array,B,tard),4));G.setAttribute('aT',new T.BufferAttribute(yield*copie(Uint8Array,TT_,tard),4,true));G.setIndex(new T.BufferAttribute(yield*copie(grand(I,n),I,tard),1));
    let y0=1e9,y1=0;for(const b of L){y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.h+b.re)}if(!L.length){y0=0;y1=1}
    G.boundingSphere=new T.Sphere(new T.Vector3(LX*500*20,(y0+y1)/2*20,LZ*500*20),Math.hypot(LX*560,LZ*560,(y1-y0)/2)*20);G.userData={n,t:I.length/3};return G}
  // ---------- rues
  progres(.6,'Rues');
  const DR=await paquet(base+'routes.png'),RU=[];
  {let p=0;for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const n=DR.getUint32(p,true);p+=4;const L=[],ox=X0+i*LX,oz=Z0+j*LZ;for(let k=0;k<n;k++){const r={t:DR.getUint8(p),im:DR.getUint8(p+1),pos:DR.getUint8(p+2),f:DR.getUint8(p+3),w:DR.getUint8(p+4)/10000,nom:DR.getUint16(p+5,true),X:[],Z:[],Y:[],S:[0]},m=DR.getUint8(p+7);p+=8;for(let t=0;t<m;t++){r.X.push(ox+DR.getInt32(p,true)*1e-5);r.Z.push(oz+DR.getInt32(p+4,true)*1e-5);r.Y.push(DR.getUint16(p+8,true)/20000);p+=10;if(t)r.S.push(r.S[t-1]+Math.hypot(r.X[t]-r.X[t-1],r.Z[t]-r.Z[t-1]))}adoucir(r);r.L=r.S[r.S.length-1];L.push(r)}RU.push(L)}}
  /* aménagements cyclables, voies de bus, rues piétonnes (BD TOPO ; 26 déc. 2026) : un octet par tronçon, même ordre que routes.png (bits : vélo à droite,
     à gauche, piste, bus à droite, à gauche, piétons ; droite = côté x positif de la chaussée). ?ign=0 les retire. */
  // nombre de voies, largeur et vitesse de chaque rue (BD TOPO, outils/papang-aujourdhui/voies_ign.py) : le marquage au sol peint le bon nombre de voies
  try{const DV=await paquet(base+'voies-ign.png');let p=0;for(const L of RU){const n=DV.getUint32(p,true);p+=4;if(n!==L.length)throw new Error('voies-ign.png ne suit plus routes.png');for(const r of L){r.nv=DV.getUint8(p);r.lc=DV.getUint8(p+1)/10;r.vt=DV.getUint8(p+2);p+=3}}}catch(e){console.warn('Papang : voies des rues non lues',e)}
  if(new URLSearchParams(location.search).get('ign')!=='0')try{const DG=await paquet(base+'routes-ign.png');let p=0;for(const L of RU){const n=DG.getUint32(p,true);p+=4;if(n!==L.length)throw new Error('routes-ign.png ne suit plus routes.png');for(const r of L)r.g=DG.getUint8(p++)}}catch(e){console.warn('Papang : fiches IGN des rues non lues',e);RU.forEach(L=>L.forEach(r=>{r.g=0}))}
  if(TFIN)TFIN.rues(RU);
  const TU=CH29?await lireSouterrains(base):[];
  // la rue s'arrête au bord du plancher d'un pont modelé : sinon la chaussée cache une partie des planches
  for(const m of PLM.poses)if(m.pont){const c=Math.cos(m.r),s=Math.sin(m.r),[a,b]=m.pont,ou=(x,z)=>{const u=(x-m.x)*1000,w=(z-m.z)*1000;return[u*c-w*s,u*s+w*c]};
    for(const L of RU)for(const r of L)if(r.t<8&&r.pos===0)for(const bout of[0,1]){if(bout){r.X.reverse();r.Z.reverse();r.Y.reverse()}
      const D=r.X.map((x,i)=>ou(x,r.Z[i])),dans=([g,v])=>Math.abs(g)<6&&v<a&&v>b;let k=0;while(k<D.length&&dans(D[k]))k++;
      if(k&&k<D.length){const v0=D[k-1][1],v1=D[k][1],bord=v1>v0?a:b,t=clamp((bord-v0)/(v1-v0||1),0,1),q=n=>n[k-1]+(n[k]-n[k-1])*t,P=[q(r.X),q(r.Z),q(r.Y)];r.X.splice(0,k,P[0]);r.Z.splice(0,k,P[1]);r.Y.splice(0,k,P[2])}
      if(bout){r.X.reverse();r.Z.reverse();r.Y.reverse()}
      if(k&&k<D.length){r.S=[0];for(let i=1;i<r.X.length;i++)r.S.push(r.S[i-1]+Math.max(1e-7,Math.hypot(r.X[i]-r.X[i-1],r.Z[i]-r.Z[i-1])));r.L=r.S[r.S.length-1]}}}
  /* raccords (26 déc. 2026, contrôle de toutes les rues demandé par KWélafé, règle du labo Voirie péi : deux rues qui se touchent sont raccordées).
     Dans la BD TOPO, des bouts de rue s'arrêtaient à moins de 8 m de la rue qu'ils visent sans la toucher : un trou d'herbe entre deux chaussées.
     Le bout est prolongé jusqu'à l'axe de l'autre rue (une rue, pas un chemin) seulement s'il la vise (moins de 30 degrés), à niveau, sans traverser un bâtiment. */
  const RACC={n:0,m:0};
  if(RUES26&&!/[?&]raccords=0/.test(location.search)){const G=new Map(),cl=(x,z)=>Math.floor(x/.01)*100000+Math.floor(z/.01),tous=RU.flat().filter(r=>r.t<8);
    for(const r of tous)for(let i=1;i<r.X.length;i++){const c=cl((r.X[i]+r.X[i-1])/2,(r.Z[i]+r.Z[i-1])/2);(G.get(c)||G.set(c,[]).get(c)).push([r,i])}
    for(const r of tous){if(r.pos!==0||r.t>=5||r.X.length<2)continue;
      for(const e of[0,r.X.length-1]){const x=r.X[e],z=r.Z[e],f=e?e-1:1,ux=x-r.X[f],uz=z-r.Z[f],ul=Math.hypot(ux,uz)||1;let best=null;
        for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [o,i] of G.get(cl(x,z)+a*100000+b)||[]){if(o===r)continue;const ax=o.X[i-1],az=o.Z[i-1],dx=o.X[i]-ax,dz=o.Z[i]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),px=ax+dx*t,pz=az+dz*t,d=Math.hypot(px-x,pz-z);if(!best||d<best.d)best={o,i,t,px,pz,d}}
        if(!best||best.o.pos!==0||best.o.t>=5||best.d<=best.o.w/2+.0006||best.d>.008)continue;const {o,i,t,px,pz,d}=best,co=((px-x)*ux+(pz-z)*uz)/(d*ul);if(co<.866)continue;
        const yo=o.Y[i-1]+(o.Y[i]-o.Y[i-1])*t;if(Math.abs(yo-r.Y[e])>.002&&r.Y[e]>0&&yo>0)continue;let mur=false;for(const q of[.25,.5,.75,1])if(toitVu(x+(px-x)*q,z+(pz-z)*q))mur=true;if(mur)continue;
        if(e){r.X.push(px);r.Z.push(pz);r.Y.push(yo)}else{r.X.unshift(px);r.Z.unshift(pz);r.Y.unshift(yo)}
        r.S=[0];for(let k=1;k<r.X.length;k++)r.S.push(r.S[k-1]+Math.max(1e-7,Math.hypot(r.X[k]-r.X[k-1],r.Z[k]-r.Z[k-1])));r.L=r.S[r.S.length-1];RACC.n++;RACC.m+=d*1000;(RACC.liste||(RACC.liste=[])).push([+x.toFixed(4),+z.toFixed(4),+(d*1000).toFixed(1)])}}}
  /* ponts raccordés à la rue (25 déc. 2026, signalé par KWélafé) : la BD TOPO donne l'altitude des tabliers, mais le relief laser, d'où l'on a retiré
     les ponts et dont les points sont espacés de 6 m, passe souvent de 2 à 4 m plus bas ou plus haut à l'extrémité d'un pont. La rue qui y arrive est posée
     sur ce relief : le tablier commençait en l'air, ou sous la rue. Le tablier rejoint donc la rue dessinée à chacune de ses extrémités. S'il enjambe une
     route, il ne descend que jusqu'à garder le passage dessous (4,50 m, ou moins si le relevé donne moins) ; ce qui reste se rattrape par la chaussée
     d'approche, relevée en remblai (elle descend du tablier à 7 % au plus, et le remblai perd 7 cm par mètre, d'une rue à la suivante, murs dessinés avec le pont). Aucune altitude n'est inventée. */
  const TAB26=!/[?&]tabliers=0/.test(location.search),ALLONGE=TAB26&&CH29?allonger(RU):null; // un pont va jusqu'après la rue qu'il enjambe (tabliers.js, 30 déc. 2026)
  const RAMPES=[],PENTE=.07,PASSAGE=.0045,TALUS=.003,PENTE_TALUS=1.5; // talus du remblai : 1 de haut pour 1,5 de large, 3 m au plus (25 déc. 2026)
  {const pres=(a,b,c,d,e=.0015)=>Math.abs(a-c)<e&&Math.abs(b-d)<e,PT=[],SO=[];
    for(let k=0;k<RU.length;k++)for(const r of RU[k]){if(r.t>=8)continue;if(r.pos>0)PT.push([r,k]);else SO.push(r)}
    const G=new Map(),cl=(x,z)=>Math.floor(x/.004)*65536+Math.floor(z/.004),voisins=(x,z)=>{const o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=G.get(cl(x+a*.004,z+b*.004));if(q)o.push(...q)}return o.filter(([r,f])=>pres(r.X[f],r.Z[f],x,z))};
    for(const r of SO)for(const e of[0,r.X.length-1]){const c=cl(r.X[e],r.Z[e]);(G.get(c)||G.set(c,[]).get(c)).push([r,e,0])}
    for(const [r] of PT)for(const e of[0,r.X.length-1]){const c=cl(r.X[e],r.Z[e]);(G.get(c)||G.set(c,[]).get(c)).push([r,e,1])}
    // un tablier ne fait pas de bosse : l'altitude relevée (bruit de quelques dizaines de centimètres) est lissée sur une dizaine de mètres, extrémités gardées
    for(const [b] of PT){b.Yr=b.Y.slice();const n=b.Y.length,L=b.S[n-1]||1;if(n<3)continue;const Y=b.Y,S=b.S,l=Y.map((_,i)=>{let a=0,w=0;for(let j=0;j<n;j++){const d=(S[j]-S[i])/.004,q=Math.exp(-d*d/2);a+=q*Y[j];w+=q}return a/w}),d0=Y[0]-l[0],d1=Y[n-1]-l[n-1];b.Y=l.map((y,i)=>y+d0+(d1-d0)*S[i]/L)}
    // ouvrages : morceaux de pont qui se touchent
    const par=PT.map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},ix=new Map(PT.map(([r],i)=>[r,i]));
    const meme=(b,e,r,f)=>Math.abs((b.Yr||b.Y)[e]-(r.Yr||r.Y)[f])<.0015; // même niveau : un pont et la rue qui passe dessous peuvent finir au même point de la carte
    for(const [b] of PT)for(const e of[0,b.X.length-1])for(const [r,f2,p] of voisins(b.X[e],b.Z[e]))if(p&&r!==b&&meme(b,e,r,f2))par[f(ix.get(b))]=f(ix.get(r));
    const OUV=new Map();PT.forEach(([b,k],i)=>{const c=f(i);if(!OUV.has(c))OUV.set(c,{ponts:[],bouts:[]});OUV.get(c).ponts.push([b,k])});
    for(const O of OUV.values())for(const [b,k] of O.ponts)for(const e of[0,b.X.length-1]){const x=b.X[e],z=b.Z[e],v=voisins(x,z).filter(([r,f2])=>r!==b&&meme(b,e,r,f2));if(v.some(q=>q[2]))continue;const rues=v.filter(q=>!q[2]),g0=sol(x,z);let g=g0;
      // niveau de la rue : le relief juste au nœud tombe souvent dans un creux ou sur un bord ; on prend le plus haut jusqu'à 4 m sur la rue
      for(const [r,f2] of rues){const m=r.X.length,id=i=>f2?m-1-i:i;let s0=0;for(let i=1;i<m&&s0<.004;i++){const a=id(i-1),c=id(i),l=Math.hypot(r.X[c]-r.X[a],r.Z[c]-r.Z[a]);for(let q=.001;q<=.004+1e-9;q+=.001)if(q>s0&&q<=s0+l){const t=(q-s0)/l;g=Math.max(g,sol(r.X[a]+(r.X[c]-r.X[a])*t,r.Z[a]+(r.Z[c]-r.Z[a])*t))}s0+=l}}
      O.bouts.push({b,e,k,x,z,g0,g,d:b.Y[e]-g,rues})}
    // routes au sol, pour trouver ce qui passe sous un pont
    const GS=new Map();for(const r of SO)for(let i=1;i<r.X.length;i++){const a=Math.floor(Math.min(r.X[i],r.X[i-1])/.02),A=Math.floor(Math.max(r.X[i],r.X[i-1])/.02),c=Math.floor(Math.min(r.Z[i],r.Z[i-1])/.02),C=Math.floor(Math.max(r.Z[i],r.Z[i-1])/.02);for(let u=a;u<=A;u++)for(let w=c;w<=C;w++){const q=u*65536+w;(GS.get(q)||GS.set(q,[]).get(q)).push([r,i])}}
    const croise=(ax,az,bx,bz,cx,cz,dx,dz)=>{const den=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(Math.abs(den)<1e-14)return -1;const t=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/den,u=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/den;return t>0&&t<1&&u>0&&u<1?t:-1};
    const idw=(O,x,z,p)=>{let s=0,w=0;for(const B of O.bouts){const o=p>0?Math.max(0,B.d):Math.min(0,B.d),d=Math.hypot(x-B.x,z-B.z);if(d<1e-6)return o;const q=1/(d*d);s+=q*o;w+=q}return w?s/w:0};
    for(const O of OUV.values()){if(!O.bouts.length)continue;let lam=1;
      for(const [b] of O.ponts)for(let i=1;i<b.X.length;i++){const ax=b.X[i-1],az=b.Z[i-1],bx=b.X[i],bz=b.Z[i],vu=new Set();
        for(let u=Math.floor(Math.min(ax,bx)/.02);u<=Math.floor(Math.max(ax,bx)/.02);u++)for(let w=Math.floor(Math.min(az,bz)/.02);w<=Math.floor(Math.max(az,bz)/.02);w++)for(const [r,j] of GS.get(u*65536+w)||[]){if(vu.has(r.S[j]+r.X[j]))continue;vu.add(r.S[j]+r.X[j]);
          const t=croise(ax,az,bx,bz,r.X[j-1],r.Z[j-1],r.X[j],r.Z[j]);if(t<0)continue;const x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(O.bouts.some(B=>Math.hypot(x-B.x,z-B.z)<.004))continue;
          const g=sol(x,z),y=b.Y[i-1]+(b.Y[i]-b.Y[i-1])*t,h=y-g;if(h<.0025)continue;const req=Math.min(h,PASSAGE),dp=idw(O,x,z,1),dn=idw(O,x,z,-1);if(dp>1e-7)lam=Math.min(lam,Math.max(0,(h-dn-req)/dp))}}
      O.lam=lam}
    // deux ouvrages côte à côte (un pont et sa passerelle) : si la chaussée d'approche de l'un recouvre le bout de l'autre, ils arrivent au même niveau (29 déc. 2026, Saint-Benoît)
    {const BB=[];for(const O of OUV.values())for(const B of O.bouts)BB.push([B,O]);const niv=(B,O)=>B.g+(1-O.lam)*Math.max(0,B.d),NV=BB.map(([B,O])=>niv(B,O));
      BB.forEach(([B,O],i)=>{let H=NV[i];BB.forEach(([C,Q],j)=>{if(Q===O||Math.abs(C.x-B.x)>.01||Math.abs(C.z-B.z)>.01||NV[j]-C.g0<.00002)return;const R=Math.max(0,...C.rues.map(([r])=>r.w/2+((r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035?.0016:0)+.0002));
        if(Math.hypot(C.x-B.x,C.z-B.z)<R&&NV[j]>H+.0001&&NV[j]-NV[i]<.001)H=NV[j]});if(H>NV[i]){const y=B.g+B.d;B.g=H-(1-O.lam)*Math.max(0,y-H);B.d=y-B.g}})}
    for(const O of OUV.values()){if(!O.bouts.length)continue;const lam=O.lam;for(const [b] of O.ponts)b.Y=b.Y.map((y,i)=>y-lam*idw(O,b.X[i],b.Z[i],1)-idw(O,b.X[i],b.Z[i],-1));
      // ce qui reste au-dessus de la rue se rattrape par la chaussée d'approche, d'une rue à la suivante
      for(const B of O.bouts){const H0=B.g+(1-lam)*Math.max(0,B.d),h0=H0-B.g0;if(h0<.00002||CH29)continue; /* chaussees.js fait le raccord */const RAC=window.KwFX_ROUTIER&&!/[?&]rampes26=0/.test(location.search)?KwFX_ROUTIER.raccordPont(h0*1000,{categorie:'urbaine',pmax:PENTE}):null; /* chaussée d'approche en S (26 déc. 2026, KWélafé : « le raccordement aux ponts est mal réalisé ») : elle quitte le tablier en douceur et rejoint la rue sans cassure ; ?rampes26=0 rend la rampe droite d'avant */const vus=new Set(),file=B.rues.map(([r,e])=>[r,e,0]);
        while(file.length){const [r,e,s0]=file.shift();if(vus.has(r)||r.pos||r.t>=8)continue;vus.add(r);const tro=(r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035,R=r.w/2+(tro?.0016:0)+.0002,P=[],m=r.X.length,id=i=>e?m-1-i:i;let s=s0,fin=false;
          for(let i=0;i<m&&!fin;i++){const j=id(i),jp=i?id(i-1):j,l=i?Math.hypot(r.X[j]-r.X[jp],r.Z[j]-r.Z[jp]):0,c=i?Math.max(1,Math.ceil(l/.002)):0;
            for(let t=i?1:0;t<=c;t++){const u=c?t/c:0,px=r.X[jp]+(r.X[j]-r.X[jp])*u,pz=r.Z[jp]+(r.Z[j]-r.Z[jp])*u,g=sol(px,pz),sa=s+l*u,of=RAC?RAC.f(sa*1000)/1000:h0-PENTE*sa,H=Math.max(g,Math.min(H0-h0+of,g+of));P.push(px,pz,H,g);if(H-g<.00002&&sa>0){fin=true;break}}s+=l}
          if(P.length>=8)RAMPES.push({k:B.k,P,R,deb:s0===0,de:[B.x,B.z,H0-B.g,lam],racc:RAC?Math.round(RAC.longueur):0});if(!fin&&s<(RAC?RAC.longueur/1000:h0/PENTE)){const x=r.X[id(m-1)],z=r.Z[id(m-1)];for(const [q,f2,p] of voisins(x,z))if(!p&&q!==r)file.push([q,f2,s])}}}}
    // la chaussée relevée : tout ce qui se pose sur le sol (rues, marcheur, véhicules) la suit
    for(const R of RAMPES){const P=R.P;R.N=[];for(let i=0;i<P.length;i+=4)R.N.push(solNu(P[i],P[i+1]))} // la chaussée relevée suit la pente du relief en travers, comme les autres rues
    const RG=new Map(),rc=(x,z)=>Math.floor(x/.01)*65536+Math.floor(z/.01);
    for(const R of RAMPES){const P=R.P;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.length;i+=4){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+1]);z1=Math.max(z1,P[i+1])}
      const RT=R.R+TALUS;for(let a=Math.floor((x0-RT)/.01);a<=Math.floor((x1+RT)/.01);a++)for(let c=Math.floor((z0-RT)/.01);c<=Math.floor((z1+RT)/.01);c++){const q=a*65536+c;(RG.get(q)||RG.set(q,[]).get(q)).push(R)}}
    if(RAMPES.length)SOLS.push((x,z)=>{const q=RG.get(rc(x,z));if(!q)return -1;let h=-1;for(const R of q){const P=R.P;for(let i=4;i<P.length;i+=4){const ax=P[i-4],az=P[i-3],dx=P[i]-ax,dz=P[i+1]-az,l2=dx*dx+dz*dz||1e-12,t0=((x-ax)*dx+(z-az)*dz)/l2;if(t0<-.02&&i===4||t0>1.02&&i===P.length-4)continue;const t=clamp(t0,0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<R.R+TALUS){const k=i/4,y=P[i-2]+(P[i+2]-P[i-2])*t,g=P[i-1]+(P[i+3]-P[i-1])*t,nu=R.N[k-1]+(R.N[k]-R.N[k-1])*t,tt=Math.min(TALUS,Math.max(0,y-nu)*PENTE_TALUS);if(d>=R.R+tt)continue;const yt=solNu(x,z)+(y-nu)*(d<R.R?1:1-(d-R.R)/tt);if(yt>h)h=yt}}}return h});
  }

  /* plateforme des rues (26 déc. 2026, contrôle de toutes les rues demandé par KWélafé, méthode du labo Voirie péi : une chaussée a un profil en long régulier).
     Le relief laser a un point tous les 6 m : une rue posée dessus prenait ses ressauts (plateaux puis marches de 50 cm à 2 m sur un mètre). Sous les rues et
     jusqu'à une maille et demie de leurs bords, le relief est lissé (environ 9 m), sans dépasser 1,50 m d'écart avec la mesure. On ne touche à rien à moins de
     4 m d'un bâtiment (à moitié jusqu'à 7 m), ni près d'un pont, d'une route relevée, d'un monument, du front de mer, du Jardin de l'État, des gares et des terrains de sport. */
  const PLAT={n:0,max:0};
  // ce que le relief ne doit pas perdre sous les rues : monuments, ponts, routes relevées, voie du train, front de mer, Jardin de l'État, gares et terrains
  let PRT=RUES26?await (async()=>{const prot=[],pg=new Map(),pc=(x,z)=>Math.floor(x/.02)*65536+Math.floor(z/.02);
    const proteger=(x,z,r,pt)=>{prot.push([x,z,r,pt]);for(let a=Math.floor((x-r)/.02);a<=Math.floor((x+r)/.02);a++)for(let b=Math.floor((z-r)/.02);b<=Math.floor((z+r)/.02);b++){const c=a*65536+b;(pg.get(c)||pg.set(c,[]).get(c)).push(prot.length-1)}};
    for(const m of MONU)proteger(m.x,m.z,Math.max(m.l,m.p)*.00075+.012);
    for(const [mx,mz,,,R] of PERRON)proteger(mx,mz,R+.01);proteger(TERR.mx,TERR.mz,.06);
    const zs=[];for(const pose of[tele,sports,gare])if(pose)for(const [zx,zz,zr] of pose.zones)zs.push([zx,zz,zr+.01]);const dansZone=(x,z)=>zs.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
    for(const L of RU)for(const r of L)if(r.pos>0)for(const e of[0,r.X.length-1])proteger(r.X[e],r.Z[e],.03,1);
    for(const L of RU)for(const r of L)if(r.pos>0&&r.t<8){const E=echant(r,.008);for(let q=0;q<E.X.length;q++)proteger(E.X[q],E.Z[q],r.w/2+.012,1)} // sous un pont : le passage garde sa hauteur
    for(const R of RAMPES)for(let i=0;i<R.P.length;i+=16)proteger(R.P[i],R.P[i+1],.02);
    if(!autre)try{const vo=await (await fetch(base+'voie.json')).json();for(let i=0;i<vo.p.length;i+=3)proteger(vo.X0+vo.p[i][0]/1000,vo.Z0+vo.p[i][1]/1000,.04)}catch(e){}
    const protege=(x,z,dur)=>{for(const k of pg.get(pc(x,z))||[]){const [px,pz,r,pt]=prot[k];if(!(dur&&pt)&&Math.hypot(x-px,z-pz)<r)return true}return cache(x,z)||solFM(x,z)>0||solJE(x,z)>0||!!routes&&routes.surVille(x,z)!=null};
    const MP=new Uint8Array(VX*VZ),MZ=new Uint8Array(VX*VZ),nx_=k=>X0+(k%VX)*PX,nz_=k=>Z0+Math.floor(k/VX)*PZ,mp=k=>{if(!MP[k])MP[k]=TFIN&&TFIN.garde(k)||PORT&&PORT.garde(k)||protege(nx_(k),nz_(k))?2:1;return MP[k]===2},mz=k=>{if(!MZ[k])MZ[k]=dansZone(nx_(k),nz_(k))?2:1;return MZ[k]===2}; // un point du relief : protégé, dans une zone (mémorisé : servi au lissage et aux rues des Hauts)
    return{protege,dansZone,mp,mz,dur:k=>TFIN&&TFIN.garde(k)||PORT&&PORT.garde(k)||protege(nx_(k),nz_(k),true), /* sans les abords des ponts */noeud:k=>mp(k)||mz(k)}})():null;
  if(RUES26&&!/[?&]plateforme=0/.test(location.search)){const N0=FH.slice(),{mp,mz}=PRT;
    const poids=new Map(); // point du relief -> poids du lissage (1 sur la chaussée, 0 à 1,5 maille au-delà du bord)
    for(const L of RU)for(const r of L){if(r.pos!==0||r.t>=5||r.X.length<2)continue;const hw=r.w/2+((r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035?.0016:0),R=hw+PX*1.5;
      for(let i=1;i<r.X.length;i++){const ax=r.X[i-1],az=r.Z[i-1],dx=r.X[i]-ax,dz=r.Z[i]-az,l2=dx*dx+dz*dz||1e-12;
        for(let gj=Math.max(2,Math.ceil((Math.min(az,az+dz)-R-Z0)/PZ));gj<=Math.min(VZ-3,Math.floor((Math.max(az,az+dz)+R-Z0)/PZ));gj++)for(let gi=Math.max(2,Math.ceil((Math.min(ax,ax+dx)-R-X0)/PX));gi<=Math.min(VX-3,Math.floor((Math.max(ax,ax+dx)+R-X0)/PX));gi++){
          const x=X0+gi*PX,z=Z0+gj*PZ,t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d>R)continue;const w=1-ss(hw,R,d),k=gj*VX+gi;if(w>(poids.get(k)||0))poids.set(k,w)}}}
    // lissage du relief autour des rues : deux passes d'un noyau 1-4-6-4-1 (environ 9 m), lu sur le relief d'origine
    const NK=[1,4,6,4,1],lisse1=new Map(),lis=(src,k)=>{let a=0;for(let b=-2;b<=2;b++){let c=0;for(let u=-2;u<=2;u++)c+=NK[u+2]*src(k+b*VX+u);a+=NK[b+2]*c}return a/256};
    const etendu=new Set();for(const k of poids.keys())for(let b=-2;b<=2;b++)for(let u=-2;u<=2;u++)etendu.add(k+b*VX+u);
    for(const k of etendu){const x=k%VX,y=Math.floor(k/VX);if(x<2||y<2||x>VX-3||y>VZ-3){lisse1.set(k,N0[k]);continue}lisse1.set(k,lis(q=>N0[q],k))}
    for(const [k,w] of poids){if(MER[k]<200)continue;const x=X0+(k%VX)*PX,z=Z0+Math.floor(k/VX)*PZ;if(mp(k))continue;
      // terrains de sport et gares : leur creux garde la main, et le relief ne bouge pas à moins de deux mailles d'un point creusé
      if(mz(k)){let cr=false;for(const [a,b] of[[0,0],[PX,0],[-PX,0],[0,PZ],[0,-PZ],[2*PX,0],[-2*PX,0],[0,2*PZ],[0,-2*PZ],[PX,PZ],[-PX,PZ],[PX,-PZ],[-PX,-PZ]])if([tele,sports,gare].some(q=>q&&q.creux(x+a,z+b)!=null)){cr=true;break}if(cr)continue}
      let db=1e9;for(const [a,b] of[[0,0],[.003,0],[-.003,0],[0,.003],[0,-.003],[.006,0],[-.006,0],[0,.006],[0,-.006]])if(toitEn(x+a,z+b)>0)db=Math.min(db,Math.hypot(a,b));const wb=db===0?0:db<.004?.0:db<.007?.5:1;if(!wb)continue;
      const S=lis(q=>lisse1.has(q)?lisse1.get(q):N0[q],k),v=N0[k]+clamp(w*wb*(S-N0[k]),-.0015,.0015);if(Math.abs(v-N0[k])<1e-5)continue;FH[k]=v;PLAT.n++;PLAT.max=Math.max(PLAT.max,Math.abs(v-N0[k])*1000)}}
  /* rues des Hauts relevées au laser (26 déc. 2026, KWélafé : « relever une à une les rues les plus penchées des Hauts de Saint-Denis »).
     Le relief n'a qu'un point tous les 6,3 m : sur un versant à 40 %, une rue de 6 m posée dessus penchait de 2 m en travers, comme le versant.
     Les 3 137 rues au-dessus de 150 m ont été relevées une à une sur le laser de l'IGN (LiDAR HD, 50 cm, outils/papang-aujourdhui/rues_hauts.py) :
     tous les 2 m, la hauteur de la chaussée à l'axe et son dévers (plafonné à 8 %). La rue est posée sur ce plan ; les points du relief qui la portent vont au plan : ils descendent côté amont (déblai)
     et remontent côté aval (remblai, 4 m au plus) ; où le relief ne peut pas suivre (maison, rue voisine plus basse), un talus (1 pour 1,5) rejoint le relief, ou un mur de basalte au-delà de 60 cm.
     Sous une maison, le relief ne descend pas à plus de 1,10 m sous son pied ; à côté, son soubassement descend avec le déblai ; rien ne bouge près d'un pont, d'un monument ou d'une zone relevée ; une rue qui rejoint une rue non relevée y revient sur 15 m. ?hauts=0 : sans. */
  const RH={rues:0,stations:0,abaisses:0,remblais:0,max:0,reste:0,hist:[0,0,0,0,0],P:[],TAL:.003,MUR:.0006};
  const RHON=!/[?&]hauts=0/.test(location.search);RH.actif=RHON; // ?hauts=0 : les relevés sont lus (pour comparer) mais la ville reste comme avant
  if(RUES26&&!NO_){let J=null,B=null;try{J=await (await fetch(base+'rues-hauts.json')).json();B=await octets(base+'rues-hauts.png')}catch(e){}const t0=performance.now();
    if(J&&B){const pas=J.pas,TAL=RH.TAL,PT=1.5,{protege,dansZone}=PRT;
      for(const e of J.rues){const r=RU[e.k]&&RU[e.k][e.i];if(!r||r.pos!==0||Math.abs(r.X[0]-e.x)>2e-5||Math.abs(r.Z[0]-e.z)>2e-5)continue;
        let n=e.n;const S=r.S,Lr=S[S.length-1],X=new Float64Array(n),Z=new Float64Array(n),H=new Float64Array(n),D=new Float64Array(n),W=new Float64Array(n),NX=new Float64Array(n),NZ=new Float64Array(n);let h=e.h0,j=1;
        for(let q=0;q<n;q++){const p=(e.p+q)*4;if(q)h+=B.p[p]*256+B.p[p+1]-32768;H[q]=h*1e-6;D[q]=(B.p[p+2]-128)/1000;const s=Math.min(q*pas,Lr);while(j<S.length-1&&S[j]<=s)j++;const l=S[j]-S[j-1]||1e-9,f=clamp((s-S[j-1])/l,0,1);X[q]=r.X[j-1]+(r.X[j]-r.X[j-1])*f;Z[q]=r.Z[j-1]+(r.Z[j]-r.Z[j-1])*f}
        if(n>2&&Math.hypot(X[n-1]-X[n-2],Z[n-1]-Z[n-2])<.0005){const m=n-2;X[m]=X[n-1];Z[m]=Z[n-1];H[m]=H[n-1];D[m]=D[n-1];n--} // dernier point à quelques millimètres de l'avant-dernier : un seul (sinon la pente entre les deux s'emballe)
        for(let q=0;q<n;q++){const a=Math.max(0,q-1),b=Math.min(n-1,q+1),tx=X[b]-X[a],tz=Z[b]-Z[a],l=Math.hypot(tx,tz)||1;NX[q]=-tz/l;NZ[q]=tx/l}
        const tro=(r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035;RH.P.push({r,k:e.k,n,X,Z,H,D,W,NX,NZ,R:r.w/2+(tro?.0016:0)+.0002});RH.stations+=n}
      RH.rues=RH.P.length;
      // une rue relevée qui rejoint une rue au sol non relevée ou un pont y revient sur 15 m ; une impasse ou un chemin ne la font pas revenir
      const RV=new Set(RH.P.map(P=>P.r)),bc=(x,z)=>Math.floor(x/.003)*65536+Math.floor(z/.003),NR=new Map();
      for(const L of RU)for(const r of L){if(RV.has(r)||r.X.length<2||(r.pos?r.t>=8:r.t>=5))continue;for(const e of[0,r.X.length-1]){const c=bc(r.X[e],r.Z[e]);(NR.get(c)||NR.set(c,[]).get(c)).push(r.X[e],r.Z[e])}}
      const autre=(x,z)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=NR.get(bc(x+a*.003,z+b*.003));if(L)for(let i=0;i<L.length;i+=2)if(Math.hypot(L[i]-x,L[i+1]-z)<.003)return true}return false};
      const ZE=new Map(),dehors=(x,z)=>x<X0+2*PX||z<Z0+2*PZ||x>X1-2*PX||z>Z1-2*PZ; // hors de la carte fine de la ville : la rue garde le relief de l'île
      const lisiere=(x,z)=>[[.2,0],[-.2,0],[0,.2],[0,-.2]].some(([a,c])=>{const u=x+a,v=z+c;return u<X0||v<Z0||u>X1||v>Z1||ABS.has(Math.floor((u-X0)/LX)+'_'+Math.floor((v-Z0)/LZ))}); // à moins de 200 m d'une dalle absente
      const poids=()=>{for(const P of RH.P){const n=P.n,zero=ZE.get(P)||new Uint8Array(n);ZE.set(P,zero);for(let q=0;q<n;q++){const x=P.X[q],z=P.Z[q];if(protege(x,z)||dehors(x,z))zero[q]=1;else if(lisiere(x,z)&&[-P.R,0,P.R].every(f=>P.H[q]+P.D[q]*f-solNu(x+P.NX[q]*f,z+P.NZ[q]*f)>.003)){zero[q]=1;RH.bord=(RH.bord||0)+1} /* le relief est plus de 3 m sous toute la chaussée : au bord de la ville il rejoint celui de l'île, la rue descend avec lui (Dioré, 29 déc. 2026) */else if(dansZone(x,z))for(const f of[0,-P.R,P.R,-P.R-TAL,P.R+TAL])if([tele,sports,gare].some(o=>o&&o.creux(x+P.NX[q]*f,z+P.NZ[q]*f)!=null)){zero[q]=1;break}} /* terrain de sport, gare : la rue y garde le sol de la ville */if(autre(P.X[0],P.Z[0]))zero[0]=1;if(autre(P.X[n-1],P.Z[n-1]))zero[n-1]=1;
        let d=1e9;for(let q=0;q<n;q++){d=zero[q]?0:d+pas;P.W[q]=d}d=1e9;for(let q=n-1;q>=0;q--){d=zero[q]?0:d+pas;P.W[q]=ss(0,.015,Math.min(P.W[q],d))}}};poids();
      // carrefours (trois rues ou plus) : la rue qui continue tout droit, la plus large, garde son plan ; les autres prennent sa surface à leur bouche et la rejoignent en 10 m
      {const FI=new Map();for(const P of RH.P)for(const e of[0,P.n-1]){const c=bc(P.X[e],P.Z[e]);(FI.get(c)||FI.set(c,[]).get(c)).push([P,e])}
        const prolonge=(P,x,z)=>{let best=null;for(let q=1;q<P.n;q++){const ax=P.X[q-1],az=P.Z[q-1],dx=P.X[q]-ax,dz=P.Z[q]-az,l=Math.hypot(dx,dz)||1e-9;if(Math.hypot(ax-x,az-z)>.03)continue;const t=clamp(((x-ax)*dx+(z-az)*dz)/(l*l),0,1),px=ax+dx*t,pz=az+dz*t,e=Math.hypot(px-x,pz-z);if(!best||e<best[0]){const al=((x-px)*dx+(z-pz)*dz)/l,d=(x-px)*(-dz/l)+(z-pz)*(dx/l),H=P.H[q-1]+(P.H[q]-P.H[q-1])*t,D=P.D[q-1]+(P.D[q]-P.D[q-1])*t;best=[e,H+(P.H[q]-P.H[q-1])/l*al+D*d]}}return best};
        const vu=new Set();RH.carrefours=0;
        for(const L of FI.values())for(const [P,e] of L){if(vu.has(P.n*1e7+e+P.X[e]))continue;const x=P.X[e],z=P.Z[e],grp=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [Q,f] of FI.get(bc(x+a*.003,z+b*.003))||[])if(Math.hypot(Q.X[f]-x,Q.Z[f]-z)<.003){grp.push([Q,f]);vu.add(Q.n*1e7+f+Q.X[f])}
          if(grp.length===2){const [[A,ea],[B2,eb]]=grp;if(A===B2)continue;const sg=A.NX[ea]*B2.NX[eb]+A.NZ[ea]*B2.NZ[eb]<0?-1:1,h0=(A.H[ea]+B2.H[eb])/2,d0=(A.D[ea]+sg*B2.D[eb])/2; // une rue qui en continue une autre : les deux bouts se rejoignent sur 6 m
            for(const [C,f,dd] of[[A,ea,d0],[B2,eb,sg*d0]]){const dh=h0-C.H[f],dv=dd-C.D[f];for(let k=0;k<C.n&&k*pas<.006;k++){const q=f?C.n-1-k:k,fr=1-ss(0,.006,k*pas);C.H[q]+=dh*fr;C.D[q]+=dv*fr}}continue}
          if(grp.length<3)continue;RH.carrefours++;const dir=([Q,f])=>{const g=f?Math.max(0,f-3):Math.min(Q.n-1,3),dx=Q.X[g]-Q.X[f],dz=Q.Z[g]-Q.Z[f],l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]};
          let m=null;for(let a=0;a<grp.length;a++)for(let b=a+1;b<grp.length;b++){const u=dir(grp[a]),v=dir(grp[b]),sc=grp[a][0].R+grp[b][0].R-(u[0]*v[0]+u[1]*v[1])*.003;if(!m||sc>m[0])m=[sc,grp[a][0],grp[b][0]]}
          const M=[m[1],m[2]],Rm=Math.max(m[1].R,m[2].R),Lz=Rm+.01;
          for(const [C,f] of grp){if(M.includes(C))continue;const hw=C.r.w/2;for(let k=0;k<C.n;k++){const q=f?C.n-1-k:k,sd=Math.min(k*pas,C.n*pas);if(sd>Lz)break;const fr=ss(Rm,Lz,sd),at=(x,z)=>{let b=null;for(const Q of M){const r=prolonge(Q,x,z);if(r&&(!b||r[0]<b[0]))b=r}return b?b[1]:null};
            const x=C.X[q],z=C.Z[q],ha=at(x+C.NX[q]*hw,z+C.NZ[q]*hw),hb=at(x-C.NX[q]*hw,z-C.NZ[q]*hw),h0=at(x,z);if(ha===null||hb===null||h0===null)continue;
            C.H[q]=h0+(C.H[q]-h0)*fr;C.D[q]=(ha-hb)/(2*hw)+(C.D[q]-(ha-hb)/(2*hw))*fr}}}}
      const plan=(P,q,t,d)=>{const H=P.H[q-1]+(P.H[q]-P.H[q-1])*t,D=P.D[q-1]+(P.D[q]-P.D[q-1])*t;return H+D*d};
      if(RHON){
      // le relief épouse la chaussée. La chaussée est un plan (pente en long, dévers) : si les trois points d'un triangle du relief sont sous ce plan prolongé,
      // tout le triangle l'est. Chaque point du relief dont un triangle porte la chaussée va donc au plan, à sa place : il descend côté amont (déblai), remonte côté aval
      // (remblai, couvert par la photo du sol comme un talus naturel). Deux rues qui se partagent un point : il prend la plus basse des deux, aucune n'est recouverte.
      {const N0=FH.slice(),fixe=new Uint8Array(VX*VZ),vu=new Uint8Array(VX*VZ),BAS=.03,HAUT=.004;
        const tri=(x,z)=>{const a=clamp((x-X0)/PX,0,VX-1.001),b=clamp((z-Z0)/PZ,0,VZ-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*VX+i;return u+v<=1?[k,k+1,k+VX]:[k+VX+1,k+VX,k+1]};
        // une rue au sol non relevée (bas de la ville, rue refusée au relevé) garde le relief sous elle : on ne lui fait ni marche ni bosse
        const CE=new Set(),ce=(x,z)=>Math.floor(x/.05)*65536+Math.floor(z/.05);for(const P of RH.P)for(let q=0;q<P.n;q+=5)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)CE.add(ce(P.X[q]+a*.05,P.Z[q]+b*.05));
        for(const L of RU)for(const r of L){if(RV.has(r)||r.pos||r.t>=5||r.X.length<2||!r.X.some((x,i)=>CE.has(ce(x,r.Z[i]))))continue;const E=echant(r,.003),hw=r.w/2+((r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035?.0016:0);for(let q=0;q<E.X.length;q++){const a0=Math.max(0,q-1),a1=Math.min(E.X.length-1,q+1),tx=E.X[a1]-E.X[a0],tz=E.Z[a1]-E.Z[a0],tl=Math.hypot(tx,tz)||1,o=[-tz/tl,tx/tl];for(const f of[-hw,0,hw])for(const k of tri(E.X[q]+o[0]*f,E.Z[q]+o[1]*f)){fixe[k]=1;vu[k]=1}}}
        const epouser=()=>{FH.set(N0);RH.abaisses=RH.remblais=RH.reste=0;RH.max=0;RH.hist=[0,0,0,0,0];const CIB=new Map();
        const libre=k=>{if(vu[k])return!fixe[k];vu[k]=1;fixe[k]=MER[k]<200||PRT.mp(k)||PRT.mz(k)&&pres2(X0+(k%VX)*PX,Z0+Math.floor(k/VX)*PZ)?1:0;return!fixe[k]}; /* une zone de gare ou de terrain ne tient que les points à moins de deux mailles d'un creux */
        let nc=0;const pres2=(x,z)=>{for(const [a,b] of[[0,0],[PX,0],[-PX,0],[0,PZ],[0,-PZ],[2*PX,0],[-2*PX,0],[0,2*PZ],[0,-2*PZ],[PX,PZ],[-PX,PZ],[PX,-PZ],[-PX,-PZ]])if([tele,sports,gare].some(q=>q&&q.creux(x+a,z+b)!=null))return true;return false}; // terrain de sport, gare : le relief n'y remonte pas
        for(const P of RH.P){const R=P.R-.0002,nd=Math.max(2,Math.ceil(2*R/.0015));for(let q=1;q<P.n;q++){const ax=P.X[q-1],az=P.Z[q-1],dx=P.X[q]-ax,dz=P.Z[q]-az,l=Math.hypot(dx,dz)||1e-9,tx=dx/l,tz=dz/l,nx=-tz,nz=tx,gr=(P.H[q]-P.H[q-1])/l;
          for(const t of[0,1]){if(t===0&&q>1)continue;const x0=ax+dx*t,z0=az+dz*t,w=P.W[q-1]+(P.W[q]-P.W[q-1])*t,H=P.H[q-1]+(P.H[q]-P.H[q-1])*t,D=P.D[q-1]+(P.D[q]-P.D[q-1])*t;if(w<.02)continue;
            for(let a=0;a<=nd;a++){const d=-R+2*R*a/nd,x=x0+nx*d,z=z0+nz*d;nc++;for(const k of tri(x,z)){const kx=X0+(k%VX)*PX-x0,kz=Z0+Math.floor(k/VX)*PZ-z0,y=H+gr*(kx*tx+kz*tz)+D*(kx*nx+kz*nz)-.00002,c=N0[k]-w*(N0[k]-y);if(!CIB.has(k)||c<CIB.get(k))CIB.set(k,c)}}}}}
        for(const [k,c] of CIB){if(!libre(k)){RH.reste++;continue}const x=X0+(k%VX)*PX,z=Z0+Math.floor(k/VX)*PZ,pres=[[0,0],[.003,0],[-.003,0],[0,.003],[0,-.003]].some(([a,b])=>toitEn(x+a,z+b)>0);
          if(c>N0[k]+1e-6){if(pres||pres2(x,z))continue;FH[k]=Math.min(c,N0[k]+HAUT);RH.remblais++;continue} // côté aval : le relief remonte jusqu'au bord de la chaussée (4 m au plus, jamais contre une maison), on le voit comme un talus naturel
          const v=Math.max(N0[k]-BAS,c,toitEn(x,z)>0?Math.min(N0[k],basePres(x,z,0)-.0011):-1);if(v>=N0[k]-1e-7){RH.reste++;continue}FH[k]=v;RH.abaisses++;RH.max=Math.max(RH.max,(N0[k]-v)*1000);const dm=(N0[k]-v)*1000;RH.hist[dm<.5?0:dm<1?1:dm<2?2:dm<4?3:4]++} // sous une maison, pas plus de 1,10 m sous son pied ; à côté, si le déblai passe sous un mur, le mur descend avec lui (geoBat)
        RH.contraintes=nc};epouser();
        let tenus=0;for(const P of RH.P){const R=P.R-.0002;for(let q=0;q<P.n;q++){if(P.W[q]<.02)continue;for(const f of[0,-R,R])if(solNu(P.X[q]+P.NX[q]*f,P.Z[q]+P.NZ[q]*f)-(P.H[q]+P.D[q]*f)>.0003){tenus++;break}}}
        RH.tenus=tenus}
      // la chaussée relevée et son talus de remblai : tout ce qui se pose sur le sol les suit
      const GP=RH.P,gc=(x,z)=>Math.floor(x/.01)*65536+Math.floor(z/.01);let G=cases(),PQ=colonnes(2);
      for(let p=0;p<GP.length;p++)for(let P=GP[p],q=1;q<P.n;q++){const m=P.R+TAL,s=PQ.ajouter(p,q),x0=Math.min(P.X[q-1],P.X[q])-m,x1=Math.max(P.X[q-1],P.X[q])+m,z0=Math.min(P.Z[q-1],P.Z[q])-m,z1=Math.max(P.Z[q-1],P.Z[q])+m;for(let a=Math.floor(x0/.01);a<=Math.floor(x1/.01);a++)for(let b=Math.floor(z0/.01);b<=Math.floor(z1/.01);b++)G.ajouter(a*65536+b,s)}
      G=G.finir();PQ=PQ.finir();
      RH.surface=(x,z)=>{const C=G.chercher(gc(x,z));if(C<0)return -1;let h=-1;for(let i=G.D[C],fin=G.D[C+1];i<fin;i++){const o=G.L[i]*2,P=GP[PQ[o]],q=PQ[o+1],ax=P.X[q-1],az=P.Z[q-1],dx=P.X[q]-ax,dz=P.Z[q]-az,l2=dx*dx+dz*dz||1e-12,l=Math.sqrt(l2),t0=((x-ax)*dx+(z-az)*dz)/l2,dep=Math.max(-t0,t0-1)*l;if(l<.0002||t0<0&&q===1||t0>1&&q===P.n-1||dep>.0008)continue; // au-delà du bout du segment : c'est le voisin qui répond (dans un virage, jusqu'à 80 cm, la pente du segment prolongée)
        const t=t0,px=ax+dx*t,pz=az+dz*t,nx=-dz/l,nz=dx/l,d=(x-px)*nx+(z-pz)*nz,ad=Math.abs(d);if(ad>=P.R+TAL)continue;
        const w=clamp(P.W[q-1]+(P.W[q]-P.W[q-1])*t,0,1);if(w<.001)continue;if(ad<P.R){const g=solNu(x,z),y=plan(P,q,t,d);h=Math.max(h,g-w*(g-y));continue}
        const sg=d<0?-1:1,ex=px+nx*sg*P.R,ez=pz+nz*sg*P.R,ge=solNu(ex,ez),f=w*(plan(P,q,t,sg*P.R)-ge);if(f<=0||f>RH.MUR)continue; /* plus de 60 cm : un mur, on n'y marche pas */const tt=Math.min(TAL,f*PT);if(ad>=P.R+tt)continue;h=Math.max(h,solNu(x,z)+f*(1-(ad-P.R)/tt))}return h};
      RH.surface.route=true;SOLS.push(RH.surface)}RH.ms=Math.round(performance.now()-t0)}}
  /* profil en long des rues de la ville basse (26 déc. 2026, KWélafé : « de grosses bosses, des successions de bosses » ; l'ingénieur routier du labo Voirie péi, KwFX_ROUTIER).
     Une vraie rue n'est pas posée sur le relief, elle est dessinée : pentes droites et raccords de grand rayon (catégories urbaine et desserte du cahier des charges),
     à 1 m au plus du relief laser (30 cm le long d'un bâtiment). Les bouts de rue qui se touchent prennent la même hauteur (carrefour tenu) ; ce qui est protégé
     (ponts, rampes, monuments, rues des Hauts, zones relevées) garde son relief. Le relief sous la chaussée va à ce profil, comme un terrassement. ?profil=0 : sans. */
  const PROF={actif:false,rues:0,points:0,noeuds:0,max:0,avant:{bosses:0,successions:0,marches:0},apres:{bosses:0,successions:0,marches:0}};
  if(RUES26&&window.KwFX_ROUTIER&&!/[?&]profil=0/.test(location.search)){const t0=performance.now(),KR=window.KwFX_ROUTIER,RVs=new Set(RH.P.map(P=>P.r)),N0=FH.slice(),RHs=RH.surface||null;PROF.actif=true;
    const tro=r=>(r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035,rues=[];
    for(const L of RU)for(const r of L){if(r.pos!==0||r.t>=5||r.X.length<2||r.L<.004||RVs.has(r))continue;if(r.X.every((x,i)=>cache(x,r.Z[i])))continue;rues.push(r)}
    const NB=new Map(),nc=(x,z)=>Math.round(x/.003)*65536+Math.round(z/.003);
    const noeud=(x,z)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=NB.get(nc(x,z)+a*65536+b);if(L)for(const N of L)if(Math.hypot(N.x-x,N.z-z)<.003)return N}const c=nc(x,z),N={x,z,h:[]};(NB.get(c)||NB.set(c,[]).get(c)).push(N);return N};
    for(const r of rues){const E=echant(r,.002),n=E.X.length,hw=r.w/2+(tro(r)?.0016:0),S=new Float64Array(n),G=new Float64Array(n),T=new Float64Array(n),tenu=new Int8Array(n);
      for(let q=0;q<n;q++){const a=Math.max(0,q-1),b=Math.min(n-1,q+1),tx=E.X[b]-E.X[a],tz=E.Z[b]-E.Z[a],l=Math.hypot(tx,tz)||1,nx=-tz/l,nz=tx/l,x=E.X[q],z=E.Z[q],h=r.w/2;S[q]=E.S[q]*1000;
        G[q]=(solNu(x,z)*2+solNu(x+nx*h,z+nz*h)+solNu(x-nx*h,z-nz*h))/4*1000; // terrain sous la chaussée : l'axe et ses deux bords
        let pres=false;for(const f of[hw+.001,hw+.003,-hw-.001,-hw-.003])if(toitEn(x+nx*f,z+nz*f)>0){pres=true;break}T[q]=pres?.3:1;
        if(PRT.protege(x,z)||RHs&&RHs(x,z)>=0)tenu[q]=1}
      r._prof={E,S,G,T,tenu,hw,A:noeud(E.X[0],E.Z[0]),B:noeud(E.X[n-1],E.Z[n-1])};r._prof.A.h.push(G[0]);r._prof.B.h.push(G[n-1])}
    for(const L of NB.values())for(const N of L){N.m=N.h.reduce((a,b)=>a+b,0)/N.h.length;if(N.h.length>1)PROF.noeuds++}
    // les rues principales d'abord ; une rue qui débouche au milieu d'une rue déjà dessinée (carrefour en T) prend sa hauteur à cet endroit
    rues.sort((a,b)=>a.im-b.im||b.L-a.L);const SG=new Map(),sk=(x,z)=>Math.floor(x/.01)*65536+Math.floor(z/.01);
    const rueSous=(x,z,soi)=>{let best=null;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [o,q] of SG.get(sk(x,z)+a*65536+b)||[]){if(o===soi)continue;const P=o._prof,E=P.E,ax=E.X[q-1],az=E.Z[q-1],dx=E.X[q]-ax,dz=E.Z[q]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1e-12),0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<P.hw+.001&&(!best||d<best[0]))best=[d,P.Y[q-1]+(P.Y[q]-P.Y[q-1])*t]}return best?best[1]:null};
    const hauteur=(N,soi)=>{if(N.y==null){const hr=RHs?RHs(N.x,N.z):-1;if(hr>=0){N.y=hr*1000;return N.y} /* une rue des Hauts relevée au laser : sa chaussée fait foi */const t=rueSous(N.x,N.z,soi);N.y=t!=null?t:N.m;if(t!=null)PROF.enT=(PROF.enT||0)+1}return N.y};
    let ix=0;for(const r of rues){const P=r._prof,n=P.S.length,fixes=[{i:0,y:hauteur(P.A,r)},{i:n-1,y:hauteur(P.B,r)}];for(let q=1;q<n-1;q++)if(P.tenu[q])fixes.push({i:q,y:P.G[q]});
      const R=KR.profil(P.S,P.G,{categorie:r.im<=3?'urbaine':'desserte',tol:P.T,fixes});P.Y=R.Y;PROF.rues++;PROF.points+=n;
      for(let q=1;q<n;q++){const c=sk((P.E.X[q]+P.E.X[q-1])/2,(P.E.Z[q]+P.E.Z[q-1])/2);(SG.get(c)||SG.set(c,[]).get(c)).push([r,q])}
      for(const c of['bosses','successions','marches']){PROF.avant[c]+=R.stats.avant[c];PROF.apres[c]+=R.stats.apres[c]}if(++ix%300===0)await new Promise(f=>setTimeout(f,0))}
    // le relief sous la chaussée va au profil : pleinement jusqu'à une maille et demie du bord (plate-forme), puis en fondu sur une maille
    const CIB=new Map();
    for(const r of rues){const P=r._prof,E=P.E,n=E.X.length,R0=P.hw+PX*1.45,R1=P.hw+PX*2.4; // tout triangle du relief qui porte la chaussée a ses trois points au profil
      for(let q=1;q<n;q++){const ax=E.X[q-1],az=E.Z[q-1],dx=E.X[q]-ax,dz=E.Z[q]-az,l2=dx*dx+dz*dz||1e-12;
        for(let gj=Math.max(2,Math.ceil((Math.min(az,az+dz)-R1-Z0)/PZ));gj<=Math.min(VZ-3,Math.floor((Math.max(az,az+dz)+R1-Z0)/PZ));gj++)for(let gi=Math.max(2,Math.ceil((Math.min(ax,ax+dx)-R1-X0)/PX));gi<=Math.min(VX-3,Math.floor((Math.max(ax,ax+dx)+R1-X0)/PX));gi++){
          const x=X0+gi*PX,z=Z0+gj*PZ,t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d>R1)continue;
          const w=1-ss(R0,R1,d),k=gj*VX+gi,e=d-P.hw,y=(P.Y[q-1]+(P.Y[q]-P.Y[q-1])*t)/1000,tl=Math.min(P.T[q-1],P.T[q])/1000,c=CIB.get(k);
          if(!c||e<c[4])CIB.set(k,[w*y,w,w,tl,e])}}} // un point du relief suit la rue dont il est le plus près du bord (une rue voisine plus haute ne le tire pas)
    const RAI=/[?&]raison=1/.test(location.search)?PROF.raison=new Map():{set(){}};for(const [k,[sy,sw,wm,tl,e]] of CIB){const BAS=e<PX*.5?.004:.0015; // sous la chaussée et au ras de son bord, le déblai va jusqu'à 4 m (rue taillée dans le versant), plus loin 1,50 m
      if(!sw||MER[k]<200||PRT.mp(k)||PRT.mz(k)){RAI.set(k,MER[k]<200?'mer':PRT.mp(k)?'protege':'zone');continue}const x=X0+(k%VX)*PX,z=Z0+Math.floor(k/VX)*PZ;if(RHs&&RHs(x,z)>=0){RAI.set(k,'hauts');continue}
      let db=1e9;for(const [a,b] of[[0,0],[.002,0],[-.002,0],[0,.002],[0,-.002],[.004,0],[-.004,0],[0,.004],[0,-.004]])if(toitEn(x+a,z+b)>0)db=Math.min(db,Math.hypot(a,b));
      // déblai jusqu'à 4 m sous la chaussée, 1,50 m plus loin (sous une maison, jamais plus de 1,10 m sous son pied : son mur descend avec le relief, geoBat) ; remblai jusqu'à 1 m, 30 cm près d'un bâtiment, jamais sous un bâtiment
      const dv=wm*(sy/sw-N0[k]);let v;if(db===0){if(dv>=0){RAI.set(k,'bati');continue}v=Math.min(N0[k],Math.max(N0[k]+Math.max(dv,-BAS),basePres(x,z,0)-.0011))}else v=N0[k]+clamp(dv,-BAS,db<.0045?.0003:.001);
      RAI.set(k,Math.abs(N0[k]+dv-v)>1e-6?(db<.0045?'pres-bati':'tolerance'):'ok');if(Math.abs(v-N0[k])<1e-6)continue;FH[k]=v;PROF.max=Math.max(PROF.max,Math.abs(v-N0[k])*1000)}
    // la chaussée elle-même : sa hauteur est celle du profil (le relief à 6 m de maille ne la porte qu'à peu près) ; là où le relief reste plus haut, il garde la main
    PROF.surface=surfaceProfil(rues,r=>r._prof);PROF.surface.route=true;for(const r of rues)r._prof=null; // dans un carrefour, les chaussées se fondent l'une dans l'autre (poids qui s'annule au bord de chacune) : ni marche ni arête
    if(!/[?&]chaussee26=0/.test(location.search))SOLS.push(PROF.surface);
    PROF.ms=Math.round(performance.now()-t0)}
  /* toutes les chaussées d'un seul tenant (29 déc. 2026, KWélafé : ponts mal reliés, bosses, tunnels fermés, routes transparentes) : voir chaussees.js. ?chaussees29=0 : sans. */
  const BORDS=new Map(),ROGNE=GARDE?rogner(RU,[X0,Z0,X0+DX*LX,Z0+DZ*LZ]):null; // règle 7 : une rue s'arrête au bord de la carte fine
  const auBord=(x,z)=>{const a=X0,b=Z0,c=X0+DX*LX,d=Z0+DZ*LZ,m=.0045;if(x<a-1e-5||x>c+1e-5||z<b-1e-5||z>d+1e-5)return null;const e=[x-a,z-b,c-x,d-z],i=e.indexOf(Math.min(...e));if(e[i]>m||!ile.hMesh)return null;const y=ile.hMesh(i===0?a:i===2?c:x,i===1?b:i===3?d:z);return y>0?y:null};
  if(CH29&&PRT){await new Promise(f=>setTimeout(f,0));const RHr=new Set(RH.P.map(P=>P.r)),C=dresser({RU,TU,FH,MER,VX,VZ,X0,Z0,PX,PZ,solNu,sol,releve:(x,z)=>routes?routes.surVille(x,z):null,fin:r=>RHr.has(r),dur:PRT.dur,toitEn,basePres,bord:ROGNE?auBord:undefined});CHA=C;PRT=null; /* les deux cartes des points protégés (10 Mo) ne servent plus */RH.abaisses=RH.abaisses||1; /* les murs descendent avec le déblai (geoBat) */
    const KR_=new Map();RU.forEach((L,k)=>L.forEach(r=>KR_.set(r,k)));for(const b of C.BORDS){const k=KR_.get(b.r);(BORDS.get(k)||BORDS.set(k,[]).get(k)).push(b)}}
  // les garde-fous (gardes.js, 31 déc. 2026) : aucune maison sur la chaussée, dans aucune ville ; puis la grille de collision suit
  const enRue=GARDE&&CHA?indexer(CHA.BORDS):null;
  const TRAV={BAT,DX,X0,Z0,LX,LZ,BORDS:CHA?CHA.BORDS:[]},GARDES=enRue?ecarter({BAT,DX,X0,Z0,LX,LZ,route:enRue,traverse:croiser(TRAV),toucher:k=>{const g=GR[k];g.clear();BAT[k].forEach((b,ib)=>{if(!b.a[0]||!b.a[0].length)return;for(let u=Math.floor(b.bb[0]/30);u<=Math.floor(b.bb[2]/30);u++)for(let v=Math.floor(b.bb[1]/30);v<=Math.floor(b.bb[3]/30);v++){const c=u*1000+v;let q=g.get(c);if(!q)g.set(c,q=[]);q.push(ib)}})}}):{};
  if(enRue){PASSE=percer(TRAV);GARDES.passages=PASSE.st}
  // la chaussée des rues au sol : rien de ce qui borde les rues ne doit s'y trouver (24 déc. 2026 : lampadaires, murs et arbres y étaient plantés)
  let CHG=null,CHS=null;
  function chaussee(x,z,m=0){if(!CHG){const K=cases(),V=colonnes(5,16384);for(const L of RU)for(const r of L){if(r.pos!==0||r.t>4||!GARDE&&(r.im>5||r.w<.0036))continue;for(let i=1;i<r.X.length;i++){const x0=r.X[i-1],z0=r.Z[i-1],x1=r.X[i],z1=r.Z[i],s=V.ajouter(x0,z0,x1,z1,r.w/2),p=r.w/2+.001;for(let a=Math.floor((Math.min(x0,x1)-p)/.02);a<=Math.floor((Math.max(x0,x1)+p)/.02);a++)for(let b=Math.floor((Math.min(z0,z1)-p)/.02);b<=Math.floor((Math.max(z0,z1)+p)/.02);b++)K.ajouter(a*4096+b,s)}}CHG=K.finir();CHS=V.finir()}
    const q=CHG.chercher(Math.floor(x/.02)*4096+Math.floor(z/.02));if(q<0)return false;for(let k=CHG.D[q],fin=CHG.D[q+1];k<fin;k++){const o=CHG.L[k]*5,a=CHS[o],b=CHS[o+1],c=CHS[o+2],d=CHS[o+3],h=CHS[o+4],u=c-a,w=d-b,t=clamp(((x-a)*u+(z-b)*w)/(u*u+w*w||1),0,1);if(Math.hypot(a+u*t-x,b+w*t-z)<h-m*.001)return true}return false}
  function adoucir(r){const n=r.X.length;if(n<3||r.t>4)return;r.o=[r.X,r.Z,r.Y];const X=[r.X[0]],Z=[r.Z[0]],Y=[r.Y[0]];for(let i=1;i<n-1;i++){const la=r.S[i]-r.S[i-1],lb=r.S[i+1]-r.S[i],fa=Math.min(.42,.006/la),fb=Math.min(.42,.006/lb),p=(A,f,j)=>A[i]+(A[j]-A[i])*f,ax=p(r.X,fa,i-1),az=p(r.Z,fa,i-1),ay=p(r.Y,fa,i-1),bx=p(r.X,fb,i+1),bz=p(r.Z,fb,i+1),by=p(r.Y,fb,i+1),co=((r.X[i]-r.X[i-1])*(r.X[i+1]-r.X[i])+(r.Z[i]-r.Z[i-1])*(r.Z[i+1]-r.Z[i]))/(la*lb||1);if(co>.995){X.push(r.X[i]);Z.push(r.Z[i]);Y.push(r.Y[i]);continue}for(const t of[0,.25,.5,.75,1]){const u=(1-t)*(1-t),v=2*t*(1-t),w=t*t;X.push(u*ax+v*r.X[i]+w*bx);Z.push(u*az+v*r.Z[i]+w*bz);Y.push(u*ay+v*r.Y[i]+w*by)}}X.push(r.X[n-1]);Z.push(r.Z[n-1]);Y.push(r.Y[n-1]);r.X=X;r.Z=Z;r.Y=Y;r.S=[0];for(let i=1;i<X.length;i++)r.S.push(r.S[i-1]+Math.max(1e-7,Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])))}
  const RAL=CHA?poserRalentisseurs(await lireRalentisseurs(base),BORDS):null,CANX=CHA?creerCanaux({BORDS,solNu,surface:CHA.surface,toitEn,trottoir:r=>(r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035}):null,mCanal=CANX?matiereCanal(air,bru):null;
  function pontDe(d){let g=geoPont(d.k);const c=CANX&&CANX.geo(d.k,d.x,d.z);if(!g&&!c)return null;if(!g){g=new T.BufferGeometry();for(const n of['position','color','normal'])g.setAttribute(n,new T.Float32BufferAttribute(new Float32Array(9),3));g.boundingSphere=new T.Sphere()}const m=new T.Mesh(g,mPont);if(c){const q=new T.Mesh(c,mCanal);q.receiveShadow=true;m.add(q);g.addEventListener('dispose',()=>c.dispose())}return m}
  function echant(r,pas){const X=[],Z=[],S=[],Y=[];for(let i=0;i<r.X.length;i++){if(i){const l=r.S[i]-r.S[i-1],k=Math.ceil(l/pas);for(let j=1;j<k;j++){const f=j/k;X.push(r.X[i-1]+(r.X[i]-r.X[i-1])*f);Z.push(r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f);Y.push(r.Y[i-1]+(r.Y[i]-r.Y[i-1])*f);S.push(r.S[i-1]+l*f)}}X.push(r.X[i]);Z.push(r.Z[i]);Y.push(r.Y[i]);S.push(r.S[i])}return{X,Z,Y,S}}
  const cote=(E,i)=>{const n=E.X.length,a=Math.max(0,i-1),b=Math.min(n-1,i+1);let tx=E.X[b]-E.X[a],tz=E.Z[b]-E.Z[a];const l=Math.hypot(tx,tz)||1;return[-tz/l,tx/l]};
  /* bords d'une chaussée (26 déc. 2026) : dans un virage plus serré que la demi-largeur, le bord intérieur repartait en arrière et la bande se repliait
     sur elle-même (éclats de bordure et de trottoir sur la chaussée en courbe, 1 252 rues). Comme pour les bords relevés du labo Voirie péi, un point du bord
     qui reculerait reste au point d'avant : le bord intérieur pivote au lieu de se croiser. offs : décalages en km (négatif à gauche). */
  function bordsRue(E,offs){const n=E.X.length,O=offs.map(()=>({X:new Float64Array(n),Z:new Float64Array(n)}));
    let op=null;for(let q=0;q<n;q++){const o=cote(E,q),tx=o[1]+(op?op[1]:o[1]),tz=-o[0]-(op?op[0]:o[0]);op=o;offs.forEach((f,c)=>{let x=E.X[q]+o[0]*f,z=E.Z[q]+o[1]*f;const B=O[c];if(RUES26&&q&&f&&(x-B.X[q-1])*tx+(z-B.Z[q-1])*tz<0){x=B.X[q-1];z=B.Z[q-1]}B.X[q]=x;B.Z[q]=z})}return O}
  function* geoRue(k,leger){const g=geoRue_(k,leger);for(;;){POSE=true;let r;try{r=g.next()}finally{POSE=false}if(r.done)return r.value;yield r.value}}
  function* geoRue_(k,leger){ // leger : version de loin (2 bandes au lieu de 4, un point tous les 8 m, recoupe en 2 × 2), même tracé et mêmes bords
    const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],N=[],R=[],Ee=[],I=[];let n=0;
    const rub=function*(r,E,hw,ty,lift,nv,pont){const c=E.X.length,t0=0,t1=0 /* passages lus sur la photo aérienne (signalisation.js), plus posés par règle */,div=leger?2:hw>.004?4:2,m=hw*1000+(r.sansBord?3:0),sig=ty?(ty<3?(r.g||0):0) /* chaussée : fiche IGN (vélo, bus, piétons) ; lignes lues sur la photo aérienne (signalisation.js), plus peintes par règle sur la chaussée */:(r.t<=3&&r.im<=4?1:0)*((r.f&3)===0&&r.t===0?1:0)+(r.t===1||r.t===2||r.t===3?2:0);const BD=bordsRue(E,Array.from({length:div+1},(_,a)=>(a/div*2-1)*hw));for(let q=0;q<c;q++){if(tard())yield;for(let a=0;a<=div;a++){const f=(a/div*2-1)*hw,x=BD[a].X[q],z=BD[a].Z[q];P.push(x-ox,pont?E.Y[q]+lift:sol(x,z)+lift,z-oz);N.push(0,1,0);R.push(f*1000,E.S[q]*1000,m,ty);Ee.push(t0?E.S[q]*1000:99,t1?(r.L-E.S[q])*1000:99,sig);n++}}
      const w=div+1,b=n-c*w;const recouper=p=>{const c0=p,c1=p+1,c2=p+w,c3=p+w+1,h0=P[c0*3+1],h1=P[c1*3+1],h2=P[c2*3+1],h3=P[c3*3+1],X0_=P[c0*3]+ox,X1_=P[c1*3]+ox,X2_=P[c2*3]+ox,X3_=P[c3*3]+ox,Z0_=P[c0*3+2]+oz,Z1_=P[c1*3+2]+oz,Z2_=P[c2*3+2]+oz,Z3_=P[c3*3+2]+oz;let e=0;for(let iu=0;iu<=4;iu++)for(let iv=0;iv<=4;iv++){const u=iu/4,v=iv/4;const x=(X0_*(1-u)+X1_*u)*(1-v)+(X2_*(1-u)+X3_*u)*v,z=(Z0_*(1-u)+Z1_*u)*(1-v)+(Z2_*(1-u)+Z3_*u)*v,y=u+v<=1?h0+(h1-h0)*u+(h2-h0)*v:h3+(h2-h3)*(1-u)+(h1-h3)*(1-v);e=Math.max(e,sol(x,z)+lift-y)} /* sans tableaux temporaires (480 Mo de déchets en 300 pas avant) */
        if(e<.00005)return false;if(leger&&e<.0006){for(const c of[c0,c1,c2,c3])P[c*3+1]+=e;return false} /* au loin : la rue est relevée de l'écart (moins de 60 cm) au lieu d'être recoupée */const C=[c0,c1,c2,c3],K=leger?2:6,n0=n,mel=(A,s,k,u,v)=>(A[C[0]*s+k]*(1-u)+A[C[1]*s+k]*u)*(1-v)+(A[C[2]*s+k]*(1-u)+A[C[3]*s+k]*u)*v;for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){const u=i/K,v=j/K,x=mel(P,3,0,u,v),z=mel(P,3,2,u,v);P.push(x,sol(x+ox,z+oz)+lift,z);N.push(0,1,0);for(let k=0;k<4;k++)R.push(mel(R,4,k,u,v));for(let k=0;k<3;k++)Ee.push(mel(Ee,3,k,u,v));n++}
        for(let j=0;j<K;j++)for(let i=0;i<K;i++){const q=n0+j*(K+1)+i;I.push(q,q+1,q+K+1,q+1,q+K+2,q+K+1)}return true};
      for(let q=0;q<c-1;q++)for(let a=0;a<div;a++){if(tard())yield;const p=b+q*w+a;if(ty>4&&[p,p+1,p+w,p+w+1].some(t=>solFM(P[t*3]+ox,P[t*3+2]+oz)>0||dansMon('nu',P[t*3]+ox,P[t*3+2]+oz)))continue;if([p,p+1,p+w,p+w+1].every(t=>cache(P[t*3]+ox,P[t*3+2]+oz)))continue;if(RUES26&&toitVu((P[p*3]+P[(p+w+1)*3])/2+ox,(P[p*3+2]+P[(p+w+1)*3+2])/2+oz))continue; /* sous un immeuble : la chaussée s'arrête au mur */if(pont||!recouper(p))I.push(p,p+1,p+w,p+1,p+w+1,p+w)}}; // au Barachois, la terre rouge remplace le chemin
    const L=RU[k].filter(r=>r.pos===0),ech=new Map();for(const r of L){if(tard())yield;ech.set(r,echant(r,leger?.008:.004))}
    for(const r of L)if((r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035)yield*rub(r,ech.get(r),r.w/2+.0016,0,.00010);
    if(TFIN)for(const r of TFIN.pieds(i0,j0))yield*rub(r,echant(r,leger?.008:.002),r.w/2,0,.00008); // trottoir jusqu'au pied d'un mur relevé
    for(const r of L)if(r.t>=5)yield*rub(r,ech.get(r),r.w/2,r.t===5?5:6,.00011);
    for(const r of L)if(r.t<5)yield*rub(r,ech.get(r),r.w/2,(r.f&4)&&r.im<=4&&r.t===0&&r.w>=.005?2:1,.00016);
    if(CHA)for(const r of RU[k])if(r.pos>0&&r.t<5)yield*rub(r,echant(r,leger?.008:.004),r.w/2,1,.00014,0,true); // l'enrobé continue sur les tabliers
    yield;const G=new T.BufferGeometry(),PF=yield*copie(Float32Array,P,tard);G.setAttribute('position',new T.BufferAttribute(PF,3));G.setAttribute('normal',new T.BufferAttribute(yield*copie(Int8Array,N,tard,v=>v*127),3,true));G.setAttribute('aR',new T.BufferAttribute(yield*copie(Float32Array,R,tard),4));G.setAttribute('aE',new T.BufferAttribute(yield*copie(Float32Array,Ee,tard),3));G.setIndex(new T.BufferAttribute(yield*copie(grand(I,n),I,tard),1));G.boundingSphere=yield*sphere(T,PF,tard);return G}
  /* bord d'une chaussée plus haut que le relief : talus de 1 pour 1,5 jusqu'à 60 cm, muret de basalte au-delà ; mur de culée au bout, sous un tablier */
  // sous un pont, la rue d'en bas reste libre (30 déc. 2026) : une culée, un mur ou une pile qui tombait sur sa chaussée la barrait (avenue Roland-Garros)
  const barre=(x,z,y)=>{if(!CHA||!chaussee(x,z,-.3))return false;const c=CHA.surface(x,z);return c>0&&y-c>.0016};
  function bordsChaussee(Q,v,q4,tb,be){let av=null;const W=Q.H-.0003;for(let q=0;q<Q.n;q++){if(Q.fx&&Q.fx[q]){av=null;continue}const a=Math.max(0,q-1),b=Math.min(Q.n-1,q+1);let tx=Q.X[b]-Q.X[a],tz=Q.Z[b]-Q.Z[a];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const F=[],O=[];
      for(const sg of[-1,1]){const ex=Q.X[q]-tz*sg*W,ez=Q.Z[q]+tx*sg*W,h=Q.Y[q]+Q.D[q]*sg*W+.00012,ge=solNu(ex,ez),f=h-ge;F.push(f);const tt=f>.0006?.0003:Math.max(.0006,f*1.5); /* sous 60 cm : un accotement en pente douce */O.push([ex,h,ez,ex-tz*sg*tt,ez+tx*sg*tt,sg])}
      if(av){for(const s of[0,1])if(Math.max(F[s],av.F[s])>.00020&&!(F[s]>.0016&&(barre(O[s][3],O[s][4],O[s][1])||barre(av.O[s][3],av.O[s][4],av.O[s][1])))){const A=av.O[s],B=O[s],m=[A,B].map(o=>[v(o[0],o[1],o[2],tb),v(o[3],Math.min(o[1]-.0001,solNu(o[3],o[4])-.0004),o[4],tb)]);if(s)q4(m[0][0],m[1][0],m[1][1],m[0][1]);else q4(m[0][1],m[1][1],m[1][0],m[0][0])}}
      if((q===0||q===Q.n-1)&&Math.max(...F)>.0005){const[A,B]=O,N=Math.max(1,Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/.001)),p=f=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f];for(let i=0;i<N;i++){const a=p(i/N),b=p((i+1)/N);if(barre(a[0],a[2],a[1])||barre(b[0],b[2],b[1]))continue;q4(v(a[0],a[1],a[2],be),v(b[0],b[1],b[2],be),v(b[0],solNu(b[0],b[2])-.0006,b[2],be),v(a[0],solNu(a[0],a[2])-.0006,a[2],be))}}
      av={F,O}}}
  // ce que portent les ponts et leurs garde-corps (tabliers.js, 30 déc. 2026) : véhicules, marcheur et dessin s'en servent ; calculé une fois les ouvrages relevés lus
  let TAB_=null,TABK=null;function tabliers(){if(!TAB_&&TAB26&&CHA){TAB_=creerTabliers({RU,OUV:OUV?OUV.groupes.map(g=>({X:g.o.X,Z:g.o.Z,Y:g.Y,hw:g.hw,haut:OUV.dessus,h:[g.o.gL.h,g.o.gR.h]})):[],sol,rue:(x,z)=>CHA.surface(x,z),couvre:(x,z)=>!!OUV&&!!OUV.couvre(x,z)});TABK=new Map();for(const m of TAB_.R)if(!m.vu){const q=Math.floor((m.az-Z0)/LZ)*DX+Math.floor((m.ax-X0)/LX);(TABK.get(q)||TABK.set(q,[]).get(q)).push(m)}}return TAB_}
  function geoPont(k){const TB=tabliers();const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],C2=[],I=[];let n=0;const v=(x,y,z,c)=>{P.push(x-ox,y,z-oz);C2.push(c[0],c[1],c[2]);return n++},q4=(a,b,c,d)=>I.push(a,b,c,a,c,d);
    const be=[.52,.51,.48],bi=[.085,.086,.09],bl=[.66,.66,.63];
    for(const r of RU[k])if(r.pos>0&&r.t<8){const E=echant(r,.01),hw=r.w/2+(r.t>=6?.0002:.0006),c=E.X.length,FS=[-hw-.0002,-hw,0,hw,hw+.0002],BD=bordsRue(E,FS);let av=null,dp=0;let avc=false;for(let q=0;q<c;q++){const o=cote(E,q),x=E.X[q],z=E.Z[q],cv=OUV?OUV.couvre(x,z):null,y=(CHA?E.Y[q]:Math.max(E.Y[q],sol(x,z)+.00004))+.00012,a=(f,h,co)=>{const B=BD[FS.indexOf(f)];return v(B.X[q],y+h,B.Z[q],co)},/* pas de muret en travers d'une autre chaussée du pont */hm=sg=>TB&&!cv&&!TB.garde(x+o[0]*sg*hw,z+o[1]*sg*hw,o[0]*sg,o[1]*sg,y)||TB&&TB.creve(x+o[0]*sg*(hw-.0001),z+o[1]*sg*(hw-.0001),y)?(TB&&!cv?-.0004:0):.0009,hg=hm(-1),hd=hm(1),l=[a(-hw,0,bi),a(hw,0,bi),a(-hw,hg,bl),a(hw,hd,bl),a(-hw-.0002,hg,be),a(hw+.0002,hd,be),a(-hw-.0002,-.0011,be),a(hw+.0002,-.0011,be),a(-hw,0,be),a(hw,0,be)];
        if(av){q4(av[0],av[1],l[1],l[0]);if(!(cv&&avc)){q4(av[8],l[8],l[2],av[2]);q4(av[9],av[3],l[3],l[9]);q4(av[2],l[2],l[4],av[4]);q4(av[3],av[5],l[5],l[3]);q4(av[4],l[4],l[6],av[6]);q4(av[5],av[7],l[7],l[5]);q4(av[6],l[6],l[7],av[7])}}av=l;avc=!!cv; /* ouvrage relevé (ponts.js) : geoPont ne dessine plus que la chaussée ; ses piles estimées restent là où le laser n'en a vu aucune */
        dp+=q?E.S[q]-E.S[q-1]:0;const g=CHA?solNu(x,z):sol(x,z);if(dp>.028&&y-g>.0045&&q<c-1&&!(cv&&cv.piles.length)){const t=Math.min(hw*.7,.004),d=.0007,cs=[[-t,-d],[t,-d],[t,d],[-t,d]].map(([f,e])=>[x+o[0]*f+o[1]*e,z+o[1]*f-o[0]*e]);if(barre(x,z,y)||cs.some(p=>barre(p[0],p[1],y)))continue; /* la pile se pose un peu plus loin */dp=0;const b=cs.map(p=>v(p[0],g-.001,p[1],be)),h=cs.map(p=>v(p[0],y-.001,p[1],be));for(let i=0;i<4;i++)q4(b[i],b[(i+1)%4],h[(i+1)%4],h[i])}}}
    // garde-corps que le laser n'a pas vus au bord d'un vide : muret simple, posé par règle et non relevé (30 déc. 2026)
    if(TB)for(const m of TABK.get(k)||[]){const dx=m.bx-m.ax,dz=m.bz-m.az,l=Math.hypot(dx,dz)||1,ex=-dz/l*.0001,ez=dx/l*.0001,p=[[m.ax,m.ya,m.az],[m.bx,m.yb,m.bz]].map(([x,y,z])=>[v(x-ex,y-.0002,z-ez,be),v(x-ex,y+.0009,z-ez,bl),v(x+ex,y+.0009,z+ez,bl),v(x+ex,y-.0002,z+ez,be)]);for(let i=0;i<3;i++)q4(p[0][i],p[1][i],p[1][i+1],p[0][i+1])}
    // remblai d'approche (25 déc. 2026, KWélafé le trouvait raide rue Moka) : la chaussée est relevée de la hauteur du creux à combler en suivant la pente
    // du relief en travers ; de chaque côté, un talus empierré (perré, couleur du basalte) de 1 de haut pour 1,5 de large, 3 m au plus ; sous le bout du tablier, un mur de culée
    const te=[.27,.26,.24];
    for(const R of RAMPES)if(R.k===k){const Pq=R.P,c=Pq.length/4;let av=null;for(let q=0;q<c;q++){const x=Pq[q*4],z=Pq[q*4+1],H=Pq[q*4+2],hr=H-Pq[q*4+3],dh=H-R.N[q],a0=Math.max(0,q-1),a1=Math.min(c-1,q+1);let tx=Pq[a1*4]-Pq[a0*4],tz=Pq[a1*4+1]-Pq[a0*4+1];const l=Math.hypot(tx,tz)||1,ox_=-tz/l,oz_=tx/l,w=R.R,tt=Math.min(TALUS,Math.max(0,dh)*PENTE_TALUS),
        bord=(sg,f,y0,co)=>{const px=x+sg*ox_*f,pz=z+sg*oz_*f;return v(px,solNu(px,pz)+y0,pz,co)},
        l2=[bord(-1,w,dh+.00016,te),bord(1,w,dh+.00016,te),bord(-1,w+tt,-.0003,te),bord(1,w+tt,-.0003,te),bord(-1,w-.0002,dh+.00016,bl),bord(1,w-.0002,dh+.00016,bl),bord(-1,w,dh+.00016,bl),bord(1,w,dh+.00016,bl)];
        if(av){q4(av[2],l2[2],l2[0],av[0]);q4(av[1],l2[1],l2[3],av[3]);q4(av[6],l2[6],l2[4],av[4]);q4(av[5],l2[5],l2[7],av[7])}
        else if(R.deb)q4(bord(-1,w,-.001,be),bord(1,w,-.001,be),bord(1,w,dh+.00016,be),bord(-1,w,dh+.00016,be)); // mur de culée sous le bout du tablier
        av=l2}}
    // rues des Hauts relevées : où le relief n'a pas pu remonter jusqu'au bord de la chaussée (maison, rue voisine plus basse), talus jusqu'au relief ; au-delà de 60 cm, mur de soutènement en basalte
    const tb=[.19,.18,.16];if(CHA)for(const Q of BORDS.get(k)||[])bordsChaussee(Q,v,q4,tb,be);else if(RH.actif)for(const Q of RH.P)if(Q.k===k){let av=null;for(let q=0;q<Q.n;q++){const l2=[];let f0=0;for(const sg of[-1,1]){const ex=Q.X[q]+Q.NX[q]*sg*Q.R,ez=Q.Z[q]+Q.NZ[q]*sg*Q.R,ge=solNu(ex,ez),f=Math.max(0,Q.W[q]*(Q.H[q]+Q.D[q]*sg*Q.R-ge)),tt=f>RH.MUR?.0003:Math.min(RH.TAL,f*1.5),bx=ex+Q.NX[q]*sg*tt,bz=ez+Q.NZ[q]*sg*tt;f0=Math.max(f0,f);l2.push(v(ex,ge+f+.0001,ez,tb),v(bx,solNu(bx,bz)-.0003,bz,tb),f)}
        if(av){if(Math.max(av[2],l2[2])>.00005)q4(av[1],l2[1],l2[0],av[0]);if(Math.max(av[5],l2[5])>.00005)q4(av[3],av[4],l2[4],l2[3])}av=l2}}
    if(RAL)RAL.dessiner(k,v,q4,sol);
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(C2,3));G.setIndex(I);G.computeVertexNormals();G.computeBoundingSphere();return G}
  // un pont modelé remplace le tablier de la BD TOPO qui passe au même endroit ; son plancher portera le marcheur
  const PLANCHERS=[];for(const m of PLM.poses)if(m.pont){const c=Math.cos(m.r),s=Math.sin(m.r),[a,b,l]=m.pont,pt=v=>[m.x+v*s/1000,m.z+v*c/1000,(m.y-v*Math.sin(m.rx||0))/1000];PLANCHERS.push([...pt(a),...pt(b),l/1000]);
    for(const L of RU)for(let k=L.length-1;k>=0;k--){const r=L[k];if(r.pos>0&&r.X.every((x,i)=>{const u=(x-m.x)*1000,w=(r.Z[i]-m.z)*1000;return Math.abs(u*c-w*s)<9&&u*s+w*c<a+8&&u*s+w*c>b-8}))L.splice(k,1)}}
  const COUL=await fetch(base+'couleurs.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
  BAT.forEach(L=>L.forEach(b=>{if(b.cache||b.us===8||b.us===5||b.us===6)return;b.kit=true}));
  // les murs descendent jusqu'au sol le plus bas sous leur contour : sur une pente, 1,20 m ne suffit pas toujours
  BAT.forEach((L,k)=>L.forEach(b=>{const e=b.a[0],m=e.length/2,wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ;let g=b.y-.9;for(let i=0;i<m;i++){const j=(i+1)%m;for(const f of[0,.25,.5,.75])g=Math.min(g,solNu(wx+(e[i*2]+(e[j*2]-e[i*2])*f)/1000,wz+(e[i*2+1]+(e[j*2+1]-e[i*2+1])*f)/1000)*1000)}b.pied=b.y-g+.3}));
  asseoir({BAT,DX,X0,Z0,LX,LZ,solNu}); // plus de maison ni de fenêtre dans la terre (assise.js)
  const KIT=await creerKit({solNu,sc,air,U,donnees:paquet(racine+'kit3d.png'),BAT,DX,X0,Z0,LX,LZ,sol,toitEn,chaussee,decrire,petit,tablette,pc});
  // garde-fous (gardes.js) : rien ne pousse sous l'eau, au ras des vagues ni dans une maison ; un mur de clôture s'arrête au mur de la maison
  const noye=(x,z)=>{const h=solNu(x,z);if(h<.0002)return true;if(h>.0016)return false;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(terreA(x+a*PX,z+b*PZ)<128)return true;return false};
  const FL=await creerFlore({cache:(x,z)=>vide(x,z)||GARDE&&(noye(x,z)||toitEn(x,z)>0),chaussee,sc,base:racine,semis:base,petit,tablette,air,paquet,U,sol,X0,Z0,LX,LZ,DX,DZ,aniso});
  const M4=new T.Matrix4(),Q4=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(),kc=new T.Color();
  // murets, grilles, haies : ce que montrent les photos de rue libres (bords_photos.py), rien n'est posé là où elles montrent un passage ouvert
  const VUES=await fetch(base+'bords.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
  const COIN=GARDE?carrefours(RU):null; // règle 9 : l'angle des carrefours est dégagé
  const BO=await creerBords({vues:VUES,cache:vide,chaussee:(x,z,m)=>chaussee(x,z,m)||!!COIN&&COIN(x,z)&&chaussee(x,z,-1.6),maisons:GARDE?autourDesMaisons(toitEn):null,sc,base,petit,air,paquet,sol,X0,Z0,LX,LZ,DX,DZ,bru,voiture:MODV['voiture'],mMod,toitEn});
  // ---------- lampadaires
  const flaque=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,205,130,.85)');r.addColorStop(.45,'rgba(255,180,95,.32)');r.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const mFl=new T.MeshBasicMaterial({map:flaque,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-12}),gFl=new T.PlaneGeometry(.022,.022).rotateX(-Math.PI/2);
  const mHa=new T.PointsMaterial({map:flaque,size:.0024,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0});
  const halos=(G,A)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A,3));const p=new T.Points(g,mHa);p.renderOrder=6;G.add(p);return p};
  const LUM=new Map(); // têtes de lampe par dalle
  let LPRES=[];const lampesPres=(x,z,r)=>{const R=[];for(const[k,A]of LUM){const d=DAL.find(q=>q.k===k);if(!d||!d.lam)continue;for(const p of A){const e=(p[0]-x)**2+(p[2]-z)**2;if(e<r*r)R.push([e,p])}}return R.sort((a,b)=>a[0]-b[0]).slice(0,48).map(q=>q[1])};
  const mTe=new T.MeshBasicMaterial({color:0xffe2ae,transparent:true,opacity:0}),gTe=new T.BoxGeometry(.0003,.0001,.0008),gGl=new T.CylinderGeometry(.00013,.00008,.00034,8);
  // rue de Paris : les vrais lampadaires, à leur place relevée sur les photos de 2026 (donnees/lampadaires.json) ; la règle n'en pose plus dans cette rue
  let LV={lampes:[],axe:[]};if(!NO_||autre.lampes)try{LV=await (await fetch(base+'lampadaires.json')).json()}catch(e){console.warn('lampadaires',e)}
  const presAxe=(x,z)=>{for(let i=0;i<LV.axe.length-1;i++){const[a,b]=LV.axe[i],[c,d]=LV.axe[i+1],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));const e=Math.hypot(x-a-u*t,z-b-v*t);if(e<.011)return[a+u*t,b+v*t,e]}return null};
  LV.lampes=LV.lampes.map(([x,z,r])=>{const v=TRO&&TRO.lampe(x,z);if(v)return[...v,r];const p=presAxe(x,z);if(!p)return[x,z,r];const nx=(x-p[0])/p[2],nz=(z-p[1])/p[2];let d=p[2];while(d<.0095&&chaussee(p[0]+nx*d,p[1]+nz*d,-.0002))d+=.0002;while(d>.003&&toitEn(p[0]+nx*d,p[1]+nz*d)>0)d-=.0002;return[p[0]+nx*d,p[1]+nz*d,r]});
  const vraisLamp=k=>LV.lampes.filter(([x,z])=>!(gare&&gare.efface&&gare.efface(x,z))&&Math.floor((z-Z0)/LZ)*DX+Math.floor((x-X0)/LX)===k);
  function lampes(k){const L=[],FI=[],LP=vraisLamp(k);for(const r of RU[k]){const el=r.im>=5;let av=null;if(r.pos||r.t>2||!(r.f&4)||r.im>5||r.w<.0045)continue;const pas=r.im<=3?.030:.036;for(let s=pas*.5,q=0;s<r.L;s+=pas,q++){let i=1;while(i<r.S.length-1&&r.S[i]<s)i++;const f=(s-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),x=r.X[i-1]+(r.X[i]-r.X[i-1])*f,z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f,dx=r.X[i]-r.X[i-1],dz=r.Z[i]-r.Z[i-1],l=Math.hypot(dx,dz)||1,c=el?1:q%2?1:-1,nx=-dz/l*c,nz=dx/l*c,o=r.w/2+.0011;let px=0,pz=0,sens=0;for(const[g,d]of[[1,0],[1,.001],[1,.002],[1,.0035],[-1,0],[-1,.001],[-1,.002]]){const u=x+nx*g*(o+d),w=z+nz*g*(o+d);if(!chaussee(u,w,-.15)&&!(toitEn(u,w)>0)){px=u;pz=w;sens=g;break}}if(!sens||cache(px,pz)||gare&&gare.efface&&gare.efface(px,pz)||LV.axe.length&&presAxe(px,pz)){av=null;continue}if(el){const h=sol(px,pz);if(av)FI.push([av[0],av[1],av[2],px,h,pz]);av=[px,h,pz]}L.push([px,sol(px,pz),pz,Math.atan2(-nx*sens,-nz*sens),px-nx*sens*.002,pz-nz*sens*.002])}}
    if(!L.length&&!LP.length)return null;if(LP.length){const G=new T.Group(),n=LP.length,a=new T.InstancedMesh(MOD['lampadaire-paris'],mMod,n),b=new T.InstancedMesh(gFl,mFl,n),t=new T.InstancedMesh(gGl,mTe,n*2);a.castShadow=true;
      LP.forEach(([x,z,r],q)=>{const y=sol(x,z)+(TRO&&TRO.haut(x,z)||0)/1000;Q4.setFromAxisAngle(AY,r);M4.compose(v3.set(x,y,z),Q4,s3.set(1,1,1));a.setMatrixAt(q,M4);M4.makeTranslation(x,y+.0004,z);b.setMatrixAt(q,M4);for(const e of[0,1]){const d=e?.00052:-.00052;M4.compose(v3.set(x+Math.cos(r)*d,y+.0039,z-Math.sin(r)*d),Q4,s3.set(1,1,1));t.setMatrixAt(q*2+e,M4)}});
      const TL_=LP.map(([x,z])=>[x,sol(x,z)+(TRO&&TRO.haut(x,z)||0)/1000+.0040,z]);LUM.set(k,TL_);const hal=halos(G,TL_.flat());
      for(const m of[a,b,t]){m.computeBoundingSphere();G.add(m)}b.renderOrder=5;G.userData.pieds=LP.map(([x,z,r])=>[x,sol(x,z),z,r]);G.remove(b);G.userData.nuit=[t,hal];/* plus de disque de lumière à plat : dans la pente il coupait les murs d'une bande claire ; la lampe éclaire vraiment */if(!L.length)return G;const H=lampesRegle(L,FI);H.add(G);H.userData.nuit.push(t,hal);H.userData.pieds=[...H.userData.pieds,...G.userData.pieds];return H}
    return lampesRegle(L,FI)}
  function lampesRegle(L,FI){const G=new T.Group(),a=new T.InstancedMesh(MOD['lampadaire'],mMod,L.length),b=new T.InstancedMesh(gFl,mFl,L.length),t=new T.InstancedMesh(gTe,mTe,L.length);a.castShadow=true;L.forEach((p,q)=>{Q4.setFromAxisAngle(AY,p[3]);M4.compose(v3.set(p[0],p[1],p[2]),Q4,s3.set(1,1,1));a.setMatrixAt(q,M4);M4.makeTranslation(p[4],p[1]+.0004,p[5]);b.setMatrixAt(q,M4);M4.compose(v3.set(p[4],p[1]+.00772,p[5]),Q4,s3.set(1,1,1));t.setMatrixAt(q,M4)});G.userData.pieds=L;a.instanceMatrix.needsUpdate=true;for(const m of[a,b,t]){m.computeBoundingSphere();G.add(m)}b.renderOrder=5;G.userData.nuit=[b,t,halos(G,L.flatMap(p=>[p[4],p[1]+.0076,p[5]]))];const fi=BO.fils(FI);if(fi)G.add(fi);return G}
  const releve=await fetch(base+'signalisation.json').then(r=>r.ok?r.json():null).catch(()=>null);
  const SIG=creerSignalisation({sc,air,U,sol,RU,chaussee,cache:vide,toitEn,DX,DZ,LX,LZ,X0,Z0,releve});
  // ---------- dalles : ce qui existe autour du joueur
  const aDalle=new Set(V.dalles),DAL=[];const RBP=petit?2.0:tablette?2.7:3.4,RB=PORTEE(RBP) /* bâtiments détaillés ; au-delà, les fiches d'horizon.js prennent la suite au même endroit. RBP : les ponts, eux, restent dessinés d'aussi loin qu'avant */,RA=PORTEE_ARBRES(petit?1.0:tablette?1.5:pc?2.6:2.0,petit),RJ=petit?.18:tablette?.3:pc?.6:.4,RC=petit?.22:tablette?.35:pc?.75:.5,RG=petit?.3:pc?.8:.55,RD=petit?.5:pc?.9:tablette?.65:.6,RR=.80,RL=petit?.4:pc?.9:.62,RT=petit?1.3:2.0;
  for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const k=j*DX+i,mer=(()=>{for(let b=0;b<=128;b+=4)for(let a=0;a<=128;a+=4)if(MER[(j*128+b)*VX+i*128+a]>0)return false;return true})(),bord=(()=>{for(let b=0;b<=128;b+=2)for(let a=0;a<=128;a+=2)if(MER[(j*128+b)*VX+i*128+a]<255)return true;return false})();DAL.push({k,i,j,mer:mer||ABS.has(i+'_'+j),bord,x:X0+i*LX,z:Z0+j*LZ,pas:0,sol:null})}
  const repU=(m,d)=>{m.map=ensemble.clone();m.map.repeat.set(1/DX,1/DZ);m.map.offset.set(d.i/DX,d.j/DZ);m.map.needsUpdate=true};
  progres(.84,'Ville');
  // une seule texture d'ensemble pour toutes les dalles lointaines : le décalage est dans les coordonnées
  const mE=mSol(ensemble,false),mEt=mSol(ensemble,true);
  function geoS(d,pas){const G=geoSol(d.i,d.j,pas);if(pas!==1){}return G}
  const versEns=(G,d)=>{const u=G.attributes.uv,w=new Float32Array(u.count*2);for(let q=0;q<u.count;q++){w[q*2]=(d.i+u.getX(q))/DX;w[q*2+1]=(d.j+u.getY(q))/DZ}G.userData.pr=u;G.userData.en=new T.BufferAttribute(w,2)};
  function poserSol(d,pas){const G=geoS(d,pas);versEns(G,d);if(!d.sol){d.sol=new T.Mesh(G,d.bord?mEt:mE);d.sol.position.set(d.x,0,d.z);d.sol.receiveShadow=true;d.sol.renderOrder=d.bord?-1:0;sc.add(d.sol)}else{d.sol.geometry.dispose();d.sol.geometry=G}d.pas=pas;if(TFIN)TFIN.poser(T,d,{LX,LZ,DX,DZ});if(PORT)PORT.poser(T,d,{LX,LZ,DX,DZ});habiller(d)}
  function habiller(d){const G=d.sol.geometry,p=d.tex&&d.tex.pret;G.setAttribute('uv',p?G.userData.pr:G.userData.en);d.sol.material=p?d.mat:(d.bord?mEt:mE);if(TFIN)TFIN.habiller(d,p,d.sol.material);if(PORT)PORT.habiller(d,p,d.sol.material)}
  for(const d of DAL)if(!d.mer)poserSol(d,4);
  const dist=(d,x,z)=>Math.hypot(clamp(x,d.x,d.x+LX)-x,clamp(z,d.z,d.z+LZ)-z);
  let enVol=0,TRAVAIL=null,FIN=Infinity;const tard=()=>performance.now()>FIN;const RX=petit?.55:1.0;
  const RUELOIN=new URLSearchParams(location.search).get('rues')!=='pleines',RRF=petit?.22:.3; // au-delà de RRF (distance vraie à l'œil, en km), rues en version légère ; ?rues=pleines pour comparer
  let MES=null; // relevé du temps de chaque construction (outil de mesure seulement)
  function dalles(x,z,y,budget,ex=x,ez=z,kx=ex,kz=ez){ // x,z : point visé devant le joueur (chargement) ; ex,ez : le joueur lui-même (versions détaillées) ; kx,kz : centre des murs en volume
    // au plus une construction lourde par image
    let t0=performance.now(),t1;const pt=n=>{if(MES){t1=performance.now();MES.push([n,t1-t0]);t0=t1}};if(TROM)TROM.voir(ex,ez);if(U.uNuit.value>.02){const R=[];for(const[k,A]of LUM){const d=DAL.find(q=>q.k===k);if(!d||!d.lam)continue;for(const p of A){const e=(p[0]-ex)**2+(p[2]-ez)**2;if(e<.0081)R.push([e,p])}}R.sort((a,b)=>a[0]-b[0]);
      U.uLP.value.forEach((v,i)=>{const q=R[i];if(!q)v.set(0,-9,0,0);else v.set(q[1][0],q[1][1],q[1][2],(U.uNuit.value*2.5-U.uSoir.value*.5)*(1-Math.max(0,Math.min(1,(Math.sqrt(q[0])-.055)/.035))))})}if(window.KwFX_SPECTACLE){LPRES=U.uNuit.value>.02?lampesPres(ex,ez,.22):[];window.KwFX_SPECTACLE.poserMiroir(U.uLM,LPRES,ex,ez,U.uNuit.value,.22)}SIG.maj();pt('sig.maj');const tk=performance.now();KIT.voir(kx,kz,y,budget?(pc?2:5):0);const resteK=performance.now()-tk;pt('kit.voir');
    JE.voir(ex,ez,y);if(PORT&&PORT.maj)PORT.maj(ex,ez,y);if(CAN)CAN.maj(ex,ez,y,budget?1.5:0);pt('je.voir');for(const o of MONUM){const q=o.userData.loin;if(q&&!o.userData.pres){let lx=o.position.x-ex,lz=o.position.z-ez;if(o.userData.axe){const a=o.rotation.y,vx=Math.sin(a)*-o.userData.axe,vz=Math.cos(a)*-o.userData.axe,t=clamp(-(lx*vx+lz*vz)/(vx*vx+vz*vz),0,1);lx+=vx*t;lz+=vz*t}const l=Math.hypot(lx,lz,y)>(petit?.16:.25);q.visible=l;o.visible=!l;if(o.userData.ombre)o.userData.ombre.visible=!l}} // modèle léger de loin
    pt('monum');let meilleur=null,mp=1e9;let nomM='';const essai=(p,n,f)=>{if(p<mp){mp=p;meilleur=f;nomM=n}};
    for(const d of DAL){const D=Math.min(dist(d,x,z),dist(d,ex,ez)),h=Math.hypot(D,Math.max(0,y-.1)*.7);if(!d.mer){const pas=h<.45?1:h<1.6?2:4;if(pas!==d.pas&&(pas<d.pas||D>.6||pas===4))essai(h+(pas<d.pas?0:3),'sol',()=>poserSol(d,pas));
        if(aDalle.has(d.i+'_'+d.j)){if(h<RX&&!d.tex&&enVol<2){enVol++;const c=d.i+'_'+d.j,bl=aRelief(c),rl=bl?{b:bl,t:prendreRel(bl),o:[((d.i-(RELF.decalage||0)+4)%4)*.25,(d.j%2)*.5]}:null,t=tx(base+'sol/'+c+'.'+PH,()=>{enVol--;if(d.tex===t){t.pret=true;d.mat=mSol(t,d.bord,null,rl);habiller(d)}});t.userData.largeur=LX*1000;d.tex=t;d.rel=rl}else if(h>RX+.5&&d.tex&&d.tex.pret){const t=d.tex,m=d.mat;d.tex=null;d.mat=null;habiller(d);t.dispose();m.dispose();if(d.rel){rendreRel(d.rel.b);d.rel=null}}}}
      if(BAT[d.k].length||RU[d.k].length){if(h<RB&&!d.bat) /* une dalle sans maison a aussi ses ponts et ses talus : avant le 29 déc. 2026, un pont en pleine nature n'était pas dessiné (route transparente) */essai(h+.05,'bat',()=>{TRAVAIL={g:geoBatG(d.k),fin:GB=>{if(d.bat)return;const m=new T.Mesh(GB||new T.BufferGeometry(),mBat);m.scale.setScalar(CM5);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;sc.add(m);d.bat=m}}});else if(h>RB+(RB<RBP?.35:.8)&&d.bat){sc.remove(d.bat);d.bat.geometry.dispose();d.bat=null}
        if(h<RBP&&d.pont==null)essai(h+.055,'pont',()=>{const g=pontDe(d);d.pont=g||0;if(g){g.position.set(d.x,0,d.z);g.castShadow=g.receiveShadow=true;sc.add(g)}});else if(h>RBP+.8&&d.pont!=null){if(d.pont){sc.remove(d.pont);d.pont.geometry.dispose()}d.pont=null}}
      if(BAT[d.k].length){if(h<RD&&d.det===undefined)essai(h+.06,'detail',()=>{TRAVAIL={g:geoBatG(d.k,true),fin:g=>{if(d.det!==undefined)return;if(!g){d.det=null;return}const m=new T.Mesh(g,mBat);m.scale.setScalar(CM5);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;sc.add(m);d.det=m}}});else if(h>RD+.25&&d.det!==undefined){if(d.det){sc.remove(d.det);d.det.geometry.dispose()}d.det=undefined}}
      if(RU[d.k].length){const h3=Math.hypot(D,y),nv=RUELOIN&&h3>RRF?1:0;if(h<RR&&(!d.rue||(nv===0&&d.rueN===1)||(nv===1&&d.rueN===0&&h3>RRF+.12)))essai(h+.02+(d.rue?nv*.6:0),'rues',()=>{TRAVAIL={g:geoRue(d.k,nv===1),fin:G=>{if(d.rue){sc.remove(d.rue);d.rue.geometry.dispose()}const m=new T.Mesh(G,mRue);m.position.set(d.x,0,d.z);m.receiveShadow=true;m.renderOrder=2;sc.add(m);d.rue=m;d.rueN=nv}}});else if(h>RR+.5&&d.rue){sc.remove(d.rue);d.rue.geometry.dispose();d.rue=null}
        if(h<RL&&d.lam===undefined)essai(h+.3,'lampes',()=>{d.lam=lampes(d.k);if(d.lam)sc.add(d.lam)});else if(h>RL+.5&&d.lam!==undefined){if(d.lam)sc.remove(d.lam);d.lam=undefined}
        if(h<RL&&d.sig===undefined)essai(h+.32,'panneaux',()=>{d.sig=SIG.creer(d.k);if(d.sig)sc.add(d.sig)});else if(h>RL+.5&&d.sig!==undefined){if(d.sig){sc.remove(d.sig);SIG.oter(d.sig)}d.sig=undefined}}
      if(FL.nA(d.k)){if(h<RA&&!d.arb)essai(h+.12,'arbres',()=>{TRAVAIL={g:FL.loinG(d.k,tard),fin:m=>{d.arb=m||1}}});else if(h>RA+.4&&d.arb){if(d.arb!==1)FL.ranger(d.arb);d.arb=null}if(d.arb&&d.arb!==1)d.arb.castShadow=h<.26}
      if(BO.nC(d.k)){if(h<RC&&!d.clo)essai(h+.08,'murs',()=>{TRAVAIL={g:BO.murs(d.k,tard),fin:m=>{if(m)sc.add(m);d.clo=m||1}}});else if(h>RC+.3&&d.clo){if(d.clo!==1){sc.remove(d.clo);d.clo.geometry.dispose()}d.clo=null}if(d.clo&&d.clo!==1)d.clo.castShadow=h<.12}
      if(BO.nV(d.k)){if(h<RG&&!d.gar)essai(h+.09,'garees',()=>{TRAVAIL={g:BO.autos(d.k,tard),fin:m=>{d.gar=m;sc.add(m)}}});else if(h>RG+.3&&d.gar){sc.remove(d.gar);d.gar.dispose();d.gar=null}if(d.gar){d.gar.castShadow=h<.1;}}
      if(FL.nJ(d.k)){if(h<RJ&&!d.jar)essai(h+.10,'jardins',()=>{TRAVAIL={g:FL.jardinG(d.k,tard),fin:m=>{d.jar=m||1}}});else if(h>RJ+.25&&d.jar){if(d.jar!==1)FL.ranger(d.jar);d.jar=null}if(d.jar&&d.jar!==1)d.jar.castShadow=h<.1}
      const nu=U.uNuit.value>.05;if(d.lam)d.lam.userData.nuit.forEach(m=>m.visible=nu)}
    pt('boucle');if(!TRAVAIL&&meilleur&&!(budget&&resteK>budget)){const t0=MES&&performance.now();meilleur();if(TRAVAIL&&!TRAVAIL.nom)TRAVAIL.nom=nomM;if(MES)MES.push([nomM,performance.now()-t0])}if(TRAVAIL){ // les rues et les murs se fabriquent par tranches de quelques millisecondes (budget), pour ne pas figer l'image
      FIN=budget?performance.now()+Math.max(.4,budget-resteK):Infinity;const tg=performance.now(),r=TRAVAIL.g.next();if(MES)MES.push(['tranche-'+TRAVAIL.nom,performance.now()-tg]);if(r.done){TRAVAIL.fin(r.value);TRAVAIL=null}return true}return !!meilleur}
  // refaire quelques dalles : ce qui y est posé (bâtiments, murs, arbres, lampadaires, voitures) est ôté, puis revient au fil des images
  function rafraichir(t){KIT.revoir();for(const d of DAL){if(!t(d))continue;const o=(k,v)=>{const m=d[k];if(m&&m!==1){sc.remove(m);m.geometry.dispose()}d[k]=v};
      o('bat',null);o('pont',null);o('det',undefined);o('clo',null);if(d.lam!==undefined){if(d.lam)sc.remove(d.lam);d.lam=undefined}if(d.sig!==undefined){if(d.sig){sc.remove(d.sig);SIG.oter(d.sig)}d.sig=undefined}for(const k of['arb','jar']){if(d[k]&&d[k]!==1)FL.ranger(d[k]);d[k]=null}if(d.gar){sc.remove(d.gar);d.gar.dispose();d.gar=null}}}
  // rue la plus proche
  function rue(x,z,max=.03){let m=max,n=0;const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;for(const r of RU[jj*DX+ii]){if(!r.nom)continue;for(let k=1;k<r.X.length;k++){const ax=r.X[k-1],az=r.Z[k-1],dx=r.X[k]-ax,dz=r.Z[k]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),ux=ax+dx*t-x,uz=az+dz*t-z,d=Math.sqrt(ux*ux+uz*uz);if(d<m){m=d;n=r.nom}}}}return n?V.noms[n]:''}
  // ---------- l'île passe dessous : les mailles de la carte sont celles du secteur
  {const {I0,J0}=C,{NX,pos}=ile;for(let j=1;j<NJ;j++)for(let i=1;i<NI;i++){let m=0;for(let b=-24;b<=24&&!m;b+=4)for(let a=-24;a<=24;a+=4)if(MER[clamp(j*16+b,0,VZ-1)*VX+clamp(i*16+a,0,VX-1)]<250){m=1;break}pos.setY((J0+j)*NX+I0+i,m?-.0004:-.03)}pos.needsUpdate=true}
  // ---------- monuments : église et clocher de Sainte-Rose, Notre-Dame-des-Laves et la coulée de 1977, pont suspendu, façades relevées
  const POSES=[];{const D=await paquet(base+'monuments.png'),t=D.getUint32(0,true),TE=JSON.parse(new TextDecoder().decode(new Uint8Array(D.buffer,D.byteOffset+4,t))),gl=new GLTFLoader();
    for(const n in TE){const [o,l]=TE[n],u=new Uint8Array(D.buffer,D.byteOffset+4+t+o,l).slice(),g=await gl.parseAsync(defiltrer(u).buffer,''),A=[];g.scene.updateMatrixWorld(true);
      g.scene.traverse(m=>{if(!m.isMesh)return;const q=m.geometry.clone();if(!q.index){const c=q.attributes.position.count,ix=new Uint32Array(c);for(let i=0;i<c;i++)ix[i]=i;q.setIndex(new T.BufferAttribute(ix,1))}for(const a of['position','normal']){const w=q.attributes[a];if(w&&(w.isInterleavedBufferAttribute||!(w.array instanceof Float32Array))){const f=new Float32Array(w.count*3);for(let i=0;i<w.count;i++)f.set([w.getX(i),w.getY(i),w.getZ(i)],i*3);q.setAttribute(a,new T.BufferAttribute(f,3))}} // maisons rangées en nombres courts
        q.applyMatrix4(m.matrixWorld);const cs=q.attributes.color;for(const a of Object.keys(q.attributes))if(a!=='position'&&a!=='normal')q.deleteAttribute(a);
        const c=m.material.color,nb=q.attributes.position.count,k=new Float32Array(nb*3);for(let i=0;i<nb;i++){const f=cs?cs.getX(i)*1.5:1;k[i*3]=c.r*f;k[i*3+1]=c.g*f;k[i*3+2]=c.b*f}q.setAttribute('color',new T.BufferAttribute(k,3));A.push(q)});
      const G=mergeGeometries(A);G.scale(.001,.001,.001);G.computeBoundingSphere();MOD[n]=G}
    const mDeux=mMod.clone();mDeux.side=T.DoubleSide;mDeux.userData=mMod.userData;mDeux.onBeforeCompile=mMod.onBeforeCompile;const clef=mMod.customProgramCacheKey();mDeux.customProgramCacheKey=()=>clef+'-2';
    for(const m of PLM.poses){const y=m.y!=null?m.y/1000:sol(m.x,m.z);const pose=n=>{const o=new T.Mesh(MOD[n],mDeux);o.position.set(m.x,y+(m.dy||0)/1000,m.z);o.rotation.set(m.rx||0,m.r,0,'YXZ');o.receiveShadow=true;sc.add(o);return o};const pres=pose(m.n),loin=pose(m.n+'-loin');loin.castShadow=true;pres.visible=false;POSES.push({m,pres,loin})}}
  const voirPoses=(x,z,h)=>{for(const p of POSES){const l=Math.hypot(p.m.x-x,p.m.z-z,h)>(petit?.16:.3)+(p.m.ray||0);p.loin.visible=l;p.pres.visible=!l;p.pres.castShadow=!l}};
  // murs des monuments qui n'ont pas de bâtiment IGN dessous (piliers, coulée) : [x, z, rayon en km]
  const buteMonu=(x,z)=>PLM.murs.some(([a,b,r])=>(x-a)*(x-a)+(z-b)*(z-b)<r*r);
  // ---------- les ponts portent le marcheur : hauteur du tablier dessiné, seulement quand on y est déjà
  const PONTS=[],GP=new Map(),cP=(x,z)=>Math.floor(x/.02)*65536+Math.floor(z/.02);
  const poserPont=s=>{const k=PONTS.push(s)-1;for(let a=Math.floor((Math.min(s[0],s[3])-s[6])/.02);a<=Math.floor((Math.max(s[0],s[3])+s[6])/.02);a++)for(let b=Math.floor((Math.min(s[1],s[4])-s[6])/.02);b<=Math.floor((Math.max(s[1],s[4])+s[6])/.02);b++){const c=a*65536+b;(GP.get(c)||GP.set(c,[]).get(c)).push(k)}};
  for(const L of RU)for(const r of L)if(r.pos>0&&r.t<8)for(let i=1;i<r.X.length;i++)poserPont([r.X[i-1],r.Z[i-1],r.Y[i-1],r.X[i],r.Z[i],r.Y[i],r.w/2+.0008]);
  PLANCHERS.forEach(poserPont);
  function tablier(x,z,y){let h=0;for(const k of GP.get(cP(x,z))||[]){const s=PONTS[k],u=s[3]-s[0],w=s[4]-s[1],t=clamp(((x-s[0])*u+(z-s[1])*w)/(u*u+w*w||1),0,1);if(Math.hypot(s[0]+u*t-x,s[1]+w*t-z)>s[6])continue;const v=s[2]+(s[5]-s[2])*t+.00012;if(y>v-.0012&&v>h)h=v}return h}
  const dans=(x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1;
  const toitVivant=(x,z)=>{const t=toitEn(x,z);if(t>0&&PASSE){const p=PASSE.plafond(x,z);if(p!=null&&U.uJ.value.y<p)return-1}return t}; // sous un porche (passages.js), pas de toit
  return{id,V,cadre:C,dans,sol,solNu,toitEn:toitVivant,plafond:(x,z)=>PASSE?PASSE.plafond(x,z):null,rue,terreA,dalles,rafraichir,carteIm,MER,VX,VZ,tablier,gardeCorps:(x,z,y)=>!!tabliers()&&TAB_.bute(x,z,y),surPont:(x,z,y)=>tablier(x,z,y)>sol(x,z)+.0018,voirPoses,
    // sur un tablier, les murs et clôtures qui passent loin dessous n'arrêtent pas
    bute:(x,z)=>buteMonu(x,z)||(SIG.bute(x,z)||BO.bute(x,z))&&!(tablier(x,z,1)>sol(x,z)+.0018),
    proches:(x,z,h)=>FL.proches(x,z,h),
    nuit(n){mFl.opacity=n*.42;mTe.opacity=Math.min(1,n*1.6);mHa.opacity=Math.min(.9,n*1.1)},
    interne:{solDecor:sol,get TAB(){return tabliers()},ALLONGE,GARDES,CHA,TUN,TU,BORDS,CANX,RAL,BAT,RU,GR,BO,FL,KIT,SIG,DAL,SOLS,PAS,RACC,PLAT,PROF,RAMPES,RH,POSES,PONTS,DX,DZ,LX,LZ,X0,Z0,FH,VX,VZ,PX,PZ,chaussee,toitVu},
    etat:()=>({bat:DAL.filter(d=>d.bat).length,rues:DAL.filter(d=>d.rue).length,photo:DAL.filter(d=>d.tex&&d.tex.pret).length,batiments:BAT.reduce((a,l)=>a+l.length,0),troncons:RU.reduce((a,l)=>a+l.length,0)})};
}
