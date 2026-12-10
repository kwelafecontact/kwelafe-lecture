import * as T from './lib/kwworld-marcheur/three-kw.js';
import {reglesDecor,reglesHerbe} from './decor-regles.js';
import {creerOmbres} from './ombres.js';
// Décor vivant du monde de « Paille-en-queue » (8 déc. 2026) : cocotiers, bananiers, flamboyants, herbes qui bougent au vent,
// papillons le jour et chauves-souris au crépuscule, tout autour de l'oiseau. Sans canne à sucre, sans kaz.
// Les nuages et les autres oiseaux existent déjà (vivant.js, faune.js). Les règles « où pousse quoi » sont dans decor-regles.js.
// Tout est instancié (6 appels de dessin en tout) et reconstruit seulement quand l'oiseau a bougé.
export function creerDecor({scene,host,W,H,KM,land,solKm,couleurSol,small,E,exclu,phase,camera}){
 // ---------- outils de géométrie ----------
 const fusion=parts=>{const pos=[],nor=[],col=[];for(const [g0,hex,mx] of parts){const g=g0.index?g0.toNonIndexed():g0;g.applyMatrix4(mx);g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(hex);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));return G;};
 const M=(x,y,z,sx=1,sy=1,sz=1,ry=0,rz=0)=>{const m=new T.Matrix4();m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,rz)),new T.Vector3(sx,sy,sz));return m;};
 const cyl=(h,r0,r1,hex,x,y,z,rz=0)=>[new T.CylinderGeometry(r1,r0,h,5),hex,M(x,y,z,1,1,1,0,rz)];
 const boule=(rad,x,y,z,sx,sy,sz,hex)=>[new T.IcosahedronGeometry(rad,1),hex,M(x,y,z,sx,sy,sz)];
 // triangles à plat (ailes, brins d'herbe) : liste de [[x,y,z]x3] avec une couleur par sommet
 const plat=(tris,couleurs)=>{const pos=[],nor=[],col=[];tris.forEach((t,i)=>{t.forEach((p,k)=>{pos.push(p[0],p[1],p[2]);nor.push(0,1,0);const c=new T.Color(couleurs[i][k]);col.push(c.r,c.g,c.b);});});
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));return G;};
 const fondre=(a,b)=>{const g=new T.BufferGeometry();for(const n of ['position','normal','color']){const x=a.attributes[n].array,y=b.attributes[n].array,z=new Float32Array(x.length+y.length);z.set(x);z.set(y,x.length);g.setAttribute(n,new T.Float32BufferAttribute(z,3));}return g;};

 // ---------- arbres ----------
 const fronde=(n,ry0,long,rz,y,cx,cz,c1,c2)=>Array.from({length:n},(_,i)=>{const a=ry0+i*6.2832/n;return [new T.BoxGeometry(long,.022,.11),i%2?c1:c2,M(cx+Math.cos(a)*long*.42,y,cz+Math.sin(a)*long*.42,1,1,1,-a,rz)];});
 const GEO={
  cocotier:fusion([cyl(.3,.05,.042,'#8b7355',0,.14,0,-.05),cyl(.3,.042,.036,'#8b7355',-.03,.42,0,-.14),cyl(.3,.036,.03,'#85694c',-.09,.68,0,-.26),
   ...fronde(8,.2,.62,-.55,.94,-.17,0,'#3f9a45','#52b05a'),boule(.045,-.17,.9,.03,1,1,1,'#6b4a2b'),boule(.045,-.2,.89,-.04,1,1,1,'#7a5632')]),
  bananier:fusion([cyl(.32,.05,.035,'#86a653',0,.16,0),...fronde(6,.4,.5,.75,.34,0,0,'#58aa3a','#4b9a31'),...fronde(4,1.1,.5,-.15,.3,0,0,'#6db64a','#5aa33a'),cyl(.09,.025,.02,'#c8d24c',.07,.22,.02,.4)]),
  flamboyant:fusion([cyl(.34,.06,.045,'#6b4a38',0,.17,0),cyl(.2,.04,.03,'#6b4a38',.1,.42,0,-.5),cyl(.2,.04,.03,'#6b4a38',-.1,.42,0,.5),
   boule(.42,0,.58,0,1.35,.36,1.35,'#e04a1c'),boule(.3,.24,.5,.1,1.2,.34,1.2,'#f0672a'),boule(.28,-.26,.52,-.1,1.2,.34,1.2,'#cf3a1a'),boule(.22,0,.44,.2,1.1,.3,1.1,'#6fae48')])
 };
 // filao (arbre du littoral, introduit en 1738) : repli simple (tronc penché + panache fin) si le module Plante 3D est absent ou coupé par ?filao3d=0
 GEO.filao=fusion([cyl(.5,.04,.022,'#6b5a48',0,.25,0,-.06),boule(.17,.02,.52,0,1.2,2.3,1.2,'#4f7f4c'),boule(.13,.05,.74,0,1.1,1.8,1.1,'#5f9158'),boule(.09,.04,.9,0,1,1.5,1,'#6fa066')]);
 const HAUT={cocotier:.03,bananier:.016,flamboyant:.026,filao:.048};
 const types=Object.keys(GEO);
 const uT={value:0};
 const vent=(mat,amp,pivot)=>{mat.onBeforeCompile=sh=>{sh.uniforms.kwT=uT;sh.vertexShader='uniform float kwT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float kwS=sin(kwT*${pivot}+instanceMatrix[3].x*40.+instanceMatrix[3].z*31.)*position.y*position.y*${amp};
 transformed.x+=kwS;transformed.z+=kwS*.6;`);};};
 const matA=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});vent(matA,'.1','1.5');
 const CAPA=small?260:520,RA=small?1.5:2.5,CA=.16,PA=3;
 // chaque type = une ou plusieurs parties (géométrie + matériau) ; le filao vient de Plante 3D (KwFX flore3d) quand le module est chargé
 const PARTS={};for(const t of types)PARTS[t]=[{geom:GEO[t],mat:matA}];
 let FL3=null;
 if(typeof window!=='undefined'&&window.KwFX_FLORE3D&&!/[?&]filao3d=0\b/.test(location.search)){try{
  FL3=window.KwFX_FLORE3D.creer(null,{THREE:T,scene,qualite:2});
  // réglage allégé (q 1) ; finesse réduite sur petit écran
  const c=FL3.fabriquer('filao',{graine:5,fleurs:false,fruits:false,q:1,ramification:2,finesse:small?.8:1});
  const parts=[];let ymax=0;
  for(const k of Object.keys(c.geos)){const g=c.geos[k];if(g.vide())continue;const geom=g.geometrie(T);geom.computeBoundingBox();ymax=Math.max(ymax,geom.boundingBox.max.y);parts.push({geom,mat:FL3.materiau(g.mat,g.tex)});}
  if(parts.length&&ymax>0){
   const k=1/ymax; // hauteur 1 comme le repli : HAUT.filao donne la taille dans le monde
   for(const pt of parts){pt.geom.scale(k,k,k);const av=pt.geom.getAttribute('aVent');if(av)for(let i=0;i<av.count;i++)av.setX(i,av.getX(i)*k);pt.geom.computeBoundingBox();}
   PARTS.filao=parts;
  }else FL3=null;
 }catch(e){FL3=null;console.warn('filao de Plante 3D indisponible, repli sur le filao simple',e);}}
 const IMA={};for(const t of types){IMA[t]=PARTS[t].map(pt=>{const m=new T.InstancedMesh(pt.geom,pt.mat,CAPA);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));scene.add(m);return m;});}

 // ---------- herbes ----------
 const brins=[],cb=[];for(let i=0;i<6;i++){const a=i*1.047+.3,r=.04,x0=Math.cos(a)*r,z0=Math.sin(a)*r,tx=Math.cos(a)*.13,tz=Math.sin(a)*.13,nx=-Math.sin(a)*.05,nz=Math.cos(a)*.05,h=.7+(i%3)*.15;
  const A=[x0-nx,0,z0-nz],B=[x0+nx,0,z0+nz],C=[x0+tx,h,z0+tz];brins.push([A,B,C],[A,C,B]);cb.push(['#4f8a32','#4f8a32','#b5df6a'],['#4f8a32','#b5df6a','#4f8a32']);}
 const GH=plat(brins,cb);
 const matH=new T.MeshStandardMaterial({vertexColors:true,roughness:1});vent(matH,'.4','2.2');
 const CAPH=small?2200:5200,CH=.035,PH=3;let RH=small?.42:.7;
 const IH=new T.InstancedMesh(GH,matH,CAPH);IH.count=0;IH.frustumCulled=false;IH.instanceMatrix.setUsage(T.DynamicDrawUsage);IH.setColorAt(0,new T.Color(1,1,1));scene.add(IH);

 // ---------- fleurs dans l'herbe (hibiscus, bougainvillée, boutons d'or, marguerites) ----------
 const petales=[],cpet=[];for(let i=0;i<5;i++){const a=i*1.2566,r=1,A=[0,.05,0],B=[Math.cos(a-.42)*r,0,Math.sin(a-.42)*r],C=[Math.cos(a+.42)*r,0,Math.sin(a+.42)*r];petales.push([A,B,C],[A,C,B]);cpet.push(['#ffe36a','#ffffff','#ffffff'],['#ffe36a','#ffffff','#ffffff']);}
 const GF=plat(petales,cpet),matF=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,emissive:0x1a1208});vent(matF,'.4','1.6');
 const CAPF=small?500:1300,IF=new T.InstancedMesh(GF,matF,CAPF);IF.count=0;IF.frustumCulled=false;IF.instanceMatrix.setUsage(T.DynamicDrawUsage);IF.setColorAt(0,new T.Color(1,1,1));scene.add(IF);
 const FLEURS=['#e8324a','#ff5fa8','#c63cff','#ffd23a','#ffffff','#ff8a3d','#ff3d7a'];let nF=0;

 // ---------- oiseaux perchés dans les arbres (foudi rouge, tec-tec, bulbul orphée, oiseau-lunettes) : s'envolent quand l'oiseau approche ----------
 const GB=fusion([boule(.5,0,0,0,1,.8,1.5,'#ffffff'),boule(.32,0,.28,.6,1,1,1,'#ffffff'),[new T.ConeGeometry(.1,.4,4),'#ffd27a',M(0,.28,.98,1,1,1,0)],[new T.BoxGeometry(.18,.07,.9),'#bdbdbd',M(0,.02,-.85)],[new T.BoxGeometry(.9,.05,.6),'#d6d6d6',M(0,.12,-.05)]]);
 const matB=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
 const CAPB=small?70:150,IB=new T.InstancedMesh(GB,matB,CAPB);IB.count=0;IB.frustumCulled=false;IB.instanceMatrix.setUsage(T.DynamicDrawUsage);IB.setColorAt(0,new T.Color(1,1,1));scene.add(IB);
 const PLUMES=['#d62f2a','#7a5a3c','#2f2a28','#9aa56a','#e0902f'];let nB=0,volB=0;const perches=[];

 // ---------- placement ----------
 const hash=(a,b,k)=>{let h=(a*374761393+b*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295;};
 const tmp=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),ps=new T.Vector3(),yy=new T.Vector3(0,1,0),col=new T.Color();
 function sonde(x,z){const px=x/KM+W/2,py=z/KM+H/2;if(px<2||py<2||px>W-3||py>H-3)return null;
  const alt=land(px,py),dx=land(px+1,py)-land(px-1,py),dz=land(px,py+1)-land(px,py-1),pente=Math.hypot(dx,dz)/(KM*1000*2);
  const [r,g,b]=couleurSol(px,py);return {alt,pente,vert:g-(r+b)/2,clair:.2126*r+.7152*g+.0722*b};}
 const OMB=/[?&]ombres=0\b/.test(location.search)?null:creerOmbres({scene,host,cap:small?300:700});
 const nA={cocotier:0,bananier:0,flamboyant:0,filao:0};let dI=1e9,dJ=1e9,dHI=1e9,dHJ=1e9,nH=0;
 function batirArbres(cx,cz){if(OMB)OMB.debut();perches.length=0;const cnt={cocotier:0,bananier:0,flamboyant:0,filao:0},n=Math.ceil(RA/CA),i0=Math.floor(cx/CA),j0=Math.floor(cz/CA);
  for(let di=-n;di<=n;di++)for(let dj=-n;dj<=n;dj++){const I=i0+di,J=j0+dj;
   for(let k=0;k<PA;k++){const x=(I+hash(I,J,k*3+1))*CA,z=(J+hash(I,J,k*3+2))*CA,d=Math.hypot(x-cx,z-cz);if(d>RA)continue;
    if(exclu&&exclu(x,z))continue;const sd=sonde(x,z);if(!sd)continue;const f=reglesDecor(sd,hash(I,J,k*7+5));if(!f)continue;
    if(hash(I,J,k*11+9)>=f.dens)continue;const ms=IMA[f.type];if(cnt[f.type]>=CAPA)continue;
    const y=Math.max(0,solKm(x,z));if(y<=.0005)continue;
    const taper=1-Math.max(0,(d/RA-.72)/.28),sv=(.75+hash(I,J,k*13+2)*.6)*HAUT[f.type]*taper;
    q.setFromAxisAngle(yy,hash(I,J,k*17+4)*6.283);sc.set(sv,sv*(.9+hash(I,J,k*19)*.25),sv);ps.set(x,y-.0004,z);tmp.compose(ps,q,sc);
    for(const m of ms)m.setMatrixAt(cnt[f.type],tmp);if(OMB&&f.type!=='cocotier'&&d<RA*.7)OMB.ajouter(x,y+.0009,z,sv*(f.type==='flamboyant'?.55:f.type==='filao'?.4:.3));const t=.9+hash(I,J,k*29+3)*.25;col.setRGB(t,t*(.95+hash(I,J,k*31)*.08),t*.95);if(FL3&&f.type==='filao')col.setRGB(t*1.15,t*.92,t*.55); // les aiguilles du filao de Plante 3D tiraient sur le cyan sous la lumière du jeu : teinte tirée vers le vert-jaune
    for(const m of ms)m.setColorAt(cnt[f.type],col);if(d<RA*.8&&hash(I,J,k*37+7)<.3&&perches.length<CAPB)perches.push([x,y+sv*(f.type==='cocotier'?.97:f.type==='bananier'?.4:f.type==='filao'?.9:.74)*(.9+hash(I,J,k*19)*.25),z,hash(I,J,k*41+3)*6.283,Math.floor(hash(I,J,k*43+5)*PLUMES.length),sv]);cnt[f.type]++;}}
  if(OMB)OMB.fin();
  for(const t of types){nA[t]=cnt[t];for(const m of IMA[t]){m.count=cnt[t];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}}}
 function batirHerbes(cx,cz){let c=0;const n=Math.ceil(RH/CH),i0=Math.floor(cx/CH),j0=Math.floor(cz/CH);
  for(let di=-n;di<=n&&c<CAPH;di++)for(let dj=-n;dj<=n;dj++){const I=i0+di,J=j0+dj;
   for(let k=0;k<PH;k++){const x=(I+hash(I,J,k*3+41))*CH,z=(J+hash(I,J,k*3+42))*CH,d=Math.hypot(x-cx,z-cz);if(d>RH||c>=CAPH)continue;
    if(exclu&&exclu(x,z))continue;const sd=sonde(x,z);if(!sd)continue;const dens=reglesHerbe(sd);if(dens<=0||hash(I,J,k*11+49)>=dens)continue;
    const y=Math.max(0,solKm(x,z));if(y<=.0005)continue;
    const taper=1-Math.max(0,(d/RH-.7)/.3),sv=(.6+hash(I,J,k*13+52)*.8)*.0034*taper;
    q.setFromAxisAngle(yy,hash(I,J,k*17+54)*6.283);sc.set(sv*3,sv,sv*3);ps.set(x,y-.0002,z);tmp.compose(ps,q,sc);
    IH.setMatrixAt(c,tmp);const t=.8+hash(I,J,k*29+53)*.4;col.setRGB(t,t*(.95+hash(I,J,k*31+55)*.1),t*.85);IH.setColorAt(c,col);c++;}}
  IH.count=c;nH=c;IH.instanceMatrix.needsUpdate=true;if(IH.instanceColor)IH.instanceColor.needsUpdate=true;
  // fleurs : en touffes, plus nombreuses près de l'eau et en altitude moyenne
  let f=0;const RF=RH*.8,nf=Math.ceil(RF/(CH*2)),fi0=Math.floor(cx/(CH*2)),fj0=Math.floor(cz/(CH*2));
  for(let di=-nf;di<=nf&&f<CAPF;di++)for(let dj=-nf;dj<=nf;dj++){const I=fi0+di,J=fj0+dj;if(hash(I,J,401)>.5)continue;
   for(let k=0;k<3&&f<CAPF;k++){const x=(I+hash(I,J,k*3+402))*CH*2+(hash(I,J,k+410)-.5)*CH*.8,z=(J+hash(I,J,k*3+403))*CH*2,dd=Math.hypot(x-cx,z-cz);if(dd>RF)continue;
    if(exclu&&exclu(x,z))continue;const sd=sonde(x,z);if(!sd)continue;if(reglesHerbe(sd)<=0)continue;const y=Math.max(0,solKm(x,z));if(y<=.0005)continue;
    const tp=1-Math.max(0,(dd/RF-.7)/.3),sv=(.0030+hash(I,J,k*13+404)*.0026)*tp;
    q.setFromAxisAngle(yy,hash(I,J,k*17+405)*6.283);sc.set(sv,sv,sv);ps.set(x,y+.0022+hash(I,J,k+406)*.0016,z);tmp.compose(ps,q,sc);IF.setMatrixAt(f,tmp);
    col.set(FLEURS[Math.floor(hash(I,J,408)*FLEURS.length)]);IF.setColorAt(f,col);f++;}}
  IF.count=f;nF=f;IF.instanceMatrix.needsUpdate=true;if(IF.instanceColor)IF.instanceColor.needsUpdate=true;}

 // ---------- bancs de poissons : dos argentés à la surface et sauts, dans la mer autour de l'oiseau ----------
 const NS=small?3:5,NPF=small?8:12,CAPFi=NS*NPF;
 const GFi=fusion([boule(.5,0,0,0,.42,.38,1.5,'#ffffff'),[new T.ConeGeometry(.22,.45,4),'#b9c9d6',M(0,0,-.95,1,1,1,0)],[new T.BoxGeometry(.04,.3,.35),'#8fa6b8',M(0,.2,-.1)]]);
 const IFi=new T.InstancedMesh(GFi,new T.MeshBasicMaterial({vertexColors:true}),CAPFi);IFi.frustumCulled=false;IFi.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(IFi);
 const FCOL=['#e9f1f7','#cfe0ee','#f4d27a','#9fc3dc'];for(let i=0;i<CAPFi;i++)IFi.setColorAt(i,new T.Color(FCOL[Math.floor(i/NPF)%FCOL.length]));if(IFi.instanceColor)IFi.instanceColor.needsUpdate=true;
 const bancs=Array.from({length:NS},(_,i)=>({x:1e9,z:1e9,cap:Math.random()*6.28,ph:i*1.9,fish:Array.from({length:NPF},()=>({a:Math.random()*6.28,r:.008+Math.random()*.03,ph:Math.random()*6.28,per:5+Math.random()*7}))}));
 const NIV=-.0072;let nFi=0;
 function placerBanc(b){for(let t=0;t<9;t++){const a=E.cap+(Math.random()-.5)*3.2,d=.25+Math.random()*1.4,x=E.x+Math.sin(a)*d,z=E.z+Math.cos(a)*d;if(solKm(x,z)<=-.0004&&solKm(x+.06,z)<=-.0004&&solKm(x,z+.06)<=-.0004){b.x=x;b.z=z;b.cap=Math.random()*6.28;return true;}}b.x=1e9;return false;}
 function animerPoissons(t,dt,hs){let n=0;const vis=hs<.7?1:0;
  bancs.forEach((b,bi)=>{if(vis&&(b.x>1e8||Math.hypot(b.x-E.x,b.z-E.z)>1.8))placerBanc(b);
   if(b.x<1e8){b.cap+=Math.sin(t*.4+b.ph)*.5*dt;const nx=b.x+Math.sin(b.cap)*.012*dt,nz=b.z+Math.cos(b.cap)*.012*dt;if(solKm(nx,nz)<=-.0004){b.x=nx;b.z=nz;}else b.cap+=2.2*dt;}
   b.fish.forEach((f,fi)=>{const idx=bi*NPF+fi;if(b.x>1e8||!vis){sc.set(0,0,0);ps.set(0,-9,0);tmp.compose(ps,q,sc);IFi.setMatrixAt(idx,tmp);return;}
    f.a+=dt*(.7+.2*Math.sin(f.ph));const px=b.x+Math.cos(f.a)*f.r*1.6,pz=b.z+Math.sin(f.a)*f.r*1.6,cyc=((t+f.ph*3)%f.per)/f.per,sa=cyc<.1?Math.sin(cyc/.1*Math.PI):0;
    const y=NIV+.0006+sa*.006,cap=-f.a+(sa>0?0:0),inc=sa>0?(Math.cos(cyc/.1*Math.PI)):0;
    q.setFromEuler(new T.Euler(inc*.7,f.a+Math.PI/2*(f.r>0?1:1),0));sc.set(.0065,.0065,.0065);ps.set(px,y,pz);tmp.compose(ps,q,sc);IFi.setMatrixAt(idx,tmp);n++;});});
  IFi.instanceMatrix.needsUpdate=true;return n;}

 // ---------- papillons (le jour) et chauves-souris (au crépuscule et à l'aube : le jeu n'a pas de vraie nuit) ----------
 const volant=(freq,amp)=>{const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});mat.onBeforeCompile=sh=>{sh.uniforms.kwT=uT;sh.vertexShader='uniform float kwT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float kwF=sin(kwT*${freq}+instanceMatrix[3].x*50.+instanceMatrix[3].z*37.);
 transformed.y+=abs(position.x)*kwF*${amp};`);};return mat;};
 const aile=(sg,L,c)=>[[[0,0,L[0]],[sg*L[1],0,L[2]],[sg*L[3],0,L[4]]],[[0,0,L[0]],[sg*L[3],0,L[4]],[0,0,L[5]]]].map(t=>t).reduce((a,t)=>a.concat([t]),[]);
 function fabriquer(L,cA,cB,corps,hexC){const tris=[],cols=[];for(const sg of [1,-1]){for(const t of aile(sg,L)){tris.push(t);cols.push(t.map((_,k)=>k===0?cB:cA));}}
  return fondre(plat(tris,cols),fusion([[new T.BoxGeometry(corps[0],corps[1],corps[2]),hexC,M(0,0,0)]]));}
 const GP=fabriquer([.35,1,.6,.9,-.35,-.2],'#ffffff','#6a5a3a',[.08,.08,.5],'#2a2420');
 const GC=fabriquer([.25,1.4,.35,.9,-.45,-.35],'#3b2f2c','#2a201e',[.18,.16,.5],'#241b19');
 const NP=small?12:26,NC=small?4:8;
 const IP=new T.InstancedMesh(GP,volant('16.','.9'),NP),IC=new T.InstancedMesh(GC,volant('12.','.8'),NC);
 [IP,IC].forEach(m=>{m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));scene.add(m);});
 const TEINTES=['#ffffff','#ffd24a','#ff9a3a','#8fc4ff','#f4f0c8'];
 const mk=(n,im,teintes)=>Array.from({length:n},(_,i)=>{im.setColorAt(i,new T.Color(teintes?teintes[i%teintes.length]:'#ffffff'));return {x:1e9,z:1e9,cap:Math.random()*6.28,ph:Math.random()*6.28,f1:.6+Math.random()*.8,f2:1.3+Math.random()*1.2,f3:.4+Math.random()*.6,s:0};});
 const papillons=mk(NP,IP,TEINTES),chauves=mk(NC,IC,null);
 if(IP.instanceColor)IP.instanceColor.needsUpdate=true;
 const sm=(v,a,b)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u);};
 function replacer(c,rmin,rmax){for(let t=0;t<7;t++){const a=E.cap+(Math.random()-.5)*3,d=rmin+Math.random()*(rmax-rmin),x=E.x+Math.sin(a)*d,z=E.z+Math.cos(a)*d;
   const g=solKm(x,z);if(g>.002&&land(x/KM+W/2,z/KM+H/2)<1500&&!(exclu&&exclu(x,z))){c.x=x;c.z=z;c.cap=Math.random()*6.28;return true;}}c.x=1e9;return false;}
 function animer(L,im,vis,o,t,dt,hs){let n=0;
  for(let i=0;i<L.length;i++){const c=L[i];
   if(vis>.02&&(Math.hypot(c.x-E.x,c.z-E.z)>o.rmax+.1)){if(!replacer(c,o.rmin,o.rmax)){sc.set(0,0,0);ps.set(0,-9,0);tmp.compose(ps,q,sc);im.setMatrixAt(i,tmp);continue;}}
   if(c.x>1e8){sc.set(0,0,0);ps.set(0,-9,0);tmp.compose(ps,q,sc);im.setMatrixAt(i,tmp);continue;}
   c.cap+=(Math.sin(t*c.f1+c.ph)+Math.sin(t*c.f2+c.ph*2))*o.virage*dt;
   const g=solKm(c.x,c.z);if(g<.0012)c.cap=Math.atan2(E.x-c.x,E.z-c.z);
   c.x+=Math.sin(c.cap)*o.vit*dt;c.z+=Math.cos(c.cap)*o.vit*dt;
   const y=Math.max(0,solKm(c.x,c.z))+o.h0+(o.h1-o.h0)*(.5+.5*Math.sin(t*c.f3+c.ph));
   c.s+=((vis*(1-sm(hs,.5,.9)))-c.s)*Math.min(1,dt*2.5);const s=o.taille*c.s;
   q.setFromAxisAngle(yy,c.cap);sc.set(s,s,s);ps.set(c.x,y,c.z);tmp.compose(ps,q,sc);im.setMatrixAt(i,tmp);if(s>.0002)n++;}
  im.instanceMatrix.needsUpdate=true;return n;}
 let tP=0,nPv=0,nCv=0;
 const OPT_P={rmin:.06,rmax:.45,vit:.014,virage:2.6,h0:.0035,h1:.011,taille:.0042},OPT_C={rmin:.12,rmax:.7,vit:.045,virage:3.4,h0:.012,h1:.05,taille:.0072};
 const api={
  suivre(x,z){const I=Math.round(x/(CA*2)),J=Math.round(z/(CA*2));if(I!==dI||J!==dJ){dI=I;dJ=J;batirArbres(x,z);}
   const HI=Math.round(x/(CH*3)),HJ=Math.round(z/(CH*3));if(HI!==dHI||HJ!==dHJ){dHI=HI;dHJ=HJ;batirHerbes(x,z);}},
  leger(){if(RH>.3){RH*=.65;dHI=1e9;}},
  filaoPlante3d:()=>!!FL3, // vrai si le filao vient de Plante 3D
  stats:()=>({perches:nB,poissons:nFi,phase:phase?+phase().toFixed(2):null,arbres:{...nA},herbes:nH,fleurs:nF,papillons:nPv,chauves:nCv,rayonHerbe:RH}),
  papillons,chauves,bancs,perches
 };
 host.extra.push(t=>{if(OMB)OMB.maj();const dt=Math.min(.1,Math.max(0,t-tP));tP=t;uT.value=t;if(FL3){FL3.uni.uT.value=t;FL3.uni.uF.value=.07;}
  api.suivre(E.x,E.z);
  const p=phase?phase():.5,hs=E.y-Math.max(0,solKm(E.x,E.z));
  IH.visible=hs<.6;
  {const near=hs<.9;let c2=0;if(near){for(let i=0;i<perches.length;i++){const pb=perches[i],dd=Math.hypot(pb[0]-E.x,pb[2]-E.z),dy=pb[1]-E.y;if(dd<.05&&Math.abs(dy)<.05)continue;
    const sw=Math.sin(t*2.2+pb[3]*5)*.08,hop=Math.max(0,Math.sin(t*3+pb[3]*9))>.97?.0006:0;q.setFromAxisAngle(yy,pb[3]+sw);const s2=.0042;sc.set(s2,s2,s2);ps.set(pb[0],pb[1]+hop,pb[2]);tmp.compose(ps,q,sc);IB.setMatrixAt(c2,tmp);col.set(PLUMES[pb[4]]);IB.setColorAt(c2,col);c2++;}}
   IB.count=c2;nB=c2;IB.instanceMatrix.needsUpdate=true;if(IB.instanceColor)IB.instanceColor.needsUpdate=true;}
  nFi=animerPoissons(t,dt,hs);
  nPv=animer(papillons,IP,sm(p,.04,.12)*(1-sm(p,.8,.92)),OPT_P,t,dt,hs);nCv=animer(chauves,IC,Math.max(sm(p,.78,.92),1-sm(p,0,.07)),OPT_C,t,dt,hs);});
 return api;
}
