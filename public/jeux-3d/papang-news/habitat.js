// Repères humains de Paille-en-queue (8 déc. 2026). Époque par défaut : 1950, avec le petit train (?epoque=1970, ?epoque=1850 ou ?epoque=2026 pour comparer ; en 1970 le petit train est fermé) : kaz créoles en bois, paille et tôle, route de ceinture complète, route des Plaines, route de Cilaos (ouverte en 1932), petit train de Saint-Benoît à Saint-Pierre, usines à sucre, pas de route du Littoral (1963). Époque 1850 : l'île en 1850, deux ans après l'abolition de l'esclavage (20 décembre 1848), quatre ans avant l'achèvement de la route de ceinture :
// peu de maisons, des chemins de terre, des champs de canne et des petites usines à sucre qui fument. Ni route goudronnée, ni train (il arrive en 1882), ni port du Port, ni aéroport.
// ?epoque=2026 remet les villages, la route et les deux sucreries d'aujourd'hui (version moderne, pour comparer).
// Tout est généré sur le relief du jeu (solKm) : aucune donnée cadastrale, positions approximatives. ?habitat=0 pour couper.
import * as T from './lib/kwworld-marcheur/three-kw.js';
// villes : [id du site, nombre de maisons, rayon d'étalement en km]
const VILLES=[['saint-denis',110,1.7],['saint-paul',70,1.4],['saint-pierre',95,1.6],['le-port',60,1.2],['saint-benoit',55,1.3],['saint-gilles',55,1.1],['saint-leu',45,1.1],['etang-sale',30,.9],['saint-louis',60,1.3],['saint-joseph',45,1.2],['saint-philippe',22,1],['sainte-rose',24,1],['saint-andre',60,1.3],['le-tampon',60,1.4],['plaine-palmistes',20,.9],['hell-bourg',16,.5],['cilaos',22,.6],['salazie',16,.6],['gillot',20,.7]];
// route du littoral : les villes dans l'ordre, tout autour de l'île
const RT_2026=['saint-denis','gillot','saint-benoit','sainte-rose','saint-philippe','cap-mechant','saint-joseph','saint-pierre','etang-sale','saint-leu','saint-gilles','saint-paul','le-port','saint-denis'];
const CHAMPS=['saint-andre','saint-benoit','saint-louis','saint-pierre','saint-paul','saint-joseph','saint-leu','le-port','saint-denis','sainte-rose'];
const SUCRERIES=[['saint-andre','Bois-Rouge',.5,.3],['saint-louis','Le Gol',.4,.6]];
// 1850 : peu d'habitations, aucune ville nouvelle (le Port et l'aéroport n'existent pas encore)
const VILLES_1850=[['saint-denis',48,1],['saint-paul',30,.9],['saint-pierre',36,1],['saint-benoit',22,.8],['saint-gilles',8,.5],['saint-leu',20,.8],['etang-sale',8,.5],['saint-louis',18,.8],['saint-joseph',16,.8],['saint-philippe',8,.6],['sainte-rose',10,.6],['saint-andre',22,.8],['le-tampon',10,.6],['plaine-palmistes',5,.5],['hell-bourg',10,.4],['cilaos',6,.4],['salazie',5,.4]];
// petites usines à sucre (vapeur), un peu en retrait de la côte : [site, décalage vers l'intérieur en km]
// 1950 : environ 250 000 habitants (contre 870 000 aujourd'hui), des kaz créoles dans les bourgs et le long des routes
const VILLES_1950=[['saint-denis',90,1.3],['saint-paul',55,1.1],['saint-pierre',70,1.2],['le-port',22,.6],['saint-benoit',45,1],['saint-gilles',14,.6],['saint-leu',38,.9],['saint-louis',46,1],['saint-joseph',36,1],['saint-philippe',16,.8],['sainte-rose',20,.8],['saint-andre',50,1],['le-tampon',40,1.1],['plaine-palmistes',14,.7],['plaine-cafres',12,.7],['hell-bourg',18,.45],['cilaos',24,.5],['salazie',14,.5],['gillot',10,.5]];
// usines à sucre en activité vers 1950 (communes : Saint-André Bois-Rouge, Saint-Benoît Beaufonds, Saint-Paul Savanna et Vue-Belle, Saint-Leu Stella, Saint-Louis Le Gol, Saint-Pierre Grands-Bois et Pierrefonds) : [site, retrait vers l'intérieur km, décalage le long de la côte km]
const USINES_1950=[['saint-andre',.8,0],['saint-benoit',.8,0],['saint-paul',.9,.4],['saint-paul',1.4,-.8],['saint-leu',.7,0],['saint-louis',.9,0],['saint-pierre',.9,.5],['saint-pierre',1.3,-.9]];
const USINES_1850=[['saint-andre',.8],['saint-benoit',.8],['sainte-rose',.7],['saint-joseph',.8],['saint-pierre',.9],['saint-louis',.9],['saint-leu',.7],['saint-paul',.9],['saint-denis',.9]];
export function creerHabitat({scene,solKm,SITES,small,mondeXZ}){
 if(/[?&]habitat=0\b/.test(location.search))return {maj(){},habite:()=>false};
 const EP=/[?&]epoque=(2026|actuel)\b/.test(location.search)?2026:/[?&]epoque=1850\b/.test(location.search)?1850:/[?&]epoque=1970\b/.test(location.search)?1970:1950,ANCIEN=EP<2026,E50=EP===1950||EP===1970;
 let sd=20261208;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
 const site=id=>SITES.find(q=>q.id===id);
 const pente=(x,z)=>Math.max(Math.abs(solKm(x+.04,z)-solKm(x-.04,z)),Math.abs(solKm(x,z+.04)-solKm(x,z-.04)));
 const groupe=new T.Group();scene.add(groupe);
 // clairières : la végétation du jeu s'écarte des maisons, des chemins et des champs (grille de 0,3 km)
 const zones=new Map();const clair=(x,z,r)=>{const I=Math.floor(x/.3),J=Math.floor(z/.3),k=I*100003+J;(zones.get(k)||zones.set(k,[]).get(k)).push([x,z,r]);};
 // Collisions (15 déc. 2026) : routes et voie ferrée connues segment par segment (plus aucun arbre entre deux points de la route), kaz jamais l'une sur l'autre ni sur la route
 const SG=.2,segs=new Map(),segAdd=(x1,z1,x2,z2)=>{const s=[x1,z1,x2,z2],vu=new Set();for(const t of [0,.5,1]){const k=Math.floor((x1+(x2-x1)*t)/SG)*100003+Math.floor((z1+(z2-z1)*t)/SG);if(vu.has(k))continue;vu.add(k);(segs.get(k)||segs.set(k,[]).get(k)).push(s);}};
 const surRoute=(x,z,m)=>{const I=Math.floor(x/SG),J=Math.floor(z/SG);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=segs.get((I+i)*100003+(J+j));if(l)for(const s of l){const dx=s[2]-s[0],dz=s[3]-s[1],L=dx*dx+dz*dz||1e-9,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/L));if(Math.hypot(s[0]+dx*t-x,s[1]+dz*t-z)<m)return true;}}return false;};
 const KZ=.05,kz=new Map(),kazAdd=(x,z)=>{const k=Math.floor(x/KZ)*100003+Math.floor(z/KZ);(kz.get(k)||kz.set(k,[]).get(k)).push([x,z]);},procheKaz=(x,z,r=.014)=>{const I=Math.floor(x/KZ),J=Math.floor(z/KZ);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=kz.get((I+i)*100003+(J+j));if(l)for(const q of l)if(Math.hypot(q[0]-x,q[1]-z)<r)return true;}return false;};
 const habite=(x,z)=>{const I=Math.floor(x/.3),J=Math.floor(z/.3);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=zones.get((I+i)*100003+(J+j));if(l)for(const q of l)if(Math.hypot(q[0]-x,q[1]-z)<q[2])return true;}return surRoute(x,z,.012);};
 let KAZ=null;const LI=[];
 // ---------- villages : murs pastel et toits de tôle colorés ----------
 const murs=[],toits=[];
 (EP===1850?VILLES_1850:E50?VILLES_1950:VILLES).forEach(([id,n,ray])=>{const q=site(id);if(!q)return;const nn=Math.round(n*(EP===1970?1.6:1)*(small?.7:1));
  for(let k=0,essais=0;k<nn&&essais<nn*8;essais++){
   const a=rnd()*6.283,d=Math.abs((rnd()+rnd()+rnd()-1.5))*ray*1.15;let x=q.x+Math.cos(a)*d,z=q.z+Math.sin(a)*d,ang=a;
   // au centre, les maisons s'alignent sur un quadrillage de rues (angle propre à chaque ville) ; en périphérie elles restent éparses
   if(d<ray*.55){let hs=0;for(const ch of id)hs=(hs*31+ch.charCodeAt(0))%628;const th=hs/100,cs=Math.cos(th),sn=Math.sin(th),P=.05,u=x*cs+z*sn,v=-x*sn+z*cs,u2=Math.round(u/P)*P,v2=Math.round(v/P)*P;x=u2*cs-v2*sn;z=u2*sn+v2*cs;ang=th/3+(rnd()<.5?0:.5236);}
   const g=solKm(x,z);
   if(g<.006||pente(x,z)>.018||procheKaz(x,z))continue;
   murs.push([x,g,z,ang]);kazAdd(x,z);clair(x,z,.055);k++;}});
 // îlets de Mafate (10 déc. 2026) : pas de route, quelques cases à toit de tôle vif groupées sur les replats du cirque (positions approximatives)
 if(mondeXZ){[['Roche Plate',-21.0684,55.4040,7],['Marla',-21.1030,55.4344,8],['La Nouvelle',-21.0790,55.4260,10],['Cayenne',-21.0387,55.4044,7],['Grand Place',-21.0430,55.4100,6],['Aurère',-21.0580,55.3990,6],['Îlet à Bourse',-21.0420,55.4230,5],['Îlet à Malheur',-21.0330,55.4290,5],['Les Orangers',-21.0620,55.4090,6],['Îlet des Lataniers',-21.0450,55.3960,4]].forEach(([nom,la,lo,n])=>{
   const c=mondeXZ(la,lo);let k=0;for(let es=0;k<n&&es<n*40;es++){const a=rnd()*6.283,d=Math.sqrt(rnd())*.22,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,g=solKm(x,z);if(g<.02||pente(x,z)>.07||procheKaz(x,z))continue;murs.push([x,g,z,rnd()*2]);kazAdd(x,z);clair(x,z,.04);k++;}});}
 const lum=new T.MeshBasicMaterial({color:0xffc070,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false});
 {const nm=murs.length,wall=new T.InstancedMesh(ANCIEN?(E50?new T.BoxGeometry(.008,.003,.006):new T.BoxGeometry(.009,.0032,.0065)):new T.BoxGeometry(.010,.003,.008),new T.MeshLambertMaterial({color:0xffffff}),nm),
   roof=new T.InstancedMesh(ANCIEN?(E50?new T.ConeGeometry(.0055,.002,4):new T.ConeGeometry(.0062,.0022,4)):new T.ConeGeometry(.0065,.002,4),new T.MeshLambertMaterial({color:0xffffff}),nm);
  const pas=E50?[0xd9c9a8,0xc4a878,0x9c8a6a,0xe6dcc4,0xb9c9d6,0xcfa090]:ANCIEN?[0xf1e8d4,0xe8dcc0,0xcdb48a,0xa88b62,0xf4efe2]:[0xf4ead6,0xf2d9b8,0xe9f0e0,0xf6e3e3,0xdfeaf5,0xfaf3c8],tol=E50?[0x9aa0a8,0xb4573a,0x9aa0a8,0x4f7d5a,0xc9a64a,0xc2432c]:ANCIEN?[0x6b4b2e,0x7a5a36,0x5d4630,0xb59a52,0xa88c48]:[0xb8452e,0x9b2f2f,0x3d6f9b,0x3f7d4f,0x8a8f95,0xc7682c],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color(),sc=new T.Vector3(1,1,1);
  murs.forEach(([x,g,z,a],i)=>{e.set(0,a*3,0);q.setFromEuler(e);const f=.8+rnd()*.5;sc.set(f,1,f);
   m.compose(new T.Vector3(x,g+.0015,z),q,sc);wall.setMatrixAt(i,m);c.setHex(pas[(rnd()*pas.length)|0]);wall.setColorAt(i,c);
   e.set(0,a*3+.785,0);q.setFromEuler(e);m.compose(new T.Vector3(x,g+.004,z),q,sc);roof.setMatrixAt(i,m);c.setHex(tol[(rnd()*tol.length)|0]);roof.setColorAt(i,c);});
  wall.frustumCulled=false;roof.frustumCulled=false;groupe.add(wall,roof);
  // lumières des maisons le soir (11 déc. 2026) : un petit point chaud par maison, allumé quand la nuit tombe (`?lumieres=0` pour couper)
  if(!/[?&]lumieres=0\b/.test(location.search)){const lg=new T.InstancedMesh(new T.BoxGeometry(.005,.002,.005),lum,nm);let kk=0;
   murs.forEach(([x,g,z],i)=>{if(rnd()<.82){m.compose(new T.Vector3(x,g+.0052,z),q.identity(),new T.Vector3(1,1,1));LI[i]=kk;lg.setMatrixAt(kk++,m);}});lg.count=kk;lg.frustumCulled=false;lg.renderOrder=3;groupe.add(lg);KAZ={wall,roof,lg};}if(!KAZ)KAZ={wall,roof,lg:null};}
 // ---------- routes : tracé d'après les archives (Route Royale de ceinture, chemin de la Montagne) ----------
 // Sources : la route de ceinture est achevée en 1854 à travers les laves du Brûlé (Histoire abrégée de l'île Bourbon, 1883) ; la route de la Montagne (Saint-Denis, La Possession)
 // est ouverte par sections de 1849 à 1854 ; avant elle, le seul chemin entre Saint-Paul et Saint-Denis est le chemin des Anglais, pavé en 1775 (TCO) ; Route Royale et chemin de ligne dès 1780.
 // En 1850 il y a donc un trou dans la route de ceinture, entre Sainte-Rose et Saint-Philippe. Les points restent approximatifs : on suit le littoral du jeu entre les bourgs.
 {const pose=(x,z,lo,hi)=>{for(let k=0;k<70;k++){const g=solKm(x,z),L=Math.hypot(x,z)||1;if(g<lo){x-=x/L*.12;z-=z/L*.12;}else if(g>hi){x+=x/L*.12;z+=z/L*.12;}else break;}return [x,z];};
  // point de passage sur la Montagne : entre Saint-Paul et Saint-Denis, plus haut que la côte
  const montagne=()=>{const a=site('saint-paul'),b=site('saint-denis');if(!a||!b)return null;let x=(a.x+b.x)/2,z=(a.z+b.z)/2;const L=Math.hypot(x,z)||1;for(let k=0;k<80;k++){const g=solKm(x,z);if(g>=.35)break;x-=x/L*.15;z-=z/L*.15;}return [x,z];};
  const LIGNES=E50?[['saint-denis','saint-andre','saint-benoit','sainte-rose','saint-philippe','saint-joseph','saint-pierre','saint-louis','saint-leu','saint-gilles','saint-paul'],['saint-paul','@montagne','saint-denis'],['saint-pierre','le-tampon','plaine-cafres','plaine-palmistes','saint-benoit'],['saint-louis','cilaos'],['saint-andre','salazie','hell-bourg']]:ANCIEN?[['saint-denis','saint-andre','saint-benoit','sainte-rose'],['saint-philippe','saint-joseph','saint-pierre','saint-louis','etang-sale','saint-leu','saint-gilles','saint-paul'],['saint-paul','@montagne','saint-denis']]:[RT_2026];
  const pos=[],idx=[],w=EP===1970?.0035:E50?.003:ANCIEN?.0025:.0035;let base=0;
  LIGNES.forEach(ids=>{const pts=[];
   for(let i=0;i+1<ids.length;i++){const P=id=>id==='@montagne'?(()=>{const m=montagne();return m?{x:m[0],z:m[1],mont:1}:null;})():site(id);const a=P(ids[i]),b=P(ids[i+1]);if(!a||!b)continue;
    const haut=a.mont||b.mont,L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(2,Math.ceil(L/.18));
    for(let k=0;k<n;k++){const t=k/n;pts.push(haut?[a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t]:pose(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.012,.07));}}
   if(pts.length<2)return;
   pts.forEach((p,i)=>{const n=pts[Math.min(pts.length-1,i+1)],pr=pts[Math.max(0,i-1)];let dx=n[0]-pr[0],dz=n[1]-pr[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const y=(x,z)=>Math.max(solKm(x,z),.004)+.004,sx=-dz*w,sz=dx*w;
    clair(p[0],p[1],.035);if(i)segAdd(pr[0],pr[1],p[0],p[1]);
    pos.push(p[0]+sx,y(p[0]+sx,p[1]+sz),p[1]+sz,p[0]-sx,y(p[0]-sx,p[1]-sz),p[1]-sz);
    if(i){const a=base+(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
   base+=pts.length*2;});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:EP===1970?0x6f6a60:E50?0x9a8a70:ANCIEN?0x9a8460:0x4a4c50,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mesh.frustumCulled=false;groupe.add(mesh);}
 // ---------- petit train (CFR) : voie étroite de Saint-Benoît à Saint-Pierre, entre la route et la mer (branche sud fermée en 1956, branche nord en 1963) ----------
 if(EP===1950){const pos=[],idx=[];let base=0;const ids=['saint-benoit','saint-andre','gillot','saint-denis','le-port','saint-paul','saint-leu','saint-louis','saint-pierre'],pts=[];
  for(let i=0;i+1<ids.length;i++){const a=site(ids[i]),b=site(ids[i+1]);if(!a||!b)continue;const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(2,Math.ceil(L/.18));for(let k=0;k<n;k++){const t=k/n;let x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;for(let u=0;u<70;u++){const g=solKm(x,z),R=Math.hypot(x,z)||1;if(g<.006){x-=x/R*.12;z-=z/R*.12;}else if(g>.04){x+=x/R*.12;z+=z/R*.12;}else break;}pts.push([x,z]);}}
  if(pts.length>1){pts.forEach((p,i)=>{const n=pts[Math.min(pts.length-1,i+1)],pr=pts[Math.max(0,i-1)];let dx=n[0]-pr[0],dz=n[1]-pr[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const y=(x,z)=>Math.max(solKm(x,z),.004)+.0045,sx=-dz*.0022,sz=dx*.0022;clair(p[0],p[1],.03);if(i)segAdd(pr[0],pr[1],p[0],p[1]);pos.push(p[0]+sx,y(p[0]+sx,p[1]+sz),p[1]+sz,p[0]-sx,y(p[0]-sx,p[1]-sz),p[1]-sz);if(i){const a=base+(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:0x2e2b28,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));mesh.frustumCulled=false;groupe.add(mesh);}}
 // ---------- champs de canne : parcelles posées sur le relief, rangs alternés ----------
 const uCanne={value:0};
 const PARC=[]; // parcelles posées (centre, axes, taille, teinte) : la canne en 3D de flore-3d.js s'y plante
 {const pos=[],col=[],idx=[],nx=7,nz=4,teintes=[[.34,.58,.18],[.45,.66,.2],[.62,.68,.24],[.72,.64,.28]];let nb=0;
  // damier : chaque bourg a ses blocs de parcelles alignées, séparées par des chemins, avec des teintes alternées (canne haute, jeune repousse, coupée, labour)
  const teintesD=[[.5,.82,.18],[.2,.46,.12],[.82,.74,.28],[.66,.52,.28],[.42,.27,.17],[.34,.62,.22],[.74,.86,.3]],poids=[.22,.2,.14,.12,.1,.12,.1];
  let dernTeinte=0;const tire=()=>{let r=rnd(),i=0;for(;i<poids.length-1&&r>poids[i];i++)r-=poids[i];dernTeinte=i;return teintesD[i];};
  CHAMPS.forEach(id=>{const q=site(id);if(!q)return;
   const th=rnd()*3.14,cx=Math.cos(th),sz=Math.sin(th),Lx=.3,Lz=.22,gap=.035,cible=(small?40:110)*(ANCIEN?1.4:1)|0;
   let k=0;const dm=ANCIEN?.9:1.3,dM=ANCIEN?6.4:5.2;
   const cand=[];const bl=new Map();for(let j=-22;j<=22;j++)for(let i=-22;i<=22;i++){const bk=Math.floor((i+22)/4)+','+Math.floor((j+22)/3);if(!bl.has(bk))bl.set(bk,rnd());cand.push([i,j,bl.get(bk)+rnd()*.02]);}cand.sort((a,b)=>a[2]-b[2]);
   for(const [i,j] of cand){
    if(k>=cible)break;
    const u=i*(Lx+gap),v=j*(Lz+gap),x=q.x+u*cx-v*sz,z=q.z+u*sz+v*cx,dd=Math.hypot(x-q.x,z-q.z);if(dd<dm||dd>dM)continue;
    const g=solKm(x,z);if(g<.02||g>.33||pente(x,z)>.03||habite(x,z))continue;
    const t=tire(),ti=dernTeinte,loc=[];let bon=true;
    for(let jj=0;jj<=nz;jj++)for(let ii=0;ii<=nx;ii++){const uu=(ii/nx-.5)*Lx,vv=(jj/nz-.5)*Lz,x2=x+uu*cx-vv*sz,z2=z+uu*sz+vv*cx,h=solKm(x2,z2);if(h<.012){bon=false;}
      const r=.88+.12*Math.sin(ii*Math.PI*2);loc.push([x2,h+.0055,z2,r]);}
    if(!bon)continue;
    const b0=pos.length/3;loc.forEach(l=>{pos.push(l[0],l[1],l[2]);col.push(t[0]*l[3],t[1]*l[3],t[2]*l[3]);});
    for(let jj=0;jj<nz;jj++)for(let ii=0;ii<nx;ii++){const a0=b0+jj*(nx+1)+ii;idx.push(a0,a0+nx+1,a0+1,a0+1,a0+nx+1,a0+nx+2);}
    PARC.push({n:PARC.length,x,z,cx,sz,Lx,Lz,t:ti});clair(x,z,.2);k++;nb++;}});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  const matC=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  // onde de vent sur la canne (10 déc. 2026) : une vague de lumière traverse les champs d'est en ouest, comme les panaches qui ondulent
  matC.onBeforeCompile=sh=>{sh.uniforms.kwT=uCanne;sh.vertexShader='varying vec2 kwP2;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n kwP2=position.xz;');
   sh.fragmentShader='uniform float kwT;varying vec2 kwP2;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float kwr=.5+.5*sin(kwT*.9+kwP2.x*2.4+kwP2.y*.7);float kwf=.5+.5*sin(kwT*2.3+kwP2.x*31.+kwP2.y*23.);diffuseColor.rgb*=.84+.2*kwr+.05*kwf;');};
  const mesh=new T.Mesh(geo,matC);mesh.frustumCulled=false;groupe.add(mesh);}
 // ---------- sucreries : cheminée, bâtiment, fumée qui monte et part vers l'ouest (les alizés soufflent de l'est) ----------
 const cv=document.createElement('canvas');cv.width=cv.height=64;{const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(235,235,235,.85)');g.addColorStop(1,'rgba(235,235,235,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}
 const tex=new T.CanvasTexture(cv),fumees=[];
 const USINES=E50?USINES_1950.map(([id,rec,lat])=>{const q=site(id);if(!q)return null;const L=Math.hypot(q.x,q.z)||1,ix=-q.x/L,iz=-q.z/L;return [id,'',ix*rec-iz*lat,iz*rec+ix*lat];}).filter(Boolean):ANCIEN?USINES_1850.map(([id,rec])=>{const q=site(id);if(!q)return null;const L=Math.hypot(q.x,q.z)||1;return [id,'',-q.x/L*rec,-q.z/L*rec];}).filter(Boolean):SUCRERIES;
 USINES.forEach(([id,nom,dx,dz])=>{const q=site(id);if(!q)return;const x=q.x+dx,z=q.z+dz,g=Math.max(.005,solKm(x,z));
  const bat=new T.Mesh(ANCIEN?new T.BoxGeometry(.04,.016,.022):new T.BoxGeometry(.06,.022,.03),new T.MeshLambertMaterial({color:0x9aa0a6}));bat.position.set(x,g+.011,z);
  const chem=new T.Mesh(ANCIEN?new T.CylinderGeometry(.003,.0042,.05,10):new T.CylinderGeometry(.004,.0055,.07,10),new T.MeshLambertMaterial({color:0xa5523a}));chem.position.set(x+.02,g+(ANCIEN?.025:.035),z);
  groupe.add(bat,chem);
  const nb=small?10:18,l=[];for(let i=0;i<nb;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:.5,fog:true}));sp.renderOrder=4;groupe.add(sp);l.push({sp,ph:i/nb});}
  fumees.push({x:x+.02,y:g+(ANCIEN?.05:.07),z,l});});
 // kaz tombées sur une route ou sur la voie : retirées (mur, toit et lumière)
 let retirees=0;const OG=.1,obs=new Map(),obAdd=(x,z,r,top)=>{const k=Math.floor(x/OG)*100003+Math.floor(z/OG);(obs.get(k)||obs.set(k,[]).get(k)).push([x,z,r,top]);};
 if(KAZ){const zero=new T.Matrix4().makeScale(0,0,0);murs.forEach(([x,g,z],i)=>{if(surRoute(x,z,.0095)){KAZ.wall.setMatrixAt(i,zero);KAZ.roof.setMatrixAt(i,zero);if(KAZ.lg&&LI[i]!==undefined)KAZ.lg.setMatrixAt(LI[i],zero);retirees++;}else obAdd(x,z,.0062,g+.0055);});
  KAZ.wall.instanceMatrix.needsUpdate=true;KAZ.roof.instanceMatrix.needsUpdate=true;if(KAZ.lg)KAZ.lg.instanceMatrix.needsUpdate=true;}
 USINES.forEach(([id,nom,dx,dz])=>{const q=site(id);if(!q)return;const x=q.x+dx,z=q.z+dz,g=Math.max(.005,solKm(x,z));obAdd(x,z,ANCIEN?.022:.032,g+(ANCIEN?.02:.026));obAdd(x+.02,z,.006,g+(ANCIEN?.052:.072));});
 const pres=(x,z,m,f)=>{const I=Math.floor(x/OG),J=Math.floor(z/OG);let top=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=obs.get((I+i)*100003+(J+j));if(l)for(const q of l)if(Math.hypot(q[0]-x,q[1]-z)<q[2]+m){if(!f)return 1;if(q[3]>top)top=q[3];}}return top;};
 return {habite,parcelles:PARC,epoque:EP,fumees:fumees.length,maisons:murs.length-retirees,retirees,
  // mur(x,z) : dans une kaz ou une usine ; toit(x,z) : altitude (km) du toit sous l'oiseau, 0 sinon ; bati(x,z) : kaz, usine, route ou voie (la canne n'y pousse pas)
  mur:(x,z)=>!!pres(x,z,-.0012,0),toit:(x,z)=>pres(x,z,.003,1),bati:(x,z)=>!!pres(x,z,.006,0)||surRoute(x,z,.009),
  maj(t,dt,nuit){uCanne.value=t;lum.opacity=Math.max(0,Math.min(1,((nuit||0)-.08)/.35))*.95;fumees.forEach(f=>f.l.forEach(s=>{s.ph=(s.ph+dt*.07)%1;const p=s.ph;s.sp.position.set(f.x-p*.2,f.y+p*.1,f.z+Math.sin(p*5)*.01);s.sp.scale.setScalar(.012+p*.06);s.sp.material.opacity=.55*Math.sin(Math.min(1,p*6)*1.57)*(1-p);}));}};
}
