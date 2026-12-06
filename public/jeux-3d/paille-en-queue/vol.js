// Paille-en-queue : l'île vue du ciel. Tu es un phaéton à bec jaune : tu voles au-dessus de La Réunion, tu découvres des sites, tu plonges pour pêcher.
// La physique du vol, la pêche et les découvertes sont dans le cœur de KwFX (commun/kwelafe-fx-vol.js) ; ce fichier ne fait que l'affichage et les gestes.
import {host,T,W,H,KM,small,kwGeoGround,scene as s,camera as cam} from './monde.js';

await new Promise(ok=>{const sc=document.createElement('script');sc.src='../commun/kwelafe-fx-vol.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const VOL=window.KwFX_VOL;
if(!VOL){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:0;display:grid;place-items:center;color:#fff;font:600 16px system-ui">Le module de vol n\'a pas pu charger. Recharge la page.</p>');throw new Error('KwFX_VOL absent');}

// ---------- Repères sur la carte ----------
const geoLL=(lat,lon)=>{const tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [(tx-1337)*256-100,(ty-1145)*256];};
const mondeXZ=(lat,lon)=>{const [px,py]=geoLL(lat,lon);return {px,py,x:(px-W/2)*KM,z:(py-H/2)*KM};};
const solKm=(x,z)=>kwGeoGround(x/KM+W/2,z/KM+H/2);
const SITES_DEF=[
 ['fournaise','Piton de la Fournaise',-21.2444,55.7083,1.8,'🌋','Volcan actif, 2 632 m. C\'est l\'un des volcans les plus actifs du monde : parfois, la lave descend jusqu\'à la mer.'],
 ['neiges','Piton des Neiges',-21.0989,55.4789,1.8,'⛰️','3 069 m : le point culminant de l\'île. Ce volcan éteint, très érodé, a creusé les trois cirques autour de lui.'],
 ['mafate','Cirque de Mafate',-21.07,55.42,2.2,'🌿','Aucune route n\'arrive à Mafate. On y va à pied, ou par les airs : toi, tu y es déjà !'],
 ['cilaos','Cirque de Cilaos',-21.135,55.472,1.8,'♨️','Cilaos est connu pour ses sources chaudes, ses lentilles et sa route pleine de virages.'],
 ['salazie','Cirque de Salazie',-21.03,55.54,2,'💧','Salazie est le cirque le plus arrosé : cascades partout, et des chouchous dans les jardins.'],
 ['maido','Le Maïdo',-21.0719,55.3844,1.4,'🔭','Un belvédère à plus de 2 000 m, juste au bord de Mafate : la vue y plonge dans le cirque.'],
 ['saint-denis','Saint-Denis',-20.8789,55.4481,1.6,'🏙️','Le chef-lieu de La Réunion, au nord, entre la mer et la montagne.'],
 ['saint-paul','Saint-Paul',-21.0097,55.2708,1.6,'⚓','Les premiers habitants s\'y installent en 1663. Sa baie est restée un grand lieu de la côte ouest.'],
 ['saint-pierre','Saint-Pierre',-21.3393,55.4781,1.6,'🏖️','La grande ville du sud, avec son port de plaisance et son front de mer.'],
 ['le-port','Le Port',-20.9372,55.2917,1.4,'🚢','Le grand port de l\'île : presque tout ce qui arrive par bateau passe ici.'],
 ['saint-benoit','Saint-Benoît',-21.0339,55.7126,1.6,'🌧️','Sur la côte au vent, humide et très verte : les pluies y sont plus fréquentes qu\'à l\'ouest.'],
 ['gillot','Aéroport Roland-Garros',-20.89,55.5164,1.2,'✈️','Gillot, la porte d\'entrée des avions. Toi, tu n\'as pas besoin de piste !'],
 ['hell-bourg','Hell-Bourg',-21.064,55.519,1.2,'🏡','Un village de Salazie, connu pour ses belles cases créoles.']
];
const SITES=SITES_DEF.map(d=>{const m=mondeXZ(d[2],d[3]);return {id:d[0],nom:d[1],x:m.x,z:m.z,px:m.px,py:m.py,r:d[4],icone:d[5],texte:d[6]};});
const TIPS=[
 'Le paille-en-queue pêche en volant bas, à 15 ou 20 m de hauteur.',
 'Il niche sur les falaises, dans une crevasse ou sous une corniche : un seul œuf à la fois.',
 'On l\'a vu dans les terres jusqu\'à 1 400 m d\'altitude, loin de la mer.',
 'Au printemps, les couples volent ensemble et font des figures en parallèle.',
 'Sa longue queue est faite de deux plumes très fines : les « pailles ». C\'est de là que vient son nom.',
 'Le paille-en-queue est protégé à La Réunion : c\'est l\'un des oiseaux emblèmes de l\'île.'
];

// ---------- État du jeu ----------
const start=mondeXZ(-21.0097,55.2708);
const E=VOL.creer({x:start.x-3,z:start.z,y:.12,cap:Math.PI/2});
let paused=true,fin=false,tipI=0,tipT=25,crySt=8;const stat={pris:0};
try{(JSON.parse(localStorage.getItem('kwPailleV1')||'{}').d||[]).forEach(id=>{if(SITES.some(q=>q.id===id))E.decouvertes.push(id);});}catch(e){}
const save=()=>{try{localStorage.setItem('kwPailleV1',JSON.stringify({d:E.decouvertes}))}catch(e){}};

// ---------- Interface ----------
const css=`
#vz{position:fixed;inset:0;touch-action:none;z-index:5}
.vb{position:fixed;z-index:10;background:#0e2a36e6;color:#eef6ef;font:600 13px system-ui,sans-serif;border:1px solid #ffffff2e;border-radius:14px;padding:8px 10px;box-shadow:0 6px 18px #0005;pointer-events:none}
#vbars{left:calc(10px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));width:150px}
#vbars div{display:flex;align-items:center;gap:6px;margin:3px 0}#vbars i{font-style:normal;width:18px}
#vbars span{flex:1;height:9px;border-radius:6px;background:#ffffff26;overflow:hidden}#vbars span b{display:block;height:100%;border-radius:6px}
#vinfo{right:calc(10px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));text-align:right;line-height:1.35}
#vinfo small{opacity:.78;font-weight:500}
#vcomp{left:calc(10px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:10px;max-width:170px}
#vcomp svg{width:34px;height:34px;flex:none}#vcomp span{line-height:1.2;font-size:12px}
#vhint{left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));max-width:calc(100vw - 300px);text-align:center;font-weight:500;display:none}
#vcard{left:50%;transform:translateX(-50%);width:min(92vw,430px);top:14px;line-height:1.4;font-weight:500;display:none;pointer-events:auto}
@media (min-aspect-ratio:1/1){#vcard{width:min(440px,calc(100vw - 380px))}}
@media (max-aspect-ratio:1/1){#vcard{top:calc(168px + env(safe-area-inset-top))}#vhint{bottom:calc(84px + env(safe-area-inset-bottom));max-width:calc(100vw - 230px)}}
#vcard h3{margin:0 0 3px;font-size:15px}
.vbtn{position:fixed;z-index:12;border:1px solid #ffffff38;background:#143a49e8;color:#eef6ef;border-radius:50%;font:700 12px system-ui,sans-serif;box-shadow:0 6px 18px #0006;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#vflap{right:calc(14px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));width:84px;height:84px;font-size:30px;background:#2f8a6aee}
#vflap small{display:block;font-size:11px;font-weight:600}
#vflap.on{background:#49c797}
#vcar{right:calc(14px + env(safe-area-inset-right));top:calc(96px + env(safe-area-inset-top));width:56px;height:56px;font-size:22px;border-radius:14px}
#vcar small{display:block;font-size:10px;font-weight:600}
#vjoy{position:fixed;z-index:6;width:90px;height:90px;border:2px solid #ffffff66;border-radius:50%;display:none;pointer-events:none;transform:translate(-50%,-50%)}
#vjoy i{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;background:#ffffffaa}
#vpan .vp{box-sizing:border-box;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,440px);max-height:82vh;overflow:auto;padding:16px;border-radius:18px;background:#102b36f6;border:1px solid #ffffff33;box-shadow:0 18px 50px #000a;color:#eef6ef;font:500 14px/1.4 system-ui,sans-serif;z-index:30}
#vpan h2{margin:0 0 6px;font-size:19px}#vpan p{margin:6px 0}#vpan button{font:700 14px system-ui;border:0;border-radius:12px;padding:10px 16px;background:#2f8a6a;color:#fff;margin-top:8px}
#vpan .row{padding:6px 0;border-bottom:1px solid #ffffff18}#vpan .row small{opacity:.8}.lock{opacity:.6}
`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
document.body.insertAdjacentHTML('beforeend',`
<div id="vz"></div><div id="vjoy"><i></i></div>
<div id="vbars" class="vb"><div><i>🐟</i><span><b id="vb0" style="background:#f2b01e"></b></span></div><div><i>💨</i><span><b id="vb1" style="background:#5fd0c4"></b></span></div></div>
<div id="vinfo" class="vb"><span id="vdec">0 / ${SITES.length}</span><br><small id="valt"></small></div>
<div id="vcomp" class="vb"><svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="16" fill="#ffffff22"/><g id="vari"><path d="M17 3 L24 22 L17 18 L10 22Z" fill="#f2b01e"/></g></svg><span id="vcn">…</span></div>
<div id="vhint" class="vb"></div><div id="vcard" class="vb"></div>
<button id="vcar" class="vbtn"><span>📖</span><small>Carnet</small></button>
<button id="vflap" class="vbtn"><span>🪽</span><small>Battre</small></button>
<div id="vpan"></div>`);
const $=id=>document.getElementById(id);
function panel(html,wire){$('vpan').innerHTML=html?`<div class="vp">${html}</div>`:'';paused=!!html;if(html&&wire)wire($('vpan'));}
let cardT=0;function card(t,x,ms=7000){const e=$('vcard');e.innerHTML=`<h3>${t}</h3>${x}`;e.style.display='block';clearTimeout(cardT);cardT=setTimeout(()=>e.style.display='none',ms);}
$('vcard').onclick=()=>{$('vcard').style.display='none';};
let FX=null;const fxe=(t)=>{try{FX&&FX.ev(t)}catch(e){}},fxs=(n,v)=>{try{FX&&FX.son(n,v)}catch(e){}};
import('../kwworld-marcheur/kwfx-lien.js').then(m=>m.lierKwFX({})).then(l=>{FX=l;foretInit(l);}).catch(e=>console.error('KwFX',e));

// ---------- L'oiseau : phaéton à bec jaune ----------
const mat=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,flatShading:true},o));
const mBlanc=mat('#f7f7f2'),mNoir=mat('#16181b'),mBec=mat('#f2b01e',{roughness:.6});
const box=(w,h,d,m,x=0,y=0,z=0)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);return q;};
const bird=new T.Group(),corps=new T.Group();bird.add(corps);
{const body=new T.Mesh(new T.SphereGeometry(1,10,8),mBlanc);body.scale.set(.00058,.00052,.0018);corps.add(body);
 const head=new T.Mesh(new T.SphereGeometry(.0003,10,8),mBlanc);head.position.set(0,.00012,.00135);corps.add(head);
 corps.add(box(.00066,.00009,.00024,mNoir,0,.00022,.00142));                         // masque noir sur l'œil
 const bec=new T.Mesh(new T.ConeGeometry(.0001,.0007,6),mBec);bec.rotation.x=Math.PI/2;bec.position.set(0,.00008,.00188);corps.add(bec);   // bec jaune
 corps.add(box(.0004,.00014,.0009,mBlanc,0,0,-.0018));
 const p1=box(.00007,.00006,.0058,mBlanc,.00008,0,-.0047),p2=box(.00007,.00006,.0053,mBlanc,-.00008,0,-.0045);corps.add(p1,p2);   // les deux « pailles »
 corps.userData.pailles=[p1,p2];}
function aile(cote){const g=new T.Group();g.position.set(cote*.00045,.00006,.0003);
 g.add(box(.0034,.00016,.0011,mBlanc,cote*.0017,0,0));
 g.add(box(.0009,.00019,.00112,mNoir,cote*.0031,0,-.00004));                          // bout d'aile noir
 const bar=box(.0015,.00019,.0002,mNoir,cote*.0012,0,.0002);bar.rotation.y=cote*-.5;g.add(bar);   // barre noire sur l'aile
 corps.add(g);return g;}
const aileG=aile(1),aileD=aile(-1);
bird.scale.setScalar(1.7);s.add(bird);

// ---------- Décor du jeu : repères, bancs de poissons, nuages ----------
const SITE_MESH=SITES.map(q=>{const h=1.5,g=new T.CylinderGeometry(.04,.07,h,10,1,true);g.translate(0,h/2,0);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffc83a,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide,fog:false}));
 const base=Math.max(0,solKm(q.x,q.z));m.position.set(q.x,base,q.z);m.frustumCulled=false;s.add(m);return m;});
const rng=(()=>{let a=974;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();
const BANCS=[];
{const smp=(px,py)=>kwGeoGround(Math.max(1,Math.min(W-2,px)),Math.max(1,Math.min(H-2,py)));
 const isSea=(px,py)=>smp(px,py)<=.0001;let n=0,essais=0;
 while(BANCS.length<70&&essais++<20000){const px=40+rng()*(W-80),py=40+rng()*(H-80);if(!isSea(px,py))continue;
  const near=[[16,0],[-16,0],[0,16],[0,-16],[28,0],[-28,0],[0,28],[0,-28]].some(([a,b])=>!isSea(px+a,py+b));if(!near)continue;
  BANCS.push({x:(px-W/2)*KM,z:(py-H/2)*KM,pris:false,retour:0});}}
const ringG=new T.RingGeometry(.007,.012,24);ringG.rotateX(-Math.PI/2);
const rings=new T.InstancedMesh(ringG,new T.MeshBasicMaterial({color:0xcff7ff,transparent:true,opacity:.75,depthWrite:false,fog:false}),BANCS.length);
const colG=new T.CylinderGeometry(.002,.004,.05,6,1,true);colG.translate(0,.025,0);
const cols=new T.InstancedMesh(colG,new T.MeshBasicMaterial({color:0xcff7ff,transparent:true,opacity:.35,depthWrite:false,fog:false}),BANCS.length);
rings.frustumCulled=cols.frustumCulled=false;s.add(rings,cols);
const D=new T.Object3D();
function majBancs(t){BANCS.forEach((b,i)=>{if(b.pris&&E.temps>b.retour){b.pris=false;}
 const k=b.pris?0:1+.12*Math.sin(t*2.4+i);D.position.set(b.x,-.0072,b.z);D.rotation.set(0,0,0);D.scale.set(k,k,k);D.updateMatrix();rings.setMatrixAt(i,D.matrix);
 D.position.set(b.x,-.0072,b.z);D.scale.set(b.pris?0:1,b.pris?0:1,b.pris?0:1);D.updateMatrix();cols.setMatrixAt(i,D.matrix);});
 rings.instanceMatrix.needsUpdate=cols.instanceMatrix.needsUpdate=true;}
const NUA=60,nuages=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.82,depthWrite:false}),NUA);
for(let i=0;i<NUA;i++){const k=.35+rng()*.7;D.position.set((rng()-.5)*W*KM,1.3+rng()*2.2,(rng()-.5)*H*KM);D.rotation.set(0,rng()*6,0);D.scale.set(k*1.5,k*.34,k);D.updateMatrix();nuages.setMatrixAt(i,D.matrix);}
nuages.frustumCulled=false;s.add(nuages);

// ---------- Forêt péi : arbres détaillés de la bibliothèque de flore KwFX, posés selon l'altitude ----------
const D2=new T.Object3D();
const FOR={kit:null,bands:[],meshes:new Map(),flore:null,cap:170,cell:.05,last:[1e9,1e9],vis:null,n:0,tri:0};
const hsh=(a,b,c)=>{let h=Math.imul((a|0)+374761393,668265263)^Math.imul((b|0)+1274126177,2246822519)^Math.imul((c|0)+97,3266489917);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
async function foretInit(l){try{const B=window.KwFX_FLORE_BIBLIO;if(!B||!l.flore)return;const f=await l.flore(T,new T.Group());if(!f||!window.KwFX_FLORE3D)return;
 const ok=new Set(window.KwFX_FLORE3D.especes().map(e=>e.id));
 for(const alt of [30,300,700,1100,1500]){const L=B.especesPour({alt,avantColonisation:true}).filter(e=>e.recette&&ok.has(e.recette));const tot=L.reduce((x,e)=>x+e.poids,0)||1;let c=0;FOR.bands.push({alt,l:L.map(e=>({id:e.id,c:(c+=e.poids/tot)}))});}
 const ids=new Set();FOR.bands.forEach(b=>b.l.forEach(e=>ids.add(e.id)));
 FOR.kit=B.instancier(f,T,[...ids],{variantes:2,graine:21});FOR.flore=f;FOR.info=[...ids].filter(i=>FOR.kit[i]&&FOR.kit[i].length);FOR.last=[1e9,1e9];}catch(e){console.error('foret',e)}}
function foretMesh(id,v,pi,part){const k=id+'|'+v+'|'+pi;let m=FOR.meshes.get(k);if(!m){m=new T.InstancedMesh(part.geometry,part.material,FOR.cap);m.frustumCulled=false;m.count=0;s.add(m);FOR.meshes.set(k,m);}return m;}
function foret(){if(!FOR.kit)return;const g=Math.max(0,solKm(E.x,E.z)),agl=E.y-g,vis=agl<.7;
 const ci=Math.round(E.x/FOR.cell),cj=Math.round(E.z/FOR.cell);
 if(FOR.vis===vis&&Math.abs(ci-FOR.last[0])+Math.abs(cj-FOR.last[1])<3)return;FOR.vis=vis;FOR.last=[ci,cj];
 for(const m of FOR.meshes.values())m.count=0;FOR.n=0;FOR.tri=0;
 if(!vis){for(const m of FOR.meshes.values())m.instanceMatrix.needsUpdate=true;return;}
 const low=(FX&&FX.facteur&&FX.facteur()<.7),R=low?.25:.5,cap=low?90:FOR.cap,N=Math.ceil(R/FOR.cell);
 for(let a=-N;a<=N&&FOR.n<cap;a++)for(let b=-N;b<=N&&FOR.n<cap;b++){const i=ci+a,j=cj+b;
  const x=(i+hsh(i,j,1)*.8-.4)*FOR.cell,z=(j+hsh(i,j,2)*.8-.4)*FOR.cell;if((x-E.x)**2+(z-E.z)**2>R*R)continue;
  const y=solKm(x,z);if(y<.003)continue;const alt=y*1000;if(alt>1700)continue;
  if(hsh(i,j,3)>(alt>1100?.5:.95))continue;
  let band=FOR.bands[0];for(const q of FOR.bands)if(Math.abs(q.alt-alt)<Math.abs(band.alt-alt))band=q;
  const r=hsh(i,j,4);let id=null;for(const e of band.l){if(r<=e.c){id=e.id;break;}}if(!id&&band.l.length)id=band.l[band.l.length-1].id;
  const K=id&&FOR.kit[id];if(!K||!K.length)continue;const v=Math.floor(hsh(i,j,5)*K.length)%K.length,Ev=K[v];if(!Ev.hauteur)continue;
  const sc=.001*1.4*(.8+.5*hsh(i,j,6));D2.position.set(x,y,z);D2.rotation.set(0,hsh(i,j,7)*6.28,0);D2.scale.set(sc,sc,sc);D2.updateMatrix();
  Ev.parts.forEach((part,pi)=>{const m=foretMesh(id,v,pi,part);if(m.count<FOR.cap){m.setMatrixAt(m.count++,D2.matrix);m.instanceMatrix.needsUpdate=true;const ix=part.geometry.index;FOR.tri+=ix?ix.count/3:(part.geometry.attributes.position.count/3);}});FOR.n++;}
 for(const m of FOR.meshes.values())m.instanceMatrix.needsUpdate=true;}
// ---------- Végétation lointaine : touffes de canopée à bas coût (jusqu'à ~4 km), colorées selon l'altitude ----------
const FAR={cell:.1,N:40,cap:1700,last:[1e9,1e9],off:[],n:0};
for(let a=-FAR.N;a<=FAR.N;a++)for(let b=-FAR.N;b<=FAR.N;b++){const r2=a*a+b*b;if(r2<=FAR.N*FAR.N)FAR.off.push([a,b,r2]);}FAR.off.sort((u,v)=>u[2]-v[2]);
const farG=new T.IcosahedronGeometry(1,0);farG.translate(0,.55,0);
const farMesh=new T.InstancedMesh(farG,new T.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true}),FAR.cap);farMesh.frustumCulled=false;farMesh.count=0;s.add(farMesh);
const farCol=[[.17,.40,.14],[.13,.34,.15],[.08,.27,.14],[.26,.38,.18]].map(a=>new T.Color(a[0],a[1],a[2]));
function lointain(){const g=Math.max(0,solKm(E.x,E.z)),agl=E.y-g;const ci=Math.round(E.x/FAR.cell),cj=Math.round(E.z/FAR.cell);
 if(Math.abs(ci-FAR.last[0])+Math.abs(cj-FAR.last[1])<3)return;FAR.last=[ci,cj];
 const low=(FX&&FX.facteur&&FX.facteur()<.7),Nmax=low?22:FAR.N,cap=low?900:FAR.cap,inner=agl<.7?.45:0;let n=0;
 for(const [a,b,r2] of FAR.off){if(n>=cap||a*a+b*b>Nmax*Nmax)break;const i=ci+a,j=cj+b;
  const x=(i+hsh(i,j,11)*.8-.4)*FAR.cell,z=(j+hsh(i,j,12)*.8-.4)*FAR.cell;const d=Math.hypot(x-E.x,z-E.z);if(d<inner)continue;
  const y=solKm(x,z);if(y<.004)continue;const alt=y*1000;if(alt>1900)continue;
  if(hsh(i,j,13)>(alt>1100?.55:.8))continue;
  const k=.0075*(1+d*.5)*(.75+.5*hsh(i,j,14));D2.position.set(x,y-.001,z);D2.rotation.set(0,hsh(i,j,15)*6.28,0);D2.scale.set(k,k*(.8+.5*hsh(i,j,16)),k);D2.updateMatrix();
  farMesh.setMatrixAt(n,D2.matrix);const c=farCol[alt>1100?2:Math.floor(hsh(i,j,17)*2)+(alt>700?0:0)];farMesh.setColorAt(n,c);n++;}
 farMesh.count=n;FAR.n=n;farMesh.instanceMatrix.needsUpdate=true;if(farMesh.instanceColor)farMesh.instanceColor.needsUpdate=true;}
// ---------- Gestes : glisser (haut = monter, côtés = tourner), clavier, bouton pour battre des ailes ----------
const IN={vire:0,monte:0,bat:false,kv:0,km:0};let drag=null;
const vz=$('vz'),joy=$('vjoy'),R=70;
function dragMove(x,y){if(!drag)return;const dx=x-drag.x,dy=y-drag.y;IN.vire=-Math.max(-1,Math.min(1,dx/R));IN.monte=Math.max(-1,Math.min(1,-dy/R));
 joy.querySelector('i').style.transform=`translate(${Math.max(-R,Math.min(R,dx))*.5}px,${Math.max(-R,Math.min(R,dy))*.5}px)`;}
vz.addEventListener('pointerdown',e=>{if(paused)return;drag={x:e.clientX,y:e.clientY};vz.setPointerCapture(e.pointerId);joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px';joy.style.display='block';});
vz.addEventListener('pointermove',e=>dragMove(e.clientX,e.clientY));
const fin_=()=>{drag=null;IN.vire=0;IN.monte=0;joy.style.display='none';joy.querySelector('i').style.transform='';};
vz.addEventListener('pointerup',fin_);vz.addEventListener('pointercancel',fin_);
const fl=$('vflap');const bat=v=>{IN.bat=v;fl.classList.toggle('on',v);};
fl.addEventListener('pointerdown',e=>{e.stopPropagation();bat(true);fl.setPointerCapture(e.pointerId);});fl.addEventListener('pointerup',()=>bat(false));fl.addEventListener('pointercancel',()=>bat(false));
addEventListener('keydown',e=>{const k=e.code;if(k==='ArrowLeft'||k==='KeyA')IN.kv=1;else if(k==='ArrowRight'||k==='KeyD')IN.kv=-1;else if(k==='ArrowUp'||k==='KeyW')IN.km=1;else if(k==='ArrowDown'||k==='KeyS')IN.km=-1;else if(k==='Space'){bat(true);e.preventDefault();}else if(k==='KeyC')$('vcar').onclick();});
addEventListener('keyup',e=>{const k=e.code;if(k==='ArrowLeft'||k==='KeyA'||k==='ArrowRight'||k==='KeyD')IN.kv=0;else if(k==='ArrowUp'||k==='KeyW'||k==='ArrowDown'||k==='KeyS')IN.km=0;else if(k==='Space')bat(false);});

// ---------- Carnet, introduction, fin ----------
function carnet(){panel(`<h2>Carnet de vol</h2><p><b>${E.decouvertes.length} / ${SITES.length}</b> sites survolés · ${E.poissons} poissons · ${E.distance.toFixed(0)} km</p>`+
 SITES.map(q=>E.decouvertes.includes(q.id)?`<div class="row"><b>${q.icone} ${q.nom}</b><br><small>${q.texte}</small></div>`:`<div class="row lock">🔒 Un lieu à survoler</div>`).join('')+
 `<p><small>Le paille-en-queue (phaéton à bec jaune) pêche en vol à 15 ou 20 m de hauteur, niche dans les falaises et peut s'aventurer dans les terres jusqu'à 1 400 m. Les repères sur la carte sont de vrais lieux ; les bancs de poissons sont placés au hasard.</small></p><button id="vx">Fermer</button> <button id="vre" style="background:#6b5a3a">Recommencer</button>`,
 pn=>{$('vx').onclick=()=>panel('');$('vre').onclick=()=>{E.decouvertes.length=0;save();fin=false;SITE_MESH.forEach(m=>m.visible=true);panel('');};});}
$('vcar').onclick=()=>{paused&&$('vpan').innerHTML?panel(''):carnet();};
function intro(){panel(`<h2>Tu es un paille-en-queue</h2><p>Survole La Réunion, découvre ses sites (les colonnes jaunes) et plonge sur les poissons de la mer (les cercles blancs).</p>
 <p><b>Glisse</b> le doigt : vers le haut pour monter, vers le bas pour descendre, sur les côtés pour tourner. <b>Descendre</b> te fait aller plus vite. Garde le bouton <b>Battre</b> appuyé pour t'élever.</p>
 <p><small>Dans la vraie vie, le paille-en-queue pêche bas, à 15 ou 20 m de hauteur. Rien ne peut te faire perdre : si tu as faim ou si tu es fatigué, tu vas simplement moins vite.</small></p><button id="vgo">Voler</button>`,
 pn=>{$('vgo').onclick=()=>{panel('');fxe('niveau');setTimeout(()=>card('🐦 Cherche la colonne jaune','Suis la flèche orange en bas à gauche.',4500),300);};});}
function bravo(){fin=true;fxe('victoire');panel(`<h2>Tu as survolé toute l'île !</h2><p>${SITES.length} sites découverts, ${E.poissons} poissons pêchés, ${E.distance.toFixed(0)} km de vol.</p><p>Tu peux continuer à voler librement, ou rouvrir ton carnet pour relire ce que tu as appris.</p><button id="vx">Continuer à voler</button>`,pn=>{$('vx').onclick=()=>panel('');});}

// ---------- Boucle de jeu ----------
let last=null,hudAcc=0,camPos=new T.Vector3(),camInit=false;const fwd=new T.Vector3(),tmp=new T.Vector3();
function frame(t){const dt=last===null?0:Math.min(.1,t-last);last=t;
 if(!paused&&dt>0){
  const ent={vire:Math.max(-1,Math.min(1,IN.vire+IN.kv)),monte:Math.max(-1,Math.min(1,IN.monte+IN.km)),bat:IN.bat};
  VOL.pas(E,ent,dt,solKm,{limites:{x:W*KM/2,z:H*KM/2}});
  const p=VOL.pecher(E,BANCS,dt);if(p){stat.pris++;fxs('bulles',.7);fxe('bonne');card('🐟 Un poisson !','Tu replies tes ailes et tu plonges : bien joué. Tu retrouves de l\'élan.',3200);}
  const d=VOL.decouvrir(E,SITES);if(d){const i=SITES.indexOf(d);SITE_MESH[i].visible=false;save();fxe('bonus');card(`${d.icone} ${d.nom}`,d.texte,9000);if(E.decouvertes.length>=SITES.length)setTimeout(bravo,3000);}
  tipT-=dt;if(tipT<=0&&!$('vcard').style.display.includes('block')){tipT=45;card('🐦 Le savais-tu ?',TIPS[tipI++%TIPS.length],6500);}
  crySt-=dt;if(crySt<=0){crySt=14+Math.random()*10;fxs('oiseau',.35);}
 }
 // l'oiseau
 bird.position.set(E.x,E.y,E.z);bird.rotation.order='YXZ';bird.rotation.set(-E.tangage,E.cap,-E.roulis);
 const rap=.55+.45*E.bat,ang=Math.sin(t*(E.bat>.3?11:2.2))*(E.bat>.3?.7:.1)*rap+.12;
 aileG.rotation.z=ang;aileD.rotation.z=-ang;
 corps.userData.pailles.forEach((q,i)=>{q.rotation.y=Math.sin(t*3+i)*.05;q.rotation.x=Math.sin(t*2.3+i*2)*.03-E.tangage*.3;});
 majBancs(t);
 try{lointain();}catch(e){if(!lointain.e){lointain.e=1;console.error('lointain',e)}}
 try{foret();if(FOR.flore){FOR.flore.vent(.2+E.vit*.5);FOR.flore.maj(dt);}}catch(e){if(!foret.e){foret.e=1;console.error('foret',e)}}
 // caméra de poursuite, jamais sous le relief
 fwd.set(Math.sin(E.cap),0,Math.cos(E.cap));
 tmp.set(E.x-fwd.x*.021,E.y+.0055+Math.max(0,E.tangage)*.004,E.z-fwd.z*.021);
 const g=Math.max(0,solKm(tmp.x,tmp.z))+.002;if(tmp.y<g)tmp.y=g;
 if(!camInit){camPos.copy(tmp);camInit=true;}else camPos.lerp(tmp,1-Math.exp(-dt*7));
 cam.position.copy(camPos);cam.lookAt(E.x+fwd.x*.012,E.y+.0008+E.tangage*.003,E.z+fwd.z*.012);
 cam.fov=55+Math.min(10,(E.vit-.22)*45);{const agl=Math.max(.001,E.y-Math.max(0,solKm(E.x,E.z))),nr=Math.max(.0012,Math.min(.06,agl*.12));if(Math.abs(nr-cam.near)>cam.near*.15)cam.near=nr;}cam.updateProjectionMatrix();
 // tableau de bord
 hudAcc+=dt;if(hudAcc>.15){hudAcc=0;$('vb0').style.width=E.faim+'%';$('vb1').style.width=E.elan+'%';$('vdec').textContent=`${E.decouvertes.length} / ${SITES.length}`;
  const hAbs=Math.round((E.y-Math.max(0,solKm(E.x,E.z)))*1000);$('valt').textContent=`${Math.round(E.y*1000)} m · ${hAbs} m du sol · ${VOL.vitesseKmh(E)} km/h`;
  const pp=VOL.plusProche(E,SITES);if(pp){$('vari').setAttribute('transform',`rotate(${-(pp.relevement-E.cap)*180/Math.PI} 17 17)`);$('vcn').innerHTML=`${pp.site.icone} ${pp.site.nom}<br>${pp.distance.toFixed(1).replace('.',',')} km`;}else{$('vcn').textContent='Tout est découvert !';}
  const h=$('vhint');let m='';if(E.frole)m='Tu frôles le relief : tire vers le haut';else if(E.bord)m='Tu t\'éloignes de l\'île : retour en douceur';else if(E.faim<30)m='Tu as faim : plonge sur un cercle blanc en mer';else if(E.elan<20)m='Plane ou descends pour reprendre de l\'élan';
  h.textContent=m;h.style.display=m&&!paused?'block':'none';}
}
host.extra.push(frame);
// colonnes : pulsation douce
host.extra.push(t=>{SITE_MESH.forEach((m,i)=>{if(m.visible)m.material.opacity=.28+.1*Math.sin(t*2+i);});});
SITES.forEach((q,i)=>{if(E.decouvertes.includes(q.id))SITE_MESH[i].visible=false;});
window.KwVol={FAR,FOR,E,SITES,BANCS,IN,VOL,stat,tp(x,z,y,cap){E.x=x;E.z=z;E.y=y;E.cap=cap;camInit=false;},go(){panel('');}};
intro();
