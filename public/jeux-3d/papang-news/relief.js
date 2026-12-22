// Relief du jeu « Paille-en-queue » : cascades (rubans d'eau animés et brume au pied) et coulées de lave noires.
// Les données (lieux, hauteurs, sources des coulées) et la descente de pente sont dans le cœur de KwFX (VOL.RELIEF) ; ici, seulement le dessin.
import * as T from './lib/kwworld-marcheur/three-kw.js';
import {creerBassins} from './bassins.js';
import {creerCuvettes} from './cuvettes.js';
import * as EAU from './eau3d.js';

export function creerRelief({scene,camera,host,W,H,KM,EX,land,solKm,VOL,geoLL,small}){
 const R=VOL&&VOL.RELIEF;if(!R)return {maj(){},suivre(){return null;},proche(){return 0;},arc(){},cascades:[]};
 const px2w=(px,py)=>[(px-W/2)*KM,(py-H/2)*KM];

 // ---------- coulées de lave : tracées sur la plus forte pente, de la source jusqu'à la mer ----------
 {const tr=host.terrain;if(tr&&tr.lavaCv){const cv=tr.lavaCv,c=cv.getContext('2d'),S=cv.width/W;c.clearRect(0,0,cv.width,cv.height);c.lineCap='round';c.lineJoin='round';
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  R.COULEES.forEach((f,fi)=>{const [px,py]=geoLL(f.lat,f.lon);const chemin=R.descendre(land,px,py,1500,.8);if(chemin.length<8)return;
   const n=chemin.length,frais=fi>=2?255:0;
   for(let passe=0;passe<3;passe++){c.beginPath();chemin.forEach(([x,y],i)=>{const j=passe?(rnd()-.5)*1.4:0;i?c.lineTo((x+j)*S,(y+j)*S):c.moveTo((x+j)*S,(y+j)*S);});
    c.strokeStyle=`rgba(255,${frais},0,${passe?.5:1})`;c.lineWidth=Math.max(1,f.large*3*S*(passe?1.4:1));c.stroke();}
   // elle s'élargit en arrivant : bras et éventail près de la côte
   for(let i=Math.floor(n*.55);i<n;i+=2){const [x,y]=chemin[i],k=(i-n*.55)/(n*.45);c.fillStyle=`rgba(255,${frais},0,.55)`;c.beginPath();c.arc((x+(rnd()-.5)*3)*S,(y+(rnd()-.5)*3)*S,(f.large*3*(.8+2.2*k)+rnd()*2)*S,0,7);c.fill();}
   const [ex,ey]=chemin[n-1];c.fillStyle=`rgba(255,${frais},0,.9)`;c.beginPath();c.arc(ex*S,ey*S,f.large*5*S,0,7);c.fill();});
  const [cx,cy]=geoLL(R.CRATERE.lat,R.CRATERE.lon);c.fillStyle='rgba(255,255,0,.95)';c.beginPath();c.arc(cx*S,cy*S,R.CRATERE.rayon*S,0,7);c.fill();
  tr.lavaTex.needsUpdate=true;}}

 // ---------- cascades ----------
 const motif=document.createElement('canvas');motif.width=64;motif.height=128;
 {const c=motif.getContext('2d');c.clearRect(0,0,64,128);c.fillStyle='rgba(255,255,255,.4)';c.fillRect(0,0,64,128);for(let i=0;i<22;i++){const x=3+Math.random()*58,w=.8+Math.random()*2.6,y0=Math.random()*128,l=30+Math.random()*80;const g=c.createLinearGradient(0,y0,0,y0+l);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.35,`rgba(255,255,255,${.5+Math.random()*.5})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x,y0,w,l);c.fillRect(x,y0-128,w,l);}
  const m=c.createLinearGradient(0,0,64,0);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.18,'rgba(0,0,0,1)');m.addColorStop(.82,'rgba(0,0,0,1)');m.addColorStop(1,'rgba(0,0,0,0)');c.globalCompositeOperation='destination-in';c.fillStyle=m;c.fillRect(0,0,64,128);}
 const brumeC=document.createElement('canvas');brumeC.width=brumeC.height=64;{const c=brumeC.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}
 const brumeTex=new T.CanvasTexture(brumeC);
 const liste=[];
 const ARC={d:new T.Vector3(),mesh:null};
 {const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d'),gr=g.createRadialGradient(128,128,100,128,128,127);
  [['rgba(255,60,60,0)',0],['rgba(255,70,60,.7)',.08],['rgba(255,170,40,.8)',.24],['rgba(255,240,90,.8)',.4],['rgba(90,220,110,.8)',.56],['rgba(80,170,255,.8)',.72],['rgba(150,90,230,.7)',.9],['rgba(150,90,230,0)',1]].forEach(([c,o])=>gr.addColorStop(o,c));g.fillStyle=gr;g.fillRect(0,0,256,256);
  const tx=new T.CanvasTexture(cv),ge=new T.RingGeometry(.0001,1,64,1,0,Math.PI);
  // l'anneau est dessiné dans le plan XY : l'UV doit couvrir le disque entier
  const uv=ge.attributes.uv,po=ge.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,po.getX(i)*.5+.5,po.getY(i)*.5+.5);
  ARC.mesh=new T.Mesh(ge,new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide,opacity:0}));ARC.mesh.visible=false;ARC.mesh.frustumCulled=false;ARC.mesh.renderOrder=6;scene.add(ARC.mesh);}
 // Cheminement des chutes (12 déc. 2026) : (1) le ruban s'arrête exactement quand la chute a perdu sa hauteur annoncée (avant : jusqu'au pas suivant, soit 20 à 30 % de trop) ; (2) il s'arrête aussi si la descente n'avance plus (cuvette du relief : avant, Grand Galet, Niagara, Trou Noir, Grand Bassin et l'Anse des Cascades étaient des rubans plats de 5,5 km) ; (3) un chemin déjà tracé (fond de rivière) peut être donné. ?cascades=ancien pour l'ancien tracé.
 const ANCIEN=/[?&]cascades=ancien\b/.test(location.search);
 const VISI=/[?&]visib=0\b/.test(location.search)?1:1.3;   // largeur et hauteur des rubans d'eau (cascades et rivières)
 const densifier=ch=>{const o=[ch[0]];for(let i=1;i<ch.length;i++){const a=ch[i-1],b=ch[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.3));for(let k=1;k<=n;k++){const t=k/n;o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}}return o;};
 const faire=(d,px,py,remonte,chemin0)=>{
  if(remonte)for(let k=0;k<14;k++){const gx=land(px+1,py)-land(px-1,py),gy=land(px,py+1)-land(px,py-1),n=Math.hypot(gx,gy)||1;px+=gx/n*.35;py+=gy/n*.35;}   // on remonte un peu : la cascade commence en haut
  const chemin=chemin0?densifier(chemin0):R.descendre(land,px,py,260,.3),m0=chemin[0][2],pts=[];
  if(ANCIEN){for(const q of chemin){pts.push(q);if(m0-q[2]>=d.haut)break;}}
  else for(let i=0;i<chemin.length;i++){const q=chemin[i];
   if(i>0&&m0-q[2]>=d.haut){const p=chemin[i-1],cible=m0-d.haut,f=(p[2]-q[2])>1e-6?(p[2]-cible)/(p[2]-q[2]):1;pts.push(f>0&&f<1?[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,cible]:q);break;}
   pts.push(q);
   if(i>=14&&chemin[i-14][2]-q[2]<.6){pts.pop();break;}   // la descente n'avance plus : fin du ruban
   if(i>=70)break;}   // jamais plus de 70 pas de 0,02 km
  if(pts.length<3){if(ANCIEN||pts.length<2)return;const a=pts[0],b=pts[pts.length-1];pts.splice(1,0,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]);}
  // Relief creusé (12 déc. 2026) : si le sol lissé ne montre pas la chute, on crée la marche dans le terrain (monde.js, KwTerrain) avant de poser le ruban.
  let creuse=false;
  if(!ANCIEN&&window.KwTerrain&&d.haut>=20&&!String(d.id).startsWith('ruisseau')){const A=pts[0],B=pts[pts.length-1],[ax,az]=px2w(A[0],A[1]),[bx2,bz2]=px2w(B[0],B[1]),vv=(d.haut||0)*EX/1000;
   if(Math.max(0,solKm(ax,az))-Math.max(0,solKm(bx2,bz2))<vv*.5){const r=window.KwTerrain.creuser(pts.map(q=>px2w(q[0],q[1])),vv);if(r&&r.n)creuse=true;}}
  const pos=[],uv=[],idx=[],larg=d.large/1000/2*(small?1.6:1.4);
  pts.forEach((q,i)=>{const nxt=pts[Math.min(pts.length-1,i+1)],prv=pts[Math.max(0,i-1)];let dx=nxt[0]-prv[0],dz=nxt[1]-prv[1];const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
   const [wx,wz]=px2w(q[0],q[1]),g0=solKm(wx,wz),sx=-dz*larg*VISI,sz=dx*larg*VISI,ox=dx*.0018,oz=dz*.0018;
   // Visibilité (15 déc. 2026) : le terrain rendu est à mailles de 214 m, il passe par endroits au-dessus du ruban ; on le pose au plus haut du sol voisin (rayon 0,1 km) plus 4 m. ?visib=0 pour l'ancienne hauteur.
   let g=g0;if(VISI>1)for(const[ex,ez]of[[.1,0],[-.1,0],[0,.1],[0,-.1]])g=Math.max(g,solKm(wx+ex,wz+ez));
   const y=Math.max(0,g)+(VISI>1?.004:.0025);
   pos.push(wx+sx+ox,y,wz+sz+oz,wx-sx+ox,y,wz-sz+oz);uv.push(0,i,1,i);if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
  // v = distance le long de la chute (répétition du motif)
  const nPts=pts.length,haute=(pts[0][2]-pts[nPts-1][2])*EX/1000;uv.length=0;pts.forEach((q,i)=>{const v=i/(nPts-1)*Math.max(1,haute/.1);uv.push(0,v,1,v);});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeBoundingSphere();
  const tex=new T.CanvasTexture(motif);tex.wrapS=T.ClampToEdgeWrapping;tex.wrapT=T.RepeatWrapping;
  const matC=EAU.actif?EAU.matCascade(Math.max(1,haute/.1)):null;if(matC)matC.uniforms.uOp.value=.95;
  let mesh=new T.Mesh(geo,matC||new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mesh.frustumCulled=false;mesh.renderOrder=3;
  // KwFX Paysages (22 déc. 2026) : la bande blanche unique devient un voile en plusieurs filets, sur une roche mouillée bordée de mousse. ?paysages=0 rend l'ancien ruban.
  let pay=null;if(host.paysages&&nPts>2){try{const ch=[];for(let i=0;i<nPts;i++)ch.push([(pos[i*6]+pos[i*6+3])/2,pos[i*6+1],(pos[i*6+2]+pos[i*6+5])/2]);
   const voile=d.id==='voile',ruis=String(d.id).startsWith('ruisseau');pay=host.paysages.voile(T,{chemin:ch,large:larg*VISI*(voile?2.4:1.35),haut:haute,brins:voile?8:ruis?2:haute>.12?5:4,petit:small,graine:(liste.length*7.31)%50});geo.dispose();mesh=pay.eau;mesh.frustumCulled=true;scene.add(pay.roche);}catch(e){console.warn('voile',e);pay=null;}}
  scene.add(mesh);
  const bas=pts[nPts-1],[bx,bz]=px2w(bas[0],bas[1]),by=Math.max(0,solKm(bx,bz));
  const brumes=[];for(let k=0;k<3;k++){const sp=new T.Sprite(new T.SpriteMaterial({map:brumeTex,transparent:true,depthWrite:false,opacity:.26,fog:true}));sp.position.set(bx+(k-1)*.01,by+.012+k*.006,bz+(k%2?.008:-.008));sp.scale.setScalar(.09+k*.03);sp.renderOrder=4;scene.add(sp);brumes.push(sp);}
  // embruns : gouttelettes qui jaillissent au pied, montent, s'écartent et s'effacent (bouffées blanches additives)
  const NP=small?22:44,ph=new Float32Array(NP),sd=new Float32Array(NP*3),pp=new Float32Array(NP*3),cc=new Float32Array(NP*3);
  for(let k=0;k<NP;k++){ph[k]=Math.random();sd[k*3]=Math.random()-.5;sd[k*3+1]=.6+Math.random()*.8;sd[k*3+2]=Math.random()-.5;}
  const gp=new T.BufferGeometry();gp.setAttribute('position',new T.BufferAttribute(pp,3));gp.setAttribute('color',new T.BufferAttribute(cc,3));
  const pts3=new T.Points(gp,new T.PointsMaterial({map:brumeTex,size:small?.05:.04,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending,fog:false}));pts3.frustumCulled=false;pts3.renderOrder=5;scene.add(pts3);
  const haut0=pts[0];let [hx,hz]=px2w(haut0[0],haut0[1]),hy=Math.max(by+.003,Math.max(0,solKm(hx,hz)));
  // Chute que le relief lissé du jeu ne peut pas montrer (12 déc. 2026) : le sol rendu est lissé, une chute de 25 à 60 m n'y laisse que quelques mètres de pente. Si le sol perd moins de la moitié de la hauteur annoncée, le ruban plat est caché et la chute est dessinée au pied par la paroi et le rideau d'eau du bassin (comme les bassins réels), le filet lointain devient vertical. ?cascades=ancien pour l'ancien dessin.
  const voulu=(d.haut||0)*EX/1000,surPlace=!ANCIEN&&!creuse&&d.haut>=20&&!String(d.id).startsWith('ruisseau')&&(hy-by)<voulu*.5;
  if(surPlace){hy=by+voulu;hx=bx;hz=bz;mesh.visible=false;if(pay)pay.roche.visible=false;}
  const eau=Math.min(1,.45+Math.max(haute,surPlace?voulu:0)*1.2);
  liste.push({d,tex,matC:pay?null:matC,pay,mesh,brumes,bx,bz,by,hx,hz,hy,paroi:surPlace,creuse,vu:false,v:Math.random(),ligne:pts.map(q=>px2w(q[0],q[1])),demi:larg,emb:{pts3,ph,sd,pp,cc,NP,eau,larg}});};
 // Calage des chutes nommées sur le relief (10 déc. 2026) : le point des sources web tombe parfois sur un replat (Voile de la Mariée à 694 m au lieu de 520, Bras de Caverne sans dénivelé). On cherche, dans un rayon de 1 km (20 px), le départ dont la descente donne la hauteur annoncée, à l'altitude de pied annoncée quand elle est connue. ?cascades=brut pour l'ancien placement.
 // Données : Voile = pied vers 512-542 m (Visorando, Wikipédia ~520 m), sources du rempart à 1000-1100 m (Michon, HAL) ; Biberon = bassin vers 1000-1015 m, ~250 m de haut (Routard, Michelin, Visorando) ; Bras de Caverne 300 m le plus grand saut, Mazerin 270 m (Wondermondo).
 const CALAGE={voile:{pied:520,haut:400},biberon:{pied:1010,haut:250,tol:140,min:.55},caverne:{haut:300},mazerin:{haut:270}};
 const calerChute=(d,px0,py0)=>{const c=CALAGE[d.id];if(!c||/[?&]cascades=brut\b/.test(location.search))return null;
  let best=null;const RR=20;
  for(let dy=-RR;dy<=RR;dy+=2)for(let dx=-RR;dx<=RR;dx+=2){const d2=Math.hypot(dx,dy);if(d2>RR)continue;const qx=px0+dx,qy=py0+dy;
   const ch=R.descendre(land,qx,qy,260,.3),m0=ch[0][2];let drop=0,pied=m0;for(const q of ch){drop=m0-q[2];pied=q[2];if(drop>=c.haut)break;}
   if(drop<c.haut*(c.min||.85)||m0<=30)continue;
   const ep=c.pied?Math.abs(pied-c.pied):0;if(c.pied&&ep>(c.tol||70))continue;
   const sc=d2+ep*.15-(Math.min(drop,c.haut*1.2)-c.haut)*.01;if(!best||sc<best.sc)best={sc,px:qx,py:qy,drop:Math.round(drop),pied:Math.round(pied),ecartM:Math.round(d2*50)};}
  return best;};
 R.CASCADES.forEach(d=>{let [px,py]=geoLL(d.lat,d.lon),rem=true;const k=calerChute(d,px,py);
  if(k){px=k.px;py=k.py;rem=false;d.calage=k;d.haut=Math.max(d.haut||0,CALAGE[d.id].haut);}
  faire(d,px,py,rem);});

 // ---------- rivières et cascades de toute l'île : réseau déduit du relief par le cœur (VOL.RELIEF.reseau), jamais dessiné à la main ----------
 // L'Enclos du volcan et ses coulées sont déclarés secs : l'eau s'y infiltre dans la lave poreuse, il n'y a pas de rivière.
 const [cxL,cyL]=geoLL(R.CRATERE.lat,R.CRATERE.lon);
 const sec=(px,py)=>{const dx=px-cxL,dy=py-cyL;return Math.hypot(dx*.8,dy)<120||(dx>0&&dx<300&&Math.abs(dy)<75);};
 let NET={rivieres:[],chutes:[]};
 // Rivières réelles (KwFX_HYDRO.COURS) tracées au fond de vallée entre leurs points publiés ; le réseau déduit du relief ne sert plus que de secours
 const HY0=window.KwFX_HYDRO;let reel=false;
 // Relief réel Copernicus (15 déc. 2026) : les rivières ne sont plus tracées entre quelques points publiés approximatifs (« ~ ») mais déduites de l'écoulement de l'eau sur le vrai relief (remplissage des cuvettes, accumulation amont) ; les chutes sont les vraies marches du lit. `?rivieres=anciennes` rend l'ancien tracé.
 const RELREEL=new URLSearchParams(location.search).get('carte')!=='ancienne'&&!/[?&]rivieres=anciennes\b/.test(location.search);
 // Carte de la Simulation de l'île (17 déc. 2026) : rivières, chutes et bassins relevés sur la carte fournie par KWélafé (carte-sim-data.js, généré par outils/papang-carte-sim/build.py), posés au fond de vallée du relief de cette carte. ?carte=copernicus (ancien relief Copernicus) ou ?rivieres=calcul rendent le réseau déduit du relief.
 const SIM=window.KwCarteSim&&RELREEL&&new URLSearchParams(location.search).get('carte')!=='copernicus'&&!/[?&]rivieres=calcul\b/.test(location.search);
 if(SIM){NET={rivieres:window.KwCarteSim.rivieres.map(r=>({id:r.id,nom:r.nom,pts:r.pts.map(p=>p.slice()),debit:r.debit})),chutes:[],maille:3};reel=true;console.log('Rivières de la carte de la Simulation de l\'île : '+NET.rivieres.length);}
 else if(RELREEL){try{NET=R.reseau(land,{W,H,sec,maille:3,seuil:small?260:200,maxChutes:small?24:44,chuteMin:40});reel=false;console.log('Rivières déduites du relief réel : '+NET.rivieres.length+', chutes calculées : '+NET.chutes.length);}catch(e){console.warn('réseau réel',e);}}
 if(!RELREEL&&HY0&&HY0.tracer&&!/[?&]rivieres=calcul\b/.test(location.search)){try{const rap=[],rv=HY0.tracer(land,W,H,geoLL,HY0.COURS,{debit:small?520:700,rapport:rap});if(rap.length)console.warn('rivières non tracées',JSON.stringify(rap));if(rv.length>=8){NET={rivieres:rv,chutes:[],maille:4};reel=true;}}catch(e){console.warn('rivières réelles',e);}}
 if(!reel&&!(RELREEL&&NET.rivieres.length)){try{NET=R.reseau(land,{W,H,sec,seuil:small?150:110,maxChutes:small?18:34});}catch(e){console.warn('réseau',e);}}
 // Rivières creusées : gorge de roche, trou dans le terrain, eau qui coule, rochers de berge (module du cœur de KwFX : commun/kwelafe-fx-riviere.js)
const EMB=!/[?&]embouchure=ancien\b/.test(location.search);let coupe=0;
  const coupeMer=S=>{if(!EMB)return S;for(let i=2;i<S.length;i++){const q=S[i],e=q.levre+q.tablier;if(Math.min(solKm(q.x,q.z),solKm(q.x+q.nx*e,q.z+q.nz*e),solKm(q.x-q.nx*e,q.z-q.nz*e))<.001){coupe+=S.length-i;return S.slice(0,i);}}return S;};
 const RV=window.KwFX_RIVIERE;let GORGES=null,RSEC=[];
 if(RV&&NET.rivieres.length){
  RSEC=NET.rivieres.map(rv=>RV.sections(rv.pts,{px2w,sol:solKm,petit:small})).filter(S=>S.length>1);
  // Gorge coupée avant la mer (12 déc. 2026) : à l'embouchure (Bleu Sainte-Anne, Pirogue), la gorge avançait sur l'eau. On s'arrête à la première section dont la lèvre ou le tablier touche le niveau de la mer (sol sous 1 m). ?embouchure=ancien pour l'ancien tracé.
  RSEC=RSEC.map(coupeMer).filter(S=>S.length>1);
  // Berges (10 déc. 2026) : là où le sol tombe de plus de 12 m à moins de 28 m de l'eau, le côté bas est remonté en replat (au plus 67 m), pour que la rivière ne flotte plus. ?berges=0 coupe.
  let retirerPerches=()=>{};
  if(!/[?&]berges=0\b/.test(location.search)){try{
   const tm=host.terrain&&host.terrain.mesh;if(tm){const g=tm.geometry,at=g.attributes.position,nx=g.parameters.widthSegments,ny=g.parameters.heightSegments,sp=(W-1)*KM/nx,r=sp*1.15,cible=new Map();let nb=0;
    RSEC.forEach(S=>S.forEach(q=>{const yc=solKm(q.x,q.z);let m=0;for(const d of[.01,.02,.04])m=Math.max(m,yc-solKm(q.x+q.nx*d,q.z+q.nz*d),yc-solKm(q.x-q.nx*d,q.z-q.nz*d));q.perche=m>=.115;if(m<.0162)return;nb++;
     const cx=Math.round((q.x/KM+W/2)/(W-1)*nx),cy=Math.round((q.z/KM+H/2)/(H-1)*ny),k=Math.ceil(r/sp)+1;
     for(let iy=cy-k;iy<=cy+k;iy++)for(let ix=cx-k;ix<=cx+k;ix++){if(ix<0||iy<0||ix>nx||iy>ny)continue;const vx=(ix/nx*(W-1)-W/2)*KM,vz=(iy/ny*(H-1)-H/2)*KM,dx=vx-q.x,dz=vz-q.z,d=Math.abs(dx*q.nx+dz*q.nz),al=Math.abs(dx*q.dx+dz*q.dz);if(d>r||al>sp*1.2)continue;
      const i=iy*(nx+1)+ix,cur=at.getY(i),t=yc-.004-d*.1;if(t>cur&&t-cur<.12&&(!cible.has(i)||cible.get(i)<t))cible.set(i,t);}}));
    cible.forEach((t,i)=>at.setY(i,t));if(cible.size){at.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}
    console.log('Berges : '+nb+' sections, '+cible.size+' sommets remontés');
    // tronçons restés perchés après les berges (le sol reste plus bas que l'eau de plus de 18 m de chaque côté) : on les retire au lieu de laisser flotter l'eau ; la rivière est coupée à cet endroit (?perches=1 pour les garder)
    retirerPerches=()=>{if(!/[?&]perches=1\b/.test(location.search)){let cut=0;const R2=[];const hautSurCote=q=>{const yc=solKm(q.x,q.z);let m=0;for(const d of[.01,.02,.04])m=Math.max(m,yc-solKm(q.x+q.nx*d,q.z+q.nz*d),yc-solKm(q.x-q.nx*d,q.z-q.nz*d));return m;};
     RSEC.forEach(S=>{let run=[];const fin=()=>{if(run.length>1)R2.push(run);run=[];};S.forEach(q=>{if(hautSurCote(q)>=.025){cut++;fin();}else run.push(q);});fin();});if(cut){RSEC=R2;console.log('Tronçons perchés retirés : '+cut);}}};if(!SIM)retirerPerches();}
  }catch(e){console.warn('berges',e);}}
  // Lit creusé dans le relief (15 déc. 2026) : le terrain rendu (mailles de 214 m) passait par endroits au-dessus de l'eau. Le niveau de chaque rivière est rendu descendant de la source à la mer (minimum glissant du sol), puis le terrain autour est abaissé à ce niveau, avec des berges qui remontent en pente douce (18 %) : l'eau repose sur la carte. Le terrain n'est jamais relevé, et jamais abaissé sous la mer. ?lit=0 coupe.
    if(!/[?&]lit=0\b/.test(location.search)){try{
   const tm=host.terrain&&host.terrain.mesh;if(tm&&RSEC.length){const g=tm.geometry,at=g.attributes.position,nx=g.parameters.widthSegments,ny=g.parameters.heightSegments,sp=(W-1)*KM/nx,RC=.3,k=Math.ceil(RC/sp)+1,cible=new Map();let abaisses=0,profMax=0,nCrete=0;const CAPL=SIM?.3:.08;const CRETE0=/[?&]crete=0\b/.test(location.search);
    RSEC.forEach(S=>{let lv=1e9;const niv=S.map(q=>{let g=solKm(q.x,q.z);
      // Rivière sur une crête (17 déc. 2026) : si le sol des deux côtés est plus bas que le centre (de 3 à 40 m), le niveau de l'eau descend au plus haut des deux sols latéraux, sinon l'eau resterait au-dessus de la carte, comme sur une digue. Au-delà de 40 m, c'est un tronçon perché : il est coupé plus haut. ?crete=0 coupe.
      if(!CRETE0){const o=(q.levre||.03)+(q.tablier||.02),gs=Math.max(solKm(q.x+q.nx*o,q.z+q.nz*o),solKm(q.x-q.nx*o,q.z-q.nz*o));if(g-gs>.003&&g-gs<.04){g=gs;nCrete++;}}
      lv=Math.min(lv,Math.max(.0008,g));return lv;});
     S.forEach((q,i)=>{if(solKm(q.x,q.z)-niv[i]>(SIM?.25:.06))return;const L=niv[i]-.0015,w=Math.max(.03,(q.larg||.02)*1.2),cx=Math.round((q.x/KM+W/2)/(W-1)*nx),cy=Math.round((q.z/KM+H/2)/(H-1)*ny);
      for(let iy=cy-k;iy<=cy+k;iy++)for(let ix=cx-k;ix<=cx+k;ix++){if(ix<0||iy<0||ix>nx||iy>ny)continue;const vx=(ix/nx*(W-1)-W/2)*KM,vz=(iy/ny*(H-1)-H/2)*KM,d=Math.hypot(vx-q.x,vz-q.z);if(d>RC)continue;
       const j=iy*(nx+1)+ix,cur=at.getY(j);if(cur<=.0008)continue;const t=Math.max(.0006,cur-CAPL,L+.18*Math.max(0,d-w));if(t<cur-.0005&&(!cible.has(j)||cible.get(j)>t))cible.set(j,t);}});});
    cible.forEach((t,j)=>{profMax=Math.max(profMax,at.getY(j)-t);at.setY(j,t);abaisses++;});
    if(abaisses){at.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}
    console.log('Lit des rivières creusé : '+abaisses+' sommets abaissés, au plus '+Math.round(profMax*1000)+' m');if(nCrete)console.log('Rivières sur une crête : '+nCrete+' sections ramenées au sol latéral');}
  }catch(e){console.warn('lit',e);}}
  // Avec la carte de la Simulation de l'île, les tronçons perchés ne sont retirés qu'après le creusement du lit (le terrain est d'abord abaissé jusqu'à 300 m, au lieu de couper la rivière).
  if(SIM)retirerPerches();
 }
 // Plancher recalé (11 déc. 2026) : le plancher de monde.js est calculé sur la carte de hauteurs ; par endroits (grandes gorges, Grand Étang) le terrain réel descend plus bas, et le plancher le recouvrait d'une bande noire. On l'abaisse sous le terrain réel (jamais vers le haut). ?plancher=0 coupe.
 if(!/[?&]plancher=0\b/.test(location.search)){try{const pm=scene.getObjectByName('plancher');if(pm){const at=pm.geometry.attributes.position,n=at.count,pas=(W-1)*KM/Math.floor((W-1)/8)*.75;let bas=0;
  for(let i=0;i<n;i++){const x=at.getX(i),z=at.getZ(i),y0=at.getY(i);if(y0<=-.4)continue;let mn=1e9;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const v=solKm(x+dx*pas,z+dz*pas);if(v<mn)mn=v;}
   const y=mn-.006;if(y<y0){at.setY(i,y);bas++;}}
  if(bas){at.needsUpdate=true;pm.geometry.computeVertexNormals();pm.geometry.computeBoundingSphere();console.log('Plancher abaissé : '+bas+' sommets');}}}catch(e){console.warn('plancher',e);}}
 // La gorge est construite après la pose des bassins (11 déc. 2026) : là où un bassin est dans le lit, la gorge s'élargit en vasque (plus de cuvette posée par-dessus qui coupait la rivière). ?vasques=0 coupe l'élargissement.
 let gorgesFaites=false,RIBSURF=null;
 const faireGorges=lieux=>{if(gorgesFaites||!(RV&&NET.rivieres.length&&RSEC.length))return;gorgesFaites=true;
  // Lacs (11 déc. 2026) : un bassin large (Grand Étang) n'est pas traversé par une gorge, qui y dessinait une spirale. Le ruisseau s'arrête au bord du lac (entrée) et repart de l'autre bord (sortie).
  if(lieux){const grands=lieux.filter(b=>b.riv&&b.r>=.1);grands.forEach(b=>{b.canaux=[];RSEC.forEach(S=>{let cur=[];const fin=()=>{if(cur.length>=2)b.canaux.push(cur);cur=[];};S.forEach(q=>{if(Math.hypot(q.x-b.x,q.z-b.z)<b.r*3.65)cur.push({x:q.x,z:q.z});else fin();});fin();});});
   if(grands.length){const R5=[];RSEC.forEach(S=>{let run=[];const dedans=q=>grands.some(b=>Math.hypot(q.x-b.x,q.z-b.z)<b.r*3.4);const fin=()=>{if(run.length>=3)R5.push(run);run=[];};S.forEach(q=>{if(dedans(q))fin();else run.push(q);});fin();});RSEC=R5;}}
  let nv=0;if(lieux&&!/[?&]vasques=0\b/.test(location.search)){const sm=t=>t*t*(3-2*t);
   lieux.filter(b=>b.riv&&b.r<.1).forEach(b=>{let touche=false;RSEC.forEach(S=>S.forEach(q=>{const d=Math.hypot(q.x-b.x,q.z-b.z),f=1-sm(Math.min(1,Math.max(0,(d-b.r*.9)/(b.r*1.5))));if(f<=0)return;
     const cible=b.r*.85,nb=q.bas+Math.max(0,cible-q.bas)*f,dv=nb-q.bas;if(dv<=0)return;q.bas=nb;q.levre+=dv;q.larg=Math.max(q.larg,nb);touche=true;}));if(touche)nv++;});}
  // Les rivières ne franchissent pas de crête (11 déc. 2026) : là où le sol de la rivière dépasse de plus de 45 m son point le plus bas déjà passé, le tronçon est retiré (l'eau ne remonte pas) ; elle reprend plus bas quand le sol redescend. ?crete=0 coupe.
  if(!/[?&]crete=0\b/.test(location.search)){let cut=0;const R3=[];
   const prot=q=>lieux&&lieux.some(b=>b.riv&&Math.hypot(q.x-b.x,q.z-b.z)<b.r*2.5);
   RSEC.forEach(S=>{let run=[],rm=1e9,gap=false,lm=1e9;const fin=()=>{if(run.length>=3)R3.push(run);run=[];};
    S.forEach(q=>{const g=solKm(q.x,q.z),p=prot(q);
     if(!gap){if(g<=rm+.045||p){run.push(q);if(g<rm)rm=g;}else{gap=true;lm=rm;fin();cut++;}}
     else if(g<=lm||p){gap=false;run=[q];rm=g;}else cut++;});fin();});
   if(cut){RSEC=R3;console.log('Franchissements de crête retirés : '+cut+' sections');}}
  // Embouchures adoucies (11 déc. 2026) : sur les 0,3 km avant la mer, la gorge s'amincit (largeur, parois, profondeur) au lieu de s'arrêter net. ?embouchures=0 coupe.
  if(!/[?&]embouchures=0\b/.test(location.search)){const sm=t=>t*t*(3-2*t);let ne=0;RSEC.forEach(S=>{const e=S[S.length-1];if(!e||solKm(e.x,e.z)>.03)return;ne++;
   S.forEach(q=>{const f=Math.min(1,Math.max(0,(e.L-q.L)/.35));if(f>=1)return;if(lieux&&lieux.some(b=>b.riv&&Math.hypot(q.x-b.x,q.z-b.z)<b.r*1.15))return;const k=.3+.7*sm(f);q.larg*=k;q.bas*=k;q.levre*=k;q.tablier*=k;q.prof*=Math.max(.45,k);});});if(ne)console.log('Embouchures adoucies : '+ne);}
  // Plancher sous les gorges (11 déc. 2026) : le plancher n'a un sommet que tous les 0,57 km et rate les canyons étroits ; il recouvrait alors le fond de gorge et les bassins (zone noire). Autour de chaque tronçon de rivière, il est abaissé de 60 m sous le sol.
  try{const pm=scene.getObjectByName('plancher');if(pm){const at=pm.geometry.attributes.position,sx=Math.floor((W-1)/8),sy=Math.floor((H-1)/8);let nb=0;
   RSEC.forEach(S=>S.forEach(q=>{const cx=Math.round((q.x/KM+W/2)/(W-1)*sx),cy=Math.round((q.z/KM+H/2)/(H-1)*sy),y=solKm(q.x,q.z)-.06;
    for(let iy=cy-2;iy<=cy+2;iy++)for(let ix=cx-2;ix<=cx+2;ix++){if(ix<0||iy<0||ix>sx||iy>sy)continue;const i=iy*(sx+1)+ix;if(at.getY(i)>-.4&&y<at.getY(i)){at.setY(i,y);nb++;}}}));
   if(nb){at.needsUpdate=true;pm.geometry.computeVertexNormals();pm.geometry.computeBoundingSphere();console.log('Plancher abaissé sous les gorges : '+nb);}}}catch(e){console.warn('plancher gorges',e);}
  const tr=host.terrain;if(tr&&tr.rivCv){RV.dessinerMasque(tr.rivCv.getContext('2d'),RSEC,{W,H,KM});tr.rivTex.needsUpdate=true;}
  // KwFX Paysages (22 déc. 2026) : plus en aval et plus la pente est douce, plus le lit de galets est large par rapport à l'eau (le trou du terrain, déjà dessiné, ne change pas).
  if(host.paysages)RSEC.forEach(S=>S.forEach(q=>{const f=Math.min(1,Math.max(0,(q.acc-150)/900))*(1-Math.min(1,Math.max(0,((q.pente||0)-.03)/.07)));q.tablier=Math.max(q.tablier*(1.25+1.1*f),.034);}));
  GORGES=RV.construire(T,scene,RSEC,{sol:solKm,petit:small,graine:20261207,camera});
  if(host.paysages&&GORGES){const PY=host.paysages;if(GORGES.gorge){PY.gorge(T,GORGES.gorge.material,{petit:small});GORGES.gorge.renderOrder=1;}if(GORGES.eau)PY.riviere(T,GORGES.eau.material);(GORGES.rochersListe||[]).forEach(m=>m.material&&m.material.color&&m.material.color.set(0xaab0b2));}
  // Avec la carte de la Simulation de l'île (17 déc. 2026) le ruban est retiré : le lit est creusé jusqu'à l'eau, le ruban posé au plus haut du sol voisin dessinait une seconde rivière au-dessus de la première (`?ruban=1` le remet).
  // Ruban d'eau de surface (15 déc. 2026) : dans les gorges étroites le terrain rendu recouvrait par endroits l'eau de la rivière. Un ruban turquoise animé, posé au plus haut du sol voisin, la garde visible du ciel. ?visib=0 le retire.
  if(VISI>1&&!(SIM&&!/[?&]ruban=1\b/.test(location.search))){try{const pos=[],uv=[],idx=[];let vi=0;
   RSEC.forEach(S=>{const base=vi;S.forEach((q,i)=>{let g=solKm(q.x,q.z);for(const[ex,ez]of[[.1,0],[-.1,0],[0,.1],[0,-.1]])g=Math.max(g,solKm(q.x+ex,q.z+ez));const y=Math.max(0,g)+.0014,w=Math.max(.006,Math.min(.03,q.larg*.7));
    pos.push(q.x+q.nx*w,y,q.z+q.nz*w,q.x-q.nx*w,y,q.z-q.nz*w);uv.push(0,q.L/.12,1,q.L/.12);if(i){const a=base+(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}vi+=2;});});
   const cv=document.createElement('canvas');cv.width=64;cv.height=128;const g2=cv.getContext('2d');g2.fillStyle='rgba(40,170,205,.78)';g2.fillRect(0,0,64,128);
   for(let k=0;k<26;k++){const x=4+Math.random()*56,y0=Math.random()*128,l=20+Math.random()*60;g2.fillStyle='rgba(235,255,255,'+(.35+Math.random()*.4)+')';g2.fillRect(x,y0,1+Math.random()*2.4,l);g2.fillRect(x,y0-128,1+Math.random()*2.4,l);}
   const gr=g2.createLinearGradient(0,0,64,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.2,'rgba(0,0,0,1)');gr.addColorStop(.8,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');g2.globalCompositeOperation='destination-in';g2.fillStyle=gr;g2.fillRect(0,0,64,128);
   const tx=new T.CanvasTexture(cv);tx.wrapS=T.ClampToEdgeWrapping;tx.wrapT=T.RepeatWrapping;
   const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(idx);ge.computeBoundingSphere();
   const matR=EAU.actif?EAU.matRiviere():null;if(matR)matR.uniforms.uOp.value=.95;
   const me=new T.Mesh(ge,matR||new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.9,fog:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));me.frustumCulled=false;me.renderOrder=3;me.name='rivieres-surface';scene.add(me);RIBSURF={tex:tx,mat:matR};
  }catch(e){console.warn('ruban de surface',e);}}if(nv)console.log('Vasques élargies dans les gorges : '+nv);
  // l'eau d'un bassin est à niveau avec l'eau de sa rivière (surface plane, même hauteur que le courant qui la traverse)
  if(lieux){const niv=RSEC.map(S=>RV.geometrieGorge(S,solKm).niveaux);let na=0;lieux.filter(b=>b.riv).forEach(b=>{let best=1e9,y=null;RSEC.forEach((S,i)=>S.forEach((q,k)=>{const d=Math.hypot(q.x-b.x,q.z-b.z);if(d<best){best=d;y=niv[i][k];}}));if(b.r>=.1){RSEC.forEach((S,i)=>S.forEach((q,k)=>{if(Math.hypot(q.x-b.x,q.z-b.z)<b.r+.3&&niv[i][k]<y)y=niv[i][k];}));}   // lac : niveau de la sortie
   if(y!==null&&best<.5){b.y=y+.0009;na++;}});if(na)console.log('Bassins mis à niveau de leur rivière : '+na);}};
 // ---------- lieux réels (KwFX_HYDRO) : chutes et bassins nommés posés à leurs coordonnées, ancrés sur le tracé calculé le plus proche ----------
 const HY=window.KwFX_HYDRO;const hydroEcarts=[];
 // Lieux de la carte de la Simulation de l'île : chaque chute ou bassin garde l'identifiant, le texte et la hauteur sourcée du lieu déjà connu du jeu (missions, album) s'il est au même endroit ou porte le même nom ; il prend la position de la nouvelle carte. Les lieux connus du jeu que la nouvelle carte ne contient pas sont gardés tels quels.
 if(SIM&&HY){const KM2=window.KwCarteSim,norm=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,''),d2=(a,c)=>Math.hypot((a.lat-c.lat)*111,(a.lon-c.lon)*104);
  const fusion=(neufs,vieux)=>{const pris=new Set(),out=neufs.map(n=>{let m=null,md=1e9;vieux.forEach(o=>{if(pris.has(o.id))return;const d=d2(n,o),mm=norm(n.nom)===norm(o.nom);if((d<.4||(mm&&d<3))&&d<md){md=d;m=o;}});
    if(m){pris.add(m.id);return Object.assign({},m,{lat:n.lat,lon:n.lon});}return n;});
   vieux.forEach(o=>{if(!pris.has(o.id))out.push(o);});return out;};
  const chn=KM2.chutes.map(c=>({id:c.id,nom:c.nom,lat:c.lat,lon:c.lon,haut:c.haut,large:c.large,texte:c.nomme?c.nom+' : chute d\'eau relevée sur la carte de la Simulation de l\'île (OpenStreetMap). Sa hauteur, environ '+c.haut+' m, est estimée d\'après le relief.':'Une chute d\'eau relevée sur la carte de la Simulation de l\'île (OpenStreetMap). Sa hauteur, environ '+c.haut+' m, est estimée d\'après le relief.'}));
  const nommes=chn.filter(c=>c.nom!=="Chute d'eau"),sans=chn.filter(c=>c.nom==="Chute d'eau").sort((a,c)=>c.haut-a.haut).slice(0,small?14:34);
  HY.CHUTES=fusion(nommes.concat(sans),HY.CHUTES);HY.BASSINS=fusion(KM2.bassins.map(b=>({id:b.id,nom:b.nom,lat:b.lat,lon:b.lon,rayonM:b.rayonM,riviere:b.riviere})),HY.BASSINS);
  console.log('Lieux de la carte : '+HY.CHUTES.length+' chutes, '+HY.BASSINS.length+' bassins');}
 const convKm=(lat,lon)=>{const [qx,qy]=geoLL(lat,lon);return px2w(qx,qy);};
 const tousPts=[];NET.rivieres.forEach(rv=>rv.pts.forEach(q=>{const [wx,wz]=px2w(q[0],q[1]);tousPts.push([wx,wz,q[0],q[1],q[3]]);}));
 const nommees=[];let BAS=null,BAS_LIEUX=[];
 if(HY&&tousPts.length){
  // écart des embouchures réelles au tracé calculé (mesure, pas décor)
  HY.ecarts(HY.RIVIERES,tousPts,convKm).forEach(e=>hydroEcarts.push({type:'embouchure',id:e.id,distKm:+e.distKm.toFixed(2)}));
  // Chute nommée posée sur le fond de la rivière (12 déc. 2026) : on cherche, sur les rivières tracées à moins de 1,2 km du point publié, la fenêtre de rivière (au plus 1 km) qui perd la hauteur annoncée sur la plus courte distance, la plus proche du lieu réel. Le ruban suit alors le lit de la rivière et ne peut plus partir à plat. ?cascades=ancien pour l'ancien placement.
  const fenetreRiviere=(rx,ry,cible)=>{let best=null;
   NET.rivieres.forEach(rv=>{const P=rv.pts;
    for(let i=0;i<P.length-1;i++){const da=Math.hypot(P[i][0]-rx,P[i][1]-ry)*KM;if(da>1.2)continue;
     let j=i,drop=0,len=0;
     while(j<P.length-1&&len<1){len+=Math.hypot(P[j+1][0]-P[j][0],P[j+1][1]-P[j][1])*KM;j++;drop=P[i][2]-P[j][2];if(drop>=cible)break;}
     if(drop<=2)continue;
     const atteint=Math.min(1,drop/cible),lenUtile=len*Math.min(1,cible/drop),sc=(1-atteint)*2+lenUtile+da*1.2;
     if(!best||sc<best.sc)best={sc,riv:rv.id,da,drop,chemin:P.slice(i,j+1).map(q=>[q[0],q[1],q[2]])};}});
   return best;};
  const pieds=[];   // vasques au pied des chutes posées sur une rivière
  HY.CHUTES.forEach(c=>{const a=HY.ancrer(c,tousPts,convKm,.35);let px,py,ch=null,fen=null;const cible=c.haut||40;
   if(!ANCIEN){fen=fenetreRiviere(...geoLL(c.lat,c.lon),cible);if(fen){ch=fen.chemin;px=ch[0][0];py=ch[0][1];}}
   if(!ch){if(a.ancre){px=tousPts[a.i][2];py=tousPts[a.i][3];}else{[px,py]=geoLL(c.lat,c.lon);}}
   const n0=liste.length;faire({id:c.id,nom:c.nom,haut:cible,large:c.large,icone:'💧',texte:c.texte},px,py,false,ch);
   const posee=liste.length>n0;if(posee&&fen){const L=liste[liste.length-1];{const m=c.nom.match(/\(([^)]+)\)/),art=c.nom.match(/^Cascade (de la |de l'|de |du |des )/),base=m?m[1]:c.nom.replace(/^Cascade (de la |de l'|de |du |des )?/,'');pieds.push({id:'pied-'+c.id,nom:base==='Grand Bassin'?'Grand Bassin':'Bassin '+(m||!art?'de ':art[1])+base,x:L.bx,z:L.bz,chute:c.id,chuteM:L.paroi?cible:0});}}
   nommees.push([px,py]);hydroEcarts.push({type:'chute',id:c.id,ancre:a.ancre,distKm:+a.distKm.toFixed(2),posee,fenetre:fen?{riviere:fen.riv,ecartKm:+fen.da.toFixed(2),perteM:Math.round(fen.drop)}:null});});
  // bassins : vasque turquoise au bord de l'eau, sur le tracé le plus proche s'il passe à moins de 0,5 km
  const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(64,64,6,64,64,62);
  gr.addColorStop(0,'rgba(24,150,160,.92)');gr.addColorStop(.7,'rgba(40,175,175,.85)');gr.addColorStop(.88,'rgba(220,245,240,.7)');gr.addColorStop(1,'rgba(220,245,240,0)');cx.fillStyle=gr;cx.fillRect(0,0,128,128);
  const bt=new T.CanvasTexture(cv);
  // Vrais bassins (10 déc. 2026) : chaque bassin se rattache à SA rivière (jusqu'à 2,5 km : le relief du jeu est grossier), puis se pose sur le point le plus plat et le plus bas du fond de vallée proche, pour ne plus flotter sur une pente.
  const platitude=(x,z,r)=>{let lo=1e9,hi=-1e9;for(let k=0;k<9;k++){const a=k/8*Math.PI*2,h=k===8?solKm(x,z):solKm(x+Math.cos(a)*r*.9,z+Math.sin(a)*r*.9);if(h<lo)lo=h;if(h>hi)hi=h;}return hi-lo;};
  const meilleurSite=(x0,z0,r,rmax,cote)=>{const c=[];for(let dx=-rmax;dx<=rmax+1e-9;dx+=.04)for(let dz=-rmax;dz<=rmax+1e-9;dz+=.04){const d=Math.hypot(dx,dz);if(d>rmax)continue;const x=x0+dx,z=z0+dz,h=solKm(x,z);if(!cote&&h<=.0004)continue;if(cote&&h<=0)continue;c.push({x,z,d,h,pl:platitude(x,z,r)});}
   if(!c.length)return null;const hmin=Math.min(...c.map(q=>q.h));let best=null,bs=1e9;for(const q of c){const sc=q.pl+.003*q.d+.25*(q.h-hmin);if(sc<bs){bs=sc;best=q;}}return best;};
  const dejaB=[];const lieuxB=HY.BASSINS.map(b=>{const libres=tousPts.filter(q=>!dejaB.some(d=>Math.hypot(q[0]-d.x,q[1]-d.z)<.16));let a=HY.ancrer(b,libres,convKm,.5);
   if(!a.ancre&&b.riviere&&b.id!=='grand-etang'){const rv=NET.rivieres.find(r=>r.id===b.riviere);if(rv){const cles=new Set(rv.pts.map(q=>q[0]+','+q[1]));const siens=libres.filter(q=>cles.has(q[2]+','+q[3]));const a2=HY.ancrer(b,siens,convKm,2.5);if(a2.ancre)a=a2;}}
   const r=b.rayonM/1000*(small?2.2:1.8),h0=solKm(a.x,a.z),cote=h0<.1;let plAvant=platitude(a.x,a.z,r),x=a.x,z=a.z,dep=0;
   if(a.ancre){   // dans le lit : on ne quitte jamais le tracé de la rivière, on choisit seulement son point le plus plat et le plus bas à moins de 0,35 km
    const voisins=libres.filter(q=>Math.hypot(q[0]-a.x,q[1]-a.z)<=.35);const hmin=Math.min(...voisins.map(q=>solKm(q[0],q[1])));let bs=1e9;
    voisins.forEach(q=>{const d=Math.hypot(q[0]-a.x,q[1]-a.z),sc=platitude(q[0],q[1],r)+.002*d+.2*(solKm(q[0],q[1])-hmin);if(sc<bs){bs=sc;dep=d;x=q[0];z=q[1];}});}
   else{const m=meilleurSite(a.x,a.z,r,b.id==='grand-etang'?.5:(cote?.3:.45),cote);if(m){dep=Math.hypot(m.x-a.x,m.z-a.z);x=m.x;z=m.z;}}
   dejaB.push({x,z});hydroEcarts.push({type:'bassin',id:b.id,ancre:a.ancre,distKm:+a.distKm.toFixed(2),deplaceKm:+dep.toFixed(2),platAvantM:Math.round(plAvant*1000),platApresM:Math.round(platitude(x,z,r)*1000),altM:Math.round(solKm(x,z)*1000)});
   return {id:b.id,nom:b.nom,x,z,r,riv:!!a.ancre,cuvette:!a.ancre&&true};});
  lieuxB.forEach(b=>{if(b.r>.13)b.r=.13;});
  // Vasques au pied des chutes nommées posées sur une rivière (12 déc. 2026) : la chute se jette dans une vraie vasque de la gorge, comme les bassins réels. Pas de vasque si un bassin est déjà à moins de 0,22 km. ?cascades=ancien pour les retirer.
  if(!ANCIEN)pieds.forEach(p=>{if(lieuxB.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<.22))return;lieuxB.push({id:p.id,nom:p.nom,x:p.x,z:p.z,r:.03*(small?2.2:1.8),riv:true,cuvette:false,pied:p.chute,chuteM:p.chuteM});hydroEcarts.push({type:'bassin-de-pied',id:p.id,nom:p.nom});});   // un lac plus large qu'une gorge (Grand Étang) devient une vasque de 0,13 km de rayon : au-delà, la gorge forme une spirale
  // Ruisseaux d'alimentation (11 déc. 2026) : un bassin qui n'est ni dans le lit d'une rivière ni au pied d'une chute n'existait que comme une flaque. Chacun reçoit un ruisseau qui remonte la ligne de plus grande pente (amont), traverse sa vasque et repart vers l'aval (mer ou fond de vallée), avec une chute là où la pente est forte (au moins 25 m sur 0,28 km). Tracé du jeu, pas une rivière réelle. ?ruisseaux=0 coupe.
  if(RV&&!/[?&]ruisseaux=0\b/.test(location.search)){try{
   const pxw=(x,z)=>[x/KM+W/2,z/KM+H/2],grad=(x,z)=>{const d=.12;return [solKm(x+d,z)-solKm(x-d,z),solKm(x,z+d)-solKm(x,z-d)];};
   const marche=(x,z,sens,n,pas)=>{const out=[];let dx=0,dz=0;for(let k=0;k<n;k++){const [gx,gz]=grad(x,z),g=Math.hypot(gx,gz);if(g<1e-5)break;let ux=sens*gx/g,uz=sens*gz/g;if(k){ux=ux*.55+dx*.45;uz=uz*.55+dz*.45;const nn=Math.hypot(ux,uz)||1;ux/=nn;uz/=nn;}dx=ux;dz=uz;x+=ux*pas;z+=uz*pas;if(sens<0&&solKm(x,z)<=.0003){out.push([x,z]);for(let e=0;e<5;e++){x+=ux*pas;z+=uz*pas;out.push([x,z]);}break;}out.push([x,z]);}return out;};   // à la mer, le ruisseau se prolonge de 0,35 km vers le large (amincie ensuite par les embouchures)
   let nr=0,nc=0;
   lieuxB.filter(b=>!b.riv).forEach(b=>{
    const amont=marche(b.x,b.z,1,22,.07),aval=marche(b.x,b.z,-1,10,.07);
    if(amont.length<4)return;
    const chaine=[...amont.slice().reverse(),[b.x,b.z],...aval],pts=chaine.map((q,i)=>{const [px,py]=pxw(q[0],q[1]),acc=Math.min(40,10+i*(30/chaine.length));return [px,py,land(px,py),acc];});
    const S=coupeMer(RV.sections(pts,{px2w,sol:solKm,petit:small,recentrer:false}));if(S.length<4)return;
    RSEC.push(S);b.riv=true;b.cuvette=false;nr++;
    // chute : la fenêtre de 0,28 km qui perd le plus d'altitude sur l'amont
    let meil=-1,bk=0;for(let k=0;k+4<amont.length;k++){const dz=(solKm(amont[k+4][0],amont[k+4][1])-solKm(amont[k][0],amont[k][1]))*1000;if(dz>meil){meil=dz;bk=k;}}
    if(meil>=25){const q=amont[bk+4],[px,py]=pxw(q[0],q[1]);const n0=liste.length;faire({id:'ruisseau-'+b.id,nom:'Chute du ruisseau de '+b.nom,haut:Math.min(60,Math.round(meil*.8)),large:12,icone:'💧',texte:'Ruisseau du jeu qui alimente '+b.nom+' (tracé de jeu, pas une rivière nommée).'},px,py,false);if(liste.length>n0){nc++;nommees.push([px,py]);}}
   });
   if(nr)console.log('Ruisseaux d\'alimentation : '+nr+' bassins reliés, '+nc+' chutes');
  }catch(e){console.warn('ruisseaux',e);}}
  // Terrain aplani sous les bassins et au pied des cascades (15 déc. 2026) : autour de chaque vasque, le terrain est abaissé au niveau de l'eau (au plus 40 m), avec une berge en pente douce (12 %) sur 0,25 km. Jamais relevé. ?aplani=0 coupe.
  if(!/[?&]aplani=0\b/.test(location.search)){try{const tm=host.terrain&&host.terrain.mesh;if(tm){const g=tm.geometry,at=g.attributes.position,nx=g.parameters.widthSegments,ny=g.parameters.heightSegments,sp=(W-1)*KM/nx,RC=.25,k=Math.ceil(RC/sp)+1,cible=new Map();
   const sites=[...lieuxB.map(b=>({x:b.x,z:b.z,r:b.r||.05})),...liste.map(c=>({x:c.bx,z:c.bz,r:.04}))];
   sites.forEach(o=>{let lv=1e9;for(let a=0;a<8;a++)lv=Math.min(lv,solKm(o.x+Math.cos(a*.785)*o.r,o.z+Math.sin(a*.785)*o.r));lv=Math.min(lv,solKm(o.x,o.z));if(lv<=.0008)return;lv-=.0012;
    const cx=Math.round((o.x/KM+W/2)/(W-1)*nx),cy=Math.round((o.z/KM+H/2)/(H-1)*ny);
    for(let iy=cy-k;iy<=cy+k;iy++)for(let ix=cx-k;ix<=cx+k;ix++){if(ix<0||iy<0||ix>nx||iy>ny)continue;const vx=(ix/nx*(W-1)-W/2)*KM,vz=(iy/ny*(H-1)-H/2)*KM,d=Math.hypot(vx-o.x,vz-o.z);if(d>RC)continue;const j=iy*(nx+1)+ix,cur=at.getY(j);if(cur<=.0008)continue;const t=Math.max(.0006,cur-.04,lv+.12*Math.max(0,d-o.r));if(t<cur-.0005&&(!cible.has(j)||cible.get(j)>t))cible.set(j,t);}});
   cible.forEach((t,j)=>at.setY(j,t));if(cible.size){at.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}console.log('Terrain aplani sous bassins et cascades : '+cible.size+' sommets');}}catch(e){console.warn('aplani',e);}}
  faireGorges(lieuxB);
  if(!/[?&]paroi=ancien\b/.test(location.search))lieuxB.forEach(b=>{if(!b.riv)return;let best=1e9,q0=null;RSEC.forEach(S=>S.forEach(q=>{const d=Math.hypot(q.x-b.x,q.z-b.z);if(d<best){best=d;q0=q;}}));if(q0&&best<.2){const n=Math.hypot(q0.dx,q0.dz)||1;b.amont=[-q0.dx/n,-q0.dz/n];}});   // amont = sens inverse du courant
  lieuxB.forEach(b=>{if(b.r>=.1){b.cuvette=true;}});   // un lac est creusé (cuvette), il ne suit pas une gorge
  if(/[?&]bassins=0\b/.test(location.search)){lieuxB.forEach(l=>{const g=Math.max(0,solKm(l.x,l.z)),r=l.r;
   const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
   m.rotation.x=-Math.PI/2;m.position.set(l.x,g+.0008,l.z);m.renderOrder=3;m.name='bassin-'+l.id;scene.add(m);});}
  else{const CU=creerCuvettes({scene,host,solKm,lieux:lieuxB,W,H,KM,small,eauMat:GORGES&&GORGES.eau&&GORGES.eau.material});if(CU.n)console.log('Cuvettes creusées : '+CU.n);BAS=creerBassins({scene,solKm,lieux:lieuxB,small,naturel:!!host.paysages});}
  BAS_LIEUX=lieuxB;
 }
 faireGorges(null);
 // chutes calculées : on retire celles qui doublent une chute nommée à moins de 1,2 km
 NET.chutes.filter(c=>!nommees.some(q=>Math.hypot(q[0]-c.px,q[1]-c.py)*KM<1.2)).forEach((c,i)=>faire({id:'chute'+i,nom:'Cascade',haut:c.haut,large:Math.min(26,10+Math.sqrt(c.debit)*1.2),icone:'💧',texte:null},c.px,c.py,false));

 // ---------- repères lointains (10 déc. 2026) : vu du ciel, chaque chute garde un filet d'eau blanche et une brume au pied, visibles de loin ----------
 // un ruban vertical blanc qui garde toujours la même largeur à l'écran, et un halo de brume au pied ; ils s'effacent de près, quand la vraie chute (ruban, embruns) prend le relais.
 const filet=document.createElement('canvas');filet.width=32;filet.height=128;
 {const c=filet.getContext('2d'),g=c.createLinearGradient(0,0,32,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.35,'rgba(255,255,255,.85)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(.65,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,128);
  c.globalCompositeOperation='destination-in';const v=c.createLinearGradient(0,0,0,128);v.addColorStop(0,'rgba(0,0,0,.55)');v.addColorStop(.25,'rgba(0,0,0,1)');v.addColorStop(.85,'rgba(0,0,0,1)');v.addColorStop(1,'rgba(0,0,0,.7)');c.fillStyle=v;c.fillRect(0,0,32,128);}
 const filetTex=new T.CanvasTexture(filet);
 const lointains=/[?&]chutes3=0\b/.test(location.search)?[]:liste.filter(c=>c.hy-c.by>.015).map(c=>{
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:filetTex,transparent:true,depthWrite:false,fog:false,opacity:0,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=4;m.visible=false;scene.add(m);
  const h=new T.Sprite(new T.SpriteMaterial({map:brumeTex,transparent:true,depthWrite:false,opacity:0,fog:false}));h.renderOrder=4;h.visible=false;h.frustumCulled=false;scene.add(h);
  return {c,m,h,haut:Math.max(.02,c.hy-c.by)};});
 function lointain(nuit){
  const cx=camera.position.x,cz=camera.position.z,cy=camera.position.y;
  for(const L of lointains){const c=L.c,dd=Math.hypot(cx-c.bx,cz-c.bz);
   const a=Math.max(0,Math.min(1,(dd-1.2)/1.8))*(1-Math.max(0,Math.min(1,(dd-8)/6)))*(1-nuit*.5);
   const on=a>.02;L.m.visible=on;L.h.visible=on;if(!on)continue;
   const w=Math.max(c.emb?c.emb.larg*1.6:.01,dd*.0075),hh=Math.max(L.haut,.03)*1.05;
   L.m.position.set((c.bx+c.hx)/2,c.by+hh/2,(c.bz+c.hz)/2);L.m.rotation.set(0,Math.atan2(cx-c.bx,cz-c.bz),0);L.m.scale.set(w,hh,1);L.m.material.opacity=a*Math.min(1,.5+(c.emb?c.emb.eau:.5)*.7)*.9;
   const r=Math.max(.07,dd*.015);L.h.position.set(c.bx,c.by+r*.22,c.bz);L.h.scale.setScalar(r);L.h.material.opacity=a*.2;}}
 const dist=(x,z,c)=>Math.hypot(x-c.bx,z-c.bz);
 // Débit des rivières ralenti (8 déc. 2026) : le temps de l'écoulement avance à 40 % de la vitesse normale ; ?riv=1 pour l'ancien débit.
 let tRiv=0;const VIT_RIV=/[?&]riv=1\b/.test(location.search)?1:.4;
 return {cascades:liste,bassins:BAS_LIEUX,hydroEcarts,reseau:NET,riviereReelle:reel,sectionsRivieres:RSEC,gorges:GORGES,
  maj(t,dt,nuit){if(BAS)BAS.maj(t,nuit);if(GORGES){tRiv+=(dt||0)*VIT_RIV;GORGES.maj(tRiv,dt,nuit);}if(RIBSURF){RIBSURF.tex.offset.y-=(dt||0)*.5*VIT_RIV;if(RIBSURF.mat){RIBSURF.mat.uniforms.uT.value=-RIBSURF.tex.offset.y*2;RIBSURF.mat.uniforms.uNuit.value=nuit||0;}}lointain(nuit||0);liste.forEach((c,i)=>{c.tex.offset.y-=dt*(.55+.12*i);if(c.pay)c.pay.maj(t*.55+i*3.7,nuit||0);if(c.matC){c.matC.uniforms.uT.value=-c.tex.offset.y*1.6;c.matC.uniforms.uNuit.value=nuit||0;}const E2=c.emb;if(E2){const dd=Math.hypot(camera.position.x-c.bx,camera.position.z-c.bz),on=dd<4.5;E2.pts3.visible=on;if(on){const fa=(1-Math.min(1,dd/4.5))*E2.eau*(1-nuit*.6);for(let k=0;k<E2.NP;k++){let f=E2.ph[k]+dt*(.35+.25*E2.sd[k*3+1]);if(f>1)f-=1;E2.ph[k]=f;const r=E2.larg*(.6+2.2*f)*1.6,hh=.006+.1*Math.sqrt(f)*E2.sd[k*3+1];E2.pp[k*3]=c.bx+E2.sd[k*3]*r+Math.sin(t*.8+k)*.002;E2.pp[k*3+1]=c.by+.003+hh;E2.pp[k*3+2]=c.bz+E2.sd[k*3+2]*r;const a=Math.sin(Math.PI*f)*.42*fa;E2.cc[k*3]=E2.cc[k*3+1]=E2.cc[k*3+2]=a;}E2.pts3.geometry.attributes.position.needsUpdate=true;E2.pts3.geometry.attributes.color.needsUpdate=true;}}c.brumes.forEach((sp,k)=>{sp.material.opacity=(.42+.2*Math.sin(t*1.3+k*2+i))*(1-nuit*.5);});});
   const tr=host.terrain;if(tr)tr.uniforms.kwLavaGlow.value=(host.paysages?0:.1)+1.1*nuit;},
  suivre(x,z){for(const c of liste){if(!c.vu&&c.d.texte&&dist(x,z,c)<.55){c.vu=true;return c.d;}}return null;},
  proche(x,z){let k=0;for(const c of liste){k=Math.max(k,1-dist(x,z,c)/1.3);}return Math.max(0,k);},
  // arc-en-ciel dans les embruns : face à la caméra, seulement quand le soleil est bas ou moyen et dans le dos du regard
  arc(sol,clair){if(!ARC.mesh){return;}const n=Math.hypot(sol[0],sol[1],sol[2])||1,sx=sol[0]/n,sy=sol[1]/n,sz=sol[2]/n,el=Math.max(0,Math.min(1,(sy-.08)/.12))*(1-Math.max(0,Math.min(1,(sy-.55)/.2)));
   camera.getWorldDirection(ARC.d);const dos=Math.max(0,Math.min(1,(-(ARC.d.x*sx+ARC.d.y*sy+ARC.d.z*sz)-.05)/.5));
   let best=null,bd=1e9;for(const c of liste){const d2=Math.hypot(camera.position.x-c.bx,camera.position.z-c.bz);if(d2<bd){bd=d2;best=c;}}
   const v=best?el*dos*clair*Math.max(0,Math.min(1,(3.2-bd)/1.6))*Math.min(1,best.emb.eau*1.2):0;ARC.mesh.visible=v>.02;if(!ARC.mesh.visible)return;
   const d=Math.max(.12,bd*.2);ARC.mesh.position.set(best.bx,best.by+d*.35,best.bz);ARC.mesh.quaternion.copy(camera.quaternion);ARC.mesh.scale.setScalar(d);ARC.mesh.material.opacity=Math.min(.8,v*.85);}};
}
