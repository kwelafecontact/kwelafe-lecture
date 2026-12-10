// Relief du jeu « Paille-en-queue » : cascades (rubans d'eau animés et brume au pied) et coulées de lave noires.
// Les données (lieux, hauteurs, sources des coulées) et la descente de pente sont dans le cœur de KwFX (VOL.RELIEF) ; ici, seulement le dessin.
import * as T from './lib/kwworld-marcheur/three-kw.js';
import {creerBassins} from './bassins.js';
import {creerCuvettes} from './cuvettes.js';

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
 const faire=(d,px,py,remonte)=>{
  if(remonte)for(let k=0;k<14;k++){const gx=land(px+1,py)-land(px-1,py),gy=land(px,py+1)-land(px,py-1),n=Math.hypot(gx,gy)||1;px+=gx/n*.35;py+=gy/n*.35;}   // on remonte un peu : la cascade commence en haut
  const chemin=R.descendre(land,px,py,260,.3),m0=chemin[0][2],pts=[];
  for(const q of chemin){pts.push(q);if(m0-q[2]>=d.haut)break;}
  if(pts.length<3)return;
  const pos=[],uv=[],idx=[],larg=d.large/1000/2*(small?1.6:1.4);
  pts.forEach((q,i)=>{const nxt=pts[Math.min(pts.length-1,i+1)],prv=pts[Math.max(0,i-1)];let dx=nxt[0]-prv[0],dz=nxt[1]-prv[1];const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
   const [wx,wz]=px2w(q[0],q[1]),g=solKm(wx,wz),sx=-dz*larg,sz=dx*larg,ox=dx*.0018,oz=dz*.0018,y=Math.max(0,g)+.0025;
   pos.push(wx+sx+ox,y,wz+sz+oz,wx-sx+ox,y,wz-sz+oz);uv.push(0,i,1,i);if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
  // v = distance le long de la chute (répétition du motif)
  const nPts=pts.length,haute=(pts[0][2]-pts[nPts-1][2])*EX/1000;uv.length=0;pts.forEach((q,i)=>{const v=i/(nPts-1)*Math.max(1,haute/.1);uv.push(0,v,1,v);});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeBoundingSphere();
  const tex=new T.CanvasTexture(motif);tex.wrapS=T.ClampToEdgeWrapping;tex.wrapT=T.RepeatWrapping;
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
  const bas=pts[nPts-1],[bx,bz]=px2w(bas[0],bas[1]),by=Math.max(0,solKm(bx,bz));
  const brumes=[];for(let k=0;k<3;k++){const sp=new T.Sprite(new T.SpriteMaterial({map:brumeTex,transparent:true,depthWrite:false,opacity:.26,fog:true}));sp.position.set(bx+(k-1)*.01,by+.012+k*.006,bz+(k%2?.008:-.008));sp.scale.setScalar(.09+k*.03);sp.renderOrder=4;scene.add(sp);brumes.push(sp);}
  // embruns : gouttelettes qui jaillissent au pied, montent, s'écartent et s'effacent (bouffées blanches additives)
  const NP=small?22:44,ph=new Float32Array(NP),sd=new Float32Array(NP*3),pp=new Float32Array(NP*3),cc=new Float32Array(NP*3);
  for(let k=0;k<NP;k++){ph[k]=Math.random();sd[k*3]=Math.random()-.5;sd[k*3+1]=.6+Math.random()*.8;sd[k*3+2]=Math.random()-.5;}
  const gp=new T.BufferGeometry();gp.setAttribute('position',new T.BufferAttribute(pp,3));gp.setAttribute('color',new T.BufferAttribute(cc,3));
  const pts3=new T.Points(gp,new T.PointsMaterial({map:brumeTex,size:small?.05:.04,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending,fog:false}));pts3.frustumCulled=false;pts3.renderOrder=5;scene.add(pts3);
  const haut0=pts[0],[hx,hz]=px2w(haut0[0],haut0[1]),hy=Math.max(by+.003,Math.max(0,solKm(hx,hz))),eau=Math.min(1,.45+haute*1.2);
  liste.push({d,tex,mesh,brumes,bx,bz,by,hx,hz,hy,vu:false,v:Math.random(),emb:{pts3,ph,sd,pp,cc,NP,eau,larg}});};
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
 if(HY0&&HY0.tracer&&!/[?&]rivieres=calcul\b/.test(location.search)){try{const rap=[],rv=HY0.tracer(land,W,H,geoLL,HY0.COURS,{debit:small?520:700,rapport:rap});if(rap.length)console.warn('rivières non tracées',JSON.stringify(rap));if(rv.length>=8){NET={rivieres:rv,chutes:[],maille:4};reel=true;}}catch(e){console.warn('rivières réelles',e);}}
 if(!reel){try{NET=R.reseau(land,{W,H,sec,seuil:small?150:110,maxChutes:small?18:34});}catch(e){console.warn('réseau',e);}}
 // Rivières creusées : gorge de roche, trou dans le terrain, eau qui coule, rochers de berge (module du cœur de KwFX : commun/kwelafe-fx-riviere.js)
 const RV=window.KwFX_RIVIERE;let GORGES=null,RSEC=[];
 if(RV&&NET.rivieres.length){
  RSEC=NET.rivieres.map(rv=>RV.sections(rv.pts,{px2w,sol:solKm,petit:small})).filter(S=>S.length>1);
  // Berges (10 déc. 2026) : là où le sol tombe de plus de 12 m à moins de 28 m de l'eau, le côté bas est remonté en replat (au plus 67 m), pour que la rivière ne flotte plus. ?berges=0 coupe.
  if(!/[?&]berges=0\b/.test(location.search)){try{
   const tm=host.terrain&&host.terrain.mesh;if(tm){const g=tm.geometry,at=g.attributes.position,nx=g.parameters.widthSegments,ny=g.parameters.heightSegments,sp=(W-1)*KM/nx,r=sp*1.15,cible=new Map();let nb=0;
    RSEC.forEach(S=>S.forEach(q=>{const yc=solKm(q.x,q.z);let m=0;for(const d of[.01,.02,.04])m=Math.max(m,yc-solKm(q.x+q.nx*d,q.z+q.nz*d),yc-solKm(q.x-q.nx*d,q.z-q.nz*d));q.perche=m>=.115;if(m<.0162)return;nb++;
     const cx=Math.round((q.x/KM+W/2)/(W-1)*nx),cy=Math.round((q.z/KM+H/2)/(H-1)*ny),k=Math.ceil(r/sp)+1;
     for(let iy=cy-k;iy<=cy+k;iy++)for(let ix=cx-k;ix<=cx+k;ix++){if(ix<0||iy<0||ix>nx||iy>ny)continue;const vx=(ix/nx*(W-1)-W/2)*KM,vz=(iy/ny*(H-1)-H/2)*KM,dx=vx-q.x,dz=vz-q.z,d=Math.abs(dx*q.nx+dz*q.nz),al=Math.abs(dx*q.dx+dz*q.dz);if(d>r||al>sp*1.2)continue;
      const i=iy*(nx+1)+ix,cur=at.getY(i),t=yc-.004-d*.1;if(t>cur&&t-cur<.12&&(!cible.has(i)||cible.get(i)<t))cible.set(i,t);}}));
    cible.forEach((t,i)=>at.setY(i,t));if(cible.size){at.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}
    console.log('Berges : '+nb+' sections, '+cible.size+' sommets remontés');
    // tronçons restés perchés après les berges (le sol reste plus bas que l'eau de plus de 18 m de chaque côté) : on les retire au lieu de laisser flotter l'eau ; la rivière est coupée à cet endroit (?perches=1 pour les garder)
    if(!/[?&]perches=1\b/.test(location.search)){let cut=0;const R2=[];const hautSurCote=q=>{const yc=solKm(q.x,q.z);let m=0;for(const d of[.01,.02,.04])m=Math.max(m,yc-solKm(q.x+q.nx*d,q.z+q.nz*d),yc-solKm(q.x-q.nx*d,q.z-q.nz*d));return m;};
     RSEC.forEach(S=>{let run=[];const fin=()=>{if(run.length>1)R2.push(run);run=[];};S.forEach(q=>{if(hautSurCote(q)>=.025){cut++;fin();}else run.push(q);});fin();});if(cut){RSEC=R2;console.log('Tronçons perchés retirés : '+cut);}}}
  }catch(e){console.warn('berges',e);}}
 }
 // Plancher recalé (11 déc. 2026) : le plancher de monde.js est calculé sur la carte de hauteurs ; par endroits (grandes gorges, Grand Étang) le terrain réel descend plus bas, et le plancher le recouvrait d'une bande noire. On l'abaisse sous le terrain réel (jamais vers le haut). ?plancher=0 coupe.
 if(!/[?&]plancher=0\b/.test(location.search)){try{const pm=scene.getObjectByName('plancher');if(pm){const at=pm.geometry.attributes.position,n=at.count,pas=(W-1)*KM/Math.floor((W-1)/8)*.75;let bas=0;
  for(let i=0;i<n;i++){const x=at.getX(i),z=at.getZ(i),y0=at.getY(i);if(y0<=-.4)continue;let mn=1e9;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const v=solKm(x+dx*pas,z+dz*pas);if(v<mn)mn=v;}
   const y=mn-.006;if(y<y0){at.setY(i,y);bas++;}}
  if(bas){at.needsUpdate=true;pm.geometry.computeVertexNormals();pm.geometry.computeBoundingSphere();console.log('Plancher abaissé : '+bas+' sommets');}}}catch(e){console.warn('plancher',e);}}
 // La gorge est construite après la pose des bassins (11 déc. 2026) : là où un bassin est dans le lit, la gorge s'élargit en vasque (plus de cuvette posée par-dessus qui coupait la rivière). ?vasques=0 coupe l'élargissement.
 let gorgesFaites=false;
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
  GORGES=RV.construire(T,scene,RSEC,{sol:solKm,petit:small,graine:20261207,camera});if(nv)console.log('Vasques élargies dans les gorges : '+nv);
  // l'eau d'un bassin est à niveau avec l'eau de sa rivière (surface plane, même hauteur que le courant qui la traverse)
  if(lieux){const niv=RSEC.map(S=>RV.geometrieGorge(S,solKm).niveaux);let na=0;lieux.filter(b=>b.riv).forEach(b=>{let best=1e9,y=null;RSEC.forEach((S,i)=>S.forEach((q,k)=>{const d=Math.hypot(q.x-b.x,q.z-b.z);if(d<best){best=d;y=niv[i][k];}}));if(b.r>=.1){RSEC.forEach((S,i)=>S.forEach((q,k)=>{if(Math.hypot(q.x-b.x,q.z-b.z)<b.r+.3&&niv[i][k]<y)y=niv[i][k];}));}   // lac : niveau de la sortie
   if(y!==null&&best<.5){b.y=y+.0009;na++;}});if(na)console.log('Bassins mis à niveau de leur rivière : '+na);}};
 // ---------- lieux réels (KwFX_HYDRO) : chutes et bassins nommés posés à leurs coordonnées, ancrés sur le tracé calculé le plus proche ----------
 const HY=window.KwFX_HYDRO;const hydroEcarts=[];
 const convKm=(lat,lon)=>{const [qx,qy]=geoLL(lat,lon);return px2w(qx,qy);};
 const tousPts=[];NET.rivieres.forEach(rv=>rv.pts.forEach(q=>{const [wx,wz]=px2w(q[0],q[1]);tousPts.push([wx,wz,q[0],q[1],q[3]]);}));
 const nommees=[];let BAS=null,BAS_LIEUX=[];
 if(HY&&tousPts.length){
  // écart des embouchures réelles au tracé calculé (mesure, pas décor)
  HY.ecarts(HY.RIVIERES,tousPts,convKm).forEach(e=>hydroEcarts.push({type:'embouchure',id:e.id,distKm:+e.distKm.toFixed(2)}));
  HY.CHUTES.forEach(c=>{const a=HY.ancrer(c,tousPts,convKm,.35);let px,py;
   if(a.ancre){px=tousPts[a.i][2];py=tousPts[a.i][3];}else{[px,py]=geoLL(c.lat,c.lon);}
   const n0=liste.length;faire({id:c.id,nom:c.nom,haut:c.haut||40,large:c.large,icone:'💧',texte:c.texte},px,py,false);
   nommees.push([px,py]);hydroEcarts.push({type:'chute',id:c.id,ancre:a.ancre,distKm:+a.distKm.toFixed(2),posee:liste.length>n0});});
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
  lieuxB.forEach(b=>{if(b.r>.13)b.r=.13;});   // un lac plus large qu'une gorge (Grand Étang) devient une vasque de 0,13 km de rayon : au-delà, la gorge forme une spirale
  // Ruisseaux d'alimentation (11 déc. 2026) : un bassin qui n'est ni dans le lit d'une rivière ni au pied d'une chute n'existait que comme une flaque. Chacun reçoit un ruisseau qui remonte la ligne de plus grande pente (amont), traverse sa vasque et repart vers l'aval (mer ou fond de vallée), avec une chute là où la pente est forte (au moins 25 m sur 0,28 km). Tracé du jeu, pas une rivière réelle. ?ruisseaux=0 coupe.
  if(RV&&!/[?&]ruisseaux=0\b/.test(location.search)){try{
   const pxw=(x,z)=>[x/KM+W/2,z/KM+H/2],grad=(x,z)=>{const d=.12;return [solKm(x+d,z)-solKm(x-d,z),solKm(x,z+d)-solKm(x,z-d)];};
   const marche=(x,z,sens,n,pas)=>{const out=[];let dx=0,dz=0;for(let k=0;k<n;k++){const [gx,gz]=grad(x,z),g=Math.hypot(gx,gz);if(g<1e-5)break;let ux=sens*gx/g,uz=sens*gz/g;if(k){ux=ux*.55+dx*.45;uz=uz*.55+dz*.45;const nn=Math.hypot(ux,uz)||1;ux/=nn;uz/=nn;}dx=ux;dz=uz;x+=ux*pas;z+=uz*pas;if(sens<0&&solKm(x,z)<=.0003){out.push([x,z]);for(let e=0;e<5;e++){x+=ux*pas;z+=uz*pas;out.push([x,z]);}break;}out.push([x,z]);}return out;};   // à la mer, le ruisseau se prolonge de 0,35 km vers le large (amincie ensuite par les embouchures)
   let nr=0,nc=0;
   lieuxB.filter(b=>!b.riv).forEach(b=>{
    const amont=marche(b.x,b.z,1,22,.07),aval=marche(b.x,b.z,-1,10,.07);
    if(amont.length<4)return;
    const chaine=[...amont.slice().reverse(),[b.x,b.z],...aval],pts=chaine.map((q,i)=>{const [px,py]=pxw(q[0],q[1]),acc=Math.min(40,10+i*(30/chaine.length));return [px,py,land(px,py),acc];});
    const S=RV.sections(pts,{px2w,sol:solKm,petit:small,recentrer:false});if(S.length<4)return;
    RSEC.push(S);b.riv=true;b.cuvette=false;nr++;
    // chute : la fenêtre de 0,28 km qui perd le plus d'altitude sur l'amont
    let meil=-1,bk=0;for(let k=0;k+4<amont.length;k++){const dz=(solKm(amont[k+4][0],amont[k+4][1])-solKm(amont[k][0],amont[k][1]))*1000;if(dz>meil){meil=dz;bk=k;}}
    if(meil>=25){const q=amont[bk+4],[px,py]=pxw(q[0],q[1]);const n0=liste.length;faire({id:'ruisseau-'+b.id,nom:'Chute du ruisseau de '+b.nom,haut:Math.min(60,Math.round(meil*.8)),large:12,icone:'💧',texte:'Ruisseau du jeu qui alimente '+b.nom+' (tracé de jeu, pas une rivière nommée).'},px,py,false);if(liste.length>n0){nc++;nommees.push([px,py]);}}
   });
   if(nr)console.log('Ruisseaux d\'alimentation : '+nr+' bassins reliés, '+nc+' chutes');
  }catch(e){console.warn('ruisseaux',e);}}
  faireGorges(lieuxB);
  lieuxB.forEach(b=>{if(b.r>=.1){b.cuvette=true;}});   // un lac est creusé (cuvette), il ne suit pas une gorge
  if(/[?&]bassins=0\b/.test(location.search)){lieuxB.forEach(l=>{const g=Math.max(0,solKm(l.x,l.z)),r=l.r;
   const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
   m.rotation.x=-Math.PI/2;m.position.set(l.x,g+.0008,l.z);m.renderOrder=3;m.name='bassin-'+l.id;scene.add(m);});}
  else{const CU=creerCuvettes({scene,host,solKm,lieux:lieuxB,W,H,KM,small,eauMat:GORGES&&GORGES.eau&&GORGES.eau.material});if(CU.n)console.log('Cuvettes creusées : '+CU.n);BAS=creerBassins({scene,solKm,lieux:lieuxB,small});}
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
  maj(t,dt,nuit){if(BAS)BAS.maj(t,nuit);if(GORGES){tRiv+=(dt||0)*VIT_RIV;GORGES.maj(tRiv,dt,nuit);}lointain(nuit||0);liste.forEach((c,i)=>{c.tex.offset.y-=dt*(.55+.12*i);const E2=c.emb;if(E2){const dd=Math.hypot(camera.position.x-c.bx,camera.position.z-c.bz),on=dd<4.5;E2.pts3.visible=on;if(on){const fa=(1-Math.min(1,dd/4.5))*E2.eau*(1-nuit*.6);for(let k=0;k<E2.NP;k++){let f=E2.ph[k]+dt*(.35+.25*E2.sd[k*3+1]);if(f>1)f-=1;E2.ph[k]=f;const r=E2.larg*(.6+2.2*f)*1.6,hh=.006+.1*Math.sqrt(f)*E2.sd[k*3+1];E2.pp[k*3]=c.bx+E2.sd[k*3]*r+Math.sin(t*.8+k)*.002;E2.pp[k*3+1]=c.by+.003+hh;E2.pp[k*3+2]=c.bz+E2.sd[k*3+2]*r;const a=Math.sin(Math.PI*f)*.42*fa;E2.cc[k*3]=E2.cc[k*3+1]=E2.cc[k*3+2]=a;}E2.pts3.geometry.attributes.position.needsUpdate=true;E2.pts3.geometry.attributes.color.needsUpdate=true;}}c.brumes.forEach((sp,k)=>{sp.material.opacity=(.42+.2*Math.sin(t*1.3+k*2+i))*(1-nuit*.5);});});
   const tr=host.terrain;if(tr)tr.uniforms.kwLavaGlow.value=.1+1.1*nuit;},
  suivre(x,z){for(const c of liste){if(!c.vu&&c.d.texte&&dist(x,z,c)<.55){c.vu=true;return c.d;}}return null;},
  proche(x,z){let k=0;for(const c of liste){k=Math.max(k,1-dist(x,z,c)/1.3);}return Math.max(0,k);},
  // arc-en-ciel dans les embruns : face à la caméra, seulement quand le soleil est bas ou moyen et dans le dos du regard
  arc(sol,clair){if(!ARC.mesh){return;}const n=Math.hypot(sol[0],sol[1],sol[2])||1,sx=sol[0]/n,sy=sol[1]/n,sz=sol[2]/n,el=Math.max(0,Math.min(1,(sy-.08)/.12))*(1-Math.max(0,Math.min(1,(sy-.55)/.2)));
   camera.getWorldDirection(ARC.d);const dos=Math.max(0,Math.min(1,(-(ARC.d.x*sx+ARC.d.y*sy+ARC.d.z*sz)-.05)/.5));
   let best=null,bd=1e9;for(const c of liste){const d2=Math.hypot(camera.position.x-c.bx,camera.position.z-c.bz);if(d2<bd){bd=d2;best=c;}}
   const v=best?el*dos*clair*Math.max(0,Math.min(1,(3.2-bd)/1.6))*Math.min(1,best.emb.eau*1.2):0;ARC.mesh.visible=v>.02;if(!ARC.mesh.visible)return;
   const d=Math.max(.12,bd*.2);ARC.mesh.position.set(best.bx,best.by+d*.35,best.bz);ARC.mesh.quaternion.copy(camera.quaternion);ARC.mesh.scale.setScalar(d);ARC.mesh.material.opacity=Math.min(.8,v*.85);}};
}
