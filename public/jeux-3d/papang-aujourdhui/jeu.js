// Papang, l'île d'aujourd'hui (23 décembre 2026) : l'île 3D du labo, et Saint-Denis bâtie avec les données ouvertes de l'IGN.
// Paramètres d'essai : ?arret=1 (aucune boucle), ?perf=0, ?heure=0..3
import * as T from 'three';
import {creerIle,LIEUX_ILE,PICS} from './ile.js';
import {creerVille} from './ville.js';
import {PAP_DATA} from './lib/papangue-data.js';
import {creerCoeur} from './lib/papangue-core.js';
import {creerHumain} from './lib/humain.js';
const $=i=>document.getElementById(i),Q=new URLSearchParams(location.search),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const petit=Math.min(innerWidth,innerHeight)<520,tablette=!petit&&matchMedia('(pointer:coarse)').matches,ARRET=Q.has('arret');
const progres=(p,t)=>{$('loadBarre').firstChild.style.width=Math.round(p*100)+'%';$('loadTxt').textContent=t};
const garde={lire(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},ecrire(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const OPT={alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'},ren=new T.WebGLRenderer({canvas:$('c'),context:$('c').getContext('webgl2',OPT)||undefined,...OPT});let prMax=Math.min(devicePixelRatio||1,petit?2:1.75);ren.setPixelRatio(prMax);
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.shadowMap.autoUpdate=false;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.001,560);
const taille=()=>{ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?72:60;cam.updateProjectionMatrix()};addEventListener('resize',taille);taille();
const uvLL=(la,lo)=>[((lo+180)/360*8192-5351)/17,((1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*8192-4580)/16];
const W0=77.58784325419322,H0=73.02385247453478,xz=(la,lo)=>{const[u,v]=uvLL(la,lo);return[(u-.5)*W0,(v-.5)*H0]};
progres(.05,'L\'île');
const cad=(await (await fetch('donnees/ville.json')).json()).cadre;
const ile=await creerIle({ren,sc,base:'donnees/ile/',secteur:cad,petit});
const ville=await creerVille({ren,sc,ile,petit,tablette,base:'donnees/',progres});
const sol=(x,z)=>ville.dans(x,z)?ville.sol(x,z):Math.max(0,ile.hMesh(x,z));
// ---------- lumière : la même que l'île
const soleil=new T.DirectionalLight(0xffffff,3),ciel=new T.HemisphereLight(0xffffff,0x9a8f78,1);sc.add(soleil,soleil.target,ciel);
soleil.castShadow=true;soleil.shadow.mapSize.set(petit?1536:2048,petit?1536:2048);const PO=petit?.16:.23;Object.assign(soleil.shadow.camera,{left:-PO,right:PO,top:PO,bottom:-PO,near:.05,far:2.2});soleil.shadow.camera.updateProjectionMatrix();soleil.shadow.bias=-.0004;soleil.shadow.normalBias=.00022;soleil.shadow.radius=2;
// nuages d'alizé : quelques cumulus peints une fois, loin au-dessus de l'île
const NU=new T.Group();sc.add(NU);const nuMat=[0,1,2].map(q=>{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');for(let i=0;i<150;i++){const u=(Math.random()+Math.random()+Math.random())/3,x=40+u*432,m=1-Math.abs(u-.5)*2,h=Math.random()*m,y=206-h*150,r=16+34*m*(1-h*.55)*(.5+Math.random()*.6),k=g.createRadialGradient(x-r*.2,y-r*.3,0,x,y,r),v=Math.round(206+49*Math.min(1,h*1.5+.12));k.addColorStop(0,`rgba(${v},${v},${Math.min(255,v+6)},.55)`);k.addColorStop(.6,`rgba(${v-10},${v-8},${v},.28)`);k.addColorStop(1,`rgba(${v},${v},${v},0)`);g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.globalCompositeOperation='destination-out';const b=g.createLinearGradient(0,196,0,236);b.addColorStop(0,'rgba(0,0,0,0)');b.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=b;g.fillRect(0,196,512,60);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false})});
for(let i=0;i<26;i++){const a=i*2.39996,r=21+i*1.2,s=new T.Sprite(nuMat[i%3]),w=5+((i*7)%5)*1.7;s.position.set(-7+Math.cos(a)*r,1.9+((i*5)%7)*.24+r*.02,-25+Math.sin(a)*r);s.scale.set(w,w*.42,1);s.renderOrder=-8;NU.add(s)}
const HEURES=[['Matin',8.6,null],['Midi',11.5,null],['Soir',17.9,[1.12,.84,.62]],['Nuit',20.5,[.16,.21,.36]]];let hi=clamp(+(Q.get('heure')||0),0,3);
function heure(i){hi=i;const[n,h,t]=HEURES[i];ile.K.regler({heure:h,date:new Date(Date.UTC(2026,11,23)),teinte:t||undefined});const U=ile.K.uniforms,l=U.kLum.value,a=U.kAmb.value,nu=i===3?1:i===2?.35:0;ville.nuit(nu);
  nuMat.forEach(m=>{const k=Math.max(l.r,l.g,l.b)||1,f=i===3?.10:i===2?.95:1;m.color.setRGB(l.r/k*f,l.g/k*f,l.b/k*f);m.opacity=i===3?.6:.92});soleil.color.setRGB(l.r,l.g,l.b);soleil.intensity=Math.PI*.98;ciel.color.setRGB(a.r,a.g,a.b);ciel.groundColor.setRGB(a.r*.78,a.g*.72,a.b*.62);ciel.intensity=Math.PI*1.28;$('bHeure').textContent=n;ombre(true)}
const O={x:1e9,z:1e9,y:0,t:0};
function ombre(force){const d=ile.K.uniforms.kSol.value,pas=PO/8,x=Math.round(E.x/pas)*pas,z=Math.round(E.z/pas)*pas;if(!force&&performance.now()-O.t<(petit?120:66)&&x===O.x&&z===O.z)return;O.x=x;O.z=z;O.t=performance.now();const y=sol(x,z);soleil.target.position.set(x,y,z);const k=Math.max(.24,d.y),n=Math.hypot(d.x,k,d.z);soleil.position.set(x+d.x/n,y+k/n,z+d.z/n);soleil.target.updateMatrixWorld();soleil.updateMatrixWorld();soleil.castShadow=E.y-sol(E.x,E.z)<.42;ren.shadowMap.needsUpdate=true}
// ---------- le papangue (modèle Blender de Papang), un peu plus grand que nature pour rester lisible
const pap=(()=>{const core=creerCoeur(PAP_DATA),n=core.nv,ec=.00165/1.338,pos=new Float32Array(n*3),nrm=new Float32Array(n*3);core.animer(0,{});core.habiller(pos,nrm,ec);const g=new T.BufferGeometry(),a=new T.BufferAttribute(pos,3),b=new T.BufferAttribute(nrm,3);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);g.setAttribute('normal',b);g.setAttribute('color',new T.BufferAttribute(core.couleurs(false),3));g.setIndex(new T.BufferAttribute(core.idx,1));
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.frustumCulled=false;m.castShadow=true;const o=new T.Group();o.add(m);sc.add(o);return{o,anime(dt,e){core.animer(dt,e);core.habiller(pos,nrm,ec);a.needsUpdate=b.needsUpdate=true}}})();
const [bx,bz]=xz(-20.8705,55.4478);
const E={x:bx,z:bz-.35,y:.105,cap:.05,tangage:0,roulis:0,vit:.03,pose:false,distance:0};
heure(hi);
const dansBat=(x,z)=>ville.dans(x,z)&&ville.toitEn(x,z)>sol(x,z)+.0018;
const HM=creerHumain({T,scene:sc,solKm:sol,limites:{x:36,z:34},obstacle:(x,z)=>dansBat(x,z)||ville.dans(x,z)&&ville.bute(x,z)});
// ---------- commandes : glisser n'importe où
const ent={x:0,y:0,vite:false,place:false},touches=new Set();let ptr=null,ox=0,oy=0,jeu='titre',humain=false;
const RAY=62,cv=$('c'),man=$('manche');
cv.addEventListener('pointerdown',e=>{if(jeu!=='vol'||ptr!==null)return;ptr=e.pointerId;ox=e.clientX;oy=e.clientY;try{cv.setPointerCapture(ptr)}catch(x){}man.hidden=false;man.style.left=ox+'px';man.style.top=oy+'px';man.firstChild.style.transform='';$('aide').hidden=true});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==ptr)return;let dx=e.clientX-ox,dy=e.clientY-oy;const l=Math.hypot(dx,dy),k=Math.min(1,l/RAY);if(l>1){dx=dx/l*k;dy=dy/l*k}else dx=dy=0;ent.x=dx;ent.y=dy;man.firstChild.style.transform=`translate(${dx*40}px,${dy*40}px)`});
const lache=e=>{if(e.pointerId!==ptr)return;ptr=null;ent.x=ent.y=0;man.hidden=true};cv.addEventListener('pointerup',lache);cv.addEventListener('pointercancel',lache);cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat&&!e.key.startsWith('Arrow'))return;touches.add(e.key);if(jeu==='vol'){if(e.key==='p'||e.key==='P')place();if(e.key==='m'||e.key==='M')marcher(!humain);if(e.key===' '&&e.target===document.body)e.preventDefault()}if(e.key==='Escape')jeu==='vol'?ouvrir('pause'):jeu!=='titre'&&reprendre()});addEventListener('keyup',e=>touches.delete(e.key));addEventListener('blur',()=>touches.clear());
const place=()=>{ent.place=!ent.place;$('bPlace').classList.toggle('on',ent.place)},vite=v=>{ent.vite=v;$('bVite').classList.toggle('on',v)};
$('bVite').onclick=()=>vite(!ent.vite);$('bPlace').onclick=place;$('bMarche').onclick=()=>marcher(!humain);$('bHeure').onclick=()=>heure((hi+1)%4);
function marcher(v){if(v){if(!ville.dans(E.x,E.z)||ville.terreA(E.x,E.z)<255&&sol(E.x,E.z)<.0008){info('Pose-toi au-dessus de la terre pour marcher.');return}
    // on se pose sur une place libre : le plus près possible
    if(dansBat(E.x,E.z)){let ok=false;for(let r=.004;r<.12&&!ok;r+=.004)for(let a=0;a<6.28;a+=.4){const x=E.x+Math.cos(a)*r,z=E.z+Math.sin(a)*r;if(!ville.bute(x,z)&&!dansBat(x,z)&&!dansBat(x+.002,z)&&!dansBat(x,z+.002)){E.x=x;E.z=z;ok=true;break}}}
    humain=true;HM.activer(E);HM.ex=E.x;HM.ez=E.z;pap.o.visible=false;$('bMarche').textContent='S\'envoler';$('bPlace').hidden=true;$('bVite').textContent='Courir';E.tangage=E.roulis=0;camOk=false}
  else{humain=false;const c=HM.cap;HM.desactiver(E);E.cap=c;E.y=Math.max(sol(E.x,E.z),ville.toitEn(E.x,E.z))+.016;E.tangage=.5;E.vit=.02;pap.o.visible=true;$('bMarche').textContent='Marcher';$('bPlace').hidden=false;$('bVite').textContent='Aller vite';camOk=false}vite(false)}
// ---------- écrans
function ouvrir(i){jeu=i;$(i).hidden=false;$('hud').hidden=true;$('noms').hidden=true;$('fiche').hidden=true;if(i==='album')listeLieux();son(false)}
function reprendre(){for(const i of['album','pause','titre'])$(i).hidden=true;$('hud').hidden=false;$('noms').hidden=false;jeu='vol';ent.x=ent.y=0;son(true)}
$('bGo').onclick=()=>reprendre();$('bGoM').onclick=()=>{[E.x,E.z]=xz(-20.87862,55.44858);E.cap=Math.atan2(-7.9613-E.x,-27.4415-E.z);reprendre();marcher(true)};$('bRep').onclick=$('bFerme').onclick=reprendre;$('bLieux').onclick=()=>ouvrir('album');$('bPause').onclick=()=>ouvrir('pause');
let sonOui=garde.lire('papAuj_son',true);const AU={};const audio=(n,b)=>{if(!AU[n]){AU[n]=new Audio('sons/'+n+'.mp3');AU[n].loop=!!b}return AU[n]};
function son(v){const a=audio('vent',true);a.volume=humain?.05:.16;if(v&&sonOui)a.play().catch(()=>{});else a.pause()}const jouer=n=>{if(!sonOui)return;const a=audio(n);a.volume=.35;a.currentTime=0;a.play().catch(()=>{})};
const majSon=()=>$('bSon').textContent='Son : '+(sonOui?'oui':'non');majSon();$('bSon').onclick=()=>{sonOui=!sonOui;garde.ecrire('papAuj_son',sonOui);majSon()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(jeu==='vol')ouvrir('pause')}});
// ---------- lieux à découvrir : noms de l'IGN, faits sourcés seulement pour les monuments
const FAITS={'Ancien hôtel de ville':'Première pierre en 1846, ouverture en 1860. Onze travées de façade, et une horloge dans la tour.','Colonne de la Victoire':'Dévoilée le 23 décembre 1923, en mémoire des Réunionnais morts pendant la Première Guerre mondiale.','Cathédrale Saint-Denis':'Bâtie à partir de 1829. Ses colonnes toscanes et son fronton datent de 1861 à 1863.','Grande Mosquée de Saint-Denis':'La mosquée Noor-e-Islam. Son minaret mesure environ 32 mètres.','Temple Kali Kampal':'Le temple Kalikambal : un petit temple de tôle en 1917, bâti en dur de 1956 à 1965, puis restauré et agrandi de 2010 à 2012.','Grand Marché':'Bâti de 1864 à 1866 : huit pavillons de part et d’autre d’une allée, sur des colonnes de fonte. On y trouve l’artisanat, et un théâtre.','Maison Carrère':'Maison créole du début du XIXe siècle, transformée en 1908 par le négociant Raphaël Carrère.','Villa Déramond-Barre':'Bâtie à la veille de la Révolution. Le poète Léon Dierx y est né en 1838, et Raymond Barre en 1924.','Fontaine de la cathédrale':'Installée en 1854, devant la cathédrale.'};
const nomme=t=>/^Théâtre du Grand Marché/.test(t)?'Théâtre du Grand Marché':t.charAt(0).toUpperCase()+t.slice(1);
const LIEUX=[['Ancien hôtel de ville',1,-7.9455,-27.4465,.026],['Colonne de la Victoire',1,-7.93485,-27.47987,.020],['Fontaine de la cathédrale',1,-7.9558,-27.6176,.007],['Grand Marché',1,-8.00596,-27.222,.0125],['Maison Carrère',1,-7.8681,-27.206,.0135],['Villa Déramond-Barre',1,-7.84047,-27.3095,.0135],...ville.V.lieux.filter(l=>l[1]<=4).map(l=>[nomme(l[0]),/Cathédrale|Grande Mosquée|Kali Kampal/.test(l[0])?1:l[1],l[2],l[3],/Mosquée de/.test(l[0])?.036:.026])];
const nomsVus=new Set(),L2=LIEUX.filter(l=>{if(nomsVus.has(l[0]))return false;nomsVus.add(l[0]);return true}).map(([n,p,x,z,h])=>({n,p,x,z,h,y:sol(x,z)}));
const OKQ=/^(le Butor|Montgaillard|Moufia|Bellepierre|la Source|Domenjod|la Bretagne|Bois de Nèfles|Le Chaudron|le Chaudron|Sainte-Clotilde|la Providence|Champ Fleuri|Vauban|les Camélias|Saint-Jacques|Petite Île|Bas de la Rivière|le Bas de la Rivière|Duparc|Gillot|Saint-François|Beauséjour|Prima|Bellevue|Rivière des Pluies|le Ruisseau|Marcadet|Patate à Durand|les Deux Canons|la Trinité|Commune Prima|Moufia les Hauts|la Montagne|Saint-Bernard|le Brûlé|la Mare|Belle Île|Bassin Couderc)$/i;
const QUART=ville.V.quartiers.filter(q=>OKQ.test(q[0])).map(q=>({n:nomme(q[0]),q:1,p:2,x:q[2],z:q[3],h:.09,y:sol(q[2],q[3])}));
const vuS=new Set(garde.lire('papAuj_lieux',[]));
function listeLieux(){$('compte').textContent=vuS.size+' lieu'+(vuS.size>1?'x':'')+' trouvé'+(vuS.size>1?'s':'')+' sur '+L2.length+'. Approche-toi d\'un nom pour le découvrir.';$('liste').replaceChildren(...L2.slice().sort((a,b)=>vuS.has(b.n)-vuS.has(a.n)||a.n.localeCompare(b.n,'fr')).map(l=>{const e=document.createElement('li');e.textContent=l.n;if(vuS.has(l.n))e.className='vu';return e}))}
let tF=0;function fiche(t,x){const f=$('fiche');f.replaceChildren();const b=document.createElement('b');b.textContent=t;f.append(b,x);f.hidden=false;tF=7}const info=t=>fiche('',t);
const POOL=Array.from({length:petit?9:14},()=>{const d=document.createElement('div');d.className='n';d.style.display='none';$('noms').append(d);return d}),vp=new T.Vector3();
function cachee(P){const c=cam.position,n=26;for(let i=2;i<n-1;i++){const f=i/n,x=c.x+(P.x-c.x)*f,z=c.z+(P.z-c.z)*f,y=c.y+(P.y-c.y)*f;if(y<sol(x,z)-.001)return true;if(i<n-2&&ville.dans(x,z)&&y<.6&&ville.toitEn(x,z)>y)return true}return false}
const VILLES=LIEUX_ILE.filter(p=>p[1]==='city'||p[1]==='town').map(p=>({n:p[0],q:1,p:1,x:(p[2]-.5)*W0,z:(p[3]-.5)*H0})).map(p=>({...p,y:sol(p.x,p.z),h:.25})),SOMM=PICS.slice(0,40).map(p=>({n:p[0],q:1,p:2,x:(p[1]-.5)*W0,z:(p[2]-.5)*H0})).map(p=>({...p,y:sol(p.x,p.z),h:.12}));
function noms(){const w=innerWidth,h=innerHeight,pris=[],L=[],R=(id)=>{const r=$(id).getBoundingClientRect();if(r.width)pris.push([r.left-6,r.top-6,r.right+6,r.bottom+6])};['lieu','carte','haut','bas','aide','fiche'].forEach(R);
  const haut=E.y-sol(E.x,E.z);for(const l of L2){const d=Math.hypot(l.x-cam.position.x,l.z-cam.position.z);if(d<(l.p<=1?1.4:l.p===3?.8:.45))L.push([d*(l.p<=1?.5:1),l,d])}
  if(!humain)for(const l of QUART){const d=Math.hypot(l.x-cam.position.x,l.z-cam.position.z);if(d<4&&d>.35)L.push([d+.6,l,d])}
  if(!humain&&haut>.12)for(const l of VILLES.concat(SOMM)){if(l.n==='Saint-Denis')continue;const d=Math.hypot(l.x-cam.position.x,l.z-cam.position.z);if(d<(l.p===1?26:12))L.push([d+2,l,d])}
  L.sort((a,b)=>a[0]-b[0]);let k=0;for(const[,l]of L){if(k>=POOL.length)break;vp.set(l.x,l.y+l.h,l.z);const c=vp.clone();vp.project(cam);if(vp.z>1||Math.abs(vp.x)>.98||Math.abs(vp.y)>.95)continue;const px=(vp.x+1)/2*w,py=(1-vp.y)/2*h,lw=l.n.length*(l.q?9.4:8)+22,b=[px-lw/2,py-30,px+lw/2,py];if(b[0]<4||b[2]>w-4||pris.some(a=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1])||cachee(c))continue;pris.push(b);const e=POOL[k++];if(e.t!==l.n){e.textContent=e.t=l.n}e.className='n'+(l.q?' q':'')+(vuS.has(l.n)?' vu':'');e.style.display='';e.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`}
  for(;k<POOL.length;k++)POOL[k].style.display='none'}
function decouvrir(){for(const l of L2)if(!vuS.has(l.n)&&Math.hypot(l.x-E.x,l.z-E.z)<(humain?.034:.075)&&E.y-l.y<.13){vuS.add(l.n);garde.ecrire('papAuj_lieux',[...vuS]);fiche(l.n,FAITS[l.n]||'Lieu découvert. '+vuS.size+' sur '+L2.length+'.');jouer('bonus');return}}
// ---------- letchi précieux : toutes les 3 à 5 minutes, il suffit de passer dessus
const LT={o:null,t:180+Math.random()*120,fin:0};{const g=new T.IcosahedronGeometry(.0011,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.05*Math.sin(x*16000)*Math.sin(y*16000)*Math.sin(z*16000);p.setXYZ(i,x*k,y*1.08*k,z*k)}g.computeVertexNormals();LT.o=new T.Group();LT.o.add(new T.Mesh(g,new T.MeshLambertMaterial({color:0xb3122e,emissive:0x4a0612})));const f=new T.Mesh(new T.ConeGeometry(.0005,.0022,4).rotateZ(1.2).translate(-.0011,.0014,0),new T.MeshLambertMaterial({color:0x2e6b2a}));LT.o.add(f);LT.o.visible=false;sc.add(LT.o)}
function letchi(dt){const o=LT.o;if(!o.visible){LT.t-=dt;if(LT.t<0){const d=humain?.022:.16,x=E.x+Math.sin(E.cap)*d,z=E.z+Math.cos(E.cap)*d;if(dansBat(x,z)&&humain)return;o.position.set(x,humain?sol(x,z)+.0013:Math.max(E.y,Math.max(sol(x,z),ville.toitEn(x,z))+.012),z);o.scale.setScalar(humain?.45:2.2);o.visible=true;LT.fin=45}}
  else{o.rotation.y+=dt*1.6;LT.fin-=dt;if(o.position.distanceTo(vp.set(E.x,E.y,E.z))<(humain?.0026:.011)){o.visible=false;LT.t=180+Math.random()*120;const n=(+garde.lire('kw_letchis',0)||0)+3;garde.ecrire('kw_letchis',n);$('letchi').textContent='Letchi précieux ! 3 letchis de plus';$('letchi').hidden=false;setTimeout(()=>$('letchi').hidden=true,2600);jouer('letchi')}else if(LT.fin<0){o.visible=false;LT.t=180+Math.random()*120}}}
// ---------- vol et marche
let bat=0,camOk=false;const cP=new T.Vector3(),cT=new T.Vector3(),cR=new T.Vector3();
function voler(dt){let ix=ent.x,iy=ent.y;if(touches.has('ArrowLeft')||touches.has('q'))ix=-1;if(touches.has('ArrowRight')||touches.has('d'))ix=1;if(touches.has('ArrowUp')||touches.has('z'))iy=-1;if(touches.has('ArrowDown')||touches.has('s'))iy=1;const v=ent.vite||touches.has(' ');
  if(humain){HM.avancer(E,{vire:-ix*.9,monte:-iy},dt);if(v&&iy<-.2)HM.avancer(E,{vire:0,monte:-iy},dt*.9);HM.ex=E.x;HM.ez=E.z;HM.maj();return}
  const rep=Math.min(1,dt*3.2),haut=E.y-sol(E.x,E.z);E.roulis+=(ix*.72-E.roulis)*rep;E.cap-=ix*dt*(ent.place?1.3:v?.75:1.05);const tg=-iy*.62;E.tangage+=(tg-E.tangage)*rep;
  const cible=ent.place?0:(v?.105:.027)*(1+clamp(haut-.15,0,1.5)*(v?3.2:1.6));E.vit+=(cible-E.vit)*Math.min(1,dt*1.6);const c=Math.cos(E.tangage),mont=ent.place?-iy*.016:Math.sin(E.tangage)*Math.max(E.vit,.02);
  let nx=E.x+Math.sin(E.cap)*c*E.vit*dt,nz=E.z+Math.cos(E.cap)*c*E.vit*dt,ny=E.y+mont*dt;nx=clamp(nx,-37,37);nz=clamp(nz,-35,35);
  const s=sol(nx,nz)+.0022,av=E.vit*.55,ax=nx+Math.sin(E.cap)*av,az=nz+Math.cos(E.cap)*av;let min=s;if(ville.dans(nx,nz)){const t=ville.toitEn(nx,nz);if(t>0)min=Math.max(min,t+.0016);const ta=ville.toitEn(ax,az);if(ta>0&&ta+.002>ny&&ta-ny<.05)ny+=dt*.028}const sa=sol(ax,az)+.004;if(sa>ny)ny+=(sa-ny)*Math.min(1,dt*3);
  if(ny<min){ny+=(min-ny)*Math.min(1,dt*9);if(min-ny>.012){nx=E.x;nz=E.z;E.vit*=.3;ny=E.y+dt*.03}}E.x=nx;E.z=nz;E.y=Math.min(6,Math.max(ny,sol(nx,nz)+.0014));
  const effort=v||iy<-.15||ent.place?1:0;bat+=((effort||Math.sin(horl*.7)>.82?1:0)-bat)*Math.min(1,dt*3);pap.anime(dt,{bat});pap.o.position.set(E.x,E.y,E.z);pap.o.rotation.set(-E.tangage*.9,E.cap,E.roulis,'YXZ')}
function camera(dt){const s=Math.sin(E.cap),c=Math.cos(E.cap);let rec,mon,hv;if(humain){rec=.0043;mon=.0024;hv=.0016}else{rec=.0056+E.vit*.035;mon=.0017+E.vit*.010;hv=.0004}
  const ct=humain?1:Math.cos(E.tangage*.6),st=humain?0:Math.sin(E.tangage*.6);cT.set(E.x+s*(humain?.006:.02),E.y+hv+(humain?0:st*.016),E.z+c*(humain?.006:.02));cP.set(E.x-s*rec*ct,E.y+mon-st*rec*.6,E.z-c*rec*ct);
  // la caméra reste dehors : on la rapproche si un mur ou une pente est entre elle et le joueur
  if(ville.dans(E.x,E.z)){for(let i=1;i<=6;i++){const f=i/6,x=E.x+(cP.x-E.x)*f,z=E.z+(cP.z-E.z)*f,y=E.y+hv+(cP.y-E.y-hv)*f;if(ville.toitEn(x,z)>y-.0004){const g=Math.max(.3,(i-1.2)/6);cP.set(E.x+(cP.x-E.x)*g,cP.y+(1-g)*.0016,E.z+(cP.z-E.z)*g);break}}}
  cP.y=Math.max(cP.y,sol(cP.x,cP.z)+.0012);
  if(!camOk){cam.position.copy(cP);cR.copy(cT);camOk=true}else{const k=1-Math.exp(-dt*(humain?9:7));const r=E.vit*dt;cam.position.x+=s*r*(1-k)*(humain?0:1);cam.position.z+=c*r*(1-k)*(humain?0:1);cam.position.lerp(cP,k);cR.x+=s*r*(1-k)*(humain?0:1);cR.z+=c*r*(1-k)*(humain?0:1);cR.lerp(cT,k)}
  cam.up.set(0,1,0);cam.lookAt(cR);if(!humain)cam.rotateZ(E.roulis*.16);
  const h=Math.max(0,cam.position.y-Math.max(sol(cam.position.x,cam.position.z),0)),n=humain?.00035:clamp(h*.03,.0009,.0022);if(Math.abs(n-cam.near)/cam.near>.12){cam.near=n;cam.updateProjectionMatrix()}}
// ---------- petite carte
const mc=$('carte').getContext('2d');function mini(){const w=236,U=cad,im=ville.ensemble.image,k=im.width/(U.X1-U.X0),l=humain?.35:clamp(.9+(E.y-sol(E.x,E.z))*3,.9,4),a=l*k,x=(E.x-U.X0)*k,y=(E.z-U.Z0)*im.height/(U.Z1-U.Z0);mc.fillStyle='#17445e';mc.fillRect(0,0,w,w);if(ville.dans(E.x,E.z)&&l<2.2)mc.drawImage(im,x-a/2,y-a/2,a,a,0,0,w,w);else{const L=humain?3:10,kx=IB.width/W0,ky=IB.height/H0;if(IB.complete&&IB.width)mc.drawImage(IB,(E.x+W0/2-L/2)*kx,(E.z+H0/2-L/2)*ky,L*kx,L*ky,0,0,w,w);if(L>5||!ville.dans(E.x,E.z)){fleche(w);return}}const s=w/l;for(const p of L2){const u=(p.x-E.x)*s+w/2,v=(p.z-E.z)*s+w/2;if(u<4||v<4||u>w-4||v>w-4||p.p>3&&!vuS.has(p.n)&&l>1.2)continue;mc.beginPath();mc.arc(u,v,p.p<=1?6:4.5,0,7);mc.fillStyle=vuS.has(p.n)?'#59d08a':'#ffd24a';mc.fill();mc.lineWidth=2;mc.strokeStyle='#14252b';mc.stroke()}
  fleche(w)}
const IB=new Image();IB.src='donnees/ile/base.jpg';function fleche(w){mc.save();mc.translate(w/2,w/2);mc.rotate(Math.PI-E.cap);mc.beginPath();mc.moveTo(0,-15);mc.lineTo(10,11);mc.lineTo(0,5);mc.lineTo(-10,11);mc.closePath();mc.fillStyle='#fff';mc.fill();mc.lineWidth=3;mc.strokeStyle='#c22335';mc.stroke();mc.restore()}
function bandeau(){const h=E.y-sol(E.x,E.z),v=ville.dans(E.x,E.z),r=v&&h<.14?ville.rue(E.x,E.z,humain?.03:.045):'';let q='';if(v){let m=.75;for(const l of QUART){const d=Math.hypot(l.x-E.x,l.z-E.z);if(d<m){m=d;q=l.n}}}else{let m=6;for(const l of VILLES){const d=Math.hypot(l.x-E.x,l.z-E.z);if(d<m){m=d;q=l.n}}}
  const t=r||q||(v?'Saint-Denis':'La Réunion');if($('rue').textContent!==t)$('rue').textContent=t;const s=(t!=='Saint-Denis'&&v?'Saint-Denis':'')+(humain?'':((t!=='Saint-Denis'&&v)?' · ':'')+Math.round(Math.max(0,h)*1000)+' m au-dessus du sol');if($('sous').textContent!==s)$('sous').textContent=s}
// ---------- boucle
let horl=0,av=performance.now(),im=0;const perf=window.KwFX_PERF&&!ARRET?window.KwFX_PERF.installer({nom:'papang-aujourdhui',renderer:ren,min:.6,max:1,cibleMs:17,pixelRatioMax:prMax}):null;
function pasJeu(dt){horl+=dt;ville.U.uT.value=horl;ville.U.uJ.value.set(E.x,E.y,E.z);if(jeu==='vol'){voler(dt);letchi(dt);if(tF>0&&(tF-=dt)<=0)$('fiche').hidden=true}else if(!humain){pap.anime(dt,{bat:.4});pap.o.position.set(E.x,E.y,E.z);pap.o.rotation.set(0,E.cap,0,'YXZ')}
  camera(dt);const proche=ville.dans(E.x,E.z)&&E.y-sol(E.x,E.z)<.5;if(proche){ville.circuler(dt,E.x,E.z,humain);ville.arbresProches(E.x,E.z,E.y-sol(E.x,E.z))}ombre(false);NU.position.x=-((horl*.004)%6);ile.tick(horl,cam,Math.max(3,(E.y-sol(E.x,E.z))*12))}
function image(){const n=performance.now(),dt=Math.min(.06,(n-av)/1000);av=n;pasJeu(dt);ville.dalles(E.x+Math.sin(E.cap)*.12,E.z+Math.cos(E.cap)*.12,E.y-sol(E.x,E.z));ren.render(sc,cam);if(perf)perf.image(n);im++;if(jeu==='vol'){if(im%2===0)noms();if(im%6===0){mini();bandeau()}if(im%12===0)decouvrir()}}
progres(.9,'Le quartier du Barachois');let g=0;while(ville.dalles(E.x,E.z+.3,.08)&&g++<(ARRET?400:petit?16:26))if(g%3===0){progres(.9+.09*Math.min(1,g/26),'Le quartier du Barachois');await new Promise(r=>setTimeout(r))}
camera(1);$('load').hidden=true;$('titre').hidden=false;
window.__pap={E,ville,ile,cam,ren,sc,T,xz,sol,heure,marcher,reprendre,ent,HM,pasJeu,noms,mini,bandeau,etat:()=>({...ville.etat(),jeu,humain,appels:ren.info.render.calls,tri:ren.info.render.triangles}),
  aller(la,lo,h,cap,tang=0,m=false){[E.x,E.z]=xz(la,lo);E.y=sol(E.x,E.z)+h/1000;E.cap=cap;E.tangage=tang;E.vit=.027;camOk=false;if(m!==humain)marcher(m);E.cap=cap;if(!m){E.tangage=tang;E.y=sol(E.x,E.z)+h/1000}else{HM.cap=cap;HM.ex=E.x;HM.ez=E.z;HM.y=E.y=sol(E.x,E.z)}},
  async dessiner(n=2){let g=0;while(ville.dalles(E.x,E.z,Math.max(0,E.y-sol(E.x,E.z)))&&g++<600);await new Promise(r=>setTimeout(r,600));g=0;while(ville.dalles(E.x,E.z,Math.max(0,E.y-sol(E.x,E.z)))&&g++<600);const v=E.vit;for(let i=0;i<n;i++)pasJeu(.03);camOk=false;camera(1);ombre(true);ren.render(sc,cam);if(jeu==='vol'){noms();mini();bandeau()}}};
window.__pret=true;if(!ARRET)ren.setAnimationLoop(image);
