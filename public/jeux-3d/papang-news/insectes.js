// Les 23 insectes du Bestiaire dans « Papangue de l'île » : modèles 3D (lib/commun/kwelafe-bestiaire.js, copie du labo) avec leur vrai vol et leur vraie marche.
// Ils sont à leur vraie taille (1 cm = KM_CM, agrandi ×2 comme l'oiseau du joueur) : on ne les voit qu'en volant très bas. Le bouton Loupe les agrandit.
// Un petit groupe vit autour de l'oiseau (placé selon l'altitude, le côté de l'île et la végétation) et se renouvelle quand on s'éloigne.
import {T,W,H,KM,EX,small,land,couleurSol,scene as s,camera as cam} from './monde.js';
import {KM_CM} from './especes.js';
import {ESPECES,creer} from './lib/commun/kwelafe-bestiaire.js';

let seed=20261212;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const q=new URLSearchParams(location.search);
const ACTIF=q.get('insectes')!=='0';
const BOOST=.0006; // unités de jeu par cm : le plus grand insecte (envergure 11 cm) reste plus petit que le tec-tec (.007), règle de KWélafé : les insectes sont toujours plus petits que les oiseaux
const NB=small?14:26,RMIN=.004,RMAX=.11,HMAX=.22; // distances en unités de jeu ; au-delà de HMAX d'altitude, rien n'est mis à jour
const gy=(x,z)=>Math.max(0,land(x/KM+W/2,z/KM+H/2))*EX/1000;
let loupe=Math.max(1,Math.min(60,+(q.get('loupe')||1)));

// Habitat de chaque espèce : [altitude min m, altitude max m, côté (0 partout, 1 au vent, 2 sous le vent), poids, vert minimum du sol]
// Valeurs de repère à faire valider (aucun inventaire réel branché) ; les altitudes reprennent celles de la faune du jeu quand elles existent.
const HAB={
 'papillon-pature-m':[0,1600,0,3,8],'papillon-pature-f':[0,1600,0,2,8],'vanesse-bourbon':[400,2000,1,2,8],'salamide':[300,1800,1,1,12],
 'danaide-goudot':[100,1200,0,2,8],'monarque-africain':[0,900,0,3,0],'eurema':[0,1200,0,3,0],'lampide':[0,800,2,2,0],
 'anax-imperator':[0,1200,0,2,0],'pantale':[0,800,0,2,0],'hemicordulie':[200,1500,1,1,10],'pseudagrion':[0,700,0,2,6],'coenagriocnemis':[100,1200,1,1,10],
 'guepe-jaune':[0,1400,0,3,0],'abeille':[0,1200,0,4,0],'moustique-tigre':[0,600,0,4,0],'moustique-culex':[0,500,0,3,0],
 'mouche-domestique':[0,700,0,3,0],'mouche-fruits':[0,900,0,3,0],'hanneton':[0,900,1,1,8],'coccinelle':[0,1200,0,2,0],'cafard':[0,700,0,3,0],'fourmi':[0,1500,0,3,0]
};
const DEPUIS={'moustique-tigre':2004,'fourmi':2021}; // introductions récentes (repères à faire valider)
let epoque=1950;
const IDS_TOUS=ESPECES.map(e=>e.id);
const IDS=IDS_TOUS;
const vert=(px,py)=>{const [r,g,b]=couleurSol(px,py);return g-(r+b)/2;};
function convient(id,x,z){
 const h=HAB[id]||[0,1500,0,1,0],px=x/KM+W/2,py=z/KM+H/2,alt=land(px,py);
 if(alt<2||alt<h[0]||alt>h[1])return false;
 const wet=smooth(380,760,px)*.85+smooth(500,1700,alt)*.15,sd=h[2]===1?.15+.85*wet:h[2]===2?.15+.85*(1-wet):1;
 if(R()>sd)return false;
 return vert(px,py)>=h[4];
}
function choisir(x,z){
 const cand=IDS.filter(i=>(DEPUIS[i]||0)<=epoque&&convient(i,x,z));
 if(!cand.length)return null;
 const tot=cand.reduce((a,i)=>a+(HAB[i]?HAB[i][3]:1),0);let r=R()*tot;
 for(const i of cand){r-=HAB[i]?HAB[i][3]:1;if(r<=0)return i;}
 return cand[0];
}

const liste=[];const vus=new Set();let EKI=1;
try{vus.forEach(()=>0);const sv=JSON.parse(localStorage.getItem('kw_papang_insectes')||'[]');sv.forEach(i=>vus.add(i));}catch(e){}
const tip=document.createElement('div');
tip.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:max(236px,30%);max-width:70vw;padding:7px 14px;border-radius:14px;background:rgba(47,60,30,.78);color:#fbf3e2;font:600 14px system-ui,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .3s;z-index:9';
document.body.appendChild(tip);
function nouvelle(a,E){
 for(let t=0;t<14;t++){
  const ang=R()*Math.PI*2,d=RMIN+R()*(RMAX-RMIN),x=E.x+Math.cos(ang)*d,z=E.z+Math.sin(ang)*d;
  if(Math.abs(x)>W*KM/2*.95||Math.abs(z)>H*KM/2*.95)continue;
  const id=choisir(x,z);if(!id)continue;
  if(a.b){s.remove(a.grp);a.b.dispose();}
  const sp=ESPECES.find(e=>e.id===id),b=creer(id,{graine:1+Math.floor(R()*9999)}),marche=sp.mv.kind==='marche';
  b.zone={cx:0,cz:0,r:Math.max(25,sp.L.v*14),ymin:Math.max(6,sp.L.v*2.5),ymax:Math.max(30,sp.L.v*12)};
  b.objet.position.set(0,marche?0:Math.max(10,sp.L.v*4),0);
  b.regler({etat:marche?'marche':'vol'});
  const grp=new T.Group();grp.add(b.objet);grp.position.set(x,gy(x,z),z);grp.scale.setScalar(BOOST*loupe*EKI);
  s.add(grp);a.b=b;a.grp=grp;a.id=id;a.nom=sp.nom;a.sci=sp.sci;a.fiche=sp.fiche;a.x=x;a.z=z;return true;
 }
 if(a.b){s.remove(a.grp);a.b.dispose();a.b=null;a.grp=null;a.id=null;}
 return false;
}
for(let i=0;i<NB;i++)liste.push({b:null,grp:null,id:null});
let init=false,acc=0,vu=null,timeT=0;
function tick(E,dt){
 if(!ACTIF)return;
 const haut=E.y-gy(E.x,E.z);
 const actif=haut<HMAX;
 if(!actif){for(const a of liste)if(a.grp)a.grp.visible=false;tip.style.opacity=0;return;}
 if(!init){init=true;liste.forEach(a=>nouvelle(a,E));}
 timeT+=dt;
 for(const a of liste){
  if(!a.b){if(R()<.02)nouvelle(a,E);continue;}
  const dx=a.x-E.x,dz=a.z-E.z;
  if(Math.hypot(dx,dz)>RMAX*1.5){nouvelle(a,E);continue;}
  a.grp.visible=true;a.b.maj(Math.min(dt,.05));
  // le groupe suit le sol sous l'insecte
  a.grp.position.y=gy(a.x,a.z);
 }
 acc+=dt;if(acc<.3)return;acc=0;
 let best=null,bd=1e9;
 for(const a of liste){if(!a.b)continue;const p=a.b.objet.position,wx=a.grp.position.x+p.x*BOOST*loupe,wy=a.grp.position.y+p.y*BOOST*loupe,wz=a.grp.position.z+p.z*BOOST*loupe,d=Math.hypot(wx-E.x,wy-E.y,wz-E.z);if(d<.03+0.0004*loupe&&d<bd){bd=d;best=a;}}
 if(!best){tip.style.opacity=0;vu=null;return;}
 if(!vus.has(best.id)){vus.add(best.id);try{localStorage.setItem('kw_papang_insectes',JSON.stringify([...vus]));}catch(e){}}
 if(vu!==best.id){vu=best.id;tip.innerHTML='🦋 '+best.nom+' <span style="font-weight:400;font-style:italic;opacity:.85">'+best.sci+'</span><br><span style="font-weight:400;font-size:13px">'+(best.fiche||'').split('. ')[0]+'.</span><br><span style="font-weight:400;font-size:12px;opacity:.8">Insectes repérés : '+vus.size+' / '+IDS.length+'</span>';}
 tip.style.opacity=1;
}
export const insectes={echelle(k){EKI=k;for(const a of liste)if(a.grp)a.grp.scale.setScalar(BOOST*loupe*EKI);},liste,tick,vus,especes:IDS,habitats:HAB,convient,choisir,nombre:NB,loupe:()=>loupe,actif:ACTIF,regler:o=>{if(o&&o.epoque)epoque=o.epoque;}};
window.KwInsectes=insectes;
