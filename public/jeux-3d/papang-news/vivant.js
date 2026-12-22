import * as T from './lib/kwworld-marcheur/three-kw.js';
// L'île vivante de « Paille-en-queue » (île d'avant la colonisation : villages, routes et champs de canne coupés par AVANT_COLONISATION) : nuages, baleines, bancs de poissons, oiseaux de mer, poussières des courants.
// Les règles et chiffres viennent du cœur de KwFX (commun/kwelafe-fx-vol-vivant.js) ; ce fichier ne fait que dessiner.
export function creerVivant({scene:s,host,E,VOL,VIV,solKm,land,W,H,KM,EX,small,SITES,mondeXZ,BANCS,onBaleine}){
 const rng=(()=>{let a=4242;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();
 const rnd=(a,b)=>a+rng()*(b-a);
 const MER=-.0077,D=new T.Object3D();
 const pente=(x,z)=>{const d=.02;return Math.max(Math.abs(solKm(x+d,z)-solKm(x-d,z)),Math.abs(solKm(x,z+d)-solKm(x,z-d)))/(2*d);};
 const altM=(x,z)=>Math.max(0,solKm(x,z))*1000/EX;
 const ST={saison:VIV.saison(new Date().getMonth()+1),forcee:null,mois:new Date().getMonth()+1};
 function setSaison(id){ST.forcee=id||null;ST.saison=id?VIV.SAISONS[id]:VIV.saison(ST.mois);baleinesVis();return ST.saison;}

 // ---------- Nuages : sprites doux, trois familles ----------
 function puff(seed){const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
  for(let i=0;i<9;i++){const x=64+(Math.sin(seed*7+i*2.1)*26),y=64+(Math.cos(seed*5+i*1.7)*16),r=26+((seed*13+i*7)%18);const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.8)');gr.addColorStop(.6,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}
  const t=new T.CanvasTexture(cv);return t;}
 const TEX=[0,1,2,3].map(puff);
 const famille=(couleur)=>TEX.map(t=>new T.SpriteMaterial({map:t,color:couleur,transparent:true,depthWrite:false,opacity:0}));
 const mPlaf=famille(0xffffff),mVolc=famille(0xe9eef2),mCirq=famille(0xf2f6f8);
 const nuages={plaf:[],volc:[],cirq:[]};
 function semer(liste,n,mats,f){for(let i=0;i<n;i++){const sp=new T.Sprite(mats[i%4]);const p=f(i);sp.position.set(p.x,p.y,p.z);sp.scale.set(p.w,p.w*.55,1);sp.frustumCulled=false;sp.renderOrder=1;s.add(sp);liste.push({sp,x:p.x,y:p.y,z:p.z,w:p.w,ph:rng()*6.28,v:rnd(.4,1)});}}
 const hautes=[];for(let i=0;i<4000&&hautes.length<260;i++){const px=rnd(80,W-80),py=rnd(80,H-80);if(land(px,py)>1300)hautes.push([(px-W/2)*KM,(py-H/2)*KM]);}
 semer(nuages.plaf,small?50:100,mPlaf,i=>{const h=hautes[i%hautes.length]||[0,0];return{x:h[0]+rnd(-.8,.8),z:h[1]+rnd(-.8,.8),y:rnd(VIV.NUAGES.PLAFOND_M[0],VIV.NUAGES.PLAFOND_M[1])*EX/1000,w:rnd(1,2.2)};});
 const volc=mondeXZ(-21.2444,55.7083);
 semer(nuages.volc,small?10:18,mVolc,()=>{const a=rng()*6.28,d=rnd(.0,1.2),x=volc.x+Math.sin(a)*d,z=volc.z+Math.cos(a)*d;return{x,z,y:Math.max(0,solKm(x,z))+rnd(.03,.28),w:rnd(.35,.8)};});
 const CIR=[['mafate',-21.07,55.42],['cilaos',-21.135,55.472],['salazie',-21.03,55.54]].map(c=>mondeXZ(c[1],c[2]));
 CIR.forEach(c=>semer(nuages.cirq,small?9:18,mCirq,()=>{const a=rng()*6.28,d=rnd(0,1.8),x=c.x+Math.sin(a)*d,z=c.z+Math.cos(a)*d;return{x,z,y:Math.max(0,solKm(x,z))+rnd(.05,.25),w:rnd(.5,1.1)};}));
 function majNuages(t,dt,phase){const mt=ST.meteo==null?1:.35+1.3*ST.meteo,cv=Math.min(1,VIV.couvertNuages(ST.saison,phase)*mt),bm=Math.min(1,VIV.brumeMatin(ST.saison,phase)+(ST.meteoBrume||0)*.9);
  const gc=1-.5*(ST.meteoSombre||0);[mPlaf,mVolc,mCirq].forEach(l=>l.forEach(m=>m.color.setScalar(gc)));mPlaf.forEach(m=>m.opacity=.95*cv);mVolc.forEach(m=>m.opacity=.3+.4*ST.saison.brume*(1-phase*.4));mCirq.forEach(m=>m.opacity=.95*bm);
  for(const k of ['plaf','volc','cirq'])for(const n of nuages[k]){n.x-=dt*.006*n.v*(k==='plaf'?1:.3);if(n.x<-W*KM/2-1)n.x=W*KM/2+1;n.sp.position.set(n.x+Math.sin(t*.05+n.ph)*.05,n.y+Math.sin(t*.1+n.ph)*.01,n.z);}}

 // ---------- Villages, routes, champs ----------
 const mCase=new T.MeshStandardMaterial({roughness:.9,flatShading:true}),mToit=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 // Île d'avant la colonisation (7 déc. 2026) : ni case, ni route, ni champ de canne. Mettre false pour retrouver l'île d'aujourd'hui.
 const AVANT_COLONISATION=true;
 const MAIS=[];
 const ech=VIV.VILLAGES.MAISON_M*((typeof location!=='undefined'&&/[?&]echelle=0\b/.test(location.search))?VIV.VILLAGES.ECHELLE:1)/1000;
 const ok=(x,z)=>{const g=solKm(x,z);return g>.0009&&pente(x,z)<.3&&Math.abs(x)<W*KM/2*.95&&Math.abs(z)<H*KM/2*.95;};
 (AVANT_COLONISATION?[]:SITES).forEach(q=>{const n=Math.round((VIV.VILLAGES.TAILLE[q.id]==null?6:VIV.VILLAGES.TAILLE[q.id])*(small?1.4:2.2));if(n<=0)return;
  const R=.12+Math.sqrt(n)*.045;let c=0,essais=0;while(c<n&&essais++<n*14){const a=rng()*6.28,d=Math.pow(rng(),.7)*R,x=q.x+Math.sin(a)*d,z=q.z+Math.cos(a)*d;if(ok(x,z)){MAIS.push([x,z,rng()*1.57+(Math.round(rng())?0:.4)]);c++;}}});
 // route : suite de villes reliées en suivant le sol, toujours ramenée à terre
 const pts=[];{const ref=(AVANT_COLONISATION?[]:VIV.ROUTE).map(id=>SITES.find(q=>q.id===id)||(id==='saint-gilles'?SITES.find(q=>q.id==='saint-gilles'):null)).filter(Boolean);
  const dest=[];for(let i=0;i<ref.length-1;i++){const a=ref[i],b=ref[i+1],L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(2,Math.ceil(L/.12));for(let k=0;k<n;k++){const u=k/n;dest.push([a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u]);}}
  dest.forEach(p=>{let [x,z]=p,g=0;while(solKm(x,z)<.003&&g++<90){const d=Math.hypot(x,z)||1;x-=x/d*.04;z-=z/d*.04;}pts.push([x,z]);});
  for(let pass=0;pass<4;pass++)for(let i=1;i<pts.length-1;i++){pts[i][0]=(pts[i-1][0]+pts[i][0]*2+pts[i+1][0])/4;pts[i][1]=(pts[i-1][1]+pts[i][1]*2+pts[i+1][1])/4;}}
 for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0);if(L<.001)continue;const n=Math.floor(L/.12);for(let k=0;k<n;k++){if(rng()<.55){const u=(k+rng())/n,x=x0+(x1-x0)*u,z=z0+(z1-z0)*u,nx=-(z1-z0)/L,nz=(x1-x0)/L,o=rnd(.012,.04)*(rng()<.5?-1:1);if(ok(x+nx*o,z+nz*o))MAIS.push([x+nx*o,z+nz*o,Math.atan2(x1-x0,z1-z0)]);}}}
 const NC=MAIS.length;
 const corps=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mCase,NC),toits=new T.InstancedMesh(new T.ConeGeometry(.78,.55,4),mToit,NC);
 const cc=new T.Color();
 MAIS.forEach((m,i)=>{const g=Math.max(0,solKm(m[0],m[1])),w=ech*rnd(.8,1.3),l=ech*rnd(.9,1.5),h=ech*.55;
  D.position.set(m[0],g+h/2,m[1]);D.rotation.set(0,m[2],0);D.scale.set(w,h,l);D.updateMatrix();corps.setMatrixAt(i,D.matrix);corps.setColorAt(i,cc.setHex(VIV.VILLAGES.COULEURS[Math.floor(rng()*VIV.VILLAGES.COULEURS.length)]));
  D.position.set(m[0],g+h+ech*.14,m[1]);D.rotation.set(0,m[2]+Math.PI/4,0);D.scale.set(w*1.15,h*.9,l*1.15);D.updateMatrix();toits.setMatrixAt(i,D.matrix);toits.setColorAt(i,cc.setHex(VIV.VILLAGES.TOITS[Math.floor(rng()*VIV.VILLAGES.TOITS.length)]));});
 corps.frustumCulled=toits.frustumCulled=false;s.add(corps,toits);
 // ruban de route
 if(pts.length>1){const pos=[],idx=[],hw=.0045;let n=0;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L,[x,z]=pts[i],g=Math.max(0,solKm(x,z))+.0006;
   pos.push(x+nx*hw,g,z+nz*hw,x-nx*hw,g,z-nz*hw);if(i>0&&Math.hypot(x-pts[i-1][0],z-pts[i-1][1])<.4){const k=n*2;idx.push(k-2,k-1,k,k-1,k+1,k);}n++;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const road=new T.Mesh(g,new T.MeshStandardMaterial({color:0x4c4f55,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}));road.frustumCulled=false;s.add(road);}
 // champs de canne : touffes croisées, ondulation dans le vent (vertex shader)
 const tg=new T.BufferGeometry(),hT=.02,wT=.0075;
 tg.setAttribute('position',new T.Float32BufferAttribute([-wT,0,0,wT,0,0,wT,hT,0,-wT,hT,0,0,0,-wT,0,0,wT,0,hT,wT,0,hT,-wT],3));tg.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
 const UC={uT:{value:0},uFog:{value:new T.Color(0xa9d4ea)},uNear:{value:3.5},uFar:{value:13.5},uLum:{value:1},uBrun:{value:0}};
 const mCanne=new T.ShaderMaterial({uniforms:UC,side:T.DoubleSide,
  vertexShader:`uniform float uT;varying float vH;varying vec3 vW;varying float vD;varying float vV;void main(){vH=position.y/${hT.toFixed(4)};vec4 w=instanceMatrix*vec4(position,1.);float ph=w.x*120.+w.z*90.;w.x+=sin(uT*1.7+ph)*.0032*vH*vH;w.z+=cos(uT*1.3+ph*.8)*.0022*vH*vH;vV=fract(sin(dot(floor(instanceMatrix[3].xz*8.),vec2(12.9,78.2)))*43758.5);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform vec3 uFog;uniform float uNear,uFar,uLum,uBrun;varying float vH;varying vec3 vW;varying float vD;varying float vV;void main(){vec3 base=mix(vec3(.18,.36,.08),vec3(.30,.46,.10),vV),tip=mix(vec3(.50,.68,.18),vec3(.70,.72,.26),vV);vec3 col=mix(base,tip,vH);col=mix(col,vec3(.62,.50,.20),uBrun*vV);col*=uLum*(.7+.3*vH);col=pow(col,vec3(2.2));col=mix(col,pow(uFog,vec3(1.)),smoothstep(uNear,uFar,vD));gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 // la canne n'est plus semée hors des champs (15 déc. 2026, demande de KWélafé) : seules les parcelles d'habitat.js en reçoivent (touffes 3D de flore-3d.js) ; `?cannes=eparses` remet les anciennes touffes isolées
 const CAN=[];{const sites=(AVANT_COLONISATION||!/[?&]cannes=eparses\b/.test(location.search)?[]:VIV.VILLAGES.CANNE).map(id=>SITES.find(q=>q.id===id)).filter(Boolean);const PAT=small?34:70;let essais=0;
  while(sites.length&&CAN.length<PAT&&essais++<4000){const q=sites[Math.floor(rng()*sites.length)],a=rng()*6.28,d=rnd(.35,2.6),x=q.x+Math.sin(a)*d,z=q.z+Math.cos(a)*d,am=altM(x,z);
   if(am>VIV.VILLAGES.CANNE_ALT_M[0]&&am<VIV.VILLAGES.CANNE_ALT_M[1]&&pente(x,z)<.16&&ok(x,z))CAN.push([x,z,rnd(.07,.14),rng()*1.57]);}}
 const PER=small?42:64,cane=new T.InstancedMesh(tg,mCanne,CAN.length*PER);let ic=0;
 CAN.forEach(p=>{const nn=Math.round(Math.sqrt(PER)),sp=p[2]/nn;for(let i=0;i<nn;i++)for(let j=0;j<nn&&ic<cane.count;j++){const lx=(i-nn/2)*sp,lz=(j-nn/2)*sp,x=p[0]+lx*Math.cos(p[3])-lz*Math.sin(p[3]),z=p[1]+lx*Math.sin(p[3])+lz*Math.cos(p[3]);
   D.position.set(x,Math.max(0,solKm(x,z))-.0005,z);D.rotation.set(0,rng()*3.14,0);D.scale.setScalar(rnd(.8,1.25));D.updateMatrix();cane.setMatrixAt(ic++,D.matrix);}});
 cane.count=ic;cane.frustumCulled=false;s.add(cane);

 // ---------- Bancs de poissons sous la surface (un banc sous chaque cercle de plongeon, plus quelques bancs de lagon) ----------
 const BANC=BANCS.map((b,i)=>({b,ph:rng()*6.28,r:rnd(.006,.014),amb:false}));
 for(let i=0;i<(small?10:24);i++){const b=BANCS[Math.floor(rng()*BANCS.length)];BANC.push({b:{x:b.x+rnd(-.5,.5),z:b.z+rnd(-.5,.5),pris:false},ph:rng()*6.28,r:rnd(.01,.02),amb:true});}
 const FPB=small?5:8,fg=new T.CircleGeometry(1,8);fg.rotateX(-Math.PI/2);fg.scale(.3,1,1);
 const poissons=new T.InstancedMesh(fg,new T.MeshBasicMaterial({color:0x073340,transparent:true,opacity:.55,depthWrite:false,fog:true}),BANC.length*FPB);poissons.frustumCulled=false;poissons.renderOrder=1;poissons.visible=false;s.add(poissons);// bancs en mer cachés (10 déc. 2026) : les poissons vivent dans les bassins, voir bassins.js
 function majPoissons(t){let k=0;const cx=E.x,cz=E.z;for(const sc of BANC){const near=Math.hypot(sc.b.x-cx,sc.b.z-cz)<7&&!sc.b.pris&&solKm(sc.b.x,sc.b.z)<=0;
  for(let f=0;f<FPB;f++,k++){if(!near){D.scale.set(0,0,0);D.position.set(0,-9,0);D.updateMatrix();poissons.setMatrixAt(k,D.matrix);continue;}
   const a=t*(.35+.03*f)+sc.ph+f*(6.28/FPB),r=sc.r*(.5+.5*((f*37)%10)/10);const x=sc.b.x+Math.cos(a)*r,z=sc.b.z+Math.sin(a*1.1)*r;
   D.position.set(x,MER+.0004,z);D.rotation.set(0,-a+1.57+(Math.sin(t*5+f)*.1),0);const L=.0045*(.8+.4*((f*13)%7)/7);D.scale.set(L*.5,1,L);D.updateMatrix();poissons.setMatrixAt(k,D.matrix);}}
  poissons.instanceMatrix.needsUpdate=true;}

 // ---------- Baleines à bosse (juillet à octobre) ----------
 const ECH_B=2,Lb=VIV.BALEINES.LONGUEUR_M/1000*ECH_B;
 const mBal=new T.MeshStandardMaterial({color:0x2c3e4e,roughness:.75,flatShading:true}),mVen=new T.MeshStandardMaterial({color:0xe8ecee,roughness:.8,flatShading:true});
 function ell(m,sx,sy,sz,x,y,z){const q=new T.Mesh(new T.SphereGeometry(1,12,9),m);q.scale.set(sx,sy,sz);q.position.set(x,y,z);return q;}
 function baleineMesh(){const g=new T.Group();
  g.add(ell(mBal,Lb*.16,Lb*.15,Lb*.34,0,0,Lb*.1));g.add(ell(mBal,Lb*.1,Lb*.1,Lb*.3,0,0,-Lb*.2));g.add(ell(mBal,Lb*.06,Lb*.065,Lb*.22,0,-.001,-Lb*.42));
  g.add(ell(mVen,Lb*.13,Lb*.1,Lb*.28,0,-Lb*.06,Lb*.1));
  [-1,1].forEach(sd=>{const f=ell(mVen,Lb*.04,Lb*.012,Lb*.17,sd*Lb*.2,-Lb*.06,Lb*.18);f.rotation.z=sd*.6;f.rotation.y=-sd*.3;g.add(f);});
  const fl=new T.Group();[-1,1].forEach(sd=>{const w=ell(mBal,Lb*.12,Lb*.012,Lb*.05,sd*Lb*.09,0,0);w.rotation.y=sd*.4;fl.add(w);});fl.position.set(0,0,-Lb*.6);g.add(fl);g.userData.queue=fl;return g;}
 const BAL=[];const ouest=mondeXZ(-21.0625,55.2285);
 for(let i=0;i<VIV.BALEINES.NB;i++){const m=baleineMesh();let x=ouest.x-rnd(2.5,7),z=ouest.z+rnd(-6,6),g=0;while(solKm(x,z)>-.0001&&g++<30)x-=.8;s.add(m);BAL.push({m,x,z,cap:rnd(0,6.28),t:rnd(0,50),ph:rng()*6.28,etat:'nage',prochSaut:rnd(...VIV.BALEINES.SAUT_TOUS_LES)*.5,prochSouffle:rnd(2,8),u:0,vue:false,vit:.0028,virage:rnd(-.04,.04)});m.visible=false;}
 const SOUF=[];for(let i=0;i<10;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:TEX[i%4],color:0xffffff,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;sp.frustumCulled=false;s.add(sp);SOUF.push({sp,t:9,x:0,z:0,y:0,w:.01});}
 let soufI=0;function jet(x,z,y,w=.012,n=3){for(let i=0;i<n;i++){const q=SOUF[soufI++%SOUF.length];q.t=-i*.12;q.x=x;q.z=z;q.y=y;q.w=w;}}
 const ANN=[];for(let i=0;i<3;i++){const g=new T.RingGeometry(.7,1,24);g.rotateX(-Math.PI/2);const mm=new T.Mesh(g,new T.MeshBasicMaterial({color:0xeefcff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));mm.visible=false;mm.frustumCulled=false;s.add(mm);ANN.push({m:mm,t:9});}
 let annI=0;function onde(x,z){const q=ANN[annI++%ANN.length];q.t=0;q.m.position.set(x,MER+.0002,z);q.m.visible=true;}
 function baleinesVis(){const ok=VIV.baleinesPresentes(ST.mois,ST.forcee);BAL.forEach(b=>b.m.visible=ok);ST.baleines=ok;}
 function majBaleines(t,dt,son){if(!ST.baleines)return;
  for(const b of BAL){const m=b.m,d=Math.hypot(b.x-E.x,b.z-E.z);b.t+=dt;
   if(d>14){m.visible=false;continue;}m.visible=true;
   if(b.etat==='nage'){b.cap+=b.virage*dt;b.x+=Math.sin(b.cap)*b.vit*dt;b.z+=Math.cos(b.cap)*b.vit*dt;if(solKm(b.x,b.z)>-.0001){b.cap+=Math.PI*.7;b.x-=Math.sin(b.cap)*.01;b.z-=Math.cos(b.cap)*.01;}
    if(Math.abs(b.x)>W*KM/2*.95||Math.abs(b.z)>H*KM/2*.95)b.cap=Math.atan2(-b.x,-b.z);
    const dive=Math.sin(b.t*.5+b.ph);m.position.set(b.x,MER-.0016+.0012*dive,b.z);m.rotation.set(-.04+.03*dive,b.cap,0);m.userData.queue.rotation.x=.1*Math.sin(b.t*1.1);
    b.prochSouffle-=dt;if(b.prochSouffle<=0){b.prochSouffle=rnd(...VIV.BALEINES.SOUFFLE_TOUS_LES);jet(b.x+Math.sin(b.cap)*Lb*.25,b.z+Math.cos(b.cap)*Lb*.25,MER+.003);}
    b.prochSaut-=dt;if(b.prochSaut<=0&&d<9){b.etat='saut';b.u=0;b.prochSaut=rnd(...VIV.BALEINES.SAUT_TOUS_LES);}
    if(!b.vue&&d<.9){b.vue=true;onBaleine&&onBaleine(b);}
   }else{b.u+=dt/2.8;const u=Math.min(1,b.u),h=.015*(1-Math.pow(2*u-1,2));b.x+=Math.sin(b.cap)*.006*dt;b.z+=Math.cos(b.cap)*.006*dt;
    m.position.set(b.x,MER-.004+h,b.z);m.rotation.set(-(.9-1.9*u),b.cap,Math.sin(u*Math.PI)*.4);
    if(u<.12&&!b.sp1){b.sp1=true;jet(b.x,b.z,MER+.002,.02,4);onde(b.x,b.z);if(d<1.3)son&&son.plouf();}
    if(u>=1){b.etat='nage';b.sp1=false;jet(b.x,b.z,MER+.002,.024,5);onde(b.x,b.z);if(d<1.3)son&&son.plouf();}}
  }
  SOUF.forEach(q=>{q.t+=dt;if(q.t<0){q.sp.visible=false;return;}const u=q.t/1.8;if(u>=1){q.sp.visible=false;return;}q.sp.visible=true;q.sp.position.set(q.x,q.y+u*.012,q.z);q.sp.scale.setScalar(q.w*(.5+u*1.6));q.sp.material.opacity=.75*(1-u);});
  ANN.forEach(q=>{if(q.t>=1){q.m.visible=false;return;}q.t+=dt/2.2;q.m.scale.setScalar(.004+q.t*.04);q.m.material.opacity=.7*(1-q.t);});}

 // ---------- Dauphins (toute l'année, groupes près des côtes, bonds en arc) ----------
 const mDau=new T.MeshStandardMaterial({color:0x6d7f8c,roughness:.6,flatShading:true}),mDauV=new T.MeshStandardMaterial({color:0xe6ebed,roughness:.7,flatShading:true});
 const Ld=.0035;
 function dauMesh(){const g=new T.Group();g.add(ell(mDau,Ld*.13,Ld*.12,Ld*.4,0,0,0));g.add(ell(mDauV,Ld*.1,Ld*.07,Ld*.34,0,-Ld*.05,Ld*.03));g.add(ell(mDau,Ld*.035,Ld*.035,Ld*.14,0,0,Ld*.5));
  const ai=ell(mDau,Ld*.012,Ld*.09,Ld*.07,0,Ld*.14,-Ld*.05);ai.rotation.x=-.5;g.add(ai);
  const qu=new T.Group();[-1,1].forEach(sd=>{const w=ell(mDau,Ld*.1,Ld*.01,Ld*.04,sd*Ld*.07,0,0);w.rotation.y=sd*.3;qu.add(w);});qu.position.set(0,0,-Ld*.42);g.add(qu);g.userData.queue=qu;return g;}
 const DAU=[],NGR=2,PGR=small?3:4;
 for(let gi=0;gi<NGR;gi++){const b=gi?mondeXZ(-21.17,55.285):ouest;let x=b.x,z=b.z+rnd(-.3,.3),k=0;while(solKm(x,z)>-.0001&&k++<60)x-=.15;x-=rnd(.5,1.2);
  const cap=rnd(0,6.28);for(let i=0;i<PGR;i++){const m=dauMesh();s.add(m);m.visible=false;DAU.push({m,gi,ox:rnd(-.012,.012),oz:rnd(-.012,.012),ph:rng()*6.28,etat:'nage',u:0,proch:rnd(4,14),gx:x,gz:z,cap});}}
 const GRP=[];for(let gi=0;gi<NGR;gi++){const d=DAU.find(q=>q.gi===gi);GRP.push({x:d.gx,z:d.gz,cap:d.cap,virage:rnd(-.05,.05)});}
 function majDauphins(t,dt,son){
  GRP.forEach((g,gi)=>{g.cap+=g.virage*dt;const nx=g.x+Math.sin(g.cap)*.0035*dt,nz=g.z+Math.cos(g.cap)*.0035*dt;if(solKm(nx,nz)>-.0003||Math.abs(nx)>W*KM/2*.9||Math.abs(nz)>H*KM/2*.9){g.cap+=Math.PI*.6;}else{g.x=nx;g.z=nz;}});
  for(const q of DAU){const g=GRP[q.gi],m=q.m,d=Math.hypot(g.x-E.x,g.z-E.z);if(d>9){m.visible=false;continue;}m.visible=true;q.ph+=dt;
   const px=g.x+Math.cos(g.cap)*q.ox+Math.sin(g.cap)*q.oz,pz=g.z-Math.sin(g.cap)*q.ox+Math.cos(g.cap)*q.oz;
   if(q.etat==='nage'){const h=Math.sin(q.ph*2.2),vis=Math.max(0,h);m.position.set(px,MER-.0007+.0009*vis,pz);m.rotation.set(-.3*Math.cos(q.ph*2.2),g.cap,0);m.userData.queue.rotation.x=.3*Math.sin(q.ph*6);
    q.proch-=dt;if(q.proch<=0&&d<7){q.etat='saut';q.u=0;q.proch=rnd(7,20);}}
   else{q.u+=dt/1.4;const u=Math.min(1,q.u),hh=.0042*(1-Math.pow(2*u-1,2));m.position.set(px+Math.sin(g.cap)*u*.004,MER-.0004+hh,pz+Math.cos(g.cap)*u*.004);m.rotation.set(-(.8-1.6*u),g.cap,Math.sin(u*6.28)*.6);
    if(u<.1&&!q.sp){q.sp=true;onde(px,pz);if(d<1.3)son&&son.plouf();}
    if(u>=1){q.etat='nage';q.sp=false;jet(px,pz,MER+.001,.006,2);onde(px,pz);if(d<1.3)son&&son.plouf();}}}}

 // ---------- Oiseaux de mer en groupes ----------
 const NFL=2,PER_FL=small?7:12,wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute([0,0,.0004,.0011,0,0,0,0,-.0004],3));wg.computeVertexNormals();
 const wgR=wg.clone();wgR.scale(-1,1,1);
 const mAile=new T.MeshBasicMaterial({color:0xf4f3ee,side:T.DoubleSide});
 const aG=new T.InstancedMesh(wg,mAile,NFL*PER_FL),aD=new T.InstancedMesh(wgR,mAile,NFL*PER_FL);aG.frustumCulled=aD.frustumCulled=false;s.add(aG,aD);
 const FL=[];for(let i=0;i<NFL;i++){const b=BANCS[Math.floor(rng()*BANCS.length)];FL.push({cx:b.x,cz:b.z,r:rnd(.35,.6),a:rng()*6.28,sens:i?1:-1,y:rnd(.012,.02)});}
 function majOiseaux(t,dt){let k=0;FL.forEach(f=>{f.a+=f.sens*.2/f.r*dt;for(let i=0;i<PER_FL;i++,k++){const lag=(i%2?1:-1)*Math.ceil(i/2)*.05,lat=Math.ceil(i/2)*.009*(i%2?1:-1);const a=f.a-f.sens*lag/f.r,r=f.r+lat;const x=f.cx+Math.cos(a)*r,z=f.cz+Math.sin(a)*r,cap=Math.atan2(-Math.sin(a)*f.sens,Math.cos(a)*f.sens);
   const fl=Math.sin(t*9+i*1.3)*.7;D.position.set(x,f.y+Math.sin(t*.6+i)*.002,z);D.rotation.order='YXZ';D.rotation.set(0,cap,fl);D.scale.setScalar(1);D.updateMatrix();aG.setMatrixAt(k,D.matrix);D.rotation.set(0,cap,-fl);D.updateMatrix();aD.setMatrixAt(k,D.matrix);}});
  aG.instanceMatrix.needsUpdate=aD.instanceMatrix.needsUpdate=true;}

 // ---------- Poussières des courants ascendants : des grains de lumière qui montent le long des pentes ----------
 const NM=small?70:140,mg=new T.BufferGeometry(),mp=new Float32Array(NM*3),MO=[];for(let i=0;i<NM;i++){MO.push({x:0,y:-9,z:0,v:0,t:9,g:0});mp[i*3+1]=-9;}
 mg.setAttribute('position',new T.BufferAttribute(mp,3));const poussiere=new T.Points(mg,new T.PointsMaterial({color:0xfff0c0,size:.0016,sizeAttenuation:true,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending,fog:false}));poussiere.frustumCulled=false;s.add(poussiere);
 function majPoussiere(dt){if(!poussiere.visible)return;const fx=Math.sin(E.cap),fz=Math.cos(E.cap);let tries=5;
  for(const q of MO){if(q.t>=q.life||q.life===undefined){if(tries-->0&&Math.random()<.7){const a=rnd(.05,.34),l=rnd(-.2,.2),x=E.x+fx*a+fz*l,z=E.z+fz*a-fx*l,g=solKm(x,z);if(g>.05&&pente(x,z)>.26&&E.y-g<.45){q.x=x;q.z=z;q.g=g;q.y=g+rnd(.002,.02);q.t=0;q.life=rnd(3,6);q.v=rnd(.025,.06);}else q.t=9,q.life=0;}else if(q.life===undefined)q.life=0;}
   if(q.t<q.life){q.t+=dt;q.y+=q.v*dt;q.x+=Math.sin(q.t*1.3+q.z*20)*.002*dt*10;}}
  for(let i=0;i<NM;i++){const q=MO[i];mp[i*3]=q.x;mp[i*3+1]=q.t<q.life?q.y:-9;mp[i*3+2]=q.z;}mg.attributes.position.needsUpdate=true;}

 // zones occupées (maisons, route, champs) : la flore les laisse libres
 const OCC=new Set();const cle=(x,z)=>Math.round(x/.03)+','+Math.round(z/.03);
 const marque=(x,z,r)=>{for(let a=-r;a<=r;a+=.03)for(let b=-r;b<=r;b+=.03)OCC.add(cle(x+a,z+b));};
 MAIS.forEach(m=>marque(m[0],m[1],.03));(AVANT_COLONISATION?[]:SITES).forEach(q=>{const n=VIV.VILLAGES.TAILLE[q.id]||0;if(n>=14)for(let a=-.5;a<=.5;a+=.03)for(let b=-.5;b<=.5;b+=.03)if(Math.hypot(a,b)<.1+Math.sqrt(n)*.02)OCC.add(cle(q.x+a,q.z+b));});pts.forEach(p=>marque(p[0],p[1],.015));CAN.forEach(p=>marque(p[0],p[1],p[2]*.75));
 const occupe=(x,z)=>OCC.has(cle(x,z));
 // ---------- Boucle ----------
 baleinesVis();
 function maj(t,dt,phase,c,son){ // c : couleurs du ciel (VOL.ciel)
  majNuages(t,dt,phase);UC.uT.value=t;UC.uFog.value.copy(s.fog.color);UC.uNear.value=s.fog.near;UC.uFar.value=s.fog.far;UC.uLum.value=.55+.55*Math.min(1,c.intensiteCiel/1.65);UC.uBrun.value=ST.saison.id==='hiver'||ST.saison.id==='automne'?.35:.1;
  s.fog.far=13.5-3.5*ST.saison.brume*(.5+.5*(1-phase));
  majPoissons(t);majBaleines(t,dt,son);majDauphins(t,dt,son);majOiseaux(t,dt);majPoussiere(dt);}
 return {maj,occupe,setSaison,ST,BAL,DAU,GRP,MAIS,CAN,pts,nuages,cane,corps,get saison(){return ST.saison;}};
}
