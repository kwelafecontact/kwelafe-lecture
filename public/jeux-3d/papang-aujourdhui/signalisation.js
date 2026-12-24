// Signalisation de Saint-Denis (24 décembre 2026) : feux aux grands carrefours, stop, cédez le passage, sens interdit, passage piéton
// et plots réfléchissants sur la ligne blanche. Tout est PLACÉ PAR RÈGLE d'après les rues de la BD TOPO : ce n'est pas un relevé, les vrais
// emplacements peuvent être différents, et l'écran le dit dans les crédits. Longueurs en km.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
export const CYCLE=40; // secondes : 17 de vert, 3 d'orange, pour chacun des deux axes à son tour
export function etatFeu(F,t){const s=(t+F.off)%CYCLE,axe=s<CYCLE/2?0:1;if(F.ph!==axe)return 'rouge';return s%(CYCLE/2)<CYCLE/2-3?'vert':'orange'}

export function creerSignalisation({sc,air,U,sol,RU,chaussee,cache=null,toitEn,DX,DZ,LX,LZ,X0,Z0}){
  const par=Array.from({length:DX*DZ},()=>({mats:[],feux:[],stop:[],cedez:[],interdit:[],pieton:[],lignes:[]}));
  const dalle=(x,z)=>{const i=clamp(Math.floor((x-X0)/LX),0,DX-1),j=clamp(Math.floor((z-Z0)/LZ),0,DZ-1);return par[j*DX+i]};
  const COMPTE={carrefours:0,feux:0,stop:0,cedez:0,interdit:0,pieton:0};
  // ---------- les carrefours : les bouts de rue qui se touchent
  const NOE=new Map(),bras=(r,b)=>{const n=r.X.length-1,e=b?n:0,vise=Math.min(.012,r.L);let i=b?n:0;while(i>0&&i<=n){i+=b?-1:1;if(i<0||i>n){i=b?0:n;break}if(Math.abs(r.S[i]-r.S[e])>=vise)break}i=clamp(i,0,n);const dx=r.X[i]-r.X[e],dz=r.Z[i]-r.Z[e],l=Math.hypot(dx,dz)||1;
    return{r,b,x:r.X[e],z:r.Z[e],dx:dx/l,dz:dz/l,arrive:(r.f&3)!==(b?2:1),part:(r.f&3)!==(b?1:2)}};
  for(const L of RU)for(const r of L){if(r.pos!==0||r.t>4||r.im>5||r.w<.0036||(!r.nom&&r.t<3))continue;for(const b of[0,1]){const a=bras(r,b),c=Math.round(a.x*2e4)+','+Math.round(a.z*2e4);let q=NOE.get(c);if(!q)NOE.set(c,q=[]);q.push(a)}}
  // un bord libre à droite de celui qui arrive : ni sur une chaussée, ni dans une maison, ni sous un relevé qui a déjà ses panneaux
  function poser(a,recul){const r=a.r;if(r.L<recul+.001)recul=r.L*.6;let s=a.b?r.L-recul:recul,i=1;while(i<r.S.length-1&&r.S[i]<s)i++;const f=clamp((s-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),0,1),x=r.X[i-1]+(r.X[i]-r.X[i-1])*f,z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f;
    const tx=a.b?r.X[i]-r.X[i-1]:r.X[i-1]-r.X[i],tz=a.b?r.Z[i]-r.Z[i-1]:r.Z[i-1]-r.Z[i],l=Math.hypot(tx,tz)||1,dx=tx/l,dz=tz/l;
    for(const g of[0,.0006,.0013,.0022,.0032]){const o=r.w/2+.0006+g,px=x-dz*o,pz=z+dx*o;if(!chaussee(px,pz,-.2)&&!(toitEn(px,pz)>0)&&!(cache&&cache(px,pz)))return{x:px,z:pz,a:Math.atan2(-dx,-dz),sx:x,sz:z,dx,dz,w:r.w}}return null}
  const POSES={interdit:[],pieton:[],stop:[],cedez:[]},loinDe=(k,p,d)=>{if(POSES[k].some(o=>Math.hypot(o.x-p.x,o.z-p.z)<d))return false;POSES[k].push(p);return true}; // pas deux fois le même panneau côte à côte
  const FEUX=[],grands=[];
  for(const q of NOE.values()){if(q.length<3)continue;const maj=q.filter(a=>a.r.im<=3&&a.r.t<=3);if(maj.length>=3&&maj.some(a=>a.r.w>=.0065))grands.push(q)}
  grands.sort((a,b)=>b.length-a.length||Math.max(...b.map(k=>k.r.w))-Math.max(...a.map(k=>k.r.w)));
  const pris=[];
  for(const q of grands){const x=q[0].x,z=q[0].z;if(pris.some(p=>Math.hypot(p[0]-x,p[1]-z)<.06))continue;const ref=q.filter(a=>a.r.im<=3).sort((a,b)=>b.r.w-a.r.w)[0],off=hash(x,z)*CYCLE,large=Math.max(...q.map(a=>a.r.w));let n=0;
    for(const a of q){if(!a.arrive||a.r.t>3)continue;const zebra=(a.r.f>>(3+a.b)&1)&&(a.r.f&4)&&a.r.t===0,recul=zebra?.0093:Math.min(large/2+.003,.012),p=poser(a,recul);if(!p)continue;const ph=Math.abs(a.dx*ref.dx+a.dz*ref.dz)>.7?0:1,F={...p,off,ph,recul};FEUX.push(F);dalle(p.x,p.z).feux.push(F);dalle(p.x,p.z).lignes.push(F);(a.r.feu||(a.r.feu=[]))[a.b]=F;n++}
    if(n){pris.push([x,z]);COMPTE.carrefours++;COMPTE.feux+=n}}
  for(const q of NOE.values()){if(q.length<3)continue;const x=q[0].x,z=q[0].z,feux=pris.some(p=>Math.hypot(p[0]-x,p[1]-z)<.04),maj=q.filter(a=>a.r.im<=3).length,large=Math.max(...q.map(a=>a.r.w));
    for(const a of q){const recul=Math.min(large/2+.0025,.011);
      // on n'entre pas : la rue ne part pas d'ici
      if(!a.part&&a.arrive&&(a.r.f&3)){
        // pas sur un rond-point ni sur une rue à sens unique qui continue tout droit : seulement à l'entrée d'une rue prise à contresens
        const suite=q.some(o=>o!==a&&(o.r.f&3)&&o.dx*a.dx+o.dz*a.dz<-.7);if(!suite&&a.r.nom&&a.r.L>.025){const p=poser(a,recul);if(p&&loinDe('interdit',p,.03)){p.a+=Math.PI;dalle(p.x,p.z).interdit.push(p);COMPTE.interdit++}}continue}
      if(feux||!a.arrive||maj<2||a.r.im<4)continue;const k=a.r.im>=5?'stop':'cedez',p=poser(a,recul);if(!p||!loinDe(k,p,.012))continue;dalle(p.x,p.z)[k].push(p);COMPTE[k]++}}
  // passages piétons peints (rues principales, près d'un bout) : leur panneau
  for(const L of RU)for(const r of L){if(r.pos!==0||!((r.f&4)&&r.im<=4&&r.t===0&&r.w>=.005)||r.L<.02)continue;for(const b of[0,1]){if(!(r.f>>(3+b)&1)||r.feu&&r.feu[b])continue;const a=bras(r,b);if(!a.arrive)continue;const p=poser(a,.0095);if(p&&loinDe('pieton',p,.02)){dalle(p.x,p.z).pieton.push(p);COMPTE.pieton++}}}
  // ---------- les plots : dans les vides de la ligne blanche, là où elle est peinte (mêmes règles que la chaussée dans ville.js)
  function plots(k){const L=[];for(const r of RU[k]){if(r.pos!==0||r.t>3)continue;const hw=r.w*500,sg=(r.t<=3&&r.im<=4?1:0)*((r.f&3)===0&&r.t===0?1:0)+(r.t>=1?2:0),axe=sg%2===1&&hw>2.4,large=sg>1&&hw>4.5;if(!axe&&!large)continue;
      const pas=large?13:8,dec=large?4.5:2.2,t0=r.f>>3&1,t1=r.f>>4&1;let i=1;for(let s=dec;s<r.L*1000;s+=pas){const u=s/1000,loin=Math.min(t0?s:99,t1?r.L*1000-s:99);if(loin<9)continue;while(i<r.S.length-1&&r.S[i]<u)i++;const f=(u-r.S[i-1])/Math.max(1e-7,r.S[i]-r.S[i-1]),x=r.X[i-1]+(r.X[i]-r.X[i-1])*f,z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f;if(cache&&cache(x,z))continue;
        // la hauteur de la chaussée dessinée : droite entre deux points tous les 4 m, ou le sol là où il la dépasse
        const l=r.S[i]-r.S[i-1],n=Math.max(1,Math.ceil(l/.004)),j=Math.min(n-1,Math.floor(f*n)),g=f*n-j,H=q=>sol(r.X[i-1]+(r.X[i]-r.X[i-1])*q/n,r.Z[i-1]+(r.Z[i]-r.Z[i-1])*q/n);
        L.push([x,z,Math.atan2(r.X[i]-r.X[i-1],r.Z[i]-r.Z[i-1]),Math.max(H(j)*(1-g)+H(j+1)*g,sol(x,z))+.00016])}}return L}
  // ---------- les formes
  const toile=(faire)=>{const c=document.createElement('canvas');c.width=c.height=128;faire(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const poly=(g,pts,f)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f;g.fill()};
  const rond=(g,r,f)=>{g.beginPath();g.arc(64,64,r,0,7);g.fillStyle=f;g.fill()};
  const octo=r=>Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return[64+Math.cos(a)*r,64+Math.sin(a)*r]});
  const FACES={stop:g=>{poly(g,octo(63),'#fff');poly(g,octo(58),'#c4161c');g.fillStyle='#fff';g.font='bold 38px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',64,66)},
    cedez:g=>{poly(g,[[1,10],[127,10],[64,122]],'#c4161c');poly(g,[[24,24],[104,24],[64,95]],'#fff')},
    interdit:g=>{rond(g,63,'#fff');rond(g,59,'#c4161c');g.fillStyle='#fff';g.fillRect(22,53,84,22)},
    pieton:g=>{g.fillStyle='#fff';g.fillRect(0,0,128,128);g.fillStyle='#1456a8';g.fillRect(5,5,118,118);poly(g,[[64,14],[116,108],[12,108]],'#fff');g.strokeStyle='#111';g.lineWidth=7;g.lineCap='round';g.beginPath();g.arc(68,48,4,0,7);g.moveTo(66,58);g.lineTo(60,78);g.moveTo(60,78);g.lineTo(50,100);g.moveTo(60,78);g.lineTo(74,90);g.lineTo(76,101);g.moveTo(65,62);g.lineTo(51,73);g.moveTo(65,63);g.lineTo(80,73);g.stroke();g.fillStyle='#111';for(const x of[28,48,68,88])g.fillRect(x,104,11,4)}};
  const gris=air(new T.MeshLambertMaterial({color:0x8b8f93}),'sigg'),noir=air(new T.MeshLambertMaterial({color:0x17181a}),'sign'),blanc=air(new T.MeshLambertMaterial({color:0xd8d8d2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-10}),'sigb',{}, {emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.25;'});
  const M={};for(const k in FACES){const t=toile(FACES[k]);M[k]=air(new T.MeshLambertMaterial({map:t,alphaTest:.5}),'sig-'+k,{}, {emis:'totalEmissiveRadiance+=diffuseColor.rgb*uNuit*.55;'})} // film réfléchissant : lisible la nuit
  const face=new T.PlaneGeometry(.0007,.0007).translate(0,.0026,.00004),dos=new T.PlaneGeometry(.0006,.0006).rotateY(Math.PI).translate(0,.0026,-.00002);
  const poteau=new T.CylinderGeometry(.000032,.000032,.0026,6).translate(0,.0013,0),mat=new T.CylinderGeometry(.000055,.00007,.0033,8).translate(0,.00165,0);
  const boitier=mergeGeometries([new T.BoxGeometry(.0003,.00088,.00024).translate(0,.0033,0),...[.29,0,-.29].map(y=>new T.BoxGeometry(.00022,.000025,.00011).translate(0,.0033+y*.001+.00012,.00015))]);
  const feu=new T.CircleGeometry(.000095,12).translate(0,0,.000123),mFeu=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const plot=new T.BoxGeometry(.00014,.00005,.00012),mPlot=air(new T.MeshLambertMaterial({color:0xe8e4d2}),'plot',{}, {emis:'totalEmissiveRadiance+=vec3(1.,.78,.34)*uNuit*1.3;'});
  mPlot.polygonOffset=true;mPlot.polygonOffsetFactor=-10;mPlot.polygonOffsetUnits=-16; // la chaussée est tirée vers l'œil : les plots doivent l'être davantage
  // la nuit, leur éclat renvoie la lumière des phares : un point qui reste visible de loin, jusqu'à 160 m
  const mEclat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uNuit:U.uNuit},vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform float uNuit;varying float vA;void main(){vec4 c=modelViewMatrix*vec4(position,1.);float d=-c.z;gl_Position=projectionMatrix*vec4(c.xyz*.55,1.);vA=uNuit*(1.-smoothstep(.07,.16,d));gl_PointSize=clamp(.2/max(d,.001),5.,9.);\n#include <logdepthbuf_vertex>\n}',fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying float vA;void main(){\n#include <logdepthbuf_fragment>\nfloat r=length(gl_PointCoord-.5)*2.;if(r>1.||vA<.01)discard;gl_FragColor=vec4(vec3(1.,.66,.14)*min(1.,1.6-1.4*r)*vA,1.);}'});
  const trait=new T.PlaneGeometry(1,.0005).rotateX(-Math.PI/2);
  const M4=new T.Matrix4(),Q=new T.Quaternion(),AY=new T.Vector3(0,1,0),v3=new T.Vector3(),s3=new T.Vector3(1,1,1),kc=new T.Color(),vivants=new Set();
  function inst(G,geo,m,L,faire){if(!L.length)return null;const o=new T.InstancedMesh(geo,m,L.length);L.forEach((p,i)=>{faire(p,i);o.setMatrixAt(i,M4)});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();G.add(o);return o}
  const debout=p=>M4.compose(v3.set(p.x,sol(p.x,p.z),p.z),Q.setFromAxisAngle(AY,p.a),s3);
  const COUL={rouge:[1,.04,.02],orange:[1,.45,0],vert:[0,.9,.35]},ETEINT=[[.09,.012,.01],[.09,.05,0],[0,.07,.03]];
  function creer(k){const D=par[k],PL=plots(k),n=D.feux.length+D.stop.length+D.cedez.length+D.interdit.length+D.pieton.length+PL.length;if(!n)return null;const G=new T.Group();G.name='signalisation';
    for(const c of['stop','cedez','interdit','pieton']){inst(G,face,M[c],D[c],debout);inst(G,dos,gris,D[c],debout)}
    inst(G,poteau,gris,[].concat(D.stop,D.cedez,D.interdit,D.pieton),debout);
    inst(G,mat,gris,D.feux,debout);inst(G,boitier,noir,D.feux,debout);
    if(D.feux.length){const o=inst(G,feu,mFeu,D.feux.flatMap(F=>[0,1,2].map(i=>({F,i}))),({F,i})=>{M4.compose(v3.set(F.x,sol(F.x,F.z)+.0033+[.00029,0,-.00029][i],F.z),Q.setFromAxisAngle(AY,F.a),s3)});for(let i=0;i<D.feux.length*3;i++)o.setColorAt(i,kc.setRGB(...ETEINT[i%3]));G.userData.feux={o,L:D.feux,vu:''}}
    // la ligne d'arrêt, sur la moitié de la chaussée de ceux qui arrivent
    inst(G,trait,blanc,D.lignes,F=>{const a=Math.atan2(F.dx,F.dz),deux=Math.min(F.w,.012)/2,cx=F.sx-F.dz*deux/2,cz=F.sz+F.dx*deux/2;M4.compose(v3.set(cx,sol(cx,cz)+.00019,cz),Q.setFromAxisAngle(AY,a),new T.Vector3(deux*.9,1,1))});
    inst(G,plot,mPlot,PL,p=>M4.compose(v3.set(p[0],p[3]+.000022,p[1]),Q.setFromAxisAngle(AY,p[2]),s3));
    if(PL.length){const ox=PL[0][0],oz=PL[0][1],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(PL.flatMap(p=>[p[0]-ox,p[3]+.00007,p[1]-oz]),3));g.computeBoundingSphere();const o=new T.Points(g,mEclat);o.position.set(ox,0,oz);o.renderOrder=3;G.add(o)}
    G.userData.plots=PL.length;vivants.add(G);return G}
  function oter(G){vivants.delete(G);G.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isPoints)o.geometry.dispose()})}
  function maj(){const t=U.uT.value;for(const G of vivants){const f=G.userData.feux;if(!f)continue;const E=f.L.map(F=>etatFeu(F,t)),cle=E.join();if(cle===f.vu)continue;f.vu=cle;E.forEach((e,j)=>{const allume=e==='rouge'?0:e==='orange'?1:2;for(let i=0;i<3;i++)f.o.setColorAt(j*3+i,kc.setRGB(...(i===allume?COUL[e]:ETEINT[i])))});f.o.instanceColor.needsUpdate=true}}
  // les mâts arrêtent les véhicules et le marcheur
  const mats=k=>{const D=par[k];return[].concat(D.feux,D.stop,D.cedez,D.interdit,D.pieton)};
  function bute(x,z){for(const p of mats(clamp(Math.floor((z-Z0)/LZ),0,DZ-1)*DX+clamp(Math.floor((x-X0)/LX),0,DX-1)))if(Math.hypot(p.x-x,p.z-z)<.00028)return true;return false}
  return{creer,oter,maj,mats,bute,plots,compte:COMPTE,feux:FEUX,par};
}
