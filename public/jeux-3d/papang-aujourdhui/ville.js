// Saint-Denis d'aujourd'hui, bâtie sur les données ouvertes de l'IGN (BD TOPO, LiDAR HD, BD ORTHO, Licence Ouverte Etalab 2.0).
// 1 unité = 1 km, comme l'île du labo. Tout se construit par dalles de 809 m autour du joueur.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {creerFlore} from './flore.js';
import {creerBords} from './clotures.js';
import {creerCirculation} from './circulation.js';
import {creerSignalisation} from './signalisation.js';
import {creerKit} from './kit.js';
import {creerFacades} from './facades.js';
import {creerMaison,meubler} from './maison.js';
import {eclairer} from './lumiere.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {creerArrets} from './arrets.js';import {creerEauRoute} from './eau-route.js';
const RUES26=typeof location==='undefined'||!/[?&]rues26=0/.test(location.search); // ?rues26=0 : les rues d'avant le contrôle du 26 déc. 2026, pour comparer
const CM5=5e-5, clamp=(v,a,b)=>v<a?a:v>b?b:v, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
import {octets,paquet} from './lib/octets.js';export {octets,paquet}; // données rangées dans un PNG sans perte
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
// ---------- palettes de façades : repères inventés, les données ne disent pas la couleur des murs
const MURS=['#f4f1e8','#f7ecd2','#f3dfae','#e9d3b4','#dfe7ea','#cfe0e6','#f2d6c6','#e8c9a0','#ece7dc','#d9d7d0','#f6e6a8','#cfdcc4'].map(c=>{const k=new T.Color(c).convertLinearToSRGB();const q=new T.Color(c);return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]});

export async function creerVille({ren,sc,ile,petit,tablette,base,progres=()=>{},routes=null,tele=null,sports=null,gare=null}){
  const K=ile.K, V=await (await fetch(base+'ville.json')).json(), C=V.cadre, {X0,Z0,X1,Z1,NI,NJ}=C;
  progres(.35,'Relief de la ville');
  const VX=NI*16+1,VZ=NJ*16+1,FH=new Float32Array(VX*VZ),MER=new Uint8Array(VX*VZ);
  {const r=await octets(base+'relief.png');for(let i=0;i<r.n;i++){FH[i]=(r.p[i*4]*256+r.p[i*4+1])*2e-5;MER[i]=r.p[i*4+2]}}
  /* la côte : le fichier classe « terre » une bande d'eau à hauteur zéro, large de 100 à 200 m. Tout ce qui est à moins de 30 cm et touche la mer redevient la mer, puis le bord est adouci */
  {const pile=[],vu=new Uint8Array(VX*VZ);for(let i=0;i<VX*VZ;i++)if(MER[i]===0){vu[i]=1;pile.push(i)}
    while(pile.length){const k=pile.pop(),x=k%VX;for(const v of[x>0?k-1:-1,x<VX-1?k+1:-1,k-VX,k+VX]){if(v<0||v>=VX*VZ||vu[v]||FH[v]>.0003)continue;vu[v]=1;MER[v]=0;pile.push(v)}}
    const bord=[];for(let j=1;j<VZ-1;j++)for(let i=1;i<VX-1;i++){const k=j*VX+i;let s=0;for(let b=-VX;b<=VX;b+=VX)s+=MER[k+b-1]+MER[k+b]+MER[k+b+1];if(s>0&&s<2295)bord.push(k,Math.round(s/9))}
    for(let q=0;q<bord.length;q+=2)MER[bord[q]]=bord[q+1]}
  const PX=(X1-X0)/(VX-1),PZ=(Z1-Z0)/(VZ-1);
  for(const pose of [tele,sports,gare])if(pose)for(const [zx,zz,zr] of pose.zones)for(let j=Math.max(0,Math.floor((zz-zr-Z0)/PZ));j<=Math.min(VZ-1,Math.ceil((zz+zr-Z0)/PZ));j++)for(let i=Math.max(0,Math.floor((zx-zr-X0)/PX));i<=Math.min(VX-1,Math.ceil((zx+zr-X0)/PX));i++){const h=pose.creux(X0+i*PX,Z0+j*PZ);if(h!==null&&FH[j*VX+i]>h)FH[j*VX+i]=h} // le relief passe sous les gares du téléphérique
  function solNu(x,z){const a=clamp((x-X0)/PX,0,VX-1.001),b=clamp((z-Z0)/PZ,0,VZ-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*VX+i,ha=FH[k],hd=FH[k+1],hb=FH[k+VX],hc=FH[k+VX+1];return u+v<=1?ha+u*(hd-ha)+v*(hb-ha):hc+(1-u)*(hb-hc)+(1-v)*(hd-hc)}
  // terrasse de la cathédrale : le relief a un point tous les 6 m, trop peu pour un mur et des marches. Mesures du laser (IGN), repère du modèle Blender (x vers le sud, y vers le chevet, mètres)
  const TERR=(()=>{const mx=-7.90497,mz=-27.62993,r=-1.3405,c=Math.cos(r),s=Math.sin(r),y=.022964,XN=-20.5,XS=18.5,YO=-34.6,YE=28.8;
    const loc=(x,z)=>{const a=(x-mx)*1000,b=(z-mz)*1000;return[a*c-b*s,-(a*s+b*c)]},monde=(u,v)=>[mx+(u*c-v*s)/1000,mz+(-u*s-v*c)/1000];
    const marche=(d,p,h)=>Math.ceil(Math.max(0,d)/p-1e-6)*h;
    function haut(u,v){ // hauteur en mètres au-dessus du parvis, ou null hors de la terrasse
      if(Math.abs(u)<7&&v<-32&&v>-34.8)return -marche(-32-v,.35,.157);
      if(u<XN||u>XS+.9||v<YO||v>YE&&!(u>-6.1&&u<7&&v<30.1))return null;
      if(u>XS)return v>-9.4&&v<-1.3?-marche(u-XS+.2,.3,.14):null;
      if(Math.abs(u)<7&&v<-32)return null;
      let h=0;if(v>-32&&v<-23.8)h=Math.max(0,.42-marche(Math.max(Math.abs(u)-7.25,-28.22-v),.34,.14));
      const e=Math.abs(u)-12.45;if(e>0&&e<2.5){const k=Math.max(e-.9,Math.abs(v+4.5)-2.1);if(k<.8)h=Math.max(h,.8-marche(k,.16,.16))}
      return h}
    // sous la terrasse, le relief redescend au niveau de la rue la plus proche : rien ne dépasse du mur
    const nv=[],N0=FH.slice(),brut=(x,z)=>{const i=clamp(Math.round((x-X0)/PX),0,VX-1),j=clamp(Math.round((z-Z0)/PZ),0,VZ-1);return N0[j*VX+i]};
    const ci=Math.round((mx-X0)/PX),cj=Math.round((mz-Z0)/PZ);
    for(let j=cj-9;j<=cj+9;j++)for(let i=ci-9;i<=ci+9;i++){const [u,v]=loc(X0+i*PX,Z0+j*PZ);if(u<XN-4.5||u>XS+.4||v<YO+.2||v>YE+5)continue;const dehors=u<XN||v>YE+1.3;
      const d=[[u-XN,XN-7.5,v],[XS-u,XS+5,v],[v-YO,u,YO-4],[YE-v,u,YE+7]].sort((a,b)=>a[0]-b[0])[0],p=monde(d[1],d[2]);nv.push([j*VX+i,dehors?Math.min(N0[j*VX+i],brut(...p)+.00012):Math.min(y-.0006,brut(...p)-.0001)])}
    for(const [k,h] of nv)FH[k]=h;
    return{y,haut,loc,mx,mz}})();
  // marches et perrons des monuments du lot 7, mêmes cotes que monuments2.py : [x, z, orientation, altitude, rayon, hauteur en mètres au point (u,v) du modèle ou null]
  const gradin=(d,p,h)=>Math.ceil(Math.max(0,d)/p-1e-6)*h;
  let POSE=false;   // vrai pendant le dessin des chaussées : elles passent sous la marche du monument aux morts
  const PERRON=[[-8.46887,-27.33228,1.9205,.02619,.03,(u,v)=>{if(v>-19||v<-25.2)return null;const d=Math.max(-22.4-v,(Math.abs(u)-9.6)*.9);return d>2.52?null:.42-gradin(d,.36,.17)}],
    [-7.60895,-26.48203,-2.8246,.03948,.014,(u,v)=>Math.abs(u)<6.8&&v>-10.45&&v<-6?(v<-9.75?-.02:.18):null],
    [-7.9613,-27.4415,1.883,.03154,.024,(u,v)=>{if(Math.abs(u)<9.4&&v<-19.6&&v>-20.6)return -.85;return Math.abs(u)<8.1&&v<=-20.6&&v>-22.2?-1-gradin(-20.77-v,.32,.17):null}],
    [-8.18012,-27.80316,-2.8506,.011805,.034,(u,v)=>{for(const [c,y,l,n,h] of [[0,1.7,2.6,6,.10],[-19.6,-5.6,1.5,7,-.02],[19.6,-5.6,1.5,7,-.02]])if(Math.abs(u-c)<l&&v<y&&v>y-n*.36)return h-gradin(y-.34-v,.36,.19);
      const a=u+.35,b=v+18.4;if(Math.abs(a)<2.2&&b<-9.9&&b>-12.6)return -1.1-gradin(-10.2-b,.36,.16);return (a/12.1)**2+(b/10)**2<1?(Math.hypot(a,b)<3.75?-.8:-1.08):null}],
    [-6.95043,-27.24693,-.5074,.01035,.01,(u,v)=>u>-6.95&&u<3.65&&v>-4.95&&v<-2?Math.max(.21+(v+2.4)*.06,Math.abs(u)<1.55&&v>-3.2?.33:-9):null],
    // monument aux morts : marche de pourtour, puis emmarchement en arcs de cercle (cotes de monuments11.py)
    [-7.93485,-27.47987,3.454,.0298,.0036,(u,v)=>{const r=Math.hypot(u,v);if(POSE||r>3.3)return null;if(r>2.8)return .33;return Math.abs(Math.atan2(u,-v))<.66?(r>2.46?.6:r>2.12?.83:r>1.8?1.06:r>1.48?1.3:1.54):.33}],
    // rue de Paris (lot 14), mêmes cotes que monuments8.py : galeries et escaliers des quatre villas
    [-7.85539,-27.12978,1.885,.03663,.009,(u,v)=>{const a=Math.abs(u),d=-3-v;if(v>0||d>1.02)return null;return d<=0?(a<6.15?.62:null):a<6.45+.3*Math.ceil(d/.34)?.62-gradin(d,.34,.17):null}],
    [-7.81111,-27.15778,-1.2636,.03548,.019,(u,v)=>v<0&&v>-3.4&&u>-17.8&&u<16?.42:Math.abs(u)<1.8&&v<0&&v>-4.2?.22:null],
    [-7.76328,-26.89504,1.8675,.03925,.0085,(u,v)=>{if(v>0)return null;const d=Math.max(-3-v,(Math.abs(u)-4.5)*1.7);return d>2.72?null:1.28-gradin(d,.34,.155)}],
    [-7.69734,-26.81962,-1.2758,.03913,.0095,(u,v)=>{const a=Math.abs(u);if(v>2.3||a>7.6)return null;if(v>-.1||a<4.35&&v>-2.45)return 1.02;return a>7.25?null:v>-2.45?.855:v>-4.37?1.02-gradin(-2.45-v,.32,.165):null}]].map(q=>[...q,Math.cos(q[2]),Math.sin(q[2])]);
  // front de mer du Barachois : le muret et la terre rouge derrière lui, une hauteur mesurée tous les 50 cm (outils/papang-aujourdhui/barachois.py)
  const FM=await (await fetch(base+'barachois.json')).json(),FI=await octets(base+'barachois.png'),FHA=FI.n/FM.l,FX1=FM.x+(FM.l-1)*FM.pas,FZ1=FM.z+(FHA-1)*FM.pas;
  function solFM(x,z){if(x<FM.x||z<FM.z||x>=FX1||z>=FZ1)return -1;const a=(x-FM.x)/FM.pas,b=(z-FM.z)/FM.pas,i=a|0,j=b|0,u=a-i,v=b-j;let s=0,t=0;for(const [k,w] of [[j*FM.l+i,(1-u)*(1-v)],[j*FM.l+i+1,u*(1-v)],[(j+1)*FM.l+i,(1-u)*v],[(j+1)*FM.l+i+1,u*v]]){const q=FI.p[k*4];if(q){s+=q*w;t+=w}}return t>.4?.0045+s/t*1e-5:-1}
  function buteFM(x,z){if(x<FM.x-.002||z<FM.z-.002||x>FX1||z>FZ1)return false;const M=FM.mur;for(let k=1;k<M.length;k++){const [a,b]=M[k-1],u=M[k][0]-a,v=M[k][1]-b,n=u*u+v*v,t=((x-a)*u+(z-b)*v)/n;if(t<-.02||t>1.02)continue;const d=((z-b)*u-(x-a)*v)/Math.sqrt(n);if(d<.00036&&d>-.0010)return true}
    for(const [a,b,r,l,p] of FM.obst){const u=x-a,v=z-b,c=Math.cos(r),s=Math.sin(r),q=u*s+v*c,w=u*c-v*s;if(Math.abs(w)<p*.001+.0003&&q<(l+.35)*.001&&q>-(l+.2)*.001)return true}return false}
  const JR=-2.8246,JC=Math.cos(JR),JS=Math.sin(JR);
  function solJE(x,z){const a=(x+7.60895)*1000,b=(z+26.48203)*1000;if(a*a+b*b>36100)return 0;const u=a*JC-b*JS,v=-(a*JS+b*JC);const d=(u-35.5)*(u-35.5)+(v+90.35)*(v+90.35);if(d<25)return .00003+.00009*(1-clamp((Math.sqrt(d)-2)/3,0,1));return v>-178.2&&v<-11.2&&u>-14.5&&u<30.5?.000055:0}   // allées et pelouse du Jardin de l'État, posées sur le relief
  function buteCV(x,z){const a=(x+7.93485)*1000,b=(z+27.47987)*1000,q=a*a+b*b;if(q>7.9)return false;const c=-.95156,s=-.30747,u=a*c-b*s,v=-(a*s+b*c);return Math.abs(Math.atan2(u,-v))>.6||q<1.3}   // massifs, obus et contreforts du monument aux morts
  function buteJE(x,z){const a=(x+7.60895)*1000,b=(z+26.48203)*1000;if(a*a+b*b>32400)return false;const v=-(a*JS+b*JC),u=a*JC-b*JS-.0135*(v+129);{const p=a*JC-b*JS-35.5,q=v+90.35,d=p*p+q*q;if(d<5.3&&d>1.8&&Math.abs(Math.atan2(Math.min(Math.abs(p),Math.abs(q)),Math.max(Math.abs(p),Math.abs(q))))<.59)return true}return u>14.95&&u<24.05&&(v>-161.65&&v<-95.85||v>-85.65&&v<-48.35)}   // les margelles des deux bassins
  const SOLS=[]; // sols ajoutés par un autre fichier (la voie du Ti train et son quai, lontan.js) : hauteur en km, 0 si rien
  let BV=null,BVI=null,BVP=null,BVL=null; // lot 15 : la maison de Boisvilliers, où l'on entre (maison.js)
  function sol(x,z){if(BV){const h=BV.sol(x,z);if(h!==null)return h}if(routes){const r=routes.surVille(x,z);if(r!=null)return r}return solJeu(x,z)}
  function solJeu(x,z){let h=Math.max(solNu(x,z)+solJE(x,z),solFM(x,z));for(const f of SOLS)h=Math.max(h,f(x,z));for(const [mx,mz,,y,R,f,c,s] of PERRON){const a=x-mx,b=z-mz;if(a>R||a<-R||b>R||b<-R)continue;const t=f((a*c-b*s)*1000,-(a*s+b*c)*1000);if(t!==null)h=Math.max(h,y+t/1000)}
    if(Math.abs(x-TERR.mx)>.045||Math.abs(z-TERR.mz)>.045)return h;const [u,v]=TERR.loc(x,z),t=TERR.haut(u,v);return t===null?h:TERR.y+t/1000}
  // marches, perrons et galeries tels qu'ils sont dessinés, relevés tous les 10 cm sur les modèles eux-mêmes (outils/papang-aujourdhui/marches.py).
  // Seul le marcheur s'en sert : chaussées, arbres et clôtures se posent toujours sur `sol`. `?marches=0` les retire (c'est ainsi que l'outil mesure).
  const MAR=[],MJ=new URLSearchParams(location.search).get('marches')==='0'?null:await (await fetch(base+'marches.json')).json();
  if(MJ)for(const [x,z,r,y,i0,j0,l,h,R] of MJ.m){const g=new Int16Array(l*h).fill(-32768);for(let k=0;k<R.length;k+=4)g.fill(R[k+3],R[k]*l+R[k+1],R[k]*l+R[k+1]+R[k+2]);MAR.push([x,z,y,Math.cos(r),Math.sin(r),i0,j0,l,h,g,Math.hypot(Math.max(-i0,i0+l),Math.max(-j0,j0+h))*MJ.pas/1000])}
  const PAS=[]; // dalles ajoutées par un autre fichier pour le seul marcheur (l'allée de la kaz) : hauteur en km, 0 si rien
  function solMarche(x,z){let h=sol(x,z);for(const f of PAS)h=Math.max(h,f(x,z));for(const [mx,mz,y,c,s,i0,j0,l,n,g,D] of MAR){const a=x-mx,b=z-mz;if(a>D||a<-D||b>D||b<-D)continue;const i=Math.round((a*c-b*s)*1000/MJ.pas)-i0,j=Math.round(-(a*s+b*c)*1000/MJ.pas)-j0;if(i<0||j<0||i>=l||j>=n)continue;const q=g[j*l+i];if(q>-32768)h=Math.max(h,y+q*1e-6)}return h}
  // les bassins des monuments : on n'y marche pas [x, z, orientation, puis u, v, rayon en mètres]
  const BASSINS=[[-7.9558,-27.6176,-1.3405,0,0,4],[-8.11676,-27.85042,0,0,0,4.8],[-8.18012,-27.80316,-2.8506,-.35,-18.4,3.75],[-7.84047,-27.30952,-1.2639,0,-14.3,1.85],[-7.84047,-27.30952,-1.2639,-9.7,-13.2,1.25],[-7.84047,-27.30952,-1.2639,9.9,-13.1,1.25],[-7.74581,-26.83402,1.7359,-.9,-8.2,1.85],[-7.85539,-27.12978,1.885,0,-13.3,3.6],[-7.85539,-27.12978,1.885,-3,-13.3,1.7],[-7.85539,-27.12978,1.885,3,-13.3,1.7]].map(([x,z,r,u,v,R])=>[x+(u*Math.cos(r)-v*Math.sin(r))/1000,z+(-u*Math.sin(r)-v*Math.cos(r))/1000,R/1000+.00015]);
  const buteBassin=(x,z)=>BASSINS.some(([a,b,R])=>(x-a)*(x-a)+(z-b)*(z-b)<R*R);
  const terreA=(x,z)=>MER[clamp(Math.round((z-Z0)/PZ),0,VZ-1)*VX+clamp(Math.round((x-X0)/PX),0,VX-1)];
  // là où un relevé de « Voirie péi » redessine la rue (routes.js), le sol du jeu passe dessous et les doublons disparaissent
  const cache=routes?routes.couvert:()=>false;
  // sous un relevé, on marche sur le relevé, même si le sol du jeu passait plus haut
  const masquer=routes&&routes.masquerAvec((x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1),HAUT={sol:3,solt:3,rue:3,front:3,pont:1,clo:3};
  ile.K.cote(MER,VX,VZ,[X0,Z0,X1,Z1]); /* la carte de l'île suit la côte relevée */
  ile.creuser((i,j)=>{let m=0;for(let b=-24;b<=24;b+=4)for(let a=-24;a<=24;a+=4)if(MER[clamp(j*16+b,0,VZ-1)*VX+clamp(i*16+a,0,VX-1)]<250)m=1;return m});
  const DX=14,DZ=10,LX=(X1-X0)/DX,LZ=(Z1-Z0)/DZ;
  // ---------- lumière et air communs
  const EFFACE=new Set(gare?['clo','facade','flo','flol','kit','sigb','sigg','sign','plot','sol','solt']:[]); // ce qui s'efface sur l'ancienne voie tant que le Ti train est revenu (gare.js)
  const U={...(gare?gare.uniformes:{}),uKit:{value:new T.Vector3()},uNuit:{value:0},uMou:{value:0},uT:{value:0},kSansMer:K.uniforms.kSansMer,uJ:{value:new T.Vector3()},kSol:K.uniforms.kSol,kLum:K.uniforms.kLum,kAmb:K.uniforms.kAmb,kHor:K.uniforms.kHor,kZen:K.uniforms.kZen,kAir:K.uniforms.kAir};
  const BRUME='uniform vec3 kLum,kAmb,kHor;uniform float kAir;vec3 brume(vec3 c,vec3 P,float d){float dy=P.y-cameraPosition.y,b=.55,I=abs(dy)<.02?exp(-b*max(0.,P.y)):(exp(-b*max(0.,cameraPosition.y))-exp(-b*max(0.,P.y)))/(b*dy);float f=1.-exp(-.052*kAir*max(0.,d-.6)*max(0.,I));return mix(c,mix(vec3(.105,.215,.43)*(kLum+kAmb)*.72,kHor,smoothstep(.25,.95,f)),f);}\n';
  function air(m,cle,vs={},fs={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,m.userData.u||{});
      s.vertexShader='varying vec3 vPw;\n'+(vs.tete||'')+s.vertexShader.replace('#include <project_vertex>','vec4 kwP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nkwP=instanceMatrix*kwP;\n#endif\nvPw=(modelMatrix*kwP).xyz;\n'+(vs.corps||'')+'\n#include <project_vertex>');
      s.fragmentShader='varying vec3 vPw;uniform float uNuit,uT;uniform vec3 uJ;\n'+(EFFACE.has(cle)?'uniform sampler2D uVT;uniform vec4 uVB;uniform float uVOn;\n':'')+BRUME+(fs.tete||'')+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(EFFACE.has(cle)?'if(uVOn>.5){vec2 qV=(vPw.xz-uVB.xy)*uVB.zw;if(qV.x>0.&&qV.y>0.&&qV.x<1.&&qV.y<1.){vec2 hV=texture2D(uVT,qV).rg;'+(cle.startsWith('sol')?'if(hV.r>-.01&&hV.r<1.9&&vPw.y*1000.>hV.g-.2)discard;':'if(hV.r<2.4&&vPw.y*1000.>hV.g-.6)discard;')+'}}\n':'')+(fs.couleur||'')).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(fs.emis||'')).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=brume(gl_FragColor.rgb,vPw,distance(cameraPosition,vPw));\n'+(fs.fin||''))};
    m.customProgramCacheKey=()=>'kwville-'+cle;if(masquer&&HAUT[cle])masquer(m,HAUT[cle]);return m}
  const aniso=Math.min(8,ren.capabilities.getMaxAnisotropy());
  const charge=new T.TextureLoader(),tx=(u,ok)=>{const t=charge.load(u,ok);t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.flipY=false;return t};
  // ---------- sol : photo aérienne posée sur le relief fin
  progres(.42,'Photo de la ville');
  const ensemble=await new Promise(r=>{const t=charge.load(base+'ensemble.webp',()=>r(t));t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.flipY=false});
  const bru=(()=>{const n=256,d=new Uint8Array(n*n*4),oct=g=>{const q=Float32Array.from({length:g*g},Math.random);return(x,y)=>{const a=x/n*g,b=y/n*g,i=a|0,j=b|0,u=a-i,v=b-j,s=t=>t*t*(3-2*t),U=s(u),V=s(v),p=(k,l)=>q[(l%g)*g+k%g];return(p(i,j)*(1-U)+p(i+1,j)*U)*(1-V)+(p(i,j+1)*(1-U)+p(i+1,j+1)*U)*V}},o=[8,16,32,64,128].map(oct);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4,a=o.map(f=>f(x,y));d[k]=clamp(((a[1]*.3+a[2]*.3+a[3]*.25+a[4]*.15)-.5)*2.1+.5,0,1)*255;d[k+1]=clamp(((a[0]*.5+a[1]*.3+a[2]*.2)-.5)*2+.5,0,1)*255;d[k+2]=clamp((a[3]*.4+a[4]*.6-.5)*1.9+.5,0,1)*255;d[k+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  // sols péi (labo « Voirie péi », KwFX Sols) : près de l'œil, le grain de neuf sols photographiés (CC0) remplace celui de la photo aérienne ;
  // la nature du sol est devinée d'après la couleur de la photo (niveau C). ?sols=0 rend l'ancien sol.
  const SOLP=window.KwFX_SOLS?await KwFX_SOLS.charger({THREE:T,base:'sols/',unite:1000,anisotropie:aniso,pres:120,loin:650}):null;
  /* carte des sols relevée (26 déc. 2026) : végétation lue dans l'infrarouge de la BD ORTHO IRC, lits de ravine de la BD Topage ; ?solscarte=0 rend la couleur seule */
  if(SOLP&&SOLP.carte&&new URLSearchParams(location.search).get('solscarte')!=='0')try{const [cj,co]=await Promise.all([fetch(base+'sols-carte.json').then(r=>r.json()),octets(base+'sols-carte.png')]);SOLP.carte({donnees:new Uint8Array(co.p.buffer),l:co.l,h:co.h,x0:cj.x0,z0:cj.z0,x1:cj.x1,z1:cj.z1})}catch(e){console.warn('carte des sols',e)}
  // bord de mer relevé par l'IGN (BD TOPO, zone d'estran) : sable noir et galets de plage (outils/voirie-blender/littoral.py)
  if(SOLP)await SOLP.littoral('sols/');
  if(SOLP)sc.onBeforeRender=((av)=>function(r,s,c){SOLP.maj(c);if(av)av.apply(this,arguments)})(sc.onBeforeRender&&sc.onBeforeRender!==T.Object3D.prototype.onBeforeRender?sc.onBeforeRender:null);
  const SOLF={tete:'varying float vA;uniform sampler2D uBr;uniform float uFin,kSansMer;\n'+(SOLP?'#define KW_SOLS\n'+SOLP.glsl:''),couleur:`
    float dS=distance(cameraPosition,vPw);vec3 kk=diffuseColor.rgb;
#if defined(KW_SOLS)&&defined(USE_MAP)
    {float ctS=length(pow(textureLod(map,vMapUv,1.).rgb,vec3(.4545))-pow(textureLod(map,vMapUv,3.).rgb,vec3(.4545)));diffuseColor.rgb=kwSol(kk,vPw,dS,ctS)*.66;}
#else
    float ng=texture2D(uBr,vPw.xz*2900.).b,nh=texture2D(uBr,vPw.zx*900.).r;float n1=texture2D(uBr,vPw.xz*230.).b,n2=texture2D(uBr,vPw.zx*61.).r,n3=texture2D(uBr,vPw.xz*17.).g,lu=dot(kk,vec3(.3,.55,.15));
    float vert=smoothstep(-.012,.018,kk.g-max(kk.r,kk.b)+.004)*(1.-smoothstep(.30,.42,lu));
    vec3 herbe=mix(vec3(.050,.075,.022),vec3(.17,.18,.075),smoothstep(.25,.75,n1*.5+n2*.5))*(.65+.7*n3)*(.75+1.3*lu/.3);
    vec3 dur=mix(vec3(clamp(lu,.09,.42)),clamp(kk,vec3(.05),vec3(.5)),.18)*vec3(1.04,1.,.93)*(.52+.55*n1+.42*n2);
    float fi_=1.-smoothstep(.006,.035,dS);herbe*=mix(1.,.55+.95*mix(ng,nh,.45),fi_);dur*=mix(1.,.80+.40*mix(ng,nh,.5),fi_);vec3 pres=mix(dur,herbe,vert);float p1=1.-smoothstep(.045,.20,dS),p2=1.-smoothstep(.15,.7,dS);kk*=mix(1.,.72+.56*(n2*.6+n1*.4),p2);
    diffuseColor.rgb=mix(kk,pres,p1*.86)*.66;
#endif
    diffuseColor.a*=vA;
    // près de l'œil, la mer est celle du labo « Mer et houle » : la mer de la photo aérienne s'efface
    if(distance(vPw.xz,cameraPosition.xz)<kSansMer&&vPw.y<.0012&&(vA<.98||max(diffuseColor.b,diffuseColor.g)>diffuseColor.r*1.08||vPw.y<.0005))discard;`};
  const mSol=(map,tr,cle)=>{const m=new T.MeshLambertMaterial({map,transparent:tr});m.userData.u=Object.assign({uBr:{value:bru},uFin:{value:1}},SOLP?SOLP.uniforms:{});return air(m,cle||'sol'+(tr?'t':''),{tete:'attribute float aA;varying float vA;\n',corps:'vA=aA;'},SOLF)};
  const IDX={};
  function geoSol(i,j,pas){const n=128/pas,W=n+1,N=W*W+4*W,P=new Float32Array(N*3),Q=new Float32Array(N*3),A=new Float32Array(N),UV=new Float32Array(N*2);let ymin=9,ymax=-9;
    const o=(k,a,b,bas)=>{const gi=i*128+a*pas,gj=j*128+b*pas,g=gj*VX+gi,h=FH[g];P[k*3]=a*pas*PX;P[k*3+1]=h-(bas?.02:0);P[k*3+2]=b*pas*PZ;const l=FH[g-(gi>0?1:0)],r=FH[g+(gi<VX-1?1:0)],u=FH[g-(gj>0?VX:0)],d=FH[g+(gj<VZ-1?VX:0)];let nx=(l-r)/(2*PX),nz=(u-d)/(2*PZ);const L=Math.hypot(nx,1,nz);Q[k*3]=nx/L;Q[k*3+1]=1/L;Q[k*3+2]=nz/L;A[k]=MER[g]/255;UV[k*2]=a/n;UV[k*2+1]=b/n;ymin=Math.min(ymin,h);ymax=Math.max(ymax,h)};
    for(let b=0;b<W;b++)for(let a=0;a<W;a++)o(b*W+a,a,b);
    let k=W*W;for(let a=0;a<W;a++)o(k++,a,0,1);for(let a=0;a<W;a++)o(k++,a,n,1);for(let a=0;a<W;a++)o(k++,0,a,1);for(let a=0;a<W;a++)o(k++,n,a,1);
    if(!IDX[pas]){const I=[];for(let b=0;b<n;b++)for(let a=0;a<n;a++){const p=b*W+a;I.push(p,p+W,p+1,p+W,p+W+1,p+1)}const s=W*W;for(let a=0;a<n;a++){I.push(a,a+1,s+a,s+a,a+1,s+a+1);const f=n*W+a,F=s+W+a;I.push(f,F,f+1,F,F+1,f+1);const g=a*W,G=s+2*W+a;I.push(g,G,g+W,G,G+1,g+W);const h=a*W+n,H=s+3*W+a;I.push(h,h+W,H,H,h+W,H+1)}IDX[pas]=new T.BufferAttribute(new Uint32Array(I),1)}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(Q,3));G.setAttribute('aA',new T.BufferAttribute(A,1));G.setAttribute('uv',new T.BufferAttribute(UV,2));G.setIndex(IDX[pas]);
    G.boundingSphere=new T.Sphere(new T.Vector3(LX/2,(ymin+ymax)/2,LZ/2),Math.hypot(LX/2,LZ/2,(ymax-ymin)/2+.02));return G}
  // ---------- façades
  const mBat=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'bat',{tete:'attribute vec2 aF;attribute vec4 aB;varying vec2 vF;flat varying vec4 vB;\n',corps:'vF=aF*.01;vB=aB;'},{
    tete:`uniform vec3 uKit;varying vec2 vF;flat varying vec4 vB;vec3 kwEm=vec3(0.);
    float h1(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*7.13);}
    float bd(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}\n`,
    couleur:`
    {vec2 m=vF;float st=vB.x,sd=vB.y/255.,kwMat=255.-floor(vColor.a*255.+.5),kwM=floor(kwMat/16.),kwAge=mod(kwMat,16.);diffuseColor.a=1.;if(st>15.5){st-=16.;if(distance(vPw.xz,uKit.xy)<uKit.z)discard;}vec2 fw=max(fwidth(m),vec2(1e-3));float px=max(fw.x,fw.y),det=1.-smoothstep(.35,1.6,px);m.y-=10.;diffuseColor.rgb=pow(diffuseColor.rgb,vec3(2.2));vec3 mur=diffuseColor.rgb;
    if(st<4.5){float H=max(2.,vB.w*.25),cont=step(127.5,vB.z),nf=max(1.,mod(vB.z,128.)),fh=H/nf,row=floor(clamp(m.y/fh,0.,nf-.01)),fy=m.y-row*fh;
      float bw=st<.5?2.7+sd*1.1:st<1.5?2.8+sd*1.2:st<2.5?3.4+sd:st<3.5?5.5+sd*2.:2.9+sd*.8,co=floor(m.x/bw),fx=(fract(m.x/bw)-.5)*bw,r=h1(vec2(co+sd*97.,row+sd*31.)),r2=h1(vec2(co*1.7+3.+sd*53.,row*2.3+7.));
      float s=fh/3.;vec3 c=mur;float verre=0.,cad=0.,vol=0.,haut=2.2*s,rid=0.;float w=px*.6+.01;vec3 cvol=sd<.25?vec3(.10,.22,.16):sd<.5?vec3(.13,.20,.32):sd<.75?vec3(.22,.12,.07):vec3(.75,.74,.70);
      if(st<.5){float porte=row<.5&&r<.24?1.:0.,y0=porte>.5?.05:.95*s,y1=2.12*s,hw=porte>.5?.46:.52;verre=step(.13,r2+porte)*bd(fx,-hw,hw,w)*bd(fy,y0,y1,w);cad=step(.13,r2+porte)*bd(fx,-hw-.10,hw+.10,w)*bd(fy,y0-.08,y1+.10,w);vol=step(.13,r2)*(1.-porte)*step(.35,sd)*(bd(abs(fx),hw+.08,hw*2.-.02,w)*bd(fy,y0,y1,w));if(porte>.5&&r2>.4)verre*=.25;}
      else if(st<1.5){float bal=cont>.5?step(.5,row):step(.42,sd)*step(.5,mod(co+floor(sd*3.),3.));float hw=bal>.5?bw*.46:.62,y0=bal>.5?.12:.95*s,y1=2.25*s;verre=bd(fx,-hw,hw,w)*bd(fy,y0,y1,w);cad=bd(fx,-hw-.08,hw+.08,w)*bd(fy,y0-.08,y1+.08,w);
        c=mix(c,c*.93,step(.5,mod(row,2.)));if(bal>.5&&cont<.5){float gc=bd(fx,-bw*.47,bw*.47,w)*bd(fy,.1,1.08,w);verre*=1.-gc*(.72+.2*sin(m.x*52.)*det);cad*=1.;c=mix(c,mur*.55,bd(fx,-bw*.47,bw*.47,w)*bd(fy,1.08,2.6*s,w)*.75);}
        c=mix(c,min(vec3(1.),mur*1.12),bd(fy,-.1,.17,w));}
      else if(st<2.5){if(row<.5){float hw=bw*.43;rid=step(r2,.58)*bd(fx,-hw,hw,w)*bd(fy,.0,2.6*s,w);verre=step(.10,r)*bd(fx,-hw,hw,w)*bd(fy,.25,2.55*s,w)*(1.-rid);cad=bd(fx,-hw-.07,hw+.07,w)*bd(fy,.0,2.68*s,w);haut=2.55*s;float en=bd(fy,2.66*s,3.12*s,w)*step(h1(vec2(floor(co/4.)+sd*13.,sd*7.)),.5);float r2e=h1(vec2(floor(co/4.)*3.+sd*71.,sd*19.));vec3 ce=r2e<.2?vec3(.55,.07,.06):r2e<.4?vec3(.06,.17,.36):r2e<.52?vec3(.58,.40,.08):r2e<.64?vec3(.08,.26,.17):vec3(.66);c=mix(c,ce,en*.9);}
        else{verre=bd(fx,-.62,.62,w)*bd(fy,.95*s,2.2*s,w);cad=bd(fx,-.72,.72,w)*bd(fy,.86*s,2.3*s,w);vol=step(.5,sd)*bd(abs(fx),.72,1.3,w)*bd(fy,.95*s,2.2*s,w);}}
      else if(st<3.5){c*=1.-.10*det*step(.5,fract(m.x*2.2));if(row<.5&&r<.3){float g=bd(fx,-1.7,1.7,w)*bd(fy,.0,min(3.6,fh*.8),w);c=mix(c,vec3(.30,.33,.36)*(.85+.15*step(.5,fract(fy*3.))),g);}else verre=step(.6,r)*bd(fx,-1.4,1.4,w)*bd(fy,fh*.6,fh*.78,w);}
      else{verre=bd(fx,-.5,.5,w)*bd(fy,.75*s,2.55*s,w);cad=bd(fx,-.68,.68,w)*bd(fy,.62*s,2.75*s,w);c=mix(c,min(vec3(1.),mur*1.15),bd(fy,fh-.22,fh,w));}
      c=mix(c,vec3(.80,.79,.76),cad*.8);{float cr2=h1(vec2(co*3.1+sd*17.,sd*5.));vec3 cri=cr2<.5?vec3(.42,.43,.44):cr2<.75?vec3(.62,.62,.60):cr2<.88?vec3(.10,.19,.30):vec3(.30,.08,.06);float la=abs(fract(fy*11.)-.5)*2.;cri*=mix(.92,.70+.36*la,1.-smoothstep(.03,.07,px))*(.9+.14*h1(floor(m*vec2(1.1,2.3))));c=mix(c,cri,rid);}c=mix(c,cvol,vol*.9);float cr=det*(1.-smoothstep(.02,.05,abs(fx)))*.5;vec3 g=mix(vec3(.030,.045,.060),kHor*.30,.25+.55*r2*smoothstep(.0,1.,fy/fh));g=mix(g,vec3(.34,.32,.28)*(.75+.35*sin(fx*34.)*det),step(.62,h1(vec2(co+sd*7.,row*5.+sd*3.)))*step(row+.5,99.)*step(st,1.5)*step(.0,abs(fx)-.12)*.85);g=mix(g,vec3(.5),cr);g*=mix(1.,mix(.30,1.,smoothstep(.0,.42,haut-fy)),det);c=mix(c,g,verre);c*=1.-.16*det*bd(fy,haut+.02,haut+.16,w)*step(.01,cad+verre);
      {float nv=1.-max(verre,cad);
       if(kwM>4.5&&kwM<5.5)c*=1.-.22*det*nv*smoothstep(.40,.48,abs(fract(m.y/.19)-.5));
       else if(kwM>.5&&kwM<1.5){vec2 q=m/vec2(.42,.26);q.x+=.5*floor(q.y);float jo=max(smoothstep(.43,.49,abs(fract(q.x)-.5)),smoothstep(.40,.48,abs(fract(q.y)-.5)));c=mix(c,c*.55,jo*det*nv*.8);c*=1.+(.2*h1(floor(q)+sd*3.)-.1)*det*nv;}
       else if(kwM>5.5)c*=1.-.24*det*nv*(.5+.5*sin(m.x*81.6));
       if(kwAge>.5){float vie=kwAge<1.5?.55:kwAge<2.5?.36:kwAge<3.5?.18:.06,cou=h1(vec2(floor(m.x/.7)+sd*13.,3.))*smoothstep(.2,1.,1.-fract(fy/fh));
        c*=1.-vie*(.30*cou*det+.22*(1.-smoothstep(-1.2,1.4,m.y))+.18*vn(m*vec2(.4,.9)+sd*5.));c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),vie*.45*nv);}}
      float al=step(st<.5?.42:st<2.5&&row<.5&&st>1.5?.25:.58,r);kwEm=mix(vec3(1.,.62,.26),vec3(.85,.92,1.),step(.78,r2))*verre*al*uNuit*1.5;
      c*=mix(.62,1.,smoothstep(-.4,1.3,m.y))*mix(.80,1.,smoothstep(0.,.45,H-m.y+.02));c*=.97+.05*h1(floor(m*vec2(.7,.35))+sd*9.);
      vec3 moy=mix(mur,vec3(.18,.2,.23),st>2.5&&st<3.5?.08:.26)*.95;diffuseColor.rgb=mix(moy,c,1.-smoothstep(.9,2.6,px));}
    else if(st<5.5){float o=.5+.5*sin(m.x*41.);float d2=1.-smoothstep(.03,.09,fw.x);float sal=h1(floor(m*vec2(1.3,.35))+sd*40.);
      if(kwM>1.5&&kwM<2.5)diffuseColor.rgb*=(.90+.14*sal*det)*(1.-.10*h1(floor(m*.6)+sd*7.)*det);
      else if(kwM>2.5&&kwM<3.5){float rg=fract(m.y/.34),tu=abs(fract(m.x/.22+.5*floor(m.y/.34))-.5);diffuseColor.rgb*=mix(1.,(.78+.30*smoothstep(.0,.8,rg))*(1.-.25*smoothstep(.40,.5,tu)),d2)*(.93+.12*sal*det);}
      else if(kwM>3.5&&kwM<4.5){float jt=bd(fract(m.x/.55),.0,.04,.01);diffuseColor.rgb*=mix(1.,1.-.20*jt+.06*jt,d2)*(.95+.08*sal*det);}
      else{diffuseColor.rgb*=mix(1.,.74+.30*o,d2)*(.93+.12*sal*det)*(1.-.18*bd(fract(m.y/2.6),.0,.025,.01)*d2);
        if(kwM>.5&&kwAge>.5&&kwAge<2.5){float ro=smoothstep(.52,.80,.72*vn(m*vec2(.55,.22)+sd*11.)+.28*vn(m*2.3))*(.75+.25*o);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.13,.06)*(.8+.4*sal),ro*(kwAge<1.5?.7:.45)*det);}}}
    else if(st<6.5){diffuseColor.rgb*=.94+.10*h1(floor(m*.9)+sd*17.)*det;}
    else if(st<7.5){float f=abs(fract(m.x/.24)-.5)*2.;float b=m.y-.05-.13*sqrt(max(0.,1.-f*f));if(b<0.)discard;if(length(vec2((fract(m.x/.24)-.5)*.24,m.y-.17))<.034)discard;}
    else if(st>9.5&&st<10.5){float b=abs(fract(m.x/.11)-.5);if(px<.05&&b>.13&&abs(m.y-.95)>.05&&abs(m.y-.06)>.04)discard;diffuseColor.rgb*=.9;}
    else if(st<8.5){vec2 q=abs(fract(m/vec2(1.,.55))-.5);diffuseColor.rgb*=1.+2.2*max(smoothstep(.44,.48,q.x),smoothstep(.43,.48,q.y))*det;}
    }`,emis:'totalEmissiveRadiance+=kwEm;'});
  // ---------- lecture des bâtiments
  progres(.5,'Bâtiments');
  const DB=await paquet(base+'bati.png'),BAT=[];
  {let p=0;for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const n=DB.getUint32(p,true);p+=4;const L=[];for(let k=0;k<n;k++){const f=DB.getUint8(p),b={rk:f&3,leg:!!(f&32),us:DB.getUint8(p+1),h:DB.getUint16(p+2,true)/20,y:DB.getUint16(p+4,true)/20,re:DB.getUint8(p+6)/20,an:DB.getUint8(p+7)/255*Math.PI,c:[DB.getUint8(p+8),DB.getUint8(p+9),DB.getUint8(p+10)],fl:DB.getUint8(p+11),mi:DB.getUint8(p+12),a:[]};p+=13;const nr=(f>>2)&7;
      for(let r=0;r<nr;r++){const m=DB.getUint8(p++),q=new Float32Array(m*2);for(let t=0;t<m*2;t++){q[t]=DB.getInt16(p,true)*.05;p+=2}b.a.push(q)}
      const e=b.a[0];let S=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let t=0,m=e.length/2;t<m;t++){const u=(t+1)%m;S+=e[t*2]*e[u*2+1]-e[u*2]*e[t*2+1];x0=Math.min(x0,e[t*2]);x1=Math.max(x1,e[t*2]);z0=Math.min(z0,e[t*2+1]);z1=Math.max(z1,e[t*2+1])}b.S=S/2;b.bb=[x0,z0,x1,z1];L.push(b)}BAT.push(L)}}
  /* matériaux des murs et du toit, année d'apparition (BD TOPO, fichiers fonciers ; 26 déc. 2026) : une fiche de 3 octets par bâtiment, même ordre que bati.png.
     Un attribut que l'IGN ne connaît pas vaut 0 et le bâtiment garde son ancien dessin. ?ign=0 rend l'ancien dessin partout. */
  if(new URLSearchParams(location.search).get('ign')!=='0')try{const DI=await paquet(base+'bati-ign.png');let p=0;for(const L of BAT){const n=DI.getUint32(p,true);p+=4;if(n!==L.length)throw new Error('bati-ign.png ne suit plus bati.png');for(const b of L){b.ign=[DI.getUint8(p),DI.getUint8(p+1),DI.getUint8(p+2)];p+=3}}}catch(e){console.warn('Papang : fiches IGN des bâtiments non lues',e);BAT.forEach(L=>L.forEach(b=>{delete b.ign}))}
  if(routes)BAT.forEach((L,k)=>L.forEach(b=>{if(cache(X0+(k%DX)*LX+(b.bb[0]+b.bb[2])*5e-4,Z0+Math.floor(k/DX)*LZ+(b.bb[1]+b.bb[3])*5e-4))b.cache=true})); // redessinés par le relevé des routes, leurs murs arrêtent toujours
  if(tele)BAT.forEach((L,k)=>L.forEach(b=>{if(tele.batiment(X0+(k%DX)*LX+(b.bb[0]+b.bb[2])*5e-4,Z0+Math.floor(k/DX)*LZ+(b.bb[1]+b.bb[3])*5e-4)){b.cache=true;b.a=[new Float32Array(0)]}})); // les cinq gares du téléphérique sont modelées dans Blender, on y entre
  if(gare)BAT.forEach((L,k)=>L.forEach(b=>{if(gare.batiment(X0+(k%DX)*LX+(b.bb[0]+b.bb[2])*5e-4,Z0+Math.floor(k/DX)*LZ+(b.bb[1]+b.bb[3])*5e-4)){b.cache=true;b.a=[new Float32Array(0)]}})); // la gare de Saint-Denis vient du labo « La gare renaît »
  if(sports)BAT.forEach((L,k)=>L.forEach(b=>{if(sports.batiment(X0+(k%DX)*LX+(b.bb[0]+b.bb[2])*5e-4,Z0+Math.floor(k/DX)*LZ+(b.bb[1]+b.bb[3])*5e-4)){b.cache=true;b.a=[new Float32Array(0)]}})); // les tribunes sont modelées dans Blender, on y monte
  if(sports)for(const S of sports.salles)BAT.forEach((L,k)=>{const px=X0+(k%DX)*LX,pz=Z0+Math.floor(k/DX)*LZ;if(Math.hypot(px+LX/2-S[12][0],pz+LZ/2-S[12][1])>LX+LZ)return;L.forEach(b=>{if(!b.a[0].length)return;const q=b.a[0],n=q.length/2;let c=0;for(const [x,z] of S){const u=(x-px)*1000,v=(z-pz)*1000;if(u<b.bb[0]||u>b.bb[2]||v<b.bb[1]||v>b.bb[3])continue;let r=false;for(let i=0,j=n-1;i<n;j=i++)if((q[i*2+1]>v)!==(q[j*2+1]>v)&&u<(q[j*2]-q[i*2])*(v-q[i*2+1])/(q[j*2+1]-q[i*2+1])+q[i*2])r=!r;if(r)c++}if(c>8){b.cache=true;b.a=[new Float32Array(0)]}})}); // un gymnase compté par l'IGN avec le reste du collège : son emprise couvre la salle
  const vide=tele||sports||gare?(x,z)=>cache(x,z)||!!gare&&gare.vide(x,z)||!!tele&&tele.vide(x,z)||!!sports&&sports.vide(x,z):cache;
  // emprises des monuments modelés à la main : obstacles
  const MONU=[{n:'hotel-de-ville',x:-7.9613,z:-27.4415,r:1.883,y:.03154,h:12.6,l:38,p:38,pol:[[12.4,-18.6,-18.6,18.6,18.6],[12.4,-9.2,-19.95,9.2,-18.6],[12.4,18.6,-9.2,19.95,9.2],[20,-2.1,-19.4,2.1,-15.2]]},{n:'colonne-victoire',loin:'colonne-victoire-loin',pres:.07,x:-7.93485,z:-27.47987,r:3.454,y:.0300,h:15.3,l:1.9,p:1.9},{n:'cathedrale',x:-7.90497,z:-27.62993,r:-1.3405,h:17,l:25,p:55,pol:[[17,-12.45,-23.8,12.45,14.8],[6.9,-12.45,14.8,12.45,24],[6.8,-6.05,24,6.95,30],[3.2,-17.6,17.2,-13,22.8],...[-5.85,-1.95,1.95,5.85].map(x=>[8.9,x-.42,-27.5,x+.42,-26.7]),...[-5.85,5.85].map(x=>[8.9,x-.42,-24.95,x+.42,-24.1]),[2.1,-20.7,-34.6,-20.3,28.8],[2.1,-20.5,28.6,-6.1,29],[2.1,7,28.6,18.5,29],[2.1,18.3,-1.2,18.7,28.8]]},{n:'fontaine-cathedrale',x:-7.9558,z:-27.6176,r:-1.3405,h:2.6,l:7.2,p:7.2},
    {n:'delivrance',x:-8.46887,z:-27.33228,r:1.9205,y:.02619,l:20,p:46,ign:1,pol:[[14.3,-4.6,-18,4.6,26],[22,-4.9,-19.5,4.9,-16.5],[26,-.7,-19.4,.7,-18],[15.5,-10,-19.8,-8,-17.8],[15.5,8,-19.8,10,-17.8]]},
    {n:'museum',x:-7.60895,z:-26.48203,r:-2.8246,y:.03948,l:48,p:24,ign:1,vide:[-7,-10.5,7,-6.6],pol:[...[-5.67,-1.89,1.89,5.67].map(x=>[8,x-.5,-9.8,x+.5,-8.8]),[10,-6.4,-6.6,6.4,-5.9]]},
    {n:'prefecture',x:-8.18012,z:-27.80316,r:-2.8506,y:.011805,l:80,p:54,ign:1,pol:[[12,-4.3,1.7,4.3,5.3],[5.6,-31.5,-26.5,-21.6,-12],[5.2,22.7,-26.6,48,-18]]},
    {n:'temple-kalikambal',loin:'temple-kalikambal-loin',x:-6.95043,z:-27.24693,r:-.5074,y:.01035,l:20,p:60,ign:1,zone:[-11,6,6,50],pol:[[8,-10.5,25.2,-6.9,28.9],[5.2,-17.3,43,-14.9,45.6],[5.2,-6,43.6,-3.6,46.2],[11,-3.6,-2.55,3.6,2.5],[5.8,-6.75,-2,-6.1,-1.4],[5.8,-4.2,-2,-3.55,-1.4],[2.6,-6.2,-1.75,-4,-1.55]]},
    {n:'grand-marche',loin:'grand-marche-loin',x:-8.00596,z:-27.22196,r:-2.8274,y:.0360,l:70,p:44,ign:1,zone:[-32,-3,41,42.6],vide:[-32,-3,33,42.6],pol:[[5.8,5.5,.1,33,41.5],[5.8,-31.6,.1,-5.5,41.5],[2.4,1.75,2.4,3.3,38.4],[2.4,-3.3,2.4,-1.75,38.4],[2.8,5.4,-2,33,-1.5],[2.8,-31.6,-2,-5.4,-1.5],[2.8,2.8,-1.9,5.6,-.2],[2.8,-5.6,-1.9,-2.8,-.2]]},
    {n:'maison-carrere',loin:'maison-carrere-loin',x:-7.8681,z:-27.20597,r:1.8818,y:.0353,l:13,p:20,ign:1,zone:[-7.2,-.6,7.2,20.6],pol:[[10.7,-6.8,3.8,6.8,20],[4,-6.5,0,6.5,3.9],[1.2,-12.6,-15.95,-1.6,-15.45],[1.2,1.6,-15.95,7.8,-15.45],[2.8,-1.6,-16,-.9,-15.4],[2.8,.9,-16,1.6,-15.4]]},
    {n:'villa-deramond',loin:'villa-deramond-loin',x:-7.84047,z:-27.30952,r:-1.2639,y:.0331,l:27,p:48,ign:1,zone:[-13.4,-.6,13.4,18.8],pol:[[8.2,-13.1,3.2,13.1,4.9],[8.2,-13.1,0,-6.95,4.9],[8.2,6.95,0,13.1,4.9],[10.5,-7.6,4.9,7.8,18.7],[1.1,-1.75,-16.05,1.75,-12.55],[.7,-10.9,-14.4,-8.5,-12],[.7,8.7,-14.3,11.1,-11.9],[3.2,-12.6,-29.1,-1.65,-28.5],[3.2,1.65,-29.1,10.4,-28.5]]},
    {n:'front-de-mer',x:-8.13218,z:-27.98339,r:0,y:.005,l:1,p:1,pol:[]},   // le Barachois : muret, terre rouge et herbe
    {n:'batterie',loin:'batterie-loin',x:-8.13218,z:-27.98339,r:0,y:.005,l:1,p:1,pol:[[2.9,2.4,26.9,3.7,28.1],[1.4,.0,25.4,2.1,26.8]]},   // neuf canons, pierre dressée, bancs
    {n:'socle-garros',loin:'socle-garros-loin',x:-8.08595,z:-28.03117,r:-2.214,y:.0055,l:2,p:2,pol:[[4.6,-.78,-.78,.78,.78]]},
    {n:'bassin-square',x:-8.11676,z:-27.85042,r:0,y:.00729,l:9,p:9,pol:[[.4,-4.6,-2,4.6,2],[.4,-2,-4.6,2,4.6],[.4,-3.5,-3.5,3.5,3.5]]},
    {n:'jardin-sol',x:-7.60895,z:-26.48203,r:-2.8246,y:.0395,l:1,p:1,pol:[]},   // Jardin de l'État : tapis vert, allées de basalte, terre rouge (monuments6.py, repère du Muséum)
    {n:'jardin',loin:'jardin-loin',axe:-.2045,x:-7.60895,z:-26.48203,r:-2.8246,y:.0395,l:1,p:1,ign:1,zone:[-27.5,-187,27,-174.5],pol:[[1.2,14.77,-161.5,23.57,-145.12],[1.2,14.99,-145.12,23.79,-128.75],[1.2,15.21,-128.75,24.01,-112.38],[1.2,15.43,-112.38,24.23,-96.0],[1.2,15.81,-85.5,24.61,-67.0],[1.2,16.06,-67.0,24.86,-48.5],[3.6,-9.48,-180.28,-8.72,-179.52],[3.6,-6.88,-179.48,-6.12,-178.72],[3.6,5.42,-179.68,6.18,-178.92],[3.6,7.92,-180.48,8.68,-179.72],[4.3,-3.25,-179.35,-1.75,-177.85],[4.3,1.05,-179.35,2.55,-177.85],[4.2,-23.6,-192.4,-21.8,-190.6],[4.2,22.4,-198.4,24.2,-196.6],[3.2,-22.85,-191.65,-22.05,-190.85],[3.2,-22.35,-191.15,-21.55,-190.35],[3.2,-21.85,-190.65,-21.05,-189.85],[3.2,-21.35,-190.15,-20.55,-189.35],[3.2,-20.85,-189.65,-20.05,-188.85],[3.2,-20.35,-189.15,-19.53,-188.33],[3.2,-19.83,-188.63,-19.01,-187.81],[3.2,-19.31,-188.11,-18.49,-187.29],[3.2,-18.79,-187.59,-17.97,-186.77],[3.2,-18.27,-187.07,-17.45,-186.25],[3.2,-17.75,-186.55,-16.8,-185.67],[3.2,-17.1,-185.97,-16.15,-185.1],[3.2,-16.45,-185.4,-15.5,-184.53],[3.2,-15.8,-184.83,-14.85,-183.95],[3.2,-15.15,-184.25,-14.15,-183.4],[3.2,-14.45,-183.7,-13.45,-182.85],[3.2,-13.75,-183.15,-12.75,-182.3],[3.2,-13.05,-182.6,-12.05,-181.75],[3.2,-12.35,-182.05,-11.27,-181.25],[3.2,-11.57,-181.55,-10.5,-180.75],[3.2,-10.8,-181.05,-9.72,-180.25],[3.2,-10.03,-180.55,-8.95,-179.75],[3.2,8.15,-180.75,9.9,-179.95],[3.2,9.6,-181.25,11.35,-180.45],[3.2,11.05,-181.68,12.25,-180.95],[3.2,11.95,-182.12,13.15,-181.38],[3.2,12.85,-182.55,14.05,-181.82],[3.2,13.75,-183.15,14.88,-182.25],[3.2,14.58,-183.75,15.72,-182.85],[3.2,15.42,-184.35,16.55,-183.45],[3.2,16.25,-184.9,17.07,-184.05],[3.2,16.77,-185.45,17.6,-184.6],[3.2,17.3,-186.0,18.12,-185.15],[3.2,17.83,-186.55,18.65,-185.7],[3.2,18.35,-187.2,19.1,-186.25],[3.2,18.8,-187.85,19.55,-186.9],[3.2,19.25,-188.5,20.0,-187.55],[3.2,19.7,-189.15,20.45,-188.2],[3.2,20.15,-190.15,20.88,-188.85],[3.2,20.58,-191.15,21.32,-189.85],[3.2,21.02,-192.15,21.75,-190.85],[3.2,21.45,-193.6,22.25,-191.85],[3.2,21.95,-195.05,22.75,-193.3],[3.2,22.45,-196.35,23.1,-194.75],[3.2,22.8,-197.65,23.45,-196.05],[3.2,-6.35,-179.2,-3.05,-178.55],[3.2,2.35,-179.35,5.65,-178.55],[6.4,-0.8,-204.7,1.0,-202.9],[20,26.0,-159.3,26.8,-158.5],[20,25.9,-149.0,26.7,-148.2],[20,25.8,-131.0,26.6,-130.2],[20,25.8,-124.8,26.6,-124.0],[20,25.8,-110.0,26.6,-109.2],[20,25.0,-96.0,25.8,-95.2],[20,25.5,-79.0,26.3,-78.2],[20,25.6,-73.2,26.4,-72.4],[20,25.2,-60.2,26.0,-59.4],[20,25.3,-50.8,26.1,-50.0]]},   // bassins, entrée, pavillons, colonne, palmiers
    // fontaine Wallace (place lue au laser) et bustes de Joseph Hubert, Pierre Poivre et Edmond Albius (places supposées) : monuments7.py
    {n:'fontaine-sol',x:-7.67084,z:-26.55681,r:-2.8246,sol:1,dy:-.00012,l:1,p:1,pol:[]},
    {n:'fontaine-wallace',loin:'fontaine-wallace-loin',pres:.06,rond:2,x:-7.67084,z:-26.55681,r:-2.8246,sol:1,dy:-.00002,l:1,p:1,pol:[[2.7,-.45,-.45,.45,.45]]},
    {n:'buste-hubert',loin:'buste-hubert-loin',pres:.045,x:-7.60449,z:-26.52138,r:-2.8246,sol:1,l:1,p:1,pol:[[2.2,-.4,-.4,.4,.4]]},
    {n:'buste-poivre',loin:'buste-poivre-loin',pres:.045,x:-7.5786,z:-26.51303,r:-1.2538,sol:1,l:1,p:1,pol:[[2.1,-.35,-.35,.35,.35]]},
    {n:'buste-albius',loin:'buste-albius-loin',pres:.045,x:-7.58759,z:-26.58375,r:-1.2538,sol:1,l:1,p:1,pol:[[2.2,-.4,-.4,.4,.4]]},
    // rue de Paris, lot 14 (monuments8.py) : villa du Département, villa Repiquet, musée Léon-Dierx, villa du Général
    {n:'villa-departement',loin:'villa-departement-loin',x:-7.85539,z:-27.12978,r:1.885,y:.03663,l:24,p:50,ign:1,zone:[-12,-3,12,20.5],vide:[-12,-3,12,20.5],pol:[[8.9,-11,0,11,19.4],[4.4,-5.97,-2.82,-5.43,-2.28],[4.4,-3.12,-2.82,-2.58,-2.28],[4.4,-.27,-2.82,.27,-2.28],[4.4,2.58,-2.82,3.12,-2.28],[4.4,5.43,-2.82,5.97,-2.28],[2,-.9,-14.2,.9,-12.4],[1.9,-4.6,-14.9,4.6,-11.7],[1.9,-2.7,-16.9,2.7,-9.7],[2.2,-22.5,-28.02,-2.15,-27.58],[2.2,2.95,-28.02,24.5,-27.58],[3.9,-2.17,-28.2,-1.33,-27.4],[3.9,2.13,-28.2,2.97,-27.4]]},
    {n:'villa-repiquet',loin:'villa-repiquet-loin',x:-7.81111,z:-27.15778,r:-1.2636,y:.03548,l:42,p:40,ign:1,zone:[-18,-11,23.5,28],vide:[-17,-3,17,1.9],pol:[[9.5,-7.6,0,7.6,16.4],[6.2,-17.8,.05,-12,20.6],[4.6,16,-10,22.6,27],[4.4,-12.75,-3.33,-12.35,-2.93],[4.4,-7.72,-3.33,-7.32,-2.93],[4.4,-2.7,-3.33,-2.3,-2.93],[4.4,2.3,-3.33,2.7,-2.93],[4.4,7.32,-3.33,7.72,-2.93],[4.4,12.35,-3.33,12.75,-2.93],[2.6,-8.25,-9.85,-1.55,-9.35],[2.6,1.55,-9.85,7.1,-9.35],[2,-17.4,-9.8,-8.25,-9.4],[2,7.1,-9.8,16,-9.4]]},
    {n:'musee-dierx',loin:'musee-dierx-loin',x:-7.76328,z:-26.89504,r:1.8675,y:.03925,l:26,p:50,ign:1,zone:[-11.9,-2.9,11.9,23.9],pol:[[6,-11.7,0,11.7,23.6],[5,-3.92,-2.65,-3.32,-2.05],[5,-1.51,-2.65,-.91,-2.05],[5,.91,-2.65,1.51,-2.05],[5,3.32,-2.65,3.92,-2.05]]},
    // lot 20, rue de Paris du n° 26 au n° 30, relevée façade par façade dans le labo rue-paris-labo (rue_paris.py) : `rue` donne la matière fine, portails de la villa Mas et du musée ouverts
    {n:'rue-blanche',rue:1,loin:'rue-blanche-loin',x:-7.74765,z:-26.93684,r:-1.25,y:.0383,l:1,p:1,ign:1,zone:[-9,0,7,22],vide:[-9,0,7,22],pol:[[2.7,-12.1,-.22,10.3,.25],[6.6,-7.75,1.1,5.25,20.4],[1.4,10.1,2.5,12.8,2.8]]},
    {n:'rue-kaz',rue:1,x:-7.73632,z:-26.90267,r:-1.25,y:.03865,l:1,p:1,ign:1,zone:[-14,4,14,14],vide:[-14,4,14,14],pol:[[2.1,-23.1,-.2,-14.9,.2],[4.3,-14.9,-.4,-8,.4],[2.1,-8,-.2,23,.2],[5,-19.1,4.48,-5,13.7],[3.9,-3.2,1.9,4.2,18.7],[4,4.1,1.7,21.1,14.5]]},
    {n:'rue-angle',rue:1,x:-7.72462,z:-26.8623,r:-1.25,y:.03893,l:1,p:1,ign:1,zone:[-7,0,8,13.5],vide:[-7,0,8,13.5],pol:[[6.7,-7.8,0,7.4,15.9],[6.6,7.4,0,10.3,17.9]]},
    {n:'rue-mas',rue:1,loin:'rue-mas-loin',x:-7.76574,z:-26.94453,r:-1.25,y:.03839,l:1,p:1,ign:1,zone:[-5,-30,6,-18],vide:[-5,-30,6,-18],pol:[[3.2,-21.9,-.2,-1.17,.2],[5.3,-1.17,-.5,.17,.5],[5.3,3.13,-.5,4.47,.5],[3.2,4.47,-.2,19.9,.2],[3.3,.1,-1.5,.45,-.1],[3.3,2.85,-1.5,3.2,-.1],[3,.55,-7.7,2.75,-5.5],[10,-6.6,-33,8.6,-15]]},
    {n:'rue-dierx',rue:1,loin:'rue-dierx-loin',x:-7.75069,z:-26.90001,r:-1.25,y:.03886,l:1,p:1,pol:[[3.7,-27.1,-.35,-21.7,.35],[2.6,-21.7,-.22,-.14,.22],[2.6,2.84,-.22,23,.22],[2.5,-.15,-1.45,.33,-.2],[2.5,2.4,-1.45,2.85,-.2]]},
    {n:'rue-blanc',rue:1,x:-7.73642,z:-26.85944,r:-1.25,y:.03911,l:1,p:1,ign:1,zone:[-4,-9,2,-3],vide:[-4,-9,2,-3],pol:[[7.7,-8.1,-14,8,0]]},
    // lot 21, même rue, du n° 33 à la maison Kalidas, et le long mur de l'école en face (rue2.py) : tous les portails sont fermés
    {n:'rue-est2',rue:1,x:-7.78288,z:-27.03894,r:-1.25,y:.03742,l:1,p:1,pol:[[2.4,-31.4,.2,-7.6,.9],[2.2,-7.6,-.2,30.5,.3]]},
    {n:'rue-bureaux',rue:1,x:-7.77482,z:-27.03846,r:-1.25,y:.03741,l:1,p:1,ign:1,zone:[-3,7,3,12],vide:[-3,7,3,12],pol:[[8.4,-8.3,0,7.8,3.7],[8.1,-8.25,2,-4.7,15.7]]},
    {n:'rue-bleue',rue:1,x:-7.76674,z:-27.02112,r:-1.25,y:.03752,l:1,p:1,ign:1,zone:[-4,4,8,9],vide:[-4,4,8,9],pol:[[7,-6.3,0,6.8,13.2]]},
    {n:'rue-lycee',rue:1,x:-7.7907,z:-27.02054,r:-1.25,y:.03757,l:1,p:1,pol:[[2.5,-43.5,-.3,43.4,.3]]},
    // lot 15, maison de Boisvilliers, 39 rue de Paris : les toits, les murs de clôture et les palmiers (dedans, ce sont les murs de maison.js qui arrêtent)
    {n:'boisvilliers',loin:'boisvilliers-loin',x:-7.74626,z:-26.96224,r:-1.277,y:.038176,l:26,p:40,ign:1,zone:[-8,-2,7.5,17.6],vide:[-8,-2,7.5,17.6],pol:[[9.3,-3.6,.05,3.6,1.75],[9.3,-7.7,1.8,6.95,11],[9.3,-5.65,11,4.75,17.25],[11.7,-3,6,3,15],
      [2.4,-12.4,-11.35,-1.45,-10.95],[2.4,1.45,-11.35,12.1,-10.95],[2.45,-12.4,-11,-12,19],[2.2,11.75,-11,12.05,19],[11,3.15,-7.65,3.65,-7.15],[10,-3.85,-8.45,-3.35,-7.95],[12,6.35,-3.45,6.85,-2.95],[9,-9.85,-7.05,-9.35,-6.55]]},
    // lot 19, pavillon Badat, 17 rue de Paris, à l'angle de la rue du Maréchal-Leclerc : boutique d'angle et son aile basse (parcelle AE 268)
    {n:'pavillon-badat',loin:'pavillon-badat-loin',x:-7.85686,z:-27.28387,r:.3081,y:.03342,l:18,p:10,ign:1,zone:[-6.3,-.6,10.3,7.4],vide:[-6.6,-.9,10.2,7.3],pol:[[8,-5.7,0,5.7,6.79],[3.1,5.7,0,9.8,6.79],[2.1,-5.65,6.8,-5.25,9.25]]},
    // lot 17, villa Timol, 32 rue de Paris, avant sa restauration : la maison, les tourelles, le bassin, puis la clôture (portails fermés)
    {n:'villa-timol',loin:'villa-timol-loin',x:-7.74581,z:-26.83402,r:1.7359,y:.0397,l:18,p:44,ign:1,zone:[-8.2,-.8,8.2,23.6],vide:[-8,-.5,8,23.4],pol:[[9.3,-7.6,3.2,7.6,23],[6,-7.65,0,7.65,3.2],[0.5,-2.65,-9.95,0.85,-6.45],[2.1,-14.7,-18.34,-12.66,-17.58],[2.1,-12.66,-18.04,-10.62,-17.28],[2.1,-10.62,-17.73,-8.58,-16.97],[2.1,-8.58,-17.43,-6.54,-16.67],[2.1,-6.54,-17.13,-4.5,-16.37],[3.6,-4.5,-16.86,-2.97,-16.1],[3.6,-2.97,-16.64,-1.43,-15.88],[3.6,-1.43,-16.41,0.1,-15.65],[2.1,0.1,-16.15,2.07,-15.39],[2.1,2.07,-15.86,4.04,-15.1],[2.1,4.04,-15.56,6.01,-14.8],[2.1,6.01,-15.27,7.99,-14.51],[2.1,7.99,-14.98,9.96,-14.22],[2.1,9.96,-14.69,11.93,-13.93],[2.1,11.93,-14.39,13.9,-13.63]]},
    // lot 16, maison Kalidas, 37 rue de Paris : la maison, l'aile aux arcades, l'aile arrière, le mur de clôture, les piliers et le portail fermé
    {n:'maison-kalidas',loin:'maison-kalidas-loin',x:-7.76065,z:-26.9977,r:-1.2796,y:.03792,l:32,p:40,ign:1,zone:[-15.3,-8.4,15.6,23.8],vide:[-15.3,-8.4,15.6,23.8],pol:[[9.2,-7.2,-.05,7.2,11],[3.4,-7.1,11,7.2,18.9],[3.7,-14,3.65,-7.2,11.7],[2.3,-15.4,-8.35,-2.35,-7.95],[2.3,2.35,-8.35,15.7,-7.95],[5.1,-2.9,-8.7,-1.8,-7.6],[5.1,1.8,-8.7,2.9,-7.6],[3,-1.8,-8.3,1.8,-7.95]]},
    {n:'villa-general',loin:'villa-general-loin',x:-7.69734,z:-26.81962,r:-1.2758,y:.03913,l:18,p:40,ign:1,zone:[-9,-3,9,21.8],vide:[-8,-3,8,21.8],pol:[[8,-7.6,2.3,7.6,18.4],[4.2,-4.2,-2.25,-3.8,-1.85],[4.2,-1.53,-2.25,-1.13,-1.85],[4.2,1.2,-2.25,1.6,-1.85],[4.2,3.9,-2.25,4.3,-1.85],[4.2,-7.62,-.06,-7.18,.38],[4.2,-4.47,-.06,-4.03,.38],[4.2,4.13,-.06,4.57,.38],[4.2,7.18,-.06,7.62,.38],[2.3,-11.4,-12.67,-1.13,-12.23],[2.3,1.23,-12.67,13.4,-12.23]]},
    {n:'minaret',x:-7.51650,z:-27.38915,r:.263,h:31,l:4,p:4}];
  for(const m of MONU){const i=Math.floor((m.x-X0)/LX),j=Math.floor((m.z-Z0)/LZ),c=Math.cos(m.r),s=Math.sin(m.r),ox=(m.x-X0-i*LX)*1000,oz=(m.z-Z0-j*LZ)*1000,q=new Float32Array(8);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],k)=>{const u=a*m.l/2,v=b*m.p/2;q[k*2]=ox+u*c+v*s;q[k*2+1]=oz-u*s+v*c});let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<4;k++){x0=Math.min(x0,q[k*2]);x1=Math.max(x1,q[k*2]);z0=Math.min(z0,q[k*2+1]);z1=Math.max(z1,q[k*2+1])}
    if(!m.y)m.y=m.pol&&!m.sol?TERR.y:sol(m.x,m.z)+(m.dy||0);
    if(m.ign)BAT.forEach((L,k)=>{const px=X0+(k%DX)*LX,pz=Z0+Math.floor(k/DX)*LZ;if(Math.hypot(px+LX/2-m.x,pz+LZ/2-m.z)>LX+LZ)return;L.forEach(b=>{if(b.cache)return;const a=(px+(b.bb[0]+b.bb[2])/2000-m.x)*1000,d=(pz+(b.bb[1]+b.bb[3])/2000-m.z)*1000,u=a*c-d*s,v=-(a*s+d*c);if(m.zone?u>m.zone[0]&&v>m.zone[1]&&u<m.zone[2]&&v<m.zone[3]:Math.abs(u)<m.l/2&&Math.abs(v)<m.p/2){b.cache=true;const w=m.vide;if(w&&u>w[0]&&u<w[2]&&v>w[1]&&v<w[3])b.a=[new Float32Array(0)]}})}); // le contour IGN reste l'obstacle, le modèle Blender le remplace à l'image
    if(!m.pol)BAT[j*DX+i].push({cache:true,h:m.h,y:m.y*1000,re:0,a:[q],bb:[x0,z0,x1,z1]});
    else for(const [h,xa,ya,xb,yb] of m.pol){const e=[];const cx=(xa+xb)/2,cy=-(ya+yb)/2,i2=Math.floor((m.x+(cx*c+cy*s)/1000-X0)/LX),j2=Math.floor((m.z+(-cx*s+cy*c)/1000-Z0)/LZ),oa=ox-(i2-i)*LX*1000,ob=oz-(j2-j)*LZ*1000;for(const [u,v] of [[xa,-ya],[xb,-ya],[xb,-yb],[xa,-yb]])e.push(oa+u*c+v*s,ob-u*s+v*c);const X=[e[0],e[2],e[4],e[6]],Z=[e[1],e[3],e[5],e[7]];BAT[j2*DX+i2].push({cache:true,h,y:m.y*1000,re:0,a:[Float32Array.from(e)],bb:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]})}}
  {const q=BAT[31]&&BAT[31][1500];if(q&&Math.abs(q.h-10.8)<.3&&q.us===6)q.cache=true} // mosquée Noor-e-Islam : modelée dans Blender avec son minaret, le contour IGN reste l'obstacle
  // sur la terrasse, le petit local de l'IGN est déjà dans le modèle Blender
  BAT.forEach((L,k)=>L.forEach(b=>{if(b.cache)return;const [u,v]=TERR.loc(X0+(k%DX)*LX+(b.bb[0]+b.bb[2])/2000,Z0+Math.floor(k/DX)*LZ+(b.bb[1]+b.bb[3])/2000);if(u>-20.5&&u<18.5&&v>-34&&v<30)b.cache=true}));
  // grille de collision (30 m)
  const GR=BAT.map(L=>{const g=new Map();L.forEach((b,k)=>{for(let u=Math.floor(b.bb[0]/30);u<=Math.floor(b.bb[2]/30);u++)for(let v=Math.floor(b.bb[1]/30);v<=Math.floor(b.bb[3]/30);v++){const c=u*1000+v;let q=g.get(c);if(!q)g.set(c,q=[]);q.push(k)}});return g});
  const dedans=(q,x,z)=>{let r=false;for(let i=0,n=q.length/2,j=n-1;i<n;j=i++){const zi=q[i*2+1],zj=q[j*2+1];if((zi>z)!==(zj>z)&&x<(q[j*2]-q[i*2])*(z-zi)/(zj-zi)+q[i*2])r=!r}return r};
  function toitVu(x,z){ // vrai si un bâtiment dessiné couvre le point (26 déc. 2026 : rues de la BD TOPO qui passaient sous un immeuble)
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
    const wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ,centre=Math.hypot(wx+b.bb[0]*.001+7.93,wz+b.bb[1]*.001+27.05)<.72;if((st===0||st===1)&&centre&&fl>=2&&hash(ib+11,k)<.62)st=2;const balc=(st===1||st===2)&&fl>=2&&fl<14&&se%10<6;
    let mc=MURS[Math.floor(r1*MURS.length)];if(st===1)mc=MURS[[0,0,8,1,8,4,2,3][Math.floor(r1*8)]];if(st===3)mc=[[222,224,224],[205,212,216],[236,232,222],[190,200,206]][Math.floor(r1*4)];if(st===9)mc=[226,226,220];if(b.leg&&aire<60)mc=[186,190,190];
    if(b.ign&&st<4&&!(b.leg&&aire<60)){const g=b.ign[0];if(g===1)mc=[[96,96,100],[110,108,106],[86,88,94]][Math.floor(r1*3)];else if(g===2&&st!==3)mc=mc.map(q=>Math.round(q*.55+168*.45))} // pierre : basalte ; béton brut : plus gris
    const vu=COUL[k+'_'+ib];if(vu&&st<4){const l=.3*vu[0]+.59*vu[1]+.11*vu[2],g=Math.max(.95,Math.min(1.35,148/Math.max(60,l)));mc=vu.map(v=>Math.max(30,Math.min(236,Math.round((l+(v-l)*1.25)*g))))}
    return{st,se,fl,mc,balc}}
  function geoBat(k,det){const L=BAT[k],P=[],N=[],Co=[],F=[],B=[],I=[];let n=0;let KW=255,KR=255;
    const v=(x,y,z,nx,ny,nz,c,u,w,b)=>{P.push(Math.round(x*20),Math.round(y*20),Math.round(z*20),0);N.push(nx*127,ny*127,nz*127,0);Co.push(c[0],c[1],c[2],b[0]===5?KR:KW);F.push(clamp(Math.round(u*100),0,65535),clamp(Math.round(w*100),0,65535));B.push(b[0],b[1],b[2],b[3]);return n++};
    const quad=(a,b,c,d,nx,ny,nz,co,uv,s)=>{const q=[a,b,c,d].map((p,i)=>v(p[0],p[1],p[2],nx,ny,nz,co,uv[i][0],uv[i][1],s));I.push(q[0],q[1],q[2],q[0],q[2],q[3])};
    const nor=(a,b,c)=>{const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),l=Math.hypot(x,y,z)||1;return y<0?[-x/l,-y/l,-z/l]:[x/l,y/l,z/l]};
    const pan=(pts,co,s,ax)=>{const m=nor(pts[0],pts[1],pts[2]),q=pts.map(p=>{const l=(p[0]-pts[0][0])*ax[0]+(p[2]-pts[0][2])*ax[1]+60,t=(p[0]-pts[0][0])*-ax[1]+(p[2]-pts[0][2])*ax[0]+60;return v(p[0],p[1],p[2],m[0],m[1],m[2],co,l,t,s)});for(let i=1;i<q.length-1;i++)I.push(q[0],q[i],q[i+1])};
    L.forEach((b,ib)=>{if(b.cache)return;KW=KR=255;if(b.ign){const g=b.ign,an=g[2]?g[2]+1800:0,ag=!an?0:an<1950?1:an<1975?2:an<1995?3:4;KW=255-(g[0]*16+ag);KR=255-(g[1]*16+ag)}const e=b.a[0],m=e.length/2,aire=Math.abs(b.S),se=Math.floor(hash(ib+k*7.3,b.bb[0])*255),r1=hash(ib*1.3+5,k),y0=b.y,H=b.h;
      if(b.us===8){} // réservoir : même tracé, murs clairs
      const{st,fl,mc,balc}=decrire(b,k,ib),wx=X0+(k%DX)*LX,wz=Z0+(k/DX|0)*LZ;
      const s=[st===9?9:st+(b.kit?16:0),se,Math.min(120,fl)+(balc?128:0),Math.min(255,Math.round(H*4))],sens=b.S>0?1:-1;
      let tc=b.c.slice();const lum=(tc[0]+tc[1]+tc[2])/3;if(lum<70)tc=tc.map(c=>c+28);
      const ca=Math.cos(b.an),sa=Math.sin(b.an);let l0=1e9,l1=-1e9,t0=1e9,t1=-1e9;for(let i=0;i<m;i++){const l=e[i*2]*ca+e[i*2+1]*sa,t=-e[i*2]*sa+e[i*2+1]*ca;l0=Math.min(l0,l);l1=Math.max(l1,l);t0=Math.min(t0,t);t1=Math.max(t1,t)}
      const LL=l1-l0,TT=t1-t0,rect=aire/(LL*TT)>.86,pente=b.rk>0&&b.re>.3,tm=(t0+t1)/2,pt=(l,t,y)=>[l*ca-t*sa,y,l*sa+t*ca];
      let bas=y0-1.2;const par=!pente&&H>5.5?.55:0; // muret de toiture
      if(RH.abaisses)for(let i=0;i<m;i++){const j=(i+1)%m;for(const f of[0,.5]){const g=solNu(wx+(e[i*2]+(e[j*2]-e[i*2])*f)/1000,wz+(e[i*2+1]+(e[j*2+1]-e[i*2+1])*f)/1000)*1000-.3;if(g<bas)bas=g}} // rues des Hauts : le soubassement descend jusqu'au déblai

      const ty=(x,z)=>{const t=Math.abs(-x*sa+z*ca-tm)/(TT/2);return y0+H+b.re*Math.max(0,1-t)};
      const murs=(q,sg,pig)=>{const c=q.length/2;let u=0;for(let i=0;i<c;i++){const j=(i+1)%c,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D<.05)continue;const nx=(bz-az)/D*sg,nz=-(bx-ax)/D*sg;
          const nb=Math.max(1,Math.round(D/3)),bw=D/nb*nb; // travées calées sur la longueur du mur
          const hy=y0+H+par,u0=Math.round(se)+0,u1=u0+D;
          quad([ax,bas,az],[bx,bas,bz],[bx,hy,bz],[ax,hy,az],nx,0,nz,mc,[[u0,8.8],[u1,8.8],[u1,H+par+10],[u0,H+par+10]],s);
          if(pig){const ta=-ax*sa+az*ca-tm,tb=-bx*sa+bz*ca-tm,ya=ty(ax,az),yb=ty(bx,bz);const sb=[9,se,1,40];if(ta*tb<-.01){const f=ta/(ta-tb),mx=ax+(bx-ax)*f,mz=az+(bz-az)*f,a=v(ax,hy,az,nx,0,nz,mc,0,0,sb),bb=v(bx,hy,bz,nx,0,nz,mc,D,0,sb),d=v(mx,y0+H+b.re,mz,nx,0,nz,mc,D/2,b.re,sb);I.push(a,bb,d);if(ya>hy+.05){const g=v(ax,ya,az,nx,0,nz,mc,0,0,sb);I.push(a,d,g)}if(yb>hy+.05){const g=v(bx,yb,bz,nx,0,nz,mc,0,0,sb);I.push(bb,g,d)}}else if(Math.max(ya,yb)>hy+.05)quad([ax,hy,az],[bx,hy,bz],[bx,yb,bz],[ax,ya,az],nx,0,nz,mc,[[0,0],[D,0],[D,1],[0,1]],sb)}
          u+=D}};
      if(!det){murs(e,sens,pente&&(b.rk===1||!rect));for(let r=1;r<b.a.length;r++){const q=b.a[r];let S=0;for(let i=0,c=q.length/2;i<c;i++){const j=(i+1)%c;S+=q[i*2]*q[j*2+1]-q[j*2]*q[i*2+1]}murs(q,S>0?-1:1,false)}}
      const sr=[5,se,0,0],yt=y0+H;
      if(det){if(b.nu)return; // façade photographiée : ni balcon ni auvent ajouté devant
        const ar=[];for(let i=0;i<m;i++){const j=(i+1)%m,ax=e[i*2],az=e[i*2+1],bx=e[j*2],bz=e[j*2+1],D=Math.hypot(bx-ax,bz-az);if(D>4.2)ar.push([D,ax,az,(bx-ax)/D,(bz-az)/D,i])}ar.sort((p,q)=>q[0]-p[0]);let va=0;const fh=H/fl,z9=[9,se,0,1];
        const boite=(A,u0,u1,d0,d1,h0,h1,c,sf=z9)=>{const[,ax,az,tx,tz]=A,nx=tz*sens,nz=-tx*sens,g=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],W=u1-u0,Hh=h1-h0;quad(g(u0,d1,h0),g(u1,d1,h0),g(u1,d1,h1),g(u0,d1,h1),nx,0,nz,c,[[0,10],[W,10],[W,10+Hh],[0,10+Hh]],sf);quad(g(u0,d0,h0),g(u0,d1,h0),g(u0,d1,h1),g(u0,d0,h1),-tx,0,-tz,c,[[0,10],[d1-d0,10],[d1-d0,10+Hh],[0,10+Hh]],sf);quad(g(u1,d0,h0),g(u1,d1,h0),g(u1,d1,h1),g(u1,d0,h1),tx,0,tz,c,[[0,10],[d1-d0,10],[d1-d0,10+Hh],[0,10+Hh]],sf);if(sf===z9){quad(g(u0,d0,h1),g(u1,d0,h1),g(u1,d1,h1),g(u0,d1,h1),0,1,0,c,[[0,0],[W,0],[W,1],[0,1]],sf);quad(g(u0,d0,h0),g(u1,d0,h0),g(u1,d1,h0),g(u0,d1,h0),0,-1,0,c,[[0,0],[W,0],[W,1],[0,1]],sf)}};
        for(const A of b.kit?[]:ar.slice(0,balc||st===2?4:3)){const[D,ax,az,tx,tz,i]=A,nx=tz*sens,nz=-tx*sens,mx=ax+tx*D/2,mz=az+tz*D/2;let libre=true;for(const f of[.05,.2,.5,.8,.95])for(const e of[.7,1.8,3])if(toitEn(wx+(ax+tx*D*f+nx*e)*.001,wz+(az+tz*D*f+nz*e)*.001)>0)libre=false;if(!libre)continue;
          if(balc&&D>5.5){const cr=mc.map(v=>Math.min(255,v*1.03)),plein=se%3===0,gc=plein?cr:[[70,74,78],[225,226,224],[96,60,44]][se%3];for(let f=1;f<fl;f++){const y=y0+f*fh;boite(A,.35,D-.35,0,1.15,y-.16,y,[206,204,196]);boite(A,.38,D-.38,1.06,1.12,y,y+1.0,gc,plein?z9:[10,se,0,1])}}
          if(st===2&&se%7<4&&D>5&&H>3){const co=[[176,60,48],[52,92,120],[214,206,186],[60,104,74],[196,150,70]][(se>>3)%5],g=(u,d,y)=>[ax+tx*u+nx*d,y,az+tz*u+nz*d],y=y0+Math.min(fh*.9,2.85);for(let u=.4;u+2.4<D;u+=3.9+(se%4)*.8){const w=Math.min(3.3,D-.3-u);quad(g(u,0.02,y),g(u+w,0.02,y),g(u+w,1.25,y-.42),g(u,1.25,y-.42),nx*.3,.95,nz*.3,co,[[0,0],[w,0],[w,1],[0,1]],z9);quad(g(u,1.25,y-.62),g(u+w,1.25,y-.62),g(u+w,1.25,y-.42),g(u,1.25,y-.42),nx,0,nz,co,[[0,0],[w,0],[w,1],[0,1]],z9)}}
          if(st>=0&&st<=2&&H>2.6)for(let q=0,nq=Math.min(8,Math.floor(D/6*(st?1:.5)));q<nq;q++)if(hash(q+i*7+ib,se)<.6){const u=1+hash(q*3+ib,i+5)*(D-2.4),f=Math.floor(hash(q+3,ib+i)*fl);if(balc&&f>0)continue;const y=y0+f*fh+Math.min(fh-.75,2.35);boite(A,u,u+.82,.05,.36,y,y+.56,[222,224,222])}
          if(st===0&&!va&&aire>62&&H<4.6&&D>6&&se%10<5){va=1;const w=Math.min(D-.6,9),u0=(D-w)/2,y=y0+Math.min(H-.15,2.75),g=(u,d,yy)=>[ax+tx*u+nx*d,yy,az+tz*u+nz*d];quad(g(u0-.2,.03,y),g(u0+w+.2,.03,y),g(u0+w+.2,2.3,y-.42),g(u0-.2,2.3,y-.42),nx*.18,.98,nz*.18,tc,[[0,0],[w,0],[w,2.3],[0,2.3]],sr);const np=Math.max(2,Math.round(w/2.6));for(let q=0;q<=np;q++){const u=u0+w*q/np;boite(A,u-.06,u+.06,2.08,2.2,y0-.6,y-.40,[236,234,226])}boite(A,u0,u0+w,0,2.3,y0-.8,y0+.10,[172,150,132])}}return}
      if(pente&&rect){const o=aire<260?.55:.35,py=b.re/(TT/2),ob=k=>b.mi&k?.02:o,A=l0-ob(1),Z=l1+ob(2),D=t0-ob(4),E=t1+ob(8),ye=yt-ob(4)*py,yE=yt-ob(8)*py,yr=yt+b.re; // pas de débord là où un voisin touche (b.mi, outils/papang-aujourdhui/collisions)
        if(b.rk===2){const c=Math.min(LL/2,TT/2)*1.0+o,p=[pt(A,D,ye),pt(Z,D,ye),pt(Z,E,yE),pt(A,E,yE)],r0=pt(A+c,tm,yr),r1_=pt(Z-c,tm,yr);pan([p[0],p[1],r1_,r0],tc,sr,[ca,sa]);pan([p[2],p[3],r0,r1_],tc,sr,[ca,sa]);pan([p[1],p[2],r1_],tc,sr,[-sa,ca]);pan([p[3],p[0],r0],tc,sr,[-sa,ca])}
        else{pan([pt(A,D,ye),pt(Z,D,ye),pt(Z,tm,yr),pt(A,tm,yr)],tc,sr,[ca,sa]);pan([pt(Z,E,yE),pt(A,E,yE),pt(A,tm,yr),pt(Z,tm,yr)],tc,sr,[ca,sa])}
        // lambrequins sur une partie des kaz (décor inventé)
        if(st===0&&aire<240&&se%6===0){const cl=[246,246,240],sl=[7,se,0,0],hl=.34;for(const [a,c,bi] of [[pt(A,D,0),pt(Z,D,0),4],[pt(Z,E,0),pt(A,E,0),8],[pt(Z,D,0),pt(Z,E,0),2],[pt(A,E,0),pt(A,D,0),1]].slice(0,b.rk===2?4:2)){if(b.mi&bi||b.mi&12&&bi<3)continue;const ye=yt-o*py;const d=Math.hypot(c[0]-a[0],c[2]-a[2]),nx=(c[2]-a[2])/d,nz=-(c[0]-a[0])/d;quad([a[0],ye-hl,a[2]],[c[0],ye-hl,c[2]],[c[0],ye+.02,c[2]],[a[0],ye+.02,a[2]],nx,0,nz,cl,[[0,10],[d,10],[d,hl+10],[0,hl+10]],sl)}}
        // chauffe-eau solaire, très courant sur les toits de l'île
        if((st===0||st===1)&&aire>70&&se%5<2){const l=(l0+l1)/2+(r1-.5)*LL*.4,t=t0+TT*.27,y=yt+b.re*.54+.12,g=(dl,dt)=>pt(l+dl,t+dt,y+dt*py);quad(g(-1,-.55),g(1,-.55),g(1,.55),g(-1,.55),0,1,0,[16,22,44],[[0,0],[2,0],[2,1.1],[0,1.1]],[8,se,0,0]);const h=.42,q=[g(-1,.6),g(1,.6),g(1,1.05),g(-1,1.05)],w=[230,232,232],z=[9,0,1,8],up=a=>[a[0],a[1]+h,a[2]];quad(up(q[0]),up(q[1]),up(q[2]),up(q[3]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[0],q[1],up(q[1]),up(q[0]),sa,0,-ca,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[1],q[2],up(q[2]),up(q[1]),ca,0,sa,w,[[0,0],[1,0],[1,1],[0,1]],z);quad(q[3],q[0],up(q[0]),up(q[3]),-ca,0,-sa,w,[[0,0],[1,0],[1,1],[0,1]],z)}}
      else{const vec=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new T.Vector2(q[i],q[i+1]));return o};
        const couper=(q,sg)=>{const o=[],c=q.length/2;for(let i=0;i<c;i++){const j=(i+1)%c,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],ta=(-ax*sa+az*ca-tm)*sg,tb=(-bx*sa+bz*ca-tm)*sg;if(ta>=0)o.push(new T.Vector2(ax,az));if(ta*tb<0){const f=ta/(ta-tb);o.push(new T.Vector2(ax+(bx-ax)*f,az+(bz-az)*f))}}return o};
        const poser=(ct,tr,fy,s2,co)=>{const all=ct.concat(...tr);let nn=[0,1,0];const F2=T.ShapeUtils.triangulateShape(ct,tr);if(F2.length&&pente){const f=F2[0].map(i=>[all[i].x,fy(all[i].x,all[i].y),all[i].y]);nn=nor(f[0],f[1],f[2])}const q=all.map(p=>v(p.x,fy(p.x,p.y),p.y,nn[0],nn[1],nn[2],co,p.x*ca+p.y*sa+400,-p.x*sa+p.y*ca+400,s2));for(const f of F2)I.push(q[f[0]],q[f[1]],q[f[2]])};
        try{if(pente){for(const sg of[1,-1]){const c=couper(e,sg);if(c.length>2)poser(c,[],(x,z)=>ty(x,z)+.03,sr,tc)}}
          else poser(vec(e),b.a.slice(1).map(vec),()=>yt,[aire<90||(st===3)||lum>205&&H<6?5:6,se,0,0],tc)}catch(x){}
        if(!pente&&H>8&&st===1){ // édicule et blocs de climatisation sur les immeubles
          const cx=(b.bb[0]+b.bb[2])/2,cz=(b.bb[1]+b.bb[3])/2;for(let q=0;q<Math.min(5,1+aire/160);q++){const x=cx+(hash(q+ib,3)-.5)*LL*.5,z=cz+(hash(q+ib,9)-.5)*TT*.5;if(!dedans(e,x,z)||!dedans(e,x+1,z+1))continue;const g=q===0?[1.7,1.4,2.3]:[.6,.45,.9],w=q===0?mc:[205,208,208],c4=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[x+(a*g[0]*ca-d*g[1]*sa),z+(a*g[0]*sa+d*g[1]*ca)]),z9=[9,0,1,12];for(let i=0;i<4;i++){const A=c4[i],B2=c4[(i+1)%4],D=Math.hypot(B2[0]-A[0],B2[1]-A[1]);quad([A[0],yt,A[1]],[B2[0],yt,B2[1]],[B2[0],yt+g[2],B2[1]],[A[0],yt+g[2],A[1]],(B2[1]-A[1])/D,0,-(B2[0]-A[0])/D,w,[[0,0],[1,0],[1,1],[0,1]],z9)}quad(...c4.map(p=>[p[0],yt+g[2],p[1]]),0,1,0,w,[[0,0],[1,0],[1,1],[0,1]],z9)}}}
    });
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(new Int16Array(P),4));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),4,true));G.setAttribute('color',new T.BufferAttribute(new Uint8Array(Co),4,true));G.setAttribute('aF',new T.BufferAttribute(new Uint16Array(F),2));G.setAttribute('aB',new T.BufferAttribute(new Uint8Array(B),4));G.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(I):new Uint16Array(I),1));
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
      O.lam=lam;for(const [b] of O.ponts)b.Y=b.Y.map((y,i)=>y-lam*idw(O,b.X[i],b.Z[i],1)-idw(O,b.X[i],b.Z[i],-1));
      // ce qui reste au-dessus de la rue se rattrape par la chaussée d'approche, d'une rue à la suivante
      for(const B of O.bouts){const H0=B.g+(1-lam)*Math.max(0,B.d),h0=H0-B.g0;if(h0<.00002)continue;const RAC=window.KwFX_ROUTIER&&!/[?&]rampes26=0/.test(location.search)?KwFX_ROUTIER.raccordPont(h0*1000,{categorie:'urbaine',pmax:PENTE}):null; /* chaussée d'approche en S (26 déc. 2026, KWélafé : « le raccordement aux ponts est mal réalisé ») : elle quitte le tablier en douceur et rejoint la rue sans cassure ; ?rampes26=0 rend la rampe droite d'avant */const vus=new Set(),file=B.rues.map(([r,e])=>[r,e,0]);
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
  const PRT=RUES26?await (async()=>{const prot=[],pg=new Map(),pc=(x,z)=>Math.floor(x/.02)*65536+Math.floor(z/.02);
    const proteger=(x,z,r)=>{prot.push([x,z,r]);for(let a=Math.floor((x-r)/.02);a<=Math.floor((x+r)/.02);a++)for(let b=Math.floor((z-r)/.02);b<=Math.floor((z+r)/.02);b++){const c=a*65536+b;(pg.get(c)||pg.set(c,[]).get(c)).push(prot.length-1)}};
    for(const m of MONU)proteger(m.x,m.z,Math.max(m.l,m.p)*.00075+.012);
    for(const [mx,mz,,,R] of PERRON)proteger(mx,mz,R+.01);proteger(TERR.mx,TERR.mz,.06);
    const zs=[];for(const pose of[tele,sports,gare])if(pose)for(const [zx,zz,zr] of pose.zones)zs.push([zx,zz,zr+.01]);const dansZone=(x,z)=>zs.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
    for(const L of RU)for(const r of L)if(r.pos>0)for(const e of[0,r.X.length-1])proteger(r.X[e],r.Z[e],.03);
    for(const L of RU)for(const r of L)if(r.pos>0&&r.t<8){const E=echant(r,.008);for(let q=0;q<E.X.length;q++)proteger(E.X[q],E.Z[q],r.w/2+.012)} // sous un pont : le passage garde sa hauteur
    for(const R of RAMPES)for(let i=0;i<R.P.length;i+=16)proteger(R.P[i],R.P[i+1],.02);
    try{const vo=await (await fetch(base+'voie.json')).json();for(let i=0;i<vo.p.length;i+=3)proteger(vo.X0+vo.p[i][0]/1000,vo.Z0+vo.p[i][1]/1000,.04)}catch(e){}
    const protege=(x,z)=>{for(const k of pg.get(pc(x,z))||[]){const [px,pz,r]=prot[k];if(Math.hypot(x-px,z-pz)<r)return true}return cache(x,z)||solFM(x,z)>0||solJE(x,z)>0||!!routes&&routes.surVille(x,z)!=null};
    const MP=new Uint8Array(VX*VZ),MZ=new Uint8Array(VX*VZ),nx_=k=>X0+(k%VX)*PX,nz_=k=>Z0+Math.floor(k/VX)*PZ,mp=k=>{if(!MP[k])MP[k]=protege(nx_(k),nz_(k))?2:1;return MP[k]===2},mz=k=>{if(!MZ[k])MZ[k]=dansZone(nx_(k),nz_(k))?2:1;return MZ[k]===2}; // un point du relief : protégé, dans une zone (mémorisé : servi au lissage et aux rues des Hauts)
    return{protege,dansZone,mp,mz,noeud:k=>mp(k)||mz(k)}})():null;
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
  if(RUES26){let J=null,B=null;try{J=await (await fetch(base+'rues-hauts.json')).json();B=await octets(base+'rues-hauts.png')}catch(e){}const t0=performance.now();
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
      const poids=()=>{for(const P of RH.P){const n=P.n,zero=ZE.get(P)||new Uint8Array(n);ZE.set(P,zero);for(let q=0;q<n;q++){const x=P.X[q],z=P.Z[q];if(protege(x,z)||dehors(x,z))zero[q]=1;else if(dansZone(x,z))for(const f of[0,-P.R,P.R,-P.R-TAL,P.R+TAL])if([tele,sports,gare].some(o=>o&&o.creux(x+P.NX[q]*f,z+P.NZ[q]*f)!=null)){zero[q]=1;break}} /* terrain de sport, gare : la rue y garde le sol de la ville */if(autre(P.X[0],P.Z[0]))zero[0]=1;if(autre(P.X[n-1],P.Z[n-1]))zero[n-1]=1;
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
      {const N0=FH.slice(),fixe=new Uint8Array(VX*VZ),vu=new Uint8Array(VX*VZ),BAS=.008,HAUT=.004;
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
      const G=new Map(),gc=(x,z)=>Math.floor(x/.01)*65536+Math.floor(z/.01);
      for(const P of RH.P)for(let q=1;q<P.n;q++){const m=P.R+TAL,x0=Math.min(P.X[q-1],P.X[q])-m,x1=Math.max(P.X[q-1],P.X[q])+m,z0=Math.min(P.Z[q-1],P.Z[q])-m,z1=Math.max(P.Z[q-1],P.Z[q])+m;for(let a=Math.floor(x0/.01);a<=Math.floor(x1/.01);a++)for(let b=Math.floor(z0/.01);b<=Math.floor(z1/.01);b++){const c=a*65536+b;(G.get(c)||G.set(c,[]).get(c)).push(P,q)}}
      RH.surface=(x,z)=>{const L=G.get(gc(x,z));if(!L)return -1;let h=-1;for(let i=0;i<L.length;i+=2){const P=L[i],q=L[i+1],ax=P.X[q-1],az=P.Z[q-1],dx=P.X[q]-ax,dz=P.Z[q]-az,l2=dx*dx+dz*dz||1e-12,l=Math.sqrt(l2),t0=((x-ax)*dx+(z-az)*dz)/l2,dep=Math.max(-t0,t0-1)*l;if(l<.0002||t0<0&&q===1||t0>1&&q===P.n-1||dep>.0008)continue; // au-delà du bout du segment : c'est le voisin qui répond (dans un virage, jusqu'à 80 cm, la pente du segment prolongée)
        const t=t0,px=ax+dx*t,pz=az+dz*t,nx=-dz/l,nz=dx/l,d=(x-px)*nx+(z-pz)*nz,ad=Math.abs(d);if(ad>=P.R+TAL)continue;
        const w=clamp(P.W[q-1]+(P.W[q]-P.W[q-1])*t,0,1);if(w<.001)continue;if(ad<P.R){const g=solNu(x,z),y=plan(P,q,t,d);h=Math.max(h,g-w*(g-y));continue}
        const sg=d<0?-1:1,ex=px+nx*sg*P.R,ez=pz+nz*sg*P.R,ge=solNu(ex,ez),f=w*(plan(P,q,t,sg*P.R)-ge);if(f<=0||f>RH.MUR)continue; /* plus de 60 cm : un mur, on n'y marche pas */const tt=Math.min(TAL,f*PT);if(ad>=P.R+tt)continue;h=Math.max(h,solNu(x,z)+f*(1-(ad-P.R)/tt))}return h};
      SOLS.push(RH.surface)}RH.ms=Math.round(performance.now()-t0)}}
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
    const RAI=PROF.raison=new Map();for(const [k,[sy,sw,wm,tl,e]] of CIB){const BAS=e<PX*.5?.004:.0015; // sous la chaussée et au ras de son bord, le déblai va jusqu'à 4 m (rue taillée dans le versant), plus loin 1,50 m
      if(!sw||MER[k]<200||PRT.mp(k)||PRT.mz(k)){RAI.set(k,MER[k]<200?'mer':PRT.mp(k)?'protege':'zone');continue}const x=X0+(k%VX)*PX,z=Z0+Math.floor(k/VX)*PZ;if(RHs&&RHs(x,z)>=0){RAI.set(k,'hauts');continue}
      let db=1e9;for(const [a,b] of[[0,0],[.002,0],[-.002,0],[0,.002],[0,-.002],[.004,0],[-.004,0],[0,.004],[0,-.004]])if(toitEn(x+a,z+b)>0)db=Math.min(db,Math.hypot(a,b));
      // déblai jusqu'à 4 m sous la chaussée, 1,50 m plus loin (sous une maison, jamais plus de 1,10 m sous son pied : son mur descend avec le relief, geoBat) ; remblai jusqu'à 1 m, 30 cm près d'un bâtiment, jamais sous un bâtiment
      const dv=wm*(sy/sw-N0[k]);let v;if(db===0){if(dv>=0){RAI.set(k,'bati');continue}v=Math.min(N0[k],Math.max(N0[k]+Math.max(dv,-BAS),basePres(x,z,0)-.0011))}else v=N0[k]+clamp(dv,-BAS,db<.0045?.0003:.001);
      RAI.set(k,Math.abs(N0[k]+dv-v)>1e-6?(db<.0045?'pres-bati':'tolerance'):'ok');if(Math.abs(v-N0[k])<1e-6)continue;FH[k]=v;PROF.max=Math.max(PROF.max,Math.abs(v-N0[k])*1000)}
    // la chaussée elle-même : sa hauteur est celle du profil (le relief à 6 m de maille ne la porte qu'à peu près) ; là où le relief reste plus haut, il garde la main
    PROF.surface=(x,z)=>{let sy=0,sw=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=SG.get(sk(x,z)+a*65536+b);if(!L)continue;for(const [o,q] of L){const P=o._prof,E=P.E,ax=E.X[q-1],az=E.Z[q-1],dx=E.X[q]-ax,dz=E.Z[q]-az,t0=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1e-12);if(t0<-.05||t0>1.05)continue;const t=clamp(t0,0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d>=P.hw)continue;if(P.tenu[q]||P.tenu[q-1])continue;
      const y=(P.Y[q-1]+(P.Y[q]-P.Y[q-1])*t)/1000-.000002,f=1-d/P.hw,w=f*f*f+1e-4;sy+=w*y;sw+=w}}return sw?sy/sw:-1}; // dans un carrefour, les chaussées se fondent l'une dans l'autre (poids qui s'annule au bord de chacune) : ni marche ni arête
    if(!/[?&]chaussee26=0/.test(location.search))SOLS.push(PROF.surface);
    PROF.ms=Math.round(performance.now()-t0)}
  // la chaussée des rues au sol : rien de ce qui borde les rues ne doit s'y trouver (24 déc. 2026 : lampadaires, murs et arbres y étaient plantés)
  let CHG=null;
  function chaussee(x,z,m=0){if(!CHG){CHG=new Map();for(const L of RU)for(const r of L){if(r.pos!==0||r.t>4||r.im>5||r.w<.0036)continue;for(let i=1;i<r.X.length;i++){const s=[r.X[i-1],r.Z[i-1],r.X[i],r.Z[i],r.w/2],p=r.w/2+.001;for(let a=Math.floor((Math.min(s[0],s[2])-p)/.02);a<=Math.floor((Math.max(s[0],s[2])+p)/.02);a++)for(let b=Math.floor((Math.min(s[1],s[3])-p)/.02);b<=Math.floor((Math.max(s[1],s[3])+p)/.02);b++){const c=a*4096+b;let q=CHG.get(c);if(!q)CHG.set(c,q=[]);q.push(s)}}}}
    const q=CHG.get(Math.floor(x/.02)*4096+Math.floor(z/.02));if(!q)return false;for(const[a,b,c,d,h]of q){const u=c-a,w=d-b,t=clamp(((x-a)*u+(z-b)*w)/(u*u+w*w||1),0,1);if(Math.hypot(a+u*t-x,b+w*t-z)<h-m*.001)return true}return false}
  function adoucir(r){const n=r.X.length;if(n<3||r.t>4)return;const X=[r.X[0]],Z=[r.Z[0]],Y=[r.Y[0]];for(let i=1;i<n-1;i++){const la=r.S[i]-r.S[i-1],lb=r.S[i+1]-r.S[i],fa=Math.min(.42,.006/la),fb=Math.min(.42,.006/lb),p=(A,f,j)=>A[i]+(A[j]-A[i])*f,ax=p(r.X,fa,i-1),az=p(r.Z,fa,i-1),ay=p(r.Y,fa,i-1),bx=p(r.X,fb,i+1),bz=p(r.Z,fb,i+1),by=p(r.Y,fb,i+1),co=((r.X[i]-r.X[i-1])*(r.X[i+1]-r.X[i])+(r.Z[i]-r.Z[i-1])*(r.Z[i+1]-r.Z[i]))/(la*lb||1);if(co>.995){X.push(r.X[i]);Z.push(r.Z[i]);Y.push(r.Y[i]);continue}for(const t of[0,.25,.5,.75,1]){const u=(1-t)*(1-t),v=2*t*(1-t),w=t*t;X.push(u*ax+v*r.X[i]+w*bx);Z.push(u*az+v*r.Z[i]+w*bz);Y.push(u*ay+v*r.Y[i]+w*by)}}X.push(r.X[n-1]);Z.push(r.Z[n-1]);Y.push(r.Y[n-1]);r.X=X;r.Z=Z;r.Y=Y;r.S=[0];for(let i=1;i<X.length;i++)r.S.push(r.S[i-1]+Math.max(1e-7,Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])))}
  const mRue=air(new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),'rue',{tete:'attribute vec4 aR;attribute vec3 aE;varying vec4 vR;varying vec3 vE;\n',corps:'vR=aR;vE=aE;'},{tete:'varying vec4 vR;varying vec3 vE;uniform sampler2D uBr;uniform float uMou;\n',couleur:`
    float kwMou=0.;{float x=vR.x,s=vR.y,hw=vR.z,ty=floor(vR.w+.5),d=distance(cameraPosition,vPw);vec2 fw=vec2(fwidth(x),fwidth(s));float n=texture2D(uBr,vec2(x,s)*.31).r,n2=texture2D(uBr,vec2(x,s)*.045).g,n3=texture2D(uBr,vec2(s,x)*1.3).b,gr=texture2D(uBr,vec2(x,s)*4.7).b,pd=1.-smoothstep(.004,.03,max(fw.x,fw.y));vec3 c;
    if(ty<4.5&&length((vPw.xz-vec2(-7.93485,-27.47987))*1000.)<5.9){ty=max(ty,1.);hw=abs(x)+3.;} // monument aux morts : pas de trottoir autour de l'îlot, la chaussée touche la marche
    if(ty<.5){float e=abs(x)-(hw-1.6),dal=floor(s*.5);c=mix(vec3(.225,.215,.198),vec3(.235,.185,.160),step(.62,fract(vE.z*.37+hw*3.17)))*(.86+.10*n+.10*n3+.22*(gr-.5)*pd)*(.95+.09*fract(sin(dal*12.9)*437.5));float j=max(smoothstep(.488,.496,abs(fract(s*.5)-.5)),0.);c*=1.-.35*j*(1.-smoothstep(.02,.12,fw.y));
      float bo=1.-smoothstep(.17,.19+fw.x,e);vec3 pi=vec3(.36,.35,.32)*(.86+.2*n3);pi*=1.-.4*smoothstep(.485,.497,abs(fract(s)-.5))*(1.-smoothstep(.02,.1,fw.y));c=mix(c,pi,bo*step(-.02,e));c*=1.-.55*(1.-smoothstep(.0,.05+fw.x,e))*step(-.3,e);c*=1.-.22*smoothstep(.17,.20,e)*(1.-smoothstep(.20,.26+fw.x,e));}
    else if(ty>4.5){c=(ty<5.5?vec3(.34,.27,.20):vec3(.30,.25,.18))*(.6+.8*n);}
    else{c=vec3(.074,.075,.080)*(.86+.10*n+.16*n2+.12*n3)*(1.+.55*(gr-.5)*pd);{/* plus de rapiéçages posés par règle tous les 6,25 m (25 déc. 2026) : ils dessinaient une grille sur toutes les rues */float fi=abs(texture2D(uBr,vec2(x,s)*.021+.37).r-.5);c*=1.-.20*smoothstep(.52,.70,texture2D(uBr,vec2(s,x)*.013).g)*(1.-smoothstep(.001,.003+fwidth(fi),fi))*(1.-smoothstep(.03,.12,fw.x));c*=1.+.07*(1.-smoothstep(.25,.55,abs(abs(x)-hw*.5)));c=mix(c,vec3(.115,.105,.09),(1.-smoothstep(.0,.5,hw-abs(x)))*.45*n);}float b=1.-smoothstep(.12,.5,fw.x);float w=.02+fw.x*.7;float loin=min(vE.x,vE.y);
      float ligne=0.;float sg=0.; /* vE.z porte la fiche IGN sur la chaussée (26 déc. 2026) ; les lignes viennent de la photo aérienne (signalisation.js) */if(mod(sg,2.)>.5&&hw>2.4&&loin>8.)ligne=(1.-smoothstep(.06,.06+w,abs(x)))*step(.55,fract(s/8.));
      if(sg>1.5)ligne=max(ligne,1.-smoothstep(.07,.07+w,abs(abs(x)-hw+.35)));if(sg>1.5&&hw>4.5)ligne=max(ligne,(1.-smoothstep(.07,.07+w,abs(x)))*step(.7,fract(s/13.)));
      {float g=floor(vE.z+.5);if(g>.5){float ax=abs(x),dr=step(0.,x),vel=mix(mod(g,2.),mod(floor(g/2.),2.),1.-dr),pis=mod(floor(g/4.),2.),bus=mix(mod(floor(g/8.),2.),mod(floor(g/16.),2.),1.-dr),pie=mod(floor(g/32.),2.);
        if(pie>.5){vec2 q=vec2(x,s)/vec2(.32,.21);q.x+=.5*floor(q.y);float jo=max(smoothstep(.42,.49,abs(fract(q.x)-.5)),smoothstep(.40,.49,abs(fract(q.y)-.5)));c=vec3(.150,.138,.122)*(.80+.30*n3+.22*fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5))*(1.-.45*jo*pd);} // rue piétonne : pavés (dessin supposé)
        else{if(vel>.5&&hw>2.6){if(pis>.5)c=mix(c,vec3(.36,.22,.14)*(.85+.25*n),step(hw-1.6,ax)); // piste : teinte ocre comme au Barachois, place supposée
           else{vec2 v=vec2(ax-(hw-.8),mod(s,25.)-12.5);float r1=abs(length(v-vec2(0.,.42))-.24),r2=abs(length(v+vec2(0.,.42))-.24),cad2=abs(v.x+.1*v.y)*step(abs(v.y),.42);ligne=max(ligne,(1.-smoothstep(.05,.05+w,min(min(r1,r2),cad2)))*step(hw-1.6,ax));}} // bande : vélo peint tous les 25 m
          if(bus>.5&&hw>3.2){float o2=hw-(vel>.5?4.8:3.3);c=mix(c,vec3(.20,.085,.07)*(.85+.25*n),.55*step(o2,ax)*(vel>.5?step(ax,hw-1.6):1.));}}}} // voie de bus : teinte supposée
      float pp=0.;if(ty>1.5&&loin>5.5&&loin<8.3)pp=step(.5,fract(x+.25))*step(abs(x),hw-.35);c=mix(c,vec3(.62,.62,.60),max(ligne*.85,pp*.9)*b);c*=.82+.18*smoothstep(0.,.5,hw-abs(x));}
    /* chaussée mouillée (26 déc. 2026) : un sol mouillé est plus sombre, l'eau qui remplit ses creux renvoie la lumière vers le bas
       (Lekner et Dorf 1988) ; l'enrobé perd environ la moitié de sa clarté (repère), le béton et la terre un peu moins. Le reflet vient en dessous. ?mouille=0 le coupe */
    kwMou=uMou*(ty>4.5?.55:ty<.5?.75:1.)*(.75+.5*n2);c*=1.-kwMou*(ty>4.5?.4:ty<.5?.34:.55);
    diffuseColor.rgb=c;diffuseColor.a=(1.-smoothstep(.62,.88,d))*(ty>4.5?1.-smoothstep(hw*.6,hw,abs(x)):1.);}`,emis:`
    if(kwMou>.001){vec3 Vw=normalize(cameraPosition-vPw);float frW=.02+.98*pow(1.-clamp(Vw.y,0.,1.),5.);totalEmissiveRadiance+=kHor*frW*kwMou*(1.-.8*uNuit)*.3;} // le ciel renvoyé par le film d'eau (Fresnel, eau F0 = 0,02), affaibli car l'enrobé est rugueux`});mRue.userData.u={uBr:{value:bru}};
  const mPont=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'pont');
  function echant(r,pas){const X=[],Z=[],S=[],Y=[];for(let i=0;i<r.X.length;i++){if(i){const l=r.S[i]-r.S[i-1],k=Math.ceil(l/pas);for(let j=1;j<k;j++){const f=j/k;X.push(r.X[i-1]+(r.X[i]-r.X[i-1])*f);Z.push(r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f);Y.push(r.Y[i-1]+(r.Y[i]-r.Y[i-1])*f);S.push(r.S[i-1]+l*f)}}X.push(r.X[i]);Z.push(r.Z[i]);Y.push(r.Y[i]);S.push(r.S[i])}return{X,Z,Y,S}}
  const cote=(E,i)=>{const n=E.X.length,a=Math.max(0,i-1),b=Math.min(n-1,i+1);let tx=E.X[b]-E.X[a],tz=E.Z[b]-E.Z[a];const l=Math.hypot(tx,tz)||1;return[-tz/l,tx/l]};
  /* bords d'une chaussée (26 déc. 2026) : dans un virage plus serré que la demi-largeur, le bord intérieur repartait en arrière et la bande se repliait
     sur elle-même (éclats de bordure et de trottoir sur la chaussée en courbe, 1 252 rues). Comme pour les bords relevés du labo Voirie péi, un point du bord
     qui reculerait reste au point d'avant : le bord intérieur pivote au lieu de se croiser. offs : décalages en km (négatif à gauche). */
  function bordsRue(E,offs){const n=E.X.length,O=offs.map(()=>({X:new Float64Array(n),Z:new Float64Array(n)}));
    let op=null;for(let q=0;q<n;q++){const o=cote(E,q),tx=o[1]+(op?op[1]:o[1]),tz=-o[0]-(op?op[0]:o[0]);op=o;offs.forEach((f,c)=>{let x=E.X[q]+o[0]*f,z=E.Z[q]+o[1]*f;const B=O[c];if(RUES26&&q&&f&&(x-B.X[q-1])*tx+(z-B.Z[q-1])*tz<0){x=B.X[q-1];z=B.Z[q-1]}B.X[q]=x;B.Z[q]=z})}return O}
  function* geoRue(k){const g=geoRue_(k);for(;;){POSE=true;let r;try{r=g.next()}finally{POSE=false}if(r.done)return r.value;yield r.value}}
  function* geoRue_(k){const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],N=[],R=[],Ee=[],I=[];let n=0;
    const rub=function*(r,E,hw,ty,lift,nv){const c=E.X.length,t0=0,t1=0 /* passages lus sur la photo aérienne (signalisation.js), plus posés par règle */,div=hw>.004?4:2,m=hw*1000,sig=ty?(ty<3?(r.g||0):0) /* chaussée : fiche IGN (vélo, bus, piétons) ; lignes lues sur la photo aérienne (signalisation.js), plus peintes par règle sur la chaussée */:(r.t<=3&&r.im<=4?1:0)*((r.f&3)===0&&r.t===0?1:0)+(r.t===1||r.t===2||r.t===3?2:0);const BD=bordsRue(E,Array.from({length:div+1},(_,a)=>(a/div*2-1)*hw));for(let q=0;q<c;q++){if(tard())yield;for(let a=0;a<=div;a++){const f=(a/div*2-1)*hw,x=BD[a].X[q],z=BD[a].Z[q];P.push(x-ox,sol(x,z)+lift,z-oz);N.push(0,1,0);R.push(f*1000,E.S[q]*1000,m,ty);Ee.push(t0?E.S[q]*1000:99,t1?(r.L-E.S[q])*1000:99,sig);n++}}
      const w=div+1,b=n-c*w;const recouper=p=>{const C=[p,p+1,p+w,p+w+1],h=C.map(t=>P[t*3+1]),X=C.map(t=>P[t*3]+ox),Z=C.map(t=>P[t*3+2]+oz);let e=0;for(let iu=0;iu<=4;iu++)for(let iv=0;iv<=4;iv++){const u=iu/4,v=iv/4;const x=(X[0]*(1-u)+X[1]*u)*(1-v)+(X[2]*(1-u)+X[3]*u)*v,z=(Z[0]*(1-u)+Z[1]*u)*(1-v)+(Z[2]*(1-u)+Z[3]*u)*v,y=u+v<=1?h[0]+(h[1]-h[0])*u+(h[2]-h[0])*v:h[3]+(h[2]-h[3])*(1-u)+(h[1]-h[3])*(1-v);e=Math.max(e,sol(x,z)+lift-y)}
        if(e<.00005)return false;const K=6,n0=n,mel=(A,s,k,u,v)=>(A[C[0]*s+k]*(1-u)+A[C[1]*s+k]*u)*(1-v)+(A[C[2]*s+k]*(1-u)+A[C[3]*s+k]*u)*v;for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){const u=i/K,v=j/K,x=mel(P,3,0,u,v),z=mel(P,3,2,u,v);P.push(x,sol(x+ox,z+oz)+lift,z);N.push(0,1,0);for(let k=0;k<4;k++)R.push(mel(R,4,k,u,v));for(let k=0;k<3;k++)Ee.push(mel(Ee,3,k,u,v));n++}
        for(let j=0;j<K;j++)for(let i=0;i<K;i++){const q=n0+j*(K+1)+i;I.push(q,q+1,q+K+1,q+1,q+K+2,q+K+1)}return true};
      for(let q=0;q<c-1;q++)for(let a=0;a<div;a++){if(tard())yield;const p=b+q*w+a;if(ty>4&&[p,p+1,p+w,p+w+1].some(t=>solFM(P[t*3]+ox,P[t*3+2]+oz)>0))continue;if([p,p+1,p+w,p+w+1].every(t=>cache(P[t*3]+ox,P[t*3+2]+oz)))continue;if(RUES26&&toitVu((P[p*3]+P[(p+w+1)*3])/2+ox,(P[p*3+2]+P[(p+w+1)*3+2])/2+oz))continue; /* sous un immeuble : la chaussée s'arrête au mur */if(!recouper(p))I.push(p,p+1,p+w,p+1,p+w+1,p+w)}}; // au Barachois, la terre rouge remplace le chemin
    const L=RU[k].filter(r=>r.pos===0),ech=new Map();for(const r of L)ech.set(r,echant(r,.004));
    for(const r of L)if((r.t===0||r.t===4)&&(r.f&4)&&r.im<=5&&r.w>=.0035)yield*rub(r,ech.get(r),r.w/2+.0016,0,.00010);
    for(const r of L)if(r.t>=5)yield*rub(r,ech.get(r),r.w/2,r.t===5?5:6,.00011);
    for(const r of L)if(r.t<5)yield*rub(r,ech.get(r),r.w/2,(r.f&4)&&r.im<=4&&r.t===0&&r.w>=.005?2:1,.00016);
    yield;const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(N.map(v=>v*127)),3,true));G.setAttribute('aR',new T.Float32BufferAttribute(R,4));G.setAttribute('aE',new T.Float32BufferAttribute(Ee,3));G.setIndex(I);G.computeBoundingSphere();return G}
  function geoPont(k){const i0=k%DX,j0=k/DX|0,ox=X0+i0*LX,oz=Z0+j0*LZ,P=[],C2=[],I=[];let n=0;const v=(x,y,z,c)=>{P.push(x-ox,y,z-oz);C2.push(c[0],c[1],c[2]);return n++},q4=(a,b,c,d)=>I.push(a,b,c,a,c,d);
    const be=[.52,.51,.48],bi=[.085,.086,.09],bl=[.66,.66,.63];
    for(const r of RU[k])if(r.pos>0&&r.t<8){const E=echant(r,.01),hw=r.w/2+(r.t>=6?.0002:.0006),c=E.X.length,FS=[-hw-.0002,-hw,0,hw,hw+.0002],BD=bordsRue(E,FS);let av=null,dp=0;for(let q=0;q<c;q++){const o=cote(E,q),x=E.X[q],z=E.Z[q],y=Math.max(E.Y[q],sol(x,z)+.00004)+.00012,a=(f,h,co)=>{const B=BD[FS.indexOf(f)];return v(B.X[q],y+h,B.Z[q],co)},l=[a(-hw,0,bi),a(hw,0,bi),a(-hw,.0009,bl),a(hw,.0009,bl),a(-hw-.0002,.0009,be),a(hw+.0002,.0009,be),a(-hw-.0002,-.0011,be),a(hw+.0002,-.0011,be),a(-hw,0,be),a(hw,0,be)];
        if(av){q4(av[0],av[1],l[1],l[0]);q4(av[8],l[8],l[2],av[2]);q4(av[9],av[3],l[3],l[9]);q4(av[2],l[2],l[4],av[4]);q4(av[3],av[5],l[5],l[3]);q4(av[4],l[4],l[6],av[6]);q4(av[5],av[7],l[7],l[5]);q4(av[6],l[6],l[7],av[7])}av=l;
        dp+=q?E.S[q]-E.S[q-1]:0;const g=sol(x,z);if(dp>.028&&y-g>.0045&&q<c-1){dp=0;const t=Math.min(hw*.7,.004),d=.0007,cs=[[-t,-d],[t,-d],[t,d],[-t,d]].map(([f,e])=>[x+o[0]*f+o[1]*e,z+o[1]*f-o[0]*e]),b=cs.map(p=>v(p[0],g-.001,p[1],be)),h=cs.map(p=>v(p[0],y-.001,p[1],be));for(let i=0;i<4;i++)q4(b[i],b[(i+1)%4],h[(i+1)%4],h[i])}}}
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
    const tb=[.19,.18,.16];if(RH.actif)for(const Q of RH.P)if(Q.k===k){let av=null;for(let q=0;q<Q.n;q++){const l2=[];let f0=0;for(const sg of[-1,1]){const ex=Q.X[q]+Q.NX[q]*sg*Q.R,ez=Q.Z[q]+Q.NZ[q]*sg*Q.R,ge=solNu(ex,ez),f=Math.max(0,Q.W[q]*(Q.H[q]+Q.D[q]*sg*Q.R-ge)),tt=f>RH.MUR?.0003:Math.min(RH.TAL,f*1.5),bx=ex+Q.NX[q]*sg*tt,bz=ez+Q.NZ[q]*sg*tt;f0=Math.max(f0,f);l2.push(v(ex,ge+f+.0001,ez,tb),v(bx,solNu(bx,bz)-.0003,bz,tb),f)}
        if(av){if(Math.max(av[2],l2[2])>.00005)q4(av[1],l2[1],l2[0],av[0]);if(Math.max(av[5],l2[5])>.00005)q4(av[3],av[4],l2[4],l2[3])}av=l2}}
    if(!n)return null;const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('color',new T.Float32BufferAttribute(C2,3));G.setIndex(I);G.computeVertexNormals();G.computeBoundingSphere();return G}
  // ---------- modèles Blender
  progres(.68,'Monuments');
  const VXF=window.KwFX_VITRAUX&&new URLSearchParams(location.search).get('vitraux')!=='0'?window.KwFX_VITRAUX:null; // vitres et vitraux des monuments (KwFX Vitraux, 26 déc. 2026)
  const MB=await paquet(base+'modeles.png'),MT=4+MB.getUint32(0,true),MD=JSON.parse(new TextDecoder().decode(new Uint8Array(MB.buffer,MB.byteOffset+4,MT-4))),gl=new GLTFLoader(),MOD={};
  for(const n in MD){const u=new Uint8Array(MB.buffer,MB.byteOffset+MT+MD[n][0],MD[n][1]).slice(),g=await gl.parseAsync(u.buffer,'');const A=[];g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.clone();if(!q.index){const m=q.attributes.position.count,ix=new Uint32Array(m);for(let i=0;i<m;i++)ix[i]=i;q.setIndex(new T.BufferAttribute(ix,1))} // sommets partagés : bien moins de mémoire
    q.applyMatrix4(o.matrixWorld);const cs=q.attributes.color;for(const a of Object.keys(q.attributes))if(a!=='position'&&a!=='normal')q.deleteAttribute(a);const c=o.material.color,m=q.attributes.position.count,k=new Float32Array(m*3);for(let i=0;i<m;i++){const f=cs?cs.getX(i)*1.5:1;k[i*3]=c.r*f;k[i*3+1]=c.g*f;k[i*3+2]=c.b*f}q.setAttribute('color',new T.BufferAttribute(k,3));const fin=n.startsWith('rue-')?({EN:0,PL:1,TO:2,PI:3,FE:4,VE:5,SO:3})[o.material.name.slice(0,2)]:null;if(fin!==null)q.setAttribute('kwFin',new T.BufferAttribute(new Float32Array(m).fill(fin),1));if(VXF)VXF.marquer(q,fin===5?{name:'VIT',color:c}:o.material,{id:n.replace(/-loin$/,'')},T.BufferAttribute);A.push(q)});MOD[n]=mergeGeometries(A);MOD[n].scale(.001,.001,.001);
    if(!n.startsWith('boisvilliers')){const G=MOD[n];G.computeBoundingBox();G.computeBoundingSphere();for(const a of[...Object.values(G.attributes),G.index])a.onUpload(function(){this.array=null})}} // une fois sur la carte graphique, la copie en mémoire ne sert plus
  
  // l'eau des fontaines et des bassins des monuments (25 déc. 2026) : la couleur peinte dans Blender (bleu-vert, à plat) devient une eau qui bouge et renvoie le ciel
  const mMod=air(new T.MeshLambertMaterial({vertexColors:true}),'mod',{}, {tete:'uniform sampler2D uBr;\n',couleur:`vec3 kwRef=vec3(0.);{vec3 k=diffuseColor.rgb,ng=normalize(cross(dFdx(vPw),dFdy(vPw)));if(abs(ng.y)>.985&&k.b>k.r*1.3&&k.g>k.r*1.2&&k.b>=k.g*.92){vec3 v=normalize(vPw-cameraPosition);float d=distance(vPw,cameraPosition),fi=1.-smoothstep(.02,.12,d);vec2 q=vPw.xz*2500.;float a=texture2D(uBr,q*.5+vec2(uT*.031,uT*.019)).r-.5,b=texture2D(uBr,q.yx*.73-vec2(uT*.023,-uT*.029)).b-.5;vec3 n=normalize(vec3((a+b)*.30*fi,1.,(a-b)*.30*fi));float f=.05+.95*pow(1.-clamp(dot(-v,n),0.,1.),5.);vec3 rf=reflect(v,n);vec3 ci=mix(vec3(.60,.72,.84),vec3(.28,.45,.70),clamp(rf.y,0.,1.));float pr=texture2D(uBr,q*.11+vec2(uT*.007,0.)).g;diffuseColor.rgb=k*vec3(.20,.27,.27)*(.85+.3*pr);kwRef=ci*clamp(f*1.5+.05,0.,1.)*mix(1.,.12,uNuit);}}`,emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.10+kwRef;'});mMod.userData.u={uBr:{value:bru}};if(VXF)VXF.fondre(mMod,{soir:'uNuit'});
  /* matière fine de la rue de Paris (lot 20, 26 déc. 2026) : la couleur peinte dans Blender reçoit un grain photographié (ambientCG, CC0 : pierre, béton et enduit, un par canal de grain-rue.webp),
     le relief de ce grain, les salissures du temps (pied de mur, coulures, dessus) et l'ombre sous les balcons. kwFin : 0 enduit, 1 bois peint, 2 tôle, 3 basalte et pavés, 4 fer, 5 vitre. */
  const grain=charge.load(base+'grain-rue.webp');grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=aniso;grain.flipY=false;
  const mFine=air(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.BackSide}),'ruefine',{tete:'attribute float kwFin;varying float vFi;varying vec3 vLo,vLn;\n',corps:'vFi=kwFin;vLo=transformed*1000.;vLn=objectNormal;'},{tete:`varying float vFi;varying vec3 vLo,vLn;uniform sampler2D uGr;uniform mat3 normalMatrix;
float rh2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rbr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh2(i),rh2(i+vec2(1,0)),f.x),mix(rh2(i+vec2(0,1)),rh2(i+vec2(1,1)),f.x),f.y);}
float rfb(vec2 p){return rbr(p)*.5+rbr(p*2.03+7.)*.3+rbr(p*4.1+3.)*.2;}
float rgr(vec2 q){vec3 g=texture2D(uGr,q).rgb;return vFi<.5?g.r:(vFi>2.5&&vFi<3.5?g.b:g.g);}
vec2 rUV;float rT,rK=1.;\n`,couleur:`{vec3 aN=abs(vLn);rUV=aN.y>.65?vLo.xz:(aN.x>aN.z?vec2(vLo.z,vLo.y):vec2(vLo.x,vLo.y));rT=vFi<.5?.5:vFi<1.5?.77:vFi<2.5?.38:vFi<3.5?1.25:1.43;
  if(vFi<4.5){float dR=distance(vPw,cameraPosition)*1000.,pr=1.-smoothstep(30.,120.,dR);float g0=mix(rgr(rUV*rT),rgr(rUV.yx*rT*.27),.4)/.502;diffuseColor.rgb*=vec3(.95,.92,.875)*max(0.,1.+(g0-1.)*(vFi<.5?.30:vFi<2.5?.24:vFi<3.5?.75:.2)*mix(.35,1.,pr));
  float us=vFi<.5?1.:vFi<1.5?.45:vFi<2.5?.55:vFi<3.5?.6:.25,hs=vLo.y-.0092*vLo.x,ve=1.-smoothstep(.3,.7,aN.y),n1=rfb(rUV*1.3),n2=rfb(vec2(rUV.x*5.5,rUV.y*.42)),n3=rbr(rUV*23.);
  float bas=smoothstep(.75+.5*n1,0.,hs)*ve*(.45+.55*n1),cou=smoothstep(.56,.80,n2)*ve*smoothstep(.3,.75,rfb(rUV*.37+2.)),haut=(1.-ve)*step(0.,vLn.y)*smoothstep(.38,.75,n1);
  vec3 sale=vFi>1.5&&vFi<2.5?vec3(.42,.27,.18):vec3(.33,.30,.25);diffuseColor.rgb*=mix(vec3(1.),sale,clamp((bas*.75+cou*.36+haut*.70)*us,0.,.85));diffuseColor.rgb*=1.-us*.10*n3*n1;diffuseColor.rgb*=mix(1.,.93+.14*rfb(rUV*.6+5.),us);}
  float ba=vLn.y*(gl_FrontFacing?1.:-1.);rK=mix(.34,1.,smoothstep(-.75,.15,ba))*mix(.78,1.,smoothstep(-.1,1.7,vLo.y-.0092*vLo.x+step(.7,ba)*1.2));}`,emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.06;'});
  mFine.userData.u={uGr:{value:grain}};
  {const av=mFine.onBeforeCompile;mFine.onBeforeCompile=(s,q)=>{av.call(mFine,s,q);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float m=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));if(m>.62)outgoingLight*=(.62+.36*(1.-exp(-(m-.62)/.36)))/m;}\n#include <opaque_fragment>').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  if(vFi<4.5){float f=1.-smoothstep(10.,38.,distance(vPw,cameraPosition)*1000.);if(f>0.){vec2 e=vec2(.0022,0.),q=rUV*rT;float a=rgr(q);vec2 d=vec2(rgr(q+e.xy)-a,rgr(q+e.yx)-a)*(vFi<.5?.62:vFi<2.5?.3:vFi<3.5?.8:.2)*f;vec3 aN=abs(vLn),w=aN.y>.65?vec3(d.x,0.,d.y):(aN.x>aN.z?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.));normal=normalize(normal-normalMatrix*w);}}`).replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=rK;')}}
  if(VXF)VXF.fondre(mFine,{soir:'uNuit'});
  {const plan=await (await fetch(base+'boisvilliers.json')).json();BV=creerMaison(plan);BVI=meubler(T,sc,MOD['boisvilliers-int'],plan);BVP=plan}
  // terre rouge et herbe du front de mer : le même grain que le sol autour
  const mFront=air(new T.MeshLambertMaterial({vertexColors:true}),'front',{},{tete:'uniform sampler2D uBr;\n',couleur:`{vec3 k=diffuseColor.rgb;float n0=texture2D(uBr,vPw.xz*2900.).b,n1=texture2D(uBr,vPw.xz*230.).b,n2=texture2D(uBr,vPw.zx*61.).r,n3=texture2D(uBr,vPw.xz*17.).g,pr=1.-smoothstep(.01,.05,distance(cameraPosition,vPw));
    if(k.g>k.r)k=mix(vec3(.050,.075,.022),vec3(.17,.18,.075),smoothstep(.25,.75,n1*.5+n2*.5))*(.75+.8*n3)*(1.+pr*(n0-.5)*.7);
    else if(k.r>k.g*2.2)k*=vec3(.56,.70,.70)*(.72+.5*n3)*(.86+.28*n1)*(1.+pr*(n0-.5)*.55);
    else k*=.82+.36*n1;diffuseColor.rgb=k;}`,emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.10;'});mFront.userData.u={uBr:{value:bru}};
  const MONUM=MONU.map(m=>{const o=new T.Mesh(MOD[m.n],m.n==='front-de-mer'||m.n==='jardin-sol'||m.n==='fontaine-sol'?mFront:m.rue?mFine:mMod);o.position.set(m.x,m.y-(m.pol?0:.0002),m.z);o.rotation.y=m.r;o.castShadow=o.receiveShadow=true;sc.add(o);if(m.loin){const q=o.clone();q.geometry=MOD[m.loin];q.visible=!!m.pres;o.visible=!m.pres;sc.add(q);o.userData.loin=q;o.userData.axe=m.axe;o.userData.pres=m.pres}return o});
  // ---------- Jardin de l'État : palmiers colonnes, eau et jets des bassins (places et hauteurs : laser IGN)
  const JE=(()=>{const x0=-7.60895,z0=-26.48203,r=-2.8246,c=Math.cos(r),s=Math.sin(r),y0=.0395,pt=(u,v)=>[x0+(u*c-v*s)/1000,z0+(-u*s-v*c)/1000],PL=[[26.4,-158.9,22.2],[26.3,-148.6,21.9],[26.2,-130.6,21.1],[26.2,-124.4,20.3],[26.2,-109.6,19.9],[25.4,-95.6,23.1],[25.9,-78.6,22.8],[26.0,-72.8,23.4],[25.6,-59.8,23.4],[25.7,-50.4,24.4]],bv=(x,y)=>x+.0135*(y+129),G=new T.Group();
    const loc=(x,z)=>{const a=(x-x0)*1000,b=(z-z0)*1000;return[a*c-b*s,-(a*s+b*c)]};
    const im=['palmier-colonne','palmier-colonne-loin'].map(n=>{const m=new T.InstancedMesh(MOD[n],mMod,PL.length);PL.forEach(([u,v,h],k)=>{const p=pt(u,v),e=h/21.6,q=new T.Matrix4().compose(new T.Vector3(p[0],sol(p[0],p[1])-.00005,p[1]),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),k*2.39996),new T.Vector3(1,e,1));m.setMatrixAt(k,q)});m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();G.add(m);return m});im[0].visible=false;
    const mEau=air(new T.MeshLambertMaterial({color:0xffffff}),'bassin',{},{tete:'uniform sampler2D uBr;\n',couleur:`{vec3 v=normalize(vPw-cameraPosition);float d=distance(vPw,cameraPosition),fi=1.-smoothstep(.01,.09,d);vec2 q=vPw.xz*240.;float a=texture2D(uBr,q*.9+vec2(uT*.011,uT*.007)).r-.5,b=texture2D(uBr,q.yx*1.3-vec2(uT*.009,-uT*.012)).b-.5;vec3 n=normalize(vec3((a+b)*.16*fi,1.,(a-b)*.16*fi));float f=.04+.96*pow(1.-clamp(dot(-v,n),0.,1.),5.);vec3 rf=reflect(v,n);float vo=texture2D(uBr,rf.xz*1.7+vPw.xz*31.).g;vec3 ci=mix(vec3(.15,.21,.26),vec3(.07,.13,.22),clamp(rf.y,0.,1.));ci=mix(ci,vec3(.03,.05,.02),smoothstep(.42,.62,vo)*(1.-smoothstep(.45,.85,rf.y))*.85);vec3 fo=mix(vec3(.030,.045,.022),vec3(.050,.062,.030),texture2D(uBr,vPw.xz*61.).g);diffuseColor.rgb=mix(fo,ci,clamp(f*1.15+.08,0.,1.))*mix(1.,.18,uNuit);}`});mEau.userData.u={uBr:{value:bru}};
    for(const[a,b]of[[-161.2,-96.3],[-85.2,-48.8]]){const P=[],q=[[16.2,a],[22.8,a],[22.8,b],[16.2,b]].map(([x,y])=>pt(bv(x,y),y));for(const k of[0,2,1,0,3,2])P.push(q[k][0],y0+.00053,q[k][1]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));if(new T.Vector3(P[3]-P[0],0,P[5]-P[2]).cross(new T.Vector3(P[6]-P[0],0,P[8]-P[2])).y<0)g.setIndex([0,2,1,3,5,4]);const m=new T.Mesh(g,mEau);m.receiveShadow=true;G.add(m)}
    // jets : gouttes lancées en l'air, position calculée par le shader
    const J=[[-126,2.6],[-121,1.5],[-116,2.6],[-111,1.5],[-106,2.6],[-101,1.5]],N=petit?70:130,A=[],B2=[];for(const[y,h]of J)for(const x of[19.5]){const p=pt(bv(x,y),y);for(let k=0;k<N;k++){A.push(p[0],y0+.00055,p[1]);B2.push(k/N,k*2.39996,h/1000*(.80+.20*hash(k,y)),.35+.65*hash(k,3))}}
    const gj=new T.BufferGeometry();gj.setAttribute('position',new T.Float32BufferAttribute(A,3));gj.setAttribute('aJ',new T.Float32BufferAttribute(B2,4));gj.boundingSphere=new T.Sphere(new T.Vector3(...((p)=>[p[0],y0,p[1]])(pt(19.5,-113))),.03);
    const mj=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT,uNuit:U.uNuit,uH:{value:600}},vertexShader:`attribute vec4 aJ;uniform float uT,uH;varying float vA;void main(){float t=fract(uT*.72+aJ.x),v=4.*aJ.z*t*(1.-t),r=aJ.w*.00034*t*sqrt(aJ.z/.0015);vec3 p=position+vec3(cos(aJ.y)*r,v,sin(aJ.y)*r);vA=.75-.45*t;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uH*.00016*(.6+t)/-m.z*projectionMatrix[1][1],1.,26.);}`,fragmentShader:`uniform float uNuit;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.12,.5,d))*vA;if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.93,.96,.98),vec3(.20,.24,.32),uNuit),a);
#include <colorspace_fragment>
}`});const jets=new T.Points(gj,mj);jets.renderOrder=4;G.add(jets);sc.add(G);
    return{G,loc,PL,voir(x,z,y){const[u,v]=loc(x,z),d=Math.hypot(Math.max(0,14-u,u-30),Math.max(0,-165-v,v+45),y*1000-40);im[0].visible=d<(petit?70:130);im[1].visible=!im[0].visible;jets.visible=d<(petit?200:350);mj.uniforms.uH.value=ren.domElement.height/2}}})();
  // ---------- flore : les plantes du labo (flore.js)
  // ---------- façades modelées (facades.js) : le bâtiment prend leur hauteur et ne reçoit plus de décor inventé devant
  const FAC=await creerFacades({sc,air,sol,donnees:paquet(base+'facades3d.png')});for(const w of FAC.murs){const b=BAT[w.d]&&BAT[w.d][w.k];if(b){b.nu=true;if(w.h)b.h=w.h}}
  const libre=(x,z,m)=>FAC.devant(x,z)||chaussee(x,z,m);
  // ---------- 30 % de la ville autour du Petit Marché habillés en volume (kit.js)
  const COUL=await fetch(base+'couleurs.json').then(r=>r.json()).catch(()=>({}));
  BAT.forEach((L,k)=>L.forEach((b,ib)=>{if(b.nu||b.cache||b.us===8||b.us===5||b.us===6)return;const x=X0+(k%DX)*LX+b.bb[0]*.001,z=Z0+(k/DX|0)*LZ+b.bb[1]*.001;b.kit=true}));
  const KIT=await creerKit({sc,air,U,donnees:paquet(base+'kit3d.png'),BAT,DX,X0,Z0,LX,LZ,sol,toitEn,chaussee,decrire,petit});
  progres(.76,'La flore du labo des plantes');
  const devantKal=(x,z)=>{const c=Math.cos(-1.2796),s=Math.sin(-1.2796),a=(x+7.76065)*1000,d=(z+26.9977)*1000,u=a*c-d*s,v=-(a*s+d*c);return u>-7.6&&u<13&&v>-9.6&&v<.6}; // la cour devant la maison Kalidas : on n'y plante rien, les photos montrent la façade dégagée
  const murBad=(x,z)=>{const c=Math.cos(.3081),s=Math.sin(.3081),a=(x+7.85686)*1000,d=(z+27.28387)*1000,u=a*c-d*s,v=-(a*s+d*c);return u>-8.2&&u<10.4&&v>-1.6&&v<9.4}; // pavillon Badat : ses murs sont modelés, le trait de la parcelle ne passe pas devant les vitrines
  const locTim=(x,z)=>{const c=Math.cos(1.7359),s=Math.sin(1.7359),a=(x+7.74581)*1000,d=(z+26.83402)*1000;return[a*c-d*s,-(a*s+d*c)]},devantTim=(x,z)=>{const[u,v]=locTim(x,z);return u>-5.6&&u<3.6&&v>-17.5&&v<.4||u>-8.2&&u<8.2&&v>-.6&&v<23.6||u>-15&&u<14&&Math.abs(v+15.93-.1484*u)<.9}, // allée, bassin et façade dégagés, comme sur le relevé laser et les photos ; les grands arbres des côtés restent
    murTim=(x,z)=>{const[u,v]=locTim(x,z);return u>-15.4&&u<14.4&&Math.abs(v+15.93-.1484*u)<2.6}; // clôture sur rue modelée : pas de second mur du cadastre
  // jardin de la villa Timol : place et hauteur au laser ; espèces reconnues sur les photos de 2026 (manguiers au nord ; au sud, feuillage de flamboyant, probable). Les arbustes du jeu n'y poussent plus.
  const jardinTim={espece:(x,z)=>{const[u,v]=locTim(x,z);return u<-7&&u>-14.6&&v>-15&&v<0?'flamboyant':u>2&&u<13&&v>-15&&v<0?'manguier':null},nu:(x,z)=>{const[u,v]=locTim(x,z);return u>-15&&u<14&&v>-19&&v<24},plus:[[-7.73907,-26.84589,11.8,3.6,'manguier'],[-7.73325,-26.84138,10.4,2.9,'manguier']]};
  // rue de Paris du n° 26 au n° 30 : murs, grilles et cours modelés, le trait du cadastre et les plantes devinées n'y reviennent pas (repère de la rue : s vers la montagne, y vers l'est)
  const rueLoc=(x,z)=>{const a=(x+7.755)*1000,b=(z+26.9344)*1000;return[a*.3153+b*.949,a*.949-b*.3153]},
    rueMur=(x,z)=>{const[s,y]=rueLoc(x,z);return s>-12.5&&s<59.6&&y>5.4&&y<9.8||s>69&&s<89&&y>4.5&&y<26||s>-35.2&&s<57.6&&y<-5.4&&y>-8.2||s>-21&&s<-3.5&&y<-5&&y>-41||s>67.5&&s<86&&y<-4.8&&y>-21||s>33.4&&s<37.3&&y<-5&&y>-21||s>-139.8&&s<-77.4&&y>5&&y<8.8||s>-137&&s<-46&&y<-5&&y>-8.4},
    rueNu=(x,z)=>{const[s,y]=rueLoc(x,z);return rueMur(x,z)||s>-9&&s<13&&y>5&&y<29||s>13&&s<58&&y>5&&y<22||s>-114&&s<-96.5&&y>12&&y<30||s>-93.5&&s<-78&&y>13&&y<30};
  const FL=await creerFlore({gabarit:tele&&tele.gabarit,vrai:jardinTim,cache:(x,z)=>devantKal(x,z)||devantTim(x,z)||rueNu(x,z)||vide(x,z),chaussee:libre,sc,base,petit,tablette,air,paquet,U,sol,X0,Z0,LX,LZ,DX,DZ,aniso});
  const M4=new T.Matrix4(),Q4=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(),kc=new T.Color();
  const kalidas=(x,z)=>{const c=Math.cos(-1.2796),s=Math.sin(-1.2796),a=(x+7.76065)*1000,d=(z+26.9977)*1000,u=a*c-d*s,v=-(a*s+d*c);return u>-16.5&&u<17&&v>-9.6&&v<24}; // la maison Kalidas a son propre mur : pas de second mur du cadastre devant
  const BO=await creerBords({vues:await fetch(base+'bords.json').then(r=>r.json()).catch(()=>({})),cache:(x,z)=>kalidas(x,z)||murTim(x,z)||murBad(x,z)||rueMur(x,z)||vide(x,z),chaussee:libre,sc,base,petit,air,paquet,sol,X0,Z0,LX,LZ,DX,DZ,bru,voiture:MOD['voiture'],mMod,toitEn});
  // ---------- lampadaires
  const flaque=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,205,130,.85)');r.addColorStop(.45,'rgba(255,180,95,.32)');r.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const mFl=new T.MeshBasicMaterial({map:flaque,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-12}),gFl=new T.PlaneGeometry(.022,.022).rotateX(-Math.PI/2);
  const mTe=new T.MeshBasicMaterial({color:0xffe2ae,transparent:true,opacity:0}),gTe=new T.BoxGeometry(.0003,.0001,.0008),gGl=new T.CylinderGeometry(.00013,.00008,.00034,8);
  // rue de Paris : les vrais lampadaires, à leur place relevée sur les photos de 2026 (donnees/lampadaires.json) ; la règle n'en pose plus dans cette rue
  let LV={lampes:[],axe:[]};try{LV=await (await fetch(base+'lampadaires.json')).json()}catch(e){console.warn('lampadaires',e)}
  const presAxe=(x,z)=>{for(let i=0;i<LV.axe.length-1;i++){const[a,b]=LV.axe[i],[c,d]=LV.axe[i+1],u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));const e=Math.hypot(x-a-u*t,z-b-v*t);if(e<.011)return[a+u*t,b+v*t,e]}return null};
  LV.lampes=LV.lampes.map(([x,z,r])=>{const p=presAxe(x,z);if(!p)return[x,z,r];const nx=(x-p[0])/p[2],nz=(z-p[1])/p[2];let d=p[2];while(d<.0095&&chaussee(p[0]+nx*d,p[1]+nz*d,-.0002))d+=.0002;while(d>.003&&toitEn(p[0]+nx*d,p[1]+nz*d)>0)d-=.0002;return[p[0]+nx*d,p[1]+nz*d,r]});
  const vraisLamp=k=>LV.lampes.filter(([x,z])=>Math.floor((z-Z0)/LZ)*DX+Math.floor((x-X0)/LX)===k);
  function lampes(k){const L=[],FI=[],LP=vraisLamp(k);for(const r of RU[k]){const el=r.im>=5;let av=null;if(r.pos||r.t>2||!(r.f&4)||r.im>5||r.w<.0045)continue;const pas=r.im<=3?.030:.036;for(let s=pas*.5,q=0;s<r.L;s+=pas,q++){let i=1;while(i<r.S.length-1&&r.S[i]<s)i++;const f=(s-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),x=r.X[i-1]+(r.X[i]-r.X[i-1])*f,z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f,dx=r.X[i]-r.X[i-1],dz=r.Z[i]-r.Z[i-1],l=Math.hypot(dx,dz)||1,c=el?1:q%2?1:-1,nx=-dz/l*c,nz=dx/l*c,o=r.w/2+.0011;let px=0,pz=0,sens=0;for(const[g,d]of[[1,0],[1,.001],[1,.002],[1,.0035],[-1,0],[-1,.001],[-1,.002]]){const u=x+nx*g*(o+d),w=z+nz*g*(o+d);if(!chaussee(u,w,-.15)&&!(toitEn(u,w)>0)){px=u;pz=w;sens=g;break}}if(!sens||cache(px,pz)||LV.axe.length&&presAxe(px,pz)){av=null;continue}if(el){const h=sol(px,pz);if(av)FI.push([av[0],av[1],av[2],px,h,pz]);av=[px,h,pz]}L.push([px,sol(px,pz),pz,Math.atan2(-nx*sens,-nz*sens),px-nx*sens*.002,pz-nz*sens*.002])}}
    if(!L.length&&!LP.length)return null;if(LP.length){const G=new T.Group(),n=LP.length,a=new T.InstancedMesh(MOD['lampadaire-paris'],mMod,n),b=new T.InstancedMesh(gFl,mFl,n),t=new T.InstancedMesh(gGl,mTe,n*2);a.castShadow=true;
      LP.forEach(([x,z,r],q)=>{const y=sol(x,z);Q4.setFromAxisAngle(AY,r);M4.compose(v3.set(x,y,z),Q4,s3.set(1,1,1));a.setMatrixAt(q,M4);M4.makeTranslation(x,y+.0004,z);b.setMatrixAt(q,M4);for(const e of[0,1]){const d=e?.00052:-.00052;M4.compose(v3.set(x+Math.cos(r)*d,y+.0039,z-Math.sin(r)*d),Q4,s3.set(1,1,1));t.setMatrixAt(q*2+e,M4)}});
      for(const m of[a,b,t]){m.computeBoundingSphere();G.add(m)}b.renderOrder=5;G.userData.pieds=LP.map(([x,z,r])=>[x,sol(x,z),z,r]);G.userData.nuit=[b,t];if(!L.length)return G;const H=lampesRegle(L,FI);H.add(G);H.userData.nuit.push(b,t);H.userData.pieds=[...H.userData.pieds,...G.userData.pieds];return H}
    return lampesRegle(L,FI)}
  function lampesRegle(L,FI){const G=new T.Group(),a=new T.InstancedMesh(MOD['lampadaire'],mMod,L.length),b=new T.InstancedMesh(gFl,mFl,L.length),t=new T.InstancedMesh(gTe,mTe,L.length);a.castShadow=true;L.forEach((p,q)=>{Q4.setFromAxisAngle(AY,p[3]);M4.compose(v3.set(p[0],p[1],p[2]),Q4,s3.set(1,1,1));a.setMatrixAt(q,M4);M4.makeTranslation(p[4],p[1]+.0004,p[5]);b.setMatrixAt(q,M4);M4.compose(v3.set(p[4],p[1]+.00772,p[5]),Q4,s3.set(1,1,1));t.setMatrixAt(q,M4)});G.userData.pieds=L;a.instanceMatrix.needsUpdate=true;for(const m of[a,b,t]){m.computeBoundingSphere();G.add(m)}b.renderOrder=5;G.userData.nuit=[b,t];const fi=BO.fils(FI);if(fi)G.add(fi);return G}
  // ---------- circulation (circulation.js) : distances de sécurité, carrefours, véhicules garés évités
  // ---------- panneaux, feux et plots, placés par règle (signalisation.js)
  // la signalisation relevée sur des photos libres ; sans le fichier, aucun panneau (rien n'est inventé)
  let releve=null;try{releve=await (await fetch(base+'signalisation.json')).json()}catch(e){console.warn('signalisation',e)}
  if(releve)try{releve.passages=(await (await fetch(base+'passages.json')).json()).passages}catch(e){console.warn('passages',e)}
  if(releve)try{releve.lignes=(await (await fetch(base+'lignes.json')).json()).traits}catch(e){console.warn('lignes',e)}
  if(releve)try{releve.places=(await (await fetch(base+'stationnement.json')).json()).places}catch(e){console.warn('stationnement',e)} // places relevées sur la photo (stationnement_reel.py)
  /* le marquage au sol est calculé dans signalisation.js (KwFX_ROUTIER.reseau, 26 déc. 2026) ; l'ancien comblement des trous de la photo (MARQ) est retiré */
  const MARQ={actif:false};
  const SIG=creerSignalisation({sc,air,U,sol,RU,chaussee,cache:vide,toitEn,DX,DZ,LX,LZ,X0,Z0,releve});
  // arrêts de bus à leur place (GTFS Citalis, arrets.js) ; dans une zone de Voirie péi, ce sont les arrêts relevés qui restent
  const ARB=await creerArrets({sc,sol,chaussee,toitEn,cache:(x,z)=>cache(x,z)||vide(x,z),base}).catch(e=>{console.warn('arrets',e);return null});
  const EAU0=creerEauRoute({sc,sol,RU,U,chaussee}),MOUIL=new URLSearchParams(location.search).get('mouille')!=='0';
  const EAU={...(EAU0||{}),pluie(f){if(EAU0)EAU0.pluie(f);U.uMou.value=MOUIL?f:0}}; // flaques (eau-route.js) et chaussée mouillée // l'eau sur la chaussée par forte pluie (eau-route.js)
  const CI=creerCirculation({sc,MOD,mMod,RU,sol,petit,arret:BO.gare,temps:()=>U.uT.value}),AUT=CI.AUT;
  // ---------- dalles : ce qui existe autour du joueur
  const aDalle=new Set(V.dalles),DAL=[];const RB=petit?2.0:tablette?2.7:3.4,RA=petit?1.0:tablette?1.5:2.0,RJ=petit?.18:tablette?.3:.4,RC=petit?.22:tablette?.35:.5,RG=petit?.3:.55,RD=petit?.2:.38,RR=.80,RL=petit?.4:.62,RT=petit?1.3:2.0;
  for(let j=0;j<DZ;j++)for(let i=0;i<DX;i++){const k=j*DX+i,mer=(()=>{for(let b=0;b<=128;b+=4)for(let a=0;a<=128;a+=4)if(MER[(j*128+b)*VX+i*128+a]>0)return false;return true})(),bord=(()=>{for(let b=0;b<=128;b+=2)for(let a=0;a<=128;a+=2)if(MER[(j*128+b)*VX+i*128+a]<255)return true;return false})();DAL.push({k,i,j,mer,bord,x:X0+i*LX,z:Z0+j*LZ,pas:0,sol:null})}
  const repU=(m,d)=>{m.map=ensemble.clone();m.map.repeat.set(1/DX,1/DZ);m.map.offset.set(d.i/DX,d.j/DZ);m.map.needsUpdate=true};
  progres(.84,'Ville');
  // une seule texture d'ensemble pour toutes les dalles lointaines : le décalage est dans les coordonnées
  const mE=mSol(ensemble,false),mEt=mSol(ensemble,true);
  function geoS(d,pas){const G=geoSol(d.i,d.j,pas);if(pas!==1){}return G}
  const versEns=(G,d)=>{const u=G.attributes.uv,w=new Float32Array(u.count*2);for(let q=0;q<u.count;q++){w[q*2]=(d.i+u.getX(q))/DX;w[q*2+1]=(d.j+u.getY(q))/DZ}G.userData.pr=u;G.userData.en=new T.BufferAttribute(w,2)};
  function poserSol(d,pas){const G=geoS(d,pas);versEns(G,d);if(!d.sol){d.sol=new T.Mesh(G,d.bord?mEt:mE);d.sol.position.set(d.x,0,d.z);d.sol.receiveShadow=true;d.sol.renderOrder=d.bord?-1:0;sc.add(d.sol)}else{d.sol.geometry.dispose();d.sol.geometry=G}d.pas=pas;habiller(d)}
  function habiller(d){const G=d.sol.geometry,p=d.tex&&d.tex.pret;G.setAttribute('uv',p?G.userData.pr:G.userData.en);d.sol.material=p?d.mat:(d.bord?mEt:mE)}
  for(const d of DAL)if(!d.mer)poserSol(d,4);
  // là où la jonction passe sur une rue du jeu, elle est en bitume et non en photo aérienne
  const surRue=(x,z)=>{const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;for(const r of RU[jj*DX+ii]){if(r.t>=6)continue;for(let k=1;k<r.X.length;k++){const ax=r.X[k-1],az=r.Z[k-1],dx=r.X[k]-ax,dz=r.Z[k]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(ax+dx*t-x,az+dz*t-z)<r.w/2)return true}}}return false};
  const mBit=air(new T.MeshLambertMaterial({color:new T.Color().setRGB(.085,.086,.09),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),'jonction');
  if(routes)for(const l of routes.villes){const P=routes.jonction(l,solJeu,routes.S),par=new Map(),bit=[];
    for(let q=0;q<P.length;q+=3){const k=[0,1,2].map(i=>l.km(P[q+i][0],P[q+i][1],P[q+i][2]));if(surRue((k[0][0]+k[1][0]+k[2][0])/3,(k[0][2]+k[1][2]+k[2][2])/3)){bit.push(...k);continue}const i=clamp(Math.floor(((k[0][0]+k[1][0]+k[2][0])/3-X0)/LX),0,DX-1),j=clamp(Math.floor(((k[0][2]+k[1][2]+k[2][2])/3-Z0)/LZ),0,DZ-1),c=i+'_'+j;if(!par.has(c))par.set(c,{i,j,p:[]});par.get(c).p.push(...k)}
    if(bit.length){const G=new T.BufferGeometry(),ox=bit[0][0],oz=bit[0][2];G.setAttribute('position',new T.Float32BufferAttribute(bit.flatMap(q=>[q[0]-ox,q[1],q[2]-oz]),3));G.setAttribute('normal',new T.Float32BufferAttribute(bit.flatMap(()=>[0,1,0]),3));
      const m=new T.Mesh(G,mBit);m.name='jonction';m.position.set(ox,0,oz);m.receiveShadow=true;sc.add(m)}
    for(const [c,{i,j,p}]of par){const G=new T.BufferGeometry(),ox=X0+i*LX,oz=Z0+j*LZ,pos=new Float32Array(p.length*3),uv=new Float32Array(p.length*2),en=new Float32Array(p.length*2),nor=new Float32Array(p.length*3);
      p.forEach((q,n)=>{pos[n*3]=q[0]-ox;pos[n*3+1]=q[1];pos[n*3+2]=q[2]-oz;nor[n*3+1]=1;uv[n*2]=(q[0]-ox)/LX;uv[n*2+1]=(q[2]-oz)/LZ;en[n*2]=(q[0]-X0)/(DX*LX);en[n*2+1]=(q[2]-Z0)/(DZ*LZ)});
      G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(nor,3));G.setAttribute('aA',new T.BufferAttribute(new Float32Array(p.length).fill(1),1));G.setAttribute('uv',new T.BufferAttribute(en,2));
      const mat=mSol(ensemble,false,'jonction');mat.side=T.DoubleSide;mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2;
      const m=new T.Mesh(G,mat);m.name='jonction';m.position.set(ox,0,oz);m.receiveShadow=true;sc.add(m);
      if(aDalle.has(c)){const t=tx(base+'sol/'+c+'.webp',()=>{G.setAttribute('uv',new T.BufferAttribute(uv,2));const n=mSol(t,false,'jonction');n.side=T.DoubleSide;n.polygonOffset=true;n.polygonOffsetFactor=-1;n.polygonOffsetUnits=-2;m.material=n})}}}
  const dist=(d,x,z)=>Math.hypot(clamp(x,d.x,d.x+LX)-x,clamp(z,d.z,d.z+LZ)-z);
  let enVol=0,TRAVAIL=null,FIN=Infinity;const tard=()=>performance.now()>FIN;const RX=petit?.55:1.0;
  function dalles(x,z,y,budget,ex=x,ez=z,kx=ex,kz=ez){ // x,z : point visé devant le joueur (chargement) ; ex,ez : le joueur lui-même (versions détaillées) ; kx,kz : centre des murs en volume
    // au plus une construction lourde par image
    SIG.maj();KIT.voir(kx,kz,y);
    JE.voir(ex,ez,y);for(const o of MONUM){const q=o.userData.loin;if(q&&!o.userData.pres){let lx=o.position.x-ex,lz=o.position.z-ez;if(o.userData.axe){const a=o.rotation.y,vx=Math.sin(a)*-o.userData.axe,vz=Math.cos(a)*-o.userData.axe,t=clamp(-(lx*vx+lz*vz)/(vx*vx+vz*vz),0,1);lx+=vx*t;lz+=vz*t}const l=Math.hypot(lx,lz,y)>(petit?.16:.25);q.visible=l;o.visible=!l}} // modèle léger de loin
    let meilleur=null,mp=1e9;const essai=(p,f)=>{if(p<mp){mp=p;meilleur=f}};
    for(const d of DAL){const D=Math.min(dist(d,x,z),dist(d,ex,ez)),h=Math.hypot(D,Math.max(0,y-.1)*.7);if(!d.mer){const pas=h<.45?1:h<1.6?2:4;if(pas!==d.pas&&(pas<d.pas||D>.6||pas===4))essai(h+(pas<d.pas?0:3),()=>poserSol(d,pas));
        if(aDalle.has(d.i+'_'+d.j)){if(h<RX&&!d.tex&&enVol<2){enVol++;const t=tx(base+'sol/'+d.i+'_'+d.j+'.webp',()=>{enVol--;if(d.tex===t){t.pret=true;d.mat=mSol(t,d.bord);habiller(d)}});d.tex=t}else if(h>RX+.5&&d.tex&&d.tex.pret){const t=d.tex,m=d.mat;d.tex=null;d.mat=null;habiller(d);t.dispose();m.dispose()}}}
      if(BAT[d.k].length){if(h<RB&&!d.bat)essai(h+.05,()=>{const m=new T.Mesh(geoBat(d.k),mBat);m.scale.setScalar(CM5);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;sc.add(m);d.bat=m;const g=geoPont(d.k);if(g){d.pont=new T.Mesh(g,mPont);d.pont.position.set(d.x,0,d.z);d.pont.castShadow=d.pont.receiveShadow=true;sc.add(d.pont)}});else if(h>RB+.8&&d.bat){sc.remove(d.bat);d.bat.geometry.dispose();d.bat=null;if(d.pont){sc.remove(d.pont);d.pont.geometry.dispose();d.pont=null}}}
      if(BAT[d.k].length){if(h<RD&&d.det===undefined)essai(h+.06,()=>{const g=geoBat(d.k,true);if(!g){d.det=null;return}const m=new T.Mesh(g,mBat);m.scale.setScalar(CM5);m.position.set(d.x,0,d.z);m.castShadow=m.receiveShadow=true;sc.add(m);d.det=m});else if(h>RD+.25&&d.det!==undefined){if(d.det){sc.remove(d.det);d.det.geometry.dispose()}d.det=undefined}}
      if(RU[d.k].length){if(h<RR&&!d.rue)essai(h+.02,()=>{TRAVAIL={g:geoRue(d.k),fin:G=>{const m=new T.Mesh(G,mRue);m.position.set(d.x,0,d.z);m.receiveShadow=true;m.renderOrder=2;sc.add(m);d.rue=m}}});else if(h>RR+.5&&d.rue){sc.remove(d.rue);d.rue.geometry.dispose();d.rue=null}
        if(h<RL&&d.lam===undefined)essai(h+.3,()=>{d.lam=lampes(d.k);if(d.lam)sc.add(d.lam)});else if(h>RL+.5&&d.lam!==undefined){if(d.lam)sc.remove(d.lam);d.lam=undefined}
        if(h<RL&&d.sig===undefined)essai(h+.32,()=>{d.sig=SIG.creer(d.k);if(d.sig)sc.add(d.sig)});else if(h>RL+.5&&d.sig!==undefined){if(d.sig){sc.remove(d.sig);SIG.oter(d.sig)}d.sig=undefined}}
      if(FL.nA(d.k)){if(h<RA&&!d.arb)essai(h+.12,()=>{d.arb=FL.loin(d.k)||1});else if(h>RA+.4&&d.arb){if(d.arb!==1)FL.ranger(d.arb);d.arb=null}if(d.arb&&d.arb!==1)d.arb.castShadow=h<.26}
      if(BO.nC(d.k)){if(h<RC&&!d.clo)essai(h+.08,()=>{TRAVAIL={g:BO.murs(d.k,tard),fin:m=>{if(m)sc.add(m);d.clo=m||1}}});else if(h>RC+.3&&d.clo){if(d.clo!==1){sc.remove(d.clo);d.clo.geometry.dispose()}d.clo=null}if(d.clo&&d.clo!==1)d.clo.castShadow=h<.12}
      if(BO.nV(d.k)){if(h<RG&&!d.gar)essai(h+.09,()=>{TRAVAIL={g:BO.autos(d.k,tard),fin:m=>{d.gar=m;sc.add(m)}}});else if(h>RG+.3&&d.gar){sc.remove(d.gar);d.gar.dispose();d.gar=null}if(d.gar){d.gar.castShadow=h<.1;}}
      if(FL.nJ(d.k)){if(h<RJ&&!d.jar)essai(h+.10,()=>{d.jar=FL.jardin(d.k)||1});else if(h>RJ+.25&&d.jar){if(d.jar!==1)FL.ranger(d.jar);d.jar=null}if(d.jar&&d.jar!==1)d.jar.castShadow=h<.1}
      const nu=U.uNuit.value>.05;if(d.lam)d.lam.userData.nuit.forEach(m=>m.visible=nu)}
    if(!TRAVAIL&&meilleur)meilleur();if(TRAVAIL){ // les rues et les murs se fabriquent par tranches de quelques millisecondes (budget), pour ne pas figer l'image
      FIN=budget?performance.now()+budget:Infinity;const r=TRAVAIL.g.next();if(r.done){TRAVAIL.fin(r.value);TRAVAIL=null}return true}return !!meilleur}
  // refaire quelques dalles : ce qui y est posé (bâtiments, murs, arbres, lampadaires, voitures) est ôté, puis revient au fil des images
  function rafraichir(t){KIT.revoir();for(const d of DAL){if(!t(d))continue;const o=(k,v)=>{const m=d[k];if(m&&m!==1){sc.remove(m);m.geometry.dispose()}d[k]=v};
      o('bat',null);o('pont',null);o('det',undefined);o('clo',null);if(d.lam!==undefined){if(d.lam)sc.remove(d.lam);d.lam=undefined}if(d.sig!==undefined){if(d.sig){sc.remove(d.sig);SIG.oter(d.sig)}d.sig=undefined}for(const k of['arb','jar']){if(d[k]&&d[k]!==1)FL.ranger(d[k]);d[k]=null}if(d.gar){sc.remove(d.gar);d.gar.dispose();d.gar=null}}}
  // rue la plus proche
  function rue(x,z,max=.03){let m=max,n=0;const i=Math.floor((x-X0)/LX),j=Math.floor((z-Z0)/LZ);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=DX||jj>=DZ)continue;for(const r of RU[jj*DX+ii]){if(!r.nom)continue;for(let k=1;k<r.X.length;k++){const ax=r.X[k-1],az=r.Z[k-1],dx=r.X[k]-ax,dz=r.Z[k]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<m){m=d;n=r.nom}}}}return n?V.noms[n]:''}
  return{interne:{KIT,SOLS,PAS,FM,JE,MONUM,RU,RAMPES,RH,solNu,solDecor:sol,cache,toitVu,RACC,PLAT,PROF,MARQ,bordsRue,BAT,GR,BO,CI,FL,DAL,X0,Z0,LX,LZ,DX,DZ,lampes,SIG,ARB},eau:EAU,V,U,sol:solMarche,toitEn,bute:(x,z)=>buteBassin(x,z)||!(gare&&gare.efface(x,z))&&(FAC.bute(x,z)||SIG.bute(x,z)||!!ARB&&ARB.bute(x,z)||BO.bute(x,z))||buteFM(x,z)||buteJE(x,z)||buteCV(x,z)||BV.bute(x,z)||!!tele&&tele.bute(x,z)||!!gare&&gare.bute(x,z),maison:BV,interieur:BVI,rue,dalles,rafraichir,circuler:CI.circuler,voitures:AUT,garees:BO.garees,genantes:()=>CI.genantes(BO.garees,DX*DZ),arbresProches:(x,z,h)=>{for(const o of MONUM){const u=o.userData;if(u.pres){const l=Math.hypot(o.position.x-x,o.position.z-z,h)>u.pres*(petit?.7:1);u.loin.visible=l;o.visible=!l}} // petites sculptures : distance au joueur, et non 120 m devant lui comme les dalles
    FL.proches(x,z,h);BO.autosProches(x,z,DAL)},terreA,ensemble,cadre:C,MONU,outils:{U,air,paquet,sols:SOLP},dans:(x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1,
    eclairer(ren,dir,couleur,nu){if(!BVL)BVL=eclairer(T,ren,BVI,MOD['boisvilliers'],BVP);BVL.soleil(dir,couleur,nu);return BVL},
    nuit(n){BVI.nuit(n);U.uNuit.value=n;mFl.opacity=n*.55;mTe.opacity=n},
    etat:()=>({bat:DAL.filter(d=>d.bat).length,rues:DAL.filter(d=>d.rue).length,photo:DAL.filter(d=>d.tex&&d.tex.pret).length,flore:FL.etat(),somm:DAL.reduce((a,d)=>a+(d.bat?d.bat.geometry.userData.n:0),0),autos:AUT.filter(a=>a.r).length})};
}
