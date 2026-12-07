// Marcher sur l'île : mode survie (V1). L'île avant la colonisation (inhabitée jusqu'en 1663).
// Monde léger : tout est généré autour du marcheur, par cases de 30 m, avec un tirage déterministe.
// Les positions (mares, arbres, animaux) sont tirées au hasard : ce n'est PAS une carte réelle de la faune ou de la flore.
import {creerArticulation} from './articulation.js';
export function startSurvie(host){
const T=host.T,s=host.s,KM=host.KM,W=host.W,H=host.H;
const CS=.03,R=8,SUPER=4;                       // case de 30 m, rayon de 8 cases, mares : 1 par bloc de 4x4 cases
const D=new T.Object3D(),V=new T.Vector3(),colV=new T.Color();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const H32=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;};
const px=x=>x/KM+W/2,pz=z=>z/KM+H/2;
const altM=(x,z)=>host.land(px(x),pz(z));
const gY=(x,z)=>host.kwGeoGround(px(x),pz(z));
const walker=()=>window.KwWalker.state();

// ---------- Textes : découvertes du carnet (sources : IEDOM, archéologie.culture.gouv.fr, HAL Université de La Réunion, liste rouge UICN France) ----------
const FACTS={
 eau:['Eau douce','L\'île avait beaucoup d\'eau douce. Les navires y faisaient escale pour remplir leurs tonneaux : c\'est l\'« aiguade ».'],
 bois:['Les arbres trapus','Les arbres indigènes des Mascareignes dépassent rarement 15 m : les cyclones les gardent trapus.'],
 tamarin:['Tamarin des hauts','Le tamarin des hauts (Acacia heterophylla) forme une forêt entre 1 100 et 2 000 m, du côté abrité de l\'alizé.'],
 palmiste:['Le palmiste rouge','Palmier endémique de La Réunion. Couper son cœur le tue : l\'espèce est aujourd\'hui menacée.'],
 latanier:['Le latanier','Les lataniers sont des palmiers endémiques des Mascareignes. Leurs grandes feuilles servent à couvrir un abri.'],
 tortue:['La tortue géante de Bourbon','Elle mesurait 50 à 110 cm. Les marins l\'embarquaient vivante comme viande fraîche contre le scorbut. Elle a disparu : trois reptiles terrestres endémiques de La Réunion sont éteints.'],
 solitaire:['Le solitaire de La Réunion','C\'était un ibis blanc, qui volait difficilement et aimait la solitude. Le « dodo blanc » de La Réunion est un mythe né de confusions.'],
 oiseau:['L\'oiseau bleu','Des récits du XVIIe siècle décrivent un « oiseau bleu » (la talève de La Réunion). On le connaît par les récits, pas par des os : il reste hypothétique.'],
 oiseaux:['Treize oiseaux disparus','Près d\'un quart des oiseaux de La Réunion ont disparu : treize espèces. L\'arrivée de l\'homme est à l\'origine de la plupart de ces extinctions.'],
 graine:['Semer la forêt','Les grands animaux mangeurs de fruits disséminaient les graines. Les plus grands ont disparu les premiers : aujourd\'hui, le plus gros qui reste est le bulbul.'],
 feu:['Une île déserte','Avant 1663, personne n\'habitait l\'île. Les marins qui descendaient à terre faisaient escale, chassaient, puis repartaient.'],
 abri:['Les premiers habitants','Les premiers habitants s\'installent à Saint-Paul en 1663. Une installation durable date de 1665, avec vingt colons.'],
 papillon:['Le papillon La Pâture','Papilio phorbanta est un papillon noir à taches bleues, propre à La Réunion et protégé. Il fréquente les forêts de basse altitude.'],
 pluie:['La pluie des tropiques','À La Réunion, la pluie tombe surtout en été austral, sur la côte au vent (l\'est). Elle remplit les mares : on peut la boire.'],
 froid:['Le froid des hauts','En altitude, il fait froid. Le Piton des Neiges culmine à 3 069 m.'],
 veloutier:['Le veloutier des plages','Sur le sable des plages poussent des fourrés de veloutiers (Scaevola taccada), des arbustes aux feuilles charnues qui supportent le sel et le vent.'],
 savane:['La forêt semi-sèche de l\'ouest','Entre 200 et 750 m, du côté abrité de l\'alizé, poussaient des lataniers, des benjoins et de petits arbres comme le bois de nèfles. C\'est l\'une des forêts d\'origine les plus menacées de l\'île.'],
 natte:['La forêt humide des bas','Au vent, la forêt de basse altitude (forêt de bois de couleurs des bas) compte plus de 40 espèces d\'arbres, dont le grand natte. Sous les arbres, des fougères couvrent le sol.'],
 couleurs:['La forêt de bois de couleurs des Hauts','C\'est la forêt primaire la mieux conservée et la plus étendue de l\'île, dans un climat frais et pluvieux. Mousses, fougères et orchidées poussent sur les troncs.'],
 lande:['La lande d\'altitude','Au-dessus de 1 700 m, la végétation reste rase : des branles (bruyères) et des ambavilles rabougris par le vent, le froid et l\'humidité de l\'air.'],
 epiphytes:['Les plantes sur les troncs','La fougère nid d\'oiseau, le faham et la petite comète sont des épiphytes : elles vivent sur les arbres de la forêt humide sans les parasiter.'],
 hache:['La hache de pierre','Avant le métal, on taillait des outils dans la pierre. Une hache attachée à un manche par une corde de latanier abat un arbre, mais s\'use vite. Chaque arbre coupé appauvrit la forêt.'],
 torche:['La torche','Une torche s\'allume au feu. Elle éclaire la nuit et réchauffe un peu : les marins l\'utilisaient pour traverser la forêt sombre.'],
 peche:['La pêche à la lance','Dans les mares et les rivières de l\'île vivaient anguilles, chevrettes et cabots. Pêcher trop au même endroit vide la mare : le jeu s\'en souvient.'],
 hutte:['La hutte solide','Une hutte aux murs de bois et de feuilles tient mieux au vent qu\'un simple abri. À La Réunion, on se prépare avant l\'alerte cyclonique, on ne sort pas pendant.'],
 chaleur:['Le soleil de midi','Au bord de mer, entre 11 h et 16 h, le soleil assèche vite. L\'ombre d\'un arbre ou la pluie ralentit la soif.'],
 cyclone:['Le cyclone','La saison cyclonique va de novembre à avril, avec un pic en janvier et février. À La Réunion, l\'alerte passe du jaune à l\'orange, au rouge, puis au violet : on s\'informe, on se prépare, on se confine. Sur l\'île déserte, seule une hutte solide protégeait.']
};
const TIMELINE=[
 ['1502','La carte de Cantino nomme l\'île « Dina Morgabin », l\'île de l\'Ouest : un nom arabe.'],
 ['1507','Le 9 février, des Portugais aperçoivent l\'île et l\'appellent Santa Apolónia.'],
 ['1638','La France prend possession de l\'île, qui reste inhabitée.'],
 ['1663','Premier petit groupe installé à Saint-Paul.'],
 ['1665','Installation durable : vingt colons de la Compagnie des Indes.']
];
const OBJ=[['eau','Boire à une mare'],['bois','Ramasser 3 morceaux de bois'],['feu','Allumer un feu'],['abri','Construire un abri'],['dormir','Dormir dans ton abri'],['graine','Planter une graine'],['hache','Fabriquer une hache de pierre'],['torche','Allumer une torche au feu'],['peche','Pêcher un poisson à la lance'],['cyclone','Survivre à un cyclone'],['nuits','Tenir 3 nuits']];

// ---------- État ----------
const S={soif:100,faim:90,energie:100,vie:100,bal:100,min:480,inv:{bois:0,feuille:0,chou:0,viande:0,cuit:0,graine:0,pierre:0,corde:0,torche:0,poisson:0,poissonCuit:0},outils:{},stock:{},fish:new Map(),torchUntil:0,ombre:false,cycPh:'aucun',
 gone:new Set(),leaf:new Map(),taken:new Set(),planted:[],fire:null,shelter:null,woodCount:0,
 found:new Set(),done:new Set(),pris:0,faints:0,paused:true,sleeping:0,ended:false,run:false,cooldown:0,tickN:0};
const CR={on:false,inv:false,tm:1,meteo:null,am:1,far:false,trees:[],ponds:[],anim:[]};   // mode créateur (voir createur.js)
const art=creerArticulation(host,T);
try{const sv=JSON.parse(localStorage.getItem('kwSurvieV1')||'{}');(sv.found||[]).forEach(k=>S.found.add(k));(sv.done||[]).forEach(k=>{if(k!=='nuits'&&k!=='dormir')S.done.add(k)});}catch(e){}
const save=()=>{try{localStorage.setItem('kwSurvieV1',JSON.stringify({found:[...S.found],done:[...S.done]}))}catch(e){}};

// ---------- Matières et formes ----------
const mStd=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:1,flatShading:true},o));
const gTrunk=new T.CylinderGeometry(.6,1,1,5,1);gTrunk.translate(0,.5,0);
const gCrown=new T.IcosahedronGeometry(1,1);
const gStick=new T.BoxGeometry(1,1,1);
const TYPES={
 arbre:{cap:3000,trunk:'#6b4a2f',cols:['#2f6a3a','#3a7840','#2b5e38','#437f45']},
 palmiste:{cap:1200,trunk:'#8d917a',cols:['#3d7a3a','#4a8a40','#36702f']},
 latanier:{cap:1400,trunk:'#7a6a4a',cols:['#5f8f3a','#6a9a40','#54823a']},
 tamarin:{cap:2200,trunk:'#5d4332',cols:['#4f7a3f','#5a8645','#456f38']},
 colonne:{cap:1200,trunk:'#5a4638',cols:['#2f6a3c','#3a7442','#2b5e38']},
 buisson:{cap:2600,trunk:'#6a5a48',cols:['#4f7a3f','#5a8645','#456f38']},
 touffe:{cap:900,trunk:'#7a8a3a',cols:['#6a9a3e','#7aa848','#5f8f3a']}
};
for(const k in TYPES){const t=TYPES[k];
 t.tr=new T.InstancedMesh(gTrunk,mStd(t.trunk),t.cap);t.cr=new T.InstancedMesh(gCrown,mStd(0xffffff),t.cap);
 t.cc=t.cols.map(c=>new T.Color(c));
 for(const m of [t.tr,t.cr]){m.frustumCulled=false;m.count=0;s.add(m);}
 t.cr.setColorAt(0,t.cc[0]);}
const stickMesh=new T.InstancedMesh(gStick,mStd('#6b4a2f'),600);stickMesh.frustumCulled=false;stickMesh.count=0;s.add(stickMesh);
const stoneMesh=new T.InstancedMesh(gCrown,mStd('#4a4a48'),300);stoneMesh.frustumCulled=false;stoneMesh.count=0;s.add(stoneMesh);

// ---------- Cases (arbres, bois, animaux) et mares ----------
const cache=new Map();
function biome(a){return a<60?'littoral':a<1100?'foret':a<2000?'hauts':'haut'}
function cell(cx,cz){const k=cx+','+cz;let d=cache.get(k);if(d)return d;
 if(cache.size>4000)cache.clear();
 const x0=cx*CS,z0=cz*CS,alt=altM(x0+CS/2,z0+CS/2),M=window.KwFX_FLORE_MONDE,lee=M?M.sousLeVent(lonDe(x0+CS/2)):false;d={alt,lee,trees:[],sticks:[],stones:[],animals:[],under:[]};
 if(alt>4){
  // arbres : espèces choisies par formation végétale (altitude, côté du vent) avec la bibliothèque de flore de KwFX ; repli simple si le module manque
  const b=biome(alt),n=M?M.densiteArbres(alt,lee):(b==='haut'?0:b==='littoral'?3:4);
  for(let i=0;i<n;i++){const x=x0+CS*H32(cx,cz,200+i*9),z=z0+CS*H32(cx,cz,201+i*9),aa=altM(x,z);if(aa<4)continue;
   const c=H32(cx,cz,202+i*9),rot=H32(cx,cz,203+i*9)*6.28,sz=.7+.6*H32(cx,cz,204+i*9);
   const sp=M?M.choisir(aa,lee,H32(cx,cz,205+i*9)):null;
   if(sp){const m=M.meta[sp];d.trees.push({id:'t'+cx+','+cz+','+i,t:m.jeu,sp,h:M.hauteur(sp,c),x,z,sz,rot,c});}
   else{const r=H32(cx,cz,205+i*9);let t;if(b==='littoral')t=r<.4?'latanier':r<.55?'palmiste':'arbre';else if(b==='foret')t=r<.62?'arbre':r<.9?'palmiste':'latanier';else t=r<.8?'tamarin':'arbre';
    d.trees.push({id:'t'+cx+','+cz+','+i,t,x,z,sz,rot,c});}}
  // sous-bois : herbes, fougères, buissons du sol selon la formation
  if(M){const SB=M.sousBois(alt,lee);SB.forEach((u,ui)=>{const nn=Math.round(u.par*(.75+.5*H32(cx,cz,400+ui)));
   for(let j=0;j<nn;j++){const x=x0+CS*H32(cx,cz,500+ui*120+j*3),z=z0+CS*H32(cx,cz,501+ui*120+j*3);if(altM(x,z)<4)continue;
    d.under.push({k:u.k,x,z,rot:H32(cx,cz,502+ui*120+j*3)*6.28,c:H32(cx,cz,503+ui*120+j*3),s:.7+.7*H32(cx,cz,504+ui*120+j*3)});}});}
  const ns=H32(cx,cz,70)<.5?1+(H32(cx,cz,71)<.3?1:0):0;
  for(let i=0;i<ns;i++){const x=x0+CS*H32(cx,cz,72+i),z=z0+CS*H32(cx,cz,74+i);if(altM(x,z)>4)d.sticks.push({id:'s'+cx+','+cz+','+i,x,z,rot:H32(cx,cz,76+i)*6.28});}
  d.stones=[];if(H32(cx,cz,41)<.28){const x=x0+CS*H32(cx,cz,42),z=z0+CS*H32(cx,cz,43);if(altM(x,z)>4)d.stones.push({id:'p'+cx+','+cz,x,z,rot:H32(cx,cz,44)*6.28});}
  const ra=H32(cx,cz,80),rb=H32(cx,cz,81),rc=H32(cx,cz,82);
  if(alt<350&&ra<.07)d.animals.push({kind:'tortue',id:'a'+cx+','+cz+',t',x:x0+CS*H32(cx,cz,83),z:z0+CS*H32(cx,cz,84)});
  if(alt>80&&alt<1500&&rb<.035)d.animals.push({kind:'solitaire',id:'a'+cx+','+cz+',s',x:x0+CS*H32(cx,cz,85),z:z0+CS*H32(cx,cz,86)});
  if(alt>40&&alt<1300&&rc<.045)d.animals.push({kind:'oiseau',id:'a'+cx+','+cz+',o',x:x0+CS*H32(cx,cz,87),z:z0+CS*H32(cx,cz,88)});
 }
 cache.set(k,d);return d;}
const sCache=new Map();
function spring(sx,sz){const k=sx+','+sz;if(sCache.has(k))return sCache.get(k);let v=null;
 if(H32(sx,sz,7)<.6){const sc=CS*SUPER,x=(sx+.15+.7*H32(sx,sz,8))*sc,z=(sz+.15+.7*H32(sx,sz,9))*sc,a=altM(x,z);if(a>6&&a<1900)v={id:'m'+k,x,z,r:.0022+.0013*H32(sx,sz,10)};}
 sCache.set(k,v);return v;}
function nearestSpring(x,z){let best=null,bd=1e9;const sc=CS*SUPER,ix=Math.floor(x/sc),iz=Math.floor(z/sc);
 for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){const m=spring(ix+a,iz+b);if(!m)continue;const d=Math.hypot(m.x-x,m.z-z);if(d<bd){bd=d;best=m;}}
 for(const m of CR.ponds){const d=Math.hypot(m.x-x,m.z-z);if(d<bd){bd=d;best=m;}}
 return best?{m:best,d:bd}:null;}

// ---------- Mares ----------
const pondGeo=new T.CircleGeometry(1,20);pondGeo.rotateX(-Math.PI/2);
const pondMat=new T.MeshStandardMaterial({color:0x3aa6d8,roughness:.15,metalness:.1,emissive:0x0b3550,emissiveIntensity:.5,transparent:true,opacity:.9});
const ponds=new Map();
// ---------- Animaux ----------
const mSh=mStd('#6c6747'),mSk=mStd('#8a8466'),mWh=mStd('#f1efe6'),mDk=mStd('#3b3b40'),mLeg=mStd('#c49a8a'),mBl=mStd('#2f5fc4'),mRd=mStd('#c23a2c');
const sph=new T.SphereGeometry(1,8,6),cyl=new T.CylinderGeometry(1,1,1,6,1),cone=new T.ConeGeometry(1,1,6,1);
function part(g,m,x,y,z,sx,sy,sz,rx=0,rz=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.x=rx;o.rotation.z=rz;return o;}
function mkAnimal(kind){const g=new T.Group();
 if(kind==='tortue'){g.add(part(sph,mSh,0,.00028,0,.00048,.00032,.00064));
  g.add(part(cyl,mSk,0,.00028,.0006,.00012,.00016,.00012,Math.PI/2.4));g.add(part(sph,mSk,0,.0004,.00086,.00011,.0001,.00013));
  for(const [lx,lz] of [[-.00032,.0004],[.00032,.0004],[-.00032,-.0004],[.00032,-.0004]])g.add(part(cyl,mSk,lx,.00008,lz,.00012,.00016,.00012));}
 else if(kind==='solitaire'){g.add(part(sph,mWh,0,.00052,0,.00022,.00026,.00046));g.add(part(cyl,mWh,0,.00078,.00036,.00005,.00026,.00005,-.5));
  g.add(part(sph,mDk,0,.00098,.00052,.00009,.00009,.00011));g.add(part(cone,mDk,0,.00092,.00086,.00004,.00032,.00004,Math.PI/2+.5));
  g.add(part(sph,mDk,0,.0005,-.00038,.00013,.0001,.00018));
  for(const lx of[-.00008,.00008])g.add(part(cyl,mLeg,lx,.00024,0,.000025,.00048,.000025));}
 else{g.add(part(sph,mBl,0,.00044,0,.00019,.00022,.00036));g.add(part(sph,mBl,0,.00068,.00032,.00011,.00011,.00011));g.add(part(sph,mRd,0,.00072,.00044,.00005,.00005,.00007));
  g.add(part(cone,mRd,0,.00066,.00056,.000025,.00014,.000025,Math.PI/2));
  for(const lx of[-.00007,.00007])g.add(part(cyl,mRd,lx,.00018,0,.00002,.00036,.00002));}
 return g;}
let cyc=null,cycDay=0;
const animals=[];const spawned=new Set();
function spawnAnimals(pcx,pcz){
 for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(a*a+b*b>R*R)continue;const cx=pcx+a,cz=pcz+b,k=cx+','+cz;if(spawned.has(k))continue;spawned.add(k);
  for(const an of cell(cx,cz).animals){if(S.taken.has(an.id)||animals.some(q=>q.id===an.id))continue;
   const f=Math.pow(S.bal/100,1.5);if(H32(cx,cz,95)>f*CR.am)continue;
   const g=mkAnimal(an.kind);s.add(g);animals.push({id:an.id,kind:an.kind,g,x:an.x,z:an.z,hd:H32(cx,cz,96)*6.28,tm:0,v:0});}}
 for(const e of CR.anim){if(e.dead||animals.some(q=>q.id===e.id))continue;if((Math.floor(e.x/CS)-pcx)**2+(Math.floor(e.z/CS)-pcz)**2>R*R)continue;const g=mkAnimal(e.kind);s.add(g);animals.push({id:e.id,kind:e.kind,g,x:e.x,z:e.z,hd:e.hd||0,tm:0,v:0});}
 for(const k of [...spawned]){const [cx,cz]=k.split(',').map(Number);if((cx-pcx)**2+(cz-pcz)**2>(R+2)**2)spawned.delete(k);}
 for(let i=animals.length-1;i>=0;i--){const an=animals[i],cx=Math.floor(an.x/CS),cz=Math.floor(an.z/CS);if((cx-pcx)**2+(cz-pcz)**2>(R+3)**2){s.remove(an.g);animals.splice(i,1);}}}
function updAnimals(dt,p){
 for(const an of animals){const dx=an.x-p.x,dz=an.z-p.z,d=Math.hypot(dx,dz);an.tm-=dt;
  let sp=0;
  if(an.kind==='tortue'){if(an.tm<=0){an.tm=3+Math.random()*6;an.hd+=(Math.random()-.5)*2.2;an.v=Math.random()<.4?0:.00018;}sp=an.v;}
  else{const fl=an.kind==='solitaire'?{r:.008,v:.0011}:{r:.011,v:.0032};
   if(d<fl.r){an.hd=Math.atan2(dx,dz)+(Math.random()-.5)*.5;sp=fl.v;}
   else{if(an.tm<=0){an.tm=2+Math.random()*5;an.hd+=(Math.random()-.5)*2.4;an.v=Math.random()<.5?0:.0003;}sp=an.v;}}
  const nx=an.x+Math.sin(an.hd)*sp*dt,nz=an.z+Math.cos(an.hd)*sp*dt;
  if(altM(nx,nz)>4){an.x=nx;an.z=nz;}else an.hd+=Math.PI*.6;
  an.g.position.set(an.x,gY(an.x,an.z),an.z);an.g.rotation.y=an.hd;}}

// ---------- Feu, abri, jeunes palmiers ----------
const fireGrp=new T.Group(),fireL=new T.PointLight(0xff9a40,0,.022,0);fireL.position.set(0,.0016,0);
const mFl=new T.MeshBasicMaterial({color:0xff8a1c}),mFl2=new T.MeshBasicMaterial({color:0xffd24a}),mSt=mStd('#55524d');
const flames=[part(cone,mFl,0,.0006,0,.0004,.0012,.0004),part(cone,mFl2,.00012,.0005,.00008,.00022,.0008,.00022),part(cone,mFl2,-.0001,.0005,-.0001,.00018,.0007,.00018)];
flames.forEach(f=>fireGrp.add(f));
for(let i=0;i<7;i++){const a=i/7*6.28;fireGrp.add(part(sph,mSt,Math.cos(a)*.0006,.00018,Math.sin(a)*.0006,.00026,.00018,.00026));}
fireGrp.add(part(cyl,mStd('#3a2a1c'),0,.00008,0,.0003,.00016,.0003));
fireGrp.add(fireL);fireGrp.visible=false;s.add(fireGrp);
const shGrp=new T.Group();
{const mL=mStd('#58863a'),mW=mStd('#6b4a2f');
 const roofA=part(gStick,mL,-.0007,.0009,0,.0001,.0014,.0026,0,-.9),roofB=part(gStick,mL,.0007,.0009,0,.0001,.0014,.0026,0,.9);roofA.rotation.order='ZYX';
 shGrp.add(roofA,roofB,part(cyl,mW,-.0013,.0004,-.0011,.00007,.0008,.00007),part(cyl,mW,-.0013,.0004,.0011,.00007,.0008,.00007),part(cyl,mW,.0013,.0004,-.0011,.00007,.0008,.00007),part(cyl,mW,.0013,.0004,.0011,.00007,.0008,.00007),part(gStick,mStd('#8aa05a'),0,.00005,0,.0024,.00008,.0024));
 shGrp.visible=false;s.add(shGrp);}
const torchGrp=new T.Group(),torchL=new T.PointLight(0xffa850,0,.03,0);
torchGrp.add(part(cyl,mStd('#5a3c24'),0,.0004,0,.00005,.0008,.00005),part(cone,mFl,0,.00092,0,.00014,.0004,.00014),part(cone,mFl2,0,.00088,0,.00008,.00028,.00008),torchL);torchGrp.visible=false;s.add(torchGrp);

// ---------- Instances (arbres, bois) ----------
let lastCell=[1e9,1e9],dirty=true;
// ---------- Flore péi : toute la végétation des étages (bibliothèque de flore + forêt des étages de KwFX) ----------
// Près du joueur : modèles 3D détaillés (flore3d), sous-bois (herbes, fougères, buissons) et épiphytes sur les troncs. Au loin : silhouettes simples teintées par espèce.
const FL={kit:null,meshes:new Map(),flore:null,cap:240,n:0,tri:0,pret:new Set(),herbe:null,herbeMesh:null,nH:0,info:{}};
const FM=()=>window.KwFX_FLORE_MONDE,FB=()=>window.KwFX_FLORE_BIBLIO;
const lonDe=x=>{const m=FM();return m?m.lonLat(px(x),0).lon:55.5;};
const recetteDe=sp=>{const f=FB()&&FB().fiche(sp);return f&&f.recette||null;};
const CAPS={fougeresol:600,scaevola:360,nidoiseau:160,faham:160,angraecum:160};
const colMemo=new Map(),colOf=h=>{let c=colMemo.get(h);if(!c){c=new T.Color(h);colMemo.set(h,c);}return c;};
async function floreInit(l){try{const B=FB(),M=FM();if(!B||!M||!l.flore)return;const f=await l.flore(T,new T.Group());if(!f||!window.KwFX_FLORE3D)return;
  const ok=new Set(window.KwFX_FLORE3D.especes().map(e=>e.id));FL.flore=f;cache.clear();   // les cases déjà tirées avant le chargement de la forêt des étages sont retirées au sort
  // sol : touffe d'herbe de KwFX (on garde sa forme et son vent, on place nous-mêmes les instances autour du joueur)
  try{const h=f.herbe({zone:{x:0,z:0,l:1,p:1},densite:3,couleur:'#ffffff'});s.remove(h.objet);FL.herbe={geometry:h.objet.geometry,material:h.objet.material};
   const m=new T.InstancedMesh(FL.herbe.geometry,FL.herbe.material,3200);m.frustumCulled=false;m.count=0;m.receiveShadow=false;s.add(m);FL.herbeMesh=m;}catch(e){console.error('herbe',e)}
  // recettes à fabriquer : celles du lieu d'abord, puis le reste de l'île (une par tour pour ne pas figer l'écran)
  const w=walker(),alt0=altM(w.x,w.z),lee0=M.sousLeVent(lonDe(w.x)),poids=new Map();
  for(let i=0;i<60;i++){const sp=M.choisir(alt0,lee0,(i+.5)/60),r=sp&&recetteDe(sp);if(r)poids.set(r,(poids.get(r)||0)+1);}
  const tous=new Set();for(const sp in M.meta){const r=recetteDe(sp);if(r)tous.add(r);}
  for(const k of ['fougeresol','scaevola','nidoiseau','faham','angraecum'])tous.add(k);
  const ordre=[...tous].filter(r=>ok.has(r)).sort((a,b)=>(poids.get(b)||0)-(poids.get(a)||0));
  FL.kit={};
  for(const r of ordre){try{Object.assign(FL.kit,B.instancier(f,T,[r],{variantes:r==='fougeresol'?3:2,graine:21}));FL.pret.add(r);}catch(e){console.error('flore',r,e)}
   dirty=true;lastCell=[1e9,1e9];await new Promise(ok2=>setTimeout(ok2,0));}
  FL.info={recettes:[...FL.pret],manquantes:[...tous].filter(r=>!ok.has(r))};dirty=true;lastCell=[1e9,1e9];}catch(e){console.error('flore',e)}}
function floreMesh(id,v,pi,part){const k=id+'|'+v+'|'+pi;let m=FL.meshes.get(k);if(!m){const cap=CAPS[id]||FL.cap;m=new T.InstancedMesh(part.geometry,part.material,cap);m.userData.cap=cap;m.frustumCulled=false;m.count=0;s.add(m);FL.meshes.set(k,m);}return m;}
// pose un modèle détaillé de la recette rec ; h = hauteur voulue en mètres ; renvoie faux si le modèle n'est pas (encore) prêt
function floreModele(rec,x,y,z,rot,c,h,sx){const K=FL.kit&&rec&&FL.kit[rec];if(!K||!K.length)return false;
 const v=Math.floor(c*977)%K.length,E=K[v];if(!E.hauteur)return false;const sc=(h*.001)/E.hauteur;
 D.position.set(x,y,z);D.rotation.set(0,rot,0);D.scale.set(sc*(sx||1),sc,sc*(sx||1));D.updateMatrix();let placed=false;
 E.parts.forEach((part,pi)=>{const m=floreMesh(rec,v,pi,part);if(m.count<m.userData.cap){m.setMatrixAt(m.count++,D.matrix);m.instanceMatrix.needsUpdate=true;placed=true;}});return placed;}
function floreTree(tr,alt){if(!FL.kit||FL.n>=FL.nMax||!tr.sp)return false;const rec=recetteDe(tr.sp);if(!rec)return false;
 const y=gY(tr.x,tr.z);if(!floreModele(rec,tr.x,y,tr.z,tr.rot,tr.c,tr.h))return false;FL.n++;
 // épiphytes sur le tronc des arbres de forêt humide (nid d'oiseau, faham, petite comète)
 const M=FM(),ep=M&&M.epiphytes(tr.sp);if(ep&&ep.length&&H32(tr.x*1e4|0,tr.z*1e4|0,91)<.6){const u=H32(tr.x*1e4|0,tr.z*1e4|0,92),r=ep[Math.floor(u*ep.length)%ep.length],an=u*6.28,ho=tr.h*(.22+.3*H32(tr.x*1e4|0,tr.z*1e4|0,93));
  floreModele(r,tr.x+Math.cos(an)*.0005,y+ho*.001,tr.z+Math.sin(an)*.0005,an,u,.9+.5*u);}
 return true;}
let FLR2=12;
// silhouettes simples : forme -> type d'instances
const FORME_TYPE={rond:'arbre',parasol:'tamarin',colonne:'colonne',buisson:'buisson',touffe:'touffe',palme:'palmiste',eventail:'latanier',fougere:'latanier'};
const OFFS=[];for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++)if(a*a+b*b<=R*R)OFFS.push([a,b,a*a+b*b]);OFFS.sort((p,q)=>p[2]-q[2]);
function rebuild(pcx,pcz){
 for(const m of FL.meshes.values())m.count=0;FL.n=0;FL.nH=0;const bas=FX&&FX.facteur&&FX.facteur()<.7;FLR2=bas?4:9;FL.nMax=bas?70:150;const US2=bas?4:9;
 const n={arbre:0,palmiste:0,latanier:0,tamarin:0,colonne:0,buisson:0,touffe:0};let ns=0;
 const put=(k,x,z,sz,rot,c,small,sp,hm)=>{let hh,tr,cw,ch,cy,th,col=null;const y=gY(x,z),m=sp&&FM()&&FM().meta[sp];
  if(m){k=FORME_TYPE[m.forme]||'arbre';hh=(hm||FM().hauteur(sp,c))*.001;col=colOf(m.couleur);
   switch(k){case'arbre':th=hh*.5;tr=hh*.045;cw=hh*.3;ch=hh*.3;cy=th+ch*.45;break;case'tamarin':th=hh*.55;tr=hh*.045;cw=hh*.42;ch=hh*.13;cy=th+ch*.5;break;
    case'colonne':th=hh*.55;tr=hh*.035;cw=hh*.2;ch=hh*.35;cy=th+ch*.3;break;case'buisson':th=hh*.2;tr=hh*.03;cw=hh*.5;ch=hh*.4;cy=th+ch*.2;break;
    case'touffe':th=hh*.35;tr=hh*.025;cw=hh*.28;ch=hh*.35;cy=th+ch*.1;break;case'palmiste':th=hh*.85;tr=hh*.02;cw=hh*.2;ch=hh*.1;cy=th;break;default:th=hh*.75;tr=hh*.045;cw=hh*.32;ch=hh*.12;cy=th;}}
  else{if(k==='arbre'){th=(.0045+.0045*c)*sz;tr=.0004*sz;cw=(.0034+.0014*c)*sz;ch=.0032*sz;cy=th+ch*.35;}
   else if(k==='palmiste'){th=(.008+.006*c)*sz;tr=.00022;cw=.0022*sz;ch=.0011*sz;cy=th;}
   else if(k==='latanier'){th=(.0016+.0016*c)*sz;tr=.00028;cw=.0019*sz;ch=.0007*sz;cy=th;}
   else{th=(.005+.004*c)*sz;tr=.00035*sz;cw=.0055*sz;ch=.0013*sz;cy=th;}}
  const t=TYPES[k],i=n[k];if(i>=t.cap)return;n[k]++;
  if(small){th*=.35;cw*=.35;ch*=.35;cy=th;}
  D.position.set(x,y,z);D.rotation.set(0,rot,0);D.scale.set(tr,th,tr);D.updateMatrix();t.tr.setMatrixAt(i,D.matrix);
  D.position.set(x,y+cy,z);D.scale.set(cw,ch,cw);D.updateMatrix();t.cr.setMatrixAt(i,D.matrix);
  t.cr.setColorAt(i,col?colV.copy(col).multiplyScalar(.85+.3*c):t.cc[Math.floor(c*t.cc.length)%t.cc.length]);};
 for(const [a,b,d2] of OFFS){const d=cell(pcx+a,pcz+b);const near=d2<=FLR2;
  for(const tr of d.trees)if(!S.gone.has(tr.id)){if(near&&floreTree(tr,d.alt))continue;put(tr.t,tr.x,tr.z,tr.sz,tr.rot,tr.c,false,tr.sp,tr.h);}
  for(const st of d.sticks)if(!S.gone.has(st.id)&&ns<600){D.position.set(st.x,gY(st.x,st.z)+.00008,st.z);D.rotation.set(0,st.rot,0);D.scale.set(.0012,.00011,.00011);D.updateMatrix();stickMesh.setMatrixAt(ns++,D.matrix);}
  // sous-bois : herbes, fougères, buissons du sol (seulement tout près)
  if(d2<=US2&&d.under)for(const u of d.under){
   if(u.k==='herbe'){if(FL.herbeMesh&&FL.nH<3200){const y=gY(u.x,u.z),q=.0016*u.s;D.position.set(u.x,y,u.z);D.rotation.set(0,u.rot,0);D.scale.set(q,.0013*u.s,q);D.updateMatrix();FL.herbeMesh.setMatrixAt(FL.nH,D.matrix);
     FL.herbeMesh.setColorAt(FL.nH,colV.set(FM().teinteHerbe(d.alt,d.lee)).multiplyScalar(.62+.3*u.c));FL.nH++;}}
   else if(FL.kit)floreModele(u.k,u.x,gY(u.x,u.z),u.z,u.rot,u.c,u.k==='fougeresol'?(.7+.7*u.s*.5)*.9:(1.2+1.2*u.c));}}
 for(const e of CR.trees)if((Math.floor(e.x/CS)-pcx)**2+(Math.floor(e.z/CS)-pcz)**2<=R*R)put(e.t,e.x,e.z,e.sz||1,e.rot||0,e.c==null?.5:e.c,false);
 for(const p of S.planted)put('palmiste',p.x,p.z,1,p.rot,.4,Math.min(1,(S.min-p.t0)/1440)<.9?true:false);
 for(const k in TYPES){const t=TYPES[k];t.tr.count=t.cr.count=n[k];t.tr.instanceMatrix.needsUpdate=t.cr.instanceMatrix.needsUpdate=true;if(t.cr.instanceColor)t.cr.instanceColor.needsUpdate=true;}
 if(FL.herbeMesh){FL.herbeMesh.count=FL.nH;FL.herbeMesh.instanceMatrix.needsUpdate=true;if(FL.herbeMesh.instanceColor)FL.herbeMesh.instanceColor.needsUpdate=true;}
 stickMesh.count=ns;stickMesh.instanceMatrix.needsUpdate=true;
 {let np=0;for(let a=-R;a<=R&&np<300;a++)for(let b=-R;b<=R;b++){if(a*a+b*b>R*R)continue;for(const st of cell(pcx+a,pcz+b).stones)if(!S.gone.has(st.id)&&np<300){D.position.set(st.x,gY(st.x,st.z)+.00006,st.z);D.rotation.set(0,st.rot,0);D.scale.set(.00045,.00028,.00036);D.updateMatrix();stoneMesh.setMatrixAt(np++,D.matrix);}}stoneMesh.count=np;stoneMesh.instanceMatrix.needsUpdate=true;}
 // mares
 const sc=CS*SUPER,ix=Math.floor(pcx*CS/sc),iz=Math.floor(pcz*CS/sc),want=new Set();
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const m=spring(ix+a,iz+b);if(!m)continue;want.add(m.id);
  if(!ponds.has(m.id)){const o=new T.Mesh(pondGeo,pondMat);o.scale.set(m.r,1,m.r);o.position.set(m.x,gY(m.x,m.z)+.00018,m.z);s.add(o);ponds.set(m.id,o);}}
 for(const m of CR.ponds){want.add(m.id);if(!ponds.has(m.id)){const o=new T.Mesh(pondGeo,pondMat);o.scale.set(m.r,1,m.r);o.position.set(m.x,gY(m.x,m.z)+.00018,m.z);s.add(o);ponds.set(m.id,o);}}
 for(const [id,o] of ponds)if(!want.has(id)){s.remove(o);ponds.delete(id);}
}

// ---------- Interface ----------
const css=document.createElement('style');
css.textContent=`#kwWalkerInfo,#kwWalkerCredit,#kwWalkerHud{display:none!important}
#sv{position:fixed;inset:0;pointer-events:none;z-index:20000;font:600 13px system-ui,-apple-system,sans-serif;color:#eef6ef}
#sv .bx{position:fixed;background:#102b36d8;border:1px solid #ffffff22;border-radius:14px;box-shadow:0 8px 24px #0005;backdrop-filter:blur(8px)}
#svb{left:calc(10px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));padding:8px 10px;width:122px}
#svb div{display:flex;align-items:center;gap:6px;height:21px}#svb i{font-style:normal;width:18px;text-align:center}
#svb b{flex:1;height:8px;border-radius:5px;background:#ffffff22;overflow:hidden}#svb b u{display:block;height:100%;border-radius:5px;transition:width .3s}
#svt{right:calc(10px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));padding:8px 10px;min-width:118px;text-align:right;line-height:1.35}
#svt small{display:block;font-weight:500;opacity:.85}
#svc{left:calc(10px + env(safe-area-inset-left));top:calc(122px + env(safe-area-inset-top));padding:6px 10px;white-space:nowrap}
#svc span{display:inline-block;transition:transform .2s}
#svr{position:fixed;right:calc(10px + env(safe-area-inset-right));top:calc(86px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:8px;pointer-events:none}
#svr button,#svact{pointer-events:auto;touch-action:manipulation}
#svr button{width:60px;height:50px;border:1px solid #ffffff2e;border-radius:14px;background:#102b36e0;color:#eef6ef;font:600 11px system-ui,sans-serif;padding:0;line-height:1.1;box-shadow:0 6px 18px #0005}
#svr button em{display:block;font-style:normal;font-size:19px}#svr button.on{background:#2f8a6a}
#svact{position:fixed;right:calc(18px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));width:88px;height:88px;border-radius:50%;border:3px solid #ffffff55;background:#2f8a6a;color:#fff;font-size:34px;box-shadow:0 10px 26px #0007;padding:0}
#svact:disabled{background:#2b4a4acc;opacity:.55}
#svl{position:fixed;right:calc(18px + env(safe-area-inset-right));bottom:calc(118px + env(safe-area-inset-bottom));max-width:min(60vw,260px);padding:7px 12px;text-align:center;border-radius:12px;background:#102b36e8;border:1px solid #ffffff22;display:none}
#svh{left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:7px 12px;max-width:calc(100vw - 260px);text-align:center;font-weight:500;display:none}
#svto{position:fixed;left:50%;top:26%;transform:translateX(-50%);padding:9px 14px;border-radius:14px;background:#0d2430f0;border:1px solid #ffffff30;max-width:min(78vw,420px);text-align:center;display:none;box-shadow:0 8px 24px #0006}
#svdark{position:fixed;inset:0;background:#02060c;opacity:0;transition:opacity .9s;pointer-events:none;z-index:20010}
.svp{box-sizing:border-box;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,430px);max-height:80vh;overflow:auto;padding:16px;border-radius:18px;background:#102b36f6;border:1px solid #ffffff33;box-shadow:0 18px 50px #000a;pointer-events:auto;z-index:80;font-weight:500;line-height:1.4}
.svp h2{margin:0 0 6px;font-size:19px}.svp h3{margin:10px 0 2px;font-size:14px;opacity:.8}.svp h2 small{font-weight:400;font-size:12px;opacity:.7}.svp p{margin:6px 0}
.svp button{pointer-events:auto;touch-action:manipulation;border:0;border-radius:12px;background:#e8f0e9;color:#173b38;font:700 14px system-ui,sans-serif;padding:11px 14px;min-height:44px;margin:4px 4px 0 0}
.svp button:disabled{opacity:.4}.svp .pri{background:#2f8a6a;color:#fff}
.svp .row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #ffffff18}
.svp .tabs{display:flex;gap:4px;margin-bottom:8px}.svp .tabs button{flex:1;margin:0;min-height:38px;font-size:13px}.svp .tabs button.on{background:#2f8a6a;color:#fff}
.svp small{opacity:.8;font-weight:500}.svp .ok{color:#8fe0a8}.svp .lock{opacity:.5}`;
document.head.append(css);
const ui=document.createElement('div');ui.id='sv';
ui.innerHTML=`<div id="svb" class="bx"><div><i>💧</i><b><u id="b0" style="background:#4aa8ff"></u></b></div><div><i>🍖</i><b><u id="b1" style="background:#f0a040"></u></b></div><div><i>⚡</i><b><u id="b2" style="background:#e8d44a"></u></b></div><div><i>❤️</i><b><u id="b3" style="background:#e05a5a"></u></b></div></div>
<div id="svt" class="bx"><span id="svd">Jour 1</span><small id="svbal"></small></div>
<div id="svc" class="bx"><span id="svar">➤</span> <span id="svdist"></span></div>
<div id="svr"><button id="sbsac"><em>🎒</em>Sac</button><button id="sbcar"><em>📖</em>Carnet</button><button id="sbrun"><em>🏃</em>Courir</button></div>
<div id="svl"></div><div id="svh" class="bx"></div><div id="svto"></div>
<button id="svact" disabled>✋</button><div id="svdark"></div><div id="svpan"></div>`;
document.body.append(ui);
const $=id=>document.getElementById(id);
const bars=[$('b0'),$('b1'),$('b2'),$('b3')];
let toastT=0;function toast(t,ms=2600){const e=$('svto');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',ms);}
function panel(html,wire){const p=$('svpan');p.innerHTML=html?`<div class="svp">${html}</div>`:'';S.paused=!!html||S.sleeping>0;try{FX&&FX.etouffer(!!html)}catch(e){}if(html&&wire)wire(p);}
const closePanel=()=>{panel('');};
let FX=null;const fxe=(t,d)=>{try{FX&&FX.ev(t,d)}catch(e){}},fxs=(n,v)=>{try{FX&&FX.son(n,v)}catch(e){}};
const FORM_FAIT={littoral:'veloutier','semi-seche':'savane','hygrophile-basse':'natte','hygrophile-moyenne':'natte','bois-de-couleurs':'couleurs','fourre-pandanus':'couleurs',tamarinaie:'tamarin',altimontain:'lande'};
function floreCarnet(p){const B=window.KwFX_FLORE_BIBLIO,M=window.KwFX_FLORE_MONDE;if(!B||!M)return;const alt=altM(p.x,p.z);if(alt<4)return;
 const f=B.formationA(alt,{sousLeVent:M.sousLeVent(lonDe(p.x))});if(f&&FORM_FAIT[f.id])unlock(FORM_FAIT[f.id]);
 if(f&&/hygrophile|bois-de-couleurs/.test(f.id)&&FL.n>3&&FL.meshes.size&&[...FL.meshes.keys()].some(k=>/^(nidoiseau|faham|angraecum)\|/.test(k)))unlock('epiphytes');}
function unlock(k){if(!FACTS[k]||S.found.has(k))return;S.found.add(k);save();fxe('bonus');toast('📖 Nouveau dans le carnet : '+FACTS[k][0]);}
function obj(k){if(S.done.has(k))return;S.done.add(k);save();fxe('niveau');toast('⭐ Objectif : '+OBJ.find(o=>o[0]===k)[1]);}
const hour=()=>(S.min/60)%24,day=()=>Math.floor(S.min/1440)+1;
const night=()=>{const h=hour();return h>=19||h<5;};

// ---------- Actions ----------
const NAMES={bois:'Bois',feuille:'Feuilles',chou:'Chou de palmiste',viande:'Viande crue',cuit:'Viande cuite',graine:'Graines',pierre:'Pierres',corde:'Corde',torche:'Torches',poisson:'Poisson cru',poissonCuit:'Poisson cuit'};
const SV=()=>window.KwFX_SURVIE;
const cap=()=>SV()?SV().capacite({outils:S.outils}):30;
function gain(k,n){S.inv[k]=Math.min(cap(),S.inv[k]+n);}
const pondKey=m=>m.x.toFixed(4)+','+m.z.toFixed(4);
function balance(d){S.bal=clamp(S.bal+d,0,100);if(d<0&&S.bal<85)unlock('oiseaux');}
function nearFire(p,r=.007){return S.fire&&S.fire.until>S.tickN&&Math.hypot(S.fire.x-p.x,S.fire.z-p.z)<r;}
function target(p){let best=null,bd=1e9;
 const cx=Math.floor(p.x/CS),cz=Math.floor(p.z/CS);
 const test=(kind,obj,x,z,reach,label,icon)=>{const d=Math.hypot(x-p.x,z-p.z);if(d<reach&&d<bd){bd=d;best={kind,obj,label,icon,x,z};}};
 const sc=CS*SUPER,ix=Math.floor(p.x/sc),iz=Math.floor(p.z/sc);
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const m=spring(ix+a,iz+b);if(m)test('eau',m,m.x,m.z,m.r+.0016,S.soif>96&&S.outils.lance>0?'Pêcher à la lance':'Boire',S.soif>96&&S.outils.lance>0?'🐟':'💧');}
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const d=cell(cx+a,cz+b);
  for(const t of d.trees){if(S.gone.has(t.id))continue;
   if(t.t==='palmiste')test('palmiste',t,t.x,t.z,.0028,'Couper un palmiste (chou)','🌴');
   else if((t.t==='arbre'||t.t==='tamarin')&&S.outils.hache>0)test('abattre',t,t.x,t.z,.0028,'Abattre l\'arbre (hache)','🪓');
   else if(t.t==='latanier'&&!(S.leaf.has(t.id)&&S.min-S.leaf.get(t.id)<1440))test('latanier',t,t.x,t.z,.0028,'Cueillir des feuilles','🌿');}
  for(const st of d.sticks)if(!S.gone.has(st.id))test('bois',st,st.x,st.z,.0026,'Ramasser du bois','🪵');
  for(const st of d.stones)if(!S.gone.has(st.id))test('pierre',st,st.x,st.z,.0026,'Ramasser une pierre','🪨');}
 for(const an of animals)test('animal',an,an.x,an.z,.0026,an.kind==='tortue'?'Attraper la tortue':an.kind==='solitaire'?'Attraper l\'oiseau blanc':'Attraper l\'oiseau bleu','🖐');
 if(S.fire&&S.fire.until>S.tickN)test('feu',S.fire,S.fire.x,S.fire.z,.003,'Ajouter du bois au feu','🔥');
 if(S.shelter)test('abri',S.shelter,S.shelter.x,S.shelter.z,.0034,'Dormir','😴');
 return best;}
function doAction(){const p=walker();if(S.paused||S.cooldown>0||S.ended&&false)return;const t=target(p);if(!t)return;S.cooldown=.5;
 if(t.kind==='eau'){if(S.soif>96){if(S.outils.lance>0&&SV()){const key=pondKey(t.obj),stock=S.fish.has(key)?S.fish.get(key):6,r=SV().peche({lance:true,nuit:night(),pluie:rainK>.2,stock},Math.random());art.jouer('attraper');fxs('bulles',.7);
   if(r.prise){S.fish.set(key,stock-1);const u=SV().utiliser({outils:S.outils},'lance');gain('poisson',1);balance(-1);unlock('peche');obj('peche');toast('+1 poisson'+(u.casse?' · ta lance s\'est cassée':''),2800);}else toast(stock<=0?'Plus de poisson ici : la mare est vide.':'Le poisson file entre tes jambes…');}
   else toast('Tu n\'as pas soif. Une lance permettrait de pêcher.');return;}art.jouer('boire');fxs('bulles',.9);fxe('bonne');S.soif=Math.min(100,S.soif+60);toast('Tu bois l\'eau fraîche de la mare.');unlock('eau');obj('eau');}
 else if(t.kind==='bois'){art.jouer('ramasser');fxe('coupe');S.gone.add(t.obj.id);gain('bois',1);S.woodCount++;dirty=true;unlock('bois');if(S.woodCount>=3)obj('bois');toast('+1 bois');}
 else if(t.kind==='pierre'){art.jouer('ramasser');fxs('impact',.4);S.gone.add(t.obj.id);gain('pierre',1);dirty=true;toast('+1 pierre');}
 else if(t.kind==='abattre'){if(!SV())return;art.jouer('couper');fxs('impact',.8);FX&&FX.secousse(.2);const u=SV().utiliser({outils:S.outils},'hache');S.gone.add(t.obj.id);gain('bois',4);gain('feuille',1);balance(-2);dirty=true;unlock('hache');toast('+4 bois. L\'arbre est tombé'+(u.casse?' · ta hache s\'est brisée':'')+'.',2800);}
 else if(t.kind==='latanier'){art.jouer('couper');fxe('bonne');S.leaf.set(t.obj.id,S.min);gain('feuille',2);let m='+2 feuilles';if(H32(S.tickN|0,7,3)<.45||Math.random()<.4){gain('graine',1);m+=' · +1 graine';unlock('graine');}unlock('latanier');toast(m);}
 else if(t.kind==='palmiste'){art.jouer('couper');fxs('impact',.7);S.gone.add(t.obj.id);gain('chou',1);balance(-3);dirty=true;unlock('palmiste');toast('+1 chou de palmiste. Le palmiste est mort : l\'île s\'appauvrit un peu.',3200);}
 else if(t.kind==='animal'){const an=t.obj,i=animals.indexOf(an);if(i<0)return;s.remove(an.g);animals.splice(i,1);S.taken.add(an.id);S.pris++;
  gain('viande',an.kind==='tortue'?2:1);balance(an.kind==='tortue'?-7:an.kind==='solitaire'?-9:-5);
  art.jouer('attraper');fxs('impact',.9);FX&&FX.secousse(.35);unlock(an.kind);toast(an.kind==='tortue'?'+2 viande. Les tortues géantes ne reviendront pas.':'+1 viande. Cette espèce est rare.',3000);
  if(S.bal<85)unlock('oiseaux');}
 else if(t.kind==='feu'){if(S.inv.bois<1){toast('Il te faut du bois.');return;}art.jouer('feu');S.inv.bois--;S.fire.until+=60;toast('Le feu reprend.');}
 else if(t.kind==='abri')sleep();
 hud();}
function sleep(){const h=hour();if(S.energie>85&&!night()){toast('Tu n\'es pas fatigué. Reviens le soir.');return;}
 S.sleeping=1;S.paused=true;$('svdark').style.opacity=1;
 setTimeout(()=>{const add=night()?((h>=19?24-h:0)+(h<5?5-h:0)+1+(h>=19?6:1))*60-60:180;
  const target=night()?(h>=19?(24-h+6):(6-h)):3;S.min+=target*60;S.energie=100;S.soif=Math.max(15,S.soif-18);S.faim=Math.max(15,S.faim-14);S.vie=Math.min(100,S.vie+25);
  unlock('abri');obj('dormir');S.sleeping=0;S.paused=false;$('svdark').style.opacity=0;toast('Tu te réveilles reposé.');checkEnd();},1300);}
function craft(k){const p=walker(),i=S.inv;
 if(k==='feu'){if(i.bois<3)return;i.bois-=3;const x=p.x+Math.sin(p.yaw||0)*.002,z=p.z+Math.cos(p.yaw||0)*.002;S.fire={x,z,until:S.tickN+150};fireGrp.position.set(x,gY(x,z),z);fireGrp.visible=true;art.jouer('feu');unlock('feu');obj('feu');fxe('pepite');toast('Le feu est allumé.');}
 else if(k==='abri'){if(i.bois<4||i.feuille<4)return;i.bois-=4;i.feuille-=4;const x=p.x+Math.sin(p.yaw||0)*.004,z=p.z+Math.cos(p.yaw||0)*.004;S.shelter={x,z,niv:1};shGrp.scale.setScalar(1);shGrp.position.set(x,gY(x,z),z);shGrp.rotation.y=(p.yaw||0)+Math.PI/2;shGrp.visible=true;unlock('abri');obj('abri');fxe('bonus');toast('Ton abri est prêt. Tu peux y dormir.');}
 else if(SV()&&SV().RECETTES[k]){const R=SV().RECETTES[k],r=SV().fabriquer({inv:i,outils:S.outils},k,{abri:!!S.shelter,abriNiveau:S.shelter&&S.shelter.niv||1});
  if(!r.ok){toast(r.raison||('Il te manque : '+(r.manque||[]).map(m=>NAMES[m]||m).join(', ')));}
  else{art.jouer('feu');fxe('bonus');if(k==='hache'){unlock('hache');obj('hache');}if(k==='hutte'){S.shelter.niv=2;shGrp.scale.setScalar(1.35);unlock('hutte');}toast(R.nom+' : fait.');}}
 else if(k==='allumer_torche'){if(i.torche<1||!nearFire(p,.006)){toast('Allume la torche au feu.');return;}i.torche--;S.torchUntil=S.tickN+180;unlock('torche');obj('torche');toast('Ta torche est allumée.');}
 else if(k==='cuire_poisson'){if(i.poisson<1||!nearFire(p))return;i.poisson--;i.poissonCuit++;toast('Le poisson grille.');}
 else if(k==='manger_poisson'){if(i.poissonCuit<1||S.faim>95)return;i.poissonCuit--;S.faim=Math.min(100,S.faim+34);S.vie=Math.min(100,S.vie+6);}
 else if(k==='deposer'||k==='reprendre'){if(!S.shelter||Math.hypot(S.shelter.x-p.x,S.shelter.z-p.z)>.004){toast('Approche-toi de ton abri.');return;}if(SV())SV().stocker({inv:i,outils:S.outils,stock:S.stock},k);toast(k==='deposer'?'Rangé dans l\'abri.':'Repris dans l\'abri.');}
 else if(k==='cuire'){if(i.viande<1||!nearFire(p))return;i.viande--;i.cuit++;toast('La viande cuit sur le feu.');}
 else if(k==='manger_chou'){if(i.chou<1||S.faim>95)return;i.chou--;S.faim=Math.min(100,S.faim+20);}
 else if(k==='manger_viande'){if(i.viande<1||S.faim>95)return;i.viande--;S.faim=Math.min(100,S.faim+14);}
 else if(k==='manger_cuit'){if(i.cuit<1||S.faim>95)return;i.cuit--;S.faim=Math.min(100,S.faim+42);S.vie=Math.min(100,S.vie+8);}
 else if(k==='planter'){if(i.graine<1)return;i.graine--;const x=p.x+Math.sin(p.yaw||0)*.002,z=p.z+Math.cos(p.yaw||0)*.002;if(altM(x,z)<8){toast('Plante plus haut, loin de la mer.');i.graine++;return;}
  S.planted.push({x,z,rot:Math.random()*6.28,t0:S.min});balance(3);dirty=true;art.jouer('planter');unlock('graine');obj('graine');toast('Tu plantes une graine : un palmier poussera ici.');}
 hud();showSac();}
function showSac(){const p=walker(),i=S.inv,f=nearFire(p);
 const row=(k,lab,sub,en)=>`<div class="row"><span>${lab}<br><small>${sub}</small></span><button data-k="${k}" ${en?'':'disabled'}>OK</button></div>`;
 panel(`<h2>Sac <small>${Object.keys(NAMES).reduce((a,k)=>a+(i[k]||0),0)} objets</small></h2><p>${Object.keys(NAMES).filter(k=>i[k]>0).map(k=>`${NAMES[k]} : <b>${i[k]}</b>`).join(' · ')||'Vide'}</p>`+
  row('manger_chou','Manger un chou de palmiste','Faim +20',i.chou>0&&S.faim<=95)+row('manger_viande','Manger de la viande crue','Faim +14',i.viande>0&&S.faim<=95)+
  row('cuire','Cuire de la viande',f?'Près du feu':'Il faut un feu tout près',i.viande>0&&f)+row('manger_cuit','Manger de la viande cuite','Faim +42, santé +8',i.cuit>0&&S.faim<=95)+
  row('manger_poisson','Manger du poisson cuit','Faim +34, santé +6',i.poissonCuit>0&&S.faim<=95)+row('cuire_poisson','Griller un poisson',f?'Près du feu':'Il faut un feu tout près',i.poisson>0&&f)+
  row('feu','Allumer un feu','3 bois',i.bois>=3)+row('abri','Construire un abri','4 bois, 4 feuilles',i.bois>=4&&i.feuille>=4)+row('planter','Planter une graine','Rend de l\'équilibre à l\'île',i.graine>0)+
  `<h3>Atelier</h3>`+row('corde','Tresser une corde','2 feuilles',i.feuille>=2)+row('hache','Hache de pierre'+(S.outils.hache>0?' · usure '+S.outils.hache:''),'2 bois, 1 pierre, 1 corde',i.bois>=2&&i.pierre>=1&&i.corde>=1)+row('lance','Lance de pêche'+(S.outils.lance>0?' · usure '+S.outils.lance:''),'2 bois, 1 pierre, 1 corde',i.bois>=2&&i.pierre>=1&&i.corde>=1)+row('panier','Panier tressé (+15 places)','4 feuilles, 1 corde',!S.outils.panier&&i.feuille>=4&&i.corde>=1)+row('torche','Fabriquer une torche','1 bois, 1 feuille',i.bois>=1&&i.feuille>=1)+row('allumer_torche','Allumer une torche',f?'Au feu':'Il faut un feu tout près',i.torche>0&&f)+row('hutte','Hutte solide (résiste au cyclone)','8 bois, 8 feuilles, près de ton abri',!!S.shelter&&(S.shelter.niv||1)<2&&i.bois>=8&&i.feuille>=8)+(S.shelter?row('deposer','Ranger dans l\'abri','Garde tout en sécurité',true)+row('reprendre','Reprendre ce qui est rangé','Dans la limite du sac',true):'')+
  `<button class="pri" id="svx">Fermer</button>`,pn=>{pn.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>craft(b.dataset.k));$('svx').onclick=closePanel;});}
let tab='obj';
function showCarnet(){let body='';
 if(tab==='obj')body=OBJ.map(o=>`<div class="row"><span>${S.done.has(o[0])?'<b class="ok">✔</b>':'○'} ${o[1]}</span></div>`).join('')+`<p><small>Équilibre de l'île : ${Math.round(S.bal)} / 100. Les animaux deviennent plus rares quand il baisse.</small></p>`;
 else if(tab==='dec')body=Object.keys(FACTS).filter(k=>S.found.has(k)).map(k=>`<p><b>${FACTS[k][0]}</b><br>${FACTS[k][1]}</p>`).join('')+`<p class="lock">🔒 ${Object.keys(FACTS).length-S.found.size} à découvrir en jouant</p><p><small>${S.found.size} / ${Object.keys(FACTS).length} découvertes</small></p>`;
 else body=TIMELINE.map(t=>`<p><b>${t[0]}</b> ${t[1]}</p>`).join('')+`<p><small>Les mares, arbres et animaux du jeu sont tirés au hasard : c'est une reconstitution, pas une carte réelle.</small></p>`;
 panel(`<h2>Carnet de bord</h2><div class="tabs"><button data-t="obj" class="${tab==='obj'?'on':''}">Objectifs</button><button data-t="dec" class="${tab==='dec'?'on':''}">Découvertes</button><button data-t="his" class="${tab==='his'?'on':''}">Histoire</button></div>${body}<button class="pri" id="svx">Fermer</button>`,
  pn=>{pn.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;showCarnet();});$('svx').onclick=closePanel;});}
$('svact').onclick=doAction;
$('sbsac').onclick=()=>S.paused&&$('svpan').innerHTML?closePanel():showSac();
$('sbcar').onclick=()=>S.paused&&$('svpan').innerHTML?closePanel():showCarnet();
$('sbrun').onclick=()=>setRun(!S.run);
function setRun(v){if(v&&S.energie<10){toast('Tu es trop fatigué pour courir.');v=false;}S.run=v;window.KwWalker.setRun(v);$('sbrun').classList.toggle('on',v);}
addEventListener('keydown',e=>{if(e.code==='KeyE')doAction();else if(e.code==='KeyI')$('sbsac').onclick();else if(e.code==='KeyJ')$('sbcar').onclick();else if(e.code==='Escape')closePanel();});

// ---------- Boucle ----------
const colDay=new T.Color('#9fd3ea'),colNight=new T.Color('#0a1424'),colDusk=new T.Color('#e8a46a'),colTmp=new T.Color();
let rainK=0;const colRain=new T.Color('#7d8a93');
function light(){const h=hour(),d=clamp(Math.sin((h-6)/12*Math.PI)*1.3+.1,0,1);
 host.hemi.intensity=lerp(.5,1.65,d)*(1-.2*rainK);host.sun.intensity=lerp(0,2.1,d)*(1-.55*rainK);const a=(h-6)/12*Math.PI;host.sun.position.set(-45*Math.cos(a),Math.max(8,65*Math.sin(a)),-40);
 colTmp.copy(colNight).lerp(colDay,d);const dusk=Math.max(0,1-Math.abs(d-.3)/.28)*.55;colTmp.lerp(colDusk,dusk*(d>.02?1:0));
 s.background.copy(colTmp);s.fog.color.copy(colTmp);s.fog.near=.05;s.fog.far=lerp(.14,.34,d)*(1-.45*rainK);if(S.torchUntil>S.tickN)s.fog.far=Math.max(s.fog.far,lerp(.2,.34,d));if(CR.far)s.fog.far=Math.max(s.fog.far,host.dist*3);
 if(rainK>.01){colTmp.lerp(colRain,.35*rainK*d);s.background.copy(colTmp);s.fog.color.copy(colTmp);}
 host.oceanUniforms.uDay.value=d;return d;}
function hud(){bars[0].style.width=S.soif+'%';bars[1].style.width=S.faim+'%';bars[2].style.width=S.energie+'%';bars[3].style.width=S.vie+'%';
 const h=hour(),hh=Math.floor(h),mm=Math.floor((h-hh)*60/10)*10;
 $('svd').textContent=`Jour ${day()} · ${hh} h ${String(mm).padStart(2,'0')}`+(S.temp!=null?` · ${S.temp} °C`:'');
 $('svbal').textContent='🌿 Équilibre '+Math.round(S.bal)+(S.outils.hache>0?' · 🪓'+S.outils.hache:'')+(S.outils.lance>0?' · 🔱'+S.outils.lance:'')+(S.torchUntil>S.tickN?' · 🔥 torche':'');}
function checkEnd(){if(S.min>=4680&&!S.ended){S.ended=true;obj('nuits');S.paused=true;
 panel(`<h2>Une voile à l'horizon</h2><p>Tu as tenu trois nuits. Un navire jette l'ancre dans la baie.</p><p>Animaux pris : <b>${S.pris}</b> · Équilibre de l'île : <b>${Math.round(S.bal)}</b> · Découvertes : <b>${S.found.size}</b></p><p><small>Dans la vraie histoire, treize espèces d'oiseaux de La Réunion ont disparu et trois reptiles terrestres endémiques avec elles.</small></p><button class="pri" id="svx">Continuer à explorer</button>`,pn=>{$('svx').onclick=()=>{closePanel();};});}}
// ---------- KwFX : météo péi, ambiances sonores, étalonnage ----------
const meteoDe=min=>{const b=Math.floor(min/180),r=H32(b,11,5),dj=Math.floor(min/1440)+1;return r<.14?'pluie':(r<.19&&dj>=2?'orage':'soleil');};
let ambT=3,vagT=5,papT=0,papC=null;
function papillons(dt,p,d){const I=FX&&FX.ins;if(!I)return;I.maj(dt);I.vent(.1+.5*rainK);
 papT-=dt;if(papT>0)return;papT=12;const alt=p.altitude||0,ok=d>.35&&alt<1300&&rainK<.2&&FX.facteur()>=.6;
 if(papC&&(!ok||Math.hypot(papC[0]-p.x,papC[1]-p.z)>.02)){I.liste.slice().forEach(a=>I.retirer(a));papC=null;}
 if(ok&&!papC){host.c.getWorldDirection(V);const hl=Math.hypot(V.x,V.z)||1,fx_=V.x/hl,fz_=V.z/hl,y=gY(p.x,p.z)+.0007;papC=[p.x,p.z];
  I.essaim('papillon',FX.facteur()>.8?5:3,{zone:{centre:[p.x+fx_*.007,y,p.z+fz_*.007],rayon:.006},variantes:['phorbanta','monarque','citron'],graine:(S.min/180|0)+3});unlock('papillon');}}
function fxFrame(dt,p,d){if(FL.flore)try{FL.flore.vent(.15+.6*rainK+(S.vent?Math.min(.5,S.vent*.35):0)+(S.cycPh==='cyclone'?1:0));FL.flore.maj(dt)}catch(e){if(!fxFrame.f){fxFrame.f=1;console.error('flore maj',e)}}
 try{papillons(dt,p,d)}catch(e){if(!fxFrame.e){fxFrame.e=1;console.error('papillons',e)}}
 const C=FX&&FX.climat;let cm=null;
 if(C){try{const st=C.state;st.heure=hour();st.jour=(15+Math.floor(S.min/1440))%365;st.altitude=p.altitude||0;st.cote=p.x>.0?'est':'ouest';C.update(dt,0);S.temp=Math.round(st.temperature);S.vent=st.vent+st.rafale;
   cm={soleil:'soleil',nuageux:'soleil',averse:'pluie',pluie:'pluie',orage:'orage',cyclone:'pluie'}[st.meteo]||'soleil';}catch(e){if(!fxFrame.c){fxFrame.c=1;console.error('climat',e)}}}
 const m=CR.meteo||(S.cycPh==='cyclone'?'orage':S.cycPh==='alerte'?'pluie':cm||meteoDe(S.min)),k=m==='soleil'?0:m==='orage'?1:.7;rainK+=(k-rainK)*Math.min(1,dt*.4);
 S.meteo=m;
 if(FX){FX.meteoSet(m);FX.maj(dt,hour());
  if(!S.paused){ambT-=dt;if(ambT<=0){ambT=8+Math.random()*10;const alt=p.altitude||0;
   if(m==='soleil'){if(d>.25&&alt<1400)FX.son('oiseau',.4);else if(alt>=1100)FX.son('vent',.3);}}
   vagT-=dt;if(vagT<=0){vagT=9;if((p.altitude||0)<25&&m!=='orage')FX.son('bulles',.12);}}}
 if(m!=='soleil'&&!S.paused&&!(S.shelter&&Math.hypot(S.shelter.x-p.x,S.shelter.z-p.z)<.003)){S.soif=Math.min(100,S.soif+(m==='orage'?.8:.5)*dt);if(S.soif<95)unlock('pluie');}
}
function cycleStep(dt,p){if(!SV())return;const dj=day();if(dj!==cycDay){cycDay=dj;cyc=SV().cyclone(dj,974,{minJour:2,proba:.6});}
 const ph=SV().phaseCyclone(cyc,S.min);
 if(ph!==S.cycPh){const old=S.cycPh;S.cycPh=ph;
  if(ph==='alerte'){toast('🌀 Alerte cyclonique orange : le ciel se couvre. Prépare une hutte, du bois et de l\'eau.',5200);unlock('cyclone');}
  else if(ph==='cyclone'){toast('🌀 Alerte rouge : le cyclone arrive. Reste à l\'abri !',4200);if(S.fire)S.fire.until=0;
   if(S.shelter&&(S.shelter.niv||1)<2&&H32(dj,5,9)<SV().degatsCyclone(1).effondre){S.shelter=null;shGrp.visible=false;setTimeout(()=>toast('Ton abri s\'est envolé. Une hutte solide aurait tenu.',4200),4300);}}
  else if(ph==='fini'&&old==='cyclone'){toast('Le cyclone est passé. Tu es encore là.',3600);obj('cyclone');unlock('cyclone');}}
 if(ph==='cyclone'){const niv=S.shelter&&Math.hypot(S.shelter.x-p.x,S.shelter.z-p.z)<.003?(S.shelter.niv||1):0;
  const dg=SV().degatsCyclone(niv);S.vie=Math.max(0,S.vie-dg.vieParHeure*dt/17.5);}}
let last=null,hudAcc=0,tgt=null;
function frame(e){
 const w=window.KwWalker;if(!w||!w.state().active)return;
 const dt=last===null?0:Math.min(.1,e-last);last=e;const p=w.state();
 const cx=Math.floor(p.x/CS),cz=Math.floor(p.z/CS);
 if(cx!==lastCell[0]||cz!==lastCell[1]||dirty){lastCell=[cx,cz];dirty=false;spawnAnimals(cx,cz);rebuild(cx,cz);}
 fireL.intensity=0;
 {const on=S.torchUntil>S.tickN;torchGrp.visible=on;if(on){host.c.getWorldDirection(V);const hl=Math.hypot(V.x,V.z)||1,tx=p.x+V.x/hl*.0012-V.z/hl*.0006,tz=p.z+V.z/hl*.0012+V.x/hl*.0006;torchGrp.position.set(tx,gY(tx,tz)+.0006,tz);torchL.intensity=(night()||rainK>.5?1.6:.4)+Math.sin(e*19)*.1;torchGrp.children[1].scale.y=.0004*(.8+.4*Math.sin(e*15));}}
 if(S.fire){if(S.fire.until>S.tickN){fireGrp.visible=true;flames.forEach((f,i)=>{f.scale.y=(i?.0008:.0012)*(.8+.4*Math.sin(e*13+i*2));f.scale.x=f.scale.z=(i?.0002:.0004)*(.85+.3*Math.sin(e*9+i));});fireL.intensity=(night()?1.5:.25)+Math.sin(e*17)*.08;}
  else flames.forEach(f=>f.visible=false);}
 if(S.fire&&S.fire.until>S.tickN)flames.forEach(f=>f.visible=true);
 if(!S.paused){S.tickN+=dt;S.cooldown=Math.max(0,S.cooldown-dt);
  S.min+=dt*(1440/420)*CR.tm;
  const moving=p.speed>.4,running=p.speed>2.4;
  const ch=SV()?SV().chaleur({alt:p.altitude||0,heure:hour(),ombre:S.ombre,pluie:rainK>.2,temp:S.temp}):{soif:1,coup:false};S.coup=ch.coup;if(ch.coup)unlock('chaleur');
  S.soif=Math.max(0,S.soif-.26*ch.soif*dt);S.faim=Math.max(0,S.faim-.11*dt);S.energie=Math.max(0,S.energie-(running?.5:moving?.075:.02)*dt);
  const alt=p.altitude||0,cold=alt>1900||(alt>1400&&night()),warm=nearFire(p,.008)||S.torchUntil>S.tickN||(S.shelter&&Math.hypot(S.shelter.x-p.x,S.shelter.z-p.z)<.003);
  cycleStep(dt,p);
  if(cold&&!warm){S.vie=Math.max(0,S.vie-.3*dt);unlock('froid');}
  else if(S.soif<=0||S.faim<=0)S.vie=Math.max(0,S.vie-.6*dt);
  else if(S.soif>40&&S.faim>40)S.vie=Math.min(100,S.vie+.4*dt);
  if(CR.inv){S.vie=100;S.soif=Math.max(S.soif,60);S.faim=Math.max(S.faim,60);S.energie=Math.max(S.energie,60);}
  S.cold=cold&&!warm;
  if(S.energie<10&&S.run)setRun(false);
  if(alt>1100&&alt<2000&&!S.found.has('tamarin'))unlock('tamarin');
  S.bal=Math.min(100,S.bal+dt*(1/420));
  if(S.vie<=0){fxe('erreur');S.faints++;S.vie=40;S.soif=Math.max(S.soif,45);S.faim=Math.max(S.faim,45);S.min+=180;S.paused=true;
   panel(`<h2>Tu t'évanouis</h2><p>Quand tu rouvres les yeux, quelques heures ont passé. Bois, mange et reste au chaud.</p><button class="pri" id="svx">Continuer</button>`,pn=>{$('svx').onclick=closePanel;});}
  updAnimals(dt,p);checkEnd();}
 const d=light();fxFrame(dt,p,d);
 art.maj(dt,{froid:S.cold,energie:S.energie,soif:S.soif});
 for(const o of ponds.values())o.material.opacity=.86+.04*Math.sin(e*2);
 hudAcc+=dt;
 if(hudAcc>.2){hudAcc=0;try{floreCarnet(p)}catch(e){}{let om=false;const cx2=Math.floor(p.x/CS),cz2=Math.floor(p.z/CS);for(let a=-1;a<=1&&!om;a++)for(let b=-1;b<=1&&!om;b++)for(const t of cell(cx2+a,cz2+b).trees)if(!S.gone.has(t.id)&&Math.hypot(t.x-p.x,t.z-p.z)<.0035){om=true;break;}S.ombre=om;}hud();tgt=target(p);const a=$('svact'),l=$('svl');
  if(tgt&&!S.paused){a.disabled=false;a.textContent=tgt.icon;l.textContent=tgt.label;l.style.display='block';}else{a.disabled=true;a.textContent='✋';l.style.display='none';}
  const ns=nearestSpring(p.x,p.z);if(ns){host.c.getWorldDirection(V);const dx=ns.m.x-p.x,dz=ns.m.z-p.z,xs=-dx*V.z+dz*V.x,ys=dx*V.x+dz*V.z;
   $('svar').style.transform=`rotate(${Math.atan2(xs,ys)}rad)`;$('svdist').textContent='💧 '+Math.round(ns.d*1000)+' m';}else $('svdist').textContent='💧 ?';
  const hint=$('svh');let m='';if(S.cycPh==='alerte')m='🌀 Alerte cyclone : construis une hutte et reste près de ton abri';else if(S.cycPh==='cyclone')m='🌀 Cyclone en cours : abrite-toi, ne sors pas';else if(S.coup)m='☀️ Soleil de midi : cherche l\'ombre ou une mare';else if(S.soif<25)m='Tu as très soif : cherche une mare 💧';else if(S.faim<25)m='Tu as faim : chou de palmiste, viande cuite…';else if(night()&&!S.shelter)m='La nuit tombe : un abri te protège du froid';else if(S.bal<50)m='L\'île s\'appauvrit : les animaux se font rares';
  hint.textContent=m;hint.style.display=m&&!S.paused?'block':'none';}
}
host.extra.push(frame);
window.KwSurvie={S,CR,art,cycleStep,FL,cell,floreTree,fx:()=>FX,doAction,craft,target:()=>target(walker()),animals,ponds,nearestSpring:()=>{const p=walker();return nearestSpring(p.x,p.z)}};
setRun(false);hud();
import('./createur.js').then(m=>{window.KwCreateur=m.startCreateur({host,S,CR,art,T,KM,W,H,altM,gY,toast,V,
 addAnimal:e=>{const g=mkAnimal(e.kind);s.add(g);animals.push({id:e.id,kind:e.kind,g,x:e.x,z:e.z,hd:e.hd||0,tm:0,v:0});},
 refresh:()=>{dirty=true;},
 regen:()=>{for(const a of animals)s.remove(a.g);animals.length=0;spawned.clear();S.taken.clear();dirty=true;},
 removeAnimals:()=>{for(let i=animals.length-1;i>=0;i--)if(String(animals[i].id).startsWith('cr')){s.remove(animals[i].g);animals.splice(i,1);}},
 unlockAll:()=>{for(const k in FACTS)unlock(k)},
 cacheReset:()=>{lastCell=[1e9,1e9];dirty=true;}});}).catch(e=>console.error('Créateur',e));
import('./kwfx-lien.js').then(m=>m.lierKwFX({cible:host.el&&host.el.parentElement===document.body?null:null})).then(l=>{FX=l;window.KwSurvieFX=l;floreInit(l);if(l.pret&&l.ile)l.ile({heure:hour()}).catch(e=>console.error('ile',e));if(l.pret)l.insectes(T,s,gY).then(i=>{l.ins=i;});}).catch(e=>console.error('KwFX',e));
panel(`<h2>Naufragé sur l'île</h2><p>L'île est déserte : ni village, ni route. Ton navire est reparti. Bois, mange, tiens trois nuits jusqu'au retour d'une voile.</p><p><small>Glisse à gauche pour marcher, à droite pour regarder. Le bouton vert agit.</small></p><button class="pri" id="svx">Commencer</button> <button id="svbk">Carnet</button>`,
 pn=>{$('svx').onclick=()=>{closePanel();toast('Cherche une mare : la flèche te guide.');};$('svbk').onclick=showCarnet;});
}
