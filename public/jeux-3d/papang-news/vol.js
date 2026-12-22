// Papangue de l'île : l'île vue du ciel. Tu es un papangue (busard de Maillard) : tu voles au-dessus de La Réunion, tu découvres des sites et tu chasses pour te nourrir.
// La physique du vol, la chasse et les découvertes sont dans le cœur de KwFX (commun/kwelafe-fx-vol.js) ; ce fichier ne fait que l'affichage et les gestes.
import {host,T,W,H,KM,EX,small,kwGeoGround,land,couleurSol,scene as s,camera as cam} from './monde.js';
import {creerFlore} from './flore-3d.js';
import {ATTENTE_DATA2} from './arbres3d.js';
import {creerHumain} from './humain.js';
import {creerDecor} from './decor.js';
import {creerRochers} from './rochers.js';
import {creerCiel} from './ciel.js';
import {creerAmbiance} from './ambiance.js';
import {creerOiseauReel} from './oiseau.js';
import {creerPapangue} from './papangue.js';
import {creerPeqLibres} from './peq-libre.js';
import {creerChasse,PROIES} from './chasse.js';
import {creerFaune} from './faune.js';
import {creerTectec} from './tectec.js'
import {creerGuepes} from './guepes.js';
import {creerEnvol} from './envol.js';
import {creerHabitat} from './habitat.js';
import {flore as FL} from './flore.js';
import {faune as FA} from './faune-bb.js';
import {creerRelief} from './relief.js';
import {creerVivant} from './vivant.js';
import {creerMeteo} from './meteo.js';
import {KM_CM} from './especes.js';
import {creerMiniCarte} from './minicarte.js';
import {creerBalises} from './balises.js';
import {creerMissions} from './missions.js';

await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-vol.js?v=23';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-riviere.js?v=10';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-hydro-reunion.js?v=9';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-vol-son.js?v=3';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-vol-vivant.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-vol-meteo.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-foret-dense.js?v=9';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
// KwFX Cœur : charge le reste du socle (Plaisir, Perf, Textures, Boucles, Progression, Effets, Crise, Savoirs). ?coeur=0 pour couper ; le jeu fonctionne sans.
if(!/[?&]coeur=0\b/.test(location.search)){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-coeur.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});try{if(window.KwFX_COEUR)await window.KwFX_COEUR.charger();}catch(err){console.warn('KwFX Cœur indisponible',err);}}
// KwFX Unreal (Cœur v1.4) : échelles de qualité ?q=0..4 (auto sinon) et profileur ?stat=1 ; ?unreal=0 coupe. Aucun moteur modifié.
try{const U=window.KwFX_UNREAL;if(U&&!/[?&]unreal=0\b/.test(location.search)){U.cvars.appliquerURL(location.search);if(!/[?&]q=\d/.test(location.search))U.echelles.auto();window.KwPapangUnreal=U;}}catch(err){console.warn('KwFX Unreal indisponible',err);}
// KwFX Drapeau (Lo Mahavéli) et KwFX Compétences : opt-in, le jeu fonctionne sans.
if(!window.KwFX_COEUR)for(const f of ['drapeau','competences'].concat(['pedagogie','confort','performance','sensation','reunion'].map(n=>'competences-'+n)))await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-'+f+'.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const DRAPEAU=window.KwFX_DRAPEAU,COMP=window.KwFX_COMPETENCES;
const VIV=window.KwFX_VOL_VIVANT,MET=window.KwFX_VOL_METEO;
const SON=window.KwFX_VOL_SON?window.KwFX_VOL_SON.creer({muet:(()=>{try{return localStorage.getItem('kwPailleSon')==='0'}catch(e){return false}})()}):{demarrer(){},maj(){},cri(){},plouf(){},pas(){},coup(){},muet(){return false},estMuet(){return false},actif:false};
['pointerdown','pointerup','keydown','touchstart','touchend','click'].forEach(ev=>addEventListener(ev,()=>SON.demarrer(),{passive:true}));
const VOL=window.KwFX_VOL;
if(!VOL||!VIV||!MET){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:0;display:grid;place-items:center;color:#fff;font:600 16px system-ui">Le module de vol n\'a pas pu charger. Recharge la page.</p>');throw new Error('KwFX_VOL absent');}

// ---------- Repères sur la carte ----------
const geoLL=(lat,lon)=>{const tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [(tx-1337)*256-100,(ty-1145)*256];};
const mondeXZ=(lat,lon)=>{const [px,py]=geoLL(lat,lon);return {px,py,x:(px-W/2)*KM,z:(py-H/2)*KM};};
const solKm=(x,z)=>kwGeoGround(x/KM+W/2,z/KM+H/2);
const REL=creerRelief({scene:s,camera:cam,host,W,H,KM,EX,land,solKm,VOL,geoLL,small});
{try{const nr=FL.recaler&&FL.recaler();if(nr)console.log('Plantes reposées sur le sol réel :',nr);}catch(err){console.warn('recalage plantes',err);}}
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
 ['hell-bourg','Hell-Bourg',-21.064,55.519,1.2,'🏡','Un village de Salazie, connu pour ses belles cases créoles.'],
 ['saint-gilles','Saint-Gilles-les-Bains',-21.0625,55.2285,1.2,'🐠','Une station balnéaire de la côte ouest, devant un lagon protégé par un récif de corail.'],
 ['saint-leu','Saint-Leu',-21.1667,55.2833,1.3,'🏄','Sur la côte ouest, Saint-Leu est connue pour sa célèbre vague de surf et ses anciennes salines.'],
 ['etang-sale','L\'Étang-Salé',-21.2667,55.3333,1.2,'🏝️','Sa plage est noire : le sable vient de la lave refroidie, brisée par la mer. Derrière, une forêt de filaos.'],
 ['saint-louis','Saint-Louis',-21.2866,55.4119,1.3,'🏭','La commune de l\'usine du Gol, la grande sucrerie de l\'île, entourée de champs de canne à sucre.'],
 ['saint-joseph','Saint-Joseph',-21.3833,55.6167,1.4,'💦','Le sud sauvage, au pied du volcan : la rivière Langevin y fait sa belle cascade.'],
 ['cap-mechant','Cap Méchant',-21.3706,55.7283,1.2,'🌊','Une falaise battue par les vagues, au sud-est. Les falaises sont aussi les maisons des oiseaux marins.'],
 ['saint-philippe','Saint-Philippe',-21.3586,55.7678,1.4,'🔥','Ici, des coulées de lave du volcan sont descendues jusqu\'à la mer, laissant des paysages tout noirs.'],
 ['sainte-rose','Sainte-Rose',-21.1289,55.7922,1.3,'⛪','En 1977, une coulée de lave s\'est arrêtée devant l\'église : on l\'appelle Notre-Dame-des-Laves.'],
 ['saint-andre','Saint-André',-20.9614,55.65,1.4,'🛕','Sur la côte est, entre champs de canne à sucre et temples tamouls aux couleurs vives.'],
 ['plaine-palmistes','La Plaine-des-Palmistes',-21.1333,55.6333,1.4,'🌲','Un plateau frais et très humide, près de la grande forêt de Bébour.'],
 ['le-tampon','Le Tampon',-21.2781,55.5173,1.5,'🌸','Une ville des hauts du sud, plus fraîche que la côte, connue pour ses fleurs et son géranium.'],
 ['plaine-cafres','La Plaine-des-Cafres',-21.203,55.574,1.4,'🐄','Un plateau d\'élevage entre le Tampon et le volcan : on y croise des vaches et on y respire un air frais.']
];
const SITES=SITES_DEF.map(d=>{const m=mondeXZ(d[2],d[3]);return {id:d[0],nom:d[1],x:m.x,z:m.z,px:m.px,py:m.py,r:d[4],icone:d[5],texte:d[6]};});
const POEMES={"fournaise": "Sous ses cendres rouges, l'île respire encore.", "neiges": "Au toit de l'île, le silence a des ailes de brume.", "mafate": "Mafate, creux de vert où les nuages viennent dormir.", "cilaos": "Entre ses montagnes, Cilaos garde la lumière au creux des mains.", "salazie": "Salazie pleure d'eau claire sur ses mille cascades.", "maido": "Du Maïdo, on regarde le jour se lever sur les nuages.", "saint-denis": "Saint-Denis s'étire au bord de la mer, comme un sourire de lumière.", "saint-paul": "À Saint-Paul, la baie a bu tous les soleils.", "saint-pierre": "Saint-Pierre sent le sel, la brise et les rires du soir.", "le-port": "Le Port ouvre ses bras aux bateaux qui rêvent d'ailleurs.", "saint-benoit": "À Saint-Benoît, la pluie chante ses plus longues chansons.", "gillot": "Là-bas, des ailes d'acier ; ici, les miennes, plus légères.", "hell-bourg": "Hell-Bourg dort sous les fleurs, dans ses cases d'autrefois.", "saint-gilles": "Le lagon de Saint-Gilles, un morceau de ciel tombé dans la mer.", "saint-leu": "À Saint-Leu, la vague écrit sans fin son nom sur le sable.", "etang-sale": "Sable noir et filaos : la plage joue de la musique avec le vent.", "saint-louis": "À Saint-Louis, la canne danse et le vent la berce.", "saint-joseph": "À Saint-Joseph, l'eau tombe en dentelle au pied du volcan.", "cap-mechant": "Cap Méchant gronde, mais ses falaises protègent les oiseaux.", "saint-philippe": "La lave a dessiné sur la mer des rivages de nuit.", "sainte-rose": "À Sainte-Rose, la lave s'est arrêtée pour prier.", "saint-andre": "Saint-André mêle les couleurs, les encens et la canne.", "plaine-palmistes": "Sur la Plaine, la brume pose ses doigts sur la forêt.", "le-tampon": "Au Tampon, l'air est frais et le parfum des fleurs monte.", "plaine-cafres": "Sur la plaine, les prés sont doux et le ciel plus grand."};
const V_PLONGEON=['Une éclaboussure, et la mer rend un éclat d\'argent.','Plonger, c\'est offrir ses ailes à l\'eau un instant.','La mer se referme, douce, sur le bruit des ailes.'];
const TIPS=[
 'Le papangue chasse surtout en volant bas au-dessus des milieux ouverts, puis fond sur sa proie les serres en avant.',
 'Le papangue mange surtout des rats, mais aussi des tangues, des petits oiseaux, des geckos, et il peut être charognard.',
 'Le papangue (busard de Maillard) est le seul rapace nicheur de La Réunion. Il est protégé et classé « en danger ».',
 'Le mâle est plus contrasté, noir et blanc. La femelle est brune et un peu plus grande.',
 'Il mesure 50 à 53 cm, avec une envergure de 110 à 150 cm : c\'est le plus grand oiseau de l\'île.',
 'Son nid est fait de petites branches et d\'herbes, au sol ou à faible hauteur. La femelle pond deux ou trois œufs.',
 'Ses pattes jaunes lui ont valu son nom créole de « pied jaune ». Les couples font des parades en vol, avec des cris.',
 'Les poisons contre les rats peuvent aussi l\'empoisonner, et les fils électriques sont un danger pour lui en vol.'
];

// ---------- État du jeu ----------
const start=mondeXZ(-21.0097,55.2708);
// Départ (11 déc. 2026) : de l'autre côté de l'île (côte est, au large de Sainte-Rose), le soleil dans le dos : le cap est l'opposé de la direction du soleil.
let startEst=mondeXZ(-21.05,55.93);
// le départ est juste au-dessus du rivage de la côte est : on avance depuis le large jusqu'à la première terre, puis un peu à l'intérieur
for(let lo=55.95;lo>55.5;lo-=.0015){const q=mondeXZ(-21.05,lo);if(land(q.x/KM+W/2,q.z/KM+H/2)>3){startEst=mondeXZ(-21.05,lo-.004);break;}}
const sol0=VOL.ciel(VOL.phase(0)).pos;
// Départ de nouveau à l'ouest (14 déc. 2026), au large de Saint-Paul, cap vers l'île comme avant.
const E=VOL.creer({x:start.x-3,z:start.z,y:.12,cap:Math.PI/2});
let sonT=0;const sonE={mer:0,foret:0,haut:0,alt:0},sonDir=new T.Vector3();let cielSon={intensiteSoleil:2};
let paused=true,fin=false,tipI=0,tipT=25,crySt=8;const stat={pris:0};
let pauseAvantCarte=true;const MC=creerMiniCarte({E,W,H,KM,couleurSol,solKm,SITES,onOuvre:()=>{pauseAvantCarte=paused;paused=true;},onFerme:()=>{paused=pauseAvantCarte;}});
const BAL=creerBalises({T,cam,solKm,E,lieux:SITES.concat((REL.bassins||[]).map(b=>({id:'bassin-'+b.id,nom:b.nom,icone:'💧',x:b.x,z:b.z,r:1})))});
const VUS=new Set(),MANGES=new Set();
try{(JSON.parse(localStorage.getItem('kwPailleV1')||'{}').d||[]).forEach(id=>{if(SITES.some(q=>q.id===id))E.decouvertes.push(id);});}catch(e){}
try{const sv=JSON.parse(localStorage.getItem('kwPailleV1')||'{}');E.meilleurCombo=sv.c||0;E.tourMeilleur=sv.t||0;E.baleineVue=!!sv.b;E.points=sv.p||0;E.poissons=sv.f||0;E.parades=sv.q||0;E.proies=sv.r||0;(sv.x||[]).forEach(i=>MANGES.add(i));(sv.o||[]).forEach(i=>VUS.add(i));}catch(e){}
const save=()=>{try{localStorage.setItem('kwPailleV1',JSON.stringify({d:E.decouvertes,c:E.meilleurCombo,p:E.points,f:E.poissons,q:E.parades||0,r:E.proies||0,x:[...MANGES],o:[...VUS],t:E.tourMeilleur||0,b:E.baleineVue?1:0}))}catch(e){}};
let vuCourant=false;
// Missions (8 déc. 2026) : 150 niveaux avec une question éducative chacun, et un album de fiches. ?missions=0 pour couper.
const MIS=creerMissions({E,SITES,bassins:REL.bassins||[],oiseaux:VOL.OISEAUX,vus:VUS,solKm,panel:(h,w)=>panel(h,w),card:(t,x,ms)=>card(t,x,ms),fxe:t=>fxe(t),pause:()=>paused,occupe:()=>!!(CH&&CH.actif),sauve:()=>save(),rel:REL,altM:(x,z)=>land(x/KM+W/2,z/KM+H/2)});

// ---------- Interface ----------
const css=`
#vz{position:fixed;inset:0;touch-action:none;z-index:5}
.vb{position:fixed;z-index:10;background:#0e2a36e6;color:#eef6ef;font:600 13px system-ui,sans-serif;border:1px solid #ffffff2e;border-radius:14px;padding:8px 10px;box-shadow:0 6px 18px #0005;pointer-events:none}
#vbars{left:calc(24px + env(safe-area-inset-left));top:calc(20px + env(safe-area-inset-top));width:150px}
#vbars div{display:flex;align-items:center;gap:6px;margin:3px 0}#vbars i{font-style:normal;width:18px}
#vbars span{flex:1;height:9px;border-radius:6px;background:#ffffff26;overflow:hidden}#vbars span b{display:block;height:100%;border-radius:6px}
#vinfo{right:calc(34px + env(safe-area-inset-right));top:calc(20px + env(safe-area-inset-top));text-align:right;line-height:1.35}
#vinfo small{opacity:.78;font-weight:500}
#vcomp{left:calc(28px + env(safe-area-inset-left));bottom:calc(36px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:10px;max-width:170px}
#vcomp svg{width:34px;height:34px;flex:none}#vcomp span{line-height:1.2;font-size:12px}
#vhint{left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom));max-width:calc(100vw - 300px);text-align:center;font-weight:500;display:none}
#vcard{left:50%;transform:translateX(-50%);width:min(92vw,430px);top:14px;line-height:1.4;font-weight:500;display:none;pointer-events:auto}
@media (min-aspect-ratio:1/1){#vcard{width:min(420px,calc(100vw - 470px))}}
@media (max-aspect-ratio:1/1){#vbars{width:128px}#vinfo{max-width:140px;font-size:12px}#vcar{top:calc(128px + env(safe-area-inset-top))}#vphoto{top:calc(128px + env(safe-area-inset-top))}#vcombo{top:calc(88px + env(safe-area-inset-top))}#vcard{top:calc(262px + env(safe-area-inset-top))}#vhint{bottom:calc(84px + env(safe-area-inset-bottom));max-width:calc(100vw - 230px)}}
#vcard h3{margin:0 0 3px;font-size:15px}
.vbtn{position:fixed;z-index:12;border:1px solid #ffffff38;background:#143a49e8;color:#eef6ef;border-radius:50%;font:700 12px system-ui,sans-serif;box-shadow:0 6px 18px #0006;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#vflap{right:calc(38px + env(safe-area-inset-right));bottom:calc(44px + env(safe-area-inset-bottom));width:84px;height:84px;font-size:30px;background:#2f8a6aee}
#vsur{right:calc(48px + env(safe-area-inset-right));bottom:calc(142px + env(safe-area-inset-bottom));width:64px;height:64px;font-size:24px;background:#2f6f8aee}
#vsur small{display:block;font-size:10px;font-weight:600}
#vsur.on{background:#4aa8c9}
#vflap small{display:block;font-size:11px;font-weight:600}
body.hum #vflap,body.hum #vsur,body.hum #vfond,body.hum #vpose,#vmis,#vphoto,#vcar{display:none!important}   /* boutons Objectif, Photo, Carnet et Se poser retirés à la demande de KWélafé (10 déc. 2026) */
#vpose{display:none!important}   /* bouton « Se poser » retiré à la demande de KWélafé (10 déc. 2026) */
#vhum{left:calc(24px + env(safe-area-inset-left));bottom:calc(132px + env(safe-area-inset-bottom));width:64px;height:64px;font-size:24px;background:#b0463aee}
#vhum small{display:block;font-size:10px;font-weight:600}
#vpose{right:calc(48px + env(safe-area-inset-right));bottom:calc(146px + env(safe-area-inset-bottom));width:64px;height:64px;font-size:22px;background:#8a6a3aee;display:none}
#vpose small{display:block;font-size:10px;font-weight:600}
#vflap.on{background:#49c797}
#vfond{right:calc(136px + env(safe-area-inset-right));bottom:calc(52px + env(safe-area-inset-bottom));width:72px;height:72px;font-size:26px;background:#8a3a2aee;opacity:.55}
#vfond small{display:block;font-size:10px;font-weight:600}
@media (max-aspect-ratio:1/1){#vfond{right:calc(126px + env(safe-area-inset-right));bottom:calc(150px + env(safe-area-inset-bottom))}#vhint{max-width:180px}}
#vfond.pret{opacity:1;background:#c2491fee;box-shadow:0 0 0 4px #ffd24a99,0 6px 18px #0006}

#vcar{right:calc(38px + env(safe-area-inset-right));top:calc(96px + env(safe-area-inset-top));width:56px;height:56px;font-size:22px;border-radius:14px}
#vcar small{display:block;font-size:10px;font-weight:600}
#vphoto{right:calc(104px + env(safe-area-inset-right));top:calc(96px + env(safe-area-inset-top));width:56px;height:56px;font-size:22px;border-radius:14px}
@media (max-aspect-ratio:1/1){#vcar,#vphoto{top:calc(128px + env(safe-area-inset-top))}}
#vpause{left:calc(24px + env(safe-area-inset-left));top:calc(218px + env(safe-area-inset-top));width:56px;height:56px;font-size:22px;border-radius:14px}
#vpause small{display:block;font-size:10px;font-weight:600}
#vphoto small{display:block;font-size:10px;font-weight:600}
#vflash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:30;transition:opacity .35s}
.alb{display:grid;grid-template-columns:1fr 1fr;gap:8px}.alb figure{margin:0}.alb img{width:100%;border-radius:8px;display:block}.alb figcaption{font-size:11px;opacity:.85;margin-top:2px}
#vpan select{font:600 14px system-ui;padding:6px;border-radius:8px}
#vcombo{left:calc(24px + env(safe-area-inset-left));top:calc(86px + env(safe-area-inset-top));display:none;font-size:15px;background:#8a4a10e6}
#vcombo b{font-size:19px}
#vcour{left:calc(24px + env(safe-area-inset-left));top:calc(128px + env(safe-area-inset-top));max-width:178px;font-size:12px;display:none;background:#1f6e5ce6}
@media (max-aspect-ratio:1/1){#vcour{max-width:236px;font-size:13px}}
#vvers{position:fixed;z-index:9;left:50%;top:36%;transform:translate(-50%,-50%);width:min(70vw,500px);text-align:center;pointer-events:none;font:italic 500 20px/1.35 Georgia,'Times New Roman',serif;color:#fffaf0;text-shadow:0 2px 12px #000a,0 0 22px #ffcf7a99;letter-spacing:.3px;opacity:0;transition:opacity 1.6s ease}
#vvers.on{opacity:1}
@media (max-aspect-ratio:1/1){#vvers{top:68%;font-size:19px;width:82vw}}
#vpar{left:calc(24px + env(safe-area-inset-left));top:calc(176px + env(safe-area-inset-top));max-width:178px;display:none;background:#7a3b6ae6;font-size:12px}
#vpar i{display:block;height:7px;border-radius:5px;background:#ffffff30;margin-top:5px;overflow:hidden}#vpar i b{display:block;height:100%;width:0;background:#ffd1ee;border-radius:5px}
@media (max-aspect-ratio:1/1){#vpar{max-width:236px;font-size:13px}}
.poeme{font:italic 500 15px/1.35 Georgia,serif;color:#ffe9b8;margin:6px 0 2px}
#vjoy{position:fixed;z-index:6;width:90px;height:90px;border:2px solid #ffffff66;border-radius:50%;display:none;pointer-events:none;transform:translate(-50%,-50%)}
#vjoy i{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;background:#ffffffaa}
#vpan .vp{box-sizing:border-box;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,440px);max-height:82vh;overflow:auto;padding:16px;border-radius:18px;background:#102b36f6;border:1px solid #ffffff33;box-shadow:0 18px 50px #000a;color:#eef6ef;font:500 14px/1.4 system-ui,sans-serif;z-index:30}
#vpan h2{margin:0 0 6px;font-size:19px}#vpan p{margin:6px 0}#vpan button{font:700 14px system-ui;border:0;border-radius:12px;padding:10px 16px;background:#2f8a6a;color:#fff;margin-top:8px}
#vpan .row{padding:6px 0;border-bottom:1px solid #ffffff18}#vpan .row small{opacity:.8}.lock{opacity:.6}
`;
document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
document.body.insertAdjacentHTML('beforeend',`
<div id="vz" class="zone-interactive"></div><div id="vjoy"><i></i></div>
<div id="vbars" class="vb"><div><i>🍖</i><span><b id="vb0" style="background:#f2b01e"></b></span></div><div><i>💨</i><span><b id="vb1" style="background:#5fd0c4"></b></span></div></div>
<div id="vinfo" class="vb"><span id="vdec">0 / ${SITES.length}</span><br><small id="valt"></small><br><small id="vmet"></small></div>
<div id="vcomp" class="vb"><svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="16" fill="#ffffff22"/><g id="vari"><path d="M17 3 L24 22 L17 18 L10 22Z" fill="#f2b01e"/></g></svg><span id="vcn">…</span></div>
<div id="vvers"></div><div id="vpar" class="vb"></div><div id="vcombo" class="vb"></div><div id="vcour" class="vb">🌬️ Courant ascendant : plane, l'air te porte</div><div id="vhint" class="vb"></div><div id="vcard" class="vb"></div>
<button id="vcar" class="vbtn zone-interactive"><span>📖</span><small>Carnet</small></button>
<button id="vpause" class="vbtn zone-interactive"><span>⏸️</span><small>Pause</small></button><button id="vphoto" class="vbtn zone-interactive"><span>📷</span><small>Photo</small></button><div id="vflash"></div>
<button id="vsur" class="vbtn zone-interactive"><span>🪶</span><small>Sur place</small></button>
<button id="vflap" class="vbtn zone-interactive"><span>🪽</span><small>Battre</small></button>
<button id="vfond" class="vbtn zone-interactive"><span>🦅</span><small>Fondre</small></button>
<button id="vpose" class="vbtn zone-interactive"><span>🦶</span><small>Se poser</small></button>
<button id="vhum" class="vbtn zone-interactive"><span>🚶</span><small>Humain</small></button>
<div id="vpan"></div>`);
const $=id=>document.getElementById(id);
function panel(html,wire){$('vpan').innerHTML=html?`<div class="vp">${html}</div>`:'';paused=!!html;if(html&&wire)wire($('vpan'));}
let cardT=0;function card(t,x,ms=7000){const e=$('vcard');e.innerHTML=`<h3>${t}</h3>${x}`;e.style.display='block';clearTimeout(cardT);cardT=setTimeout(()=>e.style.display='none',ms);}
$('vcard').onclick=()=>{$('vcard').style.display='none';};
let FX=null;const fxe=(t)=>{try{FX&&FX.ev(t)}catch(e){}},fxs=(n,v)=>{try{FX&&FX.son(n,v)}catch(e){}};
import('./lib/kwworld-marcheur/kwfx-lien.js').then(m=>m.lierKwFX({})).then(l=>{FX=l;}).catch(e=>console.error('KwFX',e));

// ---------- L'oiseau : phaéton à bec jaune ----------
const mat=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,flatShading:true},o));
const mBlanc=mat('#f7f7f2'),mNoir=mat('#16181b'),mBec=mat('#f2b01e',{roughness:.6});
const box=(w,h,d,m,x=0,y=0,z=0)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);return q;};
// Modèle d'après les fiches Faune-Réunion et Biotope : plumage blanc, virgule noire de la base du bec derrière l'œil, large bande noire en travers de l'aile jusqu'aux scapulaires, bout d'aile noir, queue blanche et deux longues plumes centrales, bec jaune orangé, envergure d'environ 90 à 95 cm
const mBecO=mat('#f4a916',{roughness:.55});
// Le papangue (modelé dans Blender, plumes et ailes animées) remplace l'ancien oiseau ; `?oiseau=paille` rend l'ancien modèle.
const ANCIEN=new URLSearchParams(location.search).get('oiseau')==='paille';
const mkOiseau=(femelle)=>ANCIEN?creerOiseauReel(VOL.OISEAU):creerPapangue(VOL.OISEAU,{femelle});
const O1=mkOiseau(),bird=O1.bird,corps=O1.corps,aileG=O1.aileG,aileD=O1.aileD;
const REEL=false,KO=1; // l'oiseau et la caméra gardent la taille de vol ; la taille réelle ne sert qu'à pied (echelleHumain)
bird.scale.setScalar(REEL?1.5:2);s.add(bird);
let posed=false;
const O2=ANCIEN?creerOiseauReel(VOL.OISEAU):creerPapangue(VOL.OISEAU,{femelle:true});O2.bird.scale.setScalar(REEL?1.5:2);O2.bird.visible=false;s.add(O2.bird);
function glowTex(c0,c1){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,c0);gr.addColorStop(.35,c1);gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(cv);return t;}
const soleilGlow=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,250,225,1)','rgba(255,214,150,.55)'),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.0}));soleilGlow.renderOrder=-1;soleilGlow.frustumCulled=false;s.add(soleilGlow);
// Rayons du soleil (7 déc. 2026) : gerbe de rayons qui rayonne du disque solaire, visible quand on regarde vers le soleil (aube, crépuscule, cirques), qui tourne très lentement.
function rayonsTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);
 for(let i=0;i<46;i++){const a=i/46*6.2832+((i*7919)%97)/97*.12,l=70+((i*131)%53)/53*58,w=.012+((i*17)%11)/11*.035;const gr=g.createRadialGradient(0,0,6,0,0,l);gr.addColorStop(0,'rgba(255,236,190,.55)');gr.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a-w)*l,Math.sin(a-w)*l);g.lineTo(Math.cos(a+w)*l,Math.sin(a+w)*l);g.closePath();g.fill();}
 const t=new T.CanvasTexture(c);return t;}
const soleilRayons=new T.Sprite(new T.SpriteMaterial({map:rayonsTex(),transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,fog:false,opacity:0}));soleilRayons.renderOrder=-1;soleilRayons.frustumCulled=false;s.add(soleilRayons);

const balise=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,235,250,1)','rgba(255,160,220,.55)'),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.85}));balise.visible=false;balise.frustumCulled=false;s.add(balise);
// lueurs douces qui flottent autour de l'oiseau, comme des graines de lumière
const NLU=64,lueurs=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:0xffe7a8,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,fog:false}),NLU);lueurs.frustumCulled=false;lueurs.visible=false;
const LU=[];for(let i=0;i<NLU;i++)LU.push({x:(Math.random()-.5)*.18,y:(Math.random()-.4)*.06,z:(Math.random()-.5)*.18,v:.0012+Math.random()*.003,r:.0007+Math.random()*.0016,ph:Math.random()*6.28});
const D2=new T.Object3D();
function majLueurs(t,dt,dore){if(!lueurs.visible)return;lueurs.material.opacity=.32+.38*dore;lueurs.material.color.setHex(dore>.5?0xffd68a:0xfff2c8);
 LU.forEach((l,i)=>{l.y+=l.v*dt;l.x+=Math.sin(t*.4+l.ph)*.0014*dt*60*.05;l.z+=Math.cos(t*.33+l.ph)*.0014*dt*60*.05;
  if(l.y>.045)l.y=-.045;
  D2.position.set(E.x+l.x,E.y+l.y,E.z+l.z);D2.scale.setScalar(l.r*(.75+.25*Math.sin(t*1.6+l.ph)));D2.updateMatrix();lueurs.setMatrixAt(i,D2.matrix);});
 // celles qui restent loin derrière l'oiseau reviennent devant lui
 LU.forEach(l=>{if(Math.abs(l.x)>.09)l.x=-Math.sign(l.x)*.085;if(Math.abs(l.z)>.09)l.z=-Math.sign(l.z)*.085;});
 lueurs.instanceMatrix.needsUpdate=true;}
let versT=0,versMin=0,versCle='';
function vers(txt,ms=6500,force=false){const now=performance.now();if(!force&&now<versMin)return;versMin=now+ms+9000;const e=$('vvers');e.textContent=txt;e.classList.add('on');clearTimeout(versT);versT=setTimeout(()=>e.classList.remove('on'),ms);}
const tmpV=new T.Vector3();let vuAube=false,vuSoir=false,P=null,parT=55+Math.random()*30;
const DOME=creerCiel({scene:s,small});const FOGDORE=new T.Color(0xcfe0cc);
// Brouillard des hauteurs (7 déc. 2026) : plus l'île s'élève sous l'oiseau (cirques, pitons, plaine des Cafres), plus la brume est présente ; bancs qui dérivent lentement.
const FOGHAUT=new T.Color(0xdde6ea);let brumeH=0;
function brumeHauteur(t){const g=Math.max(0,solKm(E.x,E.z)),k=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
 const banc=.78+.22*Math.sin(t*.07+E.x*1.3)*Math.sin(t*.043+E.z*1.1),h=k(g,.6,2.3)*banc,cible=Math.min(1,h*.95+k(cam.position.y,1.4,3.2)*.18);
 brumeH+=(cible-brumeH)*.03;const b=brumeH;if(b>.005){s.fog.far=Math.max(5,s.fog.far*(1-.5*b));s.fog.near=Math.max(.9,s.fog.near*(1-.55*b));s.fog.color.lerp(FOGHAUT,.35*b);}}
 // la brume prend la teinte dorée de l'horizon : plus d'arbres bleutés devant un ciel beige


// ---------- faisceaux de soleil dans les cirques (Mafate, Cilaos, Salazie) : fûts de lumière obliques, visibles de jour, plus nets dans la brume ----------
// Étalonnage des couleurs : deux voiles en mélange « lumière douce » (ombres vers le bleu-vert, lumières vers le chaud), plus chaud à l'aube et au crépuscule, froid la nuit, léger vignettage
const GRAD=(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;mix-blend-mode:soft-light;opacity:.55';
 const v=document.createElement('div');v.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(8,20,30,.28) 100%)';
 document.body.appendChild(d);document.body.appendChild(v);let der='';
 function maj(p,c){const w=Math.pow(Math.min(1,Math.abs(p-.5)*2),1.6),N=NUIT.N,r=Math.round(255*(1-N)+70*N),g=Math.round((205-45*w)*(1-N)+110*N),b=Math.round((150-70*w)*(1-N)+230*N);
  const top='rgba(40,125,150,'+(.5*(1-N)+.3*N).toFixed(2)+')',bot='rgba('+r+','+g+','+b+',.75)',k=top+bot;if(k===der)return;der=k;d.style.background='linear-gradient(to bottom,'+top+' 0%,rgba(128,128,128,0) 45%,'+bot+' 100%)';}
 return{maj,div:d,vig:v};})();
const FAISC=(()=>{const cv=document.createElement('canvas');cv.width=64;cv.height=256;const g=cv.getContext('2d'),im=g.createImageData(64,256);
 for(let y=0;y<256;y++)for(let x=0;x<64;x++){const u=(x-31.5)/32,v=y/255,a=Math.exp(-u*u*3.2)*Math.sin(Math.PI*Math.pow(v,.8))*(.55+.45*Math.sin(v*9+u*3));const i=(y*64+x)*4;im.data[i]=255;im.data[i+1]=236;im.data[i+2]=178;im.data[i+3]=Math.max(0,Math.min(255,a*255));}
 g.putImageData(im,0,0);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
 const noms=[['mafate',-21.07,55.42,2.6],['cilaos',-21.135,55.472,2.2],['salazie',-21.03,55.54,2.4]],N=small?4:7,groupes=[];
 noms.forEach((c,ci)=>{const m=mondeXZ(c[1],c[2]),gr=new T.Group();gr.visible=false;
  for(let k=0;k<N;k++){const a=(k*2.399+ci)%6.283,r=c[3]*(.15+.8*((k*.61+ci*.3)%1)),x=m.x+Math.cos(a)*r,z=m.z+Math.sin(a)*r,h=1.3+.9*((k*.37+ci*.2)%1),w=.22+.3*((k*.53+ci*.1)%1);
   const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide,opacity:0});
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.userData={x,z,h,ph:k*1.7+ci,w};mesh.renderOrder=3;gr.add(mesh);
   const m2=mesh.clone();m2.material=mat;m2.rotation.set(0,0,0);m2.userData={cross:1};mesh.add(m2);m2.rotation.y=Math.PI/2;}
  s.add(gr);groupes.push({gr,m,rayon:c[3]});});
 const up=new T.Vector3(0,1,0),dir=new T.Vector3(),qq=new T.Quaternion();
 return {maj(t,c){const n=Math.hypot(c.pos[0],c.pos[1],c.pos[2]);dir.set(c.pos[0]/n,c.pos[1]/n,c.pos[2]/n);qq.setFromUnitVectors(up,dir);
   const elev=Math.max(0,Math.min(1,(dir.y-.08)/.3)),clair=(1-Math.min(1,METEO.ST.cur.sombre*1.4))*(1-Math.min(1,METEO.ST.cur.pluie*.7));
   groupes.forEach(G=>{const d=Math.hypot(E.x-G.m.x,E.z-G.m.z),prox=Math.max(0,Math.min(1,1-(d-G.rayon*1.2)/7));G.gr.visible=prox>.02&&elev>.02;if(!G.gr.visible)return;
    const base=prox*elev*clair*(.28+.5*brumeH+.2*(c.dore||0));
    G.gr.children.forEach(mesh=>{const u=mesh.userData,g=Math.max(0,solKm(u.x,u.z)),L=u.h;mesh.quaternion.copy(qq);mesh.position.set(u.x+dir.x*L*.5,g+dir.y*L*.5,u.z+dir.z*L*.5);
     const o=base*(.6+.4*Math.sin(t*.35+u.ph));mesh.material.opacity=Math.min(.55,o);});});}};})();

// ---------- mer de nuages : nappe vers 1 500 à 2 000 m, d'où sortent les pitons (plus épaisse le matin, sur l'intérieur de l'île) ----------
const NUAG=(()=>{const NX=small?128:192,NY=Math.round(NX*H/W),MAXH=4.6,hh=new Float32Array(NX*NY),data=new Uint8Array(NX*NY*4);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)hh[j*NX+i]=Math.max(0,solKm((i/(NX-1)-.5)*W*KM,(j/(NY-1)-.5)*H*KM));
 const fl=new Float32Array(NX*NY),tmp=new Float32Array(NX*NY),R=small?5:7;
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){let a=0,n=0;for(let k=-R;k<=R;k++){const ii=Math.max(0,Math.min(NX-1,i+k));a+=hh[j*NX+ii];n++;}tmp[j*NX+i]=a/n;}
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){let a=0,n=0;for(let k=-R;k<=R;k++){const jj=Math.max(0,Math.min(NY-1,j+k));a+=tmp[jj*NX+i];n++;}fl[j*NX+i]=a/n;}
 for(let q=0;q<NX*NY;q++){data[q*4]=Math.min(255,hh[q]/MAXH*255);data[q*4+1]=Math.min(255,fl[q]/MAXH*255);data[q*4+2]=0;data[q*4+3]=255;}
 const tex=new T.DataTexture(data,NX,NY,T.RGBAFormat);tex.magFilter=tex.minFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;
 const NIV=2.35,couches=small?[-.06,.14]:[-.1,.04,.2],U={uT:{value:0},uH:{value:tex},uExt:{value:new T.Vector2(W*KM,H*KM)},uCover:{value:.7},uCol:{value:new T.Color(0xf4f6f8)},uSun:{value:new T.Color(0xfff2d8)},uSunD:{value:new T.Vector2(.6,.4)},uLight:{value:1},uCam:{value:new T.Vector2()},uMax:{value:MAXH}};
 const mats=[],meshes=[];
 const vs='varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}';
 const fs=`precision highp float;varying vec2 vP;uniform sampler2D uH;uniform vec2 uExt,uSunD,uCam;uniform float uT,uCover,uLight,uMax,uLvl,uOpa;uniform vec2 uOff;uniform vec3 uCol,uSun;
 float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){return vn(p)*.55+vn(p*2.03+7.1)*.3+vn(p*4.1+13.7)*.15;}
 void main(){vec2 uv=vP/uExt+.5;vec4 hd=texture2D(uH,uv);float g=hd.r*uMax,bl=hd.g*uMax;
  float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vec2 p=vP*.42+vec2(uT*.012,uT*.007)+uOff;float n=fb(p);float n2=fb(p+uSunD*.22);
  float infl=smoothstep(.25,1.5,bl);float v=n*.62+infl*.55-(1.-uCover)*.5+(inside>.5?0.:-.25);
  float a=smoothstep(.34,.58,v);
  float ed=smoothstep(.0,.5,uLvl-g);
  float dc=length(vP-uCam);a*=ed*(1.-smoothstep(14.,26.,dc))*smoothstep(.0,.25,dc);
  float lit=clamp(.6+(n-n2)*5.+(n-.5)*.9,.0,1.);
  vec3 col=mix(vec3(.68,.74,.84)*uCol,vec3(1.04,1.03,1.)*uCol+uSun*.22,lit)*uLight;
  gl_FragColor=vec4(col,a*uOpa);}`;
 couches.forEach((dy,k)=>{const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,uniforms:Object.assign({},U,{uLvl:{value:NIV+dy},uOff:{value:new T.Vector2(k*37.1,k*11.7)},uOpa:{value:k===couches.length-1?.97:.85}})});
  const g=new T.PlaneGeometry(60,60,1,1);g.rotateX(-Math.PI/2);const me=new T.Mesh(g,m);me.position.y=NIV+dy;me.frustumCulled=false;me.renderOrder=2+k;s.add(me);mats.push(m);meshes.push(me);});
 const pal=new T.Color(),blanc=new T.Color(0xffffff);let dans=0;
 return {NIV,mats,meshes,get dans(){return dans;},maj(t,c){
  const m=METEO.ST.cur,phase=Math.max(0,Math.min(1,(c.dore||0))),couvert=Math.max(.2,Math.min(1,.62+.28*(m.nuages||0)+.18*phase-.6*(m.brume||0))); // par temps de brume, les nuages collés au sol ne doivent pas cacher la terre
  pal.setHex(c.brume).lerp(blanc,.93);const nuit=Math.max(.18,Math.min(1.05,(c.intensiteSoleil||0)*.55+(c.intensiteCiel||0)*.55));
  meshes.forEach((me,k)=>{me.position.x=cam.position.x;me.position.z=cam.position.z;const u=mats[k].uniforms;u.uOpa.value=(k===mats.length-1?.97:.85)*(1-.8*Math.min(1,m.brume||0));u.uT.value=t;u.uCover.value=couvert;u.uCol.value.copy(pal);u.uSun.value.setHex(c.soleil);u.uSunD.value.set(c.pos[0],c.pos[2]).normalize();u.uLight.value=nuit;u.uCam.value.set(cam.position.x,cam.position.z);});
  // dans la nappe : tout devient blanc et doux
  const dy=Math.abs(cam.position.y-NIV-.05),x=cam.position.x,z=cam.position.z,uvx=x/(W*KM)+.5,uvz=z/(H*KM)+.5;
  let infl=0;if(uvx>0&&uvx<1&&uvz>0&&uvz<1){const ix=Math.min(NX-1,Math.floor(uvx*NX)),iy=Math.min(NY-1,Math.floor(uvz*NY));infl=Math.max(0,Math.min(1,(fl[iy*NX+ix]-.25)/1.25));}
  const tgt=(1-Math.max(0,Math.min(1,(dy-.05)/.4)))*infl*couvert;dans+=(tgt-dans)*.05;
  if(dans>.01){s.fog.far=Math.max(2,s.fog.far*(1-.62*dans));s.fog.near=Math.max(.3,s.fog.near*(1-.8*dans));s.fog.color.lerp(pal,.8*dans);}}};})();

// ---------- nuit : étoiles, lune, lueur du volcan, lumières des villages (si la carte en a) ----------
const NUIT=(()=>{const k01=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);},cA=new T.Color(),cB=new T.Color();
 const mix=(h,n,f)=>cA.setHex(h).lerp(cB.setHex(n),f).getHex();
 const R=12.2,NE=small?700:1300,pos=new Float32Array(NE*3),col=new Float32Array(NE*3);let g0=7;const r=()=>{g0=(g0*16807)%2147483647;return g0/2147483647;};
 for(let i=0;i<NE;i++){const y=.1+r()*.9,a=r()*6.2832,q=Math.sqrt(1-y*y);pos[i*3]=Math.cos(a)*q*R;pos[i*3+1]=y*R;pos[i*3+2]=Math.sin(a)*q*R;const b=.35+.65*r()*r(),tp=r();col[i*3]=b*(.8+.2*tp);col[i*3+1]=b*(.88+.1*tp);col[i*3+2]=b;}
 const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(pos,3));ge.setAttribute('color',new T.BufferAttribute(col,3));
 const etoiles=new T.Points(ge,new T.PointsMaterial({size:small?2.2:1.7,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false,opacity:0}));etoiles.frustumCulled=false;etoiles.renderOrder=-1;etoiles.visible=false;s.add(etoiles);
 const lc=document.createElement('canvas');lc.width=lc.height=128;{const g=lc.getContext('2d'),gr=g.createRadialGradient(64,64,6,64,64,64);gr.addColorStop(0,'rgba(235,242,255,.55)');gr.addColorStop(.3,'rgba(190,210,255,.18)');gr.addColorStop(1,'rgba(150,180,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);g.fillStyle='#f4f7ff';g.beginPath();g.arc(64,64,17,0,7);g.fill();g.fillStyle='rgba(170,185,210,.35)';[[58,58,5],[70,66,4],[62,72,3]].forEach(([x,y,rr])=>{g.beginPath();g.arc(x,y,rr,0,7);g.fill();});}
 const lune=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(lc),transparent:true,depthWrite:false,fog:false,toneMapped:false,opacity:0}));lune.scale.setScalar(2.6);lune.renderOrder=0;lune.visible=false;s.add(lune);
 const MD=new T.Vector3(-.35,.62,.7).normalize();
 // volcan : lueur orangée au sommet + quelques braises qui montent
 const fo=mondeXZ(-21.2445,55.7083);const gc=document.createElement('canvas');gc.width=gc.height=128;{const g=gc.getContext('2d'),gr=g.createRadialGradient(64,64,2,64,64,64);gr.addColorStop(0,'rgba(255,230,160,1)');gr.addColorStop(.25,'rgba(255,130,40,.65)');gr.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}
 const gtex=new T.CanvasTexture(gc),fy=()=>Math.max(0,solKm(fo.x,fo.z));
 const lueur=new T.Sprite(new T.SpriteMaterial({map:gtex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false,opacity:0}));lueur.position.set(fo.x,fy()+.05,fo.z);lueur.renderOrder=5;lueur.visible=false;s.add(lueur);
 const NB=small?14:26,bp=new Float32Array(NB*3),bc=new Float32Array(NB*3),bph=new Float32Array(NB),bsd=new Float32Array(NB*2);for(let i=0;i<NB;i++){bph[i]=r();bsd[i*2]=r()-.5;bsd[i*2+1]=r()-.5;}
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(bp,3));bg.setAttribute('color',new T.BufferAttribute(bc,3));
 const braises=new T.Points(bg,new T.PointsMaterial({size:small?3:2.4,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));braises.frustumCulled=false;braises.renderOrder=5;braises.visible=false;s.add(braises);
 // lumières des villages : seulement si la carte a des villages (l'île d'avant la colonisation n'en a pas) ou avec ?villages=1
 const VILLES=/[?&]villages=1\b/.test(location.search),lum=[];let villes=null;
 if(VILLES){const P=[],C=[];SITES.forEach(q=>{const tl=(VIV.VILLAGES&&VIV.VILLAGES.TAILLE&&VIV.VILLAGES.TAILLE[q.id])||0;if(tl<=0||solKm(q.x,q.z)<=.0005)return;const n=Math.round(Math.min(46,tl)*(small?1:1.6));for(let i=0;i<n;i++){const a=r()*6.2832,rr=.015+Math.sqrt(r())*(.04+tl*.0022),x=q.x+Math.cos(a)*rr,z=q.z+Math.sin(a)*rr,h=solKm(x,z);if(h<=.0005)continue;P.push(x,h+.0013,z);const w=.7+.3*r();C.push(1*w,.82*w,.45*w);}});
  const vg=new T.BufferGeometry();vg.setAttribute('position',new T.Float32BufferAttribute(P,3));vg.setAttribute('color',new T.Float32BufferAttribute(C,3));
  villes=new T.Points(vg,new T.PointsMaterial({size:small?3:2.4,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false,opacity:0}));villes.frustumCulled=false;villes.renderOrder=4;villes.visible=false;s.add(villes);}
 let N=0;
 return {get N(){return N;},
  // assombrit le ciel du cœur quand la phase approche du soir : la nuit tombe, la lune se lève
  appliquer(c0,ph){const c=Object.assign({},c0);N=k01(ph,.8,.97);if(N<=.002)return c;const m=N;
   c.fond=mix(c.fond,0x081027,m);c.brume=mix(c.brume,0x16223f,m*.95);c.zenith=mix(c.zenith||c.fond,0x040818,m);c.soleil=mix(c.soleil,0xa9bcff,m);
   c.intensiteSoleil=c.intensiteSoleil*(1-m)+.4*m;c.intensiteCiel=c.intensiteCiel*(1-.7*m)+.12*m;c.dore=(c.dore||0)*(1-m);
   const n=Math.hypot(c.pos[0],c.pos[1],c.pos[2])||1;c.pos=[c.pos[0]*(1-m)+MD.x*n*m,c.pos[1]*(1-m)+MD.y*n*m,c.pos[2]*(1-m)+MD.z*n*m];return c;},
  maj(t,c){const n=N;etoiles.visible=lune.visible=n>.02;const clair=1-Math.min(1,METEO.ST.cur.sombre*1.2)*.8;
   if(etoiles.visible){etoiles.position.copy(cam.position);etoiles.material.opacity=Math.min(1,k01(n,.35,.9)*clair);lune.position.copy(cam.position).addScaledVector(MD,R*.96);lune.material.opacity=Math.min(1,k01(n,.2,.8)*clair);}
   soleilGlow.material.opacity*=(1-n);soleilRayons.material.opacity*=(1-n);
   const dv=Math.hypot(cam.position.x-fo.x,cam.position.z-fo.z),vis=n>.03;lueur.visible=braises.visible=vis;
   if(vis){const pul=.75+.25*Math.sin(t*2.3)*Math.sin(t*.7+1);lueur.material.opacity=Math.min(1,k01(n,.1,.7)*pul*(.55+.45*k01(dv,0,3)));lueur.scale.setScalar(.35+.25*pul+.05*dv);
    for(let i=0;i<NB;i++){let f=bph[i]+(.012+.006*(i%3))*Math.sqrt(t*0+1)*.6;f=(bph[i]+t*(.09+.03*(i%4)))%1;const hh=.01+.09*f;bp[i*3]=fo.x+bsd[i*2]*.05*(1+f*2)+Math.sin(t*1.4+i)*.004;bp[i*3+1]=fy()+.02+hh;bp[i*3+2]=fo.z+bsd[i*2+1]*.05*(1+f*2);const a=Math.sin(Math.PI*f)*k01(n,.1,.7);bc[i*3]=a;bc[i*3+1]=a*.45;bc[i*3+2]=a*.1;}
    bg.attributes.position.needsUpdate=bg.attributes.color.needsUpdate=true;}
   if(villes){villes.visible=n>.05;villes.material.opacity=k01(n,.1,.7)*(.8+.2*Math.sin(t*3.1));}}};})();

// La lumière dorée est pour l'aube et le soir (22 déc. 2026) : KwFX Vol la donne à l'envers (1 à midi, 0 à l'aube). Corrigé ici, le module partagé avec Paille-en-queue n'est pas modifié.
function cielPei(p){const c=VOL.ciel(p);if(host.paysages)c.dore=Math.pow(Math.min(1,Math.abs(p-.5)*2),1.5);return c;}
function majCiel(t){const p=VOL.phase(E.temps||0);METEO.maj(t,VIVA.saison);const c=NUIT.appliquer(METEO.teinter(cielPei(p)),p);DOME.cov((.3+.6*METEO.ST.cur.nuages)*(1-.55*NUIT.N)+.16*Math.max(0,c.dore||0));DOME.maj(c,cam,performance.now()/1000);
 s.background.setHex(c.fond);host.oceanUniforms.uSky.value.setHex(c.brume);s.fog.color.setHex(c.brume).lerp(FOGDORE,Math.min(.25,(c.dore||0)*.25)*(1-Math.min(1,METEO.ST.cur.sombre*1.5)));host.hemi.intensity=c.intensiteCiel;host.sun.color.setHex(c.soleil);host.sun.intensity=c.intensiteSoleil;host.sun.position.set(c.pos[0],c.pos[1],c.pos[2]);
 const d=Math.min(60,(cam.far||80)*.8),n=Math.hypot(c.pos[0],c.pos[1],c.pos[2]);soleilGlow.position.set(cam.position.x+c.pos[0]/n*d,cam.position.y+c.pos[1]/n*d,cam.position.z+c.pos[2]/n*d);soleilGlow.scale.setScalar(d*.42);soleilGlow.material.opacity=.35+.5*c.dore;
 {const dir=new T.Vector3();cam.getWorldDirection(dir);const al=dir.x*c.pos[0]/n+dir.y*c.pos[1]/n+dir.z*c.pos[2]/n,vis=Math.max(0,(al-.35)/.65),vu=(1-Math.min(1,METEO.ST.cur.sombre*1.4))*(1-Math.min(1,METEO.ST.cur.pluie*.8));
  soleilRayons.position.copy(soleilGlow.position);soleilRayons.scale.setScalar(d*1.7);soleilRayons.material.rotation=t*.012;soleilRayons.material.opacity=Math.min(.75,vis*vis*(.35+.65*c.dore)*vu*.9);}
 FAISC.maj(t,c);AMB.chaud(c);NUIT.maj(t,c);host.oceanUniforms.uNuit.value=NUIT.N*.92;if(host.paysSol)host.paysSol.regler({nuit:NUIT.N});host.r.toneMappingExposure=1.12*(1-.62*NUIT.N);REL.arc(c.pos,(1-Math.min(1,NUIT.N*1.6))*(1-Math.min(1,METEO.ST.cur.sombre*1.4))*(1-Math.min(1,METEO.ST.cur.pluie*.6)));GRAD.maj(p,c);cielSon=c;return c;}

// ---------- Décor du jeu : repères, bancs de poissons, nuages ----------
const SITE_MESH=SITES.map(q=>{const h=1.5,g=new T.CylinderGeometry(.04,.07,h,10,1,true);g.translate(0,h/2,0);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffc83a,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide,fog:false}));
 const base=Math.max(0,solKm(q.x,q.z));m.position.set(q.x,base,q.z);m.frustumCulled=false;s.add(m);return m;});
const rng=(()=>{let a=974;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();
const BANCS=[];const PECHE=/[?&]peche=1\b/.test(location.search); // un papangue ne pêche pas : les bancs ne servent qu'au décor vivant (?peche=1 rend la pêche)
{const smp=(px,py)=>kwGeoGround(Math.max(1,Math.min(W-2,px)),Math.max(1,Math.min(H-2,py)));
 const isSea=(px,py)=>smp(px,py)<=.0001;let n=0,essais=0;
 while(BANCS.length<70&&essais++<20000){const px=40+rng()*(W-80),py=40+rng()*(H-80);if(!isSea(px,py))continue;
  const near=[[16,0],[-16,0],[0,16],[0,-16],[28,0],[-28,0],[0,28],[0,-28]].some(([a,b])=>!isSea(px+a,py+b));if(!near)continue;
  BANCS.push({x:(px-W/2)*KM,z:(py-H/2)*KM,pris:false,retour:0});}}
const ringG=new T.RingGeometry(.007,.012,24);ringG.rotateX(-Math.PI/2);
const rings=new T.InstancedMesh(ringG,new T.MeshBasicMaterial({color:0xcff7ff,transparent:true,opacity:.75,depthWrite:false,fog:false}),BANCS.length);
const colG=new T.CylinderGeometry(.002,.004,.05,6,1,true);colG.translate(0,.025,0);
const cols=new T.InstancedMesh(colG,new T.MeshBasicMaterial({color:0xcff7ff,transparent:true,opacity:.35,depthWrite:false,fog:false}),BANCS.length);
rings.frustumCulled=cols.frustumCulled=false;rings.visible=cols.visible=PECHE;s.add(rings,cols);
const D=new T.Object3D();
function majBancs(t){BANCS.forEach((b,i)=>{if(b.pris&&E.temps>b.retour){b.pris=false;}
 const k=b.pris?0:1+.12*Math.sin(t*2.4+i);D.position.set(b.x,-.0072,b.z);D.rotation.set(0,0,0);D.scale.set(k,k,k);D.updateMatrix();rings.setMatrixAt(i,D.matrix);
 D.position.set(b.x,-.0072,b.z);D.scale.set(b.pris?0:1,b.pris?0:1,b.pris?0:1);D.updateMatrix();cols.setMatrixAt(i,D.matrix);});
 rings.instanceMatrix.needsUpdate=cols.instanceMatrix.needsUpdate=true;}
// (les nuages blancs flottants sont supprimés : le ciel dessine les siens)
// ---------- L'île vivante : nuages, villages, routes, champs, baleines, bancs, oiseaux de mer ----------
const VIVA=creerVivant({scene:s,host,E,VOL,VIV,solKm,land,W,H,KM,EX,small,SITES,mondeXZ,BANCS,onBaleine:()=>{if(!paused&&!E.baleineVue){E.baleineVue=true;E.points+=20;save();fxe('bonus');card('🐋 Une baleine à bosse',VIV.BALEINES.texte,12000);vers('Un souffle blanc, puis le dos sombre de la mer.',6500,true);}}});
{const a=mondeXZ(-21.0855,55.2265),b=mondeXZ(-21.19,55.29);host.oceanUniforms.uReef.value.set(a.x,a.z,6);host.oceanUniforms.uReef2.value.set(b.x,b.z,5);}
try{const sa=localStorage.getItem('kwPailleSai');if(sa&&VIV.SAISONS[sa])VIVA.setSaison(sa);}catch(e){}
// ---------- Météo dynamique ----------
let AMB={maj(){},chaud(){}};
const METEO=creerMeteo({scene:s,host,E,MET,VIVA,SON,cam,solKm,EX,small,onTemps:g=>{if(paused||g.id==='clair'||METEO.ST.vus[g.id])return;METEO.ST.vus[g.id]=1;card(g.icone+' '+g.nom,g.texte,9000);}});
AMB=creerAmbiance({scene:s,host,cam,solKm,W,H,KM,land,kwGeoGround,small,meteo:METEO,nuit:NUIT});
// ---------- Défis doux : tour de l'île sans pression, album photo ----------
const TOUR=VIV.tour.creer();
// ---------- Chasse du papangue : proies, piqué avec les serres, battements automatiques ----------
let TTC=null;if(!/[?&]tectec=0\b/.test(location.search)){try{TTC=creerTectec({T,scene:s,E,solKm,small});}catch(e){console.warn('tec-tec',e);}}
let HAB=null;try{HAB=creerHabitat({scene:s,solKm,SITES,small,mondeXZ});}catch(e){console.warn('habitat',e);}
let INS=null,INSP=Promise.resolve();if(!/[?&]insectes=0\b/.test(location.search)){INSP=import('./insectes.js').then(m=>{INS=m.insectes;INS.regler({epoque:(typeof HAB!=='undefined'&&HAB&&HAB.epoque)||1950});}).catch(e=>console.warn('insectes',e));}
let GUP=null;if(!/[?&]guepes=0\b/.test(location.search)){try{GUP=creerGuepes({T,scene:s,E,solKm});}catch(e){console.warn('guêpes',e);}}
let ENV=null;try{ENV=creerEnvol({T,scene:s,E,solKm,plantes:()=>window.KwFlore&&window.KwFlore.plants,small});}catch(e){console.warn('envol',e);}let envT=performance.now();host.extra.push(()=>{const n=performance.now(),dt=(n-envT)/1000;envT=n;if(ENV&&!paused)ENV.maj(n/1000,dt);});
const CH=creerChasse({scene:s,E,VOL,solKm,small,W,H,KM,cime:(x,z)=>FLORE?FLORE.cime(x,z):0,onEvent:(ev,d)=>{
 if(ev==='pique'){SON.cri('papangue',{vol:.8});fxs('vent',.8);vers('Les ailes se referment : tu fonds sur ta proie.',4000,true);}
 else if(ev==='prise'){const df=d.def;MANGES.add(df.id);fxe(d.surprise?'bonus':'bonne');fxs('bulles',.5);save();
  card(`${df.icone} ${df.nom} attrapé !`,`+${d.pts} plumes${d.surprise?' (attaque surprise, points doublés)':''}, ta faim recule. ${df.fait}`,7500);vers('Les serres se referment : le repas est à toi.',5000,true);}
 else if(ev==='rate'){fxe('niveau');card('💨 Raté !','La proie t\'a vu venir et s\'est jetée de côté. Aucun mal : approche-toi plus bas et plus discrètement, ou choisis-en une autre. Le vrai papangue rate souvent aussi.',6500);}
 else if(ev==='sanscible'){card('🎯 Pas de proie en vue','Vole bas au-dessus des champs et des landes, puis cherche un petit triangle doré devant toi : appuie alors sur Fondre.',5200);}
}});
function menuHtml(){const n=ORD_P.filter(i=>MANGES.has(i)).length;return `<h3>Menu du papangue (${n} / ${ORD_P.length} proies, ${E.proies||0} chasses réussies)</h3>`+ORD_P.map(i=>{const p=PROIES[i];return MANGES.has(i)?`<div class="row"><b>${p.icone} ${p.nom}</b><br><small>${p.fait}</small></div>`:`<div class="row lock">🔒 Une proie à chasser</div>`;}).join('');}
const ORD_P=Object.keys(PROIES);
const ALB=(()=>{try{return JSON.parse(localStorage.getItem('kwPailleAlb')||'[]')}catch(e){return[]}})();
let photoAsk=false;

// ---------- Effets de vol : ombre, éclaboussures, sillage ----------
const TEXD=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.55,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const ombre=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0x0a1418,map:TEXD,transparent:true,opacity:.3,depthWrite:false,fog:false}));
ombre.rotation.order='XYZ';ombre.rotation.x=-Math.PI/2;ombre.frustumCulled=false;ombre.renderOrder=2;s.add(ombre);
const MER=-.0077;
const NSPL=4,splRings=[];for(let i=0;i<NSPL;i++){const g=new T.RingGeometry(.8,1,28);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xe9fbff,transparent:true,opacity:0,depthWrite:false,fog:false,side:T.DoubleSide}));m.visible=false;m.frustumCulled=false;s.add(m);splRings.push(m);}
const NGO=22,gouttes=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xdff7ff,transparent:true,opacity:.9,depthWrite:false,fog:false}),NGO);gouttes.frustumCulled=false;gouttes.visible=false;s.add(gouttes);
const GO=[];for(let i=0;i<NGO;i++)GO.push({x:0,y:0,z:0,vx:0,vy:0,vz:0});
let splT=0,splX=0,splZ=0;
function eclabousser(x,z){splT=1.2;splX=x;splZ=z;gouttes.visible=true;
 GO.forEach((g,i)=>{const a=i/NGO*Math.PI*2+rng()*.4,v=.012+rng()*.02;g.x=x;g.y=MER;g.z=z;g.vx=Math.cos(a)*v*.5;g.vz=Math.sin(a)*v*.5;g.vy=.03+rng()*.045;});
 splRings.forEach(m=>{m.position.set(x,MER+.0002,z);});}
const PEQ=creerPeqLibres({scene:s,creer:()=>creerOiseauReel(VOL.OISEAU),E,solKm,KM,W,H,MER,eclabousser,small});
function majSplash(dt){
 if(splT<=0){if(gouttes.visible)gouttes.visible=false;splRings.forEach(m=>m.visible=false);return;}
 splT-=dt;const k=1-Math.max(0,splT)/1.2;
 splRings.forEach((m,i)=>{const kk=Math.max(0,k-i*.12);m.visible=kk>0&&kk<1;m.scale.setScalar(.004+kk*.05);m.material.opacity=.75*(1-kk);});
 GO.forEach((g,i)=>{g.vy-=.14*dt;g.x+=g.vx*dt;g.y=Math.max(MER,g.y+g.vy*dt);g.z+=g.vz*dt;const q=g.y<=MER+1e-6?0:.0011;D.position.set(g.x,g.y,g.z);D.rotation.set(0,0,0);D.scale.setScalar(q);D.updateMatrix();gouttes.setMatrixAt(i,D.matrix);});
 gouttes.instanceMatrix.needsUpdate=true;}
const NSIL=10,sil=[];for(let i=0;i<NSIL;i++){const g=new T.RingGeometry(.7,1,20);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false}));m.visible=false;m.frustumCulled=false;s.add(m);sil.push({m,t:9});}
const NWK=small?18:30,WK=[];for(let i=0;i<NWK;i++){const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0xffffff,map:TEXD,transparent:true,opacity:0,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.visible=false;m.frustumCulled=false;s.add(m);WK.push({m,t:9,x:0,z:0,vx:0,vz:0});}
let wkT=0,wkI=0;
function majV(dt){wkT-=dt;const haut=E.y-MER,fx=Math.sin(E.cap),fz=Math.cos(E.cap);
 if(wkT<=0&&solKm(E.x,E.z)<=0&&haut<.022){wkT=.03;for(const sd of[-1,1]){const q=WK[wkI++%NWK];q.t=0;q.x=E.x-fx*.0012+fz*sd*.0004;q.z=E.z-fz*.0012-fx*sd*.0004;q.vx=fz*sd*.02;q.vz=-fx*sd*.02;q.m.visible=true;}}
 WK.forEach(q=>{if(q.t>=1){q.m.visible=false;return;}q.t+=dt/1.7;q.x+=q.vx*dt;q.z+=q.vz*dt;q.m.position.set(q.x,MER+.00015,q.z);q.m.scale.setScalar(.0035+q.t*.012);q.m.material.opacity=.85*(1-q.t)*(1-q.t);});}
let silT=0,silI=0;
function majSillage(dt){silT-=dt;const haut=E.y-MER;
 if(silT<=0&&solKm(E.x,E.z)<=0&&haut<.03){silT=.07;const q=sil[silI++%NSIL];q.t=0;q.m.position.set(E.x,MER+.0001,E.z);q.m.visible=true;}
 sil.forEach(q=>{if(q.t>=1){q.m.visible=false;return;}q.t+=dt/1.1;q.m.scale.setScalar(.0016+q.t*.016);q.m.material.opacity=.5*(1-q.t);});}
function majOmbre(){const g=solKm(E.x,E.z),sol=g>0?g+.0003:MER+.0001,haut=Math.max(0,E.y-sol);
 ombre.position.set(E.x,sol,E.z);ombre.rotation.z=E.cap;{const k=.0016+haut*.0025;ombre.scale.set(k*1.5,k*.85,1);}ombre.material.opacity=Math.max(0,.34-haut*.9);ombre.visible=ombre.material.opacity>.02;}

// ---------- Gestes : glisser (haut = monter, côtés = tourner), clavier, bouton pour battre des ailes ----------
document.querySelectorAll('.zone-interactive').forEach(element=>{element.addEventListener('touchend',function(event){event.preventDefault();event.stopPropagation();},{passive:false});});
const IN={vire:0,monte:0,bat:false,kv:0,km:0,sur:false,fond:false};let drag=null;
const vz=$('vz'),joy=$('vjoy'),R=70;
function dragMove(x,y){if(!drag)return;const dx=x-drag.x,dy=y-drag.y;IN.vire=-Math.max(-1,Math.min(1,dx/R));IN.monte=Math.max(-1,Math.min(1,-dy/R));
 joy.querySelector('i').style.transform=`translate(${Math.max(-R,Math.min(R,dx))*.5}px,${Math.max(-R,Math.min(R,dy))*.5}px)`;}
vz.addEventListener('pointerdown',e=>{if(paused)return;drag={x:e.clientX,y:e.clientY};vz.setPointerCapture(e.pointerId);joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px';joy.style.display='block';});
vz.addEventListener('pointermove',e=>dragMove(e.clientX,e.clientY));
const fin_=()=>{drag=null;IN.vire=0;IN.monte=0;joy.style.display='none';joy.querySelector('i').style.transform='';};
vz.addEventListener('pointerup',fin_);vz.addEventListener('pointercancel',fin_);
const fl=$('vflap');const bat=v=>{IN.bat=v;fl.classList.toggle('on',v);};
fl.addEventListener('pointerdown',e=>{e.stopPropagation();bat(true);fl.setPointerCapture(e.pointerId);});fl.addEventListener('pointerup',()=>bat(false));fl.addEventListener('pointercancel',()=>bat(false));
const fd=$('vfond');fd.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();IN.fond=true;});
const sp=$('vsur');const sur=v=>{IN.sur=v;sp.classList.toggle('on',v);sp.querySelector('small').textContent=v?'Repartir':'Sur place';};
// Vol stationnaire : un appui l'active, un second appui le désactive (bouton et touche H).
sp.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();sur(!IN.sur);});
addEventListener('keydown',e=>{const k=e.code;if(k==='KeyF'){IN.fond=true;return;}if(k==='KeyH'){if(!e.repeat)sur(!IN.sur);e.preventDefault();return;}if(k==='ShiftLeft'){sur(true);e.preventDefault();return;}if(k==='ArrowLeft'||k==='KeyA')IN.kv=1;else if(k==='ArrowRight'||k==='KeyD')IN.kv=-1;else if(k==='ArrowUp'||k==='KeyW')IN.km=1;else if(k==='ArrowDown'||k==='KeyS')IN.km=-1;else if(k==='Space'){bat(true);e.preventDefault();}else if(k==='KeyC')$('vcar').onclick();else if(k==='KeyM'){const m=!SON.estMuet();SON.muet(m);try{localStorage.setItem('kwPailleSon',m?'0':'1')}catch(er){}}});
addEventListener('keyup',e=>{const k=e.code;if(k==='ShiftLeft'){sur(false);return;}if(k==='ArrowLeft'||k==='KeyA'||k==='ArrowRight'||k==='KeyD')IN.kv=0;else if(k==='ArrowUp'||k==='KeyW'||k==='ArrowDown'||k==='KeyS')IN.km=0;else if(k==='Space')bat(false);});

// ---------- Carnet, introduction, fin ----------
function oiseauxHtml(){const ids=['paille','papangue','petrel','merle','tectec','zoizo','vierge'];
 return `<h3>Oiseaux de l'île (${[...VUS].length} / ${ids.length-1} rencontrés)</h3>`+ids.map(id=>{const o=VOL.OISEAUX[id],vu=id==='papangue'||VUS.has(id);
  return vu?`<div class="row"><b>${o.icone} ${o.nom}</b> · <small>envergure ~${o.envergure} cm · ${o.longueur} cm de long</small><div style="height:6px;border-radius:3px;background:${id==='papangue'?'#f4a916':'#49c797'};width:${Math.round(o.envergure/1.4)}%;margin-top:4px"></div></div>`:`<div class="row lock">🔒 Un oiseau à rencontrer en vol</div>`;}).join('');}
function lune(){try{return COMP?COMP.appliquer('phase-de-la-lune',new Date()).nom:'';}catch(e){return '';}}
function carnet(){panel(`<h2>${DRAPEAU?`<span style="display:inline-block;vertical-align:middle;margin-right:8px;line-height:0">${DRAPEAU.svg(34)}</span>`:''}Carnet de vol</h2>${lune()?`<p><small>🌙 Ce soir à La Réunion : ${lune()}</small></p>`:''}<p><b>${E.decouvertes.length} / ${SITES.length}</b> sites survolés · ${E.proies||0} chasses · ${E.distance.toFixed(0)} km</p><p>🔥 Meilleure série : x${E.meilleurCombo||0} · 🪶 ${E.points} plumes · 💞 ${E.parades||0} parades</p>`+`<p><b>Saison</b> : <select id="vsai"><option value="auto">Selon la date (${VIV.saison(new Date().getMonth()+1).nom})</option>${Object.values(VIV.SAISONS).map(q=>`<option value="${q.id}"${VIVA.ST.forcee===q.id?' selected':''}>${q.icone} ${q.nom}</option>`).join('')}</select></p><p><b>Moment</b> : <select id="vmom"><option value="">Choisir…</option><option value="0">🌅 Aube</option><option value="90">☀️ Plein jour</option><option value="170">🌇 Soir</option><option value="215">🌙 Nuit</option></select></p><p><b>Météo</b> : <select id="vmeteo"><option value="">Automatique</option>${Object.values(MET.ETATS).map(q=>`<option value="${q.id}"${METEO.ST.forcee===q.id?' selected':''}>${q.icone} ${q.nom}</option>`).join('')}</select></p><p><button id="vtour" style="background:#2a6fa8">🏁 Tour de l'île${E.tourMeilleur?' · record '+VIV.chrono(E.tourMeilleur):''}</button> <button id="valb" style="background:#7a3b6a">📷 Album (${ALB.length})</button></p>`+(E.decouvertes.length?`<div class="row"><b>📜 Mon poème du vol</b>${E.decouvertes.map(id=>`<p class="poeme">${POEMES[id]||''}</p>`).join('')}</div>`:'')+
 SITES.map(q=>E.decouvertes.includes(q.id)?`<div class="row"><b>${q.icone} ${q.nom}</b><br><small>${q.texte}</small></div>`:`<div class="row lock">🔒 Un lieu à survoler</div>`).join('')+
 oiseauxHtml()+menuHtml()+`<p><button id="vson" style="background:#3a5a6b">${SON.estMuet()?'🔇 Son : coupé':'🔊 Son : activé'}</button></p><p><small>Le papangue (busard de Maillard) est le seul rapace nicheur de La Réunion. Il chasse en volant bas au-dessus des champs et des lisières, et son nid est au sol ou à faible hauteur. Les repères sur la carte sont de vrais lieux.</small></p><button id="vx">Fermer</button> <button id="vre" style="background:#6b5a3a">Recommencer</button>`,
 pn=>{$('vmom').onchange=ev=>{if(ev.target.value!=='')E.temps=+ev.target.value;panel('');};$('vmeteo').onchange=ev=>{METEO.setForcee(ev.target.value);panel('');};$('vsai').onchange=ev=>{const v=ev.target.value,q=VIVA.setSaison(v==='auto'?null:v);try{localStorage.setItem('kwPailleSai',v==='auto'?'':v)}catch(e){}card(q.icone+' '+q.nom,q.texte,9000);};$('vtour').onclick=()=>{panel('');VIV.tour.demarrer(TOUR);card('🏁 Tour de l\'île','Survole les villes dans l\'ordre, en suivant la boussole. Aucun chrono ne te presse : le temps est juste un souvenir à battre si tu veux.',9000);};$('valb').onclick=album;$('vson').onclick=()=>{const m=!SON.estMuet();SON.muet(m);try{localStorage.setItem('kwPailleSon',m?'0':'1')}catch(e){}$('vson').textContent=m?'🔇 Son : coupé':'🔊 Son : activé';};$('vx').onclick=()=>panel('');$('vre').onclick=()=>{E.decouvertes.length=0;save();fin=false;SITE_MESH.forEach(m=>m.visible=true);panel('');};});}
$('vcar').onclick=()=>{paused&&$('vpan').innerHTML?panel(''):carnet();};
function intro(){panel(`<h2>Tu es un papangue</h2><p>Survole La Réunion, découvre ses sites (les colonnes jaunes) et <b>chasse pour te nourrir</b> : rats, jeunes tangues, petits oiseaux, geckos.</p>
 ${HAB&&HAB.epoque===1970?`<p><b>Nous sommes en 1970.</b> L'île compte environ 450 000 habitants (416 525 au recensement de 1967, 476 675 en 1974). Les kaz créoles en tôle côtoient de plus en plus de maisons en dur, les routes sont goudronnées et la route du Littoral relie Saint-Denis au Port depuis 1963. Le petit train a cessé de rouler. L'aéroport de Gillot accueille les avions à réaction, les champs de canne couvrent encore la côte et quelques usines à sucre fument pendant la campagne.</p>`:HAB&&HAB.epoque===1850?`<p><b>Nous sommes en 1850.</b> L'île compte peu de maisons, des chemins de terre et de grands champs de canne avec leurs petites usines qui fument. La route de ceinture n'est pas finie : il manque encore le passage à travers les laves du Brûlé, achevé en 1854. Entre Saint-Paul et Saint-Denis, on grimpe par la Montagne. Pas d'aéroport, pas de train (il arrive en 1882).</p>`:HAB&&HAB.epoque===2026?'':`<p><b>Nous sommes en 1950.</b> L'île compte environ 250 000 habitants, des kaz créoles en bois, en paille et en tôle, de grands champs de canne et des usines à sucre qui fument. Le petit train longe la côte de Saint-Benoît à Saint-Pierre. La route de ceinture est complète, la route des Plaines relie le Sud à l'Est et la route de Cilaos est ouverte depuis 1932. Pas encore de route du Littoral (1963) : entre Saint-Denis et Le Port, on passe par la Montagne ou par le train.</p>`}
 <p><b>Chasser</b> : vole bas au-dessus des champs, repère un petit triangle doré, vise-le devant toi et appuie sur <b>Fondre</b> (touche F). Tu replies les ailes, tu piques et tu sors les serres. Une proie qui t'a vu peut s'échapper : approche-toi discrètement. Tes ailes battent aussi toutes seules de temps en temps.</p>
 <p><b>Glisse</b> le doigt : vers le haut pour monter, vers le bas pour descendre, sur les côtés pour tourner. <b>Descendre</b> te fait aller plus vite. Garde le bouton <b>Battre</b> appuyé pour t'élever. Appuie sur <b>Sur place</b> (touche H) pour rester immobile en battant vite des ailes, puis appuie encore dessus pour repartir : ça fatigue, sauf dans un courant ascendant.</p>
 <p><b>Nouveau</b> : cherche les courants ascendants près des falaises et du volcan : tu y planes sans effort.</p>
 <p><b>Missions</b> : 150 niveaux. Réussis l'objectif (survoler un lieu ou un bassin, rencontrer un oiseau, chasser…), réponds à la question, et la fiche rejoint ton album. Touche 🎯. Pas de chrono.</p>
 <p><small>Dans la vraie vie, le papangue mesure 50 à 53 cm et chasse en volant bas au-dessus des champs. Rien ne peut te faire perdre : si tu as faim ou si tu es fatigué, tu vas simplement moins vite.</small></p><button id="vgo">Voler</button>`,
 pn=>{$('vgo').onclick=()=>{panel('');fxe('niveau');setTimeout(()=>{const mc=MIS.courant();if(mc)card('🎯 Niveau '+mc.n+' / 150','<b>'+mc.titre+'</b><br>Suis la flèche orange en bas à gauche.',6000);else card('🐦 Cherche la colonne jaune','Suis la flèche orange en bas à gauche.',4500);},300);};});}
function bravo(){fin=true;fxe('victoire');panel(`<h2>Tu as survolé toute l'île !</h2><p>${SITES.length} sites découverts, ${E.proies||0} chasses réussies, ${E.distance.toFixed(0)} km de vol.</p><p>Tu peux continuer à voler librement, ou rouvrir ton carnet pour relire ce que tu as appris.</p><button id="vx">Continuer à voler</button>`,pn=>{$('vx').onclick=()=>panel('');});}

// ---------- Album photo ----------
function album(){panel(`<h2>📷 Album</h2><p><small>${ALB.length} / ${VIV.ALBUM.MAX} photos. Touche « Photo » pendant le vol pour en prendre.</small></p><div class="alb">${ALB.map(a=>`<figure><img src="${a.img}" alt=""><figcaption>${a.lieu}<br>${a.moment} · ${a.saison}</figcaption></figure>`).join('')||'<p>Aucune photo pour l\'instant.</p>'}</div><p><button id="vx">Fermer</button></p>`,pn=>{$('vx').onclick=()=>panel('');});}
$('vpause').onclick=()=>{if(paused&&$('vpan').innerHTML){panel('');return;}if(paused)return;panel('<h3>⏸️ Pause</h3><p>Le jeu est arrêté.</p><p><button id="vrep" class="zone-interactive" style="font:700 15px system-ui;padding:10px 18px;border-radius:12px;border:0;background:#f2b632;color:#143a49">▶️ Reprendre</button></p>',e=>{e.querySelector('#vrep').onclick=()=>panel('');});};
$('vphoto').onclick=()=>{if(!paused)photoAsk=true;};
host.extra.push(()=>{if(!photoAsk)return;photoAsk=false;
 try{host.draw();const cv=host.r.domElement,w=VIV.ALBUM.LARGEUR,h=Math.round(w*cv.height/cv.width),tc=document.createElement('canvas');tc.width=w;tc.height=h;tc.getContext('2d').drawImage(cv,0,0,w,h);const img=tc.toDataURL('image/jpeg',.62);
  let nom='En plein ciel',bd=4;SITES.forEach(q=>{const d=Math.hypot(q.x-E.x,q.z-E.z);if(d<bd){bd=d;nom=q.icone+' '+q.nom;}});
  const p=VOL.phase(E.temps||0);ALB.unshift({img,lieu:nom,moment:p<.25?'Aube':p<.72?'Plein jour':'Soir',saison:VIVA.saison.nom});ALB.length=Math.min(ALB.length,VIV.ALBUM.MAX);
  try{localStorage.setItem('kwPailleAlb',JSON.stringify(ALB))}catch(e){ALB.length=Math.max(1,ALB.length-4);try{localStorage.setItem('kwPailleAlb',JSON.stringify(ALB))}catch(e2){}}
  const f=$('vflash');f.style.opacity=.85;setTimeout(()=>f.style.opacity=0,90);MIS.photo();fxe('bonus');card('📷 Photo !',`${nom} · gardée dans ton album (${ALB.length} / ${VIV.ALBUM.MAX}).`,3200);}catch(e){console.warn('photo',e);}});

// ---------- Boucle de jeu ----------
let last=null,hudAcc=0,camPos=new T.Vector3(),camInit=false;const fwd=new T.Vector3(),tmp=new T.Vector3();
function frame(t){const rdt=last===null?0:Math.min(.1,t-last);last=t;MC.maj();if(TTC)TTC.tick(paused?0:rdt);if(GUP)GUP.tick(paused?0:rdt);if(INS)INS.tick(E,paused?0:rdt);FL.tick(E,rdt);FA.tick(E,rdt);const dt=E.ralenti>0?rdt*.4:rdt;
 if(!paused&&dt>0){
  const ent={vire:Math.max(-1,Math.min(1,IN.vire+IN.kv)),monte:Math.max(-1,Math.min(1,IN.monte+IN.km)),bat:IN.bat,surplace:IN.sur};
  const fondIn=IN.fond;IN.fond=false;if(HM.actif)HM.avancer(E,ent,dt);else if(!CH.maj(dt,fondIn))VOL.pas(E,ent,dt,solKm,{limites:{x:W*KM/2,z:H*KM/2}});
 // végétation : on ne traverse pas les cimes, on les frôle en douceur (même esprit que le relief, jamais de blocage brutal)
 // Parois de chute pleines (12 déc. 2026) : l'oiseau ne traverse plus la paroi de basalte d'un bassin ; il est repoussé par le côté le plus proche (ou passe par-dessus), sans punition. ?paroi=ancien pour couper.
 if(!E.pose&&!CH.actif&&!HM.actif&&REL&&REL.bassins&&!/[?&]paroi=ancien\b/.test(location.search)){for(const b of REL.bassins){const P=b.paroi;if(!P||!b.dir)continue;const dx=E.x-P.cx,dz=E.z-P.cz;if(Math.abs(dx)>.15||Math.abs(dz)>.15||E.y>P.top+.004)continue;
  const ux=b.dir[0],uz=b.dir[1],lz=dx*ux+dz*uz,lx=dx*uz-dz*ux,m=.0022;if(Math.abs(lx)>=P.hx+m||Math.abs(lz)>=P.hz+m||E.y<P.bot-.01)continue;
  const pen=[P.hx+m-lx,P.hx+m+lx,P.hz+m-lz,P.hz+m+lz,P.top+m-E.y];let k=0;for(let i=1;i<5;i++)if(pen[i]<pen[k])k=i;const v=pen[k];
  if(k===0){E.x+=uz*v;E.z-=ux*v;}else if(k===1){E.x-=uz*v;E.z+=ux*v;}else if(k===2){E.x+=ux*v;E.z+=uz*v;}else if(k===3){E.x-=ux*v;E.z-=uz*v;}else E.y+=v;
  E.frole=1;}}
 if(FLORE&&!E.pose&&!CH.actif&&!HM.actif){const ct=Math.max(FLORE.cime(E.x,E.z),HAB&&HAB.toit?HAB.toit(E.x,E.z):0);if(ct>0&&E.y<ct+.002){E.y+=(ct+.002-E.y)*Math.min(1,dt*7);E.frole=1;if(E.tangage<.08)E.tangage=.08;}}
 if(!E.pose&&!HM.actif&&FL.ecarter)FL.ecarter(E);
 if(!E.pose&&!HM.actif&&!CH.actif&&FL.couronne&&FL.couronne(E,dt))E.frole=1;
  const p=VOL.pecher(E,PECHE?BANCS:[],dt);if(p){stat.pris++;eclabousser(p.x,p.z);SON.plouf();save();fxs('bulles',.9);fxe(E.combo>=3?'bonus':'bonne');
   const L=['Les paille-en-queue plongent d\'assez haut, ailes repliées, puis ressortent avec un poisson au bec.','Le paille-en-queue pêche surtout des poissons volants et des calmars, loin des côtes.','Les poissons que tu vois ici sont placés au hasard : ceux de la vraie mer se déplacent avec les courants.'];
   card(E.combo>1?`🐟 Plongeon ! Série x${E.combo}`:'🐟 Plongeon !',`+${E.dernierGain} plumes. ${E.combo>1?'Enchaîne un autre poisson avant la fin du temps pour garder ta série. ':''}${L[E.poissons%L.length]}`,3600);}
  if(p)vers(V_PLONGEON[E.poissons%V_PLONGEON.length],5000);
  majSplash(rdt);
  const d=VOL.decouvrir(E,SITES);if(d){const i=SITES.indexOf(d);SITE_MESH[i].visible=false;save();fxe('bonus');card(`${d.icone} ${d.nom}`,d.texte,9000);vers(POEMES[d.id]||'',7000,true);if(E.decouvertes.length>=SITES.length)setTimeout(bravo,3000);}
  if(TOUR.actif){const ev=VIV.tour.pas(TOUR,E,SITES,dt);
   if(ev==='point'){fxe('bonus');const q=SITES.find(z=>z.id===VIV.TOUR.ORDRE[TOUR.i-1]);card('🏁 '+(q?q.nom:'Étape'),`Étape ${TOUR.i} sur ${VIV.TOUR.ORDRE.length}. Continue en suivant la boussole.`,2800);}
   if(ev==='fini'){fxe('victoire');E.points+=40;const rec=!E.tourMeilleur||TOUR.temps<E.tourMeilleur;if(rec)E.tourMeilleur=Math.round(TOUR.temps);save();card('🏁 Tour de l\'île terminé !',`${VIV.chrono(TOUR.temps)}${rec?' : nouveau souvenir à battre.':'.'} +40 plumes. Le tour de l'île fait environ 200 km par les routes de l\'île (~).`,12000);vers('L\'île entière tient sous tes ailes.',7000,true);}}
  tipT-=dt;if(tipT<=0&&!$('vcard').style.display.includes('block')){tipT=45;card('🐦 Le savais-tu ?',TIPS[tipI++%TIPS.length],6500);}
  crySt-=dt;if(crySt<=0){crySt=14+Math.random()*10;SON.cri('papangue',{vol:.55});}
 }
 // relief : cascades animées, lueur des coulées de lave
 REL.maj(t,rdt,sonE.nuit||0);BAL.tick(rdt,!paused&&!fin);if(HAB)HAB.maj(t,rdt,NUIT.N);MIS.tick(rdt,!paused&&!fin);
 if(!paused){const cd=REL.suivre(E.x,E.z);if(cd){fxe('bonus');card(`${cd.icone} ${cd.nom}`,cd.texte,9000);}}
 // paysage sonore
 sonT-=rdt;if(sonT<=0&&!paused){sonT=.3;const g0=Math.max(0,solKm(E.x,E.z));let ns=0;for(let k=0;k<8;k++){const an=k*Math.PI/4;if(solKm(E.x+Math.sin(an)*.12,E.z+Math.cos(an)*.12)<=0)ns++;}
  sonE.mer=g0<=0?1:Math.min(1,ns/4);const c=couleurSol(E.x/KM+W/2,E.z/KM+H/2);sonE.foret=(g0>0&&g0<.75&&c[1]>c[0]*1.02&&c[1]>c[2]*1.05)?1:0;sonE.haut=Math.max(0,E.y-g0);sonE.alt=E.y;}
 if(!paused){sonE.vit=E.vit;sonE.bat=Math.max(E.bat,CH.batAuto*.8);sonE.pose=!!E.pose;sonE.marche=E.marche||0;sonE.pas=E.pas||0;sonE.nuit=1-Math.max(0,Math.min(1,cielSon.intensiteSoleil/1.0));sonE.nuit=Math.max(sonE.nuit,NUIT.N);
  SON.maj(rdt,{vit:sonE.vit,haut:sonE.haut,altitude:sonE.alt,mer:sonE.mer,foret:sonE.foret,nuit:sonE.nuit,cascade:REL.proche(E.x,E.z),pluie:METEO.ST.cur.pluie,bat:sonE.bat,pose:sonE.pose,marche:sonE.marche,pas:sonE.pas});
  cam.getWorldDirection(sonDir);for(const b of FAUNE.list){if(!b.m.bird.visible)continue;const dx=b.x-E.x,dz=b.z-E.z,d=Math.hypot(dx,dz);if(d>.5)continue;b.criT=(b.criT===undefined?2+Math.random()*8:b.criT)-rdt;
   if(b.criT<=0){b.criT=(b.id==='papangue'?9:5)+Math.random()*10;const pan=d>1e-4?(dx*-sonDir.z+dz*sonDir.x)/d:0;SON.cri(b.id,{vol:Math.pow(1-d/.5,1.4),pan});}}}
 // l'oiseau
 bird.visible=!HM.actif;HM.suivre(E);HM.maj();bird.position.set(E.x,E.y,E.z);bird.rotation.order='YXZ';bird.rotation.set(-E.tangage,E.cap,-E.roulis);
 const rap=.55+.45*E.bat,ang=Math.sin(t*(E.sur>.5?16:E.bat>.3?11:2.2))*(E.bat>.3?.7:.1)*rap+.12;
 if(O1.anime)O1.anime(rdt,CH.anim(E));
 else{if(E.pose){if(!posed){O1.pose(1);posed=true;}}else{if(posed){O1.pose(0);posed=false;}aileG.rotation.z=ang;aileD.rotation.z=-ang;aileG.userData.hand.rotation.z=ang*.5;aileD.userData.hand.rotation.z=-ang*.5;}}
 if(!O1.anime&&E.pose){const mk=E.marche||0,ph=E.pas||0;O1.pieds.forEach((f,i)=>{f.position.z=f.userData.z0+Math.sin(ph+i*Math.PI)*mk*.00004*0+Math.sin(ph+i*Math.PI)*mk*(O1.hauteurSol*.9);f.position.y=-O1.hauteurSol*.58+Math.max(0,Math.cos(ph+i*Math.PI))*mk*O1.hauteurSol*.25;});
  corps.rotation.z=Math.sin(ph)*mk*.12;corps.position.y=Math.abs(Math.sin(ph))*mk*O1.hauteurSol*.12;}else if(!O1.anime){corps.rotation.z=0;corps.position.y=0;}
 (corps.userData.pailles||[]).forEach((q,i)=>{q.rotation.y=Math.sin(t*3+i)*.05;q.rotation.x=E.pose?.55:Math.sin(t*2.3+i*2)*.03-E.tangage*.3;});
 if(!paused)PEQ.maj(t,rdt);majBancs(t);majOmbre();majSillage(rdt);majV(rdt);if(E.ralenti<=0)majSplash(0);
 const cielC=majCiel(t);majLueurs(t,rdt,cielC.dore);VIVA.maj(t,rdt,VOL.phase(E.temps||0),cielC,SON);s.fog.near=3.5;s.fog.far=17.5;METEO.brume(s.fog);brumeHauteur(t);NUAG.maj(t,cielC);AMB.maj(t,rdt,cielC);
 if(!paused&&dt>0){const p0=VOL.phase(E.temps||0);
  if(!vuAube&&E.temps>2&&p0<.25){vuAube=true;vers('L\'aube pose de l\'or sur les pitons.',7000,true);}
  if(!vuSoir&&p0>.88){vuSoir=true;vers('Le soir verse du feu doux sur la mer.',7000,true);}
  if(p0<.3)vuSoir=false;if(p0>.6)vuAube=false;
  // parade : un autre papangue t'invite à voler à ses côtés
  parT-=dt;if(!P&&parT<=0&&!E.combo){P=VOL.parade.creer(E);O2.bird.visible=true;balise.visible=true;fxe('oiseau');
   card('💞 Une parade !','Un autre papangue t\'invite. Chez les papangues, les couples font des parades aériennes, avec des cris : deux oiseaux volent en parallèle et font des figures ensemble. Rejoins la lumière rose, garde le même cap et la même hauteur pendant 8 secondes.',9500);vers('Deux ailes, un seul ciel.',6000,true);}
  if(P){const ev=VOL.parade.pas(P,E,dt,solKm);
   if(ev==='reussie'){save();fxe('bonus');fxs('bulles',.5);card('💞 Parade réussie !','+30 plumes. Les parades aériennes des papangues sont accompagnées de cris.',8000);vers('Deux ailes, un seul ciel : la parade était belle.',7500,true);}
   if(ev==='fin')vers('Il s\'éloigne, mais il reviendra.',5500,true);
   if(P.fini){P=null;O2.bird.visible=false;balise.visible=false;parT=75+Math.random()*50;$('vpar').style.display='none';}}}
 if(P){O2.bird.position.set(P.x,P.y,P.z);O2.bird.rotation.order='YXZ';O2.bird.rotation.set(-.05*Math.sin(t*.7),P.cap,Math.sin(t*.6+P.graine)*.35);
  const a2=Math.sin(t*(P.proche?2.2:5))*(P.proche?.1:.5)+.12;if(O2.anime)O2.anime(rdt,{bat:P.proche?.12:.85});else{O2.aileG.rotation.z=a2;O2.aileD.rotation.z=-a2;O2.aileG.userData.hand.rotation.z=a2*.5;O2.aileD.userData.hand.rotation.z=-a2*.5;}
  (O2.corps.userData.pailles||[]).forEach((q,i)=>{q.rotation.y=Math.sin(t*3+i)*.06;});
  balise.position.set(P.x,P.y+.006,P.z);balise.scale.setScalar(.004+Math.min(.02,P.dist*.12));balise.visible=P.dist>.02&&!P.parti;
  const pv=$('vpar');tmpV.set(P.x,P.y,P.z).project(cam);const cote=tmpV.z>1?'derrière toi':tmpV.x<-.25?'à gauche':tmpV.x>.25?'à droite':'devant';if(!P.parti&&!paused){pv.style.display='block';pv.innerHTML=`💞 Parade : ${P.proche?'continue, vous volez ensemble !':'rejoins la lumière rose ('+cote+', '+Math.round(P.dist*1000)+' m)'}<i><b style="width:${Math.min(100,P.sync/VOL.parade.CONST.BUT*100)}%"></b></i>`;}else pv.style.display='none';}
 // caméra de poursuite, jamais sous le relief
 fwd.set(Math.sin(E.cap),0,Math.cos(E.cap));
 if(HM.actif)tmp.set(E.x-fwd.x*.0065,E.y+.0034,E.z-fwd.z*.0065);else tmp.set(E.x-fwd.x*.021*KO,E.y+(.0055+Math.max(0,E.tangage)*.004)*KO,E.z-fwd.z*.021*KO);
 const g=Math.max(0,solKm(tmp.x,tmp.z))+(HM.actif?.0012:REEL?.0006:.002);if(tmp.y<g)tmp.y=g;
 if(!camInit){camPos.copy(tmp);camInit=true;}else camPos.lerp(tmp,1-Math.exp(-dt*(REEL&&!HM.actif?200:7)));
 cam.position.copy(camPos);if(HM.actif)cam.lookAt(E.x+fwd.x*.004,E.y+.0013,E.z+fwd.z*.004);else cam.lookAt(E.x+fwd.x*.012*KO,E.y+(.0008+E.tangage*.003)*KO,E.z+fwd.z*.012*KO);if(host.cine)host.cine.mise(cam.position.distanceTo(bird.position));
 if(window.KwVol&&window.KwVol.camTest){const c=window.KwVol.camTest;cam.position.set(c.x,c.y,c.z);cam.lookAt(c.lx,c.ly,c.lz);}
 cam.fov=55+Math.min(10,(E.vit-.22)*45);cam.updateProjectionMatrix();
 // tableau de bord
 hudAcc+=dt;if(hudAcc>.15){hudAcc=0;$('vmet').textContent=METEO.label();$('vb0').style.width=E.faim+'%';$('vfond').classList.toggle('pret',!!CH.ciblable);$('vb1').style.width=E.elan+'%';$('vdec').textContent=`${E.decouvertes.length} / ${SITES.length}`;
  const hAbs=Math.round((E.y-Math.max(0,solKm(E.x,E.z)))*1000);$('valt').textContent=`${Math.round(E.y*1000)} m · ${hAbs} m du sol · ${Math.round(E.vit/0.22*45)} km/h`;
  let pp=VOL.plusProche(E,SITES);let tourTxt='';if(TOUR.actif){const ts=VIV.tour.cible(TOUR,SITES);if(ts){pp={site:ts,relevement:Math.atan2(ts.x-E.x,ts.z-E.z),distance:Math.hypot(ts.x-E.x,ts.z-E.z)};tourTxt=`🏁 ${TOUR.i+1}/${VIV.TOUR.ORDRE.length} · ${VIV.chrono(TOUR.t)}<br>`;}}{const mc=!TOUR.actif&&MIS.cible();if(mc)pp={site:{icone:'🎯',nom:mc.nom},relevement:Math.atan2(mc.x-E.x,mc.z-E.z),distance:Math.hypot(mc.x-E.x,mc.z-E.z)};}if(pp){$('vari').setAttribute('transform',`rotate(${-(pp.relevement-E.cap)*180/Math.PI} 17 17)`);$('vcn').innerHTML=`${tourTxt}${pp.site.icone} ${pp.site.nom}<br>${pp.distance.toFixed(1).replace('.',',')} km`;}else{$('vcn').textContent='Tout est découvert !';}
  const cb=$('vcombo');if(E.combo>1){cb.style.display='block';cb.innerHTML=`🔥 Série <b>x${E.combo}</b> · ${Math.ceil(E.comboT)} s`;}else cb.style.display='none';
  const cr=$('vcour');const surC=E.courant>.25;cr.style.display=surC&&!paused?'block':'none';cr.textContent=E.courantType==='montagne'?'🌬️ Le vent monte le long de la montagne : plane, il te porte':'🌬️ Courant ascendant le long de la falaise : plane, il te porte';
  if(surC&&!paused)vers('Le vent te prend par les ailes : laisse-toi porter.',5500);if(surC&&!vuCourant&&!paused){vuCourant=true;card('🌬️ Courant ascendant','Le vent qui rencontre une falaise ou une montagne monte le long de la pente. Les oiseaux de mer s\'en servent pour planer sans fatigue. Toi aussi : ne bats plus des ailes, ton élan remonte.',9000);}
  if(HM.actif)$('valt').textContent=Math.round(E.y*1000)+' m d\'altitude · '+Math.round(Math.abs(HM.vit)*3600)+' km/h à pied';
  const h=$('vhint');let m='';if(E.frole)m='Tu frôles le relief : tire vers le haut';else if(E.bord)m='Tu t\'éloignes de l\'île : retour en douceur';else if(CH.ciblable)m='🎯 Proie en vue : appuie sur Fondre';else if(E.faim<30)m=CH.proches?'Tu as faim : fonds sur une proie (triangle doré)':'Tu as faim : vole bas au-dessus des champs pour chasser';else if(E.elan<20)m='Plane ou descends pour reprendre de l\'élan';
  if(HM.actif)m='';h.textContent=m;h.style.display=m&&!paused?'block':'none';}
}
// ---------- Se poser, et les autres oiseaux de l'île ----------
const poseBtn=$('vpose'),poseLab=poseBtn.querySelector('small'),poseIco=poseBtn.querySelector('span');
const egg=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:'#f5f1e6',roughness:.6}));egg.scale.set(2.5*KM_CM*2,1.9*KM_CM*2,2.5*KM_CM*2);egg.visible=false;s.add(egg);
let poseVue=false;
function majPose(){const chk=VOL.pose.peut(E,solKm);const ok=E.pose||chk.ok;poseBtn.style.display=!paused?'block':'none';poseBtn.style.opacity=ok?'1':'.55';
 if(E.pose){poseLab.textContent='Décoller';poseIco.textContent='☁️';}else{poseLab.textContent='Se poser';poseIco.textContent='🦶';}
 poseBtn._chk=chk;}
poseBtn.addEventListener('pointerdown',e=>{e.stopPropagation();if(paused)return;
 if(E.pose){VOL.pose.decoller(E);egg.visible=false;fxe('bonus');return;}
 const chk=VOL.pose.peut(E,solKm);if(!chk.ok){card('🦶 Pas ici','Pour te poser, ralentis et descends près du sol, sur une falaise, une plage ou une clairière.',5000);return;}
 VOL.pose.poser(E,solKm,O1.hauteurSol*2+.0002);fxe('niveau');
 if(chk.falaise){egg.position.set(E.x+Math.sin(E.cap+.5)*.0016,Math.max(0,solKm(E.x,E.z))+.0003,E.z+Math.cos(E.cap+.5)*.0016);egg.visible=true;
  card('🪺 Posé pour nicher','Le papangue se pose pour se reposer, guetter le sol ou nicher. Son nid est fait de petites branches et d\'herbes, au sol ou à faible hauteur, avec <b>deux ou trois œufs</b>.',10000);}
 else{card('🦶 Tu te poses','À terre, le papangue marche sur ses pattes jaunes et guette ce qui bouge. Pousse vers l\'avant pour marcher, repose-toi, puis touche « Décoller ».',8000);}
 if(!poseVue){poseVue=true;}});
const FAUNE=creerFaune({scene:s,host,E,VOL,solKm,small,vu:VUS,W,H,KM,land,couleurSol,onVu:id=>{VUS.add(id);const o=VOL.OISEAUX[id];E.points+=15;save();fxe('bonus');
 card(`${o.icone} ${o.nom}`,`<i>${o.latin}</i><br>${o.texte}<br><b>${VOL.echelle(id)}</b> (envergure d'environ ${o.envergure} cm).`,11000);}});
host.extra.push(()=>{majPose();});
// Humain (10 déc. 2026) : un bouton transforme le papangue en personnage qui marche sur l'île. ?humain=0 pour le couper.
const dansBassin=(x,z)=>!!(REL&&REL.bassins&&REL.bassins.some(b=>Math.hypot(b.x-x,b.z-z)<b.r*1.08));
const HM=creerHumain({T,scene:s,solKm,limites:{x:W*KM/2,z:H*KM/2},interdit:(x,z)=>dansBassin(x,z)||dansParoi(x,z,.002),obstacle:(x,z)=>!!(HAB&&HAB.mur&&HAB.mur(x,z))||!!(FLORE&&FLORE.tronc&&FLORE.tronc(x,z,.0003))||!!(FL.pres&&FL.pres(x,z,.02))});
let HUM_CACHES=[];
const humBtn=$('vhum'),humLab=humBtn.querySelector('small'),humIco=humBtn.querySelector('span');
if(/[?&]humain=0\b/.test(location.search))humBtn.style.display='none';
function majHum(){humBtn.style.display=!paused&&!/[?&]humain=0\b/.test(location.search)?'block':'none';}
host.extra.push(majHum);
humBtn.addEventListener('pointerdown',e=>{e.stopPropagation();if(paused)return;
 if(!HM.actif){if(E.pose){VOL.pose.decoller(E);egg.visible=false;}
  const eau=solKm(E.x,E.z)<=.0004||dansBassin(E.x,E.z);
  if(eau){card('🚶 Pas dans l\'eau','Pour devenir humain, survole la terre ferme : une plage, un champ, une clairière.',4500);return;}
  // les colonnes de lieux et les balises de mission sont faites pour l'oiseau (jusqu'à 70 m de large) : vues à pied, ce sont des éclats jaunes qui flottent. On les cache pendant la marche.
  HUM_CACHES=[];s.traverse(o=>{if(!o.isMesh||!o.visible||!o.material)return;const gt=o.geometry&&o.geometry.type,pr=(o.geometry&&o.geometry.parameters)||{};
   if((gt==='ConeGeometry'&&o.material.type==='MeshBasicMaterial'&&o.material.color&&o.material.color.getHex()===0xffd24a)||(o.material.transparent&&((gt==='CylinderGeometry'&&(pr.height||0)>=.2)||(gt==='RingGeometry'&&(pr.outerRadius||0)>=.01)))){o.visible=false;HUM_CACHES.push(o);}});
  HM.activer(E);echelleHumain(true);document.body.classList.add('hum');humLab.textContent='Oiseau';humIco.textContent='🪶';
  card('🚶 Tu es un humain','Glisse le doigt vers le haut pour avancer, sur les côtés pour tourner. Tu ne peux pas marcher dans la mer. Touche « Oiseau » pour reprendre ton envol.',7000);}
 else{HUM_CACHES.forEach(o=>o.visible=true);HUM_CACHES=[];HM.desactiver(E);echelleHumain(false);document.body.classList.remove('hum');humLab.textContent='Humain';humIco.textContent='🚶';fxe('bonus');}});
let FLORE=null,DECOR=null;
// Forêt tropicale dense (KwFX Forêt dense) : une tuile qui suit l'oiseau, indigène seulement (île d'avant la colonisation). ?foret=0 pour la couper.
let FORET=null;
const dansForet=(x,z)=>!!FORET&&!(typeof HM!=='undefined'&&HM.actif)&&FORET.couvre(x,z);
// Taille réelle à pied seulement (15 déc. 2026) : arbres 3D à hauteur réelle, grandes plantes réduites 9 fois, forêt dense (agrandie 6 fois) cachée et remplacée par les arbres 3D ; en vol tout reprend la taille agrandie. `?echelle=0` garde la taille de vol partout.
function echelleHumain(h){if(/[?&]echelle=0\b/.test(location.search))return;try{if(FL.echelle)FL.echelle(h?1/9:1);if(FORET&&FORET.visible)FORET.visible(!h);if(FLORE&&FLORE.mode)FLORE.mode(h);}catch(e){console.warn('echelle',e);}
 // animaux : taille réelle à pied (ils sont agrandis 18 fois en vol, les insectes 60 fois ; à pied les insectes restent 3 fois plus grands que nature pour être vus)
 const k=h?1/18.4:1;try{FAUNE.list.forEach(b=>b.m&&b.m.bird&&b.m.bird.scale.setScalar(2*k));}catch(e){}try{if(TTC){TTC.femelle.scale.setScalar(.007*k);TTC.male.scale.setScalar(.007*k);}}catch(e){}try{if(GUP)GUP.liste.forEach(g=>g.o.scale.setScalar(.004*k));}catch(e){}try{CH.echelle(k);}catch(e){}try{if(INS&&INS.echelle)INS.echelle(h?1/20:1);}catch(e){}try{if(DECOR&&DECOR.echelle)DECOR.echelle(k);}catch(e){}}
const habite=(x,z)=>!!HAB&&HAB.habite(x,z);
// Aucun arbre dans l'eau : ni dans la mer (ni sur la frange où la cime déborderait), ni dans le lit d'une rivière.
const RIVPTS=new Map();let rivPret=false;
// Parois de chute des bassins (12 déc. 2026) : volume plein posé par bassins.js (b.paroi) ; le point est dedans si on est dans le rectangle de la paroi, élargi de m (km).
function dansParoi(x,z,m){if(!REL||!REL.bassins)return false;for(const b of REL.bassins){const P=b.paroi;if(!P||!b.dir)continue;const dx=x-P.cx,dz=z-P.cz;if(Math.abs(dx)>.3||Math.abs(dz)>.3)continue;const lz=dx*b.dir[0]+dz*b.dir[1],lx=dx*b.dir[1]-dz*b.dir[0];if(Math.abs(lx)<P.hx+m&&Math.abs(lz)<P.hz+m)return true;}return false;}
function rivIndex(){rivPret=true;const ajoute=(x,z,r)=>{const k=Math.floor(x/.12)+','+Math.floor(z/.12);(RIVPTS.get(k)||RIVPTS.set(k,[]).get(k)).push([x,z,r]);};((REL&&REL.sectionsRivieres)||[]).forEach(S=>S.forEach(q=>ajoute(q.x,q.z,window.KwFX_RIVIERE.rayon(q)+.01)));
 // rubans des cascades (12 déc. 2026) : plus d'arbre ni de plante sur l'eau qui tombe ni dans les embruns du pied ; ?cascades=ancien pour l'ancien comportement
 if(!/[?&]cascades=ancien\b/.test(location.search))((REL&&REL.cascades)||[]).forEach(c=>{(c.ligne||[]).forEach(p=>ajoute(p[0],p[1],(c.demi||.01)*1.3+.012));ajoute(c.bx,c.bz,.05);});}
function dansEau(x,z){if(solKm(x,z)<=.004)return true;
 if(REL&&REL.bassins)for(const b of REL.bassins)if(Math.hypot(b.x-x,b.z-z)<b.r*1.1)return true;   // pas d'arbre dans un bassin
 if(dansParoi(x,z,.012))return true;   // ni dans la paroi de la chute
 const e=.025;if(solKm(x+e,z)<=.0005||solKm(x-e,z)<=.0005||solKm(x,z+e)<=.0005||solKm(x,z-e)<=.0005)return true;
 if(!rivPret)rivIndex();const I=Math.floor(x/.12),J=Math.floor(z/.12);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=RIVPTS.get((I+i)+','+(J+j));if(l)for(const q of l)if(Math.hypot(q[0]-x,q[1]-z)<q[2])return true;}
 return false;}
function floreInit(){if(FLORE||!VOL.flore)return;try{const nx=FL.exclure&&FL.exclure(dansEau);if(nx)console.log('Plantes retirées de l\'eau :',nx);const nn=FL.exclure&&host.paysages?FL.exclure((x,z)=>host.solNu(x,z)&&Math.abs(Math.sin(x*91.7+z*47.3)*43758.5)%1>.16):0;if(nn)console.log('Plantes retirées de la plaine des Sables et de l\'Enclos :',nn);const nh=FL.exclure&&FL.exclure(habite);if(nh)console.log('Plantes retirées des kaz, routes et champs :',nh);}catch(err){console.warn('exclusion eau',err);}FLORE=creerFlore({parcelles:HAB&&HAB.parcelles,bati:HAB&&HAB.bati,scene:s,camera:cam,host,W,H,KM,land,solKm,couleurSol,small,VOL,exclu:(x,z)=>VIVA.occupe(x,z)||dansForet(x,z)||dansEau(x,z)||habite(x,z)||(FL.pres&&FL.pres(x,z,.1))});
 // Décor vivant (8 déc. 2026) : cocotiers, bananiers, flamboyants, herbes au vent, papillons (jour), chauves-souris (crépuscule). Pas de canne, pas de kaz. ?decor=0 pour le couper.
 if(!/[?&]decor=0\b/.test(location.search))DECOR=creerDecor({scene:s,host,W,H,KM,land,solKm,couleurSol,small,E,phase:()=>VOL.phase(E.temps||0),arbreProche:(x,z)=>!!(FLORE&&FLORE.tronc(x,z,.005))||!!(FL.pres&&FL.pres(x,z,.1)),exclu:(x,z)=>VIVA.occupe(x,z)||dansForet(x,z)||dansEau(x,z)||habite(x,z)});
 if(window.KW_PEINT&&!/[?&]rochers=0\b/.test(location.search)){try{window.KW_ROCHERS=creerRochers({scene:s,W,H,KM,land,solKm,small,exclu:(x,z)=>VIVA.occupe(x,z)||dansEau(x,z)||habite(x,z)});}catch(err){console.warn('Roches peintes',err);}}
 if(window.KwFX_FORET_DENSE&&(REEL?/[?&]foret=1\b/.test(location.search):!/[?&]foret=0\b/.test(location.search)))FORET=window.KwFX_FORET_DENSE.suiveur(T,s,{metre:.006,tuile:190,rayon:small?1.9:3,qualite:small?'minimal':'faible',solKm,altitudeM:(x,z)=>land(x/KM+W/2,z/KM+H/2),graine:20261207,
  // la forêt dense ne couvre que les parois raides des cirques, loin de la mer (flancs de falaise intérieurs)
  masque:(mq=>(x,z)=>mq(x,z)&&!dansEau(x,z))(window.KwFX_FORET_DENSE.masqueFalaisesInterieures(solKm,{demiX:W*KM/2,demiZ:H*KM/2}))});}
// Gouverneur de la forêt : si la fluidité tombe sous ~30 images/s pendant 3 s, la forêt passe à la qualité du dessous (eleve > moyen > faible), jamais l'inverse (pas de va-et-vient visible). ?qf=eleve|moyen|faible la fixe.
let tForet=performance.now(),qForet=small?'minimal':'faible',gAcc=0,gN=0;const qFixe=(location.search.match(/[?&]qf=(eleve|moyen|faible|minimal)/)||[])[1];
host.extra.push(()=>{const n=performance.now(),dt=Math.min(.1,(n-tForet)/1000);tForet=n;if(FORET){FORET.maj(dt,cam,E.x,E.z);
 if(qFixe){if(qForet!==qFixe){qForet=qFixe;FORET.regler(qForet);}}
 else if(!paused&&dt>0){gAcc+=dt;gN++;if(gAcc>=3){const moy=gAcc/gN;gAcc=0;gN=0;if(moy>.030&&qForet!=='minimal'){qForet=qForet==='eleve'?'moyen':qForet==='moyen'?'faible':'minimal';FORET.regler(qForet);}else if(moy>.030&&DECOR)DECOR.leger();}}}});
window.KwForetQualite=()=>qForet;
// Gouverneur de fluidité (10 déc. 2026) : si l'image tombe sous ~28 images/s pendant 2 s, on allège par paliers, sans jamais remonter : 1) résolution 1,0 et brume des Hauts coupée, 2) sous-bois coupé et résolution 0,85, 3) résolution 0,7. ?gouv=0 pour le couper, ?gouv=N pour fixer le palier.
let gP=0,gT=performance.now(),gA=0,gC=0,gGrace=6;
function gPalier(n){const R=host.renderer;if(!R)return;
 if(n>=1){try{const pr=Math.min(R.getPixelRatio(),1);R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight);}catch(e){}try{if(FLORE&&FLORE.brume&&FLORE.brume.mesh)FLORE.brume.mesh.visible=false;}catch(e){}}
 if(n>=2){try{R.setPixelRatio(.85);R.setSize(innerWidth,innerHeight);}catch(e){}try{FLORE.sousbois.meshes.forEach(m=>m.visible=false);}catch(e){}}
 if(n>=3){try{R.setPixelRatio(.7);R.setSize(innerWidth,innerHeight);}catch(e){}}
 gP=n;console.log('Gouverneur de fluidité : palier',n);}
const gFixe=(location.search.match(/[?&]gouv=(\d)/)||[])[1];
host.extra.push(()=>{const n=performance.now(),dt=(n-gT)/1000;gT=n;if(/[?&]gouv=0\b/.test(location.search)||paused||dt>.25||dt<=0)return;
 if(gFixe!==undefined){if(gP!==+gFixe)gPalier(+gFixe);return;}
 if(gGrace>0){gGrace-=dt;return;}
 gA+=dt;gC++;if(gA>=2){const moy=gA/gC;gA=0;gC=0;if(moy>.036&&gP<3){gPalier(gP+1);gGrace=3;}}});
host.extra.push(()=>{floreInit();if(!FLORE)return;const z=FLORE.suivre(E.x,E.z);if(z&&z.texte&&!paused)vers(z.texte,9000,false);});
host.extra.push(frame);
// colonnes : pulsation douce
host.extra.push(t=>{SITE_MESH.forEach((m,i)=>{if(m.visible)m.material.opacity=.28+.1*Math.sin(t*2+i);});});
SITES.forEach((q,i)=>{if(E.decouvertes.includes(q.id))SITE_MESH[i].visible=false;});
window.KwVol={AMB,ENV,land,geoLL,mondeXZ,W,H,KM,EX,HAB,MIS,TTC,GUP,FL,scene:s,cam,CH,PEQ,NUIT,NUAG,METEO,MET,VIVA,VIV,TOUR,ALB,SON,REL,host,get flore(){return FLORE;},get foret(){return FORET;},get decor(){return DECOR;},dansEau,FAUNE,VUS,O1,egg,E,SITES,BANCS,IN,VOL,stat,eclabousser,solKm,forcerParade(){parT=0;E.combo=0;},get P(){return P;},tp(x,z,y,cap){E.x=x;E.z=z;E.y=y;E.cap=cap;camInit=false;},go(){panel('');}};
// Chargement de la carte (8 déc. 2026) : les arbres et la forêt sont posés AVANT le jeu, avec une barre de progression, pour qu'ils n'apparaissent pas au fur et à mesure en vol. ?prechauffe=0 pour couper.
async function prechauffer(){
 const K=(p,t)=>{try{window.kwCharge&&window.kwCharge(p,t);}catch(e){}};
 const pause=()=>new Promise(ok=>setTimeout(ok,0));
 const fin=async()=>{K(100,'Prêt');await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));const l=document.getElementById('load');if(l){l.classList.add('fin');setTimeout(()=>l.remove(),520);}};
 if(/[?&]prechauffe=0\b/.test(location.search)){document.getElementById('load')?.remove();return;}
 try{
  K(50,'Scripts prêts');await pause();
  floreInit();await pause();
  K(55,'Filaos, badamiers et insectes');await Promise.race([Promise.all([ATTENTE_DATA2(),INSP.catch(()=>{})]),new Promise(ok=>setTimeout(ok,15000))]);await pause();
  K(60,'Arbres et décor');
  if(FLORE){FLORE.suivre(E.x,E.z);FLORE.finir();await pause();}
  K(70,'Arbres posés');
  if(FORET){
   const R=small?1.9:3,total=Math.max(1,Math.round(Math.PI*R*R)),t0=performance.now();let stable=0,derniere=-1,extra=0;
   for(let i=0;i<600&&performance.now()-t0<25000;i++){
    FORET.maj(.1,null,E.x,E.z);
    const c=FORET.etat.constructions;
    K(70+Math.min(1,c/total)*22,'Forêt des Hauts');
    if(c===derniere)stable++;else{stable=0;derniere=c;}
    if(stable>=4){if(++extra>=10)break;}
    await pause();
   }
  }
  // Tour de l'île (10 déc. 2026) : avant de jouer, on passe sur toute la carte (pas de 4,5 u) pour construire les tuiles de forêt, les arbres, le sous-bois et les shaders ; ensuite on revient au départ. ?tour=0 pour couper.
  if(!/[?&]tour=0\b/.test(location.search)&&FLORE){
   const pts=[],PAS=small?6:4.5;
   for(let z=-H*KM/2+PAS/2;z<H*KM/2;z+=PAS)for(let x=-W*KM/2+PAS/2;x<W*KM/2;x+=PAS)if(land(x/KM+W/2,z/KM+H/2)>3)pts.push([x,z]);
   console.log('Tour de l\'île :',pts.length,'points');console.log('Tour de l\'île :',pts.length,'points');const faux={position:new T.Vector3(),quaternion:cam.quaternion},t1=performance.now(),LIM=small?18000:30000;
   for(let i=0;i<pts.length&&performance.now()-t1<LIM;i++){
    const [x,z]=pts[i];faux.position.set(x,land(x/KM+W/2,z/KM+H/2)*EX/1000+.12,z);
    try{FLORE.suivre(x,z);FLORE.finir();FL.arbres3d.tick(faux,.016);if(FL.arbres3d.finir)FL.arbres3d.finir();FL.sousbois.tick(faux);if(FORET){for(let k=0;k<3;k++)FORET.maj(.1,null,x,z);}}catch(e){}
    K(70+(i+1)/pts.length*24,'Carte de l\'île '+Math.round((i+1)/pts.length*100)+' %');
    await pause();
   }
   try{FLORE.suivre(E.x,E.z);FLORE.finir();FL.arbres3d.tick(cam,.016);if(FL.arbres3d.finir)FL.arbres3d.finir();FL.sousbois.tick(cam);if(FORET){for(let k=0;k<30;k++)FORET.maj(.1,null,E.x,E.z);}}catch(e){}
  }
  K(94,'Mise en route de l\'image');
  try{if(host.renderer&&host.renderer.compile)host.renderer.compile(s,cam);}catch(e){}
  await pause();
 }catch(err){console.warn('Préchauffage interrompu',err);}
 await fin();
}
prechauffer();
intro();
